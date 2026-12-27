"""One zero-cost OpenRouter connectivity probe; never send repository content."""
import json
import os
import re
import sys
import urllib.error
import urllib.request
from decimal import Decimal, InvalidOperation

BASE = "https://openrouter.ai/api/v1"
MODEL = "openrouter/free"
PROMPT = "Return only the word DR_READY."
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        raise urllib.error.HTTPError(req.full_url, code, "Redirect refused", headers, fp)

def request_json(endpoint, key, payload=None):
    if endpoint not in ("/key", "/chat/completions"):
        raise ValueError("Unexpected endpoint")
    data = None if payload is None else json.dumps(payload).encode("utf-8")
    request = urllib.request.Request(BASE + endpoint, data=data,
        headers={"Authorization": "Bearer " + key, "Content-Type": "application/json"})
    with urllib.request.build_opener(NoRedirect()).open(request, timeout=30) as reply:
        return json.loads(reply.read(1_000_000))

def safe_count(value):
    return value if isinstance(value, int) and not isinstance(value, bool) and value >= 0 else None

def probe(key, call=request_json):
    # This request must remain a generic connectivity test, never a repository review.
    output = call("/chat/completions", key, {
        "model": MODEL, "messages": [{"role": "user", "content": PROMPT}],
        "max_tokens": 32, "temperature": 0, "usage": {"include": True}
    })
    content = output["choices"][0]["message"].get("content", "")
    if not isinstance(content, str) or not content.strip():
        raise ValueError("Empty completion")
    model = output.get("model", "")
    model = model if isinstance(model, str) and re.fullmatch(r"[a-zA-Z0-9._:/-]{1,160}", model) else "not_reported"
    usage = output.get("usage") or {}
    cost = usage.get("cost")
    if cost is not None:
        cost = Decimal(str(cost))
        if not cost.is_finite() or cost != 0:
            raise ValueError("Nonzero or invalid reported cost; stop all calls")
    return {"status": "PASS", "requested_model": MODEL, "resolved_model": model,
            "prompt_tokens": safe_count(usage.get("prompt_tokens")),
            "completion_tokens": safe_count(usage.get("completion_tokens")),
            "reported_cost_usd": str(cost) if cost is not None else "not_reported",
            "expected_token_received": "DR_READY" in content}

def main():
    key = os.environ.get("OPENROUTER_API_KEY", "").strip()
    if not key:
        print("NOT RUN: OPENROUTER_API_KEY is not configured in GitHub Actions Secrets.")
        return 2
    try:
        # Validate credentials and then make exactly one zero-priced request.
        info = request_json("/key", key)
        if not isinstance(info.get("data"), dict):
            raise ValueError("Unexpected key metadata")
        print(json.dumps(probe(key), ensure_ascii=True))
        return 0
    except urllib.error.HTTPError as error:
        print("FAIL: OpenRouter HTTP " + str(error.code) + ". No fallback or retry.")
    except (ValueError, KeyError, IndexError, TypeError, InvalidOperation, OSError):
        print("FAIL: validation or connection failure. No response contents or keys logged.")
    return 1

if __name__ == "__main__":
    sys.exit(main())
