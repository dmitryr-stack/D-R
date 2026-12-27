# Schwaketenbad AQUA – mobile case

Scope: Schwaketenbad PWA visitor interface only. The D | R gallery, Bodensee-Therme, the other four cases, public server/DB and hosting stay unchanged. Current source data and legal/provenance labels are preserved. No new external service, dependencies, fees, account or real booking.

## Architecture
- `dist/pools/engine.js`: existing single source of truth for hours, Berlin local time/holidays, admission/discount calculation, language, calendars and course dates. Shared with Therme and unchanged.
- `dist/schwaketenbad/visit.js`: case-local, event-driven controller. Validates version-1 local ticket preferences, restores the existing controls, reads the actual calculator output (never reimplements tariff logic), shows a compact visit summary and explicit reset, reports local-only fallback and offline. Storage namespace `dr.pool.schwak.visit.v1`; old date/course storage untouched. No API requests. Writes are debounced and validated.
- `styles/schwaketenbad-aqua.css`: hand-maintained Aqua visual skin. `scripts/compile-schwaketenbad-css.mjs` generates only the pool-relevant shared style plus the skin. Conservative selector pruning removes incompatible explicit `html[data-dr-finish=...]` roots. The original shared sheet remains untouched for five cases. Run `node scripts/compile-schwaketenbad-css.mjs --check` to verify generation.
- `dist/schwaketenbad/sw.js`: separate cache `dr-schwaketenbad-aqua-1` for the case and both new versioned local assets. Existing origin and routes remain stable; no API caching.

## Acceptance
Six app tabs, DE/EN/RU, offline, ticket calculator/slider, date/calendar, course selection, directions and profile. Persist ticket preferences across reload, reset preserves date/course selections; actual estimate visible on Home and Profile. Data stays indicative and locally sourced (25.12.2026), live admin update and physical iPhone require separate verification. No confirmed live availability or booking.

Initial direct HTML/CSS/JS gzip estimate: v188 ~52.0 KiB, AQUA 50.8 KiB, existing limit 52 KiB retained. No added image/font downloads. It is an asset budget measurement, not a measured LCP or actual physical-device speed.
