import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import { z } from "zod";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
dotenv.config({ path: path.join(repoRoot, ".env"), override: false });

const configSchema = z.object({
  DATABASE_URL: z.string().url().default("postgres://worksphere:worksphere@localhost:15432/worksphere"),
  TEST_DATABASE_URL: z.string().url().default("postgres://worksphere:worksphere@localhost:15432/worksphere_test"),
  REDIS_URL: z.string().url().default("redis://localhost:16379"),
  TEST_REDIS_URL: z.string().url().default("redis://localhost:16379/15"),
});

const parsed = configSchema.parse(process.env);
export const DATABASE_URL = parsed.DATABASE_URL;
export const TEST_DATABASE_URL = parsed.TEST_DATABASE_URL;
export const REDIS_URL = process.env.NODE_ENV === "test" ? parsed.TEST_REDIS_URL : parsed.REDIS_URL;
export const NOTIFICATION_QUEUE_NAME = process.env.NODE_ENV === "test" ? "notifications-test" : "notifications";
