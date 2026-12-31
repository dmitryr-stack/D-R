"""One exact-model, zero-cost connectivity and architecture probe."""
import json
import os
import sys
import time
import urllib.error
import urllib.request
from free_team import ORIGIN, NoRedirect, free_text, zero, safe_count

MODEL = "nvidia/nemotron-3-ultra-550b-a55b:free"
PROMPT = ("A fictional offline-first mobile PWA needs to load without a network. "
          "Choose the safe cache target: A) public app shell and static assets; "
          "B) credentials and private session tokens. Reply exactly DR_ULTRA_OK:A or DR_ULTRA_OK:B.")
EXPECTED = "DR_ULTRA_OK:A"

def request_json(url, credential, payload=None):
    if url not in (ORIGIN + "/key", ORIGIN + "/models", ORIGIN + "/chat/completions"):
        raise ValueError("Unexpected endpoint")
    req = urllib.request.Request(url, data=None if payload is None else json.dumps(payload).encode(),
        headers={"Authorization":"Bearer " + credential,"Content-Type":"application/json",
                 "X-OpenRouter-Metadata":"enabled","User-Agent":"DR-Ultra-Diagnostic"})
    with urllib.request.build_opener(NoRedirect()).open(req, timeout=60) as reply:
        raw = reply.read(4_000_001)
        if len(raw)>4_000_000: raise ValueError("Response too large")
        return json.loads(raw)

def classify_http(error):
    """Emit only allowlisted categories and numeric routing metadata, never raw provider text."""
    result = {"http_status":error.code,"reason":"UNCLASSIFIED_PROVIDER_ERROR"}
    try:
        body = json.loads(error.read(65536))
        e = body.get("error") or {}
        meta = e.get("metadata") or {}
        raw = str(e.get("message","")) + " " + str(meta.get("raw",""))
        lowered = raw.lower()
        routing = body.get("openrouter_metadata") or {}
        attempt = safe_count(routing.get("attempt"))
        endpoints = safe_count((routing.get("endpoints") or {}).get("total"))
        if attempt is not None: result["routing_attempt"]=attempt
        if endpoints is not None: result["endpoint_count"]=endpoints
        provider = str(meta.get("provider_name","")).lower()
        if provider == "nvidia": result["provider"]="NVIDIA"
        if "function" in lowered and ("not found" in lowered or "degraded" in lowered):
            result["reason"]="NVIDIA_FUNCTION_UNAVAILABLE"
        elif "no endpoints" in lowered or "no allowed providers" in lowered or attempt==0:
            result["reason"]="NO_ELIGIBLE_ENDPOINT"
        elif error.code==429:
            result["reason"]="RATE_LIMIT"
        elif error.code in (401,403):
            result["reason"]="AUTH_OR_POLICY"
        elif error.code==404:
            result["reason"]="MODEL_OR_PROVIDER_NOT_FOUND"
    except (ValueError,TypeError,AttributeError,OSError):
        pass
    return result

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
        info = classify_http(error)
        if error.code == 429:
            status = "RATE_LIMIT"
        elif info["reason"] in OUTAGE:
            status = "UNAVAILABLE"
        else:
            status = "FAIL"
        return dict(base, status=status, **info)
    except (ValueError, KeyError, TypeError, IndexError, AttributeError, OSError):
        return dict(base, status="FAIL", reason="CONNECTION_OR_VALIDATION")

# Provider-side outages of the free endpoint are reported, not treated as a broken check.
OUTAGE = ("NVIDIA_FUNCTION_UNAVAILABLE", "NO_ELIGIBLE_ENDPOINT")
# PASS: answered correctly. NOT_RUN: a zero-cost guard stopped before inference (working as intended).
# UNAVAILABLE / RATE_LIMIT: the free provider did not serve the request; warn, do not fail.
NOT_FAILING = ("PASS", "NOT_RUN", "UNAVAILABLE", "RATE_LIMIT")

def exit_code(result):
    return 0 if result.get("status") in NOT_FAILING else 1

def main():
    result = probe(os.environ.get("OPENROUTER_API_KEY","").strip())
    print("DR_ULTRA_RESULT " + json.dumps(result, ensure_ascii=True))
    if result["status"] != "PASS" and exit_code(result) == 0:
        print("::warning title=Nemotron Ultra not verified::" + result["status"] + " " + result.get("reason", ""))
    return exit_code(result)

if __name__=="__main__":
    sys.exit(main())
