# WorkSphere

A multi-tenant project management and workflow platform. Several organizations share one deployment; each sees only its own users, projects, tasks and history.

> **Scope note.** This is a time-boxed vertical slice built for a technical assessment, not all 15 assessments at full depth. The depth went into the capstone challenge (concurrent task edits), tenant isolation and authentication. Everything else is labelled honestly in the [Status matrix](#status-matrix). AI assistance was used; see [How AI was used](#how-ai-was-used).

---

## 1. Architecture at a glance

```mermaid
flowchart LR
  B[Browser] --> W[Next.js web<br/>UI only]
  W -->|REST /api/v1| A[Express API<br/>business rules + authz]
  A -->|SQL, transactions| P[(PostgreSQL<br/>system of record)]
  A -->|enqueue after commit| R[(Redis<br/>BullMQ)]
  R --> K[Notification worker]
  K -->|writes status| P
  K -->|stub provider| E[Email - stubbed]
  A -->|X-Service-Key, timeout| F[FastAPI analytics<br/>read-only]
```

| Component | Path | Responsibility | Does NOT do |
|---|---|---|---|
| Web | `apps/web` | Real API login, httpOnly sessions, task pages and conflict messaging | Business rules or security decisions |
| API | `apps/api` | All writes, auth, RBAC, tenancy, transactions, job enqueue | Heavy analytics |
| Worker | `apps/api` (worker entry) [VERIFY] | Delivers notifications, retries, dead-letters | Business writes beyond notification status |
| Analytics | `apps/analytics` | Project health and workload metrics | Writes to business data |
| PostgreSQL | docker-compose | Single source of truth | n/a |
| Redis | docker-compose | Job queue only | Authoritative data |

**Data ownership:** the Express API owns every business entity. FastAPI receives data from the API and returns calculations. It never becomes a second source of truth.

### API layering

`routes -> controllers -> services -> repositories`, with cross-cutting `middleware/` (request ID, auth, RBAC, tenant check, validation, error handler). Controllers parse and respond, services hold business rules and transaction boundaries, repositories hold SQL. [VERIFY folder names match]

---

## 2. Data model

```mermaid
erDiagram
  ORGANIZATIONS ||--o{ MEMBERSHIPS : has
  USERS ||--o{ MEMBERSHIPS : joins
  ORGANIZATIONS ||--o{ PROJECTS : owns
  PROJECTS ||--o{ TASKS : contains
  TASKS ||--o{ COMMENTS : has
  TASKS ||--o{ TASK_EVENTS : "activity history"
  TASK_EVENTS ||--o{ NOTIFICATIONS : triggers
  USERS ||--o{ REFRESH_TOKENS : holds
  ORGANIZATIONS ||--o{ AUDIT_LOGS : records
```

Key decisions:
- **Tenant ownership:** every tenant table has `org_id`, and every repository query filters on it.
- **`tasks.version`:** integer incremented on every successful update, used for optimistic locking.
- **`task_events` unique (`task_id`, `task_version`):** the database refuses a duplicated or skipped history entry, even if application code has a bug.
- **`notifications` unique (`event_id`, `recipient_id`):** the database refuses duplicate notifications for one event.
- **`refresh_tokens`:** stores a hash, never the raw token, plus a `family_id` for replay detection.
- **`failed_jobs`:** dead-letter record for jobs that exhausted retries. [VERIFY requeue tooling exists before keeping this line]

---

## 3. Capstone: concurrent task updates

**Requirement:** two users update the same task at nearly the same time. No silent overwrite, complete history, no duplicate notifications when jobs retry.

**How it works.** `PATCH /api/v1/tasks/:id` requires the `expectedVersion` the client last saw. One transaction does:

1. `UPDATE tasks SET ..., version = version + 1 WHERE id = $1 AND org_id = $2 AND version = $3 RETURNING *`
2. Zero rows returned: roll back and respond **409** with the current task, so the UI can show "someone else changed this" and offer to reload.
3. Insert a `task_events` row (what changed, by whom, new version).
4. Insert notification rows with `ON CONFLICT (event_id, recipient_id) DO NOTHING`.
5. Commit, **then** enqueue BullMQ jobs with the deterministic ID `eventId-recipientId`.

**Why this holds:**
- *Silent overwrite:* the `version` predicate means a stale writer matches zero rows. The loser gets a 409, never a quiet overwrite.
- *Complete history:* the event is in the same transaction as the update. Both commit or neither does.
- *Duplicate notifications on retry:* two layers. The queue refuses a second job with the same ID, and the database unique constraint refuses a second row. The worker marks a notification sent only once.

**Trade-off, optimistic vs pessimistic locking.** Optimistic fits here: conflicts are rare, nobody holds a lock while editing a form, and the loser receives an actionable error. Row locks would block other requests and add deadlock risk for little benefit.

**Why enqueue after commit?** If we enqueued first and the transaction rolled back, a notification would reference an event that never happened. The cost: a crash between commit and enqueue loses the job. The `notifications` rows already exist, so a reconciliation sweep can re-enqueue unsent ones. [VERIFY whether such a sweep exists; if not, list it under Known limitations.]

---

## 4. Authentication and authorization

- **Login:** password verified against a hash. Returns a short-lived access JWT (15 minutes [VERIFY]) and an opaque refresh token.
- **Refresh rotation:** every refresh issues a new token and invalidates the old one.
- **Replay detection:** presenting an already-rotated token revokes the whole token family, because that implies the token leaked.
- **Logout:** revokes the family.
- **RBAC:** roles per organization (owner, project manager, member, auditor), plus a platform admin flag. Middleware checks role per route.
- **Resource-level tenancy:** a valid token is not enough. The resource's `org_id` must match the caller's membership.
- **Cross-tenant requests return 404, not 403.** A 403 would confirm that the record exists in another organization.

All enforcement is server-side. The UI hides things for usability only.

---

## 5. Request trace: `PATCH /api/v1/tasks/:id`

```
Browser form submit (task + expectedVersion)
 -> Next.js sends authenticated request
 -> Express: requestId middleware
 -> auth middleware (verify JWT, load caller)
 -> rbac middleware (role allowed for this route?)
 -> validation (zod: body and params)
 -> controller -> task service (opens transaction)
 -> repository: UPDATE ... WHERE id, org_id, version  (0 rows => 409)
 -> repository: INSERT task_events, INSERT notifications ON CONFLICT DO NOTHING
 -> COMMIT -> enqueue BullMQ jobs (jobId = eventId-recipientId)
 -> 200 + updated task   (or 409 + current task)
 -> Worker: process job -> mark notification sent once -> on final failure write failed_jobs
```

[VERIFY: replace with real file paths and line numbers; see `docs/` review cheat sheet.]

---

## 6. Testing strategy

Integration tests (`apps/api/test/integration.test.ts`) run against **real PostgreSQL and Redis**, not mocks. Mocked databases cannot prove a unique constraint or a transaction rollback.

| Test | Proves |
|---|---|
| Concurrent PATCH, same `expectedVersion` | Exactly one 200, one 409; final version correct; one event; 409 carries current task |
| Failure before `task_events` insert | Whole update rolls back (failure injected by a temporary Postgres trigger, with no test hooks in production code) |
| Same notification processed twice | Exactly one send via real queue, worker and DB uniqueness |
| N successful updates | Event versions 2..N+1 with no gaps |
| Tenant, role and token replay | Cross-tenant 404, owner-only 403, replay revokes the family |

**Mutation checks.** AI-written tests can pass for the wrong reason, so each critical safeguard was deliberately removed to confirm a test fails (version predicate, commit-before-event, `ON CONFLICT`, `org_id` filter, family revocation). All five caused failures. Details: `docs/mutation-testing.md` [VERIFY file exists].

Other suites: FastAPI pytest (health, readiness, auth, validation), web component tests (39 total: 24 behavioral and 15 render-only/trivial). The current web slice has no task-edit form, PATCH client, 409 conflict banner, or "reload latest" action; adding those tests would require adding a product feature, which is out of scope for this repository.

**Bugs the real-database tests caught:** JWT user ID read from the wrong claim (null `actor_id`), cross-tenant update returning 409 instead of 404, and BullMQ rejecting job IDs containing `:`.

---

## 7. Run it

```bash
cp .env.example .env
npm ci
docker compose up --build -d    # postgres, redis, api, analytics, web
docker compose ps               # wait until postgres and redis show healthy
# migrate and seed
npm --prefix apps/api run migrate
npm --prefix apps/api run seed
# smoke checks
curl http://localhost:4000/health
curl http://localhost:4000/ready
curl http://localhost:8000/health
curl http://localhost:8000/ready
# seeded login (password for every seeded user: demo-password)
curl -X POST http://localhost:4000/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"owner@acme.demo","password":"demo-password"}'
# tests
npm --prefix apps/api test
pytest apps/analytics
npm --prefix apps/web test
```

`npm --prefix apps/api run migrate` is idempotent: it records applied migration filenames in `schema_migrations`, so rerunning it safely applies nothing. Integration tests use a separate `worksphere_test` database and recreate it themselves. Default local ports: API `4000`, analytics `8000`, web `3000`, Postgres `15432`, and Redis `16379`. If a host port is already occupied, temporarily override that service's published port with a Compose override file; the container ports remain unchanged. On Windows, use `127.0.0.1` in `.env` if `localhost` misbehaves. Seed data is synthetic. Seeded logins (all use `demo-password`): `owner@acme.demo`, `manager@acme.demo`, and `member@globex.demo`.

The web app authenticates against the Express API, stores API tokens only in its httpOnly session cookie, and proxies task reads and updates server-side. Set `API_URL` for the server-side API endpoint; it falls back to `NEXT_PUBLIC_API_URL`. Demo authentication is a development-only mock and is disabled unless `WORKSPHERE_ENABLE_DEMO_AUTH=true`.

---

## 8. Status matrix

| # | Assessment | Status | Notes |
|---|---|---|---|
| 01 | Frontend architecture | Partial | Login, role layout, task list/edit, 409 handling |
| 02 | Express core API | Partial | Auth, projects, tasks, activity; invitations stubbed |
| 03 | PostgreSQL model | Done | Migrations, constraints, indexes |
| 04 | Auth and authorization | Done | Rotation, replay revocation, RBAC, tenant checks |
| 05 | Python processing | [VERIFY: Not done / Partial] | |
| 06 | FastAPI analytics | Partial | Health/ready, 2 endpoints, service-key auth |
| 07 | Real-time and job queues | Partial | Queue, retries, dedupe; realtime not done |
| 08 | Third-party integrations | Mocked | Email provider stubbed |
| 09 | Docker | Partial | Compose; [VERIFY multi-stage/non-root per service] |
| 10 | Git collaboration | Partial | Meaningful commits; no real review team |
| 11 | CI/CD | Partial | [VERIFY: CI green run link] ; no deployment |
| 12 | Testing | Partial | Real-DB integration + pytest + web; no Playwright |
| 13 | API documentation | [VERIFY: OpenAPI + Postman done?] | |
| 14 | Production deployment | Not done | Notes only |
| 15 | Architecture and incidents | Partial | Diagrams here; drills documented in `docs/incidents.md` |

## 9. Known limitations

- No production deployment, HTTPS, backups or restore verification.
- Email, storage and payments are stubbed or absent; nothing is presented as a real integration.
- No real-time updates (WebSocket/SSE).
- No Playwright end-to-end tests.
- Enqueue-after-commit can lose a job on a crash between commit and enqueue [VERIFY reconciliation].

## 10. Design trade-offs

| Decision | Why | Cost |
|---|---|---|
| Plain SQL with `pg`, no ORM | Transactions and the locking query stay explicit and explainable | More hand-written SQL |
| Optimistic locking | Rare conflicts, no held locks, actionable 409 | Client must handle conflicts |
| 404 across tenants | Doesn't reveal other tenants' data exists | Slightly harder debugging |
| Job ID plus DB unique constraint | Queue-level and data-level protection | Two mechanisms to maintain |
| FastAPI read-only | Single source of truth stays in the API | Data must be passed or fetched |

## How AI was used

AI coding assistants (Codex, Claude) were used for planning, scaffolding and test drafting. I ran the tests and the mutation checks myself, reviewed the critical code (task service, auth, worker), and can explain every submitted component. Prompts and the bugs found along the way are in `docs/ai-usage.md`.
