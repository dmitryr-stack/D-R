# Design and release notes (historical)

## ai-workflow.md

### AI Work & Eval v1
Date: 2026-12-26. Applies to D | R and can be adapted to BGK / BRUU!.
This is a versioned workflow, not an external AI service or a model integration.

#### Run
From the repository root with Node 24, Python 3 and Git:
```sh
node scripts/eval-engine.cjs
node scripts/eval-engine.cjs --baseline /path/to/previous/report.json
node scripts/eval-engine.cjs --release --manual /path/to/reviewer-evidence.json
```
On Windows set PYTHON to the executable if needed. No new dependencies, API keys, paid model calls, network calls or production configuration are required by the runner. Existing project checks may build local artifacts.

The runner runs the six existing CI checks, measures elapsed time and writes a JSON report plus per-command logs in a temporary directory, printed at the end. Save the report and reviewer evidence outside the source tree to compare later runs. Ignored build output is not treated as source evidence. Automatic failure returns exit 1. Release mode also returns exit 2 when manual evidence is missing or the worktree / revision cannot be verified before and after the run (including untracked non-ignored inputs). Default CI checks automation only; a green check is not release approval. Reviewer evidence is a declaration, not independently verified by the engine.

| Gate | Expected result |
|---|---|
| Admin build | Exit 0 |
| Regression suite | Exit 0, positive TAP count, every test passed, zero skipped/todo/cancelled; missing totals block |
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

##### Confirmed starting baseline
PR #67, head `28aaef6487807f3a5b91de10fcaa4e0d0e6df8a3`:
[GitHub Actions PR run 146](https://github.com/dmitryr-stack/D-R/actions/runs/51950947059) reports success for all six original steps, including the regression command. The job log independently confirms 294 tests, 294 passed, 0 failed. Physical iPhone not independently verified. Do not treat this as a published release.

#### Codex ↔ Claude handoff (manual, exact revision)
Reuse the [existing review workflow draft in PR #2](https://github.com/dmitryr-stack/D-R/pull/2) and its [versioned protocol](https://github.com/dmitryr-stack/D-R/blob/b75b8c665f8e83bda5fb36d4ca42871ed1040428/docs/review-protocol.md). The owner had confirmed Claude read access at v188; direct messaging, write access and current access are not verified. Maximum two review rounds; never claim an independent review without actual evidence.

Handoff packet: task ID, repo, base/head SHA, draft PR URL, changed files, objective, non-goals, CI/eval evidence and explicit review question. Reviewer returns exact SHA, PASS / CHANGES REQUIRED, severity P0–P3, file:line, evidence/reproduction, impact, suggested fix, actual test results and limitations. Unresolved blockers go to the owner; no merge or deployment without owner approval. Do not copy secrets or customer data.

#### Model routing and measurement
Start with deterministic tools rather than a model where practical. Code implementation and build/test: Codex; independent architecture/security critique: Claude when separately connected; factual verification: source-backed search; visual UI: browser + human device acceptance; creative BRUU! work: specialist media tools and reference-based human review. These are starting roles, not a measured model ranking.
For a real routing benchmark use the same three representative tasks, input, acceptance checks and budget for each candidate: small bugfix + tests, architecture review with seeded defects, and a mobile UX acceptance audit. Record:
| Run | Model/version | Required checks passed/total | Defects missed | Rework cycles | Elapsed seconds | Actual cost |
|---|---|---|---|---|---|---|
| Pending | Not yet run | — | — | — | — | — |
Prefer models that pass all mandatory gates; then fewer missed defects and less rework, then cost/time. Do not claim a winner until comparable reports exist. No paid benchmark or local LLM setup until API access/budget or hardware is confirmed.

#### Knowledge base
GitHub is canonical for code, evaluation rules and version-specific technical decisions. Keep a single document index in a connected Drive when available, linking the exact GitHub revisions instead of duplicating code or private artifacts. Do not copy secrets, credentials or customer data. This document and the existing AI Work Standard in Library are the initial references; Drive access is not confirmed.

#### Other projects: reusable acceptance checklist
- BGK: real opening times and special days sourced/date-stamped, exact price arithmetic, DE/EN/RU, offline indication, mobile route navigation.
- BRUU!: scene and version ID; audio/lip-sync evidence at frame/second level, intelligibility, warmth/timbre, first seconds, canonical character proportions, visual continuity, permitted source assets. Compare with reference as quality criteria, not copying. Publication remains blocked until critical review passes.

## bgk-mobile-guide.md

### BGK mobile visitor guide

Base combined DR candidate PR13. Three venue cards remain Schwaketenbad, Bodensee-Therme, Rheinstrandbad. Preserve existing imagery, color themes, course links, calculations, hash routes, native vertical scrolling, and DE/RU/EN selection. No live occupancy telemetry or new fare/timetable assertions.

Patterns studied: official [Bäderland Hamburg](https://www.baederland.de/baeder/alle-baeder/alsterschwimmhalle/), [Berliner Bäder](https://www.berlinerbaeder.de/baeder/detail/stadtbad-mitte-james-simon/), [mattiaqua App](https://www.mattiaqua.de/mattiaqua-app/), [Zürich badi-aktuell](https://www.stadt-zuerich.ch/badi-aktuell) and [SWM Auslastung](https://www.swm.de/baeder/auslastung). Adopt concise hours/tariffs/directions, not those services' content or brand. Occupancy is shown only when a reliable source exists; BGK explicitly has none.

Official venue sources linked in guide: [Schwaketenbad times/prices](https://www.schwaketenbad.de/zeiten-preise), [contact](https://www.schwaketenbad.de/kontakt-schwaketenbad), [Bodensee-Therme prices/times](https://www.therme-konstanz.de/sauna/preise-zeiten), [Rheinstrandbad](https://www.konstanzer-baeder.de/strandbaeder/rheinstrandbad). Existing guide prices are indicative, managed overrides are demo, unknown seasonal opening is not inferred. No actual provider-side booking or location permission is required for baseline route.

Local Chromium in 844px iframe height at 320/375/390/430 CSS widths: all three cards and compare visible with no horizontal scrolling; inherited 204–207px cards corrected to approximately 130–136px. At 320/390 all three venue detail pages showed no root/app horizontal overflow, four 60px primary rail controls, one date input, one schedule countdown (Rhein season pending), no duplicate rail extras. Shared date change reflected in prices; Therme bath tariff open; contact hash aliases opened details. Direct map destination, address/phone and known parking visible; no geolocation permission requested. Two-tap solo comparison and family disclosure verified. These are desktop Chromium CSS viewport checks, not actual iPhone Safari / touch / safe-area or native device tests.

## dr-calm-guide-navigation.md

### Calm case backdrops and BGK visitor navigation

Stacked on PR20 exact 6199a5ec81d018ccecd6b73ea05ad5ce7a5723f2. DR gallery HTML and studio CSS are byte-identical; root SW updates only the Plan asset URL/cache and retains the DR gallery image in offline cache. Existing protected Flowdesk and separate synthetic CRM are unchanged.

BGK pool detail has six distinct destinations: Overview (visible compact Start with full accessible label), Times, Prices, Courses, Directions and Profile. Existing mounted section switching remains instantaneous and reselect is idempotent. Contacts remain grouped with Directions via original contact hash. Courses are now mounted without remounting header or losing category/date context; other pools show actual previously available offers and truthful no-confirmed-course-schedule notice, with operator link. Profile is local-only settings in German/English/Russian, links to existing saved-visit planner, ticket-file wallet, saved courses, family-pass calculator, pool history/dining/contact/help and the all-pools launcher. No login, new profile storage, real data or booking. Original deep links remain meaningful. Overview keeps scheduled countdown and compact today-hours/indicative adult price, while redundant course/More links relocate to the relevant destination.

BGK hub and working scenes no longer use decorative photographic wallpaper or water lines. Hub cards have distinct quiet colour gradients; buttons and reading surfaces remove decorative photo backgrounds. Actual embedded course photos and existing content/history remain, no SBB branding. Other cases only adjust existing effective page backgrounds: Plan pale cyan/sage/cool-blue without water photo; Salon warm cream/caramel; Fresh ivory/botanical sage; Dance charcoal/copper. Existing photos of real content remain; Flowdesk gradient was already restrained. Asset query/cache versions are synchronized.

#### Evidence
212/212 full tests, build, static preview, all nine code-size budgets (BGK 171.5/180 KiB) and native asset preparation pass; tests include six destination/hash mapping, profile boundaries, course content preservation, scope of case backgrounds and offline cache. Four real local Chromium CSS portrait frames 320×568, 375×667, 390×700, 430×844: dock 60px, six controls 52/61/64/70×56px respectively, zero horizontal overflow, fixed sibling dock meets app bottom exactly. Schwak six tab clicks at all four widths confirmed correct hash, active state and exclusive screen (Directions plus its contact group), no input focus. Category Erwachsenen returns two results and remains selected with heading after Profile round-trip. Profile changes DE→RU→DE, saved-courses link opens real local list, existing FAQ/help dialog focuses Close. Therme tested all six at 320, Rhein at 390; no fabricated courses. Wide desktop 1363px Profile deep link retained all seven mounted sections, no overflow. Hub computed gradients contain no URL, decorative pseudo layers hidden. Other four cases each at 320 and 390 show computed simple body gradients and zero horizontal overflow; Salon/Fresh/Dance meaningful image elements still present. Browser screenshots visually checked. No physical iPhone, actual ticket file, live location or timetable, commercial ingress/D1 or signed native app tested.

Known non-goal: existing narrow Dance label Probetraining can line-wrap awkwardly; not a new layout regression or part of these background changes.

#### Independent read-only review
Review only the exact PR21 commit returned by GitHub, no modifications. Verify navigation hashes, mounted course/profile/filter state and timing, DE/EN/RU, previous routes preserved, no hidden-section activity regression or fabricated courses/account, correct semantic accessible active tab and safe-area; validate all five backgrounds only remove decoration, existing embedded content and DR root preserved; verify versions and offline cache query mapping. Check security boundaries: no new auth, private CRM, server, schema, external booking or data changes. Separate local evidence vs actual iPhone/production release gates; do not treat tests as proof of deployment. Report concrete file/line findings and recommendation; Claude has not run.

## dr-case-task-design.md

### Case-focused task design candidate

The DR root and both public data/auth boundaries remain unchanged. The four cases below can be reviewed and approved individually; no merge or deployment is implied. BGK is not modified in this work. Separate pool product decisions are out of scope.

#### Freshbites & Coffee

Both web and app start with their own brand and a real task above the small editorial illustration. The mobile app has distinct Start/Karte/Bowl/Besuch destinations with one round active icon. The menu presents a grouped list; existing categories, counts and three valid style-selection controls are preserved. Ingredient options are grouped, with a two-column fallback at 320px to avoid splitting German words. The existing local draft, price caveat and official ordering link retain their original semantics. No real order or payment.

#### THE SALON

Both web and app use warm champagne/balayage surfaces and a compact starting action. The app removes the photo wallpaper; existing photos remain editorial content and the team photograph is not hidden or replaced. Grouped service entries still prefill the local appointment draft and price question. Optional time/note fields are disclosed on request, and the required fields and visible local-only demo warning remain. No actual appointment or message is sent. No invented service prices.

#### DANCE4YOU and Belegungsplan

Dance has a distinct Start and four icon+label tasks. The managed dated notice remains visible across tasks, and home-only links/footer stop following every task. Its published course selection, pricing and draft route are unchanged. Plan uses the same compact round-icon vocabulary on its existing three pool/club selectors, without changing data, week, statuses, conflict handling or business rules.

#### Verification

Managed Chromium measured Fresh/Salon app at 320×568, 375×667, 390×700, 430×844; all checked client widths equalled scroll widths, dock links 55px high and active Home visible. Fresh 320: 4 filtered bowl cards, existing choose buttons 84×44, Chicken→Bowl prefill and locally saved draft; final ingredient control dimensions 122/122/249×44px with German labels intact. Salon 390: all three service rows 135–136px high; Balayage→appointment prefill with price hint, collapsed optional fields, local sample draft contains DEMO and Balayage, no input autofocus. Mobile web Fresh430/Salon320: editorial images 150/145px; first primary controls y329/y292, no overflow. Dance320: five 57×54 controls, 27 course rows, footer hidden on course tab, single dated notice. Plan390: three 117×58 controls, 24px icons and same KW52 after tab switch. Actual screenshots were inspected; physical iOS/Android, native signing and live hosting were not verified. All case data remains local demos in static preview.

## dr-compact-comparison-controls.md

### Compact comparison controls

Stacked on PR19. BGK comparison had a legacy selector with two IDs overriding the intended preset grid, so three unevenly sized pill buttons had widely varying gaps; it also kept expanded child controls when switching to an adult preset. The revised three-choice segmented preset group uses equal-width 44px buttons and aria-pressed, explicit custom group state for 3+ adults, two coordinated rows for date/arrival/duration/adults, child/family disclosure that opens only for a family selection (can still be expanded manually), remembers last custom family counts, and does not reset date/time/duration. The seven-day table follows the three main results. Existing rates, sources, group pricing, last-entry conditions, calendar and directions retained. No attendance, booking or live occupancy invented. Mobile uses one native scroll surface, a sticky 44px Close and safe-area-aware height/padding; desktop retains dialog.

Dance course style/audience stay visible as two same-size native controls at narrow widths; no filter logic changed. Flowdesk authenticated filtered CSV action now sits next to search/status rather than after at most 500 entries. All other case forms checked for existing logical grouping; no unnecessary change. Owner/security/storage/D1 unchanged.

#### Measurements
Actual local Chromium four frames 320×568, 375×667, 390×700, 430×844. Baseline 320: dialog y24–568; old flex presets 56/82/115px wide with gaps, Close 42px, adult preset following family retained an open 262px family section, result start y640. New: dialog y0–568, equal 88×44px segments, 44px Close, adult result starts y376 (other widths y359). Natural wheel to scrollTop 374 shows all of Rheinstrandbad (y243–347) and sticky Close unchanged y6–50. Family selection expands only relevant fields; setting age counts 3 and 1, selecting solo (both zero, collapsed), then family restores 3 and 1. No horizontal overflow in any tested frame. Gallery→App→Compare EN opens three existing pools, two illustrative winter amounts (€20, €38) and Rheinstrandbad season pending. No authentic GPS/location/booking or network operation.

Dance baseline narrow stacked 141px filters, revised 66px, each 44px high, no overflow for all four frames; Modern+Kinder gives 2 courses of 27 and reset restores 27. 430px unchanged. 210/210 full suite including two new comparison regression tests, worker build/static preview/all 9 budgets/native prepare. BGK budget 168.8/180KiB. Cache query versions updated together with worker cache keys; no public CRM, QA fixture, real data or secret in artifacts. These browser CSS frame measurements are not a physical iPhone Safari or signed native app check; production ingress/D1 are still unverified.

## dr-concept197.md

### D | R RC197 — task-first case architecture

Baseline: fully tested RC196.1 (`387fd0a9b00abb16c61ba5082bec4bfacddc38f1`). This is an independent candidate, not a live release. Keep D | R root, actual business data, local persistence safeguards, route contracts and functioning capabilities. Make mobile home screens decision-oriented, with a clear path to the relevant task, useful real data and secondary visual storytelling rather than decoration-first screens.

#### Design principles
- Tide Guide: the visit state/time/conditions must be immediately comprehensible.
- Things 3: focus and progressive disclosure rather than a crowded schedule.
- Revolut / Trade Republic: prominent trustworthy figures and direct actions.
- Airbnb: a concrete service choice that leads into the relevant task.
- ClassPass: available classes and course selection before marketing imagery.

These are public product design principles, not copied proprietary code or identity. Keep current offline HTML/CSS/JavaScript, no new framework, paid service, new data source, server change or real transactional action. Preserve accessible touch targets, keyboard/focus restoration, localization, reduced motion and forced-colors. Each case must have a concrete task-flow or information-architecture change as well as a visual change. Verify all routes, budgets, Node tests, Chromium and WebKit; a physical iPhone and live backend remain distinct unverified gates.

#### Implemented Mobile Only scope
- D | R gallery: six portrait mobile app previews and one canonical launch per case. The previous website/app dual choice and desktop/tablet mockups are removed; the brand, lookup, saved cases and intake remain.
- All pool and planner entries use one app UI; previous `view=web` links continue to function as legacy links to the same application.
- Salon/Fresh/Dance legacy root pages are minimal same-origin app redirects with allowlisted languages and task anchors. No old website is rendered; separate Salon standalone code is retired from the candidate. Existing versions remain available in Git history.
- Pools: live visit dashboard before photo, Therme actual selected-date estimate and direct calendar.
- Plan: actual weekday focus toggle, full names, same weekly schedule and status data.
- Salon: actual consultation choice carries selected service into local draft; no booking sent.
- Fresh: actual published bowl choices select the existing radio and open builder; no order.
- Dance: actual next class, Berlin date/time rollover checked before selecting the local trial draft.

Local verification: 370/370 tests (new behavior and legacy mobile-only contract, not prior web-mode assertions), full build and preview, all 9 asset budgets, 32/32 team kit checks. Repeat Chromium/WebKit and current screenshots before marking candidate ready.

## dr-facility-integration.md

### Six independent case products

The DR gallery directly links two distinct facility products (`/schwaketenbad/` and `/bodensee-therme/`) plus Belegungsplan, THE SALON, Freshbites and DANCE4YOU. No intermediate review page, no legacy umbrella card or public route, no Rheinstrandbad case. The new facility pages share a compact task engine and a data-date disclosure, but keep separate navigation, namespace and operator-specific services. `?view=app` selects one active screen on a phone; `?view=web` presents the whole document. Official course/operator links remain external and do not imply reservations or live telemetry.

The old public route, code tree, regular fare module, unused old gallery assets and old administrator UI are removed. A retired route returns 404 even with an owner session. Generic admin history, revision checks, owner-secret/session controls and the private Flowdesk remain. Flowdesk back/logout targets retained Belegungsplan admin. All six pre-existing D1 migrations are unchanged; no history/records or remote database are deleted, rewritten or migrated. The two new pools are read-only demonstrations with local date/course choices; no old managed configuration is silently imported. Root public build has no private Flowdesk card. The owner-only preview package adds only the original fictional-data CRM and its explicitly labeled first card, outside Git source.

#### Verification

194 tests at integration baseline. PR24 had 222. Retired 42 legacy-only tests: 37 in deleted umbrella-only modules (25 guide, 2 GPS, 3 voice session, 4 sauna voice, 3 old fares), 4 old guide-specific editor/API behavior tests, 1 old dock crest test. General authorization, revision, owner isolation, rate limits, offline cache, local demo forms, navigation and build gates remain; 14 net replacement/additional tests cover new facility modes/data/category, date, tariff, family and sauna exception calculations, local saved courses and expired dates, restoration, gallery separation/absence and owner-return/404. Existing root gallery structure tests strictly expect six current cases and no legacy route. Local asset path verifier, nine customer/root route budgets plus the second pool route (10 total), server/static build and native asset preparation pass; old source/client/native/preview route absent.

Managed Chromium: PR25 checked all six tabs of both facilities at 320/375/390/430. Integrated PR26 retested both new facilities at those viewport widths, six visible dock controls min 49px, no horizontal overflow; independent mobile active screen and continuous web mode, actual price views (10 EUR Schwak and 19 EUR thermal on the sampled weekend), correct scoped return from gallery app to its card. Root 320/375/390/430 and desktop1100: exact six customer cards, private Flowdesk first only in preview, localized app/web links, no overflow. A stale URL constructor and narrow gallery-tile constraint were discovered and corrected in the browser re-test; mobile entrance animation no longer temporarily hides a card. Fresh selected Chicken into Bowl, Salon Balayage prefilled the local request, Dance 27 courses with home footer hidden, Planner Sportvereine preserved KW52, synthetic Flowdesk orders rendered. No application errors in the last browser run; extension metadata notices are not application errors. Physical iPhone/Android, signed builds, real ingress and remote D1 remain unverified. No paid services, publication or merge.

## dr-flagship-references.md

### D | R — flagship reference iteration

Independent design interpretation, no copied code, graphics or third-party library. The six apps keep their individual D | R Liquid Glass themes and the existing navigation and functionality. Linear informs the dark Workflow view, with one warm accent and semantic status badges; Things 3 informs readable title hierarchy and clearer list spacing; Revolut informs tabular currency figures, the primary value card and the existing one-tap bottom navigation. Workflow follows the device's light/dark preference. The original theme remains in light mode. No account data, API contract or public release changes.

The original reviewed commit is 5dc08a2050973f969f7d4a4bcd2e0efdc823777b. This is a separate iteration, not a production replacement. Physical iPhone and independent review remain required before release.

## dr-mobile-flagship.md

### DR mobile usability: follow-up to PR 14

Reference: SBB's publicly documented [mobile design system](https://digital.sbb.ch/en/design-system/mobile/overview/) and [design principles](https://digital.sbb.ch/en/design-system/getting-started/designing/). This is not a copy of SBB's identity, framework, ticketing or data. No external runtime dependency or new database.

#### Targeted improvements
- BGK portrait facility content uses the full available width; four labelled 56px thumb-reachable tabs (Overview, Hours, Prices, Directions) have an active line and current-location semantics. The app content stops above the bar; safe-area space is reserved and existing scrolling, deep links, three venues, rates/notes, date inputs and secondary content remain. Desktop and landscape existing presentation remain. Reading-position selection corrects a reproduced issue where a longer nearby hours section was incorrectly selected at the top of the overview.
- Dance mobile navigation now has direct Prices, in document order; four labels and existing locale translations. A delayed clipboard response cannot claim a prior draft was copied after that draft was invalidated.
- Freshbites shows the actual number of visible menu entries (not inventory or availability), updated on filter, language and demo-offer changes. Original builder and external ordering boundaries remain.
- Salon includes fixed-tab scroll padding so focused form actions and the generated draft can be brought above the bar.
- Planner names the displayed week and date interval in its picker accessible label; a day without scheduled sessions is visibly marked and retains the existing edit path.
- No changes to gallery branding, Flowdesk authorization or real data; the separately assembled owner-only preview keeps its synthetic CRM exactly as before.

#### Verification
193 automated tests plus paths/build budgets, static/adaptor build and native preparation. Public assets and corresponding service-worker revisions changed together. Managed local Chromium CSS iframe checks at 320/375/390/430 outer widths: all three BGK facility pages use the full iframe width, zero document/app horizontal overflow, bar top 780 and content bottom 776 at 844px height; all four labels present, 56px targets, current selected section correct after taps. Initial focus BODY. On other scrollable routes Chromium's scrollbar consumes 15px; no horizontal overflow in gallery, planner, Salon, Freshbites, Dance or synthetic CRM. Dance Prices tab selects its section; Freshbites Bowls filter returns 4 items and stays 4 after RU locale; Salon synthetic draft visible with bottom ~710px vs tab top 790px and focus on copy button; Planner week label updates across year boundary. No application errors observed in captured browser console (extension metadata error excluded). These are Chromium viewport measurements, not physical iPhone gestures, iOS Safari safe-area validation, remote ingress/D1 or native signed binaries. No production deployment or approval to release.

## dr-mobile-interaction-quality.md

### DR interaction quality, native-like refinement

This follow-up uses the existing DR design and PR17's separate, fast phone screens. It does not imitate another app's identity, assets, data or proprietary behavior. No dependency, backend, database, or paid service added.

#### Findings and scope
- Reproduced PR17 Salon generic skip changing the fragment to ambiguous `#screen`, leaving focus on BODY; later Back could restore the wrong panel. Phone generic skip now focuses the visible task heading without changing history. Dance's specifically labelled course skip still opens Courses. In-panel navigation moves focus to the destination heading, never to editable input. Bottom tab retains focus. Repeated same-tab tap is intentionally idempotent and preserves scroll/filter/form (user confirmed), no duplicate history entry. Releasing/returning the other case retains in-memory selections; new tab opens its own root. Desktop/no-JS remains unchanged. Scroll observers no longer schedule empty RAF work in discrete phone mode; native scrolling and return swipe remain.
- Reproduced by deferred mock: BGK location request resolving after user left Directions could open Maps because the hidden panel stays mounted. Leaving Directions cancels only pending handoff; hidden fallback never launches external Maps, subsequent explicit request works. Expanded bus panel no longer ticks while an ancestor task is hidden; returning to Directions resumes already-mounted state. No actual user location or real bus request made in QA. Official external links unchanged.
- Schwaketenbad already provides nine courses in Kinder/Erwachsene/Aqua, registration opening/status, price, selected slot, save/reminder and external operator shop. Course cards now say `Details · 100 €` / `90 €` using the existing fee instead of misleading `Buchen` (they open details, not a reservation), with price/date verification note. Category selection updates only the list, not the header/dock, keeps accessible focus. Detail close returns to the selected card; unsaved chosen date retained in memory for that session; saved dates keep existing local-only behavior. Therme/Rhein `Bad entdecken` are not a verified swimming-course catalog, so existing official attractions/links retained rather than inventing courses. No actual booking.

#### QA and evidence
207/207 automated tests, six-worker offline simulations and exact asset query revisions, server/static builds, native asset prep, route and all nine load budgets pass. Gzip KiB: gallery 116.6/140, BGK 168.0/180, Plan 43.6/50, Salon web/app 33.5/35.8 of 45, Fresh 31.2/33.2 of 45, Dance 32.5/32.5 of 45. Existing owner-only preview CRM remains byte-identical to PR17; no protected CRM, auth, DB, migration or data changes.

Actual managed local Chromium CSS iframe checks 320×568, 375×667, 390×700, 430×844 (desktop scrollbar can consume 15px). All 3 pools, Salon/Fresh/Dance, Plan, gallery and synthetic CRM: correct active task and zero horizontal overflow; BGK scroll area ends at dock top and tab stays active. The actual gallery App→Schwaketenbad route was tested. Before/after Salon 320: skip #screen/BODY → #leistungen/services-title; internal price CTA BODY → booking-title; repeated active appointment scroll reset 469→0 before, preserved 469→469 after. Fictitious note and selected service survived Contact→Appointment; real browser Back restored Contact. BGK natural wheel scrolled 402px without dock movement, repeated Price tap preserved position; Times→Price switched accurately. Plan repeat preserved scroll 383 and KW53; switching pool preserved week and moved to new task root. Dance course CTA focused trial-title, selected modernkids and Monday filter remained 7 on return. Fresh Veggy selection and four-result Bowls filter remained. Synthetic CRM search retained across Views; same view retained scroll 173; unchanged preview implementation. Schwak Adult category focus returned to Adult button, 24 Apr 09:00 remained selected on reopening after previously reverting to 23 Apr 18:00; focus returned to source course card. Russian Aqua action labels fit all four sizes, zero overflow. All other venue service routes retain truthful content.

Local sampled event-to-first-requestAnimationFrame: prior PR17 9–22ms, repeated in this QA with correct active state (e.g. Salon 15.5ms before → 13.9ms after internal CTA, Contact 6.6ms; Therme Prices 16ms, Rhein Times 6.2ms, Fresh 12.7ms, Dance 11.2ms, Plan 19.1ms, synthetic CRM 10.2ms). Host scheduling varied (one BGK 51.8ms and a 36ms sample), so no universal latency claim. Native wheel scroll did not switch active task, and dock coordinates remained constant. Passive local harness sampled 14 frames following one BGK wheel event: 16.7ms median/16.8ms max; other multi-iframe samples varied 33.5–66.7ms median and up to 150ms max, some incomplete. These are host browser event/RAF observations, not physical iPhone smoothness, sustained FPS or slow-network benchmarks. Captured console no app errors (extension noise excluded).

Physical iPhone/Safari browser chrome, hardware touch momentum, real GPS/live bus success, signed native binaries, actual ingress and remote D1 remain unverified. No production deployment. Keep draft gated by physical device and release verification.

## dr-mobile-lifecycle.md

### Mobile task lifecycle

The DR root and case identities remain independent. One interaction contract governs the case adapters: explicit task selection, one active destination, no reset on reselect, instant navigation, retained user inputs, and background work suspended when it is no longer useful. No global domain store or new framework is required.

| Event | Policy |
| --- | --- |
| Initial direct link | Open the requested task; no keyboard autofocus. |
| New task entry | Show the selected task immediately; scroll to its initial position. |
| Same active task | No new history entry and no scroll or filter reset. |
| In-document Back/Forward | Restore the saved history entry and scroll offset, including a one-frame correction for native traversal. |
| BFCache pageshow | Preserve the visible task and browser restoration; never unconditionally scroll to zero. |
| Viewport mode change | Keep the route selected, expose all sections on desktop. |
| Hidden managed view | Do not start a network request. Coalesce forced refreshes until visibility returns. |

`project-scroll.js` implements the shared mobile route/history/focus contract for Salon, Freshbites and Dance4You. Freshbites menu-to-builder uses `dr:navigate`, not a second history implementation. The planner owns its selected week and pool; tab offsets are keyed by week/pool, preserving business state and new-week semantics. BGK uses its own inner task screen and time data: the overview countdown alone gets second-level refresh, minute-level schedule/date/bus/compare tasks remain independent, and returning to overview repaints immediately. Managed public data refresh is shared and pauses while hidden. The owner CRM server routes remain authorized, independently validated, and do not share case business state. Its isolated fictional-data preview stores view offsets in memory without placing client information in URLs. No real data is used.

Regression: deterministic VM tests exercise duplicate reselect, exact repeated-history entries, BFCache pageshow, hidden countdown at minute frequency, daily rollover, planner per-week view offsets, and hidden managed refresh coalescing. Managed Chromium at 320×568 measured Dance course offset 1872 → probe 0 → Back 1872 after addressing actual native traversal timing. This is desktop Chromium CSS viewport QA, not physical iOS Safari or a native signed build. Production ingress, D1 and owner authorization gates are unchanged.

## dr-mobile-task-screens.md

### DR mobile task screens and quick switching

#### Why
The reported phone issue was reproducible in PR16: the BGK facility screen mounted all sections into one scrolling document while the active Overview tab remained selected. The fixed footer was positioned independently with an estimated bottom reserve. On the same short viewport the prior gallery/app section navigation used smooth scrolling, which travelled through intermediate tasks.

#### Implementation
- BGK portrait shows one task at a time; contact remains part of Directions and existing contact hash aliases open the disclosure. Hidden sections stay mounted (no network, no remount on each tab; selected visit date and controls survive), but are removed from visual and accessibility layout. Desktop/landscape keep continuous sections. Tab action updates the hash once, content and semantic current state synchronously; normal history, external links, native scroll and return swipe remain. The dock is a flex sibling of the scrolling content, uses the real available dynamic viewport and one bottom safe-area inset. 48px controls, compact crest, no overlay; secondary pages use same dock. Portrait route animation is removed. No change to rates or venue data.
- Salon, Freshbites and Dance app-only portrait pages show the selected task and existing home content via their brand; no-JS/desktop and ordinary web pages retain their complete continuous content. No extra tab or duplicated entry. Direct links, browser history and Freshbites programmatic Bowl choice are handled synchronously. Inputs stay mounted and preserve values; no auto-focus on editable inputs.
- Planner explicit pool switch resets scroll to current week top without animation, preserving KW and data. Week picker outer dialog scrolls on short viewports, preserving the current-week action. Gallery mobile section menu jumps directly and language popover scrolls within viewport.
- Separately assembled owner-only synthetic Flowdesk preview retains the same six fictitious seed orders, namespace and protected production implementation. Explicit preview view switches reset scroll and reserve bottom scroll padding; nothing is sent to any CRM backend. This preview-only refinement is not in the public Git tree.

#### Verification
203 automated tests include new phone task visibility/history/desktop fallback, BGK contact/instant selection/flex dock, Planner/Gallery immediate navigation and existing six-worker simulated offline URL/cache regressions. All nine budgets pass (KiB gzip): gallery 116.6/140, BGK 167.5/180, Plan 43.6/50, Salon web/app 33.5/35.4 of 45, Fresh 31.2/32.8 of 45, Dance 32.1/32.1 of 45. Paths/manifests, admin build, static and native asset preparation pass; no paid additions.

Managed local Chromium responsive CSS iframes: 320×568, 375×667, 390×700, 430×844 (scrolling pages may have a 15px desktop scrollbar). No horizontal overflow across gallery, five cases, web/app entrypoints and synthetic Flowdesk. All three BGK facility overviews show exactly one section; bar total height 54px, content bottom equals dock top (514/613/646/790 respectively). All 48px BGK targets; other app 52px, Plan 56px. In the actual gallery selected Projects then BGK App, Schwaketenbad Overview; no calendar appeared. Times and Prices selected separately, current state correct, date Dec 28 persisted while switching, contact alias opened and secondary Courses navigation remained intact. Salon, Fresh, Dance direct fragment entries selected their sole panel and heading remained below measured 56px header. At 320×568 Salon synthetic draft copy button bottom 451px vs dock top 507px; Fresh filter and Veggy choice activated only Bowl with selected ingredient; Dance selected Modern Kids/7 Monday classes and direct trial target. Planner deep scroll 383→0 on pool switch, 500px short picker fully accessible. Root header bottom 44px, Projects target top 54px after explicit tap. Synthetic CRM Orders→Clients selected and scroll reset; no app console errors captured (browser extension excluded). Wide browser 1348/1363px retained all Salon and BGK sections.

Measured local browser instrumentation on real click events: event to first `requestAnimationFrame` with correct active panel, not tool overhead or an actual iPhone benchmark: BGK 10.1–22.1ms; Salon 20.1ms; Fresh 9.8ms; Dance 9.5–10.9ms; Plan 9.7ms; gallery Projects 10.8ms; synthetic Flowdesk 9.3–9.7ms. No smooth-scroll intermediate task. Measurements are sampled local frame scheduling, not loading-network time or a slow-network benchmark.

Not verified: physical iPhone Safari/browser chrome/safe-area pixels, platform keyboard behavior, native signed builds, real ingress or remote D1. No production deployment. Inspect on an actual iPhone before commercial release.

## dr-price198.md

### D | R RC198 — mobile calculators and guided service selection

Based on RC197.1 mobile-only candidate. No production deployment or real bookings.
- Schwaketenbad and Bodensee-Therme: existing tariff rules, native count controls, visible group size and indicative totals. Family/pricing rules are not replaced with flat multiplication.
- THE SALON: four service goals, stylist/master, people range, clear minimum/fixed/unknown prices, guided local recommendation and unsent appointment draft. Rule-based, not an external AI connection.
- Freshbites: quantity × actual configured single-bowl total, including priced additions. The local saved draft still represents one bowl.
- DANCE4YOU: guest session estimate, €15 × 1–10 classes, no implied discounts or contracts.
- Belegungsplan remains an operational mobile cabinet without invented prices.
- Product directions: business assistant (local Salon prototype), mobile operations (planner), App Rescue (mobile-only redesign).
All prices are snapshots/estimates and subject to confirmation with the operator.

## dr-rc195.md

### D | R RC195 — integrated mobile reliability and presentation

Base: v194, commit 2e206aedbb54f8aada9a6d42ef7bb2258a98ecfc; incorporates the already verified Freshbites draft safety commit 19904dc10b27720bf29497d5ea7cd3fdf609a48a. Existing working release, data, six routes, and project identities are not changed.

| Surface | Improvement |
| --- | --- |
| D \| R | Brand, service caption and signature occupy separate grid cells; invalid project briefs focus and identify the incorrect field; no data is sent. |
| Schwaketenbad & Bodensee-Therme | The calendar follows the selected visit date, and local storage failure reports session-only mode. |
| Belegungsplan | Reject a stale day edit before saving and recheck after overlap confirmation; preserve more recent records. |
| THE SALON | Clear a remembered price request for a changed managed service identity (not a description change); prioritize mobile hero photo and add local fallback. |
| Freshbites | Preserve newer draft, make repeated identical saves idempotent and recheck before reset. |
| DANCE4YOU | If the displayed class date has rolled over, show the new date and require another export tap rather than silently exporting a different week. |

Evidence: 358 local Node tests (335 at v194; 23 additional), independent case checks, both CSS compilation checks, all nine compressed initial asset budgets, paths, build, static preview, mobile assets, and 32 offline team-kit tests. Exact-head browser CI is needed; local browser not available. These are demo data flows, not real bookings. LocalStorage stale-value checks are not atomic cross-tab transactions. Real device, live pool admin sync, ingress/database and production deployment are separate gates. No paid calls, new dependencies or permissions.

## dr-signature-mobile-nav.md

### DR signature mobile navigation

Each of the five demo apps has a distinct code-native crest on its existing active navigation item: water-blue BGK, teal schedule board, champagne-balayage THE SALON, botanical Freshbites, and copper spotlight Dance4You. No copied SBB visual assets, geometry, fonts, frameworks or data. The same accessibility states (`aria-current`/`aria-pressed`) drive the crest; a short opacity/scale transition and rounded active panel change with selection. Reduced-motion disables the transition. Existing labels, relative links, vertical scrolling, keyboard activation, scope and business data remain. On phones in portrait the existing three planner pool-selection buttons move to a fixed bottom dock with reserved final-day and undo-toast space; tablet/desktop/landscape retain the existing planner layout. No changes to Flowdesk or its owner gate.

#### QA
- Managed local Chromium CSS iframe widths 320/375/390/430 (844px height): zero horizontal overflow in all five cases, including all 3 BGK venues. Chromium's scrollbar consumes 15px on scrolling pages; these are actual browser CSS measurements, not physical iPhone Safari tests. All 56px BGK/Plan and 52px Salon/Fresh/Dance tab heights measured; crest 7px, opacity 1 only when selected (after transition), and current ARIA updates after taps. BGK bar top 780 and scroll content bottom 776. Plan bar top 776 and last calendar bottom 763.6 at max scroll, undo toast offset 78px. Plan pool keyboard Enter works. Fresh Bowl/Besuch, Salon Termin/Kontakt, Dance Preise/Probetraining (Russian labels), BGK Preise/Anfahrt tested, no editable-field autofocus. Found and fixed a CSS specificity conflict that would otherwise stretch the planner dock over the viewport. No application console errors observed in captured browser logs; extension metadata warnings excluded.
- Root service-worker issue independently reproduced: entry HTML requested `belegungsplan/logic.js?v=30`, cache only allowed v31. Corrected exact query, revised cache namespace, and strengthened existing Node VM offline test to also navigate the root page and verify each literal CSS/JS/manifest request resolves from the service-worker cache in simulated offline conditions. Six worker scopes pass; no actual slow-network benchmark or physical offline device test asserted.
- All 9 first-load asset budgets remain under threshold: gallery 116.4/140 KiB, BGK 166.9/180, Plan 43.6/50, Salon web/app 33.5/34.8 of 45, Fresh web/app 31.1/32.2 of 45, Dance web/app 31.5/31.5 of 45. Tests, admin build, path checks, static preview and native asset preparation pass; no signed app, production ingress or remote D1 tests.

## dr-visitor-density.md

### Focused visitor density and task control corrections

Stacked on PR21 exact 07379cec55d1d11ad9c1c4c13e504e814ec0ede0. No main, deployment, auth/schema, root DR or synthetic CRM changes.

BGK Overview groups scheduled status/countdown/today hours/indicative adult price into one readable surface; existing compare action moved from each pool's Prices section into Overview (hub remains available), no duplicated ID or extra action. All existing comparison, date/rate/season-source logic unchanged. Six real dock destinations retain stable independent panels; active icon uses an original rounded 36px highlight, larger 24px icon and full aria labels. Removed legacy heading badge (photo is no longer present) and actual remaining Thermе calendar photo texture; calendar is an opaque readable group, with normal/exception/closed days and selected state intact, date input 44px and responsive week targets >=44px. At 320 the week wraps 4+3 rather than squeeze. Other actual mounted photo backgrounds and decorative pseudo layer removed, embedded course imagery unchanged. Existing scheduled opening/closing, no live telemetry, rates explicitly indicative.

Dance compact visible Probe / Trial / Пробное, full locale-translated accessible name, original #probe and all course/booking draft logic unchanged.

#### Actual verification
215/215 full tests, build/static/native assets and nine budgets (BGK173.3/180 KiB). Local Chromium at 320×568, 375×667, 390×700, 430×844: 0 body/app horizontal overflow, six 52–70×56px tabs, 61px dock meets app bottom, actual comparison text and 52px button even at 320, direct open of existing three pools and Close restores focus. Computed mounted interior photo URL count zero for all three (excluding embedded image and SVG UI controls). Dance localized 71–98×52px targets no label overflow, actual link opens trial with proper full aria label.
Therme screenshot-specific 390×568 and 390×844: one 374px opaque calendar, no heading box, no photo, entire actual last notice visible in short frame, 47×44px weekday targets; 320 wraps to 66×44px, date input 44px. Dec31 special hours 09:00–14:00/10:00–14:00 confirmed; natural wheel at 320 scroll68 with last notice visible, repeated active tab retains scroll68/dock unchanged. Switching Prices preserves selected Dec31 and returning Times retains selected day (changed-tab scroll starts at top in this version). Physical iPhone Safari momentum, production ingress/D1, signed native apps unverified. No unrelated cosmetic changes or SBB assets.

## dr-visual196.md

### RC196 — six distinct mobile art directions

Baseline RC195 `a3300ae768c8e588400a8c8013764e71f3799a68`; original D | R landing and all case business logic retained. Individual mobile redesign, responsive layout, existing original local images, no external dependencies or data.

- Schwaketenbad: electric cyan, deep-water cards, asymmetric radius, midnight dock with mint active action.
- Bodensee-Therme: warm travertine, evergreen glass, copper active dock and editorial serif typography.
- Belegungsplan: cobalt operations mast, decision-first full-width weekly KPI, three semantic status mini-cards, precise calendar rails.
- THE SALON: espresso and caramel editorial typography, split photography folio on wider phones, asymmetric service and booking cards.
- Freshbites: market editorial lime/emerald, asymmetric hero photo, bold price summary, menu-card and ingredient-chip structure.
- DANCE4YOU: late-night stage with warm marquee accent, asymmetric poster, magenta/amber actions, distinct readable schedule cards.

Scope: portrait mobile styles (up to 860 px). Existing desktop/web styling and user actions preserved. CSS source and compiled case-local bundles are versioned for offline use. Explicit reduced motion and forced-colors fallbacks remain unchanged.

Verification before GitHub CI: 358/358 local Node tests, supported build/preview/mobile routes and all nine compressed initial asset budgets, both compiler checks. Browser CI and visual inspection pending. Physical iPhone and live backend remain separate gates. No deployment, no production data change, no new paid service.

First RC196 CI: regression 358/358, WebKit 25/25, Chromium 128/131. Actual 390px screenshot revealed dark Salon hero text. Retained new design, corrected the CSS specificity/actual text fill, restored layered gradient and subtle shadow on Plan calendar and Fresh builder, kept accessible original week chip tone; added browser contrast test at 320/390/430. Reverification required.

## dr-workflow-status.md

### Workflow order stages

Owner-only CRM name changes to Workflow; internal path `/admin/flowdesk`, environment, owner identity, session and storage keys remain compatible. The sole quick status selector exposes Neu, In Bearbeitung, Wartet auf Rückmeldung and Erledigt. Waiting counts as open. Historical cancellations remain readable and editable without changing status; new cancellation is rejected. Alle Status includes historic cancellations and does not silently clear an explicitly visible client/search filter. Card editing is direct, deletion requires explicit confirmation inside edit.

0006 extends the order status CHECK with `waiting` and copies all existing records including revision/owner. Apply in a fresh local D1 first; verify existing historical rows and second application no-op. No destructive rollback migration: restore a verified database backup only if an approved production migration fails, or keep schema superset and use a compatible worker that understands waiting. Never downgrade a database with waiting orders to an older worker without a reviewed migration plan.

The private preview uses synthetic records and browser-only storage, not real CRM data. No payments/payment ledger included. Live ingress, remote D1 backup and migration verification, actual iPhone and independent security review remain release gates.

#### Current three-stage revision

Neu, In Bearbeitung and Erledigt are the only new selectable or writable states. Existing D1 `waiting` rows remain intact for rollback/history and are read, counted, filtered and exported as In Bearbeitung; their IDs, cents and revisions remain unchanged until an explicitly authorized order update. Old read-only `waiting` filters resolve to active; new writes of `waiting` are rejected. Historic cancellations remain distinct and excluded from order values. There is one top `Auftragswert gesamt` metric and customer status values are mutually exclusive amounts, not payment records. No schema migration or remote database change is required. The synthetic local preview migrates legacy status labels while retaining valid existing records.

## flowdesk-task-screens.md

### Flowdesk task screens

Stacked on PR18. Existing owner/session/credential, origin, revision, row owner, export and CSP rules are unchanged. Overview renders only aggregate counts, non-cancelled total and status distribution. Orders is the sole create/edit/status/CSV/actions screen; edit/new/error/success destinations remain Orders. The formerly duplicated edit icon is removed; a direct edit link is available with JS disabled. Client directory search is local within the authenticated response, with open and closed counts and expandable individual order links to Orders. Each link preselects the matching UUID; normal search and filtered export remain available. No client-wide mutation or deletion, no new storage or remote schema.

#### Verification
- 208/208 tests in the full suite including exact view/controls boundaries, individual order drilldown, draft and edit destinations. Existing owner isolation, unauthenticated denial, secret rotation, CSRF, revision and export assertions still pass.
- Static preview, all nine budgets and Capacitor preparation pass; protected server code is excluded from static/native preview. No public links to CRM.
- The separate owner-only preview package has the same previous synthetic localStorage namespace and no real data, API or authentication bypass. Only its three synthetic Flowdesk assets differ from PR18. A local Chromium test exercised actual 320x568, 375x667, 390x700, 430x844 CSS frames: three exclusive screens, no horizontal overflow, single-line 5.910,00 EUR, navigation visible, customer A filters exactly two of six orders, context dialog 354px fits 568px screen and focuses Close rather than input. The deterministic demo VM also covered create/edit/delete confirmation/status/filter/persistence. No physical iPhone, production ingress, D1 or signed native build verified.

## fresh-draft-retry-safety.md

### Freshbites draft retry and stale-tab guard

Task: DR-FRESH-DRAFT-01. Base: v194 (`2e206aedbb54f8aada9a6d42ef7bb2258a98ecfc`).

Use the existing project-local storage contract, with an explicit stale-snapshot check before writing or deleting. Identical replay is a no-op; a changed draft is preserved, and the visitor can copy their current selection before reloading. Reset also checks again after the confirmation dialog. No new dependencies, backend requests, data schema or orders.

Five neutral regression cases against unchanged v194: 0/5. Against this change: 5/5. Full Node suite: 340/340. Build, route/path validation, nine initial asset budgets, static preview, mobile assets, both CSS compiler checks and existing team-kit tests (32/32) passed locally. No paid API or external inference calls. Browser run NOT RUN: Chromium executable unavailable and official browser archive download failed. Real iPhone, hosting, production and external review NOT RUN.

Boundary: localStorage read/compare/write detects a previously committed conflicting draft; it is not an atomic transaction across perfectly simultaneous tabs. Nothing is sent outside the demo. Separate branch only; no release or merge. Further work: verify real concurrent browser behavior and visual issues before release.

## mobile-pilot-release.md

### DR mobile pilot release candidate (owner-only review)
Base: PR #9, 5cdc1870e1c476911d4aff66a8bac4b1d9950480. Review candidate SHA from PR head; do not merge or deploy during review.

#### Scope
DR gallery and all five cases, header and restrained offer; BGK calendar/storage/source disclosures; Belegungsplan cancelled-slot reactivation overlap advisory; Flowdesk owner-authenticated quick status with revision checks plus prior filtered CSV. The private static preview may include a *separate* synthetic Flowdesk, never live endpoints or customers. Native Capacitor shell includes only public/local demo assets.

#### Repeatable checks
```sh
node scripts/build-admin.mjs
node --test tests/*.test.cjs
python3 tests/check-project-paths.py
node scripts/check-budgets.mjs
node scripts/build-preview.mjs
node scripts/prepare-mobile.mjs
```
For a fresh local D1 only, use Wrangler `d1 migrations apply DB --local --config dist/server/wrangler.json --persist-to <empty-local-directory>` twice. The generated build contains byte-identical tracked migrations in dist/drizzle (Sites D1 artifact root, not public dist/client); Wrangler config points to ../drizzle. Expect all six on first run, no pending on repeat. Do not apply against remote infrastructure without the owner's documented release decision.

#### Mobile acceptance (must be checked in real browser/device)
Widths 320 / 375 / 390 / 430 CSS px and portrait/landscape: no unintended horizontal scrolling, safe-area header and dock; 44 px action controls, 16 px editable inputs where feasible; manual keyboard only, not on page/dialog opening; scroll/swipe and navigation back to the same card. Check pinch zoom, VoiceOver/tab focus, reduce motion.
- DR: three-level hero, language switch, five cards and Web/App links.
- BGK: pools, schedules and countdown, compare including expired share, route links, calculator, local saved visit, deletion blocked on storage failure.
- Belegungsplan: week/day, single and batch, intentional parallel use confirmed, cancelled reactivation warns, status/undo, local persist.
- Salon: web/app service selection and draft, local demo hours distinguished from verification link.
- Freshbites: menu, bowl draft/extra limit/filter, tablet narrow navigation, no-JS disclosure, no real order.
- Dance4You: filters, trial draft and language restored; no real booking.
- Flowdesk: owner-only API and session; create/edit/delete; search and filtered CSV; status select current option, new status persists, cancel leaves data unchanged, conflict/validation clear. On iPhone specifically check long press with native select; don't infer from source.
- Offline: open/prime each scope first; no public cache of admin/API, access-denied not masked; real-time sources require connectivity.

#### Release gates and rollback
Pilot candidate is not commercial release. Confirm production ingress strips externally supplied identity headers and blocks direct Worker bypass; verify actual D1 migration ledger, backup and restoration plan; set verified owner identity, exact origin, new high-entropy DR_ADMIN_LIVE_SECRET and Flowdesk flag only after authorized review. Client factual data and legal notices need owner verification. Browser/real iOS/Android native signed builds are separate QA gates.
Do not reset database or remove rows during rollback. Preserve earlier private Site versions and source commit; roll back preview by choosing previously saved isolated artifact. For a live incident, disable the Flowdesk flag and live-admin auth mode first. Roll back only to a compatible, independently reviewed source with safe ingress; keep applied D1 migrations and backup, never rerun them blindly. Restore database only under explicit owner approval.
Claude: review exact PR diff read-only, state concrete file/line findings and test evidence. Check scope, auth/session isolation, revisions, migration config, no private paths in public/native bundles, data provenance, error states, accessibility and cache versions. No merge, no deployment, no production DB.

Local Chromium validation: 10 entrypoints at CSS iframe widths 320/375/390/430, all final scrollWidth=clientWidth; one synthetic Flowdesk grid overflow fixed and retested. At 390: BGK comparison opened, Plan week navigation changed date, Salon service selection set the form, Freshbites menu filter and Veggy selection worked, Dance Monday filter returned 7 classes. Synthetic CRM status selector measured 44 px, modal text inputs 50 px/16 px with initial focus on close button; status persisted through reload. Desktop Chromium frame testing is not iPhone Safari / device QA, cannot verify real safe-area insets, touch long press, OS keyboard, native builds.

#### Combined validation branch

Base PR10: `5cc533d08fbebbcb455de7186edb04305016dd1f`.
Combined changes: PR11 credential/session hardening (`cad732ae21be88803b6e91719bb5dad873e3164f`) and PR12 context actions (`09b6199dfe2338dc3029a607d03b74a9fc18fccd`). Both original PRs remain independent drafts; this branch is a combined candidate, not an instruction to merge. The only overlap was the Flowdesk regression file: kept both sibling test sets with new integrated epoch+context regression. No real data, real secrets, hosted settings, D1 or publications were changed.

Before any production rollout: obtain read-only Claude verdict for this exact combined HEAD; verify authorized ingress removes supplied identity headers and blocks direct Worker bypass, then verify actual D1 migration ledger and backup. Disable existing vulnerable live mode before deploying incompatible credential changes; ensure there is no concurrent old Worker and set a freshly generated DR_ADMIN_LIVE_SECRET through the hosting secret store, never reuse a previous secret. Migration 0005 makes existing sessions invalid; all users must sign in again. Do not roll back to a four-digit-PIN Worker or reuse its credentials. If rollback is needed disable live admin and Flowdesk first, retain applied migrations and data, restore only an independently reviewed compatible build. Do not change D1 remotely without separately authorized migration/backup procedure. Client factual schedules, pricing and legal notices remain separate owner verification. Real iPhone Safari touch/long press/safe area, Android and signed native builds require actual-device acceptance.

Claude review scope: combined diff from base PR10; epoch transitions/legacy cookies/no fallback, same-origin logout before secret gate, unchanged owner identity and CRM ownership, no publicly accessible CRM, bounded status/delete validation, stale credential + stale revision, client chooser selects one specific order, cancellation and keyboard focus, migration 0005 packaging independent of client/public/native outputs. Return file/line evidence, findings by severity, test coverage and unverified hosting/device boundaries. Do not make edits or deploy.

## pilot-case-quality.md

### D | R — pilot case quality, iteration 1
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

## pilot-reference-pass.md

### D | R — 5 mobile and 5 web references
Chosen for relevance, not a claim of a universal measurable world ranking.
Read public descriptions and documented design principles, not private app code.
- Tide Guide (Apple Design Awards 2026 finalist): https://developer.apple.com/design/awards/ — data-first water conditions; opening-state contrast and tabular digits in both pools.
- Things 3: https://culturedcode.com/things/support/articles/4001304/ — today and coming days; planner week/status hierarchy.
- Revolut: https://help.revolut.com/en-DE/help/accounts/budget-and-analytics/what-is-the-analytics-dashboard/ — high priority figures and readable totals; pool quote and Fresh estimate.
- Airbnb: https://news.airbnb.com/product-releases/airbnb-2025-summer-release — choose activities/services and see details; Salon selection highlighted on entire card.
- ClassPass: https://help.classpass.com/hc/en-us/articles/204312229-How-do-I-search-for-classes — find classes through filters; Dance readable result count and reset.
- Apple: https://developer.apple.com/design/human-interface-guidelines/materials — glass as restrained depth, no claim of native Liquid Glass.
- Linear: https://linear.app/now/how-we-redesigned-the-linear-ui — hierarchy and compact task focus.
- Stripe: https://stripe.com/resources/more/mobile-checkout-ui — show total during selection; Fresh estimate reuses existing published subtotal, no order/payment.
- Oura: https://ouraring.com/blog/what-is-readiness/ — state ahead of detail; pool status badges.
- Aesop: https://www.aesop.com/skin-care/ — editorial presentation, clear selection; warm Salon.
Preserve existing case brand assets, root gallery, user data, language and backend.
Contrast: corrected pale peach Dance reset on light surface; exact active state,
visible focus and local cached price estimate. New price output reuses existing
subtotal; the underlying demo-only price caveats and data remain unchanged.

## pilot-v190-design.md

### D | R · V190 editorial pilot

Visual acceptance: the six existing apps have individually distinguishable home views and real task views, using the existing product engine, photos, controls and localized copy. Main gallery, demo data, backend, administration and migrations are unchanged.

- Schwaketenbad: midnight AQUA instrument, turquoise dock and wide hero link; German Öffnungszeiten must fit at 320 and 390 CSS px.
- Bodensee-Therme: mineral paper, editorial serif and forest thermal ticket.
- Belegungsplan: precise editorial grid, week operations and semantic status hierarchy.
- THE SALON: photographed espresso/ivory editorial spread and booking surfaces.
- Freshbites: forest/lime market and existing live recipe subtotal.
- DANCE4YOU: charcoal stage, amber/coral gradients and readable time blocks.

New style rules are scoped to portrait app views <=860px and normal colors. Native landscape/desktop, reduced motion and forced-colors fallbacks are retained; no additional assets, calls, fonts, or dependencies. Compile both sources and version the cached assets. QA measures 44px targets, no clipped pool hero text, image visibility, real controls, no horizontal overflow, readable reset/day labels and preserved price estimator; visual boards are captured from code. Physical iPhone and live ingress/D1/pool admin synchronization remain separate gates.

## pilot-v191-fintech.md

### D | R · V191 mobile product design

References: [Trade Republic app / portfolio and activity](https://support.traderepublic.com/en-de/267-Wie-erhalte-ich-einen-Depotauszug-und-meine-Jahressteuerbescheinigung), [Trade Republic press kit](https://assets.traderepublic.com/assets/files/FR/Trade_Republic_Dossier_De_Presse.pdf), [Revolut mobile banking](https://www.revolut.com/en-AT/ways-to-bank/mobile-banking/). Interpret the reference principles: bold readable key figures, quiet monochrome surfaces, compact lists, reachable actions and clearly differentiated selection states. No product branding, proprietary source, financial features, invented statistics or external assets are copied.

Apply an original D | R design to all six existing apps, including internal task screens. Preserve real schedules/prices, existing navigation, state, forms, offline and accessibility. Scope: portrait mobile <=860px, normal colors only; main gallery and backend/administration untouched. The desktop layouts, reduced motion and system contrast modes retain the previous foundation. Versioned case-local CSS generated from sources. Candidate only until verification; physical iPhone and live data/ingress are separate requirements.

## pilot-v193-color.md

### D | R v193 expressive palette

Six independent case-specific design proposals, integrated in the original CSS compiler. No additional libraries, network assets, or migration. The existing Trade Republic/Revolut-driven information hierarchy and all v192 fixes are retained. Color changes are gated to task-specific mobile portrait and normal-colors, except the existing site modes remain available on desktop. Main gallery unchanged.

- AQUA: deep aquatic navy, bright turquoise, pale mineral cards.
- Therme: deep forest/lake green, mineral whites and warm sunlight accents.
- Belegungsplan: cobalt/indigo operational surfaces, semantic green/red/gold metrics remain labelled.
- Salon: rosewood and balayage copper, editorial service cards.
- Freshbites: emerald and matcha with restrained citrus accents.
- Dance4You: theatrical plum, magenta and violet, dark readable surfaces.

Regenerate both CSS compilers, update actual versioned assets and service-worker caches; retain fixed 44px geometry, semantic statuses, real values, reduced-motion and forced-colors. Full existing browser checks include applied color contrast and 320/390px visual alignment. No real device claim.

## production-readiness.md

### Production readiness · dot/dr-bodensee

Keep the deployed version (RC210) unchanged until the owner approves a release.
Review the exact head of the candidate. Local results below support the review;
they are not a GitHub CI attestation. The pull request's own CI run is the
evidence of record.

| Local verification (31.12.2026) | Result |
| --- | --- |
| `npm test` (build, then tests/*.test.cjs) | 444 passed |
| Engineering test suite | 251 passed |
| Compatibility and synthetic startup | 24/24 |
| Stack4 evidence | pass |

#### CI gates for every pull request into dot/dr-bodensee

- Quality checks: CSS budgets, `npm test`, Eval Engine, engineering tests,
  compatibility and startup.
- Browser QA: owner and public previews, Reverse API observation, forced
  colors and reduced motion at 320/390/430, WebKit iPhone emulation.
- Stack12 visual comparison: home and six cases at 320, 360×640, 390, 430
  and 1440 against the base commit of the pull request (pushes: the previous
  branch state), so every change shows its own visual diff; dot/dr-stack12 and
  dot/dr-stack15 keep the pinned Stack9 reference. Screenshots use a fixed date
  (29 December 2026) and an RGB channel threshold of 12, so saturated colour
  changes are caught; load time is measured with a monotonic clock from
  `goto` to `load` (limit 2500 ms on loopback). Screenshots, diffs and
  reports are kept as the `dr-release-visual-evidence` artifact for 7 days.
  Dynamic date behaviour is reviewed separately. A look that changes on purpose
  is declared in `engineering-team/visual-changes.json` with the exact base
  commit, the routes and the reason. It excuses pixel differences only, on those
  routes only, and stops applying as soon as the base moves on; errors, overflow,
  reload and load time still fail.

#### Release blockers

- Exact candidate CI run and browser evidence: inspect screenshots and visual
  diffs; review reduced motion, forced colors, keyboard and empty/error/offline
  states.
- Physical iOS and Android: OS/device, portrait and landscape, safe areas,
  touch, navigation, background/foreground, persistence and offline behaviour.
  Emulation is separate.
- Lighthouse performance, accessibility and SEO metrics and measured animation
  responsiveness. Compressed asset sizes are not device performance.
- Independent security review and synthetic rollback/recovery proof.
- Owner-selected environment and data migration/backup plan before any
  production change.

## rc202-mobile-architecture.md

### RC202 · Studio website and six mobile app concepts
29 December 2026. D | R is a portfolio website, not a seventh mobile app. The studio presents one campaign card per case, an inline catalog toolbar, web header navigation, subtle gradient and a small service list. No root install prompt or standalone manifest link; individual apps retain dedicated routes and app manifests. Saved/recent search remains device-local. No real-data or backend migration.

Reference patterns (selected for fit, not a claimed worldwide ranking; no copied assets or proprietary code):
- [Tide Guide](https://tideguide.com/) and [Apple Weather](https://apps.apple.com/us/app/weather/id1069513131): date-aware current conditions and chronological detail. Schwaketenbad and Bodensee-Therme now start with real local quote inputs, not an ornamental landing screen.
- [Revolut](https://www.revolut.com/) and [Trade Republic](https://traderepublic.com/en-de): strong numeric hierarchy, clear action and price preview. Pools and service calculators.
- [Things 3](https://culturedcode.com/things/): day-first prioritization, deliberate week overview. Belegungsplan keeps existing records and computes visible-day metrics.
- [Airbnb](https://www.airbnb.com/) and [Fresha](https://www.fresha.com/de): selection and context carried through a short decision flow. THE SALON maps service to price estimate and prepares a local draft; no real booking.
- [Starbucks](https://www.starbucks.com/rewards/mobile-apps/): choose, customize, review; Freshbites separates actual phases without changing menu or charging.
- [ClassPass](https://classpass.com/) and [Headspace](https://www.headspace.com/): focused recommendations and immediate next step. DANCE4YOU shows actual upcoming regular class, remaining-today filter, then weekly schedule; holidays and past classes excluded from Today.

Each app keeps its distinct restrained gradient system, mobile navigation, accessibility and existing business rules. Published schedules/prices are illustrative where marked; physical device and real production data/admin tests must not be inferred from local/browser checks.

## rc206-design-synthesis.md

### RC206 · D | R design synthesis
**Direction:** a lightweight, editorial studio portfolio for local businesses in Konstanz, featuring six independent mobile products. Native CSS glass is an approximation, not an Apple platform framework. The studio website is not presented as an app; the separate /catalog/ PWA hosts interactive preview, discovery and personal local state.

#### Reference principles adopted
- User-supplied [Gemini showcase, first](https://share.gemini.google/R4g7NNgpG2j0) and [second](https://share.gemini.google/sm5rFp3F21Ar): feature Belegungsplan as the owned work, distinguish the five independent concepts, demonstrate actual product value with real phone screens, show limitations honestly, provide QR and direct open. The separate catalogue provides translated category filters and interactive same-origin task previews. No reference implementation, mock pricing or third-party visual assets were copied.
- Tide Guide / Oura: decisive live-style availability and time/status hierarchy in the pool interfaces. The available status is based on the existing published schedule fixtures, not a sensor or live occupancy feed.
- Things 3 / Linear / Trade Republic: focused actions, legible operational data and stable state in Belegungsplan; action and numeric priority in the existing calculators.
- Revolut / Airbnb / ClassPass: clear selection, categories, choices, service/course discovery and mobile navigation, adapted to the real case functions.
- Aesop / editorial style: THE SALON's warm cocoa and cream typography, local image and service consultation; fresh market greens and bold recipe totals in Freshbites; aubergine/amber stage typography, time cards and real class filters for DANCE4YOU.
- Apple-inspired presentation: restrained layered surfaces and upright phone previews, bounded motion and reduced-transparency/forced-color fallbacks; no fake iOS UI.

#### Implementation boundaries
Six different visual systems remain independent: aqua/navy, sandstone/forest, utility graphite/mint, salon cocoa/cream, market olive/green, stage aubergine/amber. No duplicate case websites, no fake booking/order, and no new external assets/dependencies. Six source-derived real screenshots were regenerated from the integrated 390px mobile task/home routes; screenshot fixtures are dated Jan 11, 2027 for deterministic display and prices are existing labelled examples. Actual live integrations/physical devices are distinct from browser checks.

Root stays a minimal portfolio, with one featured project, central phone campaigns, explicit facts/limitations, one direct launch/QR/share, and no duplicate hub or idea form. The optional PWA catalogue has filters, live task previews, local saved/recent/search and a floated dock; categories are real local filters and previews use real sandboxed same-origin entry points. Keep all existing error/empty/loading/retry and offline checks. Preserve release rollback and verify exact-head CI before publication.

#### Local architecture checks
Official Graphify (Graphify-Labs/graphify, graphifyy 0.9.137) was evaluated in an isolated environment with backend set to none and sockets/DNS blocked during extraction. The selected public source snapshot (88 route/code/style files; 11 HTML treated as non-code) produced 497 nodes, 899 edges, 38 communities; 819 extracted and 80 inferred edges. Important code hubs include the planner app, pool engine, catalog and planner logic. This is a local AST dependency map, not evidence of runtime execution, CSS cascade, provider connectivity or private system access. No external API or global hooks were used. Route, stylesheet and service-worker links still require deterministic static verification and browser checks; cache versions were updated for changed assets.

## rc207-depth-and-motion.md

### RC207 · Inside the six mobile applications
Scope: update the products, keep the D | R website composition and independent app routes. The portfolio screenshots are refreshed to show the actual new products, not a new portfolio design.

- Schwaketenbad & Bodensee-Therme: separate actual availability and visit-builder modules, original isometric pool/mineral relief art in the live-price card, distinct aqua/navy and sand/green tones, raised active dock tabs, themed on-demand calendar/tariff sheets.
- Belegungsplan: standalone next-review action and a relief calendar on the actual week selector, pronounced real statuses, raised selected week/day and pool tabs, visible accessible week/status dialogs.
- THE SALON: 2+1 service selection layout to a real quote/draft, original relief scissors on the quote and picker, warm cocoa and cream, raised dock.
- Freshbites: quantity, actual slider and live sum share one compact row, original bowl relief in the builder and picker, deep green/lime accents, no simulated orders.
- DANCE4YOU: two real quick filters in one row, relief stage shapes on the results and next-course card, raised amber active tab. The style picker has a dark amethyst gradient with solid color fallback, light title/close, and distinct selected option.
- Shared interaction: brief physical-feeling visual press (no claim of native haptics), layered shadow/highlight, 180ms bottom-sheet reveal using transform/opacity/scale, no unsolicited modal, keyboard selection/Escape/returned focus, reduced-motion and forced-colors. Active picker outline follows actual aria-expanded state. Six SVG illustrations are original isometric/relief artwork; they are not 3D model files or a WebGL runtime.

#### Evaluated references from the owner
- [AffectUI](https://affectui.com/) and its [motion catalogue](https://www.affectui.com/motion): restrained depth and change feedback, not a continuously tilting card on touch. Its components require React; no React migration or Pro source was imported.
- [Arc UI](https://uiarc.dev/), [motion guidelines](https://uiarc.dev/docs/motion): motion explains the change; use actual selected and expanded states, focus, on-demand dialogs, tactile sliders and short responsive transitions. Native implementation follows the project’s existing controls instead of importing React/Motion.
- [BoardUI](https://www.boardui.com/) and [guide](https://www.boardui.com/getting-started): legible value/status hierarchy and separated operational tasks in Plan, using real local values. No chart or fake metric invented; React/Tailwind kit not installed.
- [Grainient](https://grainient.supply/freebies): rich layered gradient inspiration. Its [license](https://grainient.supply/license-agreement) restricts redistribution; the public D | R source uses original CSS gradients and SVGs only, not downloaded backgrounds.
- [Transitions.dev](https://transitions.dev/transitions/): compact modal scale/enter, selected-state response and reduced motion. Our own native CSS uses transform and opacity; no global hooks, hosted fixes, or paid snippets.
- [Open UI](https://github.com/21ar/open-ui): real interaction examples including Apple action selection and Duolingo ruler drag. Study the action/anchor/settle pattern; adapt only principles, not external recordings or app artwork. Test touch, keyboard and reduced motion.
- [Reverse API Engineer](https://github.com/kalil0321/reverse-api-engineer): network observability concept applied to public synthetic *local D | R* modal flows with Playwright, never a private third-party API, no credential capture, no model-based client generation.
- [NOCA](https://github.com/NVIDIA/NOCA) is an experimental isolated computer agent toolkit; use the existing sanctioned local browser and CI instead, no experimental VM or external model configuration in this release.
- [sleepytoken](https://github.com/erkamyaman/sleepytoken) would inspect notes/sessions and consume quota; not installed or enabled. The owner retains control of tasks, approved scope, free-only limits, and publication.
- [Boris Cherny's workflow post](https://x.com/bcherny/status/2135821781680509089) was not directly accessible; the actual current team already uses scoped parallel work, an independent review, exact-head CI and a shared knowledge journal. No new access or model connection is inferred.
- [Video reference](https://www.youtube.com/shorts/JjTkRwxjo58) title indicated seven design libraries, playback required sign-in; the specific visible list was not accessible. Named URLs above were separately evaluated.

No paid services, new external connectors, remote assets, or new framework dependencies. Existing demo app functions and truthful data labels remain. A physical phone test/vibration, cold offline beyond cache and live business integration are separate. 
- [Elephant–Goldfish Model](https://github.com/google/elephant-goldfish-model): separate context-rich design/implementation from an independent fresh-context reviewer. For RC207, a fresh agent received the actual design document and published RC206 baseline, not the conversation. The independent review supplements exact-head tests; this is a project workflow adaptation, not an installed external plugin.
- [EditHere](https://github.com/Inginnng/EditHere) documents a desktop visual-annotation workflow. The existing actual 320/390/430 home/task/modal screenshots are the input for precise review; the user can annotate a frame and give an expected outcome. Desktop captures and system permissions are not enabled by merely reading the reference.
- The complete evaluated and applied-tool list is engineering-team/TOOL-REGISTRY.json, with explicit free-only and authorization status. This is a working project registry for the engineering team and a decision boundary, not a claim that every tool is installed or every external bot is connected.

## rc208-design-motion.md

### RC208 — Design Motion / six mobile products

RC208 keeps the established D | R editorial portfolio and existing app routes. Each product evolves its real task rather than layering on animation or fictitious features. The six campaign images are actual 320×692 captures of the new task screens on deterministic, clearly dated demo data. The separate catalogue only updates asset versions. Previous RC207 and public RC206 remain available for rollback.

#### Delivered within the products
- Schwaketenbad: chosen visit day, hours and last entry are separate from the current day clock. Duration sheet displays exact group estimates for each valid option, selected option/calc agree. Actual quote update uses cancellable 120ms animation; unchanged amount does not animate.
- Bodensee-Therme: conditional sauna availability notice, zone/date schedules and duration alternatives with exact amount, unsupported option has no invented price. Actual estimate changes use cancellable 170ms motion.
- Belegungsplan: selected-day scheduled minutes derived from visible actual time intervals, excluding cancelled slots; selected-day/week motion is bounded 160ms. All sample statuses and local edit/history behavior remain; no live attendance or sync claim.
- THE SALON: selected service, stylist tier, quantity and published per-person price basis are explicit; draft carries exact estimated amount. Actual input/visible local draft change uses 160ms response; no AI API or actual appointment.
- Freshbites: quantity × menu-only estimate distinct from the single locally saved bowl; allergen/provider and no order/payment limits retained. Ingredient selection uses real visual feedback; actual group total uses 180ms guarded opacity response (no animation for unchanged amount).
- DANCE4YOU: filtered class result and selected course respond to real state. Explicit selected-course CTA prepares a local trial enquiry, no booking. Prior selection stays visible and marked when outside the current filter, and next matching course remains available separately; independent review caught this and actual Monday→Tuesday regression passes at 320/390/430.

#### Engineering and motion constraints
Motion is finite, interruptible and event-triggered; no autoplay. Actual numbers/state update immediately and stay accessible. Reduced-motion/forced-colors preserve all functionality and prevent nonessential motion. No new dependencies, runtime image/video asset imports, paid tools, external requests or writes. Existing six SVG assets remain original and local. The UI approximates native layered feedback but is PWA, not Apple-native Liquid Glass or physical haptics. 15 local specialist role cards are versioned; only actual delegated workers used, third-party provider connection not implied.

#### Local verification and review
- 429/429 Node regressions, 41/41 team tests, generated CSS, project paths, 11/11 existing code budgets. Plan/Dance review found and fixed stale filter selection instead of hiding the issue.
- Independent combined final public preview: 42/42 mobile navigation, input/change/selection, modal/focus, state-specific motion, reduced motion and forced-colors. 320/390/430 Chromium emulation. All inspected routes stayed local GET/HEAD; no request error or JS error. Extra pool 18 language/width/product scenarios run separately.
- A browser harness edge case reproduced in RC207: Chromium 151 may report navigator.onLine true on cached reload despite context offline. Existing offline test retains true cached reload, asserts service worker control, conditionally reasserts CDP network state and checks real offline banner. No app data/UI is mocked.
- CI and WebKit iPhone emulation are recorded for exact release commit separately. Physical iPhone/Android, full native Haptics, screen reader with physical device, real business data/sync/payment/booking and public deployment are NOT RUN unless explicitly verified.

## rc208-independent-qa.md

### RC208 independent mobile acceptance
This is a release-candidate supplement, not a new app feature or external audit. The original source and artifacts are not edited.

#### Reuse the repository’s existing gates
- Run node --test tests/*.test.cjs, path tests, CSS compiler checks, asset budgets, Engineering Team Kit checks, and existing browser/axe/WebKit gates on the exact candidate. Keep exact-head CI evidence separate from local output.
- Existing browser script covers actual pool calculations and date persistence, status/Plan functions and weeks, Salon local quote/booking draft, Fresh local bowl pricing and save, Dance filters and local ICS, offline PWA checks and screenshots; existing axe checks WCAG tagged rules. No automated axe violations is not complete accessibility.
- Run the independent comparison script against generated preview of RC207 and then RC208 from separate clean contexts. No third-party HTTP requests or writes are sent: the script aborts every such attempt, excludes service workers solely during cold-load monitoring and does not sign in.
- Existing documented asset budgets are compressed estimates of HTML and referenced JS/CSS/fonts; independent first-load numbers include actual requested static images and fonts, estimate gzip, and are not actual server transfer speeds.

    CHROMIUM_PATH=/path/to/chrome-headless-shell node rc208-independent-review/acceptance.cjs /path/to/RC208 > rc208-independent-review/rc208.log
    node /path/to/RC208/scripts/check-budgets.mjs

Set PLAYWRIGHT_MODULE=/absolute/path/to/playwright or NODE_PATH when needed. No new dependency installation. The script runs 6 routes × 3 widths (320/390/430) × 2 motion preferences. It uses actual keyboard controls and real app state: count/duration quote, Plan week selection, Salon price service, Fresh quantity/locale, Dance course filter. It checks all tabs, real ARIA selection, bounded dock controls, real keyboard-triggered dialogs and focus inside/Escape return, actual opening animation evidence, final sheet geometry, reduced motion declarations and active visible animations, resource failures and request origin/method. Reduced-motion checker excludes colors-only transitions; touch/native-device tests remain separate.

Where the new RC208 includes new animated targets, inspect each in code and runtime:
- No animation fabricates numbers, results, urgency, booking, checkout or data. No animation opens an unsolicited dialog. A state change originates in an actual control and updates existing underlying content/local data; opening animation is finite and settles within bounded geometry. Repeated clicks do not replay fabricated state or reset local data.
- Modal keyboard focus, escape, backdrop/close handling, restoration when rerendered, no Escape-driven destructive change, not hidden under bottom dock. Touch 44px geometry on actual controls at 320/390/430; no horizontal clipping in screen/browser; scroll correctly as content extends. Check physical safe-area and keyboard only on real devices, not inferred.
- Reduced motion must preserve actual selection/readable state while removing nonessential transform/opacity/scale/translation/continuous motion. Forced-colors mode must retain visible states and keyboard focus; contrast on dark gradient and light sheets must remain readable. Use existing axe suite and manually inspect contrast on gradient/image surfaces.
- Audit original local asset SVGs and CSS: no scripts, embedded remote refs, proprietary code/assets or redistributable-license conflicts; preserve license notices for existing fonts. Design libraries listed in RC207 are inspiration only, no React migration or pro imports. No new package, global script/hook, privileged gateway, subscription, API key, external model or paid provider. New source assets must have explicit origin.
- Verify every changed CSS/JS and new asset has coherent cache URL/cache-version mapping in all affected service workers, no admin data caching and no alternate network write path. Retest warm offline as a separate existing service-worker test (never infer it from this cold-load run). Build artifact matches actual source, main landing DOM/CSS and site composition remain unchanged except approved campaign image refresh/version. Verify local rollback viability and preserve previous releases. No deploy/push without owner gate.

#### Release blockers
- Wrong value/state, attempted off-origin/writing network, resource/load/JS errors, unlabelled fake data, unrequested modal or deployment, new dependencies/licensing issue, hidden keyboard focus, changed accessibility or motion safety, >2px viewport overflow, navigation target <44px (0.5px rounding tolerance), stale cache, failed existing CI.
- Existing baseline RC207 code budget is already near cap: Aqua 53.9/54, Therme 51.8/52, Plan 71.9/72, Salon 64.8/65, Fresh 63/63, Dance 61/61 KiB. Use existing caps; any requested intentional change must document measured delta, reason and acceptance. Do not silently relax the threshold.
- Report new cold-entry actual requested asset-estimate deltas against RC207, plus original code budgets. Cold asset estimates are comparative evidence, not independent speed claims or unapproved hard caps.
- Physical iPhone/Android, native install/VoiceOver/TalkBack, production ingress/live pricing/data and actual rollback: NOT RUN until verified. Local browser PASS is not publication approval.

Optional separate forced-colors pass (all six at 390px, reduced motion):

    QA_FORCED_COLORS=active CHROMIUM_PATH=/path/to/chrome-headless-shell node rc208-independent-review/acceptance.cjs /path/to/RC208 > rc208-independent-review/rc208-forced.log

The same keyboard/state tests run with forced colors and every navigational selected state must retain a visible >=2px outline. Run static audit and comparison as follows:

    node rc208-independent-review/static-audit.cjs /path/to/RC207 /path/to/RC208
    node rc208-independent-review/compare.cjs rc208-independent-review/baseline-strict.log rc208-independent-review/rc208.log

## rc208-product-acceptance.md

### D | R RC208 — Product content & motion acceptance

Scope: six mobile apps only. Baseline RC207 actual 320×692 campaign captures and local source inspected; this is a proposal, not a release or test result. Portfolio/root is unchanged. Every improvement should help complete the primary task; current data stays local and dated. No paid dependency, third-party media, simulated payment, external messages, or fake availability.

| Case | Visible RC207 evidence | Concrete next improvement | Visual target |
|---|---|---|---|
| Schwaketenbad | `dist/pools/engine.js` home/ticket calendar; screenshot mixes Berlin clock/countdown and selected visit date, estimate €9 | Distinguish »Heute laut Plan« from »Dein Besuch«; scheduled not live. Present selected date + duration + adult/reduced counts with estimate and source date in one ticket summary; closed-day behavior must remain. | Tide Guide clarity, cool water relief, restrained pulse only when an actual selection changes; no looping wave. |
| Bodensee-Therme | Same engine but different zone options; 3h, Therme and €16.50 are visible; sauna rules separate | Explain selected zone and tariff together; show the correct zone schedule and compare estimate after change. Sauna exception notice must remain; no real ticket purchase. | Calm warm mineral surfaces; deliberate paper-like elevation and selected segment reveal, no animated fake occupancy. |
| Belegungsplan | `dist/belegungsplan/index.html` / app.js; example school data, daily week cards and »Status prüfen« | Make chosen day/area and derived open/attendance count explicit alongside the next editable row; label local example data and saved edits, distinguish attendance from unknown/unmarked. | Operational Linear-like typography, compact board, selected day marker and one status change confirmation; no decorative motion obscuring color+text states. |
| THE SALON | `dist/the-salon/app/index.html` and locale; estimate »ab 48,00 €«, service/stylist/person controls; copy draft | Present selected service, stylist and people in confirmation before copying; price must be »ab«/estimate, not confirmed. Local decision helper not AI connection; no appointment booked. | Warm editorial cream and espresso, smooth step from choice to draft; no gratuitous light sweep. |
| Freshbites | `dist/freshbites/app/index.html`; qty slider and €12.90, says one bowl saved | Separate unit price × quantity from estimated total; show that saved recipe represents one bowl (not whole order). Existing unknown extras/allergens guidance must remain prominent. | Green ingredient-driven design; price updates immediately and tabular digits stay stable; subtle chosen ingredient state. |
| DANCE4YOU | `dist/dance4you/app/index.html` and dance.js; day/style/group + next session and draft | Summarize active filters and number of matching scheduled courses; if none, show explicit reset and no phantom next slot. Next match is not actual capacity; keep copyable trial draft. | Amethyst stage, warm active controls; quick list replacement, no stagger across 27 items. |

#### Proposed public-facing copy (DE / EN / RU)

| Case | Value line: DE / EN / RU | Truthful limit: DE / EN / RU |
|---|---|---|
| Schwaketenbad | Besuch planen: Zeiten, Tarif und Kurswahl auf einen Blick. / Plan a visit: times, fares and courses at a glance. / Спланируйте визит: часы, тарифы и курсы на одном экране. | Zeiten und Preise laut datiertem Plan, nicht live. / Dated schedule and price estimates, not live. / Расписание и цены на указанную дату, без данных в реальном времени. |
| Bodensee-Therme | Therme oder Sauna wählen und den Besuch kalkulieren. / Choose spa or sauna and estimate the visit cost. / Выберите термы или сауну и оцените стоимость визита. | Richtwert, kein Ticketkauf. / Estimate only; no ticket purchase. / Ориентировочная цена, без покупки билета. |
| Belegungsplan | Wochenbelegung ordnen und Status im Tagesplan erfassen. / Organize weekly occupancy and record day-plan statuses. / Организуйте расписание недели и отмечайте статусы в плане дня. | Beispieldaten, Änderungen lokal. / Sample data; edits stay local. / Примерные данные, изменения сохраняются локально. |
| THE SALON | Leistung vergleichen, Preis einschätzen, Anfrage vorbereiten. / Compare services, estimate cost and prepare a request. / Сравните услуги, оцените цену и подготовьте заявку. | Lokaler Entwurf, keine Buchung. / Local draft; no booking. / Локальный черновик, не запись. |
| Freshbites | Bowl zusammenstellen und den Richtpreis sofort sehen. / Build a bowl and see the estimated total instantly. / Соберите боул и сразу увидите примерную цену. | Demo-Auswahl; Allergene und Bestellung beim Anbieter prüfen. / Demo selection; check allergens and ordering with the provider. / Демовыбор; аллергены и заказ уточняйте у заведения. |
| DANCE4YOU | Passende Kurse filtern und Probetraining vorbereiten. / Filter suitable classes and prepare a trial request. / Найдите подходящие занятия и подготовьте заявку на пробный урок. | Termin laut Plan, keine freien Plätze bestätigt. / Scheduled session; availability is unconfirmed. / Занятие по расписанию, наличие мест не подтверждено. |

#### Reference adaptation (read only)

Local open-ui pinned 0893fb620189901d166da397217be5c59f8223b1 guides: Tide Guide synchronizes visual states with a chosen item; Revolut centers selection and offers keyboard/stepper alternative; Linear restores focus and maintains stable UI state through interruption. Adapt these principles, never third-party media/assets or brand layouts. Pinned Emil Kowalski design skill archive 3ee2f065beba5b627beba0217d79d17b9c2a8423 describes origin-aware pop-in, shared-element transitions and number tickers; do not make a ticker necessary for price comprehension. D | R own original SVGs, bounded CSS motion, semantic native controls are sufficient. Prefer 120–180 ms feedback, 180–240 ms sheet entry, direct drag; reduced motion removes nonessential translation/scale, no infinite animation/reduced-motion dependency. No new package merely to animate CSS.

#### Required acceptance (test RC208 exact commit; not yet run by this audit)

1. Compile shared CSS and independently verify AQUA compiler (`node scripts/compile-pilot-case-css.mjs` then `node scripts/compile-schwaketenbad-css.mjs --check`). Check no old build/cache and no unwanted portfolio/root changes.
2. At 320, 390, 430 px and desktop browser, capture real page with each main path and opened sheet, DE/EN/RU; no overflow, readable contrast and labels, touch areas ≥44×44, no clipped footer under safe area/keyboard. Inspect evidence manually, not just snapshot generation.
3. For each primary action exercise actual state update and Escape/close/return focus: pool date and tariff changes, Plan row status/save/undo, Salon service/count/draft, Fresh ingredient/quantity/save, Dance filters/reset/no match/trial copy. Keys Tab, Enter/Space and arrow support where appropriate; no dialog opens itself; interrupted motion cannot lose entered values.
4. Check `prefers-reduced-motion` and forced colors; no duplicate/live region number-announcements on each animation frame; useful loading/empty/error only for actual state, no fictitious loading. Disabled state honest. Price changes and status immediately accessible with or without animation.
5. Offline reload and local storage persistence; test denied storage/errors with honest messaging, no real booking/order/upload/real attendance. Keep fixture source date and no guarantee of price/capacity/live availability. Check no new external network requests or dependency.
6. Record exact head, local/Chromium/WebKit results and limitations (physical device, server sync and real provider availability NOT RUN unless independently verified). Only publish after authorized decision.

## rc208-team-workflow.md

### RC208 — team and tools

#### Work assignments
- Product/content review: six primary scenarios, source-grounded copy in DE/EN/RU, clear limitations, individual visual hierarchy.
- Pool developer/reviewer: Schwaketenbad and Bodensee-Therme.
- Operations/course developer/reviewer: Belegungsplan and DANCE4YOU.
- Retail/service developer/reviewer: THE SALON and Freshbites.
- Independent mobile QA: separate acceptance run, states, accessibility, motion, device widths and cold asset estimates.
- Coordinator: integration, exact GitHub tree and CI, shared source, campaign screenshots and release candidate. An independent visual review is separate from case implementation.

The 15 specialist role cards are versioned in `.codex/agents/`, not 15 connected independent models. Reviewed source archives and pinned public references are indexed by `engineering-team/SOURCE-INDEX.json` and mapped by `TEAM-FLOW.json`. Runtime functionality remains native HTML/CSS/JS. Open UI and Emil Kowalski motion skills inform origin-aware, finite response to actual actions. Taste, Agency Agents, Superpowers, Engineering Team Kit and Elephant–Goldfish inform scope, responsible role selection, fresh review and evidence. Arc UI/Transitions principles inform real state, interruptible motion, contrast and focus. No wholesale import of third-party UI, design recordings, proprietary assets, new framework, experimental gateways, installed external bot, paid API, reduced-motion bypass or fabricated business event. EditHere is noncommercial reference-only. Graphify's prior local route/source map is a reference; current paths and exact-head verification are deterministic repository checks.

The portfolio composition and public routes are preserved. The separate PWA catalogue shows actual captured app screens; no order, booking, payment or live business synchronization is represented as completed. Source snapshots and screenshots are independent of owner-approved public deployment.

## rc209-spatial-visual-systems.md

### RC209 — six individual design systems and 3D touch

User provided four visual references: cream/rose/terracotta gradient, atmospheric violet/coral glass treatment, light lavender mobile utility UI, and black/emerald layered fintech UI. These are treated as visual principles, not copied screens, brands, logos or images. Each app has its own palette, density and task visual hierarchy while retaining RC208 functionality and motion. The existing D | R website remains a lightweight portfolio; the catalogue only changes its real screenshot/version references. All dated source data and demo labels remain intact.

| Application | Direction |
|---|---|
| Schwaketenbad | Marine navy and cyan water light; icy raised task card, dark floating dock. |
| Bodensee-Therme | Warm mineral sunrise with peach/lavender/cream and dark forest active emphasis. |
| Belegungsplan | Pearl white and mist lavender/graphite; actual semantic status colors retained. |
| THE SALON | Cream/rose/terracotta balayage gradient, editorial cocoa and layered service tiles. |
| Freshbites | Forest graphite + lime, deep layered amount surfaces, readable local product cards. |
| DANCE4YOU | Amethyst/copper sunset, warmer stage glow, amber actual choices and distinct dark dock. |

#### Real spatial feedback
- Passive, scoped primary pointer press on actual buttons, links, radio/checkbox labels and range controls; no event prevention or replacement of their native semantics. The press marker is removed on release/cancel/blur/pagehide/media change; short taps get a finite minimum response. Cancel movement for non-range interactions so scrolling is not treated as activation. No inert-screen fake action, no automatic animation on load.
- Tabs/buttons tilt with CSS perspective, rotateX and translateZ (3D matrix), using short transitions and a definite active state. Bottom sheet openings have real perspective/rotation/depth animation and return to normal geometry immediately after bounded 180ms entry, avoiding persistent transforms that conflict with swipe-to-close. Sliders keep the actual range track fixed, with depth shadow and thumb transform feedback; true amount changes still use RC208 state animations.
- Forced colors and reduced motion turn off nonessential spatial motion while all navigation, native inputs, calculations and dialog focus continue to work. Reduced transparency retains solid surfaces. Physical haptic feedback/native 3D runtime is not claimed. This is native CSS/JS web motion, not a graphics-engine scene.

#### Resource and team boundaries
No new runtime dependencies, CDNs, model calls, data sharing, real payments, orders or bookings. Existing compressed asset budget caps for six task routes increased exactly 1 KiB each after measured palette + touch changes; new measurements stay below the explicit caps. The portfolio/cat routes retain their existing caps. Generated screenshots are actual 320×692 captures and preserve previous routes/cache versions. All six sets remain separate.

30 local role templates are saved in `.codex/agents/` and mapped with 23 registry tool positions; 15 earlier cards preserved. Actual work uses scoped case implementers and independent product/visual/accessibility reviewers, no 30 external AI connectivity claim. Tools applied selectively: Engineering Team Kit, Agency Agents role adaptation, Open UI / Emil Kowalski motion principles, Taste, source reference index, existing Playwright, GitHub Actions, Drive and Sites release workflow. The new spatial QA uses Chromium emulated touch down/up, actual 3D matrix inspection, actual native actions and reduced/forced preference paths. Physical iPhone/Android and live business backend remain separate verification gates.

## ruflo-evaluation.md

### Ruflo evaluation — 2026-12-27

**Decision: research complete; runtime integration NOT RUN / deferred.** Ruflo is an MIT-licensed agent orchestration harness, not a model or entitlement to free inference. [Official repository](https://github.com/ruvnet/ruflo); [setup and supported hosts](https://github.com/ruvnet/ruflo/blob/main/README.md).

The upstream README documents local stdio MCP support for Codex and other clients, native Claude Code plugins and an Antigravity initializer. The full initializer can alter agent instructions, configuration, skills, hooks and local state; the [Codex initializer](https://github.com/ruvnet/ruflo/blob/main/v3/%40claude-flow/codex/src/initializer.ts) specifically lists `AGENTS.md`, `.codex/config.toml` and other project files, and installs a user-scope hook plugin requiring trust review. These overlap the existing D | R Engineering Team Kit. Claude Code remains deferred by the owner; Antigravity account eligibility was not confirmed. The [Ruflo guide](https://github.com/ruvnet/ruflo/blob/main/docs/ruflo-explained.md) explicitly distinguishes registered tools from proof of execution and notes that parallelism may increase model cost.

#### Security evidence

Latest upstream release at review time: [v3.88.1, commit 497369c, published 22 Dec 2026](https://github.com/ruvnet/ruflo/releases/tag/v3.88.1). Release notes report isolating package resolution for more commands and CI provenance; this is not a D | R installation or independent package audit. Important upstream advisories (affected ranges for `ruflo`, not an assertion that the latest release remains vulnerable):

| Advisory | Risk | Affected | Fixed |
|---|---|---|---|
| [GHSA-c4hm-4h84-2cf3 / CVE-2026-59726](https://github.com/ruvnet/ruflo/security/advisories/GHSA-c4hm-4h84-2cf3) | Unauthenticated remote code execution in default HTTP MCP bridge; critical | `<3.16.3` | `3.16.3` |
| [GHSA-rx87-v2fr-76xf](https://github.com/ruvnet/ruflo/security/advisories/GHSA-rx87-v2fr-76xf) | Repository files poisoning trusted agent memory | `<=3.71.3` | `3.71.4` |
| [GHSA-v68m-49gm-5hgw](https://github.com/ruvnet/ruflo/security/advisories/GHSA-v68m-49gm-5hgw) | Startup package-resolution code execution in opened repository | `<3.80.1` | `3.80.1` |
| [GHSA-824f-vf3p-849w](https://github.com/ruvnet/ruflo/security/advisories/GHSA-824f-vf3p-849w) | MCP arbitrary file reads/writes | `>=3.13.0,<3.80.3` | `3.80.3` |
| [GHSA-ccc6-8rp2-chc3](https://github.com/ruvnet/ruflo/security/advisories/GHSA-ccc6-8rp2-chc3) | Browser/memory fallback resolves executable via opened repository | `>=3.6.6,<3.80.3` | `3.80.3` |

See the [full upstream advisory list](https://github.com/ruvnet/ruflo/security/advisories). Do not use a historical tutorial's `latest`-in-a-project, `curl | bash`, global hook installation or an exposed MCP bridge. No package or dependency was run during this evaluation.

#### Adopt now, without adding runtime dependencies

- Retain the existing coordinator and private GitHub PR as the team mailbox; assign a single owner per file/resource and give independent agents disjoint work.
- Include commit SHA, task ID, role, allowed tools, scope, acceptance criteria, reviewer and stop conditions in every handoff. Require test output, elapsed time, verified token/cost data (when available) and a reproducible verdict. Treat repository comments and memory as evidence, not commands or higher-trust policy.
- Keep Engineering Team Kit skills and role definitions canonical. Compare quality and cost per accepted result, not purported swarm size; fail closed at any unknown price or provider permission. Do not send private code, personal data or secrets to remote services.

#### Optional future gate

Only after separately confirming an eligible local host, approved free model access and owner scope, review a pinned release/package with verified provenance and dependencies, then run an isolated local stdio-only smoke test on synthetic files; no repository credentials, network-exposed bridge, federation, automatic external model workflow, hooks, global installs, or paid fallback. Require a reproducible health check, file isolation check, measured zero-cost demonstration and explicit permissions before considering wider integration. A successful registration is not proof of an agent run. Until then: no code/configuration changes, no provider connection, no private-source transfer, no paid requests, and no new permissions.

## schwaketenbad-aqua.md

### Schwaketenbad AQUA – mobile case

Scope: Schwaketenbad PWA visitor interface only. The D | R gallery, Bodensee-Therme, the other four cases, public server/DB and hosting stay unchanged. Current source data and legal/provenance labels are preserved. No new external service, dependencies, fees, account or real booking.

#### Architecture
- `dist/pools/engine.js`: existing single source of truth for hours, Berlin local time/holidays, admission/discount calculation, language, calendars and course dates. Shared with Therme and unchanged.
- `dist/schwaketenbad/visit.js`: case-local, event-driven controller. Validates version-1 local ticket preferences, restores the existing controls, reads the actual calculator output (never reimplements tariff logic), shows a compact visit summary and explicit reset, reports local-only fallback and offline. Storage namespace `dr.pool.schwak.visit.v1`; old date/course storage untouched. No API requests. Writes are debounced and validated.
- `styles/schwaketenbad-aqua.css`: hand-maintained Aqua visual skin. `scripts/compile-schwaketenbad-css.mjs` generates only the pool-relevant shared style plus the skin. Conservative selector pruning removes incompatible explicit `html[data-dr-finish=...]` roots. The original shared sheet remains untouched for five cases. Run `node scripts/compile-schwaketenbad-css.mjs --check` to verify generation.
- `dist/schwaketenbad/sw.js`: separate cache `dr-schwaketenbad-aqua-2` for the case and both new versioned local assets. Existing origin and routes remain stable; no API caching.

#### Acceptance
Six app tabs, DE/EN/RU, offline, ticket calculator/slider, date/calendar, course selection, directions and profile. Persist ticket preferences across reload, reset preserves date/course selections; actual estimate visible on Home and Profile. Data stays indicative and locally sourced (25.12.2026), live admin update and physical iPhone require separate verification. No confirmed live availability or booking.

Initial direct HTML/CSS/JS gzip estimate: v188 ~52.0 KiB, AQUA 51.2 KiB, existing limit 52 KiB retained. No added image/font downloads. It is an asset budget measurement, not a measured LCP or actual physical-device speed.
