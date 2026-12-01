import argon2 from "argon2";
import { Redis } from "ioredis";
import request, { type Test } from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "@jest/globals";

import { app } from "../src/app.js";
import { pool } from "../src/db.js";
import { notificationWorker } from "../src/worker.js";
import { REDIS_URL } from "../src/config.js";

type Role = "platform_admin" | "owner" | "project_manager" | "member" | "auditor";
type Fixture = { users: Record<Role, string>; taskA: string; taskB: string; projectA: string; projectB: string };

let fixture: Fixture;
const redis = new Redis(REDIS_URL);

async function resetFixture(): Promise<void> {
  await pool.query("TRUNCATE notifications, task_events, comments, tasks, projects, audit_logs, refresh_tokens, memberships, users, organizations, failed_jobs RESTART IDENTITY CASCADE");
  const orgs = await pool.query("INSERT INTO organizations (name) VALUES ('RBAC Org A'), ('RBAC Org B') RETURNING id, name");
  const orgA = orgs.rows.find((row) => row.name === "RBAC Org A").id as string;
  const orgB = orgs.rows.find((row) => row.name === "RBAC Org B").id as string;
  const passwordHash = await argon2.hash("rbac-password");
  const users = await pool.query("INSERT INTO users (email, password_hash, platform_role) VALUES ('admin@rbac.test', $1, 'platform_admin'), ('owner@rbac.test', $1, 'user'), ('manager@rbac.test', $1, 'user'), ('member@rbac.test', $1, 'user'), ('auditor@rbac.test', $1, 'user'), ('other@rbac.test', $1, 'user') RETURNING id, email", [passwordHash]);
  const id = (email: string) => users.rows.find((row) => row.email === email).id as string;
  const userIds: Record<Role, string> = { platform_admin: id("admin@rbac.test"), owner: id("owner@rbac.test"), project_manager: id("manager@rbac.test"), member: id("member@rbac.test"), auditor: id("auditor@rbac.test") };
  await pool.query("INSERT INTO memberships (org_id, user_id, role) VALUES ($1, $2, 'owner'), ($1, $3, 'owner'), ($1, $4, 'project_manager'), ($1, $5, 'member'), ($1, $6, 'auditor'), ($7, $8, 'owner')", [orgA, userIds.platform_admin, userIds.owner, userIds.project_manager, userIds.member, userIds.auditor, orgB, id("other@rbac.test")]);
  const projects = await pool.query("INSERT INTO projects (org_id, name, created_by) VALUES ($1, 'RBAC Project A', $2), ($3, 'RBAC Project B', $4) RETURNING id, name", [orgA, userIds.owner, orgB, id("other@rbac.test")]);
  const projectA = projects.rows.find((row) => row.name === "RBAC Project A").id as string;
  const projectB = projects.rows.find((row) => row.name === "RBAC Project B").id as string;
  const tasks = await pool.query("INSERT INTO tasks (org_id, project_id, title, assignee_id) VALUES ($1, $2, 'RBAC Task A', $3), ($4, $5, 'RBAC Task B', $6) RETURNING id, title", [orgA, projectA, userIds.owner, orgB, projectB, id("other@rbac.test")]);
  fixture = { users: userIds, projectA, projectB, taskA: tasks.rows.find((row) => row.title === "RBAC Task A").id as string, taskB: tasks.rows.find((row) => row.title === "RBAC Task B").id as string };
}

async function tokenFor(role: Role): Promise<string> {
  const emails: Record<Role, string> = { platform_admin: "admin@rbac.test", owner: "owner@rbac.test", project_manager: "manager@rbac.test", member: "member@rbac.test", auditor: "auditor@rbac.test" };
  const response = await request(app).post("/api/v1/auth/login").send({ email: emails[role], password: "rbac-password" });
  expect(response.status).toBe(200);
  return response.body.accessToken as string;
}

function protectedRequest(method: "get" | "post" | "patch" | "delete", path: string, token: string): Test {
  return request(app)[method](path).set("Authorization", `Bearer ${token}`);
}

const routes: Array<{ name: string; allowed: Role[]; request: (token: string) => Test }> = [
  { name: "GET /api/v1/tasks", allowed: ["platform_admin", "owner", "project_manager", "member", "auditor"], request: (token) => protectedRequest("get", "/api/v1/tasks", token) },
  { name: "PATCH /api/v1/tasks/:id", allowed: ["platform_admin", "owner", "project_manager", "member"], request: (token) => protectedRequest("patch", `/api/v1/tasks/${fixture.taskA}`, token).send({ title: "RBAC update", expectedVersion: 1 }) },
  { name: "GET /api/v1/projects", allowed: ["platform_admin", "owner", "project_manager", "member", "auditor"], request: (token) => protectedRequest("get", "/api/v1/projects", token) },
  { name: "POST /api/v1/projects", allowed: ["platform_admin", "owner", "project_manager"], request: (token) => protectedRequest("post", "/api/v1/projects", token).send({ name: "Created by RBAC test", description: "" }) },
  { name: "DELETE /api/v1/projects/:id", allowed: ["platform_admin", "owner"], request: (token) => protectedRequest("delete", `/api/v1/projects/${fixture.projectA}`, token) },
  { name: "GET /api/v1/audit-logs", allowed: ["platform_admin", "owner", "auditor"], request: (token) => protectedRequest("get", "/api/v1/audit-logs", token) },
];

beforeAll(async () => { expect(await redis.ping()).toBe("PONG"); });
beforeEach(async () => { await resetFixture(); });
afterAll(async () => { await notificationWorker.close(); await redis.quit(); await pool.end(); });

describe("table-driven RBAC permissions", () => {
  it.each(routes.flatMap((route) => (['platform_admin', 'owner', 'project_manager', 'member', 'auditor'] as Role[]).map((role) => ({ route, role }))))("$route.name for $role", async ({ route, role }) => {
    const response = await route.request(await tokenFor(role));
    if (route.allowed.includes(role)) expect(response.status).not.toBe(403);
    else expect(response.status).toBe(403);
  });

  it.each([
    { name: "PATCH /api/v1/tasks/:id", request: (token: string) => protectedRequest("patch", `/api/v1/tasks/${fixture.taskB}`, token).send({ title: "Cross tenant", expectedVersion: 1 }) },
    { name: "DELETE /api/v1/projects/:id", request: (token: string) => protectedRequest("delete", `/api/v1/projects/${fixture.projectB}`, token) },
  ])("returns 404 for other-tenant $name", async ({ request: makeRequest }) => {
    const response = await makeRequest(await tokenFor("owner"));
    expect(response.status).toBe(404);
  });

  it("keeps other-tenant rows out of tenant-scoped collection routes", async () => {
    const token = await tokenFor("owner");
    const [tasks, projects] = await Promise.all([
      protectedRequest("get", "/api/v1/tasks", token),
      protectedRequest("get", "/api/v1/projects", token),
    ]);
    expect(tasks.status).toBe(200);
    expect(projects.status).toBe(200);
    expect(tasks.body.data.map((row: { title: string }) => row.title)).toEqual(["RBAC Task A"]);
    expect(projects.body.data.map((row: { name: string }) => row.name)).toEqual(["RBAC Project A"]);
  });
});
