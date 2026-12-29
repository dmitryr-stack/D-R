"""Synthetic offline BMAD product brief tests; no project execution."""
import copy
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

TOOLS = Path(__file__).resolve().parents[1] / "tools"
sys.path.insert(0, str(TOOLS))
from check_product_brief import validate

BASE = "a" * 40
SCOPE = ["dist/dance4you", "tests/dance.test.cjs"]


def brief():
    return {
        "id": "dance-brief",
        "base": BASE,
        "intent": {
            "problem": "The synthetic course selector exposes unrelated panels.",
            "outcome": "A person sees just their selected task screen."
        },
        "scenario": {
            "actor": "Mobile visitor", "context": "Browsing a demo timetable",
            "action": "Select Kurse", "expected": "Only the requested task is visible"
        },
        "scope": ["Keep the chosen task isolated", "Preserve a visible timetable"],
        "writePaths": ["dist/dance4you/app/index.html", "tests/dance.test.cjs"],
        "constraints": ["No external dependencies", "Keep accessible controls"],
        "nonGoals": ["No booking or production data"],
        "acceptance": [
            {"id": "AC-001", "observable": "Unexpected active panels", "unit": "count",
             "operator": "at_most", "target": 0, "method": "Count visible panels at 320px"},
            {"id": "AC-002", "observable": "Chosen course preserved", "unit": "boolean",
             "operator": "equals", "target": True, "method": "Select and reopen chosen course"}
        ],
        "issues": []
    }


def issue(impact="consequential", state="open"):
    return {"id": "I-001", "kind": "decision", "impact": impact, "state": state,
            "summary": "Whether the uncertain feature changes real data",
            "handling": "Coordinator to confirm the scoped decision"}


class BriefTests(unittest.TestCase):
    def test_compact_valid_brief_no_execution_or_approval(self):
        doc = brief()
        original = copy.deepcopy(doc)
        result = validate(doc, BASE, SCOPE)
        self.assertEqual(result["status"], "BRIEF_COMPLETE")
        self.assertEqual(result["acceptanceIds"], ["AC-001", "AC-002"])
        self.assertEqual(result["blockingIssues"], [])
        self.assertFalse(result["implementationAuthorized"])
        self.assertFalse(result["releaseApproval"])
        self.assertFalse(result["evidenceVerified"])
        self.assertEqual(doc, original)

    def test_independent_base_and_scope_required(self):
        doc = brief()
        doc["base"] = "b" * 40
        self.assertIn("BASE", validate(doc, BASE, SCOPE)["errors"])
        self.assertIn("BASE", validate(doc, "main", SCOPE)["errors"])
        self.assertIn("AUTHORIZED_SCOPE", validate(doc, doc["base"], [])["errors"])

    def test_scope_escape_and_traversal_rejected(self):
        doc = brief()
        doc["writePaths"] = ["dist/dance4you-private/secrets.json"]
        self.assertIn("PATH_OUTSIDE_SCOPE", validate(doc, BASE, SCOPE)["errors"])
        doc["writePaths"] = ["dist/dance4you/../other.js"]
        self.assertIn("WRITE_PATHS", validate(doc, BASE, SCOPE)["errors"])
        doc["writePaths"] = ["dist/dance4you/.git/config"]
        self.assertIn("WRITE_PATHS", validate(doc, BASE, SCOPE)["errors"])

    def test_reviewable_consequential_open_or_deferred_blocks(self):
        for state in ("open", "deferred"):
            doc = brief()
            doc["issues"] = [issue(state=state)]
            result = validate(doc, BASE, SCOPE)
            self.assertEqual(result["status"], "BLOCKED")
            self.assertEqual(result["blockingIssues"], ["I-001"])
            self.assertFalse(result["releaseApproval"])

    def test_minor_unresolved_does_not_block_small_change(self):
        doc = brief()
        doc["issues"] = [issue(impact="minor", state="deferred")]
        result = validate(doc, BASE, SCOPE)
        self.assertEqual(result["status"], "BRIEF_COMPLETE")
        self.assertEqual(result["nonBlockingOpenIssues"], ["I-001"])

    def test_resolved_issue_requires_handling(self):
        doc = brief()
        doc["issues"] = [issue(state="resolved")]
        self.assertEqual(validate(doc, BASE, SCOPE)["status"], "BRIEF_COMPLETE")
        doc["issues"][0]["handling"] = ""
        self.assertIn("ISSUE_SCHEMA", validate(doc, BASE, SCOPE)["errors"])

    def test_acceptance_ids_unique_and_measurable(self):
        doc = brief()
        doc["acceptance"].append(copy.deepcopy(doc["acceptance"][0]))
        self.assertIn("DUPLICATE_ACCEPTANCE", validate(doc, BASE, SCOPE)["errors"])
        for value in (True, float("nan"), "fast"):
            doc = brief()
            doc["acceptance"][0]["target"] = value
            self.assertIn("ACCEPTANCE_TARGET", validate(doc, BASE, SCOPE)["errors"])
        doc = brief()
        doc["acceptance"][0]["id"] = "nice-ui"
        self.assertIn("ACCEPTANCE_ID", validate(doc, BASE, SCOPE)["errors"])
        doc = brief()
        doc["acceptance"][0]["method"] = ""
        self.assertIn("ACCEPTANCE_SCHEMA", validate(doc, BASE, SCOPE)["errors"])

    def test_no_claimed_execution_or_evidence_in_acceptance(self):
        doc = brief()
        doc["acceptance"][0]["status"] = "PASS"
        self.assertIn("ACCEPTANCE_SCHEMA", validate(doc, BASE, SCOPE)["errors"])
        doc = brief()
        doc["acceptance"][0]["operator"] = "approximately"
        self.assertIn("ACCEPTANCE_TARGET", validate(doc, BASE, SCOPE)["errors"])

    def test_case_only_duplicate_write_path_is_ambiguous(self):
        doc = brief()
        doc["writePaths"] = ["dist/dance4you/app/a.js", "dist/dance4you/app/A.js"]
        self.assertIn("WRITE_PATHS", validate(doc, BASE, SCOPE)["errors"])

    def test_exact_string_equality_is_observable(self):
        doc = brief()
        doc["acceptance"][1].update(unit="text", target="Kurse")
        self.assertEqual(validate(doc, BASE, SCOPE)["status"], "BRIEF_COMPLETE")

    def test_missing_scenario_non_goals_and_unknown_fields(self):
        doc = brief()
        doc["scenario"]["expected"] = ""
        doc["nonGoals"] = []
        doc["raw_transcript"] = "never echo private text"
        result = validate(doc, BASE, SCOPE)
        self.assertIn("BRIEF_SCHEMA", result["errors"])
        self.assertIn("SCENARIO", result["errors"])
        self.assertIn("NON_GOALS", result["errors"])
        self.assertNotIn("never echo private text", json.dumps(result))

    def test_duplicate_issue_and_malformed_nested_objects(self):
        doc = brief()
        doc["issues"] = [issue(), issue()]
        self.assertIn("DUPLICATE_ISSUE", validate(doc, BASE, SCOPE)["errors"])
        doc = brief(); doc["acceptance"] = [None]; doc["issues"] = [None]
        self.assertEqual(validate(doc, BASE, SCOPE)["status"], "INVALID")

    def test_cli_valid_blocked_invalid_duplicate_and_bound(self):
        with tempfile.TemporaryDirectory() as folder:
            p = Path(folder) / "brief.json"
            cmd = [sys.executable, str(TOOLS / "check_product_brief.py"), str(p), "--base", BASE,
                   "--scope", SCOPE[0], "--scope", SCOPE[1]]
            doc = brief(); p.write_text(json.dumps(doc), encoding="utf-8")
            result = subprocess.run(cmd, capture_output=True, text=True)
            self.assertEqual(result.returncode, 0)
            self.assertEqual(json.loads(result.stdout)["status"], "BRIEF_COMPLETE")
            doc["issues"] = [issue()]; p.write_text(json.dumps(doc), encoding="utf-8")
            result = subprocess.run(cmd, capture_output=True, text=True)
            self.assertEqual(result.returncode, 1)
            self.assertEqual(json.loads(result.stdout)["status"], "BLOCKED")
            p.write_text(json.dumps(brief()).replace('"operator": "at_most"', '"operator": "equals", "operator": "at_most"'), encoding="utf-8")
            result = subprocess.run(cmd, capture_output=True, text=True)
            self.assertEqual(result.returncode, 1)
            self.assertEqual(json.loads(result.stdout)["status"], "INVALID")
            p.write_bytes(b" " * (64 * 1024))
            result = subprocess.run(cmd, capture_output=True, text=True)
            self.assertEqual(result.returncode, 1)
            self.assertEqual(json.loads(result.stdout)["status"], "INVALID")


if __name__ == "__main__":
    unittest.main()
