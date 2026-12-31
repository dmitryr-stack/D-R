# Operating loop — team learning and recovery (28 Dec 2026)

Existing Engineering Team Kit v1.2 and existing GitHub/Drive, not a second platform or a model runner. The owner selected five practices: competence-based delegation, learning from evidence, interchangeable providers, one prioritized task board, and resumable work.

## Routing

Choose a task owner by demonstrated role-fit and verified access, then independent QA. For parallel execution use nonoverlapping case scopes (maximum six case reviewers); merge duplicate root causes once. Do not equate role templates, comments or test counts with authenticated provider quality. Track accepted findings, rejected/duplicate findings, test evidence, latency and cost only when measured. Do not rank providers on insufficient comparable evidence. The internal team can work now; Claude and Grok can review manually via the existing GitHub handoff. Perplexity can research public facts manually. Gemini remains pending validated free access. Do not invoke blocked providers, use paid fallback, or create a new external inference runner.

## One task board

Canonical board: private PR #69, [DR-IMPROVE-20261228](https://github.com/dmitryr-stack/D-R/pull/69#issuecomment-8157987046). Owner-only Google Drive Decisions journal records snapshots. Each task has id, exact revision, scope, role, priority, status, reproduction, acceptance evidence and checkpoint. States: queued → working → verified / blocked; verified means evidence on that revision, not deployment approval. If revision changes, preserve old evidence and revalidate impacted tasks. Resume from the last successful checkpoint, never replay a completed action. On failure, isolate root cause, apply smallest repair, add regression, rerun affected and full existing CI, and record a new exact SHA. No blind retries; no deployment/merge without release approval.

## First applied cycle: baseline 3ec9322

Six internal reviewers independently inspected actual case code; all six returned actionable findings, with one shared root cause across the two pools. These are internal agent findings, not new external AI replies.

| Task | Owner/scope | Priority | Reproduced | Acceptance |
| --- | --- | --- | --- | --- |
| DR-192-01 | Aqua + Therme | P2 | Berlin date/price remains stale across midnight | Real timer advances the selected valid day and price, preserves future selections, no one-second polling outside home |
| DR-192-02 | Planner | P3 | In-flight status tween persists on Reduce Motion flip | Cancel existing animation, preserve attendance, no new tween until enabled |
| DR-192-03 | Salon | P2/P3 | Price-question toggle cannot be deselected | Repeat tap clears question while retaining service and entered fields |
| DR-192-04 | Freshbites | P2/P3 | Russian chicken bowl search misses published Chicken | Localized aliases match while display and official prices remain intact |
| DR-192-05 | Dance | P2 | Trial email draft retains expired suggested date after start time | Invalidate stale draft at resume/action; retain name/course/level, never send real email |

The v191 root portfolio remains unchanged. Prior v191 CI 478/478 is historical for exact head 3ec9322. v192 candidate must have its own results; physical iPhone, ingress/D1, pool admin sync and external exact-head review remain separate gates. The public v190 version is unchanged.

## Learning and recovery

For each confirmed bug, preserve the original RED reproduction and the GREEN retest. Shared causes are fixed once, not counted as duplicate independent defects. New regression coverage is retained. Frontend performance budget remains unchanged; Planner-only animation logic ships only with Planner. GitHub CI and the existing 30-minute private monitor check exact revisions, never deploy automatically. When unchanged, reuse prior verified evidence and do not re-run costly work. Record every new task outcome/remaining gate in the existing journal, not a parallel knowledge store.
