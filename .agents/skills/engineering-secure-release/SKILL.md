---
name: engineering-secure-release
description: "Plan and check software release readiness, data migrations, authentication, secrets, CI/CD and rollback for an authorized project. Use for security audits or deployment preparation; never treat it as permission to deploy."
---

# Security and safe release

Separate the candidate, isolated test environment and live production. Identify who can read or mutate data, where credentials live, and which deployment is being targeted. Verify target identity rather than relying on a filename or hostname.

- Inspect input handling, authorization at every data boundary, tenant isolation, session behavior, request origin and secret exposure. Test only with authorized synthetic accounts and fixtures. Redact logs, and use existing secure secret references; never paste credentials, private source or customer data into public tools.
- Review dependency provenance, pinned versions, scripts/hook permissions and migration order. Check actual schema compatibility, rollback strategy and backups before proposing changes. A successful local SQL test does not prove a live migration or ingress behavior.
- Require exact version, reproducible build/tests, browser/device evidence when material, independent review scope, rollback plan and known limitations. Preserve previous working releases and do not silently broaden permissions.
- If publication, deployment, deletion, spending, communication or data migration needs approval, prepare the exact target and scope and stop before the irreversible step. Existing green CI and an earlier approval for another version are not permission. After approved action verify the live result using non-destructive checks.

Report: current target and revision, verified gates, unverified gates, privacy/security blockers, rollback route, and release recommendation. Use NOT RUN for missing physical devices, live auth or isolated DB evidence.

For significant D | R changes, read engineering-team/DEEP-AUDIT.md and apply only impacted review checks. Local compatibility evidence never substitutes for live release authorization.

For D | R, use the Team Kit-derived exact-head release evidence check in engineering-team/STACK9-WORKFLOW.md. Treat missing, stale or not-run checks as outstanding; never auto-merge or deploy.
