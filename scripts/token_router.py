"""One-role, free-only advisory router. Cache metadata; never transmit source."""
import hashlib
import json
import os
from pathlib import Path
import tempfile
import sys
import urllib.error
from free_team import ORIGIN, PROVEN_FREE, DECIDER, free_text, request_json, analyze, decision_review, safe_count
from autonomous_team import GEMINI_MODEL, remaining_free, gemini_qa, GATE
from team_router import APPROVED_TARGETS, PUBLIC_RC210, MANUAL, snapshot_exact, verified

MODEL_FOR={"architecture":PROVEN_FREE,"qa":GEMINI_MODEL,"decision":DECIDER}
POLICY="token-v3.1-sanitized-single-role"
def cache_key(sha,role):
    # A content fingerprint protects against reusing receipts after a prompt or policy change.
    source=hashlib.sha256()
    for name in ("token_router.py","team_router.py","free_team.py","autonomous_team.py"):
        source.update(Path(__file__).with_name(name).read_bytes())
    return hashlib.sha256(json.dumps([POLICY,sha,role,MODEL_FOR.get(role),source.hexdigest()],separators=(",",":")).encode()).hexdigest()

def one_result(role,status,**kw):
    return {"role":role,"status":status,"model_calls":0,**kw}
def review_one(role,snap,env,call=request_json,gemini=gemini_qa):
    if role=="qa":
        row=gemini(env.get("GEMINI_API_KEY","").strip(),snap)
        # Caller checked credential and explicitly confirmed free tier.
        return dict(row,model_calls=1)
    if role not in {"architecture","decision"}:return one_result(role,"NOT_RUN")
    key=env.get("OPENROUTER_API_KEY","").strip()
    if not key:return one_result(role,"NOT_RUN",reason="Credential unavailable")
    n=0
    def bounded(url,credential,payload=None):
        nonlocal n
        if payload is not None:
            if n:raise ValueError("Second inference refused")
            n+=1
        return call(url,credential,payload)
    try:
        if remaining_free(bounded(ORIGIN+"/key",key))<1:return one_result(role,"NOT_RUN",reason="No free quota")
        catalog=bounded(ORIGIN+("/models?output_modalities=decisions" if role=="decision" else "/models"),key)["data"]
        if role=="decision": row=decision_review(key,snap,catalog,bounded)
        else:
            eligible={m["id"] for m in catalog if free_text(m)}
            row=analyze("architecture",PROVEN_FREE,key,snap,eligible,bounded)
        return dict(row,model_calls=n)
    except (urllib.error.HTTPError,ValueError,TypeError,KeyError,OSError,AttributeError):
        return {"role":role,"status":"FAIL","model_calls":n,"reason":"Free route unavailable"}

def usage(row):
    x=row.get("usage")
    if row.get("role")=="qa" and isinstance(x,dict):
        return {"input":safe_count(x.get("promptTokenCount")),"output":safe_count(x.get("candidatesTokenCount"))}
    return {"input":safe_count(row.get("input_tokens")),"output":safe_count(row.get("output_tokens"))}

def cached(path,key,sha,role):
    try:
        f=path/(key+".json")
        if path.is_symlink() or f.is_symlink() or f.stat().st_size>4096:return None
        x=json.loads(f.read_text())
        if set(x)!={"schema","key","sha","role","model","cost_usd","usage","status"}:return None
        if x["schema"]!=1 or x["key"]!=key or x["sha"]!=sha or x["role"]!=role:return None
        if not verified(x) or not isinstance(x["usage"],dict) or set(x["usage"])!={"input","output"}:return None
        if any(v is not None and safe_count(v)!=v for v in x["usage"].values()):return None
        return x
    except (OSError,ValueError,TypeError,KeyError,AttributeError):return None

def save_cache(path,key,sha,role,row):
    if path.is_symlink():return False
    entry={"schema":1,"key":key,"sha":sha,"role":role,"status":"RESPONSE","model":row["model"],
           "cost_usd":row.get("cost_usd","not_reported"),"usage":usage(row)}
    try:
        path.mkdir(parents=True,exist_ok=True)
        with tempfile.NamedTemporaryFile(mode="w",dir=path,prefix=".receipt-",delete=False) as tmp:
            tmp.write(json.dumps(entry,separators=(",",":")));name=tmp.name
        os.replace(name,path/(key+".json"))
        return True
    except OSError:return False

def execute(env,cache_path,snapshot=snapshot_exact,one=review_one):
    mode=env.get("DR_AI_MODE","plan");role=env.get("DR_AI_ROLE","architecture")
    target=env.get("DR_AI_TARGET_SHA","").strip()
    path=Path(cache_path)
    r={"schema":2,"policy":POLICY,"role":role if role in MODEL_FOR else None,"target_sha":target if target in APPROVED_TARGETS else (PUBLIC_RC210 if mode=="plan" and not target else None),
       "status":"PLAN_ONLY","scope":"single-role sanitized advisory; not source review","release_gate":GATE,
       "model_calls":0,"avoided_model_calls":0,"usage":{"input":0,"output":0},"reported_cost_usd":"not_reported","manual_roles":MANUAL}
    def stop(status):r["status"]=status;return r
    if mode not in {"plan","free-review"}:return stop("BLOCKED_MODE")
    if role not in MODEL_FOR:return stop("BLOCKED_ROLE")
    if target and target not in APPROVED_TARGETS or mode=="free-review" and target not in APPROVED_TARGETS:return stop("BLOCKED_TARGET")
    r["cache_key"]=cache_key(r["target_sha"],role)
    if mode=="plan":return r
    if env.get("DR_AI_FREE_RUNNER_OK")!="1":return stop("BLOCKED_FREE_GUARD")
    if role=="qa" and env.get("DR_AI_GEMINI_FREE_OK")!="1":return stop("BLOCKED_GEMINI_FREE_GUARD")
    token=env.get("GITHUB_TOKEN","").strip()
    if not token:return stop("BLOCKED_METADATA")
    try:
        snap=snapshot(token,target)
        if snap.get("head")!=target:return stop("BLOCKED_TARGET")
        if snap.get("quality")!="success" or snap.get("browser")!="success":return stop("BLOCKED_CI")
        hit=cached(path,r["cache_key"],target,role)
        if hit:
            r["cached_usage"]=hit["usage"];r["cached_cost_usd"]=hit["cost_usd"]
            r["model"]=hit["model"];r["avoided_model_calls"]=1;r["reported_cost_usd"]="0"
            return stop("CACHED_RECEIPT")
        if not env.get("GEMINI_API_KEY" if role=="qa" else "OPENROUTER_API_KEY","").strip():
            return stop("BLOCKED_NO_ELIGIBLE_CREDENTIAL")
        row=one(role,snap,env)
        r["model_calls"]=row.get("model_calls",1)
        if r["model_calls"] not in (0,1):return stop("BLOCKED_CALL_LIMIT")
        if not r["model_calls"]:return stop("NO_ELIGIBLE_MODEL")
        r["usage"]=usage(row)
        if row.get("role")!=role or not verified(row):return stop("NO_VERIFIED_RESPONSE")
        r["model"]=row["model"]
        r["reported_cost_usd"]=row.get("cost_usd","not_reported")
        r["cache_saved"]=save_cache(path,r["cache_key"],target,role,row)
        return stop("ADVISORY_RECEIPT")
    except (urllib.error.HTTPError,ValueError,KeyError,TypeError,OSError,AttributeError):
        return stop("BLOCKED_METADATA")

def main():
    report=execute(os.environ,Path(".dr-ai-receipts"))
    print("DR_TOKEN_ROUTER_RECEIPT "+json.dumps(report,ensure_ascii=True))
    return 0 if report["status"] in {"PLAN_ONLY","CACHED_RECEIPT","ADVISORY_RECEIPT"} else 1
if __name__=="__main__":sys.exit(main())
