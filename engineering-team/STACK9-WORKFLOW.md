# Stack9 — delivery, coordination and evidence-based practice

Three additional official Cursor plugin references, pinned in [STACK9-SOURCES.json](STACK9-SOURCES.json), extend Stack6 without replacing the existing project architecture or permissions. The adaptations are local, written for D | R and use the existing GitHub/Drive hub. No external runtime installed.

| Method | Existing responsibility | Practical offline check |
|---|---|---|
| Cursor Team Kit | Release / DevOps, QA | `tools/check_release_evidence.py`: independently sourced required checks on the exact candidate; diagnose before any bounded recheck. |
| Orchestrate | Coordinator, architect, developer, QA | `tools/check_task_plan.py`: scoped dependency graph and handoff evidence, independent verifier, no overlapping concurrent edits. |
| Teaching | Feedback learning, QA, coordinator | `tools/check_learning.py`: measured baseline, practice, retrospective and next checkpoint; no claim of retraining a model. |

Use the detailed check documentation: [release evidence](RELEASE-EVIDENCE.md), [task plan](TASK-PLAN.md), and [learning checkpoints](LEARNING-CHECKPOINTS.md). Tests use synthetic inputs, not customer data. A structurally valid report is not authenticated evidence or release authorization. Gather actual checks from the same head on the existing GitHub connector, verify artifact provenance, and report omissions as NOT RUN. The coordinator keeps actual tasks and the approved knowledge journal; plans and handoffs do not themselves dispatch tools, spawn workers or merge branches.

## Ordered application
1. Define scope, allowed file paths, exact base, criteria and dependencies. Keep a single execution owner per file, parallelize only genuinely independent work. Fresh read-only reviewers verify the actual changed head. On terminal failure stop and record a scoped failure handoff; avoid infinite retries.
2. Collect the required PR check set independently of its results; re-evaluate all required checks for each new head. Diagnose failed checks from raw logs and resolve narrowly. No stale pass, no bypass, no fabricated success. No automatic release; rollback and explicit owner approval remain separate.
3. At a meaningful milestone record a measured baseline and a specific skill gap, exercise the smallest realistic case, observe result and adjust the next milestone. Promote confirmed recurring findings to a regression test or project guidance only after review. Keep private reflections in the existing authorized journal, never raw chats or credentials.
4. Run `npm run test:team` and `npm run check:startup` plus relevant app checks. Exact-head local/CI results are necessary; device/live data remain separate gates.

Upstream Orchestrate requires a Cursor API key and Bun SDK infrastructure; Slack mirroring is optional upstream, disabled here. No cloud fan-out, SDK setup, external API, automatic installation, private session ingestion, payment or broader permissions. Upstream Team Kit's shipping and Teaching's suggested changes are references, not triggers for publication or autonomous modification of saved instructions.
