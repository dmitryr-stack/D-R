"""Offline gate for Stack4 source provenance and public-safe knowledge claims.

Checks metadata and references, never claims to authenticate external model runs.
Never prints raw suspected secret text.
"""
from datetime import date
import json
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[2]
IDS = {"gstack", "pstack", "matt-skills", "llm-wiki"}
BASE = "0560cc36120f966df3c3b7acc24600f1db4a7275"
SHA = re.compile(r"[0-9a-f]{40}")
DIGEST = re.compile(r"[0-9a-f]{64}")
PRIVATE = re.compile(r"sk-or-v1-[A-Za-z0-9_-]{12,}|gh[pousr]_[A-Za-z0-9]{20,}|xox[bp]-[A-Za-z0-9-]{15,}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|https://(?:drive\.google\.com|docs\.google\.com)/",re.I)

def load(path):
    return json.loads(path.read_text(encoding="utf-8"))

def validate(root=ROOT, manifest=None, claims=None, registry=None, flow=None):
    root=Path(root).resolve()
    team=root/"engineering-team"
    wiki=team/"wiki"
    manifest=manifest if manifest is not None else load(team/"STACK4-SOURCES.json")
    claims=claims if claims is not None else load(wiki/"claims.json")
    registry=registry if registry is not None else load(team/"TOOL-REGISTRY.json")
    flow=flow if flow is not None else load(team/"TEAM-FLOW.json")
    errors=[]
    def need(ok,code):
        if not ok: errors.append(code)
    items=manifest["sources"]
    sources={x["id"]:x for x in items}
    need(set(sources)==IDS and len(items)==len(IDS),"SOURCE_SET")
    expected_policy={"upstreamInstallersExecuted","upstreamRuntimeInstalled","externalProviderExecution","paidOverage","automaticMergeOrDeploy"}
    need(set(manifest["policy"])==expected_policy and all(x is False for x in manifest["policy"].values()),"SOURCE_POLICY")
    names={x["name"]:x for x in registry["tools"]}
    routes={x["tool"]:x for x in flow["toolRoutes"]}
    refs={"dr-ci":BASE}
    for cid,s in sources.items():
        ref=s.get("ref","")
        refs[cid]=ref
        need(bool(SHA.fullmatch(ref)) and bool(DIGEST.fullmatch(s.get("sha256",""))),"SOURCE_PIN")
        need(s.get("archiveAudience")=="restricted-drive-source" and type(s.get("bytes")) is int and s["bytes"]>0 and type(s.get("files")) is int and s["files"]>0,"SOURCE_ARCHIVE")
        need(s.get("status")=="applied" and names.get(s["tool"],{}).get("mode")=="applied","SOURCE_MODE")
        route=routes.get(s["tool"],{})
        need(route.get("route")=="method-only" and bool(route.get("roles")) and set(route.get("roles",[]))<=set(flow["roles"]),"SOURCE_ROUTE")
        path=(root/s["evidencePath"]).resolve()
        need(path.is_relative_to(team) and path.is_file(),"SOURCE_EVIDENCE")
    rows=claims["claims"]
    by_id={x["id"]:x for x in rows}
    need(len(by_id)==len(rows),"CLAIM_DUPLICATE")
    for row in rows:
        required={"id","date","status","scope","ref","sourceIds","evidence","fact"}
        need(required<=set(row)<=required|{"supersedes"},"CLAIM_SCHEMA")
        need(not bool(PRIVATE.search(json.dumps(row,ensure_ascii=False))),"PRIVATE_CONTENT")
        try: date.fromisoformat(row["date"])
        except (ValueError,TypeError): errors.append("CLAIM_DATE")
        need(row.get("status") in {"verified","proposed","contradicted","superseded"},"CLAIM_STATUS")
        src=row.get("sourceIds",[])
        need(bool(src) and set(src)<=set(refs),"CLAIM_SOURCE")
        if row.get("status")=="verified":
            need(bool(SHA.fullmatch(row.get("ref",""))) and all(refs.get(x)==row.get("ref") for x in src),"CLAIM_PIN")
        path=(wiki/row["evidence"]).resolve()
        need(path.is_relative_to(wiki) and path.is_file(),"CLAIM_EVIDENCE")
        if row.get("supersedes"):
            old=by_id.get(row["supersedes"],{})
            need(old.get("status") in {"superseded","contradicted"} and old.get("date","")<=row.get("date","") and old.get("id")!=row.get("id"),"CLAIM_SUPERSESSION")
    need(IDS <= {src for row in rows for src in row.get("sourceIds",[])},"UNREFERENCED_SOURCE")
    idx=(wiki/"index.md").read_text(encoding="utf-8")
    for file in wiki.glob("*.md"):
        content=file.read_text(encoding="utf-8")
        need(not bool(PRIVATE.search(content)),"PRIVATE_CONTENT")
        if file.name!="index.md": need(f"]({file.name})" in idx,"UNINDEXED_PAGE")
        for href in re.findall(r"\]\(([^ )]+)\)",content):
            if href.startswith(("https://","#")): continue
            path=(file.parent/href.split("#",1)[0]).resolve()
            need(path.is_relative_to(root) and path.exists(),"BROKEN_WIKI_LINK")
    need(flow["roleTemplates"]["total"]==30 and flow["policy"]["externalProviderExecution"] is False,"ROLE_OR_PROVIDER_SCOPE")
    return sorted(set(errors))

def main():
    errors=validate()
    if errors:
        print("STACK4_EVIDENCE FAIL: "+", ".join(errors));return 1
    print("STACK4_EVIDENCE PASS: 4 pinned method-only sources; 30 role templates retained; public wiki claims and links valid.")
    return 0
if __name__=="__main__":sys.exit(main())
