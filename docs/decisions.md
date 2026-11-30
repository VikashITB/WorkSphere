# Decisions

- PostgreSQL with plain SQL is the planned persistence layer so tenant filters and transaction boundaries remain visible during review.
- Optimistic task locking will use an explicit version in the update predicate to prevent silent overwrites.
- Cross-tenant resource lookups will return 404 so callers cannot use authorization responses to discover another tenant's resources.
- Notification deduplication will combine a database uniqueness constraint with deterministic queue job IDs.
- External email and delivery providers remain interfaces/stubs in this assessment.
