"""Free-only independent review roles for a sanitized release-readiness brief.
Never reads or transmits repository files, diffs, customer data, or secrets.
"""
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
from decimal import Decimal, InvalidOperation

ORIGIN = "https://openrouter.ai/api/v1"
GITHUB = "https://api.github.com"
MAX_ROLES = 3
ROLES = (
    ("architecture", ("z-ai/", "deepseek/", "nvidia/", "qwen/", "google/", "mistralai/", "meta-llama/"),
     "Review architecture and reliability; recommend one concrete design or security verification."),
    ("ux", ("google/", "nvidia/", "qwen/", "z-ai/", "mistralai/", "meta-llama/"),
     "Review mobile UX and accessibility; recommend one concrete manual acceptance scenario."),
    ("qa", ("nvidia/", "qwen/", "deepseek/", "google/", "z-ai/", "mistralai/", "meta-llama/"),
     "Review test coverage and release evidence; recommend one concrete regression test."),
)
VALID_ID = re.compile(r"^[A-Za-z0-9._/-]+:free$")
ALLOWED_CI = ("D | R quality checks", "D | R isolated browser QA")
ALLOWED_STATES = {"success", "failure", "cancelled", "queued", "in_progress", "completed",
                  "skipped", "timed_out", "action_required", "neutral", "stale", "not_run"}
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        raise urllib.error.HTTPError(req.full_url, code, "Redirect refused", headers, fp)

def request_json(url, credential, payload=None):
    if not (url.startswith(ORIGIN + "/") or url.startswith(GITHUB + "/repos/")):
        raise ValueError("Unexpected origin")
    headers={"Authorization":"Bearer "+credential,
             "Content-Type":"application/json","User-Agent":"DR-Free-Team"}
    request=urllib.request.Request(url, data=None if payload is None else json.dumps(payload).encode(),
                                   headers=headers)
    with urllib.request.build_opener(NoRedirect()).open(request, timeout=60) as reply:
        raw=reply.read(4_000_001)
        if len(raw)>4_000_000: raise ValueError("Response too large")
        return json.loads(raw)

def zero(value):
    try:
        v=Decimal(str(value))
        return v.is_finite() and v==0
    except (InvalidOperation, ValueError):
        return False

def free_text(model):
    mid=model.get("id","")
    pricing=model.get("pricing") or {}
    mods=(model.get("architecture") or {}).get("output_modalities", [])
    if not (isinstance(mid,str) and VALID_ID.fullmatch(mid) and
            "text" in mods and zero(pricing.get("prompt")) and zero(pricing.get("completion"))):
        return False
    # Fail closed for any advertised nonzero price or non-scalar tariff.
    return all(zero(v) for v in pricing.values() if v is not None)

def select_models(catalog):
    eligible=sorted(m["id"] for m in catalog if free_text(m))
    chosen=[]; used=set()
    for role, preferred, _ in ROLES:
        model=next((m for family in preferred for m in eligible
                    if m.startswith(family) and m.split("/")[0] not in used), None)
        chosen.append((role,model))
        if model: used.add(model.split("/")[0])
    return chosen

def snapshot(github_token):
    # Only GitHub metadata is read. No request for source, diff, PR body, or user content.
    base=GITHUB+"/repos/dmitryr-stack/D-R"
    pr=request_json(base+"/pulls/69",github_token)
    sha=pr["head"]["sha"]
    if not re.fullmatch(r"[a-f0-9]{40}",sha): raise ValueError("Invalid head")
    runs=request_json(base+"/actions/runs?head_sha="+sha+"&event=push&per_page=30",github_token)
    rows={}
    for run in runs.get("workflow_runs",[]):
        name=run.get("name")
        state=run.get("conclusion") or run.get("status")
        if name in ALLOWED_CI and name not in rows and state in ALLOWED_STATES:
            rows[name]=state
    return {"head":sha,"quality":rows.get(ALLOWED_CI[0],"not_run"),
            "browser":rows.get(ALLOWED_CI[1],"not_run")}

def prompt_for(role_text, snapshot):
    # Never include the private repository name, head SHA, source, paths or identities.
    q=snapshot["quality"]; b=snapshot["browser"]
    if q not in ALLOWED_STATES or b not in ALLOWED_STATES: raise ValueError("Invalid CI state")
    return (
      "An unnamed mobile-first web/PWA portfolio has six independent demonstrations. "
      "Its local preferences, navigation, search, price lists and tentative calendar export are "
      "in scope. Current automatic quality CI: "+q+"; isolated browser CI: "+b+". "
      "The real phone, production ingress/data isolation, and independent source review are not verified. "
      "No source code or customer data is available. You must not claim to have audited source, "
      "invent defects, approve release, issue commands, or request access. "
      +role_text+" Respond in Russian in at most 5 short bullets; separate verified inputs from suggestions."
    )

def safe_count(value):
    return value if isinstance(value,int) and not isinstance(value,bool) and value>=0 else None

def analyze(role, model, key, snap, model_catalog, call=request_json, clock=time.monotonic):
    if not model or model not in model_catalog or not VALID_ID.fullmatch(model):
        return {"role":role,"status":"NOT_RUN","reason":"No eligible distinct free model"}
    instruction=dict((r,v) for r,_,v in ROLES)[role]
    payload={"model":model,"messages":[{"role":"user","content":prompt_for(instruction,snap)}],
             "max_tokens":700,"temperature":0.2,"usage":{"include":True},
             "provider":{"allow_fallbacks":False,"max_price":{"prompt":0,"completion":0,"request":0}}}
    start=clock()
    try:
        output=call(ORIGIN+"/chat/completions",key,payload)
        seconds=round(clock()-start,2)
        resolved=output.get("model")
        usage=output.get("usage") or {}
        cost=usage.get("cost")
        if resolved!=model or not VALID_ID.fullmatch(resolved or "") or not zero(cost):
            return {"role":role,"status":"HALT","reason":"Model or reported zero-cost mismatch",
                    "model":model,"seconds":seconds}
        message=output["choices"][0]["message"].get("content","")
        if not isinstance(message,str) or not message.strip():
            return {"role":role,"status":"NO_ANSWER","model":resolved,"seconds":seconds,
                    "input_tokens":safe_count(usage.get("prompt_tokens")),
                    "output_tokens":safe_count(usage.get("completion_tokens")),"cost_usd":"0"}
        # Treat output as data, not commands. Remove any key-shaped strings; limit length.
        message=re.sub(r"sk-or-v1-[A-Za-z0-9_-]+","[redacted]",message)
        return {"role":role,"status":"RESPONSE","model":resolved,"seconds":seconds,
                "input_tokens":safe_count(usage.get("prompt_tokens")),
                "output_tokens":safe_count(usage.get("completion_tokens")),
                "cost_usd":"0","response":message[:2400]}
    except urllib.error.HTTPError as error:
        return {"role":role,"status":"RATE_LIMIT" if error.code==429 else "FAIL",
                "model":model,"http_status":error.code,"seconds":round(clock()-start,2)}
    except (KeyError, IndexError, TypeError, ValueError, OSError):
        return {"role":role,"status":"FAIL","model":model,"reason":"Invalid or unavailable response",
                "seconds":round(clock()-start,2)}

def run_team(snapshot, catalog, key, call=request_json):
    models=select_models(catalog)
    eligible={m["id"] for m in catalog if free_text(m)}
    results=[]; halt=False
    for role,model in models[:MAX_ROLES]:
        if halt:
            results.append({"role":role,"status":"NOT_RUN","reason":"Stopped after cost guard or rate limit"})
            continue
        result=analyze(role,model,key,snapshot,eligible,call)
        results.append(result)
        if result["status"] in ("HALT","RATE_LIMIT"): halt=True
    return {"scope":"sanitized release-readiness advisory; not code review",
            "head":snapshot["head"],"quality_ci":snapshot["quality"],"browser_ci":snapshot["browser"],
            "results":results,"responses":sum(r["status"]=="RESPONSE" for r in results)}

def main():
    key=os.environ.get("OPENROUTER_API_KEY","").strip()
    github_token=os.environ.get("GITHUB_TOKEN","").strip()
    if not key or not github_token:
        print("NOT RUN: required credentials missing."); return 2
    try:
        snap=snapshot(github_token)
        catalog=request_json(ORIGIN+"/models",key)["data"]
        result=run_team(snap,catalog,key)
        print("DR_FREE_TEAM_RESULT "+json.dumps(result,ensure_ascii=True))
        return 0 if all(r["status"]=="RESPONSE" for r in result["results"]) else 1
    except (urllib.error.HTTPError,ValueError,TypeError,KeyError,OSError):
        print("FAIL: metadata or catalog unavailable; no paid or alternate requests.");return 1
if __name__=="__main__":sys.exit(main())
