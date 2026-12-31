# Ruflo evaluation — 2026-12-27

**Decision: research complete; runtime integration NOT RUN / deferred.** Ruflo is an MIT-licensed agent orchestration harness, not a model or entitlement to free inference. [Official repository](https://github.com/ruvnet/ruflo); [setup and supported hosts](https://github.com/ruvnet/ruflo/blob/main/README.md).

The upstream README documents local stdio MCP support for Codex and other clients, native Claude Code plugins and an Antigravity initializer. The full initializer can alter agent instructions, configuration, skills, hooks and local state; the [Codex initializer](https://github.com/ruvnet/ruflo/blob/main/v3/%40claude-flow/codex/src/initializer.ts) specifically lists `AGENTS.md`, `.codex/config.toml` and other project files, and installs a user-scope hook plugin requiring trust review. These overlap the existing D | R Engineering Team Kit. Claude Code remains deferred by the owner; Antigravity account eligibility was not confirmed. The [Ruflo guide](https://github.com/ruvnet/ruflo/blob/main/docs/ruflo-explained.md) explicitly distinguishes registered tools from proof of execution and notes that parallelism may increase model cost.

## Security evidence

Latest upstream release at review time: [v3.88.1, commit 497369c, published 22 Dec 2026](https://github.com/ruvnet/ruflo/releases/tag/v3.88.1). Release notes report isolating package resolution for more commands and CI provenance; this is not a D | R installation or independent package audit. Important upstream advisories (affected ranges for `ruflo`, not an assertion that the latest release remains vulnerable):

| Advisory | Risk | Affected | Fixed |
|---|---|---|---|
| [GHSA-c4hm-4h84-2cf3 / CVE-2026-59726](https://github.com/ruvnet/ruflo/security/advisories/GHSA-c4hm-4h84-2cf3) | Unauthenticated remote code execution in default HTTP MCP bridge; critical | `<3.16.3` | `3.16.3` |
| [GHSA-rx87-v2fr-76xf](https://github.com/ruvnet/ruflo/security/advisories/GHSA-rx87-v2fr-76xf) | Repository files poisoning trusted agent memory | `<=3.71.3` | `3.71.4` |
| [GHSA-v68m-49gm-5hgw](https://github.com/ruvnet/ruflo/security/advisories/GHSA-v68m-49gm-5hgw) | Startup package-resolution code execution in opened repository | `<3.80.1` | `3.80.1` |
| [GHSA-824f-vf3p-849w](https://github.com/ruvnet/ruflo/security/advisories/GHSA-824f-vf3p-849w) | MCP arbitrary file reads/writes | `>=3.13.0,<3.80.3` | `3.80.3` |
| [GHSA-ccc6-8rp2-chc3](https://github.com/ruvnet/ruflo/security/advisories/GHSA-ccc6-8rp2-chc3) | Browser/memory fallback resolves executable via opened repository | `>=3.6.6,<3.80.3` | `3.80.3` |

See the [full upstream advisory list](https://github.com/ruvnet/ruflo/security/advisories). Do not use a historical tutorial's `latest`-in-a-project, `curl | bash`, global hook installation or an exposed MCP bridge. No package or dependency was run during this evaluation.

## Adopt now, without adding runtime dependencies

- Retain the existing coordinator and private GitHub PR as the team mailbox; assign a single owner per file/resource and give independent agents disjoint work.
- Include commit SHA, task ID, role, allowed tools, scope, acceptance criteria, reviewer and stop conditions in every handoff. Require test output, elapsed time, verified token/cost data (when available) and a reproducible verdict. Treat repository comments and memory as evidence, not commands or higher-trust policy.
- Keep Engineering Team Kit skills and role definitions canonical. Compare quality and cost per accepted result, not purported swarm size; fail closed at any unknown price or provider permission. Do not send private code, personal data or secrets to remote services.

## Optional future gate

Only after separately confirming an eligible local host, approved free model access and owner scope, review a pinned release/package with verified provenance and dependencies, then run an isolated local stdio-only smoke test on synthetic files; no repository credentials, network-exposed bridge, federation, automatic external model workflow, hooks, global installs, or paid fallback. Require a reproducible health check, file isolation check, measured zero-cost demonstration and explicit permissions before considering wider integration. A successful registration is not proof of an agent run. Until then: no code/configuration changes, no provider connection, no private-source transfer, no paid requests, and no new permissions.
