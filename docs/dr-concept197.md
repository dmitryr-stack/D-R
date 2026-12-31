# D | R RC197 — task-first case architecture

Baseline: fully tested RC196.1 (`387fd0a9b00abb16c61ba5082bec4bfacddc38f1`). This is an independent candidate, not a live release. Keep D | R root, actual business data, local persistence safeguards, route contracts and functioning capabilities. Make mobile home screens decision-oriented, with a clear path to the relevant task, useful real data and secondary visual storytelling rather than decoration-first screens.

## Design principles
- Tide Guide: the visit state/time/conditions must be immediately comprehensible.
- Things 3: focus and progressive disclosure rather than a crowded schedule.
- Revolut / Trade Republic: prominent trustworthy figures and direct actions.
- Airbnb: a concrete service choice that leads into the relevant task.
- ClassPass: available classes and course selection before marketing imagery.

These are public product design principles, not copied proprietary code or identity. Keep current offline HTML/CSS/JavaScript, no new framework, paid service, new data source, server change or real transactional action. Preserve accessible touch targets, keyboard/focus restoration, localization, reduced motion and forced-colors. Each case must have a concrete task-flow or information-architecture change as well as a visual change. Verify all routes, budgets, Node tests, Chromium and WebKit; a physical iPhone and live backend remain distinct unverified gates.

## Implemented Mobile Only scope
- D | R gallery: six portrait mobile app previews and one canonical launch per case. The previous website/app dual choice and desktop/tablet mockups are removed; the brand, lookup, saved cases and intake remain.
- All pool and planner entries use one app UI; previous `view=web` links continue to function as legacy links to the same application.
- Salon/Fresh/Dance legacy root pages are minimal same-origin app redirects with allowlisted languages and task anchors. No old website is rendered; separate Salon standalone code is retired from the candidate. Existing versions remain available in Git history.
- Pools: live visit dashboard before photo, Therme actual selected-date estimate and direct calendar.
- Plan: actual weekday focus toggle, full names, same weekly schedule and status data.
- Salon: actual consultation choice carries selected service into local draft; no booking sent.
- Fresh: actual published bowl choices select the existing radio and open builder; no order.
- Dance: actual next class, Berlin date/time rollover checked before selecting the local trial draft.

Local verification: 370/370 tests (new behavior and legacy mobile-only contract, not prior web-mode assertions), full build and preview, all 9 asset budgets, 32/32 team kit checks. Repeat Chromium/WebKit and current screenshots before marking candidate ready.
