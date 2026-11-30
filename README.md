# WorkSphere

WorkSphere is a time-boxed, honest vertical slice of a multi-tenant project-management platform. It contains a Next.js web client, an Express API, and a FastAPI analytics service.

## Status matrix

| Area | Status | Notes |
| --- | --- | --- |
| Existing role dashboards and project demo | done | Next.js App Router slice with protected layouts |
| Project creation and deletion demo | done | Local frontend state only; no persistence |
| Monorepo service scaffold | done | `apps/web`, `apps/api`, `apps/analytics` |
| Docker Compose and environment template | partial | Definitions are present; run locally to verify images |
| PostgreSQL migrations and repositories | partial | Initial tenant schema and migration runner exist; repository coverage remains |
| Express API and consistent errors | partial | Auth, projects, tasks, health, and structured errors exist; full route coverage remains |
| Authentication, RBAC, optimistic locking, jobs | partial | Core foundations exist; full RBAC/concurrency/requeue tests remain |
| FastAPI analytics | partial | Health/readiness and starter endpoints exist |
| CI, OpenAPI, and evidence | partial | GitHub Actions scaffold exists; OpenAPI/evidence expansion remains |
| Production deployment and external integrations | not done | Explicitly out of scope |

## Repository layout

```text
apps/web/       Next.js App Router client
apps/api/       Express + TypeScript API
apps/analytics/ FastAPI analytics service
docs/           architecture, decisions, incidents
evidence/       reproducible demo and test output
```

## Quick start

Copy `.env.example` to `.env`, provide local values, then run `docker compose up --build`. The existing web-only workflow remains documented in [apps/web/README.md](apps/web/README.md).

## Security

Use synthetic seed data only. Never commit `.env`, `.env.local`, credentials, tokens, or personal data. Stubbed integrations must remain explicitly labeled.
