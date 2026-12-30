# Reverse API Engineer — local API observation gate

**Owner:** existing Backend Contract Reviewer (30 role templates remain). **Handoff:** frontend-state reviewer supplies scenario; backend-contract reviewer observes and validates; security/privacy reviewer verifies minimization; QA checks exact revision; coordinator decides next action.

## Reviewed upstream

[kalil0321/reverse-api-engineer, MIT, version 0.20.0](https://github.com/kalil0321/reverse-api-engineer/tree/dca472c9d3ac82ec568c71670dd68b83a2abfd19), pinned source `dca472c9d3ac82ec568c71670dd68b83a2abfd19`. The source's browser capture packs network traffic into HAR; it can record cookies, headers, query strings, response bodies and WebSocket messages, and the CLI can use local signed-in browsers and model SDKs. Those modes are outside D | R's approved free-only synthetic scope. The full CLI and its dependencies are **NOT INSTALLED**, no engine/API activated. Four stand-alone synthetic `_entry` serialization checks (statuses 200, 304, 404, 405, no credentials) passed against inspected upstream source. No upstream installer or browser session was invoked.

## What the team actually runs

- Use public API/SDK documentation first when available. Scope the test to our own application and the exact head; never guess or replay hidden external endpoints.
- `npm run test:api-observation` uses the project's existing Playwright + Chromium setup to start the D | R dev server on an ephemeral loopback port with a fresh in-memory SQLite fixture. It visits all six case apps with fresh browser contexts and blocks all external origins, non-GET traffic, query-bearing API requests, unknown APIs, admin paths and ambiguous encoded paths.
- Keep only endpoint identifier (allowlisted path), method and HTTP status. No headers, cookies, client state, response payload, raw HAR, query values or identity retained in evidence. The synthetic response schema is checked in memory only. Four exact config endpoints are observed from actual visitor apps (Plan, Salon, Fresh, Dance), returning 200 with revision 0; each returns 304 on conditional GET. Aqua and Therme make no requests to these specific config endpoints. No external API or production backend was tested.
- Tests: `node --test tests/api-observation.test.cjs` and browser gate. Current local observation: 10/10 (6 case observations and 4 conditional GETs); no captured credentials, outgoing external or write requests. CI step runs the same harness on the exact branch. A failed gate returns CHANGES REQUIRED, not a generated client. Changes to live API contracts need their own supported integration and approval.

No new runtime dependencies, expanded permissions or paid calls. Do not use any browser with a signed-in account; this workflow only analyses our own synthetic local application.
