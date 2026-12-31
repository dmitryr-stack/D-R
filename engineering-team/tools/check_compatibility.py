"""Local D | R agent compatibility evidence. No external scanner or provider."""
import argparse
import json
from pathlib import Path
import re
import secrets
import socket
import subprocess
import sys
import time
import tomllib
import urllib.request
import urllib.error
import tempfile
import os

ROOT=Path(__file__).resolve().parents[2]
ACTION_PIN=re.compile(r"uses:\s*[^\s@]+@[0-9a-f]{40}(?:\s|$)")
# Web kit (PR #95), approved by the owner on 31.12.2026. Exact allowlist: a new agent,
# a changed tool list or an unlisted skill still fails.
WEB_KIT_AGENTS={
    "a11y-architect":"Read, Write, Edit, Grep, Glob",
    "architect":"Read, Grep, Glob",
    "build-error-resolver":"Read, Write, Edit, Bash, Grep, Glob",
    "code-architect":"Read, Grep, Glob, Bash",
    "code-explorer":"Read, Grep, Glob",
    "code-reviewer":"Read, Grep, Glob, Bash",
    "database-reviewer":"Read, Grep, Glob, Bash",
    "doc-updater":"Read, Write, Edit, Bash, Grep, Glob",
    "e2e-runner":"Read, Write, Edit, Bash, Grep, Glob",
    "performance-optimizer":"Read, Write, Edit, Bash, Grep, Glob",
    "planner":"Read, Grep, Glob",
    "refactor-cleaner":"Read, Write, Edit, Bash, Grep, Glob",
    "security-reviewer":"Read, Grep, Glob, Bash",
    "seo-specialist":"Read, Grep, Glob, WebSearch, WebFetch",
    "silent-failure-hunter":"Read, Grep, Glob, Bash",
    "tdd-guide":"Read, Write, Edit, Bash, Grep",
    "typescript-reviewer":"Read, Grep, Glob, Bash",
}
WEB_KIT_SKILLS={
    "accessibility",
    "api-design",
    "architecture-decision-records",
    "backend-patterns",
    "browser-qa",
    "codebase-onboarding",
    "coding-standards",
    "context-budget",
    "cost-tracking",
    "database-migrations",
    "deployment-patterns",
    "design-system",
    "documentation-lookup",
    "e2e-testing",
    "error-handling",
    "frontend-a11y",
    "frontend-design-direction",
    "git-workflow",
    "github-ops",
    "i18n-sync",
    "liquid-glass-design",
    "make-interfaces-feel-better",
    "mcp-dependency-review",
    "motion-foundations",
    "production-audit",
    "safe-css-optimization",
    "search-first",
    "security-review",
    "seo",
    "tdd-workflow",
    "verification-loop",
    "web-perimeter-owasp-2025-audit",
}
def read(p): return p.read_text(encoding="utf-8")
def frontmatter(p):
    text=read(p)
    if not text.startswith("---\n"): return {}, ""
    try: _,header,body=text.split("---",2)
    except ValueError: return {}, ""
    fields={}
    for line in header.splitlines():
        if not line.strip():continue
        if ":" not in line:return {}, ""
        a,b=line.split(":",1);a=a.strip()
        if not a or a in fields:return {}, ""
        fields[a]=b.strip()
    return fields,body.strip()
def role_contents(p):
    d=tomllib.loads(read(p))
    return d.get("name"),d.get("developer_instructions","").strip()
def skill_tree(p):
    return {f.relative_to(p).as_posix():f.read_bytes() for f in p.rglob("*") if f.is_file() and "__pycache__" not in f.parts}
def run_checks(root=ROOT):
    root=Path(root);team=root/"engineering-team"
    items=[]
    def record(name, ok, detail):
        items.append({"id":name,"status":"PASS" if ok else "FAIL","detail":detail})
    roles={}
    try:
        for p in (root/".codex/agents").glob("*.toml"):
            name,body=role_contents(p)
            if name!=p.stem or name in roles or not body: raise ValueError()
            roles[name]=body
        record("codex-role-discovery",len(roles)==30,f"{len(roles)} parseable unique templates; runtime NOT RUN")
    except (ValueError,OSError,TypeError):
        record("codex-role-discovery",False,"invalid local template")
    claude=list((root/".claude/agents").glob("*.md"))
    core=[p for p in claude if p.stem not in WEB_KIT_AGENTS]
    mirrors=True
    for p in core:
        f,body=frontmatter(p)
        if set(f)!={"name","description","model","tools"} or f.get("name")!=p.stem or body!=roles.get(p.stem) or f.get("model")!="inherit" or f.get("tools")!="Read, Grep, Glob": mirrors=False
    record("claude-readonly-mirrors",len(core)==9 and mirrors,f"{len(core)} matching read-only templates; external Claude execution NOT RUN")
    kit={p.stem:frontmatter(p)[0] for p in claude if p.stem in WEB_KIT_AGENTS}
    record("web-kit-agents",set(kit)==set(WEB_KIT_AGENTS) and all(set(f)=={"name","description","model","tools"} and f["name"]==n and f["model"]=="inherit" and f["tools"]==WEB_KIT_AGENTS[n] for n,f in kit.items()),f"{len(kit)} allowlisted web kit agents, some with Bash/Write; runtime NOT RUN")
    left=root/".agents/skills"; right=root/".claude/skills"; a=skill_tree(left);b=skill_tree(right)
    skills=[p for p in left.glob("*/SKILL.md")]
    expected_skills=11+len(WEB_KIT_SKILLS)
    listed={p.parent.name for p in skills if not p.parent.name.startswith("engineering-")}==WEB_KIT_SKILLS
    record("skill-mirror-parity",a==b and len(skills)==expected_skills and listed,f"{len(skills)} skills / {len(a)} files, byte comparison")
    record("skill-discovery",len(skills)==expected_skills and all(frontmatter(p)[0].get("name")==p.parent.name and frontmatter(p)[0].get("description") for p in skills),"frontmatter names and descriptions")
    flow=json.loads(read(team/"TEAM-FLOW.json")); reg=json.loads(read(team/"TOOL-REGISTRY.json")); names={x["name"]:x for x in reg["tools"]}
    routes={x["tool"]:x for x in flow["toolRoutes"]}
    refs={role["implementation"] for role in flow["roles"].values() if role["implementation"].startswith(".codex/agents/")}
    record("role-registry-routes",refs=={".codex/agents/"+x+".toml" for x in roles} and
        all(set(r["roles"])<=set(flow["roles"]) and r["tool"] in names for r in routes.values()),f"{len(refs)} mapped role templates / {len(names)} registry entries")
    record("no-autonomous-provider-expansion",flow["policy"]["externalProviderExecution"] is False and
           flow["roleTemplates"]["runtimeExecutionVerified"] is False and flow["policy"]["paidOverage"] is False and
           all(names.get(n,{}).get("mode")=="applied" and routes.get(n,{}).get("route")=="method-only" for n in ("Thermos","Agent Compatibility")),"methods only, no paid/provider activation")
    m=json.loads(read(team/"STACK6-SOURCES.json"));srcs=m["sources"]
    expected_ids={"thermos":"Thermos","agent-compatibility":"Agent Compatibility"}
    expected_policy={"upstreamRuntimeInstalled","upstreamInstallersExecuted","externalProviderExecution","paidOverage","autoMergeOrDeploy"}
    record("two-source-provenance",len(srcs)==2 and {x["id"]:x["tool"] for x in srcs}==expected_ids and set(m["policy"])==expected_policy and all(v is False for v in m["policy"].values()) and all(x.get("mode")=="method-only" and re.fullmatch(r"[a-f0-9]{40}",x.get("ref","")) and re.fullmatch(r"[a-f0-9]{64}",x.get("sha256","")) and x.get("license")=="MIT" and type(x.get("bytes")) is int and x["bytes"]>0 for x in srcs),"two pinned official source archives, method-only")
    try:
        extra=json.loads(read(team/"STACK9-SOURCES.json"))
        entries=extra["sources"]
        expected={"cursor-team-kit":("Cursor Team Kit","1.2.0","check_release_evidence.py"),
                  "orchestrate":("Orchestrate","1.1.0","check_task_plan.py"),
                  "teaching":("Teaching","1.0.0","check_learning.py")}
        pinned="572c11662fb2a377c3704d21a73bd0ab1034459f"
        ok=(extra["base"]=="8bf299a3fa1e96d9e1a93ad16caefa81d2f56d00" and
            set(extra["policy"])==expected_policy|{"privateSessionCollection"} and
            all(v is False for v in extra["policy"].values()) and len(entries)==3 and
            {x["id"] for x in entries}==set(expected))
        for x in entries:
            name,version,script=expected[x["id"]]
            evidence="engineering-team/tools/"+script
            ok=ok and (x["tool"]==name and x["version"]==version and x["ref"]==pinned and
                x["url"]=="https://github.com/cursor/plugins/tree/"+pinned+"/"+x["id"] and
                x["mode"]=="method-only" and x["license"]=="MIT" and
                bool(re.fullmatch(r"[a-f0-9]{64}",x["sha256"])) and
                type(x["bytes"]) is int and x["bytes"]>0 and type(x["files"]) is int and x["files"]>0 and
                x["evidence"]==evidence and (root/evidence).is_file() and
                names.get(name,{}).get("mode")=="applied" and routes.get(name,{}).get("route")=="method-only" and
                bool(routes[name].get("roles")))
    except (OSError,ValueError,TypeError,KeyError):ok=False
    record("three-source-provenance",ok,"three additional pinned local methods; no external runtime or expanded permissions")
    try:
        combined=json.loads(read(team/"STACK15-SOURCES.json"))
        entries=combined["sources"]
        existing={"gstack":("gstack","ed537af4cf2b4333a65ea691a5f096ddb052a843","engineering-team/STACK4-WORKFLOW.md","gstack"),
                  "pstack":("pstack","572c11662fb2a377c3704d21a73bd0ab1034459f","engineering-team/STACK4-WORKFLOW.md","pstack"),
                  "ecc":("ECC","2.2.3","engineering-team/PROVENANCE.json","Engineering Team Kit / Superpowers / Taste"),
                  "superpowers":("Superpowers","522986dabe61efd8bee711a6ffe30df679cf6195","docs/superpowers-six-case-workflow.md","Engineering Team Kit / Superpowers / Taste")}
        added={"bmad":("BMAD Method","2047f07bc848a1f92fa28790237092cf3d260427","check_product_brief.py","https://github.com/bmad-code-org/BMAD-METHOD"),
               "spec-kit":("GitHub Spec Kit","571736d35db0f0611f2faf90bc0703f2eb632670","check_spec_trace.py","https://github.com/github/spec-kit"),
               "openhands":("OpenHands SDK","de083aaac0ffa744f25bca5ff09adcd10b892a57","check_agent_envelope.py","https://github.com/OpenHands/software-agent-sdk")}
        ok=(combined["base"]=="7605327628c8ff7d31be15afe0f799a136a0b0c2" and
            set(combined["policy"])==expected_policy|{"privateSessionCollection"} and
            all(v is False for v in combined["policy"].values()) and len(entries)==7 and
            {x["id"] for x in entries}==set(existing)|set(added))
        for x in entries:
            if x["id"] in existing:
                name,ref,evidence,registry=existing[x["id"]]
                ok=ok and (x["tool"]==name and x["ref"]==ref and x["evidence"]==evidence and
                    x["registry"]==registry and x["mode"]=="existing-method" and (root/evidence).is_file() and
                    names.get(registry,{}).get("mode")=="applied" and routes.get(registry,{}).get("route")=="method-only")
            else:
                name,ref,script,url=added[x["id"]]
                evidence="engineering-team/tools/"+script
                ok=ok and (x["tool"]==name and x["ref"]==ref and x["url"]==url+"/tree/"+ref and
                    x["mode"]=="method-only" and x["license"]=="MIT" and x["registry"]==name and
                    bool(re.fullmatch(r"[a-f0-9]{64}",x["sha256"])) and
                    type(x["bytes"]) is int and x["bytes"]>0 and type(x["files"]) is int and x["files"]>0 and
                    x["evidence"]==evidence and (root/evidence).is_file() and
                    names.get(name,{}).get("mode")=="applied" and routes.get(name,{}).get("route")=="method-only" and
                    bool(routes[name].get("roles")))
    except (OSError,ValueError,TypeError,KeyError):ok=False
    record("seven-stack-provenance",ok,"four reused + three new pinned engineering methods, no SDK execution")
    pkg=json.loads(read(root/"package.json")); scripts=pkg["scripts"]
    expected={"dev":"node scripts/dev-server.mjs","build":"node scripts/build-admin.mjs","pretest":"node scripts/build-admin.mjs","test":"node --test tests/*.test.cjs","check:startup":"python3 engineering-team/tools/check_compatibility.py --startup"}
    record("cold-test-contract",all(scripts.get(k)==v for k,v in expected.items()) and pkg.get("engines",{}).get("node")==">=24 <25","npm test builds generated server first; Node 24 declared")
    record("entrypoints-exist",all((root/x).is_file() for x in ["scripts/dev-server.mjs","scripts/build-admin.mjs","scripts/eval-engine.cjs","tests/case-shell.test.cjs","engineering-team/tools/check_stack4.py","engineering-team/tools/check_compatibility.py"]),"local entrypoints available")
    readme=read(root/"README.md"); migrations=sorted((root/"drizzle").glob("*.sql")); names_m=[x.name[:4] for x in migrations]
    record("docs-release-scope", "RC210 baseline" in readme and "всех шести кейсов" in readme and "npm run check:startup" in readme and "npm run test:team" in readme and "PIN 0000" not in readme and "DR_ADMIN_LIVE_SECRET" in readme,"current docs and obsolete PIN recipe removed")
    record("docs-migration-sequence",names_m==[str(x).zfill(4) for x in range(7)] and "от 0000 до 0006" in readme,f"{len(migrations)} ordered local migration files; live D1 NOT RUN")
    record("claude-root-instruction",read(root/"CLAUDE.md").strip()=="@AGENTS.md" and (root/"AGENTS.md").is_file(),"Claude root forwards to same instructions")
    workflows=list((root/".github/workflows").glob("*.yml"));safe=len(workflows)==2
    for file in workflows:
        s=read(file)
        safe=safe and "permissions:\n  contents: read" in s and all(ACTION_PIN.search(line) for line in s.splitlines() if "uses:" in line)
        safe=safe and "persist-credentials: false" in s and not re.search(r"""\bwrite-all\b|["']?[A-Za-z][A-Za-z0-9_-]*["']?:\s*["']?write\b""",s)
    record("ci-permissions-and-pins",safe,"read-only GitHub CI, immutable action pins; no release approval")
    quality=root/".github/workflows/quality.yml"
    record("ci-runs-unit-tests",quality.is_file() and re.search(r"^ +run: npm test *$",read(quality),re.M) is not None,"Quality checks runs npm test (build + tests/*.test.cjs)")
    return items

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,req,fp,code,msg,headers,newurl):
        raise urllib.error.HTTPError(req.full_url,code,"Redirect refused",headers,fp)

def loopback_opener():
    return urllib.request.build_opener(urllib.request.ProxyHandler({}), NoRedirect())

def synthetic_env(parent,port):
    env={k:parent[k] for k in ("PATH","LANG","LC_ALL","SystemRoot","WINDIR","TEMP","TMP","TMPDIR") if k in parent}
    env["PORT"]=str(port)
    env["DR_ADMIN_LIVE_SECRET"]=secrets.token_urlsafe(32)
    return env

def ready_marker(log_path,proc,port):
    return proc.poll() is None and f"Local QA preview on http://127.0.0.1:{port}" in log_path.read_text(encoding="utf-8",errors="replace")

def startup(root=ROOT):
    """Bounded loopback, synthetic server only; never passes host credentials."""
    routes={"/":'class="classic-gallery"',"/catalog/":"/catalog/style.css?v=",
            "/schwaketenbad/?view=app":'data-dr-finish="schwak"',"/bodensee-therme/?view=app":'data-dr-finish="therme"',
            "/belegungsplan/?view=app":'data-dr-finish="plan"',"/the-salon/app/":'data-dr-finish="salon"',
            "/freshbites/app/":'data-dr-finish="fresh"',"/dance4you/app/":'data-dr-finish="dance"'}
    revisions={}
    for route in routes:
        directory=route.split("?",1)[0].strip("/")
        original=Path(root)/"dist"/directory/"index.html"
        text=read(original)
        if route=="/":pattern=r"campaign/plan\.webp\?v=[^\"' ]+"
        elif route=="/catalog/":pattern=r"/catalog/style\.css\?v=[^\"' ]+"
        else:pattern=r"dr-native-foundation\.css\?v=[^\"' ]+"
        found=re.search(pattern,text)
        if not found:return [{"id":x,"status":"FAIL"} for x in routes]
        revisions[route]=found.group(0)
    with socket.socket() as sock:
        sock.bind(("127.0.0.1",0));port=sock.getsockname()[1]
    result=[];opener=loopback_opener()
    with tempfile.TemporaryDirectory() as work:
        log_path=Path(work)/"startup.log"
        with log_path.open("wb") as logs:
            proc=subprocess.Popen(["node","scripts/dev-server.mjs"],cwd=root,env=synthetic_env(os.environ,port),stdout=logs,stderr=logs)
            try:
                deadline=time.monotonic()+12
                ready=False
                while time.monotonic()<deadline and proc.poll() is None:
                    if ready_marker(log_path,proc,port):
                        ready=True;break
                    time.sleep(.12)
                if not ready:
                    return [{"id":route,"status":"FAIL"} for route in routes]
                for route,unique in routes.items():
                    ok=False
                    try:
                        if proc.poll() is None:
                            expected=f"http://127.0.0.1:{port}"+route
                            with opener.open(expected,timeout=2) as res:
                                body=res.read(512000).decode("utf-8",errors="replace")
                                version=revisions[route] in body
                                ok=res.status==200 and res.geturl()==expected and unique in body and version and proc.poll() is None
                    except (OSError,urllib.error.URLError):pass
                    result.append({"id":route,"status":"PASS" if ok else "FAIL"})
                if proc.poll() is not None:
                    return [{"id":route,"status":"FAIL"} for route in routes]
            finally:
                if proc.poll() is None:
                    proc.terminate()
                    try:proc.wait(timeout=4)
                    except subprocess.TimeoutExpired:proc.kill();proc.wait()
    return result

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--startup",action="store_true",help="also run isolated loopback smoke")
    parser.add_argument("--json",action="store_true",help="emit JSON results")
    args=parser.parse_args();rows=run_checks()
    live=startup() if args.startup else []
    result={"scope":"local deterministic compatibility; vendor scanner and external agent runtime NOT RUN","checks":rows,"startup":live if args.startup else "NOT RUN","passed":sum(x["status"]=="PASS" for x in rows+live),"total":len(rows+live)}
    print(json.dumps(result,ensure_ascii=True) if args.json else "D | R COMPATIBILITY "+json.dumps(result,ensure_ascii=True))
    return 0 if result["passed"]==result["total"] else 1
if __name__=="__main__":sys.exit(main())
