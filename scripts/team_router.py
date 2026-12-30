"""Fail-closed, on-demand Free AI Team router. Advisory only; no source is sent."""
import json
import os
import re
import sys
import urllib.error
from free_team import GITHUB, ALLOWED_CI, ALLOWED_STATES, PROVEN_FREE, DECIDER, DECIDER_ALIAS, request_json, safe_model
from autonomous_team import run, GATE, GEMINI_MODEL

PUBLIC_RC210 = "0560cc36120f966df3c3b7acc24600f1db4a7275"
APPROVED_TARGETS = {PUBLIC_RC210}
MANUAL = [
    {"provider": "Claude", "role": "source review", "status": "MANUAL_GITHUB_CONNECTED"},
    {"provider": "Grok", "role": "edge cases", "status": "MANUAL"},
    {"provider": "Perplexity Search", "role": "evidence and research", "status": "MANUAL"},
    {"provider": "Nemotron Ultra", "role": "complex reasoning", "status": "DISABLED_PROVIDER_UNAVAILABLE"}
]
def snapshot_exact(token, sha, call=request_json):
    if sha not in APPROVED_TARGETS:
        raise ValueError("Unapproved target")
    runs=call(GITHUB+"/repos/dmitryr-stack/D-R/actions/runs?head_sha="+sha+"&event=push&per_page=100", token)
    rows={}
    for run_item in runs.get("workflow_runs", []):
        name=run_item.get("name")
        state=run_item.get("conclusion") or run_item.get("status")
        if run_item.get("head_sha")==sha and name in ALLOWED_CI and name not in rows and state in ALLOWED_STATES:
            rows[name]=state
    return {"head":sha,"quality":rows.get(ALLOWED_CI[0],"not_run"),"browser":rows.get(ALLOWED_CI[1],"not_run")}

def verified(row):
    if row.get("status")!="RESPONSE": return False
    model=row.get("model","")
    if row.get("role")=="qa":
        return isinstance(model,str) and re.fullmatch(r"gemini-3\.5-flash-lite(?:-[a-zA-Z0-9._-]+)?",model) is not None
    if row.get("role")=="architecture":
        return model==PROVEN_FREE and row.get("cost_usd")=="0"
    if row.get("role")=="decision":
        return model in {DECIDER,DECIDER_ALIAS,DECIDER[:-5],DECIDER_ALIAS[:-5]} and row.get("cost_usd")=="0"
    return False

def execute(env, snapshot=snapshot_exact, review=run):
    mode=env.get("DR_AI_MODE","plan")
    target=env.get("DR_AI_TARGET_SHA","").strip()
    r={"schema":1,"target_sha":target if target in APPROVED_TARGETS else (PUBLIC_RC210 if not target and mode=="plan" else None),
       "mode":mode if mode in {"plan","free-review"} else "invalid","scope":"sanitized advisory; never source review",
       "release_gate":GATE,"manual_roles":MANUAL,"results":[],"model_calls_enabled":False,
       "verified_responses":0,"zero_cost_responses":0}
    def stop(status):
        r["status"]=status;return r
    if mode not in {"plan","free-review"}: return stop("BLOCKED_MODE")
    if (target and target not in APPROVED_TARGETS) or (mode=="free-review" and target not in APPROVED_TARGETS):
        return stop("BLOCKED_TARGET")
    if mode=="plan":
        return stop("PLAN_ONLY")
    if env.get("DR_AI_FREE_RUNNER_OK")!="1":
        return stop("BLOCKED_FREE_GUARD")
    token=env.get("GITHUB_TOKEN","").strip()
    if not token:return stop("BLOCKED_METADATA")
    try:
        snap=snapshot(token,target)
        if snap.get("head")!=target:return stop("BLOCKED_TARGET")
        r["quality_ci"]=snap.get("quality")
        r["browser_ci"]=snap.get("browser")
        if snap.get("quality")!="success" or snap.get("browser")!="success":
            return stop("BLOCKED_CI")
        or_key=env.get("OPENROUTER_API_KEY","").strip()
        gem_key=env.get("GEMINI_API_KEY","").strip() if env.get("DR_AI_GEMINI_FREE_OK")=="1" else ""
        if not or_key and not gem_key:return stop("BLOCKED_NO_ELIGIBLE_CREDENTIAL")
        r["model_calls_enabled"]=True
        data=review(snap,True,or_key,gem_key)
        # Only status/model/cost metadata goes to public workflow logs. No model-generated
        # recommendation, prompt, source URLs, or provider credentials.
        for x in data.get("results",[]):
            if x.get("role") not in {"decision","architecture","qa"}:continue
            confirmed=verified(x)
            row={"role":x["role"],"status":x.get("status") if x.get("status") in {"RESPONSE","NOT_RUN","HALT","NO_VALID_ANSWER","NO_ANSWER","FAIL","RATE_LIMIT"} else "UNKNOWN",
                 "model":safe_model(x.get("model")),"response_verified":confirmed,
                 "cost_usd":"0" if x.get("cost_usd")=="0" else "not_reported"}
            r["results"].append(row)
        r["verified_responses"]=sum(x["response_verified"] for x in r["results"])
        r["zero_cost_responses"]=sum(x["response_verified"] and x["cost_usd"]=="0" for x in r["results"])
        return stop("ADVISORY_RECEIPT" if r["verified_responses"] else "NO_VERIFIED_RESPONSE")
    except (urllib.error.HTTPError,ValueError,TypeError,KeyError,OSError,AttributeError):
        return stop("BLOCKED_METADATA")

def main():
    receipt=execute(os.environ)
    print("DR_TEAM_ROUTER_RECEIPT "+json.dumps(receipt,ensure_ascii=True))
    return 0 if receipt["status"] in {"PLAN_ONLY","ADVISORY_RECEIPT"} else 1

if __name__=="__main__":
    sys.exit(main())
