import { Router } from "express";
import { z } from "zod";
import { authenticate } from "./auth.js";
import { pool } from "./db.js";
import { requireRole } from "./rbac.js";

const projectSchema = z.object({ name: z.string().trim().min(3).max(80), description: z.string().trim().max(300).default("") });
export const projectRouter = Router();
projectRouter.use(authenticate);

projectRouter.get("/", requireRole("platform_admin", "owner", "project_manager", "member", "auditor"), async (_request, response, next) => {
  try {
    const user = response.locals.user as { orgId: string };
    const result = await pool.query("SELECT id, name, description, created_by, created_at, updated_at FROM projects WHERE org_id = $1 ORDER BY created_at DESC", [user.orgId]);
    return response.json({ data: result.rows });
  } catch (error) { return next(error); }
});

projectRouter.post("/", requireRole("platform_admin", "owner", "project_manager"), async (request, response, next) => {
  const input = projectSchema.safeParse(request.body);
  if (!input.success) return response.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Invalid project payload.", requestId: response.locals.requestId } });
  try {
    const user = response.locals.user as { id: string; orgId: string };
    const result = await pool.query("INSERT INTO projects (org_id, name, description, created_by) VALUES ($1, $2, $3, $4) RETURNING *", [user.orgId, input.data.name, input.data.description, user.id]);
    return response.status(201).json({ data: result.rows[0] });
  } catch (error) { return next(error); }
});

projectRouter.delete("/:id", requireRole("platform_admin", "owner"), async (request, response, next) => {
  try {
    const user = response.locals.user as { orgId: string };
    const result = await pool.query("DELETE FROM projects WHERE id = $1 AND org_id = $2 RETURNING id", [request.params.id, user.orgId]);
    if (result.rowCount !== 1) return response.status(404).json({ error: { code: "PROJECT_NOT_FOUND", message: "Project not found.", requestId: response.locals.requestId } });
    return response.status(204).send();
  } catch (error) { return next(error); }
});
