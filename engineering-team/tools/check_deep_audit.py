"""Structural Thermos-inspired affected-diff review gate. No release authorization."""
import json,re,sys

SHA=re.compile(r"[a-f0-9]{40}")
def required(paths):
    rows={"correctness","maintainability"}
    for p in paths:
        if p.startswith(("admin-worker/","drizzle/","dist/catalog/","dist/assets/project-admin","dist/")) or p.startswith(".openai/"):
            rows.add("gate_leakage")
        if p.startswith(("admin-worker/","drizzle/","dist/belegungsplan/","dist/pools/")) or (p.startswith("dist/") and p.endswith((".js",".mjs"))):
            rows.add("atomicity")
        if p.startswith((".github/workflows/","scripts/","mobile/")) or p in {"README.md","AGENTS.md","package.json","vercel.json"} or p.split("/")[-1].startswith(".env"):
            rows.add("devex")
    return rows

def validate(report, base, head, paths):
    errors=[]
    if not isinstance(report,dict):return {"status":"BLOCKED","errors":["REPORT"],"release_approval":False}
    if not isinstance(head,str) or not SHA.fullmatch(head) or not isinstance(base,str) or not SHA.fullmatch(base) or report.get("head")!=head or report.get("base")!=base or head==base:
        errors.append("REVISION")
    reported_paths=report.get("changedPaths")
    if not isinstance(reported_paths,list) or not all(isinstance(p,str) for p in reported_paths) or set(reported_paths)!=set(paths) or len(set(reported_paths))!=len(reported_paths) or not paths:errors.append("SCOPE")
    checks=report.get("checks",[])
    axes={}
    for row in checks if isinstance(checks,list) else []:
        if not isinstance(row,dict):errors.append("ROW");continue
        axis=row.get("axis")
        if not isinstance(axis,str) or axis in axes:errors.append("DUPLICATE");continue
        axes[axis]=row
    for axis in required(paths):
        row=axes.get(axis,{})
        if row.get("status")!="PASS" or row.get("head")!=head or not isinstance(row.get("evidence"),str) or not row["evidence"].strip():errors.append("NOT_VERIFIED:"+axis)
    reviewers=[axes.get(a,{}).get("reviewer") for a in ("correctness","maintainability")]
    author=report.get("author")
    normalized=[x.strip().casefold() if isinstance(x,str) else "" for x in [author,*reviewers]]
    if not all(normalized) or len(set(normalized))!=3:
        errors.append("REVIEWER_SEPARATION")
    findings=report.get("findings")
    if not isinstance(findings,list):errors.append("FINDINGS")
    else:
        for f in findings:
            if not isinstance(f,dict) or f.get("severity") not in {"P0","P1","P2","P3"} or f.get("state") not in {"CONFIRMED","FIXED","NOT_REPRODUCED","DEFERRED"} or not isinstance(f.get("evidence"),str) or not f["evidence"].strip():
                errors.append("INVALID_FINDING");continue
            if f.get("head")!=head:errors.append("STALE_FINDING")
            if f["severity"] in {"P0","P1"} and f["state"] not in {"FIXED","NOT_REPRODUCED"}:errors.append("UNRESOLVED_CRITICAL")
            elif f["severity"] in {"P2","P3"} and (f["state"]=="CONFIRMED" or (f["state"]=="DEFERRED" and not (isinstance(f.get("deferral"),str) and f["deferral"].strip() and f.get("deferral_authorized") is True))):errors.append("UNRESOLVED_FINDING")
    return {"status":"BLOCKED" if errors else "STRUCTURE_COMPLETE","errors":sorted(set(errors)),"release_approval":False}
if __name__=="__main__":
    try:
        # External caller supplies an independently captured exact revision and changed paths.
        report=json.load(open(sys.argv[1]));base=sys.argv[2];head=sys.argv[3];paths=json.load(open(sys.argv[4]))
        if not isinstance(paths,list) or not all(isinstance(p,str) for p in paths):raise ValueError()
        result=validate(report,base,head,paths)
    except (OSError,ValueError,IndexError,TypeError):
        result={"status":"BLOCKED","errors":["INVALID_INPUT"],"release_approval":False}
    print(json.dumps(result));sys.exit(0 if result["status"]=="STRUCTURE_COMPLETE" else 1)
