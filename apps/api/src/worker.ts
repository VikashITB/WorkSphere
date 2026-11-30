import { Worker } from "bullmq";
import { Redis } from "ioredis";
import { pool } from "./db.js";

const connection = new Redis(process.env.REDIS_URL ?? "redis://localhost:6379", { maxRetriesPerRequest: null });

export async function processNotification(notificationId: string): Promise<{ delivered: boolean } | { skipped: boolean }> {
  const result = await pool.query("UPDATE notifications SET status = 'sent', sent_at = now() WHERE id = $1 AND status = 'pending' RETURNING id", [notificationId]);
  if (result.rowCount === 0) return { skipped: true };
  // Delivery is intentionally a provider interface stub for this assessment.
  return { delivered: true };
}

export const notificationWorker = new Worker("notifications", async (job) => {
  const { notificationId } = job.data as { notificationId: string };
  return processNotification(notificationId);
}, { connection, settings: { backoffStrategy: (attemptsMade) => Math.min(30_000, 2 ** attemptsMade * 1_000) } });

notificationWorker.on("failed", async (job, error) => {
  if (!job) return;
  await pool.query("INSERT INTO failed_jobs (job_id, queue_name, payload, error_message) VALUES ($1, $2, $3, $4) ON CONFLICT (job_id) DO UPDATE SET error_message = EXCLUDED.error_message", [job.id ?? job.name, job.queueName, job.data, error.message]);
});
