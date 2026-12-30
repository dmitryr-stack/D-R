import tempfile
import unittest
from pathlib import Path
import token_router as tr
from team_router import PUBLIC_RC210
from free_team import PROVEN_FREE
from autonomous_team import GEMINI_MODEL
SHA=PUBLIC_RC210
SNAP={"head":SHA,"quality":"success","browser":"success"}
ENV={"DR_AI_MODE":"free-review","DR_AI_TARGET_SHA":SHA,"DR_AI_FREE_RUNNER_OK":"1","GITHUB_TOKEN":"gh","OPENROUTER_API_KEY":"or","GEMINI_API_KEY":"gem","DR_AI_GEMINI_FREE_OK":"1"}
def forbidden(*a,**k): raise AssertionError("Unexpected call")
def ok(role,model=PROVEN_FREE):
    return {"role":role,"status":"RESPONSE","model":model,"cost_usd":"0","input_tokens":42,"output_tokens":20}
class TokenRouterTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory()
        self.cache=Path(self.temp.name)
    def tearDown(self): self.temp.cleanup()
    def test_plan_never_calls_and_has_exact_role(self):
        r=tr.execute({"DR_AI_ROLE":"qa"},self.cache,snapshot=forbidden,one=forbidden)
        self.assertEqual((r["status"],r["role"],r["model_calls"]),( "PLAN_ONLY","qa",0))
    def test_unknown_role_fails_closed(self):
        r=tr.execute(dict(ENV,DR_AI_ROLE="all"),self.cache,snapshot=forbidden,one=forbidden)
        self.assertEqual(r["status"],"BLOCKED_ROLE")
    def test_missing_budget_guard_fails_before_network(self):
        r=tr.execute(dict(ENV,DR_AI_FREE_RUNNER_OK="0"),self.cache,snapshot=forbidden,one=forbidden)
        self.assertEqual(r["status"],"BLOCKED_FREE_GUARD")
    def test_changed_commit_not_approved(self):
        r=tr.execute(dict(ENV,DR_AI_TARGET_SHA="b"*40),self.cache,snapshot=forbidden,one=forbidden)
        self.assertEqual(r["status"],"BLOCKED_TARGET")
    def test_one_role_request_and_exact_cache_reuse(self):
        calls=[]
        def one(role,snap,env):
            calls.append(role);return ok(role)
        def snap(token,sha):return SNAP
        r=tr.execute(dict(ENV,DR_AI_ROLE="architecture"),self.cache,snapshot=snap,one=one)
        self.assertEqual((r["status"],r["model_calls"],r["usage"]),( "ADVISORY_RECEIPT",1,{"input":42,"output":20}))
        r2=tr.execute(dict(ENV,DR_AI_ROLE="architecture"),self.cache,snapshot=snap,one=forbidden)
        self.assertEqual(r2["status"],"CACHED_RECEIPT")
        self.assertEqual(r2["model_calls"],0)
        self.assertEqual(r2["avoided_model_calls"],1)
        self.assertEqual(r2["usage"],{"input":0,"output":0})
        self.assertEqual(calls,["architecture"])
    def test_different_roles_do_not_share_cache(self):
        snap=lambda t,s:SNAP
        tr.execute(dict(ENV,DR_AI_ROLE="architecture"),self.cache,snapshot=snap,one=lambda a,b,c:ok(a))
        r=tr.execute(dict(ENV,DR_AI_ROLE="qa"),self.cache,snapshot=snap,one=lambda a,b,c:{"role":"qa","status":"RESPONSE","model":GEMINI_MODEL,"cost_usd":"not_reported","usage":{"promptTokenCount":50,"candidatesTokenCount":10}})
        self.assertEqual(r["status"],"ADVISORY_RECEIPT")
        self.assertEqual(r["usage"],{"input":50,"output":10})
        self.assertEqual(r["reported_cost_usd"],"not_reported")
    def test_gemini_requires_own_guard_before_network(self):
        r=tr.execute(dict(ENV,DR_AI_ROLE="qa",DR_AI_GEMINI_FREE_OK="0"),self.cache,snapshot=forbidden,one=forbidden)
        self.assertEqual(r["status"],"BLOCKED_GEMINI_FREE_GUARD")
    def test_wrong_model_not_cached_and_no_paid_fallback(self):
        r=tr.execute(dict(ENV,DR_AI_ROLE="architecture"),self.cache,snapshot=lambda t,s:SNAP,one=lambda a,b,c:ok(a,"wrong/model"))
        self.assertEqual(r["status"],"NO_VERIFIED_RESPONSE")
        self.assertEqual(list(self.cache.iterdir()),[])
    def test_failed_or_unknown_cost_response_not_reused(self):
        r=tr.execute(dict(ENV,DR_AI_ROLE="architecture"),self.cache,snapshot=lambda t,s:SNAP,one=lambda a,b,c:dict(ok(a),cost_usd="not_reported"))
        self.assertEqual(r["status"],"NO_VERIFIED_RESPONSE")
        self.assertEqual(list(self.cache.iterdir()),[])
    def test_cache_key_fingerprints_role_and_prompt(self):
        self.assertNotEqual(tr.cache_key(SHA,"architecture"),tr.cache_key(SHA,"decision"))
        self.assertNotEqual(tr.cache_key(SHA,"architecture"),tr.cache_key("b"*40,"architecture"))
    def test_cache_never_releases_product(self):
        r=tr.execute(dict(ENV,DR_AI_ROLE="architecture"),self.cache,snapshot=lambda t,s:SNAP,one=lambda a,b,c:dict(ok(a),release_gate="APPROVED",response="RAW_TEXT"))
        self.assertIn("BLOCKED",r["release_gate"]);self.assertNotIn("RAW_TEXT",str(r))
        self.assertNotIn("RAW_TEXT",next(self.cache.iterdir()).read_text())
    def test_corrupted_cache_falls_back_to_explicit_single_request(self):
        key=tr.cache_key(SHA,"architecture");(self.cache/(key+".json")).write_text('{"status":"APPROVED"}')
        r=tr.execute(dict(ENV,DR_AI_ROLE="architecture"),self.cache,snapshot=lambda t,s:SNAP,one=lambda a,b,c:ok(a))
        self.assertEqual(r["status"],"ADVISORY_RECEIPT")
    def test_only_one_route_for_architecture(self):
        calls=[]
        def fake(url,key,payload=None):
            calls.append((url,payload))
            if url.endswith("/key"):return {"data":{"free_model_daily_requests":{"remaining":1}}}
            if url.endswith("/models"):return {"data":[{"id":PROVEN_FREE,"pricing":{"prompt":"0","completion":"0","request":"0"},"architecture":{"output_modalities":["text"]}}]}
            return {"model":PROVEN_FREE,"usage":{"cost":0,"prompt_tokens":40,"completion_tokens":12},"choices":[{"message":{"content":"Test the device"}}]}
        result=tr.review_one("architecture",SNAP,ENV,call=fake,gemini=forbidden)
        infer=[p for u,p in calls if p is not None]
        self.assertEqual(len(infer),1)
        self.assertLessEqual(infer[0]["max_tokens"],500)
        self.assertNotIn(SHA,str(infer[0]))
        self.assertEqual(result["status"],"RESPONSE")
