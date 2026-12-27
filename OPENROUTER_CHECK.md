# OpenRouter connectivity test — D | R HUB

This isolated branch is not application code and cannot deploy the production site.
It performs exactly one request to openrouter/free, which is the zero-priced router, with a generic synthetic prompt. It does not send source code, task context, customer data, or keys to other models. It never uses a paid fallback, never retries automatically, and never prints credentials, raw responses, or errors. A missing GitHub Actions secret returns NOT RUN; add OPENROUTER_API_KEY securely in the repository settings and rerun the job. The result records actual resolved model and reported tokens/cost when provided.

One successful free request establishes connectivity only; it does not connect the user's Claude, Gemini, Grok or Perplexity consumer accounts. Exact named paid models require separate authorized model selection and budget before using them. No production, main, or app changes.
