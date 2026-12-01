import pg from "pg";
import { runMigrations } from "../src/migrate.js";

const { Pool } = pg;
const testUrl = process.env.TEST_DATABASE_URL ?? "postgres://worksphere:worksphere@localhost:15432/worksphere_test";
const parsed = new URL(testUrl);
const adminUrl = new URL(testUrl);
adminUrl.pathname = "/postgres";

const admin = new Pool({ connectionString: adminUrl.toString() });
try {
  await admin.query("SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = $1 AND pid <> pg_backend_pid()", [parsed.pathname.slice(1)]);
  await admin.query(`DROP DATABASE IF EXISTS "${parsed.pathname.slice(1).replaceAll('"', '""')}"`);
  await admin.query(`CREATE DATABASE "${parsed.pathname.slice(1).replaceAll('"', '""')}"`);
} finally {
  await admin.end();
}

const result = await runMigrations(testUrl);
console.log(`Prepared ${parsed.pathname.slice(1)}: applied ${result.applied.join(", ")}`);
