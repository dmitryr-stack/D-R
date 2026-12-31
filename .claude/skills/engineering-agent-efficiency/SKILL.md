---
name: engineering-agent-efficiency
description: "Coordinate an AI engineering team, route model work, optimize context and time, and measure reliability/cost for multi-step tasks. Use when choosing agents or managing model budgets, never to initiate an unapproved provider or paid call."
---

# Agent orchestration and resource efficiency

One coordinator keeps the objective, scope, current revision and decision rights. Use one agent for straightforward edits. Split work only when there are independent outputs and the user has authorized delegation; keep parallel write ownership disjoint. Real external models and native agent roles are distinct; a role name is not evidence that that provider ran.

- Start with deterministic commands for search, calculations, lint, test and diff. Retrieve a narrow file list, then expand only for a specific evidence gap. Reuse verified results for the same SHA and environment. Do not reread giant logs or unrelated chats; keep raw artifacts in their approved location and send concise pointers.
- Role routing: coordinator/planner sets acceptance; implementation owner makes changes; independent reviewer checks correctness/security; adversarial QA reproduces regressions; UX reviewer evaluates screens/tasks; facts reviewer checks primary sources; performance reviewer measures resources. Use only needed roles.
- Pass a minimal packet: task ID, exact base/head, approved scope, file pointers, constraints/cost caps, concrete question and expected output. Do not send private source, identifiers, credentials or customer data to unapproved APIs. Use existing hub and permissions.
- Honor the user's budget; for free-only work validate current free pricing/quota and runner cost before calling an API, use the exact allowed model ID, no paid fallback and no retry on blocked access or nonzero price. If not confirmed, NOT RUN. Never bypass a denied workflow through another runner or provider.
- Measure actual run IDs, model/version, input/output tokens, seconds, checks passed/total, findings confirmed, rework cycles and provider-reported cost separately. Use null/NOT REPORTED when absent. Compare like-for-like tasks, not invented percentages or loaded estimates. Do not claim all agents are online without evidence.

Checkpoint between phases: goal, decisions, exact revision, evidence, open blockers and next action. Drop obsolete alternatives and repeated output; retain the user's approval boundary.

When a machine parses reviewer replies, include the exact envelope in the task request, not just a prose description. In a generic project use `references/HANDOFF_PROTOCOL.md` within this skill as a reference and `tools/check_handoff.py` for offline metadata validation; adapt to an existing project parser rather than introducing a second mailbox. Valid metadata is not authenticated model identity or release approval.

For D | R, read engineering-team/STACK4-WORKFLOW.md for the selected four method adaptations and engineering-team/wiki/index.md for dated evidence. Use the actual relevant skill and do not install upstream runtimes.

For D | R multi-task plans, apply engineering-team/STACK9-WORKFLOW.md and the local task-plan validator. Validate real dependencies and disjoint write scopes; the validator cannot dispatch agents.

Use engineering-team/STACK15-WORKFLOW.md for isolated agent envelopes. These local checks are not a runtime, a permission grant, or an external SDK setup.
