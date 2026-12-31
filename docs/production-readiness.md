# Production readiness · dot/dr-bodensee

Keep the deployed version (RC210) unchanged until the owner approves a release.
Review the exact head of the candidate. Local results below support the review;
they are not a GitHub CI attestation. The pull request's own CI run is the
evidence of record.

| Local verification (31.12.2026) | Result |
| --- | --- |
| `npm test` (build, then tests/*.test.cjs) | 444 passed |
| Engineering test suite | 251 passed |
| Compatibility and synthetic startup | 24/24 |
| Stack4 evidence | pass |

## CI gates for every pull request into dot/dr-bodensee

- Quality checks: CSS budgets, `npm test`, Eval Engine, engineering tests,
  compatibility and startup.
- Browser QA: owner and public previews, Reverse API observation, forced
  colors and reduced motion at 320/390/430, WebKit iPhone emulation.
- Stack12 visual comparison: home and six cases at 320, 360×640, 390, 430
  and 1440 against the base commit of the pull request (pushes: the previous
  branch state), so every change shows its own visual diff; dot/dr-stack12 and
  dot/dr-stack15 keep the pinned Stack9 reference. Screenshots use a fixed date
  (29 December 2026) and an RGB channel threshold of 12, so saturated colour
  changes are caught; load time is measured with a monotonic clock from
  `goto` to `load` (limit 2500 ms on loopback). Screenshots, diffs and
  reports are kept as the `dr-release-visual-evidence` artifact for 7 days.
  Dynamic date behaviour is reviewed separately. A look that changes on purpose
  is declared in `engineering-team/visual-changes.json` with the exact base
  commit, the routes and the reason. It excuses pixel differences only, on those
  routes only, and stops applying as soon as the base moves on; errors, overflow,
  reload and load time still fail.

## Release blockers

- Exact candidate CI run and browser evidence: inspect screenshots and visual
  diffs; review reduced motion, forced colors, keyboard and empty/error/offline
  states.
- Physical iOS and Android: OS/device, portrait and landscape, safe areas,
  touch, navigation, background/foreground, persistence and offline behaviour.
  Emulation is separate.
- Lighthouse performance, accessibility and SEO metrics and measured animation
  responsiveness. Compressed asset sizes are not device performance.
- Independent security review and synthetic rollback/recovery proof.
- Owner-selected environment and data migration/backup plan before any
  production change.
