# AI Work & Eval v1
Date: 2026-12-26. Applies to D | R and can be adapted to BGK / BRUU!.
This is a versioned workflow, not an external AI service or a model integration.

## Run
From the repository root with Node 24, Python 3 and Git:
```sh
node scripts/eval-engine.cjs
node scripts/eval-engine.cjs --baseline /path/to/previous/report.json
node scripts/eval-engine.cjs --release --manual /path/to/reviewer-evidence.json
```
On Windows set PYTHON to the executable if needed. No new dependencies, API keys, paid model calls, network calls or production configuration are required by the runner. Existing project checks may build local artifacts.

The runner runs the six existing CI checks, measures elapsed time and writes a JSON report plus per-command logs in a temporary directory, printed at the end. Save the report outside the source tree to compare later runs. Automatic failure returns exit 1. Release mode also returns exit 2 when manual evidence is missing or the tracked worktree / revision cannot be verified. Default CI checks automation only; a green check is not release approval. Reviewer evidence is a declaration, not independently verified by the engine.

| Gate | Expected result |
|---|---|
| Admin build | Exit 0 |
| Regression suite | Exit 0, report actual TAP totals |
| Project path isolation | Exit 0 |
| Asset budgets | Exit 0 (source size estimates, not Lighthouse) |
| Preview build | Exit 0 |
| Native preparation | Exit 0 (not signed IPA/APK) |
| Physical mobile | Reviewer evidence on 9:16, touch targets, navigation, no clipped controls |
| Browser | Evidence for six public routes, offline behavior, locales, owner preview isolation |
| Security | Independent private-host ingress, live auth and migration evidence, no production mutations |
| Independent review | Exact revision, findings and owner release approval |

Manual evidence sample (replace revision and evidence with real values; never commit personal data or secrets):
```json
{
  "revision": "EXACT_GIT_SHA",
  "checks": {
    "mobile": {"status": "NOT RUN", "evidence": "Physical device unavailable"},
    "browser": {"status": "NOT RUN", "evidence": "Browser test pending"},
    "security": {"status": "NOT RUN", "evidence": "Private host not verified"},
    "review": {"status": "NOT RUN", "evidence": "Independent review pending"}
  }
}
```
PASS / FAIL / NOT RUN only. A missing required check is never PASS. Compare the same scope and environment across versions. Regression means a previously passing check now fails; new failures are separately visible. No baseline = null. Rework cycles and cost stay null unless measured. Record model ID/version, input/output token counts and provider-reported cost separately when available. Do not equate time with dollars.

### Confirmed starting baseline
PR #67, head `28aaef6487807f3a5b91de10fcaa4e0d0e6df8a3`:
[GitHub Actions PR run 146](https://github.com/dmitryr-stack/D-R/actions/runs/51950947059) reports success for all six original steps, including the regression command. PR text claims 294 tests; this number is not independently established by the workflow step list. Physical iPhone not independently verified. Do not treat this as a published release.

## Codex ↔ Claude handoff (manual, exact revision)
1. Owner/implementer creates an issue or draft PR with objective, scope, prohibited changes and 3–5 acceptance checks. Use a separate branch, no direct pushes to main.
2. Implementer fills the following packet:
   - Task ID / repo / base SHA / head SHA / PR URL.
   - Scope and changed files; expected behavior and non-goals.
   - Eval report location or CI run URL; PASS/FAIL/NOT RUN for each gate.
   - Known limitations, risks, explicit review question.
3. Independent reviewer checks exact SHA, runs relevant checks separately where possible and responds:
   - Verdict: PASS / CHANGES REQUIRED / INCONCLUSIVE.
   - For each finding: severity P0/P1/P2/P3, file:line, evidence/reproduction, suggested fix.
   - Independently run commands + outcomes; untested areas; review SHA.
4. Implementer fixes defects on a new commit, reruns Eval and asks for re-review. No merge/deploy until applicable gates and owner approval.

This handoff is ready to copy into Claude. There is no confirmed Claude API/repository connection, no automated review execution, and no secret stored in Git.

## Model routing and measurement
Start with deterministic tools rather than a model where practical. Code implementation and build/test: Codex; independent architecture/security critique: Claude when separately connected; factual verification: source-backed search; visual UI: browser + human device acceptance; creative BRUU! work: specialist media tools and reference-based human review. These are starting roles, not a measured model ranking.
For a real routing benchmark use the same three representative tasks, input, acceptance checks and budget for each candidate: small bugfix + tests, architecture review with seeded defects, and a mobile UX acceptance audit. Record:
| Run | Model/version | Required checks passed/total | Defects missed | Rework cycles | Elapsed seconds | Actual cost |
|---|---|---|---|---|---|---|
| Pending | Not yet run | — | — | — | — | — |
Prefer models that pass all mandatory gates; then fewer missed defects and less rework, then cost/time. Do not claim a winner until comparable reports exist. No paid benchmark or local LLM setup until API access/budget or hardware is confirmed.

## Knowledge base
GitHub is canonical for code, evaluation rules and version-specific technical decisions. Keep a single document index in a connected Drive when available, linking the exact GitHub revisions instead of duplicating code or private artifacts. Do not copy secrets, credentials or customer data. This document and the existing AI Work Standard in Library are the initial references; Drive access is not confirmed.

## Other projects: reusable acceptance checklist
- BGK: real opening times and special days sourced/date-stamped, exact price arithmetic, DE/EN/RU, offline indication, mobile route navigation.
- BRUU!: scene and version ID; audio/lip-sync evidence at frame/second level, intelligibility, warmth/timbre, first seconds, canonical character proportions, visual continuity, permitted source assets. Compare with reference as quality criteria, not copying. Publication remains blocked until critical review passes.
