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
DECIDER = "perplexity/pplx-decider-flash-v1.3:free"
DECIDER_ALIAS = "perplexity/pplx-decider-flash-v1.3-20261112:free"
PROVEN_FREE = "nvidia/nemotron-3.5-super-vl:free"
RECOVERY_MODELS = {"architecture":PROVEN_FREE,"ux":"nvidia/nemotron-3.5-lightning:free","qa":"nvidia/nemotron-3-ultra-550b-a55b:free"}
ROLES = (
    ("architecture", ("nvidia/", "deepseek/", "qwen/", "google/", "mistralai/", "meta-llama/", "z-ai/"),
     "Review architecture and reliability; recommend one concrete design or security verification."),
    ("ux", ("google/", "nvidia/", "qwen/", "z-ai/", "mistralai/", "meta-llama/"),
     "Review mobile UX and accessibility; recommend one concrete manual acceptance scenario."),
    ("qa", ("qwen/", "deepseek/", "mistralai/", "meta-llama/", "z-ai/", "nvidia/", "google/"),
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
    eligible=sorted((m["id"] for m in catalog if free_text(m)), key=lambda mid: (mid!=PROVEN_FREE,mid))
    # Recent distinct-provider trials got 429; use distinct Nvidia models if all
    # are currently listed as free, otherwise retain family diversity in selection.
    if all(mid in eligible for mid in RECOVERY_MODELS.values()):
        return list(RECOVERY_MODELS.items())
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
      +role_text+" Respond in Russian in at most 3 short bullets; separate verified inputs from suggestions."
    )

def reported_cost(value):
    if value is None: return "not_reported"
    return "0" if zero(value) else "unexpected_nonzero_or_invalid"

def safe_model(value):
    return value if isinstance(value,str) and re.fullmatch(r"[a-zA-Z0-9._:/-]{1,160}",value) else "not_reported"

def safe_count(value):
    return value if isinstance(value,int) and not isinstance(value,bool) and value>=0 else None

def analyze(role, model, key, snap, model_catalog, call=request_json, clock=time.monotonic):
    if not model or model not in model_catalog or not VALID_ID.fullmatch(model):
        return {"role":role,"status":"NOT_RUN","reason":"No eligible distinct free model"}
    instruction=dict((r,v) for r,_,v in ROLES)[role]
    payload={"model":model,"messages":[{"role":"user","content":prompt_for(instruction,snap)}],
             "max_tokens":1100,"temperature":0.2,"usage":{"include":True},
             "provider":{"allow_fallbacks":False,"max_price":{"prompt":0,"completion":0,"request":0}}}
    if model==PROVEN_FREE:
        # Documented by NVIDIA: reasoning is on by default and can be disabled.
        payload["reasoning"]={"enabled":False}
        payload["max_tokens"]=500
    elif model.startswith("nvidia/"):
        payload["reasoning"]={"effort":"low","exclude":True}
    start=clock()
    try:
        output=call(ORIGIN+"/chat/completions",key,payload)
        seconds=round(clock()-start,2)
        resolved=output.get("model")
        usage=output.get("usage") or {}
        cost=usage.get("cost")
        cost_label=reported_cost(cost)
        if resolved!=model or not VALID_ID.fullmatch(resolved or "") or cost_label=="unexpected_nonzero_or_invalid":
            return {"role":role,"status":"HALT","reason":"Model or observed cost mismatch",
                    "requested_model":model,"resolved_model":safe_model(resolved),"reported_cost":cost_label,"seconds":seconds}
        message=output["choices"][0]["message"].get("content","")
        if not isinstance(message,str) or not message.strip():
            return {"role":role,"status":"NO_ANSWER","model":resolved,"seconds":seconds,
                    "input_tokens":safe_count(usage.get("prompt_tokens")),
                    "output_tokens":safe_count(usage.get("completion_tokens")),"cost_usd":cost_label}
        # Treat output as data, not commands. Remove any key-shaped strings; limit length.
        message=re.sub(r"sk-or-v1-[A-Za-z0-9_-]+","[redacted]",message)
        return {"role":role,"status":"RESPONSE","model":resolved,"seconds":seconds,
                "input_tokens":safe_count(usage.get("prompt_tokens")),
                "output_tokens":safe_count(usage.get("completion_tokens")),
                "cost_usd":cost_label,"response":message[:2400]}
    except urllib.error.HTTPError as error:
        return {"role":role,"status":"RATE_LIMIT" if error.code==429 else "FAIL",
                "model":model,"http_status":error.code,"seconds":round(clock()-start,2)}
    except (KeyError, IndexError, TypeError, ValueError, OSError):
        return {"role":role,"status":"FAIL","model":model,"reason":"Invalid or unavailable response",
                "seconds":round(clock()-start,2)}

def decision_review(key, snap, decision_catalog, call=request_json, clock=time.monotonic):
    # Perplexity Decider provides classifications, not conversational Sonar research.
    entry=next((m for m in decision_catalog if m.get("id")==DECIDER), None) or next((m for m in decision_catalog if m.get("id")==DECIDER_ALIAS), None)
    if not entry:
        return {"role":"decision","status":"NOT_RUN","reason":"Free Decider model absent from current catalog"}
    pricing=entry.get("pricing") or {}
    mods=(entry.get("architecture") or {}).get("output_modalities",[])
    if "decisions" not in mods or not zero(pricing.get("prompt")) or not zero(pricing.get("completion")) or not all(zero(v) for v in pricing.values() if v is not None):
        return {"role":"decision","status":"NOT_RUN","reason":"Free pricing not verified"}
    state=prompt_for("Classify release readiness strictly from described evidence.",snap)
    requested=entry["id"]
    payload={"model":requested,"state":state,"questions":{
        "release_ready":{"type":"noul","instructions":"Is there sufficient evidence to release to production now, including real phone, live security and independent review?"},
        "manual_checks_needed":{"type":"noul","instructions":"Are manual device, live security or independent verification still necessary?"}},
        "provider":{"allow_fallbacks":False,"max_price":{"prompt":0,"completion":0,"request":0}}}
    start=clock()
    try:
        out=call(ORIGIN+"/decisions",key,payload)
        seconds=round(clock()-start,2)
        usage=out.get("usage") or {}
        resolved=out.get("model")
        cost_label=reported_cost(usage.get("cost"))
        aliases={DECIDER,DECIDER_ALIAS}
        # A dated and unversioned free alias identify the same published model family.
        # If the API reports a canonical slug without the suffix, accept it only when
        # the provider actually reports zero cost. Never route a request to that slug.
        canonical={mid[:-5] for mid in aliases}
        known_free=(resolved in aliases) or (resolved in canonical and cost_label=="0")
        if not known_free or cost_label=="unexpected_nonzero_or_invalid":
            return {"role":"decision","status":"HALT","reason":"Model or observed cost mismatch",
                    "requested_model":requested,"resolved_model":safe_model(resolved),"reported_cost":cost_label,"seconds":seconds}
        answers={}
        for name in payload["questions"]:
            a=out["answers"][name]
            if a.get("type")!="noul" or not isinstance(a.get("noul"),(int,float)) or not 0<=a["noul"]<=1:
                return {"role":"decision","status":"FAIL","reason":"Decision refused or invalid","model":DECIDER,"seconds":seconds}
            answers[name]=round(a["noul"],4)
        return {"role":"decision","status":"RESPONSE","model":resolved,"requested_model":requested,"seconds":seconds,
                "input_tokens":safe_count(usage.get("input_tokens")),
                "output_tokens":safe_count(usage.get("output_tokens")),"cost_usd":cost_label,"probabilities":answers}
    except urllib.error.HTTPError as error:
        return {"role":"decision","status":"RATE_LIMIT" if error.code==429 else "FAIL",
                "model":DECIDER,"http_status":error.code,"seconds":round(clock()-start,2)}
    except (KeyError,IndexError,TypeError,ValueError,OSError):
        return {"role":"decision","status":"FAIL","model":DECIDER,"reason":"Invalid decision response",
                "seconds":round(clock()-start,2)}

def run_team(snapshot, catalog, key, call=request_json, decision_catalog=None):
    models=select_models(catalog)
    eligible={m["id"] for m in catalog if free_text(m)}
    results=[]; halt=False
    if decision_catalog is not None:
        verdict=decision_review(key,snapshot,decision_catalog,call)
        results.append(verdict)
        halt=verdict["status"]=="HALT"
    for role,model in models[:MAX_ROLES]:
        if halt:
            results.append({"role":role,"status":"NOT_RUN","reason":"Stopped after cost/model guard"})
            continue
        result=analyze(role,model,key,snapshot,eligible,call)
        results.append(result)
        if result["status"]=="HALT": halt=True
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
        decisions=request_json(ORIGIN+"/models?output_modalities=decisions",key)["data"]
        result=run_team(snap,catalog,key,decision_catalog=decisions)
        print("DR_FREE_TEAM_RESULT "+json.dumps(result,ensure_ascii=True))
        return 0 if all(r["status"]=="RESPONSE" for r in result["results"]) else 1
    except (urllib.error.HTTPError,ValueError,TypeError,KeyError,OSError):
        print("FAIL: metadata or catalog unavailable; no paid or alternate requests.");return 1
if __name__=="__main__":sys.exit(main())
