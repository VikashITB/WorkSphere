# Mutation-testing evidence

These mutations were performed before this document was added; they are recorded from the review results in `docs/ai-usage.md` and were not rerun for this documentation task. The date is the recorded review date, 2026-11-30.

| Change made | Test expected to fail | Observed failure message/result | Date |
|---|---|---|---|
| Removed the task `version` predicate from the update query | `concurrent PATCH requests with the same expectedVersion return exactly one 200 and one 409` in `apps/api/test/integration.test.ts` | Concurrent test failed with two 200 responses | 2026-11-30 |
| Committed the task update before inserting `task_events` | `rolls back the task update when the database fails before task_events insert` in `apps/api/test/integration.test.ts` | Rollback test failed because the title/version persisted | 2026-11-30 |
| Removed notification `ON CONFLICT` deduplication | `marks a notification sent exactly once when processing the same notification twice` in `apps/api/test/integration.test.ts` | Notification test failed on the unique constraint | 2026-11-30 |
| Removed the task `org_id` filter | `enforces tenant isolation, owner-only access, and refresh-family revocation on replay` in `apps/api/test/integration.test.ts` | Tenant test failed with 200 instead of 404 | 2026-11-30 |
| Skipped refresh-family revocation on token replay | `enforces tenant isolation, owner-only access, and refresh-family revocation on replay` in `apps/api/test/integration.test.ts` | Family-revocation assertion failed with 200 | 2026-11-30 |

AI-assisted tests can pass while asserting the wrong behavior or while never exercising a safeguard. These mutations deliberately removed the five critical protections and confirmed that the real integration tests detected each regression, giving evidence that the tests fail for the failure modes they are intended to prevent.
