# RC209 — six individual design systems and 3D touch

User provided four visual references: cream/rose/terracotta gradient, atmospheric violet/coral glass treatment, light lavender mobile utility UI, and black/emerald layered fintech UI. These are treated as visual principles, not copied screens, brands, logos or images. Each app has its own palette, density and task visual hierarchy while retaining RC208 functionality and motion. The existing D | R website remains a lightweight portfolio; the catalogue only changes its real screenshot/version references. All dated source data and demo labels remain intact.

| Application | Direction |
|---|---|
| Schwaketenbad | Marine navy and cyan water light; icy raised task card, dark floating dock. |
| Bodensee-Therme | Warm mineral sunrise with peach/lavender/cream and dark forest active emphasis. |
| Belegungsplan | Pearl white and mist lavender/graphite; actual semantic status colors retained. |
| THE SALON | Cream/rose/terracotta balayage gradient, editorial cocoa and layered service tiles. |
| Freshbites | Forest graphite + lime, deep layered amount surfaces, readable local product cards. |
| DANCE4YOU | Amethyst/copper sunset, warmer stage glow, amber actual choices and distinct dark dock. |

## Real spatial feedback
- Passive, scoped primary pointer press on actual buttons, links, radio/checkbox labels and range controls; no event prevention or replacement of their native semantics. The press marker is removed on release/cancel/blur/pagehide/media change; short taps get a finite minimum response. Cancel movement for non-range interactions so scrolling is not treated as activation. No inert-screen fake action, no automatic animation on load.
- Tabs/buttons tilt with CSS perspective, rotateX and translateZ (3D matrix), using short transitions and a definite active state. Bottom sheet openings have real perspective/rotation/depth animation and return to normal geometry immediately after bounded 180ms entry, avoiding persistent transforms that conflict with swipe-to-close. Sliders keep the actual range track fixed, with depth shadow and thumb transform feedback; true amount changes still use RC208 state animations.
- Forced colors and reduced motion turn off nonessential spatial motion while all navigation, native inputs, calculations and dialog focus continue to work. Reduced transparency retains solid surfaces. Physical haptic feedback/native 3D runtime is not claimed. This is native CSS/JS web motion, not a graphics-engine scene.

## Resource and team boundaries
No new runtime dependencies, CDNs, model calls, data sharing, real payments, orders or bookings. Existing compressed asset budget caps for six task routes increased exactly 1 KiB each after measured palette + touch changes; new measurements stay below the explicit caps. The portfolio/cat routes retain their existing caps. Generated screenshots are actual 320×692 captures and preserve previous routes/cache versions. All six sets remain separate.

30 local role templates are saved in `.codex/agents/` and mapped with 23 registry tool positions; 15 earlier cards preserved. Actual work uses scoped case implementers and independent product/visual/accessibility reviewers, no 30 external AI connectivity claim. Tools applied selectively: Engineering Team Kit, Agency Agents role adaptation, Open UI / Emil Kowalski motion principles, Taste, source reference index, existing Playwright, GitHub Actions, Drive and Sites release workflow. The new spatial QA uses Chromium emulated touch down/up, actual 3D matrix inspection, actual native actions and reduced/forced preference paths. Physical iPhone/Android and live business backend remain separate verification gates.
