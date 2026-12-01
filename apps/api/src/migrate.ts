import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import pg from "pg";

const { Pool } = pg;

export async function runMigrations(databaseUrl = process.env.DATABASE_URL): Promise<{ applied: string[]; skipped: string[] }> {
  if (!databaseUrl) throw new Error("DATABASE_URL is required.");
  const pool = new Pool({ connectionString: databaseUrl });
  const client = await pool.connect();
  const applied: string[] = [];
  const skipped: string[] = [];
  try {
    await client.query("CREATE TABLE IF NOT EXISTS schema_migrations (filename text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())");
    const filenames = (await fs.readdir(path.join(process.cwd(), "db/migrations"))).filter((filename) => filename.endsWith(".sql")).sort();
    const legacy = await client.query("SELECT to_regclass('public.organizations') IS NOT NULL AS exists, count(*)::int AS migrations FROM schema_migrations");
    if (legacy.rows[0].exists && legacy.rows[0].migrations === 0 && filenames.includes("001_initial.sql")) {
      await client.query("INSERT INTO schema_migrations (filename) VALUES ('001_initial.sql') ON CONFLICT DO NOTHING");
    }
    for (const filename of filenames) {
      await client.query("BEGIN");
      const existing = await client.query("SELECT 1 FROM schema_migrations WHERE filename = $1", [filename]);
      if (existing.rowCount) {
        await client.query("COMMIT");
        skipped.push(filename);
        continue;
      }
      const migration = await fs.readFile(path.join(process.cwd(), "db/migrations", filename), "utf8");
      await client.query(migration);
      await client.query("INSERT INTO schema_migrations (filename) VALUES ($1)", [filename]);
      await client.query("COMMIT");
      applied.push(filename);
    }
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
  return { applied, skipped };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = await runMigrations();
  for (const filename of result.applied) console.log(`Applied ${filename}`);
  for (const filename of result.skipped) console.log(`Skipped ${filename}`);
}
