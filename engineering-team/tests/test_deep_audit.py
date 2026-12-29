import copy
import importlib.util
from pathlib import Path
import unittest
p=Path(__file__).resolve().parents[1]/"tools/check_deep_audit.py"
spec=importlib.util.spec_from_file_location("check_deep_audit",p);mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
HEAD="1"*40;BASE="0"*40;PATHS=["admin-worker/worker.js","README.md"]
def valid():
    return {"head":HEAD,"base":BASE,"changedPaths":PATHS[:],"author":"implementation-owner","findings":[],"checks":[{"axis":x,"head":HEAD,"status":"PASS","evidence":"synthetic fixture only","reviewer":"security-reviewer" if x!="maintainability" else "architecture-reviewer"} for x in mod.required(PATHS)]}
class DeepAudit(unittest.TestCase):
    def result(self,r):return mod.validate(r,BASE,HEAD,PATHS)
    def test_scope_and_axes(self):
        self.assertEqual(mod.required(PATHS),{"correctness","maintainability","atomicity","gate_leakage","devex"})
        self.assertEqual(mod.required(["engineering-team/wiki/index.md"]),{"correctness","maintainability"})
    def test_valid_is_not_release_approval(self):
        r=self.result(valid());self.assertEqual(r["status"],"STRUCTURE_COMPLETE");self.assertFalse(r["release_approval"])
    def test_missing_gate(self):
        r=valid();r["checks"]=[x for x in r["checks"] if x["axis"]!="gate_leakage"];self.assertIn("NOT_VERIFIED:gate_leakage",self.result(r)["errors"])
    def test_stale_atomicity(self):
        r=valid();next(x for x in r["checks"] if x["axis"]=="atomicity")["head"]=BASE;self.assertIn("NOT_VERIFIED:atomicity",self.result(r)["errors"])
    def test_scope_missing(self):
        r=valid();r["changedPaths"]=["README.md"];self.assertIn("SCOPE",self.result(r)["errors"])
    def test_same_reviewer(self):
        r=valid();next(x for x in r["checks"] if x["axis"]=="maintainability")["reviewer"]="security-reviewer";self.assertIn("REVIEWER_SEPARATION",self.result(r)["errors"])
    def test_author_cannot_review(self):
        r=valid();r["author"]="security-reviewer";self.assertIn("REVIEWER_SEPARATION",self.result(r)["errors"])
    def test_p1_deferral_blocks(self):
        r=valid();r["findings"]=[{"severity":"P1","state":"DEFERRED","head":HEAD,"evidence":"fixture","deferral":"later"}];self.assertIn("UNRESOLVED_CRITICAL",self.result(r)["errors"])
    def test_p2_deferral_needs_reason(self):
        r=valid();r["findings"]=[{"severity":"P2","state":"DEFERRED","head":HEAD,"evidence":"fixture"}];self.assertIn("UNRESOLVED_FINDING",self.result(r)["errors"])
    def test_wrong_base(self):
        r=valid();r["base"]="a"*40;self.assertIn("REVISION",self.result(r)["errors"])
    def test_reviewer_whitespace_cannot_duplicate(self):
        r=valid();next(x for x in r["checks"] if x["axis"]=="maintainability")["reviewer"]=" SECURITY-REVIEWER ";self.assertIn("REVIEWER_SEPARATION",self.result(r)["errors"])
    def test_stale_fixed_finding(self):
        r=valid();r["findings"]=[{"severity":"P0","state":"FIXED","head":BASE,"evidence":"old fix"}];self.assertIn("STALE_FINDING",self.result(r)["errors"])
    def test_deferral_type_and_authorization(self):
        r=valid();r["findings"]=[{"severity":"P2","state":"DEFERRED","head":HEAD,"evidence":"fixture","deferral":True,"deferral_authorized":True}];self.assertIn("UNRESOLVED_FINDING",self.result(r)["errors"])
        r["findings"][0]["deferral"]="bounded defer";r["findings"][0]["deferral_authorized"]=False;self.assertIn("UNRESOLVED_FINDING",self.result(r)["errors"])
    def test_extra_affected_paths(self):
        self.assertIn("devex",mod.required([".env.example"]))
        self.assertIn("atomicity",mod.required(["dist/freshbites/fresh.js"]))
    def test_no_evidence_no_pass(self):
        r=valid();next(x for x in r["checks"] if x["axis"]=="correctness")["evidence"]="";self.assertIn("NOT_VERIFIED:correctness",self.result(r)["errors"])
if __name__=="__main__":unittest.main()
