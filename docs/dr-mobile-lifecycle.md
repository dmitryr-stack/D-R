# Mobile task lifecycle

The DR root and case identities remain independent. One interaction contract governs the case adapters: explicit task selection, one active destination, no reset on reselect, instant navigation, retained user inputs, and background work suspended when it is no longer useful. No global domain store or new framework is required.

| Event | Policy |
| --- | --- |
| Initial direct link | Open the requested task; no keyboard autofocus. |
| New task entry | Show the selected task immediately; scroll to its initial position. |
| Same active task | No new history entry and no scroll or filter reset. |
| In-document Back/Forward | Restore the saved history entry and scroll offset, including a one-frame correction for native traversal. |
| BFCache pageshow | Preserve the visible task and browser restoration; never unconditionally scroll to zero. |
| Viewport mode change | Keep the route selected, expose all sections on desktop. |
| Hidden managed view | Do not start a network request. Coalesce forced refreshes until visibility returns. |

`project-scroll.js` implements the shared mobile route/history/focus contract for Salon, Freshbites and Dance4You. Freshbites menu-to-builder uses `dr:navigate`, not a second history implementation. The planner owns its selected week and pool; tab offsets are keyed by week/pool, preserving business state and new-week semantics. BGK uses its own inner task screen and time data: the overview countdown alone gets second-level refresh, minute-level schedule/date/bus/compare tasks remain independent, and returning to overview repaints immediately. Managed public data refresh is shared and pauses while hidden. The owner CRM server routes remain authorized, independently validated, and do not share case business state. Its isolated fictional-data preview stores view offsets in memory without placing client information in URLs. No real data is used.

Regression: deterministic VM tests exercise duplicate reselect, exact repeated-history entries, BFCache pageshow, hidden countdown at minute frequency, daily rollover, planner per-week view offsets, and hidden managed refresh coalescing. Managed Chromium at 320×568 measured Dance course offset 1872 → probe 0 → Back 1872 after addressing actual native traversal timing. This is desktop Chromium CSS viewport QA, not physical iOS Safari or a native signed build. Production ingress, D1 and owner authorization gates are unchanged.
