import argon2 from "argon2";
import { pool } from "./db.js";

const passwordHash = await argon2.hash("demo-password");
const client = await pool.connect();
try {
  await client.query("BEGIN");
  const firstOrg = await client.query("INSERT INTO organizations (name) VALUES ('Acme Corporation') ON CONFLICT DO NOTHING RETURNING id");
  const secondOrg = await client.query("INSERT INTO organizations (name) VALUES ('Globex Industries') ON CONFLICT DO NOTHING RETURNING id");
  const orgs = [firstOrg.rows[0]?.id, secondOrg.rows[0]?.id].filter(Boolean);
  for (const [index, email] of ["owner@acme.demo", "manager@acme.demo", "member@globex.demo"].entries()) {
    const user = await client.query("INSERT INTO users (email, password_hash) VALUES ($1, $2) ON CONFLICT (email) DO UPDATE SET email = EXCLUDED.email RETURNING id", [email, passwordHash]);
    const orgId = orgs[index === 2 ? 1 : 0];
    const role = index === 0 ? "owner" : index === 1 ? "project_manager" : "member";
    await client.query("INSERT INTO memberships (org_id, user_id, role) VALUES ($1, $2, $3) ON CONFLICT (org_id, user_id) DO NOTHING", [orgId, user.rows[0].id, role]);
  }
  await client.query("COMMIT");
  console.log("Seeded synthetic organizations and users. Password: demo-password");
} catch (error) {
  await client.query("ROLLBACK");
  throw error;
} finally {
  client.release();
  await pool.end();
}
