import copy
import importlib.util
import json
from pathlib import Path
import unittest

ROOT=Path(__file__).resolve().parents[2]
spec=importlib.util.spec_from_file_location("check_stack4",ROOT/"engineering-team/tools/check_stack4.py")
mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
TEAM=ROOT/"engineering-team"
MANIFEST=json.loads((TEAM/"STACK4-SOURCES.json").read_text())
CLAIMS=json.loads((TEAM/"wiki/claims.json").read_text())
REGISTRY=json.loads((TEAM/"TOOL-REGISTRY.json").read_text())
FLOW=json.loads((TEAM/"TEAM-FLOW.json").read_text())

class StackFour(unittest.TestCase):
    def test_exact_repo(self): self.assertEqual(mod.validate(),[])
    def test_missing_source(self):
        m=copy.deepcopy(MANIFEST);m["sources"].pop();self.assertIn("SOURCE_SET",mod.validate(manifest=m))
    def test_duplicate_claim(self):
        c=copy.deepcopy(CLAIMS);c["claims"].append(c["claims"][0]);self.assertIn("CLAIM_DUPLICATE",mod.validate(claims=c))
    def test_stale_head(self):
        c=copy.deepcopy(CLAIMS);c["claims"][0]["ref"]="0"*40;self.assertIn("CLAIM_PIN",mod.validate(claims=c))
    def test_dangling_evidence(self):
        c=copy.deepcopy(CLAIMS);c["claims"][0]["evidence"]="../STACK4-WORKFLOW.md";self.assertIn("CLAIM_EVIDENCE",mod.validate(claims=c))
    def test_private_material_never_printed(self):
        c=copy.deepcopy(CLAIMS);c["claims"][0]["fact"]="sk-or-v1-"+"x"*20;errs=mod.validate(claims=c)
        self.assertIn("PRIVATE_CONTENT",errs);self.assertNotIn("x"*20,str(errs))
    def test_mode_cannot_claim_runtime(self):
        r=copy.deepcopy(REGISTRY);next(x for x in r["tools"] if x["name"]=="gstack")["mode"]="active"
        self.assertIn("SOURCE_MODE",mod.validate(registry=r))
    def test_no_paid_provider(self):
        m=copy.deepcopy(MANIFEST);m["policy"]["paidOverage"]=True
        self.assertIn("SOURCE_POLICY",mod.validate(manifest=m))
    def test_exact_policy_keys(self):
        m=copy.deepcopy(MANIFEST);m["policy"].pop("externalProviderExecution");m["policy"]["unrelated"]=False
        self.assertIn("SOURCE_POLICY",mod.validate(manifest=m))
    def test_unknown_claim_metadata_not_allowed(self):
        c=copy.deepcopy(CLAIMS);c["claims"][0]["extra"]="https://drive.google.com/private-example"
        errs=mod.validate(claims=c);self.assertIn("CLAIM_SCHEMA",errs);self.assertIn("PRIVATE_CONTENT",errs)
        self.assertNotIn("private-example",str(errs))
    def test_role_routing(self):
        f=copy.deepcopy(FLOW);next(x for x in f["toolRoutes"] if x["tool"]=="pstack")["roles"]=["made-up-provider"]
        self.assertIn("SOURCE_ROUTE",mod.validate(flow=f))
    def test_unsupported_claim_source(self):
        c=copy.deepcopy(CLAIMS);c["claims"][0]["sourceIds"]=["nonexistent"];self.assertIn("CLAIM_SOURCE",mod.validate(claims=c))
    def test_bad_supersession(self):
        c=copy.deepcopy(CLAIMS);c["claims"][1]["supersedes"]="RC210-CI";self.assertIn("CLAIM_SUPERSESSION",mod.validate(claims=c))
    def test_source_hash(self):
        m=copy.deepcopy(MANIFEST);m["sources"][0]["sha256"]="not-a-digest";self.assertIn("SOURCE_PIN",mod.validate(manifest=m))

if __name__=="__main__":unittest.main()
