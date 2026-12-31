import unittest
import io
import json
from urllib.error import HTTPError
from nemotron_ultra import classify_http
from nemotron_ultra import MODEL, PROMPT, EXPECTED, probe, exit_code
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

    def test_upstream_function_diagnostic_never_logs_raw(self):
        blob={"error":{"code":404,"message":"Provider returned error","metadata":{"provider_name":"Nvidia","raw":"Function not found for account private-marker"}},"openrouter_metadata":{"attempt":1,"endpoints":{"total":1}}}
        err=HTTPError("https://openrouter.ai/api/v1/chat/completions",404,"Not Found",{},io.BytesIO(json.dumps(blob).encode()))
        r=classify_http(err)
        self.assertEqual(r,{"http_status":404,"reason":"NVIDIA_FUNCTION_UNAVAILABLE","provider":"NVIDIA","routing_attempt":1,"endpoint_count":1})
        self.assertNotIn("private-marker",str(r))
    def test_routing_filter_diagnostic(self):
        blob={"error":{"code":404,"message":"No allowed providers are available"},"openrouter_metadata":{"attempt":0,"endpoints":{"total":1}}}
        r=classify_http(HTTPError("https://openrouter.ai",404,"Not Found",{},io.BytesIO(json.dumps(blob).encode())))
        self.assertEqual(r["reason"],"NO_ELIGIBLE_ENDPOINT")
        self.assertEqual(r["routing_attempt"],0)

    def http_probe(self, code, blob):
        def fake(url,key,payload=None):
            if url.endswith("/key"):
                return {"data":{"free_model_daily_requests":{"remaining":2}}}
            if url.endswith("/models"):return catalog()
            raise HTTPError(url,code,"err",{},io.BytesIO(json.dumps(blob).encode()))
        return probe("test",fake)
    def test_provider_outage_is_unavailable_not_failure(self):
        blob={"error":{"code":404,"message":"Provider returned error","metadata":{"provider_name":"Nvidia","raw":"Function not found"}},"openrouter_metadata":{"attempt":1,"endpoints":{"total":1}}}
        r=self.http_probe(404,blob)
        self.assertEqual(r["status"],"UNAVAILABLE");self.assertEqual(r["reason"],"NVIDIA_FUNCTION_UNAVAILABLE");self.assertEqual(r["inference_requests"],1)
        self.assertEqual(exit_code(r),0)
    def test_no_endpoint_and_rate_limit_are_unavailable(self):
        r=self.http_probe(404,{"error":{"message":"No allowed providers are available"},"openrouter_metadata":{"attempt":0}})
        self.assertEqual((r["status"],exit_code(r)),("UNAVAILABLE",0))
        r=self.http_probe(429,{"error":{"message":"slow down"}})
        self.assertEqual((r["status"],exit_code(r)),("RATE_LIMIT",0))
    def test_auth_and_unknown_errors_still_fail(self):
        for code in (401,403,500):
            r=self.http_probe(code,{"error":{"message":"x"}})
            self.assertEqual((r["status"],exit_code(r)),("FAIL",1))
    def test_exit_codes(self):
        self.assertEqual(exit_code({"status":"PASS"}),0)
        self.assertEqual(exit_code({"status":"NOT_RUN"}),0)
        for s in ("FAIL","HALT","NO_VALID_ANSWER","???"):
            self.assertEqual(exit_code({"status":s}),1)

if __name__=="__main__":unittest.main()
