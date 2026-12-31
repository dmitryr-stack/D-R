---
name: engineering-api-data
description: "Design or review API contracts, database schemas and migrations, validation, caching, idempotency, and data consistency for an authorized software project. Use for backend and integration tasks, not live data changes."
---

# API and data contracts

Trace real client/server calls and data ownership before proposing changes. Use the existing API, schema, persistence and auth mechanisms; do not introduce a new backend or state library if the current one works.

- Define a contract: resource/operation, actor and ownership, valid inputs, response and error shapes, null/empty handling, pagination/limits, idempotency, time-zone and monetary precision, cache semantics and versioning. Validate at the server boundary, not only in UI. For external API details verify the pinned provider's official documentation.
- Check concurrent requests, repeated form submissions, stale/offline reads, timeouts, permission mismatch and retries. Retries must stop at a known limit and be safe/idempotent. Explicitly surface failed writes; don't show success for a swallowed exception or fallback.
- For migration changes compare actual current schema and ordered migration journal on an isolated database with synthetic data. Prefer additive changes, expand/backfill/contract in phases where necessary, and prove that older clients remain compatible. Destructive changes or live backfills require separate approval, backup and rollback evidence.
- Use deterministic contract fixtures and integration tests on the real function paths (including negative ownership and validation examples). Avoid test-only duplicate implementations. Do not fetch or expose secrets, customer rows or live records through an external service. No real bookings, orders or payments in demos.

Return the contract, source paths, evidence of expected/error states, known limitations, and whether a physical/live deployment or migration is still NOT RUN.
