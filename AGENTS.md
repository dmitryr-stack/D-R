# D | R Studio — shared development rules
- Preserve the five project routes and the D | R visual identity. Mobile-first. No nonfunctional controls, repeated navigation or placeholder client contacts.
- Source: `dist/` original files (excluding generated client/server/.openai copies, except the two minified stylesheets built from `styles/`); `admin-worker/` for backend; `drizzle/` for ordered migrations; `mobile/` for Capacitor shells.
- Use separate branches `dot/<task>` and `claude/<task>`. Keep the main branch as verified release source. Communicate via issues and pull requests; no simultaneous edits to the same files or force-push. Do not merge or publish changes without the owner's agreed release workflow.
- Don't include PINs, keys, live data or account information in Git or PR comments. Keep preview separate from production. Don't make real bookings or orders through demos.
- Case styles: edit `styles/dr-case-immersive.css` or `styles/pools.css`, then run `node scripts/compile-case-css.mjs` (never edit the minified `dist/assets/dr-case-immersive.css` or `dist/pools/style.css`).
- Validate: `node scripts/build-admin.mjs`, `node --test tests/*.test.cjs`, `python3 tests/check-project-paths.py`, `node scripts/check-budgets.mjs`, `node scripts/build-preview.mjs`, `node scripts/prepare-mobile.mjs`.
- Report actual verified checks, limitations, and what remains. Preserve v188 and later releases.
