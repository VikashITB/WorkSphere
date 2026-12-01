import { describe, expect, it } from "@jest/globals";
import pg from "pg";
import { runMigrations } from "../src/migrate.js";
import { DATABASE_URL } from "../src/config.js";

const { Pool } = pg;

describe("migration runner", () => {
  it("runs twice and applies nothing on the second run", async () => {
    const source = new URL(DATABASE_URL);
    const migrationDatabase = "worksphere_migration_test";
    const adminUrl = new URL(source);
    adminUrl.pathname = "/postgres";
    const admin = new Pool({ connectionString: adminUrl.toString() });
    await admin.query(`DROP DATABASE IF EXISTS "${migrationDatabase}"`);
    await admin.query(`CREATE DATABASE "${migrationDatabase}"`);
    await admin.end();
    const migrationUrl = new URL(source);
    migrationUrl.pathname = `/${migrationDatabase}`;
    const first = await runMigrations(migrationUrl.toString());
    const second = await runMigrations(migrationUrl.toString());
    expect(first.applied).toEqual(["001_initial.sql", "002_failed_jobs_attempts.sql"]);
    expect(second.applied).toEqual([]);
    expect(second.skipped).toEqual(["001_initial.sql", "002_failed_jobs_attempts.sql"]);
    const cleanup = new Pool({ connectionString: adminUrl.toString() });
    await cleanup.query(`DROP DATABASE IF EXISTS "${migrationDatabase}"`);
    await cleanup.end();
  });
});
