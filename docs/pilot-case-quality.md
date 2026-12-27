# D | R — pilot case quality, iteration 1
Scope: six existing mobile cases. No new framework, no new dependencies, no
production deployment, no change to the portfolio HTML/CSS/JS or backend.
Schwaketenbad keeps its reviewed AQUA package. The other five use local generated
CSS instead of downloading all six brands' explicit style rules. The planner
shares the portfolio service worker: only its scoped CSS path and cache revision
are changed; all portfolio assets and worker behavior remain intact.

Design references (principles, not copied implementation):
- Apple Human Interface Guidelines — https://developer.apple.com/design/human-interface-guidelines/tab-bars
- Open-source Material Web button implementation — https://github.com/material-components/material-web/blob/main/button/internal/button.ts
- Material Web touch geometry — https://github.com/material-components/material-components-web/tree/master/packages/mdc-touch-target
- Web Vitals — https://web.dev/articles/vitals
- Playwright user-oriented checks — https://playwright.dev/docs/best-practices

Themed changes: mineral/forest Therme and compact seven-day calendar; precise
planner status cards; editorial espresso Salon; leafy ingredient choices;
lavender Dance controls. Touch feedback and system forced-color/reduced-motion
fallbacks are retained; dates, prices, booking semantics and sources unchanged.
No private competitor code copied. No additional pictures, fonts or external calls.

Regenerate: node scripts/compile-pilot-case-css.mjs
Verify: node scripts/compile-pilot-case-css.mjs --check
Run: node --test tests/*.test.cjs; node scripts/check-budgets.mjs
Existing browser CI checks 320 and 390 widths, individual CSS, tabs and error states.
Performance numbers are compressed asset estimates, not measured LCP or INP.
Pilot release remains gated on exact-head CI and independent review, real
device, real ingress header stripping, and D1 verification; no release asserted.

Review feedback: first Chromium run 117/118; Dance active-day surface was solid instead of the expected gradient. Corrected to two high-contrast aubergine stops, bumped its scoped asset/cache revision. Recheck required. AGENTS.md now specifies the six identities and exact verification gates.
