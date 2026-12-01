# WorkSphere

WorkSphere is a multi-tenant project management platform that demonstrates secure authentication, organization-scoped authorization, transactional task updates, BullMQ notification processing, and a read-only FastAPI analytics service.

It is a vertical slice designed for a technical demonstration: the implemented workflow is real, with PostgreSQL as the system of record and no fake API success responses.

## Architecture

```mermaid
flowchart LR
  Browser[Browser] --> Web[Next.js 16<br/>React 19]
  Web -->|Server-side REST proxy| API[Express 5 API]
  API -->|Transactions and SQL| PG[(PostgreSQL 16)]
  API -->|BullMQ jobs| Redis[(Redis 7)]
  Redis --> Worker[Notification Worker]
  Worker --> PG
  API -->|Service-key authenticated| Analytics[FastAPI Analytics]
```

| Component | Location | Responsibility |
|---|---|---|
| Web application | `apps/web` | Protected role-based screens, login, project/task UI, API proxy routes |
| API | `apps/api` | Authentication, RBAC, tenant isolation, projects, tasks, audit logs, workers |
| PostgreSQL | Docker Compose | Source-of-truth data, constraints, transactions, migrations and seed data |
| Redis / BullMQ | Docker Compose | Notification queue, retries and dead-letter metadata |
| Analytics | `apps/analytics` | Read-only project-health and workload calculations |

## Technology stack

- Next.js 16, React 19, TypeScript
- Express 5, Zod, PostgreSQL `pg`, JSON Web Tokens
- Argon2 password hashing
- Redis 7 and BullMQ
- FastAPI, Pydantic and pytest
- Docker Compose
- Jest/Supertest integration tests, Vitest/Testing Library, ESLint
- GitHub Actions CI

## Implemented features

- Real organization login and logout
- HttpOnly web session cookie with access and refresh tokens
- Refresh-token rotation and replay detection
- Organization-owner, project-manager, team-member, auditor and platform-admin route roles
- Project creation, listing and deletion through the API
- Task listing and editing with optimistic version checks
- Conflict banner and reload action for stale task edits
- Notification rows and BullMQ jobs protected by database and queue deduplication
- Service-key protected analytics endpoints
- Health and readiness endpoints

## Multi-tenancy and authorization

Tenant access is enforced server-side in Express. Access JWTs carry the organization ID and effective role. Project and task repository queries include `org_id`; cross-organization resource requests return 404 rather than confirming that a resource exists elsewhere.

Protected Next.js layouts check the web session role and redirect unauthorized users. The UI role checks are supplementary; authorization decisions are always made by the API.

## Concurrent task updates

`PATCH /api/v1/tasks/:id` requires `expectedVersion`.

A successful update uses one PostgreSQL transaction:

1. Update the task with `WHERE version = expectedVersion` and `WHERE org_id = callerOrgId`.
2. Return 404 for a missing or cross-tenant task, or 409 with the latest task for a stale version.
3. Insert a `task_events` row for the new task version.
4. Insert a notification with `ON CONFLICT (event_id, recipient_id) DO NOTHING`.
5. Commit the database changes, then enqueue a BullMQ job using a deterministic job ID.

The task update and event are transactional. Queue retries are deduplicated by the job ID, and notification delivery is guarded by database status and unique constraints.

The frontend task form sends the loaded task version, displays HTTP 409 conflicts, shows the latest task values, and reloads the latest version before retrying.

## Notification processing

- Notification records are created only with an assigned task.
- BullMQ uses the deterministic ID `eventId-recipientId`.
- Notification processing updates `pending` to `sent` only once.
- Repeated delivery is skipped.
- Exhausted jobs are recorded in `failed_jobs`; `apps/api/scripts/requeue-failed-job.ts` provides requeue tooling.
- Email delivery is intentionally a provider stub, not a real email integration.

## Analytics service

FastAPI exposes:

- `GET /health`
- `GET /ready`
- `POST /v1/analytics/project-health`
- `POST /v1/analytics/workload`

The analytics POST endpoints require `X-Service-Key` and return calculations only; they do not write to PostgreSQL.

## Database design

The migrations define organizations, users, memberships, projects, tasks, comments, task events, notifications, refresh tokens, audit logs and failed jobs.

Important constraints include:

- `tasks.version` for optimistic locking
- Unique `(task_id, task_version)` task event history
- Unique `(event_id, recipient_id)` notification deduplication
- Refresh-token hashes, family IDs and expiry/revocation fields
- Organization foreign keys and tenant indexes

## Setup

### Prerequisites

- Docker Desktop
- Node.js 22+
- Python 3.12+

### Docker Compose demo

```bash
cp .env.example .env
docker compose up --build -d
docker compose ps
```

The API entrypoint migrates and seeds the database when the container starts. Seeded credentials use password `demo-password`:

- `owner@acme.demo` — Acme organization owner
- `manager@acme.demo` — Acme project manager
- `member@globex.demo` — Globex member

Default endpoints:

- Web: `http://localhost:3000`
- API: `http://localhost:4000`
- API health: `http://localhost:4000/health`
- API ready: `http://localhost:4000/ready`
- Analytics: `http://localhost:8000`
- Analytics health: `http://localhost:8000/health`
- PostgreSQL: `localhost:15432`
- Redis: `localhost:16379`

### Local services

```bash
docker compose up -d postgres redis
npm ci
npm --prefix apps/api run migrate
npm --prefix apps/api run seed
npm --workspace apps/api run dev
npm --workspace apps/web run dev
```

In a second terminal, start analytics:

```bash
cd apps/analytics
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Login at `http://localhost:3000` with a seeded account.

### Demo task workflow

1. Log in as `manager@acme.demo` or `owner@acme.demo`.
2. Open **Tasks** and choose **Conflict demo task A**.
3. Submit a title or status change; the form sends `expectedVersion`.
4. To demonstrate conflict behavior, update the same task once, then submit another edit from a stale browser state. The second update receives 409 and reload action.

You can also demonstrate concurrency directly:

```bash
npm --prefix apps/api run demo-conflict
```

## Testing and CI

Integration tests use the dedicated `worksphere_test` PostgreSQL database and recreate only that test database. They cover concurrency, rollback behavior, tenant isolation, token replay, migrations and notification dead-letter handling.

```bash
npm --workspace apps/api run test:integration
python -m pytest apps/analytics
npm --workspace apps/web run test
npm --workspace apps/web run lint
npm --workspace apps/web exec tsc -- --noEmit
npm --workspace apps/web run build
npm --workspace apps/api run build
```

GitHub Actions runs web lint/typecheck/tests/build, API build/migrate/seed/integration tests, analytics pytest, and Docker image builds.

## Project scope

WorkSphere demonstrates a production-minded backend slice: secure sessions, tenant-scoped authorization, optimistic concurrency, transactional history, queue deduplication, migrations and automated verification. It does not claim real email delivery, real-time WebSocket updates, production deployment, or a complete assessment of every possible enterprise workflow.

## Screenshots

Real application screenshots are available in `docs/submission/screenshots/`:

- `owner-dashboard-desktop.png`
- `manager-projects-desktop.png`
- `member-dashboard-desktop.png`
- `admin-dashboard-mobile-devtools.png`
