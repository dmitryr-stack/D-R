import unittest
from nemotron_ultra import MODEL, PROMPT, EXPECTED, probe
from free_team import ORIGIN

def catalog(price="0"):
    return {"data":[{"id":MODEL,"pricing":{"prompt":price,"completion":"0"},
                     "architecture":{"output_modalities":["text"]}}]}

class UltraTest(unittest.TestCase):
    def run_probe(self, remaining=2, price="0", model=MODEL, cost=0, answer=EXPECTED):
        calls=[]
        def fake(url,key,payload=None):
            calls.append(url)
            self.assertEqual(key,"test")
            if url.endswith("/key"):
                return {"data":{"free_model_daily_requests":{"remaining":remaining}}}
            if url.endswith("/models"):return catalog(price)
            self.assertEqual(url,ORIGIN+"/chat/completions")
            self.assertEqual(payload["model"],MODEL)
            self.assertNotIn("models",payload)
            self.assertNotIn("tools",payload)
            self.assertEqual(payload["messages"],[{"role":"user","content":PROMPT}])
            self.assertEqual(payload["provider"],{"allow_fallbacks":False,"max_price":{"prompt":0,"completion":0,"request":0}})
            return {"model":model,"usage":{"cost":cost},"choices":[{"message":{"content":answer}}]}
        result=probe("test",fake)
        return result,calls
    def test_exact_model_zero_cost_and_expected_answer(self):
        r,c=self.run_probe();self.assertEqual(r["status"],"PASS");self.assertEqual(len(c),3);self.assertEqual(r["inference_requests"],1)
    def test_canonical_identity_with_zero_cost(self):
        self.assertEqual(self.run_probe(model=MODEL[:-5])[0]["status"],"PASS")
    def test_nonzero_price_stops_before_inference(self):
        r,c=self.run_probe(price="0.1");self.assertEqual(r["status"],"NOT_RUN");self.assertEqual(len(c),2)
    def test_quota_guard(self):
        for rem in (True,0,None):
            r,c=self.run_probe(remaining=rem);self.assertEqual(r["status"],"NOT_RUN");self.assertEqual(len(c),1)
    def test_missing_and_nonzero_cost_halt(self):
        for cost in (None,0.01):
            self.assertEqual(self.run_probe(cost=cost)[0]["status"],"HALT")
    def test_unexpected_model_halts(self):
        self.assertEqual(self.run_probe(model="openrouter/free")[0]["status"],"HALT")
    def test_missing_or_wrong_answer_not_pass(self):
        for answer in ("", "DR_ULTRA_OK:B"):
            self.assertEqual(self.run_probe(answer=answer)[0]["status"],"NO_VALID_ANSWER")
    def test_absent_secret_no_network(self):
        r=probe("",lambda *a: self.fail("network"));self.assertEqual(r["status"],"NOT_RUN")

if __name__=="__main__":unittest.main()
