import fs from "node:fs/promises";
import path from "node:path";
import argon2 from "argon2";
import request from "supertest";
import { app } from "../src/app.js";
import { pool } from "../src/db.js";

const suffix = Date.now().toString();
const passwordHash = await argon2.hash("demo-password");
const org = await pool.query("INSERT INTO organizations (name) VALUES ($1) RETURNING id", [`Demo Conflict Org ${suffix}`]);
const user = await pool.query("INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id", [`demo-conflict-${suffix}@worksphere.test`, passwordHash]);
await pool.query("INSERT INTO memberships (org_id, user_id, role) VALUES ($1, $2, 'owner')", [org.rows[0].id, user.rows[0].id]);
const project = await pool.query("INSERT INTO projects (org_id, name, created_by) VALUES ($1, $2, $3) RETURNING id", [org.rows[0].id, `Demo Conflict Project ${suffix}`, user.rows[0].id]);
const task = await pool.query("INSERT INTO tasks (org_id, project_id, title, assignee_id) VALUES ($1, $2, 'Conflict demo task', $3) RETURNING id", [org.rows[0].id, project.rows[0].id, user.rows[0].id]);
const login = await request(app).post("/api/v1/auth/login").send({ email: `demo-conflict-${suffix}@worksphere.test`, password: "demo-password" });
const token = login.body.accessToken as string;
const responses = await Promise.all([
  request(app).patch(`/api/v1/tasks/${task.rows[0].id}`).set("Authorization", `Bearer ${token}`).send({ title: "Concurrent update A", expectedVersion: 1 }),
  request(app).patch(`/api/v1/tasks/${task.rows[0].id}`).set("Authorization", `Bearer ${token}`).send({ title: "Concurrent update B", expectedVersion: 1 }),
]);
const output = [
  "WorkSphere concurrent task conflict demo",
  `taskId=${task.rows[0].id}`,
  `results=${JSON.stringify(responses.map((response) => ({ status: response.status, body: response.body })))}`,
  `summary=${responses.filter((response) => response.status === 200).length} successful update, ${responses.filter((response) => response.status === 409).length} conflict response`,
  "",
].join("\n");
console.log(output);
const repositoryRoot = path.basename(process.cwd()) === "api" ? path.resolve(process.cwd(), "../..") : process.cwd();
const evidenceDirectory = path.join(repositoryRoot, "evidence");
await fs.mkdir(evidenceDirectory, { recursive: true });
await fs.writeFile(path.join(evidenceDirectory, "demo-conflict.txt"), output, "utf8");
await pool.end();
