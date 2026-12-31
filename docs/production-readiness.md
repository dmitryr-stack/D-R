# Production readiness · RC210

## Candidate review

Keep the deployed version unchanged until the release is approved. Review the
head of the release-validation branch. The local verification used the RC210
archive plus Stack4, Stack6, Stack9 and Stack12 overlays. It is not a GitHub CI
attestation.

| Local verification | Result |
| --- | --- |
| Eval Engine build and regression suite | 434 tests passed |
| Engineering test suite | 176 tests passed |
| Compatibility and synthetic startup | 22/22 |
| Initial transfer budgets | 11/11 |
| Public static HTML direct local links and media references | 12 pages, 0 missing |
| Admin, FlowDesk, migration, build target and offline test subset | 60/60 (included in 434) |

Static references do not establish link interaction or network availability.

## Release blockers

- Exact candidate CI run and browser evidence. Inspect screenshots and visual
  diffs for seven routes at five viewports; review reduced motion, forced
  colors, keyboard and empty/error/offline states.
- Physical iOS and Android: record OS/device, portrait and landscape, safe
  areas, touch, navigation, background/foreground, persistence and offline
  behavior. Emulation is separate.
- Record Lighthouse performance, accessibility and SEO metrics and measured
  animation responsiveness. Compressed asset sizes are not device performance.
- Independent security review and synthetic rollback/recovery proof.
- Confirm the owner-selected environment and data migration/backup plan
  before any production change.

The candidate CI builds only local previews. Browser screenshot comparisons
use a fixed date and an RGB channel threshold of 12 to reduce time-related
noise and catch saturated color changes. Review dynamic date behavior
separately. Browser results and screenshots are retained for seven days.
