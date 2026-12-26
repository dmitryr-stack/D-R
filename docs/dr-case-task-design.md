# Case-focused task design candidate

The DR root and both public data/auth boundaries remain unchanged. The four cases below can be reviewed and approved individually; no merge or deployment is implied. BGK is not modified in this work. Separate pool product decisions are out of scope.

## Freshbites & Coffee

Both web and app start with their own brand and a real task above the small editorial illustration. The mobile app has distinct Start/Karte/Bowl/Besuch destinations with one round active icon. The menu presents a grouped list; existing categories, counts and three valid style-selection controls are preserved. Ingredient options are grouped, with a two-column fallback at 320px to avoid splitting German words. The existing local draft, price caveat and official ordering link retain their original semantics. No real order or payment.

## THE SALON

Both web and app use warm champagne/balayage surfaces and a compact starting action. The app removes the photo wallpaper; existing photos remain editorial content and the team photograph is not hidden or replaced. Grouped service entries still prefill the local appointment draft and price question. Optional time/note fields are disclosed on request, and the required fields and visible local-only demo warning remain. No actual appointment or message is sent. No invented service prices.

## DANCE4YOU and Belegungsplan

Dance has a distinct Start and four icon+label tasks. The managed dated notice remains visible across tasks, and home-only links/footer stop following every task. Its published course selection, pricing and draft route are unchanged. Plan uses the same compact round-icon vocabulary on its existing three pool/club selectors, without changing data, week, statuses, conflict handling or business rules.

## Verification

Managed Chromium measured Fresh/Salon app at 320×568, 375×667, 390×700, 430×844; all checked client widths equalled scroll widths, dock links 55px high and active Home visible. Fresh 320: 4 filtered bowl cards, existing choose buttons 84×44, Chicken→Bowl prefill and locally saved draft; final ingredient control dimensions 122/122/249×44px with German labels intact. Salon 390: all three service rows 135–136px high; Balayage→appointment prefill with price hint, collapsed optional fields, local sample draft contains DEMO and Balayage, no input autofocus. Mobile web Fresh430/Salon320: editorial images 150/145px; first primary controls y329/y292, no overflow. Dance320: five 57×54 controls, 27 course rows, footer hidden on course tab, single dated notice. Plan390: three 117×58 controls, 24px icons and same KW52 after tab switch. Actual screenshots were inspected; physical iOS/Android, native signing and live hosting were not verified. All case data remains local demos in static preview.
