import unittest
from free_team import free_text, select_models, analyze, run_team, decision_review, DECIDER, DECIDER_ALIAS, ORIGIN, RECOVERY_MODELS, PROVEN_FREE

def model(mid,prompt="0",completion="0",other="0"):
    return {"id":mid,"pricing":{"prompt":prompt,"completion":completion,"request":other},
            "architecture":{"output_modalities":["text"]}}

CATALOG=[model("z-ai/test:free"),model("google/test:free"),model("nvidia/test:free"),
         model("anthropic/test","1","1"),model("qwen/hidden-cost:free",other="0.5")]
SNAP={"head":"a"*40,"quality":"success","browser":"success"}

class TestFreeTeam(unittest.TestCase):
    def test_strict_pricing_and_distinct_families(self):
        self.assertFalse(free_text(model("x/test","0","0")))
        self.assertFalse(free_text(model("z-ai/test:free",completion="1")))
        self.assertFalse(free_text(model("z-ai/test:free",other="0.01")))
        self.assertFalse(free_text(model("z-ai/test:free",prompt="-1")))
        self.assertEqual(select_models(CATALOG),[("architecture","nvidia/test:free"),("ux","google/test:free"),("qa","z-ai/test:free")])
    def test_payload_zero_price_no_private_source(self):
        def fake(url,key,payload):
            self.assertEqual(url,ORIGIN+"/chat/completions")
            self.assertTrue(payload["model"].endswith(":free"))
            self.assertEqual(payload["provider"]["max_price"],{"prompt":0,"completion":0,"request":0})
            self.assertFalse(payload["provider"]["allow_fallbacks"])
            self.assertNotIn("models",payload)
            self.assertNotIn("dmitryr-stack",str(payload))
            self.assertNotIn(SNAP["head"],str(payload))
            self.assertNotIn("secret-test-key",str(payload))
            return {"model":payload["model"],"usage":{"cost":0,"prompt_tokens":12,"completion_tokens":8},
                    "choices":[{"message":{"content":"Проверить реальный телефон"}}]}
        result=run_team(SNAP,CATALOG,"secret-test-key",fake)
        self.assertEqual(result["responses"],3)
        self.assertTrue(all(r["cost_usd"]=="0" for r in result["results"]))
    def test_halt_on_nonzero_cost(self):
        calls=[]
        def fake(url,key,payload):
            calls.append(payload["model"])
            return {"model":payload["model"],"usage":{"cost":0.01},"choices":[{"message":{"content":"x"}}]}
        result=run_team(SNAP,CATALOG,"test",fake)
        self.assertEqual(len(calls),1)
        self.assertEqual([r["status"] for r in result["results"]],["HALT","NOT_RUN","NOT_RUN"])
    def test_missing_usage_cost_is_not_fabricated(self):
        def fake(url,key,payload):
            return {"model":payload["model"],"usage":{},"choices":[{"message":{"content":"x"}}]}
        result=run_team(SNAP,CATALOG,"test",fake)
        self.assertEqual(result["responses"],3)
        self.assertTrue(all(r["cost_usd"]=="not_reported" for r in result["results"]))
    def test_distinct_roles_continue_after_rate_limit(self):
        import urllib.error
        def fake(url,key,payload):
            if payload["model"].startswith("nvidia/"):
                raise urllib.error.HTTPError(url,429,"rate limit",{},None)
            return {"model":payload["model"],"usage":{"cost":0},"choices":[{"message":{"content":"x"}}]}
        result=run_team(SNAP,CATALOG,"test",fake)
        self.assertEqual([r["status"] for r in result["results"]],["RATE_LIMIT","RESPONSE","RESPONSE"])
    def test_missing_model_never_substitutes_paid(self):
        self.assertEqual(select_models([model("nvidia/one:free"),model("google/paid","0","0")]),
                         [("architecture","nvidia/one:free"),("ux",None),("qa",None)])
    def test_recovery_models_distinct_and_no_reasoning_spill(self):
        c=[model(mid) for mid in RECOVERY_MODELS.values()]
        self.assertEqual(select_models(c),list(RECOVERY_MODELS.items()))
        def fake(url,key,payload):
            self.assertEqual(payload["model"],PROVEN_FREE)
            self.assertEqual(payload["reasoning"],{"enabled":False})
            return {"model":PROVEN_FREE,"usage":{"cost":0},"choices":[{"message":{"content":"OK"}}]}
        result=analyze("architecture",PROVEN_FREE,"test",SNAP,{PROVEN_FREE},fake)
        self.assertEqual(result["status"],"RESPONSE")
    def test_decider_free_and_no_source(self):
        item=model(DECIDER);item["architecture"]["output_modalities"]=["decisions"]
        def fake(url,key,payload):
            self.assertEqual(url,ORIGIN+"/decisions")
            self.assertEqual(payload["model"],DECIDER)
            self.assertNotIn(SNAP["head"],str(payload))
            return {"model":DECIDER_ALIAS[:-5],"usage":{"cost":0,"input_tokens":10,"output_tokens":2},
              "answers":{"release_ready":{"type":"noul","noul":0.01},"manual_checks_needed":{"type":"noul","noul":0.99}}}
        result=decision_review("key",SNAP,[item],fake)
        self.assertEqual(result["status"],"RESPONSE")
        self.assertEqual(result["probabilities"]["manual_checks_needed"],0.99)

if __name__=="__main__":unittest.main()
