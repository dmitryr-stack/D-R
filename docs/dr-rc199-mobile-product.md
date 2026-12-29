# D | R RC199 · Mobile product system

Intent: move the existing six-case mobile portfolio from a set of demos toward a coherent, task-first product experience. The owner has asked the engineering team to select and implement the strongest approach, without manual choice of variants.

Baseline: RC198 `c0ee1fac1d809c2c15ec13443fa0330dab232027` (381 Node regressions, 131 Chromium checks and 25 WebKit checks; 537/537). Earlier versions and deployed site are retained.

## Product choices
- Keep the existing HTML/CSS/JavaScript and app-only routes. Rewriting into a new framework or separate websites would add migration risk and cost without improving the user scenarios.
- Create coherent navigation, purposeful spacing, typographic rhythm and consistent interaction feedback; retain six distinct brand identities.
- Put the actual visitor/operator task before decorative content. Select the most useful real affordance: visit planning, a day/slot, a service quote, a bowl, or the next dance class.
- Keep estimates live, local and honest: published minimum/unknown prices, family tariff logic, local drafts only. No real bookings, orders or transmission; no paid or external model calls.
- Use native controls, responsive portrait layouts with narrow-width and landscape checks, keyboard focus, reduced motion and clear states. Do not equate browser emulation with a physical iPhone test.
- Preserve offline behavior, multilingual DE/EN/RU, previous routes, local storage data/permission boundaries and historical versions.

## Roles and gates
Coordinator integrates exact scoped file changes; independent task owners cover the gallery, two pools, Salon, Freshbites, and Plan/Dance. An independent reviewer sets user-centered criteria and inspects the combined result. No agent claims external-provider review or actual token savings without measurements.

Verify primary tasks in actual browsers at 320×740 and 390×844, wider desktop and other existing widths. A visible selector alone does not demonstrate above-fold access: evaluate task/quote bounds relative to the dock. Verify active state, actual amounts and draft boundaries, localized labels, reduced motion, route compatibility and owner-only gating. Retain all original Node, Chromium and WebKit assertions unless a deliberate changed behavior is superseded by a tighter measured test. Do not weaken safety or regressions to get green. Preserve initial gzip budgets (140 / 54 / 52 / 72 / 65 / 63 / 61 KiB); this is a code budget, not full network performance. Exact commit plus CI output and real rendered screenshots are required for delivery. Production release remains a separate decision.

## Tool strategy
Context Mode 2.2.25 and RTK OSS 1.4.0 are restored in a disposable local workspace and used only for public build evidence, never as the authoritative log. Review uses Apple HIG, Taste, Impeccable and Emil's principles; Cinetic is a future motion/launch-film reference, not a runtime dependency. The full raw log and exit status remain authoritative (RTK previously hid the reason of a synthetic failing assertion). No cloud model tokens spent; no external model or provider keys are connected. Qwen/Hermes and FreeLLMAPI pilots are separate, not product dependencies. Serena's language backend was previously unavailable; targeted source searches suffice for this repo.

Local baseline tools restored: Context Mode 2.2.25 indexed 41,469 bytes; three targeted questions returned the relevant evidence in 5,291 bytes. RTK OSS reported 113 bytes from the same raw test output; full raw evidence is preserved. These are byte measurements, not token savings.

Independent review (source only): identified live Plan overdue count not refreshing at the session-end minute and focus restoration to the wrong initiating control. Fixed both in the follow-up candidate with two regressions and explicit browser checks. Local full suite: 401/401, all budgets and paths pass. Exact-browser CI and physical/live gates remain separate.

Initial RC199 Chromium run (86d8645446d73be9a899bbd932b1ac671de54337) reported 136/141 passing. Five new assertions isolated a one-pixel narrow-pool CTA overlap with its dock, a wrong Freshbites test-only submit selector on two widths, and the intentional two-step Escape search behavior on two widths. Follow-up tightens narrow layout spacing, uses the actual submit button selector, and checks both Escape steps plus return focus. The Plan review patch also receives two extra Node regressions and the new clock/focus browser check. No old checks were removed or relaxed.
