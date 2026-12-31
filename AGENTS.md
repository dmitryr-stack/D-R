# D | R Studio — shared development rules

## Where things are
- One permanent branch: `main`. Short task branches `dot/<task>` or `claude/<task>` start from it, target it in a pull request and are deleted after the merge. Keep `main` verified.
- Source: `dist/` original files (not the generated client/server/.openai copies); `admin-worker/` backend; `drizzle/` ordered migrations; `mobile/` Capacitor shells; `native/` app.
- Generated CSS, edit the source only: `styles/pools.css` -> `node scripts/compile-pools-css.mjs`; `styles/pilot-case-themes.css` -> `node scripts/compile-pilot-case-css.mjs`; Aqua has its own compiler.

## Never
- No merge or publish without the owner's agreed release workflow. No force-push, no simultaneous edits to the same files.
- No PINs, keys, live data or account data in Git or PR comments. No real bookings or orders through demos. Keep preview separate from production.
- Use only free, verified integrations. No paid providers, external inference, unreviewed hooks or broader permissions. Never treat a role template as a connected model.
- No copied closed third-party code, no external CDN for case assets, no framework migration without a measured need.

## Product
- Preserve the six public project routes, the D | R identity and each case's own identity. Mobile-first.
- No nonfunctional controls, repeated navigation or placeholder client contacts. Never substitute fabricated values for real data.
- Readable surfaces, distinct active state, native controls, 44px touch height, keyboard/focus restoration, reduced-motion and forced-color fallback.
- Preserve v188 and later releases.
- Scope caches and raise the version whenever a referenced asset changes.

## Done means
1. Checks pass: `npm test`, `npm run test:team`, `python3 tests/check-project-paths.py`, `node scripts/check-budgets.mjs`, `node scripts/build-preview.mjs`, `node scripts/prepare-mobile.mjs`, `node scripts/compile-schwaketenbad-css.mjs --check`, `node scripts/compile-pilot-case-css.mjs --check`.
2. Mobile changes: [pre-PR checklist](docs/pre-pr-mobile-checklist.md) on the exact head at 320/390/430, every changed tab and loading/empty/error state, touch and keyboard, offline reload, local persistence. Desktop and real device checks are separate gates; screenshots do not prove every interaction. Report compressed asset budgets apart from device speed.
3. Review handoffs name the exact head, expected role, scope, evidence and verdict. The report says what was verified, what was NOT RUN and what remains. Stale or missing reviews never pass.
4. CI is green on the exact head.

## Methods
Team kit, review, multi-agent and stack workflows: [docs/methods.md](docs/methods.md). Read only the part the task needs.

## Web Kit (правила и скиллы)
- Общие правила: `.claude/rules/my-rules.md`; скиллы: `.agents/skills/` (Codex) и `.claude/skills/` (Claude Code). Правила этого файла важнее.
