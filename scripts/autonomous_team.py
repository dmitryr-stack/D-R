"""Three proven, free-only advisory providers; never transmits source or private identifiers."""
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
from free_team import (ORIGIN, PROVEN_FREE, NoRedirect, request_json, snapshot,
                       free_text, analyze, decision_review, prompt_for, safe_count)

GEMINI_MODEL = "gemini-3.5-flash-lite"
GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models/" + GEMINI_MODEL + ":generateContent"
MARKER = "DR_GEMINI_OK"
GATE = "BLOCKED_PENDING_REAL_DEVICE_LIVE_SECURITY_INDEPENDENT_SOURCE_REVIEW"
GEMINI_SCHEMA = {"type":"object","properties":{
    "marker":{"type":"string","enum":[MARKER]},
    "recommendation":{"type":"string"}},
    "required":["marker","recommendation"],"additionalProperties":False}

def validate_gemini_answer(raw):
    """Return sanitized reason code only; never expose rejected response text."""
    try:
        result=json.loads(raw)
    except (ValueError,TypeError):
        return None,"INVALID_JSON"
    if not isinstance(result,dict):
        return None,"NOT_OBJECT"
    if result.get("marker")!=MARKER:
        return None,"MARKER_MISMATCH"
    if "recommendation" not in result:
        return None,"RECOMMENDATION_MISSING"
    if set(result)!={"marker","recommendation"}:
        return None,"UNEXPECTED_FIELDS"
    rec=result["recommendation"]
    if not isinstance(rec,str):
        return None,"RECOMMENDATION_TYPE"
    if not rec.strip():
        return None,"RECOMMENDATION_EMPTY"
    if len(rec)>1600:
        return None,"RECOMMENDATION_TOO_LONG"
    return rec.strip(),None

def remaining_free(key_info):
    quota = (key_info.get("data") or {}).get("free_model_daily_requests") or {}
    n = quota.get("remaining")
    return n if isinstance(n,int) and not isinstance(n,bool) and n>=0 else 0

def gemini_qa(key, snap, opener=None, clock=time.monotonic):
    if not key:
        return {"role":"qa","status":"NOT_RUN","reason":"Gemini secret unavailable"}
    prompt=prompt_for("QA and mobile accessibility: recommend two acceptance checks.",snap)
    payload={"contents":[{"parts":[{"text":prompt+" Return JSON with marker exactly "+MARKER+" and recommendation as a short string."}]}],
             "generationConfig":{"maxOutputTokens":500,"temperature":0.1,
                                 "thinkingConfig":{"thinkingLevel":"MINIMAL"},
                                 "responseMimeType":"application/json",
                                 "responseJsonSchema":GEMINI_SCHEMA}}
    start=clock()
    request=urllib.request.Request(GEMINI_URL,data=json.dumps(payload).encode(),
        headers={"x-goog-api-key":key,"Content-Type":"application/json"},method="POST")
    try:
        if opener is None: opener=urllib.request.build_opener(NoRedirect()).open
        with opener(request,timeout=60) as reply:
            raw=reply.read(1000001)
            if len(raw)>1000000: raise ValueError("Too large")
            data=json.loads(raw)
        version=data.get("modelVersion","")
        if not isinstance(version,str) or not re.fullmatch(r"gemini-3\.5-flash-lite(?:-[a-zA-Z0-9._-]+)?",version):
            return {"role":"qa","status":"HALT","reason":"Unexpected Gemini model identity"}
        parts=data["candidates"][0]["content"]["parts"]
        recommendation,reason=validate_gemini_answer("".join(p.get("text","") for p in parts if not p.get("thought")))
        valid=reason is None
        usage=data.get("usageMetadata") or {}
        counts={k:safe_count(usage.get(k)) for k in ("promptTokenCount","candidatesTokenCount","thoughtsTokenCount","totalTokenCount")}
        return {"role":"qa","status":"RESPONSE" if valid else "NO_VALID_ANSWER","model":version,
                "seconds":round(clock()-start,2),"usage":counts,
                "cost_usd":"not_reported","tariff":"owner-confirmed Free Tier, no paid tools",
                "recommendation":recommendation[:1000] if valid else None,
                **({"reason_code":reason} if not valid else {})}
    except urllib.error.HTTPError as error:
        return {"role":"qa","status":"RATE_LIMIT" if error.code==429 else "FAIL",
                "http_status":error.code,"seconds":round(clock()-start,2)}
    except (OSError,ValueError,TypeError,KeyError,IndexError,AttributeError):
        return {"role":"qa","status":"FAIL","reason":"Invalid or unavailable Gemini response",
                "seconds":round(clock()-start,2)}

def run(snap, runner_guard, openrouter_key, gemini_key, call=request_json, gemini=gemini_qa):
    result={"scope":"sanitized advisory, not source review","head":snap["head"],
            "quality_ci":snap["quality"],"browser_ci":snap["browser"],"release_gate":GATE,
            "status":"RUN_COMPLETE","results":[]}
    if not runner_guard:
        result["status"]="SKIP_BUDGET";return result
    if snap["quality"]!="success" or snap["browser"]!="success":
        result["status"]="SKIP_CI";return result
    rows=result["results"]; halt=False
    if openrouter_key:
        try:
            n=remaining_free(call(ORIGIN+"/key",openrouter_key))
            result["openrouter_free_remaining_before"]=n
            if n<2:
                rows.extend({"role":role,"status":"NOT_RUN","reason":"Free quota unavailable or below two"}
                            for role in ("decision","architecture"))
            else:
                catalog=call(ORIGIN+"/models",openrouter_key)["data"]
                decisions=call(ORIGIN+"/models?output_modalities=decisions",openrouter_key)["data"]
                decision=decision_review(openrouter_key,snap,decisions,call);rows.append(decision)
                if decision["status"]=="HALT" or (decision["status"]=="RESPONSE" and decision.get("cost_usd")!="0"):
                    halt=True
                    rows.append({"role":"architecture","status":"NOT_RUN","reason":"OpenRouter model/cost guard"})
                else:
                    eligible={m["id"] for m in catalog if free_text(m)}
                    architecture=analyze("architecture",PROVEN_FREE,openrouter_key,snap,eligible,call);rows.append(architecture)
                    if architecture["status"]=="HALT" or (architecture["status"]=="RESPONSE" and architecture.get("cost_usd")!="0"): halt=True
        except (urllib.error.HTTPError,ValueError,TypeError,KeyError,OSError):
            for role in ("decision","architecture"):
                if not any(r["role"]==role for r in rows):
                    rows.append({"role":role,"status":"NOT_RUN","reason":"OpenRouter catalog/quota unavailable"})
    else:
        rows.extend({"role":role,"status":"NOT_RUN","reason":"OpenRouter secret unavailable"}
                    for role in ("decision","architecture"))
    if halt:
        rows.append({"role":"qa","status":"NOT_RUN","reason":"Stopped after cost/model guard"})
    else:
        rows.append(gemini(gemini_key,snap))
    result["verified_responses"]=sum(r["status"]=="RESPONSE" and
       (r["role"]=="qa" or r.get("cost_usd")=="0") for r in rows)
    # No automatic execution, source changes, deployment or release approval from responses.
    return result

def main():
    key=os.environ.get("GITHUB_TOKEN","").strip()
    if not key:
        print("NOT RUN: GitHub metadata access missing");return 2
    try:
        snap=snapshot(key)
        if snap["head"]==os.environ.get("DR_AI_PREVIOUSLY_REVIEWED_HEAD"):
            result={"scope":"sanitized advisory","head":snap["head"],"quality_ci":snap["quality"],"browser_ci":snap["browser"],
                    "release_gate":GATE,"status":"SKIP_ALREADY_REVIEWED","results":[]}
            print("DR_AUTONOMOUS_RESULT "+json.dumps(result,ensure_ascii=True))
            return 0
        result=run(snap,os.environ.get("DR_AI_FREE_RUNNER_OK")=="1",
                   os.environ.get("OPENROUTER_API_KEY","").strip(),
                   os.environ.get("GEMINI_API_KEY","").strip())
        print("DR_AUTONOMOUS_RESULT "+json.dumps(result,ensure_ascii=True))
        return 0 if result["status"]!="RUN_COMPLETE" or result.get("verified_responses")==3 else 1
    except (urllib.error.HTTPError,ValueError,TypeError,KeyError,OSError):
        print("FAIL: unable to verify metadata; no inference");return 1

if __name__=="__main__":sys.exit(main())
