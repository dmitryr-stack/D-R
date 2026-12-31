# RC208 — Design Motion / six mobile products

RC208 keeps the established D | R editorial portfolio and existing app routes. Each product evolves its real task rather than layering on animation or fictitious features. The six campaign images are actual 320×692 captures of the new task screens on deterministic, clearly dated demo data. The separate catalogue only updates asset versions. Previous RC207 and public RC206 remain available for rollback.

## Delivered within the products
- Schwaketenbad: chosen visit day, hours and last entry are separate from the current day clock. Duration sheet displays exact group estimates for each valid option, selected option/calc agree. Actual quote update uses cancellable 120ms animation; unchanged amount does not animate.
- Bodensee-Therme: conditional sauna availability notice, zone/date schedules and duration alternatives with exact amount, unsupported option has no invented price. Actual estimate changes use cancellable 170ms motion.
- Belegungsplan: selected-day scheduled minutes derived from visible actual time intervals, excluding cancelled slots; selected-day/week motion is bounded 160ms. All sample statuses and local edit/history behavior remain; no live attendance or sync claim.
- THE SALON: selected service, stylist tier, quantity and published per-person price basis are explicit; draft carries exact estimated amount. Actual input/visible local draft change uses 160ms response; no AI API or actual appointment.
- Freshbites: quantity × menu-only estimate distinct from the single locally saved bowl; allergen/provider and no order/payment limits retained. Ingredient selection uses real visual feedback; actual group total uses 180ms guarded opacity response (no animation for unchanged amount).
- DANCE4YOU: filtered class result and selected course respond to real state. Explicit selected-course CTA prepares a local trial enquiry, no booking. Prior selection stays visible and marked when outside the current filter, and next matching course remains available separately; independent review caught this and actual Monday→Tuesday regression passes at 320/390/430.

## Engineering and motion constraints
Motion is finite, interruptible and event-triggered; no autoplay. Actual numbers/state update immediately and stay accessible. Reduced-motion/forced-colors preserve all functionality and prevent nonessential motion. No new dependencies, runtime image/video asset imports, paid tools, external requests or writes. Existing six SVG assets remain original and local. The UI approximates native layered feedback but is PWA, not Apple-native Liquid Glass or physical haptics. 15 local specialist role cards are versioned; only actual delegated workers used, third-party provider connection not implied.

## Local verification and review
- 429/429 Node regressions, 41/41 team tests, generated CSS, project paths, 11/11 existing code budgets. Plan/Dance review found and fixed stale filter selection instead of hiding the issue.
- Independent combined final public preview: 42/42 mobile navigation, input/change/selection, modal/focus, state-specific motion, reduced motion and forced-colors. 320/390/430 Chromium emulation. All inspected routes stayed local GET/HEAD; no request error or JS error. Extra pool 18 language/width/product scenarios run separately.
- A browser harness edge case reproduced in RC207: Chromium 151 may report navigator.onLine true on cached reload despite context offline. Existing offline test retains true cached reload, asserts service worker control, conditionally reasserts CDP network state and checks real offline banner. No app data/UI is mocked.
- CI and WebKit iPhone emulation are recorded for exact release commit separately. Physical iPhone/Android, full native Haptics, screen reader with physical device, real business data/sync/payment/booking and public deployment are NOT RUN unless explicitly verified.
