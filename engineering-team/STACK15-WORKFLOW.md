# Stack15 — seven external engineering stacks, one D | R process

[STACK15-SOURCES.json](STACK15-SOURCES.json) maps the seven requested references onto the existing Engineering Team Kit. Four methods are already present; three additional ones are adapted locally. No duplicated agent templates, SDKs, global hooks or paid models. Existing Stack12 controls, app architecture and public RC210 stay intact.

| Reference | What we actually use | Where |
|---|---|---|
| gstack | Exact diff, QA, release evidence and rollback | [Stack4](STACK4-WORKFLOW.md) |
| pstack | Minimal behavior-preserving change, architecture and measurements | [Stack4](STACK4-WORKFLOW.md) |
| ECC | Scoped roles and skills, context and cost discipline | [Provenance](PROVENANCE.json), existing team kit |
| Superpowers | Test-first regression, debugging, independent review | [Workflow](../docs/superpowers-six-case-workflow.md) |
| BMAD Method | Clear product goal, scenarios, explicit limits, acceptance and consequential decisions | [Product brief](PRODUCT-BRIEF.md) |
| GitHub Spec Kit | Trace acceptance IDs through independently scoped tasks, contract checks and exact-head test evidence | [Spec trace](SPEC-TRACE.md) |
| OpenHands SDK | Explicit agent/workspace/tool and evidence envelope as an offline method; not the external execution engine | [Agent envelope](AGENT-ENVELOPE.md) |

## One ordered path, not seven conflicting orchestrators

1. Product and UX: articulate the user problem, primary scenario, constraints, non-goals and measurable acceptance IDs using BMAD's concise brief. The existing coordinator resolves ordinary reversible decisions and escalates only consequential ambiguity.
2. Architecture: map stable acceptance IDs to the existing task plan and contract tests with Spec Kit's trace. Do not equate implementation tasks with verified acceptance. For small fixes a compact brief and one regression test suffice.
3. Development: use current Codex or the authorized existing tools under the local agent envelope. Do not install OpenHands, create a new paid account or grant credentials. A valid envelope is not a sandbox and does not authorize or execute tools.
4. Testing: Superpowers TDD/systematic debugging and gstack exact-head QA remain the same. pstack keeps the change small; ECC reduces redundant context; existing Thermos, release and task-plan validators stay in force.
5. Delivery: Stack12 visual/quality gates remain separate, including physical iOS/Android and approval requirements. A passing metadata linter does not authenticate evidence, promise 60 FPS or grant deployment. The existing GitHub/Drive journal is the source of truth, and absent evidence stays NOT RUN. Stack12 compares screenshots by the largest RGB channel difference and times loading with a monotonic clock from goto to load under a fixed date; this came from the release-validation work in PR #73, whose four CI jobs passed on bb062cf. The earlier Salon 320px timing failure (3142ms against 2500ms) is historical; every candidate on dot/dr-bodensee needs its own CI result, and pull requests into it run the visual comparison.

Run `npm run test:team`, `npm run check:startup`, existing Eval Engine, and relevant browser tests. Local fixtures remain synthetic; do not transfer code, personal data or logs to external providers. All seven public source links refer to distinct tools or methods, not seven independently active paid engines.

Backend contract or data-boundary change: run [Reverse API observation](REVERSE-API-WORKFLOW.md) on the same local-only synthetic revision before handing evidence to QA. This is a new capability of the existing backend-contract reviewer, not a thirty-first model.
