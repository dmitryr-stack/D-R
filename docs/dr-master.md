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

## Independent architecture/security review (Claude, 27.12.2026)
Owner supplied a CHANGES REQUIRED verdict for b11c458edaff53a16d3ee8c820b6b037375ed283; README blob matched. No P0/P1 in reviewed scope; 2 P2, 3 P3.
- P2 confirmed: the old total-date cap could reject a future date when 200 historical records existed. Apply the 200 cap to current/future dates only, preserve all historical records (the planner reads them), distinguish limit and validation messages, show nearest saved dates first. A 512 KiB growth guard keeps the existing full configuration below the D1 2 MB row limit; no automatic deletion/retention change. Explicit edits/resets can still reduce oversized legacy configurations. Public historical data is not silently removed: saved notes are explicitly public and the planner needs historical settings.
- P3 fixed: normalize CRLF/CR before the note length check; ignore generated dist/drizzle/ output.
- P2 conditional: leave 0006 unchanged, since it may already be applied; standard D1 migration files accept SQL queries (see official Cloudflare migration docs), but the hosted Sites migration implementation and live migration journal are unverified. Verify a separate D1 copy with existing rows and its journal before deciding whether separators are necessary.
- P3 defense-in-depth: shared admin secret and owner scope are currently separated by authenticated identity, actor-bound session and owner allowlist; a separate owner secret could require configuration/session migration. Do not silently rotate credentials or lock owner access. Assess after live ingress identity-header stripping has been verified.
- Release remains blocked on proof that the actual ingress strips caller-supplied identity headers before forwarding, live D1 migration/data isolation, physical iPhone, and full exact-current-head independent verification. No prod deployment or live data mutation.

### Read-only live hosting observations
The GitHub candidate's .openai/hosting.json points to **D | R v188 Studio**, whose current live D1 DB exposes pilot admin/session/project/history tables but no flowdesk_order. The original deployed **D | R** site named in README exposes pilot_admin_session, pilot_project_config and pilot_project_history; no Flowdesk table or credential epoch is listed. Neither exposed migration bookkeeping in the available read-only database overview. The original site's environment contains the legacy pilot PIN/owner settings, not the candidate's DR_ADMIN_AUTH_MODE, DR_SITE_ORIGIN or DR_ADMIN_LIVE_SECRET. Studio contains its older admin PIN and origin settings, not the current candidate's required ingress mode/secret. These metadata checks establish that neither existing live database/configuration is evidence that the current master candidate has been deployed or that 0006 was applied. Do not select or overwrite a hosting target merely from the GitHub config. No table rows, secrets, or live writes were accessed. Actual ingress stripping and a live migration on an isolated copy remain NOT RUN.

## Flagship hub: next action, not decoration
- Linear-inspired quick project search by case name or localized category, accented/case-insensitive; no query persistence or external requests. Search stays scoped to Projects/Saved/Recent, with localized counts, empty state and one-tap clear. Enter focuses first result, Escape clears, Ctrl/Cmd+K focuses search on desktop.
- Things-inspired clearer focus hierarchy; project row tap targets and recognizable liquid-glass palette remain. Revolut-inspired numeric summary and bottom navigation retained rather than duplicated. Compact search surface uses existing theme tokens, 44px clear/touch targets, forced colors and reduced motion. All six cases, navigation, owner Workflow restrictions and production unchanged.
- Root CSS/JS and service-worker scoped cache advance to master-4. Add automated search and filter regression coverage at 320/390/1440px in DE/EN/RU. Physical iPhone and live ingress/D1 still not verified.
- Admin UX improvement from independent reviewers: saved current/future dates and past dates now have separate sections; past dates are paginated 14 per page and the selected historical date opens its relevant page. No retention rule, storage boundary, auth, migrations or live data changed.

## Native app home
Design references (not a world ranking): [Linear Mobile](https://linear.app/mobile) for direct actions and navigation; [Things Quick Find](https://culturedcode.com/things/support/articles/2803584/) for a calm hierarchy and integrated search; [Revolut 10](https://www.revolut.com/blog/post/revolut-10/) for a contextual home and direct shortcuts.
The home now prioritizes one real application card, opens the last visited case with one tap, moves statistics inside Profile, keeps a visible mobile dock, and retains localized local search/bookmarks, six app routes and desktop support. No auth, worker or D1 changes in this candidate.

### Glass and thumb-first stage
The root dock includes an accessible bottom Search action; the same local search control moves into a native HTML dialog on demand, with real case results and focus restoration. On mobile the search and profile dialogs are anchored to the bottom safe area. Layered frosted surfaces preserve opaque fallbacks, and 220–230 ms transitions honor reduced motion. Context-aware last-app selection runs locally; it is deterministic, not an external AI service, and does not send user data. The PWA uses native web controls, not a claim of native iOS Liquid Glass.

### Common application foundation
All six case apps and nine routes load one shared `assets/dr-native-foundation.css`, with an independent, offline-cached version and per-case palette overrides. One 44px touch target token, 220ms motion token, readable typography scale, blur/opaque fallbacks and thumb-first native dialog geometry govern the case chrome. Existing anchored context menus remain anchored; explicit picker/calendar/edit dialogs use bottom sheets on phone. The reference app has no home chatbot and no new provider calls. Measured asset cost stays under 1 KiB gzip per case. No framework replacement or business/data/auth changes.

### Owner reference visual pass
The three supplied mobile references guide the final look: light milky layered cards with calm hierarchy, full-bleed immersive real case imagery, and a near-black alternate appearance with a luminous central search action. Reuse existing case image assets rather than fabricated app information or copied reference logos. The shared foundation uses one frosted light dock for light cases and a dark stage for Dance; the app palettes distinguish the active product. The common token layer retains motion and transparency accessibility fallbacks.

### Owner-directed classic portfolio restoration
The owner requested the earlier D | R style shown in a screenshot: restored the existing blue/copper mirror-glass canvas, large three-part D | R hero and individual showcase cards above the utility list. The local search, recent/saved functions and six case routes remain functional after the showcase; no dock overlays the portfolio. Shared tested case design foundation remains intact. The Workflow demo card is still restricted to the owner build, including the original large CTA on mobile; do not copy the owner-only demo into the public build. The current public site retains its existing server and data.

### Immersive mobile case apps (owner request)
The classic D | R main screen, root HTML/CSS/JS and project showcase are not changed. All six mobile cases use the atmospheric full-bleed picture and dark glass visual grammar from the owner reference, with facility-specific colors, separate central primary actions and contrast-preserving controls. The five visitor apps add localized quick access and local last-task resume using existing routes; planner adds a real return-to-current-week action when viewing another week. No invented services, new remote data, model calls, bookings, payments or auth changes. Existing local drafts and task flows remain. Root service worker changes only to cache the new planner assets; cached app CSS/JS are versioned.
