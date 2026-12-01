import argon2 from "argon2";
import type pg from "pg";
import { pathToFileURL } from "node:url";
import { pool } from "./db.js";

export async function seedDatabase(database: pg.Pool = pool): Promise<void> {
  const passwordHash = await argon2.hash("demo-password");
  const client = await database.connect();
  try {
    await client.query("BEGIN");

    const acme = await client.query(
      "INSERT INTO organizations (name) VALUES ('Acme Corporation') ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name RETURNING id",
    );
    const globex = await client.query(
      "INSERT INTO organizations (name) VALUES ('Globex Industries') ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name RETURNING id",
    );
    const acmeId = acme.rows[0].id as string;
    const globexId = globex.rows[0].id as string;

    const owner = await client.query(
      "INSERT INTO users (email, password_hash) VALUES ($1, $2) ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash RETURNING id",
      ["owner@acme.demo", passwordHash],
    );
    const manager = await client.query(
      "INSERT INTO users (email, password_hash) VALUES ($1, $2) ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash RETURNING id",
      ["manager@acme.demo", passwordHash],
    );
    const member = await client.query(
      "INSERT INTO users (email, password_hash) VALUES ($1, $2) ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash RETURNING id",
      ["member@globex.demo", passwordHash],
    );

    await client.query(
      "INSERT INTO memberships (org_id, user_id, role) VALUES ($1, $2, 'owner') ON CONFLICT (user_id, org_id) DO UPDATE SET role = EXCLUDED.role",
      [acmeId, owner.rows[0].id],
    );
    await client.query(
      "INSERT INTO memberships (org_id, user_id, role) VALUES ($1, $2, 'project_manager') ON CONFLICT (user_id, org_id) DO UPDATE SET role = EXCLUDED.role",
      [acmeId, manager.rows[0].id],
    );
    await client.query(
      "INSERT INTO memberships (org_id, user_id, role) VALUES ($1, $2, 'member') ON CONFLICT (user_id, org_id) DO UPDATE SET role = EXCLUDED.role",
      [globexId, member.rows[0].id],
    );

    const project = await client.query(
      "INSERT INTO projects (id, org_id, name, description, created_by) VALUES ('00000000-0000-4000-8000-000000000001', $1, 'Conflict Demo Project', '', $2) ON CONFLICT (id) DO UPDATE SET org_id = EXCLUDED.org_id, name = EXCLUDED.name, description = EXCLUDED.description, created_by = EXCLUDED.created_by RETURNING id",
      [acmeId, owner.rows[0].id],
    );
    const projectId = project.rows[0].id as string;

    await client.query(
      "INSERT INTO tasks (id, org_id, project_id, title, description, status, version) VALUES ('00000000-0000-4000-8000-000000000011', $1, $2, 'Conflict demo task A', '', 'todo', 1) ON CONFLICT (id) DO UPDATE SET org_id = EXCLUDED.org_id, project_id = EXCLUDED.project_id, title = EXCLUDED.title, description = EXCLUDED.description",
      [acmeId, projectId],
    );
    await client.query(
      "INSERT INTO tasks (id, org_id, project_id, title, description, status, version) VALUES ('00000000-0000-4000-8000-000000000012', $1, $2, 'Conflict demo task B', '', 'todo', 1) ON CONFLICT (id) DO UPDATE SET org_id = EXCLUDED.org_id, project_id = EXCLUDED.project_id, title = EXCLUDED.title, description = EXCLUDED.description",
      [acmeId, projectId],
    );

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    await seedDatabase();
    console.log("Seeded synthetic organizations, users, memberships, project, and tasks. Password: demo-password");
  } finally {
    await pool.end();
  }
}
