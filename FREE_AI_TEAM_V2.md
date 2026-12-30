# D | R Free AI Team — safe on-demand router (candidate)
Base: existing public branch dot/openrouter-check at 4ce19b483fade9f6cc7907a18b934b2b40208ac7.
Approved public target only: RC210 0560cc36120f966df3c3b7acc24600f1db4a7275.
Do not place private Wada/Unified source, personal data or API keys here.

| Role | Route | Actual evidence |
|---|---|---|
| D | R | coordinator | Own task flow |
| Claude | manual official GitHub connection | repository access screenshot confirmed 30 Dec, source review pending |
| Gemini QA | previously-tested API; explicit free-tier confirmation needed | GitHub run 52063918548, PASS 27 Dec |
| Nemotron architecture | OpenRouter free Super VL, cost/model/remaining quota checked | run 52061070723 returned at zero cost, control marker failed |
| Perplexity Decision | free Decider model if currently listed, not Sonar/search | only conditional, not current access certification |
| Grok | manual review | no free API verified |
| Perplexity Search | manual research | no free Search API verified |
| Nemotron Ultra | disabled | earlier HTTP 404; no retry or fallback |

## Running
- A push to this branch runs offline tests + a no-network plan. Workflow mode defaults to plan; no credentials reach it.
- An explicit workflow_dispatch free-review requires full allowed SHA, DR_AI_FREE_RUNNER_OK=1, and both exact-head quality/browser CI success. Gemini independently requires DR_AI_GEMINI_FREE_OK=1, which the owner should only set after confirming no billing / free tier.
- Existing secrets are referenced by name; never print them, copy them, or set paid fallback. OpenRouter caps advertised price at zero and checks reported cost; Gemini does not return billing and is not labelled zero cost.
- GitHub workflow_dispatch requires the workflow on the default branch. The current default branch main is only the initial README; enabling dispatch therefore requires a separately approved, minimal integration of the workflow and runner into main, or another owner-approved orchestrator. Do not merge the product or publish private files.
- Tests: python3 -m unittest discover -s scripts -p 'test_*.py'
- Offline plan: python3 scripts/team_router.py
- Export: DR_TEAM_ROUTER_RECEIPT JSON is a machine-readable KPP handoff, not an actual automatic KPP connection. All receipt rows are advisory status/model/cost metadata, not content.
- No autonomous publication or source edits. Release always remains blocked pending real device, live security and independent source review. No background monitoring added.

## Publication
This candidate is local and not deployed; all offline checks must be verified before an approved GitHub update. No live model calls have been performed by this candidate.
