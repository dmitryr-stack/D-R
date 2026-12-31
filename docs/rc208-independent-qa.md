# RC208 independent mobile acceptance
This is a release-candidate supplement, not a new app feature or external audit. The original source and artifacts are not edited.

## Reuse the repository’s existing gates
- Run node --test tests/*.test.cjs, path tests, CSS compiler checks, asset budgets, Engineering Team Kit checks, and existing browser/axe/WebKit gates on the exact candidate. Keep exact-head CI evidence separate from local output.
- Existing browser script covers actual pool calculations and date persistence, status/Plan functions and weeks, Salon local quote/booking draft, Fresh local bowl pricing and save, Dance filters and local ICS, offline PWA checks and screenshots; existing axe checks WCAG tagged rules. No automated axe violations is not complete accessibility.
- Run the independent comparison script against generated preview of RC207 and then RC208 from separate clean contexts. No third-party HTTP requests or writes are sent: the script aborts every such attempt, excludes service workers solely during cold-load monitoring and does not sign in.
- Existing documented asset budgets are compressed estimates of HTML and referenced JS/CSS/fonts; independent first-load numbers include actual requested static images and fonts, estimate gzip, and are not actual server transfer speeds.

    CHROMIUM_PATH=/path/to/chrome-headless-shell node rc208-independent-review/acceptance.cjs /path/to/RC208 > rc208-independent-review/rc208.log
    node /path/to/RC208/scripts/check-budgets.mjs

Set PLAYWRIGHT_MODULE=/absolute/path/to/playwright or NODE_PATH when needed. No new dependency installation. The script runs 6 routes × 3 widths (320/390/430) × 2 motion preferences. It uses actual keyboard controls and real app state: count/duration quote, Plan week selection, Salon price service, Fresh quantity/locale, Dance course filter. It checks all tabs, real ARIA selection, bounded dock controls, real keyboard-triggered dialogs and focus inside/Escape return, actual opening animation evidence, final sheet geometry, reduced motion declarations and active visible animations, resource failures and request origin/method. Reduced-motion checker excludes colors-only transitions; touch/native-device tests remain separate.

Where the new RC208 includes new animated targets, inspect each in code and runtime:
- No animation fabricates numbers, results, urgency, booking, checkout or data. No animation opens an unsolicited dialog. A state change originates in an actual control and updates existing underlying content/local data; opening animation is finite and settles within bounded geometry. Repeated clicks do not replay fabricated state or reset local data.
- Modal keyboard focus, escape, backdrop/close handling, restoration when rerendered, no Escape-driven destructive change, not hidden under bottom dock. Touch 44px geometry on actual controls at 320/390/430; no horizontal clipping in screen/browser; scroll correctly as content extends. Check physical safe-area and keyboard only on real devices, not inferred.
- Reduced motion must preserve actual selection/readable state while removing nonessential transform/opacity/scale/translation/continuous motion. Forced-colors mode must retain visible states and keyboard focus; contrast on dark gradient and light sheets must remain readable. Use existing axe suite and manually inspect contrast on gradient/image surfaces.
- Audit original local asset SVGs and CSS: no scripts, embedded remote refs, proprietary code/assets or redistributable-license conflicts; preserve license notices for existing fonts. Design libraries listed in RC207 are inspiration only, no React migration or pro imports. No new package, global script/hook, privileged gateway, subscription, API key, external model or paid provider. New source assets must have explicit origin.
- Verify every changed CSS/JS and new asset has coherent cache URL/cache-version mapping in all affected service workers, no admin data caching and no alternate network write path. Retest warm offline as a separate existing service-worker test (never infer it from this cold-load run). Build artifact matches actual source, main landing DOM/CSS and site composition remain unchanged except approved campaign image refresh/version. Verify local rollback viability and preserve previous releases. No deploy/push without owner gate.

## Release blockers
- Wrong value/state, attempted off-origin/writing network, resource/load/JS errors, unlabelled fake data, unrequested modal or deployment, new dependencies/licensing issue, hidden keyboard focus, changed accessibility or motion safety, >2px viewport overflow, navigation target <44px (0.5px rounding tolerance), stale cache, failed existing CI.
- Existing baseline RC207 code budget is already near cap: Aqua 53.9/54, Therme 51.8/52, Plan 71.9/72, Salon 64.8/65, Fresh 63/63, Dance 61/61 KiB. Use existing caps; any requested intentional change must document measured delta, reason and acceptance. Do not silently relax the threshold.
- Report new cold-entry actual requested asset-estimate deltas against RC207, plus original code budgets. Cold asset estimates are comparative evidence, not independent speed claims or unapproved hard caps.
- Physical iPhone/Android, native install/VoiceOver/TalkBack, production ingress/live pricing/data and actual rollback: NOT RUN until verified. Local browser PASS is not publication approval.

Optional separate forced-colors pass (all six at 390px, reduced motion):

    QA_FORCED_COLORS=active CHROMIUM_PATH=/path/to/chrome-headless-shell node rc208-independent-review/acceptance.cjs /path/to/RC208 > rc208-independent-review/rc208-forced.log

The same keyboard/state tests run with forced colors and every navigational selected state must retain a visible >=2px outline. Run static audit and comparison as follows:

    node rc208-independent-review/static-audit.cjs /path/to/RC207 /path/to/RC208
    node rc208-independent-review/compare.cjs rc208-independent-review/baseline-strict.log rc208-independent-review/rc208.log
