"""Validate a local coordination plan. Structural evidence only; never execute tasks."""
import argparse
import json
from pathlib import Path
import re
import sys

SHA=re.compile(r"[a-f0-9]{40}")
ID=re.compile(r"[A-Za-z0-9][A-Za-z0-9_-]{0,63}")
STATES={"queued","working","verified","blocked"}
FIELDS={"id","kind","owner","base","dependsOn","writePaths","status","retries","dependencyHeads"}
MAX_TASKS=128
MAX_BYTES=1024*1024


def sha(value): return isinstance(value,str) and SHA.fullmatch(value) is not None

def identifier(value): return isinstance(value,str) and ID.fullmatch(value) is not None


def path_ok(value):
    if not isinstance(value,str) or not 0<len(value)<=512 or value!=value.strip() or re.search(r"[\\:*?\[\]<>|\x00-\x1f\x7f]",value):
        return False
    parts=value.split("/")
    return all(x not in {"",".",".."} and x==x.strip() and not x.endswith(".") and x.casefold()!=".git" for x in parts)


def string_list(value,check,limit=128):
    return isinstance(value,list) and len(value)<=limit and all(check(x) for x in value) and len(set(value))==len(value)


def contains(scope,file): return file==scope or file.startswith(scope+"/")


def result(errors=(),ready=(),waiting=(),blocked=(),working=(),verified=()):
    errors=sorted(set(errors))
    return {"status":"INVALID" if errors else "VALID","errors":errors,"ready":[] if errors else list(ready),"waiting":[] if errors else list(waiting),"blocked":[] if errors else list(blocked),"working":[] if errors else list(working),"verified":[] if errors else list(verified),"releaseApproval":False}


def validate(plan,expected_base):
    errors=[]
    if not isinstance(plan,dict) or set(plan)!={"base","tasks"}:return result(["PLAN"])
    if not sha(expected_base) or plan.get("base")!=expected_base:errors.append("BASE")
    tasks=plan.get("tasks")
    if not isinstance(tasks,list) or not 1<=len(tasks)<=MAX_TASKS:return result(errors+["TASKS"])
    rows={};names=set()
    for t in tasks:
        if not isinstance(t,dict) or not identifier(t.get("id")):
            errors.append("TASK_SCHEMA");continue
        id=t["id"]
        if id.casefold() in names:
            errors.append("DUPLICATE_TASK:"+id);continue
        names.add(id.casefold());rows[id]=t
        tag=lambda code:code+":"+id
        if not FIELDS<=set(t)<=FIELDS|{"verifies","handoff"} or not isinstance(t.get("kind"),str) or t["kind"] not in {"worker","verifier"} or not identifier(t.get("owner")) or not isinstance(t.get("status"),str) or t["status"] not in STATES:errors.append(tag("TASK_SCHEMA"))
        if t.get("base")!=expected_base:errors.append(tag("TASK_BASE"))
        if not string_list(t.get("dependsOn"),identifier):errors.append(tag("DEPENDENCIES"))
        if not string_list(t.get("writePaths"),path_ok,64):errors.append(tag("WRITE_PATHS"))
        elif t.get("kind")=="worker" and not t["writePaths"]:errors.append(tag("WRITE_PATHS"))
        elif t.get("kind")=="verifier" and t["writePaths"]:errors.append(tag("VERIFIER_WRITES"))
        if type(t.get("retries")) is not int or not 0<=t["retries"]<=2:errors.append(tag("RETRIES"))
        if not isinstance(t.get("dependencyHeads"),dict) or not all(identifier(k) and sha(v) for k,v in t["dependencyHeads"].items()):errors.append(tag("DEPENDENCY_HEADS"))
        if t.get("kind")=="worker" and "verifies" in t:errors.append(tag("VERIFIER_TARGET"))
    if errors:return result(errors)

    for id,t in rows.items():
        if any(d not in rows for d in t["dependsOn"]):errors.append("UNKNOWN_DEPENDENCY:"+id)
        if t["kind"]=="verifier":
            target=t.get("verifies")
            if not isinstance(target,str) or target not in t["dependsOn"] or rows.get(target,{}).get("kind")!="worker":errors.append("VERIFIER_TARGET:"+id)
            elif t["owner"].casefold()==rows[target]["owner"].casefold():errors.append("VERIFIER_OWNER:"+id)
    if errors:return result(errors)

    # Topological traversal; ancestors also indicate which write scopes cannot run together.
    ancestors={};pending=set(rows)
    while pending:
        layer=sorted(id for id in pending if all(d in ancestors for d in rows[id]["dependsOn"]))
        if not layer:return result(["CYCLE"])
        for id in layer:
            deps=rows[id]["dependsOn"]
            ancestors[id]=set(deps).union(*(ancestors[d] for d in deps))
            pending.remove(id)
    workers=sorted(id for id,t in rows.items() if t["kind"]=="worker")
    for i,a in enumerate(workers):
        for b in workers[i+1:]:
            if a in ancestors[b] or b in ancestors[a]:continue
            if any(contains(x.casefold(),y.casefold()) or contains(y.casefold(),x.casefold()) for x in rows[a]["writePaths"] for y in rows[b]["writePaths"]):errors.append(f"OVERLAP:{a}:{b}")

    # Complete handoffs are evidence references, not authenticated execution or authorization.
    verified_heads={}
    for id,t in rows.items():
        h=t.get("handoff");status=t["status"]
        if status in {"queued","working"}:
            if "handoff" in t:errors.append("HANDOFF:"+id)
            continue
        if h is None and status=="blocked":continue
        allowed={"PASS"} if status=="verified" else {"FAIL","CHANGES REQUIRED","NOT RUN"}
        if not isinstance(h,dict) or set(h)!={"base","head","verdict","evidence","changedPaths"} or h.get("base")!=expected_base or not sha(h.get("head")) or not isinstance(h.get("verdict"),str) or h["verdict"] not in allowed or not isinstance(h.get("evidence"),str) or not h["evidence"].strip() or not string_list(h.get("changedPaths"),path_ok,64):
            errors.append("HANDOFF:"+id);continue
        if t["kind"]=="worker" and any(not any(contains(scope,p) for scope in t["writePaths"]) for p in h["changedPaths"]):errors.append("HANDOFF_SCOPE:"+id);continue
        if t["kind"]=="verifier" and h["changedPaths"]:errors.append("HANDOFF_SCOPE:"+id);continue
        if status=="verified" and t["kind"]=="worker" and bool(h["changedPaths"])!=(h["head"]!=expected_base):errors.append("HANDOFF_REVISION:"+id);continue
        if status=="verified":verified_heads[id]=h["head"]

    for id,t in rows.items():
        deps=t["dependsOn"]; status=t["status"]
        if status in {"working","verified"} or status=="blocked" and isinstance(t.get("handoff"),dict):
            if any(d not in verified_heads for d in deps):errors.append("DEPENDENCY_NOT_VERIFIED:"+id)
            if t["dependencyHeads"]!={d:verified_heads[d] for d in deps if d in verified_heads}:errors.append("DEPENDENCY_HEADS:"+id)
        elif status=="queued" and t["dependencyHeads"]:errors.append("DEPENDENCY_HEADS:"+id)
        elif status=="blocked" and any(d not in deps or verified_heads.get(d)!=head for d,head in t["dependencyHeads"].items()):errors.append("DEPENDENCY_HEADS:"+id)
        if t["kind"]=="verifier" and isinstance(t.get("handoff"),dict) and t["handoff"].get("head")!=verified_heads.get(t["verifies"]):errors.append("VERIFIER_HEAD:"+id)
    if errors:return result(errors)

    ready=[];waiting=[];blocked=[];working=[];verified=[]
    for id,t in rows.items():
        status=t["status"]
        if status=="blocked" or status=="queued" and any(rows[d]["status"]=="blocked" for d in ancestors[id]):blocked.append(id)
        elif status=="working":working.append(id)
        elif status=="verified":verified.append(id)
        elif all(d in verified_heads for d in t["dependsOn"]):ready.append(id)
        else:waiting.append(id)
    return result(ready=ready,waiting=waiting,blocked=blocked,working=working,verified=verified)


def unique_object(items):
    result={}
    for k,v in items:
        if k in result:raise ValueError("duplicate key")
        result[k]=v
    return result


def reject_constant(_): raise ValueError("invalid constant")


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("plan",type=Path,help="local JSON task plan")
    parser.add_argument("--base",required=True,help="independently captured exact base SHA")
    args=parser.parse_args()
    try:
        with args.plan.open("rb") as f:raw=f.read(MAX_BYTES+1)
        if len(raw)>MAX_BYTES:raise ValueError("plan too large")
        plan=json.loads(raw,object_pairs_hook=unique_object,parse_constant=reject_constant)
        out=validate(plan,args.base)
    except (OSError,ValueError,TypeError,RecursionError):out=result(["INVALID_INPUT"])
    print(json.dumps(out,ensure_ascii=True));return int(out["status"]!="VALID")

if __name__=="__main__":sys.exit(main())
