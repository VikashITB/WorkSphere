import { pathToFileURL } from "node:url";
import { notificationQueue, notificationWorker } from "../src/worker.js";
import { pool } from "../src/db.js";

export async function requeueFailedJob(id: string): Promise<{ requeued: boolean; jobId?: string }> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await client.query("SELECT id, job_id, queue_name, payload, requeued_at FROM failed_jobs WHERE id = $1 FOR UPDATE", [id]);
    const row = result.rows[0] as { id: string; job_id: string; queue_name: string; payload: Record<string, unknown>; requeued_at: Date | null } | undefined;
    if (!row) throw new Error(`Failed job ${id} was not found.`);
    if (row.requeued_at) {
      await client.query("COMMIT");
      return { requeued: false, jobId: row.job_id };
    }
    const existing = await notificationQueue.getJob(row.job_id);
    if (existing) await existing.remove();
    await notificationQueue.add("deliver", row.payload, { jobId: row.job_id, attempts: 3, backoff: { type: "exponential", delay: 1000 } });
    await client.query("UPDATE failed_jobs SET requeued_at = now() WHERE id = $1", [id]);
    await client.query("COMMIT");
    return { requeued: true, jobId: row.job_id };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const id = process.argv[2];
  if (!id) throw new Error("Usage: npm run requeue-failed-job -- <id>");
  try {
    console.log(JSON.stringify(await requeueFailedJob(id)));
  } finally {
    await notificationWorker.close();
    await notificationQueue.close();
    await pool.end();
  }
}
