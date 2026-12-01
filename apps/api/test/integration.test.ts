import argon2 from "argon2";
import { Redis } from "ioredis";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "@jest/globals";
import { app } from "../src/app.js";
import { pool } from "../src/db.js";
import { createNotification, notificationQueue, processNotification, notificationWorker } from "../src/worker.js";
import { REDIS_URL } from "../src/config.js";
import { seedDatabase } from "../src/seed.js";

type Fixture = { orgA: string; orgB: string; ownerId: string; memberId: string; projectA: string; taskA: string; taskB: string };
let fixture: Fixture;
const redis = new Redis(REDIS_URL);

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

async function waitForNotification(id: string): Promise<void> {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const row = await pool.query("SELECT status FROM notifications WHERE id = $1", [id]);
    if (row.rows[0]?.status === "sent") return;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`Notification ${id} was not processed`);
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
    const conflict = responses.find((response) => response.status === 409);
    expect(conflict?.body.current.title).toMatch(/^Update (one|two)$/);
    const row = await pool.query("SELECT version FROM tasks WHERE id = $1", [fixture.taskA]);
    expect(row.rows[0].version).toBe(2);
    const events = await pool.query("SELECT count(*)::int AS count FROM task_events WHERE task_id = $1", [fixture.taskA]);
    expect(events.rows[0].count).toBe(1);
  });

  it("rolls back the task update when the database fails before task_events insert", async () => {
    const { accessToken } = await login("owner@integration.test");
    await pool.query("CREATE OR REPLACE FUNCTION worksphere_fail_task_event_insert() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'forced failure before task event insert'; RETURN NEW; END; $$");
    await pool.query("CREATE TRIGGER worksphere_fail_task_event_insert_trigger BEFORE INSERT ON task_events FOR EACH ROW EXECUTE FUNCTION worksphere_fail_task_event_insert()");
    try {
      const response = await request(app).patch(`/api/v1/tasks/${fixture.taskA}`).set("Authorization", `Bearer ${accessToken}`).send({ title: "Must roll back", expectedVersion: 1 });
      expect(response.status).toBe(500);
    } finally {
      await pool.query("DROP TRIGGER worksphere_fail_task_event_insert_trigger ON task_events");
      await pool.query("DROP FUNCTION worksphere_fail_task_event_insert()");
    }
    const row = await pool.query("SELECT title, version FROM tasks WHERE id = $1", [fixture.taskA]);
    const events = await pool.query("SELECT count(*)::int AS count FROM task_events WHERE task_id = $1", [fixture.taskA]);
    expect(row.rows[0]).toEqual({ title: "Task A", version: 1 });
    expect(events.rows[0].count).toBe(0);
  });

  it("marks a notification sent exactly once when processing the same notification twice", async () => {
    const event = await pool.query("INSERT INTO task_events (org_id, task_id, task_version, actor_id, diff) VALUES ($1, $2, 2, $3, '{}') RETURNING id", [fixture.orgA, fixture.taskA, fixture.ownerId]);
    const client = await pool.connect();
    const notificationId = await createNotification(client, fixture.orgA, event.rows[0].id, fixture.ownerId);
    const duplicateNotificationId = await createNotification(client, fixture.orgA, event.rows[0].id, fixture.ownerId);
    client.release();
    expect(notificationId).toBeDefined();
    expect(duplicateNotificationId).toBeUndefined();
    const jobId = `${event.rows[0].id}-${fixture.ownerId}`;
    await notificationQueue.add("deliver", { notificationId }, { jobId, attempts: 3 });
    await notificationQueue.add("deliver", { notificationId }, { jobId, attempts: 3 });
    await waitForNotification(notificationId!);
    expect(await processNotification(notificationId!)).toEqual({ skipped: true });
    expect(await notificationQueue.getJob(jobId)).not.toBeNull();
    const row = await pool.query("SELECT count(*)::int AS count, max(status) AS status, max(sent_at) AS sent_at FROM notifications WHERE event_id = $1", [event.rows[0].id]);
    expect(row.rows[0].count).toBe(1);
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

  it("seeds twice and supports demo owner and manager logins", async () => {
    await seedDatabase(pool);
    await seedDatabase(pool);

    const owner = await request(app).post("/api/v1/auth/login").send({ email: "owner@acme.demo", password: "demo-password" });
    expect(owner.status).toBe(200);
    expect(owner.body.accessToken).toBeTruthy();
    expect(owner.body.refreshToken).toBeTruthy();

    const manager = await request(app).post("/api/v1/auth/login").send({ email: "manager@acme.demo", password: "demo-password" });
    expect(manager.status).toBe(200);
    expect(manager.body.accessToken).toBeTruthy();
    expect(manager.body.refreshToken).toBeTruthy();

    const tasks = await request(app).get("/api/v1/tasks").set("Authorization", `Bearer ${owner.body.accessToken}`);
    expect(tasks.status).toBe(200);
    expect(tasks.body.data.map((task: { title: string }) => task.title).sort()).toEqual([
      "Conflict demo task A",
      "Conflict demo task B",
    ]);
  });
});
