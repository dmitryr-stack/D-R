# Freshbites draft retry and stale-tab guard

Task: DR-FRESH-DRAFT-01. Base: v194 (`2e206aedbb54f8aada9a6d42ef7bb2258a98ecfc`).

Use the existing project-local storage contract, with an explicit stale-snapshot check before writing or deleting. Identical replay is a no-op; a changed draft is preserved, and the visitor can copy their current selection before reloading. Reset also checks again after the confirmation dialog. No new dependencies, backend requests, data schema or orders.

Five neutral regression cases against unchanged v194: 0/5. Against this change: 5/5. Full Node suite: 340/340. Build, route/path validation, nine initial asset budgets, static preview, mobile assets, both CSS compiler checks and existing team-kit tests (32/32) passed locally. No paid API or external inference calls. Browser run NOT RUN: Chromium executable unavailable and official browser archive download failed. Real iPhone, hosting, production and external review NOT RUN.

Boundary: localStorage read/compare/write detects a previously committed conflicting draft; it is not an atomic transaction across perfectly simultaneous tabs. Nothing is sent outside the demo. Separate branch only; no release or merge. Further work: verify real concurrent browser behavior and visual issues before release.
