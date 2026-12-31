"""Synthetic, offline acceptance-to-evidence trace tests."""
import copy
import importlib.util
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

TOOL=Path(__file__).resolve().parents[1]/"tools/check_spec_trace.py"
spec=importlib.util.spec_from_file_location("check_spec_trace", TOOL)
mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
BASE="a"*40
HEAD="b"*40
WORKER_HEAD="c"*40

def fixtures():
    requirements={"requirements":[{"id":"AC-01","scope":["dist/pools"],"contractTests":[{"id":"CT-01","command":"node --test tests/pool.test.cjs"},{"id":"CT-02","command":"node --test tests/pool-edge.test.cjs"}]},{"id":"AC-02","scope":["tests"],"contractTests":[{"id":"CT-03","command":"node --test tests/pool-contract.test.cjs"}]}]}
    tasks=[]
    for id,scope,path in [("pool","dist/pools","dist/pools/engine.js"),("test","tests","tests/pool.test.cjs")]:
        tasks.append({"id":id,"kind":"worker","owner":"dev-"+id,"base":BASE,"dependsOn":[],"writePaths":[scope],"status":"verified","retries":0,"dependencyHeads":{},"handoff":{"base":BASE,"head":WORKER_HEAD,"verdict":"PASS","evidence":"worker handoff fixture","changedPaths":[path]}})
    plan={"base":BASE,"tasks":tasks}
    def test(id):return {"id":id,"head":HEAD,"status":"PASS","exitCode":0,"command":next(q["command"] for r in requirements["requirements"] for q in r["contractTests"] if q["id"]==id),"evidence":"contract result fixture"}
    trace={"base":BASE,"head":HEAD,"links":[{"requirementId":"AC-01","taskIds":["pool"],"tests":[test("CT-01"),test("CT-02")]},{"requirementId":"AC-02","taskIds":["test"],"tests":[test("CT-03")]}]}
    return requirements,plan,trace

class SpecTrace(unittest.TestCase):
    def check(self,r,p,t,base=BASE,head=HEAD):return mod.validate(r,p,t,base,head)
    def err(self,r,p,t,code):self.assertIn(code,self.check(r,p,t)["errors"])
    def test_complete(self):
        r,p,t=fixtures();out=self.check(r,p,t);self.assertEqual(out["status"],"STRUCTURE_COMPLETE");self.assertEqual(out["counts"],{"requirements":2,"tasks":2,"contractTests":3});self.assertFalse(out["releaseApproval"])
    def test_expected_base_and_head(self):
        r,p,t=fixtures();self.assertIn("REVISION",self.check(r,p,t,base=WORKER_HEAD)["errors"]);self.assertIn("REVISION",self.check(r,p,t,head=WORKER_HEAD)["errors"])
    def test_missing_requirement(self):
        r,p,t=fixtures();t["links"].pop();self.err(r,p,t,"MISSING_REQUIREMENT:AC-02")
    def test_unknown_requirement(self):
        r,p,t=fixtures();t["links"][1]["requirementId"]="AC-03";self.err(r,p,t,"UNKNOWN_REQUIREMENT:AC-03")
    def test_duplicate_requirement_catalog(self):
        r,p,t=fixtures();r["requirements"].append(copy.deepcopy(r["requirements"][0]));self.err(r,p,t,"DUPLICATE_REQUIREMENT:AC-01")
    def test_duplicate_trace_link(self):
        r,p,t=fixtures();t["links"].append(copy.deepcopy(t["links"][0]));self.err(r,p,t,"DUPLICATE_LINK:AC-01")
    def test_duplicate_required_contract_ids(self):
        r,p,t=fixtures();r["requirements"][0]["contractTests"].append(copy.deepcopy(r["requirements"][0]["contractTests"][0]));self.err(r,p,t,"REQUIREMENT_TESTS:AC-01")
    def test_duplicate_evidence(self):
        r,p,t=fixtures();t["links"][0]["tests"].append(copy.deepcopy(t["links"][0]["tests"][0]));self.err(r,p,t,"DUPLICATE_TEST:AC-01:CT-01")
    def test_missing_contract(self):
        r,p,t=fixtures();t["links"][0]["tests"].pop();self.err(r,p,t,"MISSING_TEST:AC-01:CT-02")
    def test_swapped_or_extra_contract(self):
        r,p,t=fixtures();t["links"][0]["tests"][0]["id"]="CT-03";self.err(r,p,t,"UNKNOWN_TEST:AC-01:CT-03")
    def test_not_run_and_fail_do_not_pass(self):
        for status in ("NOT RUN","FAIL","PENDING"):
            r,p,t=fixtures();t["links"][0]["tests"][0]["status"]=status;self.err(r,p,t,"TEST_STATUS:AC-01:CT-01")
    def test_exact_head_test_not_worker_head(self):
        r,p,t=fixtures();t["links"][0]["tests"][0]["head"]=WORKER_HEAD;self.err(r,p,t,"TEST_HEAD:AC-01:CT-01")
    def test_nonzero_or_boolean_exit_code(self):
        for code in (1,True,None):
            r,p,t=fixtures();t["links"][0]["tests"][0]["exitCode"]=code;self.err(r,p,t,"TEST_EXIT:AC-01:CT-01")
    def test_wrong_contract_command(self):
        r,p,t=fixtures();t["links"][0]["tests"][0]["command"]="node --test tests/unrelated.test.cjs";self.err(r,p,t,"TEST_COMMAND:AC-01:CT-01")
    def test_bmad_acceptance_identifier(self):
        r,p,t=fixtures();r["requirements"][0]["id"]="AC-001";t["links"][0]["requirementId"]="AC-001";self.assertEqual(self.check(r,p,t)["status"],"STRUCTURE_COMPLETE")
    def test_missing_evidence(self):
        r,p,t=fixtures();t["links"][0]["tests"][0]["evidence"]="  ";self.err(r,p,t,"TEST_EVIDENCE:AC-01:CT-01")
    def test_unknown_task(self):
        r,p,t=fixtures();t["links"][0]["taskIds"]=["missing"];self.err(r,p,t,"UNKNOWN_TASK:AC-01:missing")
    def test_duplicate_task_link(self):
        r,p,t=fixtures();t["links"][0]["taskIds"]=["pool","pool"];self.err(r,p,t,"LINK_TASKS:AC-01")
    def test_plan_must_be_valid(self):
        r,p,t=fixtures();p["tasks"][0]["handoff"]["changedPaths"]=["README.md"];self.err(r,p,t,"TASK_PLAN_INVALID")
    def test_unverified_worker(self):
        r,p,t=fixtures();p["tasks"][0]["status"]="blocked";del p["tasks"][0]["handoff"];self.err(r,p,t,"TASK_NOT_VERIFIED:pool")
    def test_blocked_worker_null_handoff_fails_closed(self):
        r,p,t=fixtures();p["tasks"][0].update(status="blocked",handoff=None);self.err(r,p,t,"TASK_NOT_VERIFIED:pool")
    def test_changed_workers_cannot_report_base_as_candidate(self):
        r,p,t=fixtures();t["head"]=BASE
        for row in t["links"]:
            for test in row["tests"]:test["head"]=BASE
        self.assertIn("REVISION_CHANGED_TASKS",self.check(r,p,t,head=BASE)["errors"])
    def test_unmapped_worker(self):
        r,p,t=fixtures();p["tasks"].append(copy.deepcopy(p["tasks"][1]));p["tasks"][2].update(id="spare",owner="spare-owner",writePaths=["docs"]);p["tasks"][2]["handoff"]["changedPaths"]=["docs/a.md"];self.err(r,p,t,"UNMAPPED_TASK:spare")
    def test_task_scope_overreach(self):
        r,p,t=fixtures();p["tasks"][0]["writePaths"]=["dist"];self.err(r,p,t,"TASK_SCOPE:pool")
    def test_requirement_unrelated_task(self):
        r,p,t=fixtures();t["links"][0]["taskIds"].append("test");self.err(r,p,t,"UNRELATED_TASK:AC-01:test")
    def test_many_requirements_one_worker(self):
        r,p,t=fixtures();p["tasks"].pop();p["tasks"][0]["writePaths"].append("tests");p["tasks"][0]["handoff"]["changedPaths"].append("tests/pool.test.cjs");t["links"][1]["taskIds"]=["pool"];self.assertEqual(self.check(r,p,t)["status"],"STRUCTURE_COMPLETE")
    def test_case_sensitive_scope(self):
        r,p,t=fixtures();r["requirements"][0]["scope"]=["DIST/pools"];self.err(r,p,t,"TASK_SCOPE:pool")
    def test_unsafe_requirement_path(self):
        r,p,t=fixtures();r["requirements"][0]["scope"]=["../dist"];self.err(r,p,t,"REQUIREMENT_SCOPE:AC-01")
    def test_pending_independent_review_blocks(self):
        r,p,t=fixtures();p["tasks"].append({"id":"review","kind":"verifier","owner":"qa","base":BASE,"dependsOn":["pool"],"writePaths":[],"verifies":"pool","status":"queued","retries":0,"dependencyHeads":{}});self.err(r,p,t,"TASK_NOT_VERIFIED:review")
    def test_invalid_shapes_fail(self):
        r,p,t=fixtures();self.assertEqual(self.check([],p,t)["status"],"BLOCKED");self.assertEqual(self.check(r,p,None)["status"],"BLOCKED");self.assertEqual(self.check(r,[],t)["status"],"BLOCKED")
    def test_cli_and_duplicate_json_key(self):
        r,p,t=fixtures()
        with tempfile.TemporaryDirectory() as td:
            fs=[Path(td)/x for x in ("requirements.json","plan.json","trace.json")]
            for f,obj in zip(fs,(r,p,t)):f.write_text(json.dumps(obj))
            args=[sys.executable,str(TOOL),str(fs[2]),"--requirements",str(fs[0]),"--plan",str(fs[1]),"--base",BASE,"--head",HEAD]
            out=subprocess.run(args,capture_output=True,text=True,check=True);self.assertEqual(json.loads(out.stdout)["status"],"STRUCTURE_COMPLETE")
            fs[2].write_text('{"base":"'+BASE+'","base":"'+BASE+'","head":"'+HEAD+'","links":[]}');out=subprocess.run(args,capture_output=True,text=True);self.assertNotEqual(out.returncode,0);self.assertEqual(json.loads(out.stdout)["errors"],["INVALID_INPUT"])

if __name__=="__main__":unittest.main()
