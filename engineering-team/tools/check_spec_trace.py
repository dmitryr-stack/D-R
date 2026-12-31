"""Check acceptance → existing task plan → exact-head test evidence. Offline metadata only."""
import argparse
import importlib.util
import json
from pathlib import Path
import sys

# Reuse the existing task plan and its lexical scope/identity rules, never fork the board.
_spec=importlib.util.spec_from_file_location("dr_task_plan",Path(__file__).with_name("check_task_plan.py"))
_task_plan=importlib.util.module_from_spec(_spec);_spec.loader.exec_module(_task_plan)
identifier=_task_plan.identifier
path_ok=_task_plan.path_ok
sha=_task_plan.sha
contains=_task_plan.contains
string_list=_task_plan.string_list
MAX=128
MAX_BYTES=1024*1024


def text(value,max_length):
    return isinstance(value,str) and 0<len(value.strip())<=max_length and "\0" not in value


def result(errors=(),requirements=0,tasks=0,tests=0):
    errors=sorted(set(errors))
    return {"status":"BLOCKED" if errors else "STRUCTURE_COMPLETE","errors":errors,"counts":{"requirements":requirements,"tasks":tasks,"contractTests":tests},"releaseApproval":False}


def validate(requirements,plan,trace,expected_base,expected_head):
    errors=[]
    if not isinstance(requirements,dict) or set(requirements)!={"requirements"}:return result(["REQUIREMENTS"])
    if not isinstance(trace,dict) or set(trace)!={"base","head","links"}:return result(["TRACE"])
    if not sha(expected_base) or not sha(expected_head) or trace.get("base")!=expected_base or trace.get("head")!=expected_head:errors.append("REVISION")
    try:
        if _task_plan.validate(plan,expected_base)["status"]!="VALID":errors.append("TASK_PLAN_INVALID")
    except (ValueError,TypeError,KeyError,AttributeError):errors.append("TASK_PLAN_INVALID")
    rows=requirements["requirements"];links=trace["links"]
    if not isinstance(rows,list) or not 1<=len(rows)<=MAX:errors.append("REQUIREMENTS")
    if not isinstance(links,list) or not 1<=len(links)<=MAX:errors.append("TRACE_LINKS")
    if errors:return result(errors)

    catalog={};names=set()
    for row in rows:
        if not isinstance(row,dict) or set(row)!={"id","scope","contractTests"} or not identifier(row.get("id")):
            errors.append("REQUIREMENT");continue
        rid=row["id"]
        if rid.casefold() in names:errors.append("DUPLICATE_REQUIREMENT:"+rid);continue
        names.add(rid.casefold())
        if not string_list(row["scope"],path_ok,64) or not row["scope"]:errors.append("REQUIREMENT_SCOPE:"+rid)
        contracts=row["contractTests"];tests={}
        if not isinstance(contracts,list) or not 1<=len(contracts)<=64:errors.append("REQUIREMENT_TESTS:"+rid)
        else:
            for test in contracts:
                if not isinstance(test,dict) or set(test)!={"id","command"} or not identifier(test.get("id")) or not text(test.get("command"),1024) or test["id"].casefold() in {x.casefold() for x in tests}:
                    errors.append("REQUIREMENT_TESTS:"+rid);continue
                tests[test["id"]]=test["command"]
        catalog[rid]=(row["scope"],tests)
    if errors:return result(errors,len(catalog),0,sum(len(tests) for _,tests in catalog.values()))

    tasks={row["id"]:row for row in plan["tasks"]}
    mapped={id:set() for id,t in tasks.items() if t["kind"]=="worker"}
    for id,t in tasks.items():
        if t["status"]!="verified":errors.append("TASK_NOT_VERIFIED:"+id)
    if expected_base==expected_head and any((tasks[id].get("handoff") or {}).get("changedPaths") for id in mapped):errors.append("REVISION_CHANGED_TASKS")
    seen=set()
    for link in links:
        if not isinstance(link,dict) or set(link)!={"requirementId","taskIds","tests"} or not identifier(link.get("requirementId")):
            errors.append("LINK");continue
        rid=link["requirementId"]
        if rid in seen:errors.append("DUPLICATE_LINK:"+rid);continue
        seen.add(rid)
        if rid not in catalog:errors.append("UNKNOWN_REQUIREMENT:"+rid);continue
        scope,expected=catalog[rid]
        if not string_list(link["taskIds"],identifier) or not link["taskIds"]:errors.append("LINK_TASKS:"+rid)
        else:
            for id in link["taskIds"]:
                if id not in tasks:errors.append(f"UNKNOWN_TASK:{rid}:{id}");continue
                if id not in mapped:errors.append(f"NOT_WORKER:{rid}:{id}");continue
                task=tasks[id];mapped[id].add(rid)
                # A broad task must not be used to fake coverage of a non-overlapping requirement.
                if not any(contains(allowed,p) or contains(p,allowed) for p in task["writePaths"] for allowed in scope):errors.append(f"UNRELATED_TASK:{rid}:{id}")
                changed=(task.get("handoff") or {}).get("changedPaths",[])
                if changed and not any(contains(allowed,p) for p in changed for allowed in scope):errors.append(f"UNRELATED_TASK:{rid}:{id}")
        evidence=link["tests"];seen_tests=set()
        if not isinstance(evidence,list) or len(evidence)>64:errors.append("LINK_TESTS:"+rid);continue
        for test in evidence:
            if not isinstance(test,dict) or set(test)!={"id","head","status","command","exitCode","evidence"} or not identifier(test.get("id")):
                errors.append("TEST_SCHEMA:"+rid);continue
            tid=test["id"];tag=f"{rid}:{tid}"
            if tid in seen_tests:errors.append("DUPLICATE_TEST:"+tag);continue
            seen_tests.add(tid)
            if tid not in expected:errors.append("UNKNOWN_TEST:"+tag);continue
            if test["head"]!=expected_head:errors.append("TEST_HEAD:"+tag)
            if test["status"]!="PASS":errors.append("TEST_STATUS:"+tag)
            if type(test["exitCode"]) is not int or test["exitCode"]!=0:errors.append("TEST_EXIT:"+tag)
            if test["command"]!=expected[tid]:errors.append("TEST_COMMAND:"+tag)
            if not text(test["evidence"],2048) or test["evidence"].strip().upper() in {"TBD","PENDING","NOT RUN","N/A","NONE"}:errors.append("TEST_EVIDENCE:"+tag)
        for tid in expected.keys()-seen_tests:errors.append(f"MISSING_TEST:{rid}:{tid}")
    for rid in catalog.keys()-seen:errors.append("MISSING_REQUIREMENT:"+rid)
    for id,rids in mapped.items():
        if not rids:errors.append("UNMAPPED_TASK:"+id);continue
        allowed=[p for rid in rids for p in catalog[rid][0]]
        if any(not any(contains(scope,p) for scope in allowed) for p in tasks[id]["writePaths"]):errors.append("TASK_SCOPE:"+id)
    return result(errors,len(catalog),len(mapped),sum(len(tests) for _,tests in catalog.values()))


def load(path):
    with path.open("rb") as f:raw=f.read(MAX_BYTES+1)
    if len(raw)>MAX_BYTES:raise ValueError("input too large")
    return json.loads(raw,object_pairs_hook=_task_plan.unique_object,parse_constant=_task_plan.reject_constant)


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("trace",type=Path);parser.add_argument("--requirements",type=Path,required=True,help="independently accepted requirement/contract catalog")
    parser.add_argument("--plan",type=Path,required=True,help="existing task plan, not a second board")
    parser.add_argument("--base",required=True);parser.add_argument("--head",required=True,help="independently captured integrated candidate head")
    args=parser.parse_args()
    try:out=validate(load(args.requirements),load(args.plan),load(args.trace),args.base,args.head)
    except (OSError,ValueError,TypeError,RecursionError):out=result(["INVALID_INPUT"])
    print(json.dumps(out,ensure_ascii=True));return int(out["status"]!="STRUCTURE_COMPLETE")

if __name__=="__main__":sys.exit(main())
