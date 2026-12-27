# D | R — Indigo baseline v1

Approved reference: 18 December 2026, screenshot of the Indigo desktop preview. This is the immutable visual baseline for future portfolio revisions. Work on a copy or branch; do not overwrite a saved source archive.

## Visual identity

- Wordmark: D, a fine vertical rule, R. The rule is a graphic separator, not a letter.
- The D | R wordmark stands alone. The author line, Built around you., has its own zone beside the mark, shifting to a lower right-aligned zone on narrow screens.
- Palette: warm ivory / cream (#FFF5E3), muted blue-gray (#B4BDCC) and smoky indigo (#536582), deep ink blue (#253B56), petrol turquoise (#197F83). Subtle matte gradients across the full page, no visible seam between navigation and hero.
- Typographic hierarchy: Georgia/Times serif for the wordmark, headings and descriptor; Manrope for body copy and practical controls.
- Project surfaces: warm ivory to pale slate-blue/silver, restrained 22px corners, soft shadows.
- Project visualizations: two distinct facility case tiles; Belegungsplan phone beside/overlapping the laptop showing the real demo calendar. Avoid elongating either device. Background and content remain readable.
- Mobile: single-column responsive cards; retain the recognizable gradient and all primary actions with no horizontal scrolling. The language chooser and navigation stay compact. No abrupt transitions.
- Lower sections: Leistungen and Arbeitsweise match the upper project panels, with a coherent footer (small D | R returning to top, print control).
- QR codes remain directly visible; sharing works through the existing share/copy action. Preserve access restrictions and the distinction between demo/sample data and production.
- Homepage features Schwaketenbad Konstanz, Bodensee-Therme Konstanz, Belegungsplan, THE SALON Konstanz, Freshbites & Coffee and DANCE4YOU. Archived standalone demos are not promoted on the homepage.

## Baseline rules

Default: `data-style="reference" data-tone="indigo"` (URL override `?style=reference-indigo`). Other palette experiments are optional; do not change the default without Dmitry's direction. Preserve full functionality, DE/EN/RU, offline/manifest behaviour, accessibility, and tested links.

- Indigo uses a shared cream (18%) → smoky blue (52%) → turquoise (30%) diagonal from the upper left to the footer. At the top, navigation exposes the page itself; while scrolling, it uses the same axis with a soft edge. The D | R wordmark is unchanged.
- The author line pairs clean lightweight sans-serif with a finer serif “you” in muted rosewood, without ornament or artificial depth.
- The mobile top safe area uses a smoky-blue-to-teal fade for the standalone iPhone web app; Safari chrome has a matching solid fallback.
- The web autograph has a larger scale and a restrained cream rim and ink shadow; its divider-centered placement is unchanged.

## In-preview project routes
The portfolio's published static build includes project snapshots on the same origin: `/schwaketenbad/`, `/bodensee-therme/`, `/belegungsplan/`, `/the-salon/`, `/freshbites/` and `/dance4you/`. The latter two have dedicated `app/` routes. Preview launchers, share targets and QR codes use these routes without opening new tabs. External maps, official shops and contact actions remain external when selected. The standalone publications are unchanged.

The two independent facility cases are guest-side previews: its staff APIs, live occupancy, push announcements and optional downloadable model are not connected to this private portfolio. The regular calculator, route information, schedule and built-in guide remain local. Freshbites caches its app only within its own scope; its draft does not place an order. The salon app prepares a local mail draft only.

## Dusk skin (owner reference, 27 December 2026)
`data-skin="dusk"` is the default on the hub (`assets/dr-dusk.css`) and the six cases (`assets/dr-dusk-case.css`): sunset-lake artwork (`assets/dusk-lake.svg`, original), glass cards, orange primary actions, purple floating tab bar. Light cases use a pale dawn variant so their brand text stays readable; DANCE4YOU uses the dusk variant. Removing the `data-skin` attribute restores the Indigo look; on the hub, any `?style=` override does the same.
