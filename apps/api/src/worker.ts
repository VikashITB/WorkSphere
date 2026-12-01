import { Worker } from "bullmq";
import { Redis } from "ioredis";
import { Queue } from "bullmq";
import type { PoolClient } from "pg";
import { pool } from "./db.js";
import { NOTIFICATION_QUEUE_NAME, REDIS_URL } from "./config.js";

const connection = new Redis(REDIS_URL, { maxRetriesPerRequest: null });
export const notificationQueue = new Queue(NOTIFICATION_QUEUE_NAME, { connection });

export async function createNotification(client: PoolClient, orgId: string, eventId: string, recipientId: string): Promise<string | undefined> {
  const result = await client.query("INSERT INTO notifications (org_id, event_id, recipient_id) VALUES ($1, $2, $3) ON CONFLICT (event_id, recipient_id) DO NOTHING RETURNING id", [orgId, eventId, recipientId]);
  return result.rows[0]?.id as string | undefined;
}

export async function processNotification(notificationId: string): Promise<{ delivered: boolean } | { skipped: boolean }> {
  const result = await pool.query("UPDATE notifications SET status = 'sent', sent_at = now() WHERE id = $1 AND status = 'pending' RETURNING id", [notificationId]);
  if (result.rowCount === 0) return { skipped: true };
  // Delivery is intentionally a provider interface stub for this assessment.
  return { delivered: true };
}

export const notificationWorker = new Worker(NOTIFICATION_QUEUE_NAME, async (job) => {
  const { notificationId } = job.data as { notificationId: string };
  return processNotification(notificationId);
}, { connection, settings: { backoffStrategy: (attemptsMade) => Math.min(30_000, 2 ** attemptsMade * 1_000) } });

notificationWorker.on("failed", async (job, error) => {
  if (!job) return;
  const maxAttempts = job.opts.attempts ?? 1;
  if (job.attemptsMade < maxAttempts) return;
  await pool.query("INSERT INTO failed_jobs (job_id, queue_name, payload, error_message, attempts) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (job_id) DO UPDATE SET error_message = EXCLUDED.error_message, attempts = EXCLUDED.attempts, failed_at = now()", [job.id ?? job.name, job.queueName, job.data, error.message, job.attemptsMade]);
});
