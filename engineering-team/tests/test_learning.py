"""Teaching checkpoint validation: entirely synthetic, offline fixtures."""
import copy
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

TOOLS = Path(__file__).resolve().parents[1] / "tools"
sys.path.insert(0, str(TOOLS))
from check_learning import check as lint

HEAD = "b" * 40
BASE = "a" * 40

def check(doc):
    return lint(doc, expected_head=HEAD)


def checkpoint():
    return {
        "checkpoint_id": "responsive-01",
        "skill": "Compact mobile tabs",
        "practice": "Compare visible screens before and after a tab change.",
        "expected_revision": HEAD,
        "baseline": {"revision": BASE, "status": "OBSERVED", "value": 2,
                     "evidence_ref": "fixtures/baseline.json"},
        "acceptance": {"metric": "unexpected visible panels", "unit": "count",
                       "operator": "at_most", "target": 0},
        "outcome": {"revision": HEAD, "status": "PASS", "value": 0,
                    "evidence_ref": "fixtures/after.json"},
        "reflection": "The fixture describes a target result, not a real run.",
        "blockers": [],
        "next_practice": {"task": "Repeat on a different viewport.", "timebox_minutes": 30,
                          "acceptance": {"metric": "unexpected visible panels", "unit": "count",
                                         "operator": "at_most", "target": 0}},
    }


class LearningTests(unittest.TestCase):
    def test_valid_target_met_is_only_declared_checkpoint(self):
        doc = checkpoint()
        before = copy.deepcopy(doc)
        result = check(doc)
        self.assertEqual(result["status"], "DECLARED_TARGET_MET")
        self.assertEqual(result["errors"], [])
        self.assertFalse(result["proficiency_verified"])
        self.assertFalse(result["evidence_verified"])
        self.assertFalse(result["instructions_changed"])
        self.assertEqual(doc, before)

    def test_not_run_not_proficient(self):
        doc = checkpoint()
        doc["outcome"] = {"revision": doc["expected_revision"], "status": "NOT RUN"}
        doc["blockers"] = ["Browser unavailable in synthetic fixture."]
        result = check(doc)
        self.assertEqual(result["status"], "NOT_RUN")
        self.assertFalse(result["proficiency_verified"])

    def test_not_run_with_claimed_measurement_is_invalid(self):
        doc = checkpoint()
        doc["outcome"]["status"] = "NOT RUN"
        doc["blockers"] = ["Unavailable."]
        self.assertIn("outcome_unrun_measurement", check(doc)["errors"])

    def test_baseline_not_run_prevents_comparison(self):
        doc = checkpoint()
        doc["baseline"] = {"revision": BASE, "status": "NOT RUN"}
        doc["blockers"] = ["Prior baseline fixture unavailable."]
        result = check(doc)
        self.assertEqual(result["status"], "BASELINE_PENDING")
        self.assertFalse(result["proficiency_verified"])

    def test_below_target_is_not_pass(self):
        doc = checkpoint()
        doc["outcome"].update(status="FAIL", value=1)
        doc["blockers"] = ["Synthetic remaining visible panel."]
        self.assertEqual(check(doc)["status"], "BELOW_TARGET")

    def test_contradictory_outcome_rejected(self):
        doc = checkpoint()
        doc["outcome"]["value"] = 1
        self.assertIn("outcome_status_conflict", check(doc)["errors"])
        doc["outcome"].update(status="FAIL", value=0)
        doc["blockers"] = ["Something must change."]
        self.assertIn("outcome_status_conflict", check(doc)["errors"])

    def test_stale_result_and_missing_evidence(self):
        doc = checkpoint()
        doc["outcome"].update(revision="c" * 40, evidence_ref="")
        errors = check(doc)["errors"]
        self.assertIn("outcome_revision_mismatch", errors)
        self.assertIn("outcome_invalid_evidence_ref", errors)

    def test_baseline_must_have_revision_and_evidence(self):
        doc = checkpoint()
        doc["baseline"].update(revision="", evidence_ref="")
        errors = check(doc)["errors"]
        self.assertIn("baseline_invalid_revision", errors)
        self.assertIn("baseline_invalid_evidence_ref", errors)

    def test_at_least_acceptance_and_boundary(self):
        doc = checkpoint()
        doc["acceptance"].update(operator="at_least", target=5)
        doc["outcome"].update(value=5)
        self.assertEqual(check(doc)["status"], "DECLARED_TARGET_MET")
        doc["outcome"].update(value=4, status="FAIL")
        doc["blockers"] = ["One more synthetic check needed."]
        self.assertEqual(check(doc)["status"], "BELOW_TARGET")

    def test_baseline_cannot_report_unrun_measured_value(self):
        doc = checkpoint()
        doc["baseline"]["status"] = "NOT RUN"
        doc["blockers"] = ["Baseline unavailable."]
        self.assertIn("baseline_unrun_measurement", check(doc)["errors"])

    def test_nested_shape_is_rejected_without_echoing_content(self):
        doc = checkpoint()
        doc["next_practice"] = ["raw private content"]
        doc["outcome"]["private_notes"] = "should not appear"
        result = check(doc)
        self.assertIn("next_practice_not_object", result["errors"])
        self.assertIn("outcome_unknown_fields", result["errors"])
        self.assertNotIn("private content", json.dumps(result))
        self.assertNotIn("should not appear", json.dumps(result))

    def test_invalid_numeric_values_and_comparator(self):
        for value in (True, float("nan"), float("inf"), "0"):
            doc = checkpoint()
            doc["outcome"]["value"] = value
            self.assertIn("outcome_invalid_value", check(doc)["errors"])
        doc = checkpoint()
        doc["acceptance"]["operator"] = "approximately"
        self.assertIn("acceptance_invalid_operator", check(doc)["errors"])

    def test_next_practice_must_be_measurable_and_timeboxed(self):
        doc = checkpoint()
        doc["next_practice"].update(timebox_minutes=0, acceptance={})
        errors = check(doc)["errors"]
        self.assertIn("next_practice_invalid_timebox", errors)
        self.assertIn("next_acceptance_invalid_metric", errors)

    def test_failed_or_unrun_requires_explicit_blocker(self):
        doc = checkpoint()
        doc["outcome"].update(status="FAIL", value=1)
        self.assertIn("blocker_required", check(doc)["errors"])

    def test_reject_raw_transcript_and_unsafe_evidence_reference(self):
        doc = checkpoint()
        doc["raw_transcript"] = "should not be recorded"
        doc["outcome"]["evidence_ref"] = "../private/secret"
        result = check(doc)
        self.assertIn("report_unknown_fields", result["errors"])
        self.assertIn("outcome_invalid_evidence_ref", result["errors"])
        self.assertNotIn("should not be recorded", json.dumps(result))

    def test_independent_head_required_and_prevents_self_attested_stale_record(self):
        doc = checkpoint()
        self.assertIn("invalid_independent_head", lint(doc)["errors"])
        doc["expected_revision"] = doc["outcome"]["revision"] = "c" * 40
        self.assertIn("expected_head_mismatch", check(doc)["errors"])
        self.assertEqual(lint(doc, expected_head="c" * 40)["status"], "DECLARED_TARGET_MET")

    def test_exact_sha_not_generic_identifiers(self):
        doc = checkpoint()
        doc["baseline"]["revision"] = "some-branch"
        doc["expected_revision"] = doc["outcome"]["revision"] = "same-branch"
        errors = check(doc)["errors"]
        self.assertIn("baseline_invalid_revision", errors)
        self.assertIn("report_invalid_expected_revision", errors)
        self.assertIn("outcome_invalid_revision", errors)

    def test_cli_rejects_duplicate_nested_keys_and_bounded_input(self):
        with tempfile.TemporaryDirectory() as folder:
            p = Path(folder) / "checkpoint.json"
            cmd = [sys.executable, str(TOOLS / "check_learning.py"), "--head", HEAD, str(p)]
            doc = json.dumps(checkpoint()).replace('"status": "OBSERVED"', '"status": "NOT RUN", "status": "OBSERVED"')
            p.write_text(doc, encoding="utf-8")
            run = subprocess.run(cmd, capture_output=True, text=True)
            self.assertEqual(run.returncode, 1)
            self.assertIn("duplicate_json_key", json.loads(run.stdout)["errors"])
            p.write_bytes(b" " * (64 * 1024))
            run = subprocess.run(cmd, capture_output=True, text=True)
            self.assertEqual(run.returncode, 1)
            self.assertIn("report_too_large", json.loads(run.stdout)["errors"])

    def test_invalid_shape_and_cli(self):
        self.assertEqual(check([])["status"], "INVALID")
        with tempfile.TemporaryDirectory() as folder:
            p = Path(folder) / "checkpoint.json"
            p.write_text(json.dumps(checkpoint()), encoding="utf-8")
            cmd = [sys.executable, str(TOOLS / "check_learning.py"), "--head", HEAD, str(p)]
            run = subprocess.run(cmd, capture_output=True, text=True, check=True)
            self.assertEqual(json.loads(run.stdout)["status"], "DECLARED_TARGET_MET")
            p.write_text("invalid json", encoding="utf-8")
            run = subprocess.run(cmd, capture_output=True, text=True)
            self.assertEqual(run.returncode, 1)
            self.assertEqual(json.loads(run.stdout)["status"], "INVALID")


if __name__ == "__main__":
    unittest.main()
