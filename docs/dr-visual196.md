# RC196 — six distinct mobile art directions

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
