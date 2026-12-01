import { Redis } from "ioredis";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "@jest/globals";

import { pool } from "../src/db.js";
import { notificationQueue, notificationWorker } from "../src/worker.js";
import { requeueFailedJob } from "../scripts/requeue-failed-job.js";

const redis = new Redis(process.env.REDIS_URL ?? "redis://localhost:6379");

async function waitForFailedJob(): Promise<{ id: string; job_id: string }> {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const result = await pool.query("SELECT id, job_id FROM failed_jobs ORDER BY failed_at DESC LIMIT 1");
    if (result.rows[0]) return result.rows[0] as { id: string; job_id: string };
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error("Timed out waiting for failed_jobs row");
}

describe("notification dead-letter and requeue", () => {
  beforeAll(async () => {
    expect(await redis.ping()).toBe("PONG");
    await pool.query("ALTER TABLE failed_jobs ADD COLUMN IF NOT EXISTS attempts integer NOT NULL DEFAULT 0");
  });
  beforeEach(async () => {
    await pool.query("TRUNCATE notifications, task_events, comments, tasks, projects, audit_logs, refresh_tokens, memberships, users, organizations, failed_jobs RESTART IDENTITY CASCADE");
  });
  afterAll(async () => { await notificationWorker.close(); await notificationQueue.close(); await redis.quit(); await pool.end(); });

  it("records final failure, requeues once, and delivers exactly once", async () => {
    const org = await pool.query("INSERT INTO organizations (name) VALUES ('Dead Letter Org') RETURNING id");
    const user = await pool.query("INSERT INTO users (email, password_hash) VALUES ('dead-letter@test', 'not-used') RETURNING id");
    const project = await pool.query("INSERT INTO projects (org_id, name, created_by) VALUES ($1, 'Dead Letter Project', $2) RETURNING id", [org.rows[0].id, user.rows[0].id]);
    const task = await pool.query("INSERT INTO tasks (org_id, project_id, title, assignee_id) VALUES ($1, $2, 'Dead Letter Task', $3) RETURNING id", [org.rows[0].id, project.rows[0].id, user.rows[0].id]);
    const event = await pool.query("INSERT INTO task_events (org_id, task_id, task_version, actor_id, diff) VALUES ($1, $2, 2, $3, '{}') RETURNING id", [org.rows[0].id, task.rows[0].id, user.rows[0].id]);
    const notification = await pool.query("INSERT INTO notifications (org_id, event_id, recipient_id) VALUES ($1, $2, $3) RETURNING id", [org.rows[0].id, event.rows[0].id, user.rows[0].id]);
    await pool.query("CREATE OR REPLACE FUNCTION worksphere_fail_notification_update() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'forced notification failure'; RETURN NEW; END; $$");
    await pool.query("CREATE TRIGGER worksphere_fail_notification_update_trigger BEFORE UPDATE ON notifications FOR EACH ROW EXECUTE FUNCTION worksphere_fail_notification_update()");
    const jobId = `${event.rows[0].id}-${user.rows[0].id}`;
    try {
      await notificationQueue.add("deliver", { notificationId: notification.rows[0].id }, { jobId, attempts: 2, backoff: { type: "fixed", delay: 10 } });
      const failed = await waitForFailedJob();
      const failedRow = await pool.query("SELECT queue_name, payload, error_message, attempts, failed_at FROM failed_jobs WHERE id = $1", [failed.id]);
      expect(failedRow.rows[0]).toMatchObject({ queue_name: "notifications", payload: { notificationId: notification.rows[0].id }, error_message: "forced notification failure", attempts: 2 });
      expect(failedRow.rows[0].failed_at).not.toBeNull();
      await pool.query("DROP TRIGGER worksphere_fail_notification_update_trigger ON notifications");
      await pool.query("DROP FUNCTION worksphere_fail_notification_update()");
      expect(await requeueFailedJob(failed.id)).toEqual({ requeued: true, jobId });
      for (let attempt = 0; attempt < 40; attempt += 1) {
        const sent = await pool.query("SELECT status FROM notifications WHERE id = $1", [notification.rows[0].id]);
        if (sent.rows[0]?.status === "sent") break;
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
      expect((await pool.query("SELECT status FROM notifications WHERE id = $1", [notification.rows[0].id])).rows[0].status).toBe("sent");
      expect(await requeueFailedJob(failed.id)).toEqual({ requeued: false, jobId });
      expect((await pool.query("SELECT count(*)::int AS count FROM notifications WHERE id = $1", [notification.rows[0].id])).rows[0].count).toBe(1);
    } finally {
      await pool.query("DROP TRIGGER IF EXISTS worksphere_fail_notification_update_trigger ON notifications");
      await pool.query("DROP FUNCTION IF EXISTS worksphere_fail_notification_update()");
    }
  });
});
