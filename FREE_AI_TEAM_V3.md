# Free AI Team v3 — token economy candidate (on v2)
Public base: dot/openrouter-check 71faf45a925b4d0ef7f14e86948274e84fd0f0c2.
The actual product and private KPP source are not included.

## What changes
- A dispatch selects one role: architecture (Nemotron Super VL), qa (Gemini), or decision (Perplexity Decider conditionally). At most one model-call attempt, no fan-out and no paid fallback. Manual roles remain Claude, Grok, Perplexity Search; Ultra remains disabled.
- The model receives the existing short fictional/sanitized CI brief, not repository files, identifiers or private data. Text response caps are 500 tokens (Gemini and Super VL); Decider returns two bounded numeric answers. Provider usage is recorded if reported. Missing usage is unknown, not zero.
- For manual source review: first inspect tree and changed-path list, then only necessary public diffs/context for one case. Full repository re-import only when genuinely needed. Local RTK/Context Mode can reduce logs, but preserve full diagnostic output on failure.
- Receipt reuse is keyed by exact SHA + role + model + full router/prompt code fingerprint. Reuse makes zero model calls. Changed SHA, role or code produces another key. Only valid model/cost receipts cached; raw responses, code and secrets never enter public caches. Reused metadata is not new live provider evidence.
- GitHub Actions cache restore/save is pinned to official actions/cache v5.0.4 commit 668228422ae6a00e4ad889ee87cd7109ec5666a7. Cache contents are untrusted validated metadata, never executed. No prefix restore. Cache may expire or be evicted; no guarantee of future hit.
- No changes on the default branch. The current workflow dispatch limitation from v2 remains; live enablement on the default branch requires separate permission and confirmation of free tier. Push has offline tests/plan only.
- Result DR_TOKEN_ROUTER_RECEIPT contains role, model, input/output token usage where present, actual attempts, avoided calls and cost evidence. Only metadata and no product release approval. A stored cache receipt is not a full source code audit.
- Design/project feedback and actual private reports remain in D | R and Pareto, not in the public cache. Do not copy secret values or private paths to providers.

## Verification
python3 -m unittest discover -s scripts -p 'test_*.py'
python3 scripts/token_router.py

Candidate tests use simulation only; production API/model usage savings are not yet measured. Exact-head product release is still blocked awaiting real device, security and independent review.
