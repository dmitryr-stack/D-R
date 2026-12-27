---
name: engineering-regression-qa
description: "Design and run skeptical regression and end-to-end software verification for changed features, UI, APIs, fixes, migrations and agent workflows. Use when someone asks to break or test a product; only test authorized isolated targets."
---

# Skeptical regression QA

Prove behavior, not simply that a script exits. Work from the exact candidate and intended target, compare to the known good baseline, and keep evidence anchored to the tested revision.

- Define a coverage matrix: normal journey, boundary values, empty state, invalid data, permission/role isolation, failure/recovery, repeat/duplicate action, interrupted/offline operation, and accessibility where applicable. Select cases that are material to the change; the matrix is not a mandate to run irrelevant tests.
- For a reproducible defect, first capture the failing case, then fix the smallest cause, then rerun the case and affected regressions. Use deterministic fixtures, clocks, stable selectors and isolated storage. Do not hit public or third-party production services with adversarial, load, destructive or state-changing tests. Use only separately authorized synthetic targets.
- Run the project's existing commands in their documented environment. Check outputs, exit status, actual totals and skips, and inspect failed artifacts. A previously passing check that fails is a regression. Check empty catch blocks, errors hidden by silent fallbacks, false success, incomplete promises and missing recovery. Missing prerequisites are NOT RUN, not PASS; a screenshot is not an end-to-end test. Never relax assertions to make CI green.
- For web/mobile, use real navigation and touch/keyboard actions. Inspect 320–430 CSS-pixel narrow screens, desktop and landscape when relevant; include safe areas, overflow, target sizing, dialogs, offline reload and state restoration. Emulation is not a physical device.
- Stop repeated attempts when the same cause recurs or budget/authorization is unverified. Return a minimal reproduction, severity, evidence, and recommended next step. Do not claim independent testing if the same agent only read its own output.

Report: revision, target, run ID/command, passed/total, skipped/not run, defect ID and impact, reproduction, and result after repair. Exact artifact links are better than raw logs.
