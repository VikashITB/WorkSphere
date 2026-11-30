# Architecture

The vertical slice has three application services: the Next.js web client, an Express API, and a FastAPI analytics service. PostgreSQL is the intended source of truth and Redis is the intended queue/cache dependency. The current scaffold exposes health routes and explicitly marks project responses as mocked until the database phase is implemented.

```mermaid
flowchart LR
  Browser --> Web[Next.js web]
  Web --> API[Express API]
  API --> DB[(PostgreSQL)]
  API --> Redis[(Redis / BullMQ)]
  API --> Analytics[FastAPI analytics]
```

The API owns organizations, memberships, projects, tasks, events, notifications, and audit records. Analytics owns computation only and does not write business data.
