import argon2 from "argon2";
import { Redis } from "ioredis";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "@jest/globals";
import { app } from "../src/app.js";
import { pool } from "../src/db.js";
import { processNotification, notificationWorker } from "../src/worker.js";

type Fixture = { orgA: string; orgB: string; ownerId: string; memberId: string; projectA: string; taskA: string; taskB: string };
let fixture: Fixture;
const redis = new Redis(process.env.REDIS_URL ?? "redis://localhost:6379");

async function resetFixture(): Promise<void> {
  await pool.query("TRUNCATE notifications, task_events, comments, tasks, projects, audit_logs, refresh_tokens, memberships, users, organizations, failed_jobs RESTART IDENTITY CASCADE");
  const orgs = await pool.query("INSERT INTO organizations (name) VALUES ('Integration Org A'), ('Integration Org B') RETURNING id, name");
  const orgA = orgs.rows.find((row) => row.name === "Integration Org A").id as string;
  const orgB = orgs.rows.find((row) => row.name === "Integration Org B").id as string;
  const passwordHash = await argon2.hash("integration-password");
  const users = await pool.query("INSERT INTO users (email, password_hash) VALUES ('owner@integration.test', $1), ('member@integration.test', $1), ('other@integration.test', $1) RETURNING id, email", [passwordHash]);
  const ownerId = users.rows.find((row) => row.email === "owner@integration.test").id as string;
  const memberId = users.rows.find((row) => row.email === "member@integration.test").id as string;
  const otherId = users.rows.find((row) => row.email === "other@integration.test").id as string;
  await pool.query("INSERT INTO memberships (org_id, user_id, role) VALUES ($1, $2, 'owner'), ($1, $3, 'member'), ($4, $5, 'owner')", [orgA, ownerId, memberId, orgB, otherId]);
  const projects = await pool.query("INSERT INTO projects (org_id, name, created_by) VALUES ($1, 'Project A', $2), ($3, 'Project B', $4) RETURNING id, name", [orgA, ownerId, orgB, otherId]);
  const projectA = projects.rows.find((row) => row.name === "Project A").id as string;
  const projectB = projects.rows.find((row) => row.name === "Project B").id as string;
  const tasks = await pool.query("INSERT INTO tasks (org_id, project_id, title, assignee_id) VALUES ($1, $2, 'Task A', $3), ($4, $5, 'Task B', $6) RETURNING id, title", [orgA, projectA, ownerId, orgB, projectB, otherId]);
  fixture = { orgA, orgB, ownerId, memberId, projectA, taskA: tasks.rows.find((row) => row.title === "Task A").id as string, taskB: tasks.rows.find((row) => row.title === "Task B").id as string };
}

async function login(email: string): Promise<{ accessToken: string; refreshToken: string }> {
  const response = await request(app).post("/api/v1/auth/login").send({ email, password: "integration-password" });
  expect(response.status).toBe(200);
  return response.body;
}

beforeAll(async () => { expect(await redis.ping()).toBe("PONG"); await resetFixture(); });
beforeEach(async () => { await resetFixture(); });
afterAll(async () => { await notificationWorker.close(); await redis.quit(); await pool.end(); });

describe("real Postgres and Redis integration behavior", () => {
  it("concurrent PATCH requests with the same expectedVersion return exactly one 200 and one 409", async () => {
    const { accessToken } = await login("owner@integration.test");
    const responses = await Promise.all([
      request(app).patch(`/api/v1/tasks/${fixture.taskA}`).set("Authorization", `Bearer ${accessToken}`).send({ title: "Update one", expectedVersion: 1 }),
      request(app).patch(`/api/v1/tasks/${fixture.taskA}`).set("Authorization", `Bearer ${accessToken}`).send({ title: "Update two", expectedVersion: 1 }),
    ]);
    expect(responses.map((response) => response.status).sort()).toEqual([200, 409]);
    const row = await pool.query("SELECT version FROM tasks WHERE id = $1", [fixture.taskA]);
    expect(row.rows[0].version).toBe(2);
  });

  it("rolls back the task update when the database fails before task_events insert", async () => {
    const { accessToken } = await login("owner@integration.test");
    await pool.query("CREATE OR REPLACE FUNCTION worksphere_fail_after_task_update() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'forced failure after task update'; END; $$");
    await pool.query("CREATE TRIGGER worksphere_fail_after_task_update_trigger AFTER UPDATE ON tasks FOR EACH ROW EXECUTE FUNCTION worksphere_fail_after_task_update()");
    try {
      const response = await request(app).patch(`/api/v1/tasks/${fixture.taskA}`).set("Authorization", `Bearer ${accessToken}`).send({ title: "Must roll back", expectedVersion: 1 });
      expect(response.status).toBe(500);
    } finally {
      await pool.query("DROP TRIGGER worksphere_fail_after_task_update_trigger ON tasks");
      await pool.query("DROP FUNCTION worksphere_fail_after_task_update()");
    }
    const row = await pool.query("SELECT title, version FROM tasks WHERE id = $1", [fixture.taskA]);
    const events = await pool.query("SELECT count(*)::int AS count FROM task_events WHERE task_id = $1", [fixture.taskA]);
    expect(row.rows[0]).toEqual({ title: "Task A", version: 1 });
    expect(events.rows[0].count).toBe(0);
  });

  it("marks a notification sent exactly once when processing the same notification twice", async () => {
    const event = await pool.query("INSERT INTO task_events (org_id, task_id, task_version, actor_id, diff) VALUES ($1, $2, 2, $3, '{}') RETURNING id", [fixture.orgA, fixture.taskA, fixture.ownerId]);
    const notification = await pool.query("INSERT INTO notifications (org_id, event_id, recipient_id) VALUES ($1, $2, $3) RETURNING id", [fixture.orgA, event.rows[0].id, fixture.ownerId]);
    expect(await processNotification(notification.rows[0].id)).toEqual({ delivered: true });
    expect(await processNotification(notification.rows[0].id)).toEqual({ skipped: true });
    const row = await pool.query("SELECT status, sent_at FROM notifications WHERE id = $1", [notification.rows[0].id]);
    expect(row.rows[0].status).toBe("sent");
    expect(row.rows[0].sent_at).not.toBeNull();
  });

  it("records task event versions 2 through N+1 without gaps", async () => {
    const { accessToken } = await login("owner@integration.test");
    const updates = 4;
    for (let version = 1; version <= updates; version += 1) {
      const response = await request(app).patch(`/api/v1/tasks/${fixture.taskA}`).set("Authorization", `Bearer ${accessToken}`).send({ title: `Task A ${version}`, expectedVersion: version });
      expect(response.status).toBe(200);
    }
    const events = await pool.query("SELECT task_version FROM task_events WHERE task_id = $1 ORDER BY task_version", [fixture.taskA]);
    expect(events.rows.map((row) => row.task_version)).toEqual([2, 3, 4, 5]);
  });

  it("enforces tenant isolation, owner-only access, and refresh-family revocation on replay", async () => {
    const owner = await login("owner@integration.test");
    const member = await login("member@integration.test");
    const crossTenant = await request(app).patch(`/api/v1/tasks/${fixture.taskB}`).set("Authorization", `Bearer ${owner.accessToken}`).send({ title: "No access", expectedVersion: 1 });
    expect(crossTenant.status).toBe(404);
    const forbidden = await request(app).get("/api/v1/audit-logs").set("Authorization", `Bearer ${member.accessToken}`);
    expect(forbidden.status).toBe(403);
    const rotated = await request(app).post("/api/v1/auth/refresh").send({ refreshToken: owner.refreshToken });
    expect(rotated.status).toBe(200);
    const replay = await request(app).post("/api/v1/auth/refresh").send({ refreshToken: owner.refreshToken });
    expect(replay.status).toBe(401);
    const familyRevoked = await request(app).post("/api/v1/auth/refresh").send({ refreshToken: rotated.body.refreshToken });
    expect(familyRevoked.status).toBe(401);
  });
});
