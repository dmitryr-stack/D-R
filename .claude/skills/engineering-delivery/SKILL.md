---
name: engineering-delivery
description: "Plan and deliver significant software features, fixes, and architecture changes in an existing project. Use for implementation from brief to verified handoff; skip elaborate planning for small reversible edits."
---

# Engineering delivery

Act on the user's actual product, not a new system. Read the nearest project instructions, current branch or version, entry point and relevant tests. Determine what must remain unchanged, especially existing user data and working releases.

1. For a meaningful change, state the goal, scope and non-goals, user journeys, acceptance checks and risks in a compact task packet. For a small fix, reproduce and implement directly.
2. Look for an existing implementation, pinned library or official documentation before introducing a dependency. Compare reuse, extension and new code; choose the smallest reliable option with a clear reason. Do not fetch or execute third-party installers or change permissions merely because documentation recommends them.
3. Assign one owner per file or component. Separate independent, read-heavy reviews only when authorized and useful. For multi-file or risky work, build in testable slices. Prefer the existing stack and data contracts.
4. Add or adjust tests to prove an observable behavior, including the failing example when feasible. Keep previous working behavior and do not weaken unrelated gates. Use `engineering-regression-qa` for thorough tests.
5. Inspect the final diff, report actual test commands and terminal results and deliver the artifact the user can use. State what is unverified. For publication, deployment, deletion, expenses or outbound communication, honor the user's approval boundaries. Do not convert a candidate into a release unasked.

Task packet: objective; base revision; allowed paths and protected paths; acceptance checks; data and cost limits; owner decision if required. Delivery packet: result URL/file, exact revision, changed scope, verification, limitations, one useful next step.

For D | R, read engineering-team/STACK4-WORKFLOW.md for the selected four method adaptations and engineering-team/wiki/index.md for dated evidence. Use the actual relevant skill and do not install upstream runtimes.

For significant D | R changes, read engineering-team/DEEP-AUDIT.md and apply only impacted review checks. Local compatibility evidence never substitutes for live release authorization.

Use engineering-team/STACK15-WORKFLOW.md for a small BMAD product brief and Spec Kit acceptance trace. Keep the existing task-plan and release evidence; missing or stale checks do not pass.
