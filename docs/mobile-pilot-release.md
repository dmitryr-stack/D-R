# DR mobile pilot release candidate (owner-only review)
Base: PR #9, 5cdc1870e1c476911d4aff66a8bac4b1d9950480. Review candidate SHA from PR head; do not merge or deploy during review.

## Scope
DR gallery and all five cases, header and restrained offer; BGK calendar/storage/source disclosures; Belegungsplan cancelled-slot reactivation overlap advisory; Flowdesk owner-authenticated quick status with revision checks plus prior filtered CSV. The private static preview may include a *separate* synthetic Flowdesk, never live endpoints or customers. Native Capacitor shell includes only public/local demo assets.

## Repeatable checks
```sh
node scripts/build-admin.mjs
node --test tests/*.test.cjs
python3 tests/check-project-paths.py
node scripts/check-budgets.mjs
node scripts/build-preview.mjs
node scripts/prepare-mobile.mjs
```
For a fresh local D1 only, use Wrangler `d1 migrations apply DB --local --config dist/server/wrangler.json --persist-to <empty-local-directory>` twice. The generated build contains byte-identical tracked migrations in dist/drizzle (Sites D1 artifact root, not public dist/client); Wrangler config points to ../drizzle. Expect all six on first run, no pending on repeat. Do not apply against remote infrastructure without the owner's documented release decision.

## Mobile acceptance (must be checked in real browser/device)
Widths 320 / 375 / 390 / 430 CSS px and portrait/landscape: no unintended horizontal scrolling, safe-area header and dock; 44 px action controls, 16 px editable inputs where feasible; manual keyboard only, not on page/dialog opening; scroll/swipe and navigation back to the same card. Check pinch zoom, VoiceOver/tab focus, reduce motion.
- DR: three-level hero, language switch, five cards and Web/App links.
- BGK: pools, schedules and countdown, compare including expired share, route links, calculator, local saved visit, deletion blocked on storage failure.
- Belegungsplan: week/day, single and batch, intentional parallel use confirmed, cancelled reactivation warns, status/undo, local persist.
- Salon: web/app service selection and draft, local demo hours distinguished from verification link.
- Freshbites: menu, bowl draft/extra limit/filter, tablet narrow navigation, no-JS disclosure, no real order.
- Dance4You: filters, trial draft and language restored; no real booking.
- Flowdesk: owner-only API and session; create/edit/delete; search and filtered CSV; status select current option, new status persists, cancel leaves data unchanged, conflict/validation clear. On iPhone specifically check long press with native select; don't infer from source.
- Offline: open/prime each scope first; no public cache of admin/API, access-denied not masked; real-time sources require connectivity.

## Release gates and rollback
Pilot candidate is not commercial release. Confirm production ingress strips externally supplied identity headers and blocks direct Worker bypass; verify actual D1 migration ledger, backup and restoration plan; set verified owner identity, exact origin, new high-entropy DR_ADMIN_LIVE_SECRET and Flowdesk flag only after authorized review. Client factual data and legal notices need owner verification. Browser/real iOS/Android native signed builds are separate QA gates.
Do not reset database or remove rows during rollback. Preserve earlier private Site versions and source commit; roll back preview by choosing previously saved isolated artifact. For a live incident, disable the Flowdesk flag and live-admin auth mode first. Roll back only to a compatible, independently reviewed source with safe ingress; keep applied D1 migrations and backup, never rerun them blindly. Restore database only under explicit owner approval.
Claude: review exact PR diff read-only, state concrete file/line findings and test evidence. Check scope, auth/session isolation, revisions, migration config, no private paths in public/native bundles, data provenance, error states, accessibility and cache versions. No merge, no deployment, no production DB.

Local Chromium validation: 10 entrypoints at CSS iframe widths 320/375/390/430, all final scrollWidth=clientWidth; one synthetic Flowdesk grid overflow fixed and retested. At 390: BGK comparison opened, Plan week navigation changed date, Salon service selection set the form, Freshbites menu filter and Veggy selection worked, Dance Monday filter returned 7 classes. Synthetic CRM status selector measured 44 px, modal text inputs 50 px/16 px with initial focus on close button; status persisted through reload. Desktop Chromium frame testing is not iPhone Safari / device QA, cannot verify real safe-area insets, touch long press, OS keyboard, native builds.

## Combined validation branch

Base PR10: `5cc533d08fbebbcb455de7186edb04305016dd1f`.
Combined changes: PR11 credential/session hardening (`cad732ae21be88803b6e91719bb5dad873e3164f`) and PR12 context actions (`09b6199dfe2338dc3029a607d03b74a9fc18fccd`). Both original PRs remain independent drafts; this branch is a combined candidate, not an instruction to merge. The only overlap was the Flowdesk regression file: kept both sibling test sets with new integrated epoch+context regression. No real data, real secrets, hosted settings, D1 or publications were changed.

Before any production rollout: obtain read-only Claude verdict for this exact combined HEAD; verify authorized ingress removes supplied identity headers and blocks direct Worker bypass, then verify actual D1 migration ledger and backup. Disable existing vulnerable live mode before deploying incompatible credential changes; ensure there is no concurrent old Worker and set a freshly generated DR_ADMIN_LIVE_SECRET through the hosting secret store, never reuse a previous secret. Migration 0005 makes existing sessions invalid; all users must sign in again. Do not roll back to a four-digit-PIN Worker or reuse its credentials. If rollback is needed disable live admin and Flowdesk first, retain applied migrations and data, restore only an independently reviewed compatible build. Do not change D1 remotely without separately authorized migration/backup procedure. Client factual schedules, pricing and legal notices remain separate owner verification. Real iPhone Safari touch/long press/safe area, Android and signed native builds require actual-device acceptance.

Claude review scope: combined diff from base PR10; epoch transitions/legacy cookies/no fallback, same-origin logout before secret gate, unchanged owner identity and CRM ownership, no publicly accessible CRM, bounded status/delete validation, stale credential + stale revision, client chooser selects one specific order, cancellation and keyboard focus, migration 0005 packaging independent of client/public/native outputs. Return file/line evidence, findings by severity, test coverage and unverified hosting/device boundaries. Do not make edits or deploy.
