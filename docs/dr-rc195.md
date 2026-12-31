# D | R RC195 — integrated mobile reliability and presentation

Base: v194, commit 2e206aedbb54f8aada9a6d42ef7bb2258a98ecfc; incorporates the already verified Freshbites draft safety commit 19904dc10b27720bf29497d5ea7cd3fdf609a48a. Existing working release, data, six routes, and project identities are not changed.

| Surface | Improvement |
| --- | --- |
| D \| R | Brand, service caption and signature occupy separate grid cells; invalid project briefs focus and identify the incorrect field; no data is sent. |
| Schwaketenbad & Bodensee-Therme | The calendar follows the selected visit date, and local storage failure reports session-only mode. |
| Belegungsplan | Reject a stale day edit before saving and recheck after overlap confirmation; preserve more recent records. |
| THE SALON | Clear a remembered price request for a changed managed service identity (not a description change); prioritize mobile hero photo and add local fallback. |
| Freshbites | Preserve newer draft, make repeated identical saves idempotent and recheck before reset. |
| DANCE4YOU | If the displayed class date has rolled over, show the new date and require another export tap rather than silently exporting a different week. |

Evidence: 358 local Node tests (335 at v194; 23 additional), independent case checks, both CSS compilation checks, all nine compressed initial asset budgets, paths, build, static preview, mobile assets, and 32 offline team-kit tests. Exact-head browser CI is needed; local browser not available. These are demo data flows, not real bookings. LocalStorage stale-value checks are not atomic cross-tab transactions. Real device, live pool admin sync, ingress/database and production deployment are separate gates. No paid calls, new dependencies or permissions.
