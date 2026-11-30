# AI usage and review record

This repository used Codex for implementation assistance. The human-directed prompts included:

- Build the WorkSphere vertical slice from the supplied four-hour plan.
- Add accessible project creation and deletion to the owner Projects page.
- Commit and push the created work.
- Add real Jest + Supertest integration tests against Docker Postgres and Redis.
- Perform mutation testing to prove the tests fail for broken concurrency, transactions, dedupe, tenancy, and refresh-family logic.

The final integration work was reviewed by intentionally mutating the implementation and running the named test:

| Mutation | Observed result | Change retained |
| --- | --- | --- |
| Remove task `version` predicate | Concurrent test failed with two 200 responses | Version predicate retained |
| Commit before `task_events` insert | Rollback test failed because title/version persisted | Transaction boundary retained; test now fails at an event-table trigger |
| Remove notification `ON CONFLICT` | Notification test failed on the unique constraint | SQL dedupe retained |
| Remove task `org_id` filter | Tenant test failed with 200 instead of 404 | Tenant predicate retained |
| Skip refresh-family revocation | Family-revocation assertion failed with 200 | Family revocation retained |

Real bugs found and fixed during this review:

1. JWT identity was stored as `sub` but task writes read `user.id`, producing a null `actor_id`.
2. Cross-tenant task access returned 409 rather than 404.
3. The Jest workspace script pointed at a non-existent local `node_modules` path.
4. The demo script resolved the evidence path incorrectly from repository root.
5. BullMQ rejects custom job IDs containing `:`; the deterministic ID uses `eventId-recipientId` instead, with the database uniqueness constraint retained as the second dedupe layer.

All database assertions use the Compose PostgreSQL service. Redis is checked with `PING`, and notification tests use the real BullMQ queue and worker.
