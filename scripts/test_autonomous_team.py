import json
import unittest
from autonomous_team import run, remaining_free, gemini_qa, GEMINI_URL, MARKER, GATE
from free_team import ORIGIN, PROVEN_FREE, DECIDER, DECIDER_ALIAS
SNAP={"head":"a"*40,"quality":"success","browser":"success"}
def catalog(mid,mode):
    return {"id":mid,"pricing":{"prompt":"0","completion":"0","request":"0"},"architecture":{"output_modalities":[mode]}}
class FakeReply:
    def __init__(self,data):self.data=data
    def __enter__(self):return self
    def __exit__(self,*args):return False
    def read(self,n):return json.dumps(self.data).encode()
class TestAutonomous(unittest.TestCase):
    def test_budget_and_ci_fail_closed(self):
        def forbidden(*args):raise AssertionError("unexpected call")
        self.assertEqual(run(SNAP,False,"or","gem",forbidden,forbidden)["status"],"SKIP_BUDGET")
        self.assertEqual(run(dict(SNAP,browser="failure"),True,"or","gem",forbidden,forbidden)["status"],"SKIP_CI")
    def test_quota_only_from_explicit_counter(self):
        self.assertEqual(remaining_free({"data":{"free_model_daily_requests":{"remaining":10}}}),10)
        self.assertEqual(remaining_free({"data":{"free_model_daily_requests":{"remaining":True}}}),0)
        self.assertEqual(remaining_free({}),0)
    def test_three_proven_roles_and_no_private_input(self):
        calls=[]
        def fake(url,key,payload=None):
            calls.append(url)
            self.assertEqual(key,"or")
            if url.endswith("/key"):return {"data":{"free_model_daily_requests":{"remaining":5}}}
            if url.endswith("/models"):return {"data":[catalog(PROVEN_FREE,"text")]}
            if "output_modalities" in url:return {"data":[catalog(DECIDER,"decisions")]}
            self.assertNotIn(SNAP["head"],str(payload));self.assertNotIn("dmitryr-stack",str(payload))
            self.assertFalse(payload["provider"]["allow_fallbacks"])
            self.assertEqual(payload["provider"]["max_price"],{"prompt":0,"completion":0,"request":0})
            if url.endswith("/decisions"):return {"model":DECIDER_ALIAS[:-5],"usage":{"cost":0},
               "answers":{"release_ready":{"type":"noul","noul":0.01},"manual_checks_needed":{"type":"noul","noul":0.99}}}
            return {"model":PROVEN_FREE,"usage":{"cost":0},"choices":[{"message":{"content":"Test real phone"}}]}
        def gem(key,snap):self.assertEqual(key,"gem");return {"role":"qa","status":"RESPONSE","cost_usd":"not_reported"}
        r=run(SNAP,True,"or","gem",fake,gem)
        self.assertEqual(r["verified_responses"],3);self.assertEqual(r["release_gate"],GATE)
        self.assertEqual([x["role"] for x in r["results"]],["decision","architecture","qa"])
        self.assertEqual(sum(u.endswith("/decisions") or u.endswith("/chat/completions") for u in calls),2)
    def test_failed_quota_no_openrouter_inference(self):
        def fake(url,key,payload=None):self.assertTrue(url.endswith("/key"));return {"data":{"free_model_daily_requests":{"remaining":1}}}
        r=run(SNAP,True,"or","gem",fake,lambda k,s:{"role":"qa","status":"RESPONSE"})
        self.assertEqual(r["verified_responses"],1)
    def test_gemini_request_has_no_private_data_or_paid_tools(self):
        def fake(req,timeout):
            self.assertEqual(req.full_url,GEMINI_URL);payload=json.loads(req.data)
            self.assertNotIn(SNAP["head"],str(payload));self.assertNotIn("dmitryr-stack",str(payload))
            self.assertNotIn("tools",payload);self.assertNotIn("secret",str(payload))
            return FakeReply({"modelVersion":"gemini-3.5-flash-lite","candidates":[{"content":{"parts":[{"text":json.dumps({"marker":MARKER,"recommendation":"Test real phone"})}]}}],"usageMetadata":{"totalTokenCount":50}})
        self.assertEqual(gemini_qa("secret",SNAP,fake)["status"],"RESPONSE")
if __name__=="__main__":unittest.main()
