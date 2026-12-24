# OpenRouter: shared D | R development utility

This optional, standalone developer utility is shared by the D | R hub and its present/future cases. It is not a public website feature, does not alter admin or mobile runtime code, and is not run by CI. It uses no new dependencies.

## Use

1. Set a dedicated, short-lived test key as the environment variable OPENROUTER_API_KEY using your computer's secure credential workflow. Never paste the value into chat, Git, a PR description, source code, or a frontend bundle. Do not configure a payment card or paid fallback.
2. Run `node scripts/openrouter-dev.mjs` with Node 22 or later. This sends one harmless synthetic prompt only.
3. Inspect the returned model, latency, token usage, finish reason, and reported USD cost. No paid models are configured. A missing cost is unknown, not zero. An empty answer is not a successful generation. Rate-limit failures are not retried automatically.

To send an explicitly authorized non-sensitive text prompt, use `node scripts/openrouter-dev.mjs --stdin` and provide it on standard input. The utility does not access or upload repository files, customer data, or prompts automatically. Do not send project source or personal data without the owner's explicit approval; routed provider data policies may differ.

Mock verification: `node --test tests/openrouter-dev.test.cjs`. Real API authorization was verified by the owner in the separate private API Lab v2, not in this CLI. A real CLI run requires a secure environment variable.

OpenRouter official documentation: https://openrouter.ai/docs/cookbook/get-started/free-models-router-playground and https://openrouter.ai/docs/api_reference/limits.

This utility is separate from ChatGPT/Codex subscription usage and does not increase their limits.
