import os
import unittest
from unittest.mock import patch
import team_router as router

SHA = "0560cc36120f966df3c3b7acc24600f1db4a7275"
SNAP = {"head":SHA, "quality":"success", "browser":"success"}

def forbidden(*args, **kwargs):
    raise AssertionError("Unexpected network or model call")

class RouterTests(unittest.TestCase):
    def test_default_is_offline_plan(self):
        r=router.execute({}, snapshot=forbidden, review=forbidden)
        self.assertEqual(r["status"],"PLAN_ONLY")
        self.assertEqual(r["target_sha"],SHA)

    def test_missing_budget_guard_never_calls(self):
        r=router.execute({"DR_AI_MODE":"free-review","DR_AI_TARGET_SHA":SHA},snapshot=forbidden,review=forbidden)
        self.assertEqual(r["status"],"BLOCKED_FREE_GUARD")

    def test_rejects_nonapproved_revision_before_network(self):
        r=router.execute({"DR_AI_MODE":"free-review","DR_AI_TARGET_SHA":"b"*40,"DR_AI_FREE_RUNNER_OK":"1"},snapshot=forbidden,review=forbidden)
        self.assertEqual(r["status"],"BLOCKED_TARGET")

    def test_explicit_revision_is_required_for_live(self):
        r=router.execute({"DR_AI_MODE":"free-review","DR_AI_FREE_RUNNER_OK":"1"},snapshot=forbidden,review=forbidden)
        self.assertEqual(r["status"],"BLOCKED_TARGET")

    def test_invalid_mode_has_no_side_effects(self):
        r=router.execute({"DR_AI_MODE":"all"},snapshot=forbidden,review=forbidden)
        self.assertEqual(r["status"],"BLOCKED_MODE")

    def test_ci_failure_stops_review(self):
        e={"DR_AI_MODE":"free-review","DR_AI_TARGET_SHA":SHA,"DR_AI_FREE_RUNNER_OK":"1","GITHUB_TOKEN":"test"}
        r=router.execute(e,snapshot=lambda token,sha:dict(SNAP,browser="failure"),review=forbidden)
        self.assertEqual(r["status"],"BLOCKED_CI")

    def test_returned_wrong_head_stops_review(self):
        e={"DR_AI_MODE":"free-review","DR_AI_TARGET_SHA":SHA,"DR_AI_FREE_RUNNER_OK":"1","GITHUB_TOKEN":"test"}
        r=router.execute(e,snapshot=lambda token,sha:dict(SNAP,head="a"*40),review=forbidden)
        self.assertEqual(r["status"],"BLOCKED_TARGET")

    def test_gemini_requires_separate_free_attestation(self):
        e={"DR_AI_MODE":"free-review","DR_AI_TARGET_SHA":SHA,"DR_AI_FREE_RUNNER_OK":"1","GITHUB_TOKEN":"test","OPENROUTER_API_KEY":"or","GEMINI_API_KEY":"gem"}
        def fake(snap,guard,or_key,gem):
            self.assertEqual(snap,SNAP)
            self.assertTrue(guard)
            self.assertEqual(or_key,"or")
            self.assertEqual(gem,"")
            return {"status":"RUN_COMPLETE","results":[],"verified_responses":0}
        r=router.execute(e,snapshot=lambda token,sha:SNAP,review=fake)
        self.assertEqual(r["status"],"NO_VERIFIED_RESPONSE")

    def test_release_gate_cannot_be_overridden_by_model(self):
        e={"DR_AI_MODE":"free-review","DR_AI_TARGET_SHA":SHA,"DR_AI_FREE_RUNNER_OK":"1","GITHUB_TOKEN":"test","OPENROUTER_API_KEY":"or","GEMINI_API_KEY":"gem","DR_AI_GEMINI_FREE_OK":"1"}
        def fake(snap,guard,or_key,gem):
            self.assertEqual(gem,"gem")
            return {"status":"RUN_COMPLETE","release_gate":"APPROVED","verified_responses":3,"results":[
             {"role":"architecture","status":"RESPONSE","model":router.PROVEN_FREE,"cost_usd":"0","response":"untrusted"},
             {"role":"qa","status":"RESPONSE","model":"gemini-3.5-flash-lite","cost_usd":"not_reported","recommendation":"untrusted"},
             {"role":"decision","status":"RESPONSE","model":router.DECIDER,"cost_usd":"0","probabilities":{"release_ready":1}}]}
        r=router.execute(e,snapshot=lambda token,sha:SNAP,review=fake)
        self.assertEqual(r["release_gate"],"BLOCKED_PENDING_REAL_DEVICE_LIVE_SECURITY_INDEPENDENT_SOURCE_REVIEW")
        self.assertEqual(r["status"],"ADVISORY_RECEIPT")
        self.assertEqual(r["verified_responses"],3)
        self.assertNotIn("untrusted",str(r))
        self.assertNotIn("APPROVED",str(r))

    def test_snapshot_uses_exact_sha_and_no_source(self):
        calls=[]
        def fake(url,key):
            calls.append(url)
            self.assertIn("head_sha="+SHA,url)
            return {"workflow_runs":[{"name":"D | R quality checks","head_sha":SHA,"status":"completed","conclusion":"success"},{"name":"D | R isolated browser QA","head_sha":"c"*40,"conclusion":"success"}]}
        s=router.snapshot_exact("tok",SHA,fake)
        self.assertEqual(s,dict(SNAP,browser="not_run"))
        self.assertEqual(len(calls),1)

    def test_missing_cost_is_not_counted(self):
        row={"role":"architecture","status":"RESPONSE","model":router.PROVEN_FREE,"cost_usd":"not_reported"}
        self.assertFalse(router.verified(row))
