"""Offline release evidence fixtures: no credentials, GitHub calls, or releases."""
import copy
import importlib.util
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

TOOL = Path(__file__).resolve().parents[1] / "tools/check_release_evidence.py"
spec = importlib.util.spec_from_file_location("check_release_evidence", TOOL)
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)

BASE = "0" * 40
HEAD = "1" * 40
OTHER = "2" * 40
EXPECTED = {
    "repo": "example/project",
    "pr": 42,
    "base": BASE,
    "head": HEAD,
    "requiredChecks": ["Quality / verify", "Browser / mobile"],
}


def check_row(name, status="PASS", source="pr-attached", attempt=1, **overrides):
    row = {
        "id": name, "source": source, "base": BASE, "head": HEAD,
        "status": status, "attempt": attempt, "evidence": "synthetic artifact " + name,
    }
    row.update(overrides)
    return row


def valid():
    return {"scope": copy.deepcopy(EXPECTED), "checks": [
        check_row(name) for name in EXPECTED["requiredChecks"]
    ], "rechecks": []}


def with_recheck():
    r = valid()
    first = r["checks"][0]
    prior = dict(first, status="FAIL", evidence="synthetic prior failing check")
    first["attempt"] = 2
    r["rechecks"] = [{
        "id": first["id"], "scope": copy.deepcopy(EXPECTED),
        "reason": "flaky", "diagnosis": "synthetic matching-input transient failure reproduction",
        "previous": prior, "resultEvidence": first["evidence"],
    }]
    return r


class ReleaseEvidence(unittest.TestCase):
    def result(self, report, expected=EXPECTED):
        r = mod.validate(report, expected)
        self.assertIs(r["release_approval"], False)
        self.assertIs(r["merge_approval"], False)
        self.assertIs(r["publish_approval"], False)
        return r

    def blocked(self, report, code, expected=EXPECTED):
        r = self.result(report, expected)
        self.assertEqual(r["status"], "BLOCKED")
        self.assertIn(code, r["errors"])
        return r

    def test_exact_pr_attached_checks_complete_not_release(self):
        r = self.result(valid())
        self.assertEqual(r["status"], "STRUCTURE_COMPLETE")
        self.assertEqual([x["status"] for x in r["required"]], ["PASS", "PASS"])
        self.assertTrue(all(x["evidence_accepted"] is True for x in r["required"]))
        self.assertFalse(any("verified" in x for x in r["required"]))

    def test_branch_ci_only_does_not_replace_pr_checks(self):
        r = valid()
        r["checks"][0]["source"] = "branch-ci"
        out = self.blocked(r, "REQUIRED_NOT_PR_ATTACHED")
        self.assertEqual(out["required"][0]["status"], "NOT RUN")

    def test_branch_ci_is_supplementary_with_exact_pr_checks(self):
        r = valid()
        r["checks"].append(check_row(EXPECTED["requiredChecks"][0], source="branch-ci"))
        self.assertEqual(self.result(r)["status"], "STRUCTURE_COMPLETE")

    def test_exact_base_head_pr_and_repo(self):
        for key, value in [("base", OTHER), ("head", OTHER), ("pr", 43), ("repo", "example/other")]:
            with self.subTest(key=key):
                r = valid()
                r["scope"][key] = value
                self.blocked(r, "SCOPE")

    def test_required_set_cannot_be_weakened(self):
        r = valid()
        r["scope"]["requiredChecks"].pop()
        r["checks"].pop()
        self.blocked(r, "SCOPE")

    def test_stale_row_head_or_base_block(self):
        for key in ["head", "base"]:
            with self.subTest(key=key):
                r = valid()
                r["checks"][1][key] = OTHER
                out = self.blocked(r, "REQUIRED_STALE")
                self.assertEqual(out["required"][1]["status"], "STALE")

    def test_non_success_states_are_never_pass(self):
        for status in ("FAIL", "PENDING", "SKIPPED", "CANCELLED", "NEUTRAL",
                       "NOT RUN", "STALE", "TIMED_OUT", "ACTION_REQUIRED"):
            with self.subTest(status=status):
                r = valid()
                r["checks"][0]["status"] = status
                out = self.blocked(r, "REQUIRED_NOT_PASS")
                self.assertEqual(out["required"][0]["status"], status)

    def test_missing_check_is_explicit_not_run(self):
        r = valid()
        r["checks"].pop()
        out = self.blocked(r, "REQUIRED_NOT_RUN")
        self.assertEqual(out["required"][1]["status"], "NOT RUN")

    def test_pass_requires_evidence(self):
        r = valid()
        r["checks"][0]["evidence"] = " "
        self.blocked(r, "CHECK_EVIDENCE")

    def test_duplicate_pr_check_is_ambiguous(self):
        r = valid()
        r["checks"].append(copy.deepcopy(r["checks"][0]))
        self.blocked(r, "DUPLICATE_CHECK")

    def test_unknown_status_or_source_fails_closed(self):
        for key, value in (("status", "SUCCESS"), ("source", "maybe-pr")):
            with self.subTest(key=key):
                r = valid()
                r["checks"][0][key] = value
                self.blocked(r, "CHECK_SCHEMA")

    def test_malformed_snapshot_fails_closed(self):
        self.blocked(None, "REPORT")
        r = valid()
        r["checks"] = {"id": "bad object"}
        self.blocked(r, "REPORT")
        r = valid()
        r["rechecks"] = "not a list"
        self.blocked(r, "REPORT")

    def test_invalid_expected_required_checks_or_hash(self):
        for change in ({"requiredChecks": []}, {"requiredChecks": ["one", "one"]},
                       {"head": "123"}, {"base": HEAD}, {"pr": True},
                       {"requiredChecks": ["bad\ud800id"]}):
            with self.subTest(change=change):
                e = dict(EXPECTED, **change)
                self.blocked(valid(), "EXPECTED_SCOPE", e)

    def test_one_diagnostic_recheck_is_valid(self):
        r = self.result(with_recheck())
        self.assertEqual(r["status"], "STRUCTURE_COMPLETE")
        self.assertEqual(r["required"][0]["attempt"], 2)

    def test_recheck_cannot_change_scope(self):
        for key, value in [("base", OTHER), ("head", OTHER), ("requiredChecks", ["Quality / verify"])]:
            with self.subTest(key=key):
                r = with_recheck()
                r["rechecks"][0]["scope"][key] = value
                self.blocked(r, "RECHECK_SCOPE")

    def test_second_attempt_requires_diagnostic_evidence(self):
        r = valid()
        r["checks"][0]["attempt"] = 2
        self.blocked(r, "RECHECK_MISSING")
        r = with_recheck()
        r["rechecks"][0]["diagnosis"] = ""
        self.blocked(r, "RECHECK_EVIDENCE")

    def test_recheck_is_bounded_and_not_a_skip_or_override(self):
        r = with_recheck()
        r["rechecks"].append(copy.deepcopy(r["rechecks"][0]))
        self.blocked(r, "RECHECK_LIMIT")
        r = with_recheck()
        r["checks"][0]["attempt"] = 3
        self.blocked(r, "CHECK_SCHEMA")
        r = with_recheck()
        r["rechecks"][0]["previous"]["status"] = "SKIPPED"
        self.blocked(r, "RECHECK_PREVIOUS")

    def test_recheck_must_be_pr_attached_and_link_to_current_result(self):
        r = with_recheck()
        r["rechecks"][0]["previous"]["source"] = "branch-ci"
        self.blocked(r, "RECHECK_PREVIOUS")
        r = with_recheck()
        r["rechecks"][0]["resultEvidence"] = "unrelated artefact"
        self.blocked(r, "RECHECK_RESULT")
        r = with_recheck()
        r["rechecks"][0]["previous"]["evidence"] = r["checks"][0]["evidence"]
        self.blocked(r, "RECHECK_RESULT")

    def test_recheck_current_pr_result_must_itself_pass(self):
        r = with_recheck()
        r["checks"][0]["status"] = "PENDING"
        self.blocked(r, "REQUIRED_NOT_PASS")

    def test_release_authority_cannot_be_injected(self):
        r = valid()
        r["release_approval"] = True
        out = self.blocked(r, "REPORT")
        self.assertIs(out["release_approval"], False)

    def test_pending_optional_check_cannot_change_independent_required_set(self):
        r = valid()
        r["checks"].append(check_row("Optional / diagnostics", status="PENDING"))
        self.assertEqual(self.result(r)["status"], "STRUCTURE_COMPLETE")
        self.assertEqual(len(self.result(r)["required"]), 2)

    def test_cli_valid_and_bad_input(self):
        with tempfile.TemporaryDirectory() as tmp:
            d = Path(tmp)
            report = d / "report.json"
            expected = d / "expected.json"
            report.write_text(json.dumps(valid()))
            expected.write_text(json.dumps(EXPECTED))
            args = [sys.executable, "-B", str(TOOL), str(report), str(expected)]
            out = subprocess.run(args, capture_output=True, text=True, check=False)
            self.assertEqual(out.returncode, 0)
            self.assertEqual(json.loads(out.stdout)["status"], "STRUCTURE_COMPLETE")
            report.write_text("{bad")
            out = subprocess.run(args, capture_output=True, text=True, check=False)
            self.assertEqual(out.returncode, 1)
            self.assertEqual(json.loads(out.stdout)["status"], "BLOCKED")
            self.assertIs(json.loads(out.stdout)["release_approval"], False)
            for raw in ('{"scope":{}, "scope":{},"checks":[],"rechecks":[]}', '{"x":NaN}',
                        '{"x":Infinity}', " " * (256 * 1024 + 1) + json.dumps(valid())):
                with self.subTest(raw=raw[:30]):
                    report.write_text(raw)
                    out = subprocess.run(args, capture_output=True, text=True, check=False)
                    self.assertEqual(out.returncode, 1)
                    self.assertIn("INVALID_INPUT", json.loads(out.stdout)["errors"])


if __name__ == "__main__":
    unittest.main()
