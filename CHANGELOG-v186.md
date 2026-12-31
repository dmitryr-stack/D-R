# D | R v186 — Optimized Source

Changes from v185, with the original five cases and visual baseline preserved:
- Refined Indigo technical-services layout: readable hierarchy, responsive grid, existing warm-to-slate palette; keyboard skip navigation where missing and common visible focus.
- Static Vercel and native build targets now have explicit read-only mode; no live auth UI or erroneous project-configuration polling. This avoids up to 15 attempted background polling requests per minute on an active demo page (when a usable API would be polled every 4 seconds); failure backoff previously lowered the actual count on an unavailable API. Live Cloudflare mode keeps its four-second update cadence and gains request timeouts.
- Added durable shared five-attempt PIN gate per authenticated identity over ten minutes for both real admin login routes. Local migration 0003 must precede any live Worker update; no production DB touched.
- Offline navigation handles DANCE4YOU index.html bookmarks and 5xx/network failures consistently while returning authentication-denied responses, not cached content in their place. All changed PWA cache versions are bumped.
- Lossless PNG optimization: 15 icons/assets, pixel-identical RGBA, 67,727 bytes saved. Original photo content unchanged. Restored estimated compressed initial asset budget checks (nine routes).
- 154 automated tests passed on Node 24, including new rate-limit, offline and build-mode regressions; path check and static/native build passed. No APK/IPA build, live admin migration or browser/physical-device retest claimed.

## Commands
node scripts/build-admin.mjs
node --test tests/*.test.cjs
python3 tests/check-project-paths.py
node scripts/check-budgets.mjs
node scripts/build-preview.mjs
node scripts/prepare-mobile.mjs
