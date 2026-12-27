# D | R — Master v1

One canonical source tree, based on GitHub Flagship commit `392fb9ae294a839e6d80bea797359cfdcfba160f` (340 source files verified by Git blob SHA). Selected Focus features recovered from the owner-provided `DR_Focus(1).html`, SHA-256 `999de205a0781ad64e9d92b5f5ab87f849d3e642d2d9fa2834e67df0f75f5b40`.

- Keep all six cases, server-side administration and protected Workflow, migrations, existing native/PWA build, locale data, design, tests and original Git history.
- Integrate Focus bookmarks, recent list, profile, themes and local progress. Improve device-preview links and translated accessible labels; keep original native URLs and PWA caching.
- Pool home image, menu search on Freshbites, collapsible Salon prices, Dance evening filter and local ICS export, Planner and picker accessibility.
- Do not copy standalone data-URI assets, fake origins, disabled workers or embedded routing into the hosted source. No duplicate project, no copied user data or credentials.
- The original main and deployed site are not modified; old versions remain in Git/history until explicit cleanup of a verified duplicate inventory.
- Release only after isolated browser checks, physical iPhone, independent review, live ingress and data isolation checks. Tests on fixture data are not a production verification.

## Independent fact review (Perplexity, 27.12.2026)

- P1 resolved: PR names the application commit and the exact current head; CI evidence is attached to the checked SHA.
- P2: README explicitly says release candidate, not production-ready. iOS standalone calendar download requires physical-device testing. Every source asset revision must advance its HTML query token and all corresponding service-worker cache entries; when cache contents change, the scoped cache name advances. Master-2 updates only changed scripts and root cache.
- P3: tentative ICS intentionally does not invent an unknown duration; UTC conversion and 75-octet folding are tested. Full school name is provided in existing visually-hidden text rather than relying on aria-description; theme-color element is optional; device links use one localized action label.
- Initial Grok public request was NOT RUN (private URL returned 404). The owner then connected GitHub inside Grok and supplied the following review of the private PR. No independent Claude or Gemini code review claimed.

## Independent UX review (Grok, 27.12.2026)
- Owner-supplied Grok verdict: PASS with P2/P3 observations, no P0/P1 in UX scope, at exact head `13c5bcb8541afbfd7136701000c6eb515e5bc5cb`. Repository remains private. The actual current head and findings were checked independently in the source.
- P2 confirmed: narrow-screen visually hidden status receives the complete compatibility clipping pattern; root stylesheet and scoped cache advance to master-3.
- P2 checked, no product defect: portfolio.js render() already sets the close button's localized aria-label (Schließen/Close/Закрыть). Regression coverage added instead of duplicating the label.
- P3: add browser assertions for 320px keyboard sequence, forced colors and localized close names; do not treat emulation as physical-device/accessibility assistive technology validation.
- Still required: physical iPhone standalone ICS download, actual assistive technology and forced-colors/manual check, live ingress/D1 data isolation, independent source/security review. No release or production change.

- Follow-up CI at 5bdfd1f: 312/312 unit and 104/104 Chromium checks passed, including the new Grok test. WebKit 24/25 failed at 375px waiting for locator scroll stability. The test now uses an explicit instant scroll, requires stable geometry and actual link hit-testing for three consecutive frames, then dispatches a real touchscreen tap and asserts navigation. This is a test-harness correction, not a claim that the product is fixed or physical iPhone has passed; new CI is required.
