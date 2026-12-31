# Review rules
Kept from the team review protocol of 24 December 2026 (PR #2, branch `dot/team-review-protocol`). Outdated parts were left out: the v188 baseline, the old command list and the private-repository note. Current commands are in [AGENTS.md](../../AGENTS.md), the reply header in [HANDOFF_PROTOCOL.md](../HANDOFF_PROTOCOL.md).

## Before the review
- One task per pull request: objective, acceptance criteria, test scope, owner and file boundaries.
- The author names the exact head SHA, changed files, tests actually run with results, and known limits.

## Two rounds at most
1. The reviewer checks that exact SHA and answers `PASS` or `CHANGES REQUIRED`. Changed files first; wider reading only for a justified risk.
2. The author fixes the findings and reruns the affected checks. The reviewer checks the new SHA, the changed lines and the evidence.

Open blockers or disagreement after round two go to the owner. An approval of one SHA never approves another SHA.

## Every finding
- Severity P0 to P3, file and line, steps or evidence, impact, proposed fix.
- Proven problems and assumptions are kept apart.
- No review is claimed without an actual result, and no check is reported that was not run.

## Limits
- The owner decides on merge, release, spending and permissions.
- No tokens, passwords, PINs, customer data or real transactions in Git, comments or shared prompts.
- Prefer diffs and targeted files; avoid duplicate builds, needless model calls and automatic agent loops.
