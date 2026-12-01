import { Router } from "express";
import { z } from "zod";
import { pool } from "./db.js";
import { authenticate } from "./auth.js";
import { requireRole } from "./rbac.js";
import { createNotification, notificationQueue } from "./worker.js";

const updateSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().max(5000).optional(),
  status: z.enum(["todo", "in_progress", "done"]).optional(),
  assigneeId: z.string().uuid().nullable().optional(),
  expectedVersion: z.number().int().positive(),
});

export const taskRouter = Router();
taskRouter.use(authenticate);

taskRouter.get("/", requireRole("platform_admin", "owner", "project_manager", "member", "auditor"), async (_request, response, next) => {
  try {
    const user = response.locals.user as { orgId: string };
    const result = await pool.query("SELECT * FROM tasks WHERE org_id = $1 ORDER BY created_at DESC", [user.orgId]);
    return response.json({ data: result.rows });
  } catch (error) {
    return next(error);
  }
});

taskRouter.patch("/:id", requireRole("platform_admin", "owner", "project_manager", "member"), async (request, response, next) => {
  const input = updateSchema.safeParse(request.body);
  if (!input.success) return response.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid task update.", requestId: response.locals.requestId } });
  const client = await pool.connect();
  try {
    const user = response.locals.user as { id: string; orgId: string };
    await client.query("BEGIN");
    const fields = input.data;
    const update = await client.query("UPDATE tasks SET title = COALESCE($1, title), description = COALESCE($2, description), status = COALESCE($3, status), assignee_id = CASE WHEN $4::boolean THEN $5::uuid ELSE assignee_id END, version = version + 1, updated_at = now() WHERE id = $6 AND org_id = $7 AND version = $8 RETURNING *", [fields.title ?? null, fields.description ?? null, fields.status ?? null, fields.assigneeId !== undefined, fields.assigneeId ?? null, request.params.id, user.orgId, fields.expectedVersion]);
    if (update.rowCount !== 1) {
      const current = await client.query("SELECT * FROM tasks WHERE id = $1 AND org_id = $2", [request.params.id, user.orgId]);
      await client.query("ROLLBACK");
      if (current.rowCount === 0) return response.status(404).json({ error: { code: "TASK_NOT_FOUND", message: "Task not found.", requestId: response.locals.requestId } });
      return response.status(409).json({ error: { code: "TASK_VERSION_CONFLICT", message: "The task changed since it was loaded.", requestId: response.locals.requestId }, current: current.rows[0] ?? null });
    }
    const task = update.rows[0];
    const diff = { title: fields.title, description: fields.description, status: fields.status, assigneeId: fields.assigneeId };
    const event = await client.query("INSERT INTO task_events (org_id, task_id, task_version, actor_id, diff) VALUES ($1, $2, $3, $4, $5) RETURNING id", [user.orgId, task.id, task.version, user.id, diff]);
    let notificationId: string | undefined;
    if (task.assignee_id) notificationId = await createNotification(client, user.orgId, event.rows[0].id, task.assignee_id);
    await client.query("COMMIT");
    // BullMQ rejects custom IDs containing ':', so use a deterministic hyphenated key.
    if (notificationId) {
      try {
        await notificationQueue.add("deliver", { notificationId }, { jobId: `${event.rows[0].id}-${task.assignee_id}`, attempts: 3, backoff: { type: "exponential", delay: 1000 } });
      } catch {
        // The transaction is already committed. The notification row remains pending
        // and can be reconciled/re-enqueued by a queue recovery operation.
      }
    }
    return response.json({ data: task });
  } catch (error) {
    await client.query("ROLLBACK");
    return next(error);
  } finally {
    client.release();
  }
});
