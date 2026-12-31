"""Offline task graph tests; fixtures never spawn workers or access the network."""
import copy
import importlib.util
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

TOOL=Path(__file__).resolve().parents[1]/"tools/check_task_plan.py"
spec=importlib.util.spec_from_file_location("check_task_plan", TOOL)
mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
BASE="a"*40
HEAD="b"*40
HEAD2="c"*40

def task(id,owner,paths,deps=(),kind="worker",verifies=None):
    row={"id":id,"kind":kind,"owner":owner,"base":BASE,"dependsOn":list(deps),"writePaths":list(paths),"status":"queued","retries":0,"dependencyHeads":{}}
    if verifies is not None: row["verifies"]=verifies
    return row

def plan():
    return {"base":BASE,"tasks":[task("pool","dev-pool",["dist/pools"]),task("salon","dev-salon",["dist/the-salon"]),task("review-pool","qa-pool",[],["pool"],"verifier","pool")]}

def completed(row,head=HEAD,paths=("dist/pools/engine.js",),deps=None):
    row.update(status="verified",dependencyHeads=deps or {},handoff={"base":BASE,"head":head,"verdict":"PASS","evidence":"fixture test evidence","changedPaths":list(paths)})

class TaskPlan(unittest.TestCase):
    def run_plan(self,p): return mod.validate(p,BASE)
    def error(self,p,code):self.assertIn(code,self.run_plan(p)["errors"])
    def test_independent_ready(self):
        r=self.run_plan(plan());self.assertEqual(r["status"],"VALID");self.assertEqual(r["ready"],["pool","salon"]);self.assertEqual(r["waiting"],["review-pool"]);self.assertFalse(r["releaseApproval"])
    def test_base_authority(self):
        self.assertIn("BASE",mod.validate(plan(),HEAD)["errors"])
        p=plan();p["tasks"][0]["base"]=HEAD;self.error(p,"TASK_BASE:pool")
    def test_duplicate_task(self):
        p=plan();p["tasks"].append(copy.deepcopy(p["tasks"][0]));self.error(p,"DUPLICATE_TASK:pool")
    def test_missing_dependency(self):
        p=plan();p["tasks"][0]["dependsOn"]=["missing"];self.error(p,"UNKNOWN_DEPENDENCY:pool")
    def test_cycle(self):
        p=plan();p["tasks"][0]["dependsOn"]=["review-pool"];self.error(p,"CYCLE")
    def test_prefix_overlap(self):
        p=plan();p["tasks"][1]["writePaths"]=["dist/pools/engine.js"];self.error(p,"OVERLAP:pool:salon")
    def test_same_file_overlap(self):
        p=plan();p["tasks"][1]["writePaths"]=["dist/pools"];self.error(p,"OVERLAP:pool:salon")
    def test_ordered_overlap(self):
        p=plan();p["tasks"][1]["writePaths"]=["dist/pools/engine.js"];p["tasks"][1]["dependsOn"]=["pool"];self.assertEqual(self.run_plan(p)["ready"],["pool"])
    def test_component_prefix_is_not_overlap(self):
        p=plan();p["tasks"][1]["writePaths"]=["dist/pools-assets"];self.assertEqual(self.run_plan(p)["status"],"VALID")
    def test_unsafe_path(self):
        for path in ("../secret","/tmp/file","C:/file","dist\\file","dist//file","dist/./file","dist/../file","dist/file/","dist/*.js",".git/config","dist/abc.","dist/abc\n"):
            with self.subTest(path=path):
                p=plan();p["tasks"][0]["writePaths"]=[path];self.error(p,"WRITE_PATHS:pool")
    def test_verifier_readonly(self):
        p=plan();p["tasks"][2]["writePaths"]=["dist/review.md"];self.error(p,"VERIFIER_WRITES:review-pool")
    def test_self_review_rejected(self):
        p=plan();p["tasks"][2]["owner"]="dev-pool";self.error(p,"VERIFIER_OWNER:review-pool")
    def test_verifier_needs_worker_target(self):
        p=plan();p["tasks"][2]["verifies"]="salon";self.error(p,"VERIFIER_TARGET:review-pool")
    def test_verified_dependency_ready(self):
        p=plan();completed(p["tasks"][0]);r=self.run_plan(p);self.assertEqual(r["ready"],["salon","review-pool"]);self.assertEqual(r["waiting"],[])
    def test_blocked_dependency_not_ready(self):
        p=plan();p["tasks"][0]["status"]="blocked";r=self.run_plan(p);self.assertEqual(r["ready"],["salon"]);self.assertEqual(r["blocked"],["pool","review-pool"])
    def test_cannot_start_before_dependency(self):
        p=plan();p["tasks"][2]["status"]="working";self.error(p,"DEPENDENCY_NOT_VERIFIED:review-pool")
    def test_handoff_outside_scope(self):
        p=plan();completed(p["tasks"][0],paths=["dist/the-salon/index.html"]);self.error(p,"HANDOFF_SCOPE:pool")
    def test_handoff_stale_base_or_missing_head(self):
        p=plan();completed(p["tasks"][0]);p["tasks"][0]["handoff"]["base"]=HEAD2;self.error(p,"HANDOFF:pool")
        p["tasks"][0]["handoff"]["head"]="b";self.error(p,"HANDOFF:pool")
    def test_unverified_handoff_not_accepted(self):
        p=plan();completed(p["tasks"][0]);p["tasks"][0]["handoff"]["verdict"]="NOT RUN";self.error(p,"HANDOFF:pool");self.assertEqual(self.run_plan(p)["ready"],[])
    def test_verifier_exact_upstream_head(self):
        p=plan();completed(p["tasks"][0]);completed(p["tasks"][2],head=HEAD2,paths=[],deps={"pool":HEAD});self.error(p,"VERIFIER_HEAD:review-pool")
        p["tasks"][2]["handoff"]["head"]=HEAD;self.assertEqual(self.run_plan(p)["status"],"VALID")
    def test_stale_dependency_head(self):
        p=plan();completed(p["tasks"][0]);p["tasks"][2].update(status="working",dependencyHeads={"pool":HEAD2});self.error(p,"DEPENDENCY_HEADS:review-pool")
    def test_retry_limit(self):
        p=plan();p["tasks"][0]["retries"]=3;self.error(p,"RETRIES:pool")
        for v in [True,-1,1.5]:
            p["tasks"][0]["retries"]=v;self.error(p,"RETRIES:pool")
    def test_invalid_input_fails_closed(self):
        for p in (None,[],{"base":BASE,"tasks":[]},{"base":BASE,"tasks":[[]]}):
            r=self.run_plan(p);self.assertEqual(r["status"],"INVALID");self.assertEqual(r["ready"],[])
    def test_worker_revision_matches_changed_paths(self):
        p=plan();completed(p["tasks"][0],head=BASE);self.error(p,"HANDOFF_REVISION:pool")
        p=plan();completed(p["tasks"][0],paths=[]);self.error(p,"HANDOFF_REVISION:pool")
        p=plan();completed(p["tasks"][0],head=BASE,paths=[]);self.assertEqual(self.run_plan(p)["status"],"VALID")
    def test_blocked_verifier_stale_handoff(self):
        p=plan();completed(p["tasks"][0]);completed(p["tasks"][2],head=HEAD2,paths=[],deps={"pool":HEAD});p["tasks"][2]["status"]="blocked";p["tasks"][2]["handoff"]["verdict"]="CHANGES REQUIRED";self.error(p,"VERIFIER_HEAD:review-pool")
    def test_case_only_scope_collision(self):
        p=plan();p["tasks"][1]["writePaths"]=["DIST/POOLS/engine.js"];self.error(p,"OVERLAP:pool:salon")
    def test_duplicate_json_key(self):
        with tempfile.TemporaryDirectory() as td:
            f=Path(td)/"plan.json";f.write_text('{"base":"'+BASE+'","base":"'+BASE+'","tasks":[]}')
            out=subprocess.run([sys.executable,str(TOOL),str(f),"--base",BASE],capture_output=True,text=True);self.assertNotEqual(out.returncode,0);self.assertEqual(json.loads(out.stdout)["errors"],["INVALID_INPUT"])
    def test_review_gated_worker_waits_for_exact_verifier(self):
        p=plan();p["tasks"].append(task("next","dev-next",["dist/pools/engine.js"],["review-pool"]))
        completed(p["tasks"][0]);self.assertEqual(self.run_plan(p)["ready"],["salon","review-pool"])
        completed(p["tasks"][2],paths=[],deps={"pool":HEAD});self.assertEqual(self.run_plan(p)["ready"],["salon","next"])
    def test_blocked_transitive_dependency(self):
        p=plan();p["tasks"][0]["status"]="blocked";p["tasks"].append(task("next","dev-next",["dist/pools/engine.js"],["review-pool"]))
        r=self.run_plan(p);self.assertEqual(r["ready"],["salon"]);self.assertEqual(r["blocked"],["pool","review-pool","next"])
    def test_cli_good_bad(self):
        with tempfile.TemporaryDirectory() as td:
            f=Path(td)/"plan.json";f.write_text(json.dumps(plan()))
            out=subprocess.run([sys.executable,str(TOOL),str(f),"--base",BASE],capture_output=True,text=True,check=True);self.assertEqual(json.loads(out.stdout)["ready"],["pool","salon"])
            f.write_text('{');out=subprocess.run([sys.executable,str(TOOL),str(f),"--base",BASE],capture_output=True,text=True);self.assertNotEqual(out.returncode,0);self.assertEqual(json.loads(out.stdout)["status"],"INVALID")

if __name__=="__main__":unittest.main()
