import { Pool } from "pg";
import { Redis } from "ioredis";
import { DATABASE_URL, REDIS_URL } from "../src/config.ts";

export default async function globalSetup(): Promise<void> {
  const redis = new Redis(REDIS_URL, { connectTimeout: 2000, maxRetriesPerRequest: 1, retryStrategy: () => null });
  try {
    await redis.ping();
  } catch {
    throw new Error(`Redis not reachable at ${REDIS_URL}`);
  } finally {
    redis.disconnect();
  }

  const postgres = new Pool({ connectionString: DATABASE_URL, connectionTimeoutMillis: 2000, max: 1 });
  try {
    await postgres.query("SELECT 1");
  } catch {
    throw new Error(`Postgres not reachable at ${DATABASE_URL}`);
  } finally {
    await postgres.end();
  }
}
