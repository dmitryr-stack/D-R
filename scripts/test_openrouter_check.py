import unittest
from openrouter_check import MODEL, PROMPT, probe

class TestProbe(unittest.TestCase):
    def test_only_free_router_and_synthetic_prompt(self):
        def fake(endpoint, key, payload):
            self.assertEqual(endpoint, "/chat/completions")
            self.assertEqual(payload["model"], "openrouter/free")
            self.assertEqual(payload["messages"], [{"role": "user", "content": PROMPT}])
            self.assertEqual(payload["max_tokens"], 32)
            return {"model":"test/model:free","choices":[{"message":{"content":"DR_READY"}}],
                    "usage":{"prompt_tokens":5,"completion_tokens":2,"cost":0}}
        result = probe("test-not-a-real-key", fake)
        self.assertEqual(result["status"], "PASS")
        self.assertEqual(result["reported_cost_usd"], "0")
        self.assertTrue(result["expected_token_received"])
        self.assertNotIn("test-not-a-real-key", str(result))
    def test_no_paid_fallback_and_cost_guard(self):
        calls=[]
        def fake(endpoint, key, payload):
            calls.append(payload["model"])
            return {"model":"test/model","choices":[{"message":{"content":"DR_READY"}}],
                    "usage":{"cost":0.001}}
        with self.assertRaises(ValueError):
            probe("test", fake)
        self.assertEqual(calls, [MODEL])

if __name__ == "__main__":
    unittest.main()
