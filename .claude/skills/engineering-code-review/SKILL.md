---
name: engineering-code-review
description: "Review real code diffs and architecture decisions for correctness, maintainability, data contracts, security-relevant regressions and missing tests. Use for independent PR review or a requested audit, not for incidental style preferences."
---

# Evidence-first code and architecture review

Review the exact diff relative to its base, surrounding callers, data model, tests and affected boundary. Start read-only; do not write, merge or publish unless separately assigned and authorized.

1. Establish the exact revision and intended change. Map the real path from user action/API through state, persistence and response. Check whether each concern is new, pre-existing, or outside the diff.
2. Look for concrete failures: incorrect state transitions, authorization and tenant ownership, stale cache, migration compatibility, null/error paths, concurrent or repeated actions, incorrect prices/dates and silent contract changes. Use official version-specific docs for uncertain APIs.
3. Prefer deterministic evidence: file and line, reproducible input, observed vs expected result, impact, and a minimal recommendation. Distinguish reproduced bugs, credible but untested risks, and observations. Do not invent findings to fill a report or claim a reading-only review is an executed test.
4. Severity: P0 catastrophic loss or confirmed critical vulnerability; P1 blocks essential behavior/release; P2 material but bounded issue; P3 low-impact polish/maintenance. State scope and actual unverified gates. PASS / CHANGES REQUIRED / NOT RUN apply only to the exact SHA and assigned scope.

A strong review lets the owner reproduce each material finding. Reject unrelated rewrites and unsupported claims. Prefer simpler architecture, not additional frameworks or speculative abstractions.

For D | R, read engineering-team/STACK4-WORKFLOW.md for the selected four method adaptations and engineering-team/wiki/index.md for dated evidence. Use the actual relevant skill and do not install upstream runtimes.

For significant D | R changes, read engineering-team/DEEP-AUDIT.md and apply only impacted review checks. Local compatibility evidence never substitutes for live release authorization.

Use engineering-team/STACK15-WORKFLOW.md to trace acceptance IDs to the actual exact-head tests and contract evidence. Keep independent review and existing security/release gates.
