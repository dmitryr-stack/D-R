"""One synthetic acceptance chain across the three new methods and the existing plan."""
import sys
import unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"tools"))
import check_product_brief as brief
import check_task_plan as plan
import check_spec_trace as trace
import check_agent_envelope as envelope

BASE="a"*40
HEAD="b"*40
SCOPE=["dist/freshbites", "tests"]
PATH="dist/freshbites/app.js"
CMD="node --test tests/fresh.test.cjs"

class IntegratedMethods(unittest.TestCase):
    def test_one_acceptance_chain(self):
        product={
            "id":"fresh-price","base":BASE,
            "intent":{"problem":"Synthetic subtotal mismatch","outcome":"Accurate subtotal"},
            "scenario":{"actor":"Demo visitor","context":"Menu","action":"Select two items","expected":"Correct total"},
            "scope":["Subtotal"],"writePaths":[PATH],"constraints":["Synthetic prices"],
            "nonGoals":["Actual order"],
            "acceptance":[{"id":"AC-001","observable":"Wrong subtotal count","unit":"count",
                           "operator":"equals","target":0,"method":"Synthetic contract check"}],"issues":[]}
        b=brief.validate(product,BASE,SCOPE)
        self.assertEqual(b["status"],"BRIEF_COMPLETE")
        rid=b["acceptanceIds"][0]
        scope={"taskId":"case-ui","revision":HEAD,"role":"developer","actor":"worker-one",
               "mode":"worker","implementationActor":"worker-one","workspaceId":"synthetic-01",
               "allowedTools":["read-file","write-file","run-local-check"],"readPaths":SCOPE,
               "writePaths":[PATH],"budget":{"maxActions":4,"maxSeconds":120,"maxRetries":1}}
        request={k:scope[k] for k in ["taskId","revision","role","actor","mode","implementationActor","budget","readPaths","writePaths"]}
        request.update(workspace={"id":"synthetic-01","mode":"isolated-synthetic","syntheticDataOnly":True,
                                   "networkEnabled":False,"hostCredentials":False,"mountedHost":False},
                       tools=scope["allowedTools"],policy={k:False for k in envelope.POLICY},receipt=None)
        e=envelope.validate(request,scope)
        self.assertEqual(e["status"],"ENVELOPE_STRUCTURE_COMPLETE")
        self.assertEqual(e["receiptStatus"],"NOT RUN")
        worker={"id":"case-ui","kind":"worker","owner":"worker-one","base":BASE,"dependsOn":[],
                "writePaths":[PATH],"status":"verified","retries":0,"dependencyHeads":{},
                "handoff":{"base":BASE,"head":HEAD,"verdict":"PASS","evidence":"synthetic-worker-fixture","changedPaths":[PATH]}}
        tplan={"base":BASE,"tasks":[worker]}
        self.assertEqual(plan.validate(tplan,BASE)["status"],"VALID")
        requirements={"requirements":[{"id":rid,"scope":[PATH],"contractTests":[{"id":"CT-001","command":CMD}]}]}
        evidence={"base":BASE,"head":HEAD,"links":[{"requirementId":rid,"taskIds":["case-ui"],
                   "tests":[{"id":"CT-001","head":HEAD,"status":"PASS","command":CMD,"exitCode":0,"evidence":"synthetic-contract-fixture"}]}]}
        t=trace.validate(requirements,tplan,evidence,BASE,HEAD)
        self.assertEqual(t["status"],"STRUCTURE_COMPLETE")
        self.assertFalse(b["implementationAuthorized"] or e["executionAuthorized"] or t["releaseApproval"])
        evidence["links"][0]["tests"][0]["head"]=BASE
        self.assertEqual(trace.validate(requirements,tplan,evidence,BASE,HEAD)["status"],"BLOCKED")
