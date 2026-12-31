import importlib.util
import json
from pathlib import Path
import shutil
import tempfile
import unittest
from urllib.error import HTTPError

ROOT=Path(__file__).resolve().parents[2]
spec=importlib.util.spec_from_file_location("check_compatibility",ROOT/"engineering-team/tools/check_compatibility.py")
mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)

class Compatibility(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory()
        self.root=Path(self.temp.name)
        for folder in (".codex/agents",".agents/skills",".claude",".github/workflows","drizzle","engineering-team"):
            shutil.copytree(ROOT/folder,self.root/folder,ignore=shutil.ignore_patterns("__pycache__"))
        for rel in ["README.md","AGENTS.md","CLAUDE.md","package.json","scripts/dev-server.mjs","scripts/build-admin.mjs","scripts/eval-engine.cjs","tests/case-shell.test.cjs","docs/superpowers-six-case-workflow.md"]:
            f=self.root/rel;f.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(ROOT/rel,f)
    def tearDown(self):self.temp.cleanup()
    def failed(self):return {r["id"] for r in mod.run_checks(self.root) if r["status"]!="PASS"}
    def test_exact_snapshot(self):self.assertEqual(self.failed(),set())
    def test_mirror_drift(self):
        f=self.root/".claude/skills/engineering-delivery/SKILL.md";f.write_text(f.read_text()+"\nChanged\n")
        self.assertIn("skill-mirror-parity",self.failed())
    def test_role_permissions(self):
        f=self.root/".claude/agents/engineering-security-reviewer.md";f.write_text(f.read_text().replace("Read, Grep, Glob","Read, Write, Bash"))
        self.assertIn("claude-readonly-mirrors",self.failed())
    def test_web_kit_permission_drift(self):
        f=self.root/".claude/agents/architect.md";f.write_text(f.read_text().replace("Read, Grep, Glob","Read, Grep, Glob, Bash"))
        self.assertIn("web-kit-agents",self.failed())
    def test_unlisted_agent(self):
        shutil.copy2(self.root/".claude/agents/planner.md",self.root/".claude/agents/extra.md")
        self.assertIn("claude-readonly-mirrors",self.failed())
    def test_unlisted_skill(self):
        for root in [".agents/skills",".claude/skills"]:
            shutil.copytree(self.root/root/"seo",self.root/root/"extra")
        self.assertIn("skill-mirror-parity",self.failed())
    def test_cold_test_missing_pretest(self):
        f=self.root/"package.json";d=json.loads(f.read_text());del d["scripts"]["pretest"];f.write_text(json.dumps(d))
        self.assertIn("cold-test-contract",self.failed())
    def test_obsolete_pin(self):
        f=self.root/"README.md";f.write_text(f.read_text()+"\nUse PIN 0000\n")
        self.assertIn("docs-release-scope",self.failed())
    def test_migration_gap(self):
        next((self.root/"drizzle").glob("0003*")).unlink();self.assertIn("docs-migration-sequence",self.failed())
    def test_unpinned_action(self):
        f=self.root/".github/workflows/quality.yml";s=f.read_text();f.write_text(s.replace("actions/checkout@11d5960a326750d5838078e36cf38b85af677262","actions/checkout@main"))
        self.assertIn("ci-permissions-and-pins",self.failed())
    def test_ci_without_unit_tests(self):
        f=self.root/".github/workflows/quality.yml";original=f.read_text()
        for broken in [original.replace("        run: npm test\n",""),original.replace("run: npm test","run: echo npm test"),original.replace("run: npm test","# run: npm test")]:
            f.write_text(broken);self.assertIn("ci-runs-unit-tests",self.failed())
        f.write_text(original)
    def test_provider_escalation(self):
        f=self.root/"engineering-team/TEAM-FLOW.json";d=json.loads(f.read_text());d["policy"]["externalProviderExecution"]=True;f.write_text(json.dumps(d))
        self.assertIn("no-autonomous-provider-expansion",self.failed())
    def test_malformed_skill(self):
        for root in [".agents/skills",".claude/skills"]:
            f=self.root/root/"engineering-delivery/SKILL.md";f.write_text("---\nname: engineering-delivery\n")
        self.assertIn("skill-discovery",self.failed())
    def test_duplicate_claude_tools(self):
        f=self.root/".claude/agents/engineering-security-reviewer.md";f.write_text(f.read_text().replace("tools: Read","tools: Write, Bash\ntools: Read"))
        self.assertIn("claude-readonly-mirrors",self.failed())
    def test_ci_write_permissions(self):
        f=self.root/".github/workflows/quality.yml";f.write_text(f.read_text().replace("contents: read","contents: read\n  issues: write"))
        self.assertIn("ci-permissions-and-pins",self.failed())
    def test_quoted_ci_write_permissions(self):
        f=self.root/".github/workflows/quality.yml";original=f.read_text()
        for row in ['issues: "write"', '"issues": write', "'issues': 'write'"]:
            f.write_text(original.replace("contents: read","contents: read\n  "+row))
            self.assertIn("ci-permissions-and-pins",self.failed())
        f.write_text(original)
    def test_safe_env(self):
        env=mod.synthetic_env({"PATH":"/usr/bin","NODE_OPTIONS":"--require bad.js","OPENAI_API_KEY":"synthetic","HTTPS_PROXY":"synthetic","GH_TOKEN":"synthetic"},1234)
        self.assertEqual(set(env),{"PATH","PORT","DR_ADMIN_LIVE_SECRET"})
    def test_never_ready_or_exited_child(self):
        class Proc:
            def __init__(self,status):self.status=status
            def poll(self):return self.status
        f=self.root/"startup.log";f.write_text("not ready")
        self.assertFalse(mod.ready_marker(f,Proc(None),1234))
        f.write_text("Local QA preview on http://127.0.0.1:1234")
        self.assertFalse(mod.ready_marker(f,Proc(1),1234))
        self.assertTrue(mod.ready_marker(f,Proc(None),1234))
    def test_redirect_refused(self):
        with self.assertRaises(HTTPError):mod.NoRedirect().redirect_request(mod.urllib.request.Request("http://127.0.0.1/"),None,302,"redirect",{},"https://outside.invalid")
    def test_source_policy(self):
        f=self.root/"engineering-team/STACK6-SOURCES.json";d=json.loads(f.read_text());d["policy"]["autoMergeOrDeploy"]=True;f.write_text(json.dumps(d))
        self.assertIn("two-source-provenance",self.failed())
    def test_stack9_runtime_not_allowed(self):
        f=self.root/"engineering-team/STACK9-SOURCES.json"
        if f.exists():
            d=json.loads(f.read_text());d["policy"]["externalProviderExecution"]=True;f.write_text(json.dumps(d))
        self.assertIn("three-source-provenance",self.failed())
    def test_stack9_misrouted_tool(self):
        f=self.root/"engineering-team/TEAM-FLOW.json"
        d=json.loads(f.read_text())
        for row in d["toolRoutes"]:
            if row["tool"]=="Orchestrate":row["route"]="existing"
        f.write_text(json.dumps(d))
        self.assertIn("three-source-provenance",self.failed())
    def test_stack9_missing_source(self):
        f=self.root/"engineering-team/STACK9-SOURCES.json"
        if f.exists():f.unlink()
        self.assertIn("three-source-provenance",self.failed())
    def test_stack15_missing_method(self):
        f=self.root/"engineering-team/STACK15-SOURCES.json"
        if f.exists():
            d=json.loads(f.read_text());d["sources"].pop();f.write_text(json.dumps(d))
        self.assertIn("seven-stack-provenance",self.failed())
    def test_stack15_paid_runtime(self):
        f=self.root/"engineering-team/STACK15-SOURCES.json"
        if f.exists():
            d=json.loads(f.read_text());d["policy"]["paidOverage"]=True;f.write_text(json.dumps(d))
        self.assertIn("seven-stack-provenance",self.failed())
    def test_stack15_misrouted_sdk(self):
        f=self.root/"engineering-team/TEAM-FLOW.json"
        d=json.loads(f.read_text())
        for row in d["toolRoutes"]:
            if row["tool"]=="OpenHands SDK":row["route"]="existing"
        f.write_text(json.dumps(d))
        self.assertIn("seven-stack-provenance",self.failed())
    def test_stack15_missing_existing_reference(self):
        f=self.root/"engineering-team/PROVENANCE.json"
        f.unlink()
        self.assertIn("seven-stack-provenance",self.failed())
    def test_missing_entrypoint(self):
        (self.root/"scripts/dev-server.mjs").unlink();self.assertIn("entrypoints-exist",self.failed())

if __name__=="__main__":unittest.main()
