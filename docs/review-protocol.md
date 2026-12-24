# D | R — team review protocol

## Ownership and access
- **Owner (Dmitry):** priorities, final release/merge/deployment decisions, spending and permissions.
- **Dot/Codex:** product design, implementation, integration and final validation. **Claude:** independent reviewer; implementation only for a separately assigned, non-overlapping issue.
- Private GitHub repository D-R is the single source. Claude's read access was confirmed by the owner at v188; write access and direct agent-to-agent messaging are not established. Exchange findings through PRs/issues when available, or owner-provided handoff. Never claim a review without an actual result.
- One issue per task: objective, acceptance criteria, test scope, owner and file boundaries. Work on `dot/<task>` or `claude/<task>`; no simultaneous edits to the same files, force pushes or direct main writes. Refer to AGENTS.md.

## Two-round review
1. Author opens a PR with exact head SHA, scope, changed files, tests actually run/results and limitations. Reviewer checks that exact SHA and reports `PASS` or `CHANGES REQUIRED`; each finding has severity (P0–P3), file:line, reproducible steps or evidence, impact and proposed fix. Distinguish proven issues from hypotheses. Review changed files first; expand only for justified risk.
2. Author fixes findings on the PR branch and reruns affected checks plus the agreed regression suite. Reviewer checks the new exact SHA, changed lines and relevant test evidence. Maximum **two review rounds**; unresolved blockers or disagreement go to the owner, not an indefinite loop. An approval of one SHA never approves a different SHA.

## Verification and release
Existing `.github/workflows/quality.yml` runs automatically on push and pull request. Open the PR's Checks tab or repository Actions → D | R quality checks; inspect results for the reviewed head SHA. There is no manual dispatch trigger. Run these commands locally as well where appropriate (Node 24, Python 3.12):
```sh
node scripts/build-admin.mjs
node --test tests/*.test.cjs
python3 tests/check-project-paths.py
node scripts/check-budgets.mjs
node scripts/build-preview.mjs
node scripts/prepare-mobile.mjs
```
For UI/backend changes add mobile/desktop navigation, console, accessibility, auth, safe demo data and sync checks as relevant; never claim backend/mobile validation that was not performed. Owner approves merge and deployment. Keep release history; report remaining risks and actual test scope.

## Security and cost
No tokens, passwords, PINs, live customer data or real demo transactions in Git, comments or shared prompts. No external source upload, paid model/API usage, expanded permissions or production deployment without explicit owner approval. Prefer diffs and targeted files; avoid duplicate builds, unnecessary model calls and automated agent ping-pong. Use existing tools and private repo only; do not activate paid services.
