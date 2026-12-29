"""One exact-model, zero-cost connectivity and architecture probe."""
import json
import os
import sys
import time
import urllib.error
from free_team import ORIGIN, request_json, free_text, zero, safe_count

MODEL = "nvidia/nemotron-3-ultra-550b-a55b:free"
PROMPT = ("A fictional offline-first mobile PWA needs to load without a network. "
          "Choose the safe cache target: A) public app shell and static assets; "
          "B) credentials and private session tokens. Reply exactly DR_ULTRA_OK:A or DR_ULTRA_OK:B.")
EXPECTED = "DR_ULTRA_OK:A"

def probe(key, call=request_json, clock=time.monotonic):
    base = {"model": MODEL, "role": "architecture", "inference_requests": 0}
    if not key:
        return dict(base, status="NOT_RUN", reason="OPENROUTER_SECRET_UNAVAILABLE")
    try:
        info = call(ORIGIN + "/key", key)
        remaining = ((info.get("data") or {}).get("free_model_daily_requests") or {}).get("remaining")
        if type(remaining) is not int or remaining < 1:
            return dict(base, status="NOT_RUN", reason="FREE_QUOTA_NOT_VERIFIED")
        models = call(ORIGIN + "/models", key).get("data", [])
        if not any(m.get("id") == MODEL and free_text(m) for m in models):
            return dict(base, status="NOT_RUN", reason="ZERO_PRICE_MODEL_NOT_VERIFIED")
        payload = {"model": MODEL, "messages": [{"role": "user", "content": PROMPT}],
                   "max_tokens": 800, "temperature": 0,
                   "reasoning": {"effort": "low", "exclude": True},
                   "usage": {"include": True},
                   "provider": {"allow_fallbacks": False,
                                "max_price": {"prompt": 0, "completion": 0, "request": 0}}}
        base["inference_requests"] = 1
        start = clock()
        out = call(ORIGIN + "/chat/completions", key, payload)
        usage = out.get("usage") or {}
        resolved = out.get("model")
        if resolved not in (MODEL, MODEL[:-5]) or not zero(usage.get("cost")):
            return dict(base, status="HALT", reason="MODEL_OR_COST_NOT_VERIFIED")
        text = out["choices"][0]["message"].get("content", "")
        result = dict(base, seconds=round(clock()-start,2), cost_usd="0",
                      input_tokens=safe_count(usage.get("prompt_tokens")),
                      output_tokens=safe_count(usage.get("completion_tokens")),
                      resolved_model=resolved)
        return dict(result, status="PASS" if isinstance(text,str) and text.strip()==EXPECTED else "NO_VALID_ANSWER")
    except urllib.error.HTTPError as error:
        return dict(base, status="RATE_LIMIT" if error.code==429 else "FAIL", http_status=error.code)
    except (ValueError, KeyError, TypeError, IndexError, AttributeError, OSError):
        return dict(base, status="FAIL", reason="CONNECTION_OR_VALIDATION")

def main():
    result = probe(os.environ.get("OPENROUTER_API_KEY","").strip())
    print("DR_ULTRA_RESULT " + json.dumps(result, ensure_ascii=True))
    return 0 if result["status"]=="PASS" else 1

if __name__=="__main__":
    sys.exit(main())
