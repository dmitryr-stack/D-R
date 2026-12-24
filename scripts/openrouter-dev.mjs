import { pathToFileURL } from 'node:url';
export const MODEL = 'openrouter/free';
export const ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions';
export const DEFAULT_PROMPT = 'Return only the word OK. No explanation.';
export async function askFreeModel({ key, prompt = DEFAULT_PROMPT, fetcher = globalThis.fetch, signal } = {}) {
  if (typeof key !== 'string' || !key.trim().startsWith('sk-or-')) {
    throw new Error('Set OPENROUTER_API_KEY securely in your environment.');
  }
  if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 8000) {
    throw new Error('Prompt must contain 1–8000 characters.');
  }
  const start = performance.now();
  let response;
  try {
    response = await fetcher(ENDPOINT, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key.trim(), 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: MODEL, messages: [{ role: 'user', content: prompt }],
        max_tokens: 512, usage: { include: true }
      }),
      redirect: 'error', signal: signal ?? AbortSignal.timeout(60000)
    });
  } catch {
    throw new Error('OpenRouter request failed or timed out.');
  }
  let data;
  try { data = await response.json(); } catch { throw new Error('Invalid API response.'); }
  if (!response.ok || data?.error) {
    const status = response.status;
    throw new Error(({401:'Invalid or expired API key (401).',402:'Credit requirement (402); do not purchase credits for this test.',403:'Forbidden (403).',429:'Free-model rate limit reached (429). Do not retry automatically.'})[status] || 'OpenRouter API request failed (' + status + ').');
  }
  const choice = data?.choices?.[0];
  const answer = typeof choice?.message?.content === 'string' ? choice.message.content.trim() : '';
  const usage = data?.usage ?? {};
  return {
    ok: Boolean(answer),
    model: typeof data?.model === 'string' ? data.model : null,
    elapsedMs: Math.round(performance.now()-start),
    answer, finishReason: choice?.finish_reason ?? null,
    inputTokens: usage.prompt_tokens ?? null,
    outputTokens: usage.completion_tokens ?? null,
    reasoningTokens: usage.completion_tokens_details?.reasoning_tokens ?? null,
    totalTokens: usage.total_tokens ?? null,
    costUSD: typeof usage.cost === 'number' ? usage.cost : null
  };
}
async function main() {
  const args = process.argv.slice(2);
  if (args.length && (args.length !== 1 || args[0] !== '--stdin')) throw new Error('Usage: node scripts/openrouter-dev.mjs [--stdin]');
  let prompt = DEFAULT_PROMPT;
  if (args[0] === '--stdin') {
    prompt = '';
    for await (const chunk of process.stdin) {
      prompt += chunk.toString();
      if (prompt.length > 8000) throw new Error('Prompt is too large.');
    }
  }
  const result = await askFreeModel({ key: process.env.OPENROUTER_API_KEY, prompt });
  console.log(JSON.stringify(result, null, 2));
  if (!result.ok || (result.costUSD !== null && result.costUSD > 0)) process.exitCode = 1;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
