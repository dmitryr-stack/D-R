# D | R native apps

Seven apps from one codebase: six cases and the portfolio that contains all of them. Expo SDK 58, React Native, iOS and Android.

| `CASE` | App | Idea | Reference | Colours (Sanzo Wada) |
| --- | --- | --- | --- | --- |
| `schwaketenbad` | Schwaketenbad | The swimming lane is the timeline of the visit | [Flighty](https://developer.apple.com/news/?id=970ncww4) | 151 |
| `therme` | Bodensee-Therme | Pull the sun to the arrival hour | [Tide Guide](https://www.apple.com/newsroom/2026/06/apple-reveals-winners-of-the-2026-apple-design-awards/) | 166 |
| `plan` | Belegungsplan | Departure board, one swipe per lesson | [Flighty](https://developer.apple.com/news/?id=970ncww4) | 345 |
| `salon` | The Salon | The price list adds itself up and becomes a message | [Service first](https://weareaffective.com/learning-centre/how-should-i-design-apps-for-beauty-and-salon-businesses) | 273 |
| `fresh` | Freshbites | One bowl, drawn live from every choice | [Sweetgreen](https://desirabilitylab.com/backfill/backfill-2025-379-sweetgreen-bowl-customization) | 278 |
| `dance` | Dance4You | The timetable as a poster | [STEEZY](https://steezy.co/posts/say-hello-to-our-brand-new-look) | 170 |
| `portfolio` | D \| R | Posters, live view and all six apps inside | D \| R Life | own gradient |

## Run

Node 24 or newer.

```sh
npm ci
CASE=portfolio npx expo start      # iPhone or Android phone with a development build or Expo Go, if it supports SDK 58
CASE=therme npx expo run:ios       # needs macOS and Xcode
CASE=therme npx expo run:android   # needs the Android SDK
```

## Check

```sh
npx tsc --noEmit
npm test                                                   # prices, hours, timetables against the web cases; colours and contrast
CASE=portfolio npx expo export -p ios --clear              # --clear is required: the start folder is part of the bundle
CASE=portfolio npx expo export -p web --output-dir out --clear && node scripts/preview.mjs out preview
```

## Structure

- `src/routes/<case>`: screens of one app. `src/routes/portfolio/<case>` reuses the same screens.
- `src/cases`: the interface of each app. `src/logic`: rules without interface code, tested with Node.
- `src/core`: storage, languages (DE, EN, RU), shared controls, `wada.ts` with the colour combinations, `looks.ts` with the poster and card colours of each case.
- `core/tabs.tsx` uses the system tab bar on phones; `core/tabs.web.tsx` exists only for the browser preview.

## Rules

- Independent design concepts, not official apps. Nothing is booked, ordered or sent.
- Opening hours, prices and timetables are saved in the app with their check date. They do not update by themselves.
- Entries stay on the device. No accounts, tracking or network requests.
- The colour data comes from [dictionary-of-colour-combinations](https://github.com/mattdesl/dictionary-of-colour-combinations) (MIT), used only in tests.
- Not part of this folder: signing, store accounts and store releases. They need the owner's approval.
