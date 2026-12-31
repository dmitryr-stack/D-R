"""Synthetic fixtures only: execution request metadata, never an actual agent run."""
import copy
import importlib.util
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

TOOL = Path(__file__).resolve().parents[1] / "tools/check_agent_envelope.py"
spec = importlib.util.spec_from_file_location("check_agent_envelope", TOOL)
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)

HEAD = "1" * 40
OTHER = "2" * 40
SCOPE = {
    "taskId": "case-ui",
    "revision": HEAD,
    "role": "developer",
    "actor": "worker-one",
    "mode": "worker",
    "implementationActor": "worker-one",
    "workspaceId": "synthetic-01",
    "allowedTools": ["read-file", "list-files", "search-local", "run-local-check", "write-file"],
    "readPaths": ["dist/freshbites", "tests"],
    "writePaths": ["dist/freshbites"],
    "budget": {"maxActions": 8, "maxSeconds": 120, "maxRetries": 1},
}
POLICY = {
    "externalApiCalls": False, "paidCalls": False, "approvalGranted": False,
    "permissionExpansion": False, "outboundActions": False,
    "persistentSessionAccess": False,
}


def valid(scope=SCOPE):
    return {
        "taskId": scope["taskId"], "revision": scope["revision"],
        "role": scope["role"], "actor": scope["actor"], "mode": scope["mode"],
        "implementationActor": scope["implementationActor"],
        "workspace": {
            "id": scope["workspaceId"], "mode": "isolated-synthetic",
            "syntheticDataOnly": True, "networkEnabled": False,
            "hostCredentials": False, "mountedHost": False,
        },
        "tools": scope["allowedTools"][:], "readPaths": scope["readPaths"][:],
        "writePaths": scope["writePaths"][:], "budget": copy.deepcopy(scope["budget"]),
        "policy": copy.deepcopy(POLICY), "receipt": None,
    }


def review_scope():
    return dict(SCOPE, mode="reviewer", role="engineering-ux-reviewer", actor="reviewer-two",
                allowedTools=["read-file", "list-files", "search-local", "inspect-evidence"],
                writePaths=[])


def event(seq=1, tool="read-file", path="dist/freshbites/fresh.js", status="PASS", **overrides):
    return dict({"seq": seq, "tool": tool, "path": path, "status": status,
                 "evidenceRef": "synthetic-artifact-1"}, **overrides)


def receipt(scope=SCOPE, **overrides):
    return dict({
        "taskId": scope["taskId"], "revision": scope["revision"], "actor": scope["actor"],
        "workspaceId": scope["workspaceId"], "elapsedSeconds": 5, "retries": 0,
        "verdict": "PASS", "events": [event()],
    }, **overrides)


class AgentEnvelope(unittest.TestCase):
    def result(self, envelope, expected=SCOPE):
        r = mod.validate(envelope, expected)
        for key in ("executionAuthorized", "permissionGranted", "releaseApproval"):
            self.assertIs(r[key], False)
        return r

    def blocked(self, envelope, code, expected=SCOPE):
        r = self.result(envelope, expected)
        self.assertEqual(r["status"], "BLOCKED")
        self.assertIn(code, r["errors"])
        self.assertFalse(r["receiptAccepted"])
        return r

    def test_preflight_has_no_execution_or_receipt_claim(self):
        r = self.result(valid())
        self.assertEqual(r["status"], "ENVELOPE_STRUCTURE_COMPLETE")
        self.assertEqual(r["receiptStatus"], "NOT RUN")
        self.assertFalse(r["receiptAccepted"])

    def test_exact_identity_role_and_revision(self):
        for key, value in [("revision", OTHER), ("role", "admin"), ("actor", "other"),
                           ("taskId", "other-task"), ("implementationActor", "other"), ("mode", "reviewer")]:
            with self.subTest(key=key):
                e = valid()
                e[key] = value
                self.blocked(e, "IDENTITY")

    def test_workspace_must_be_isolated_and_synthetic(self):
        for key, value in [("id", "other"), ("mode", "host"), ("syntheticDataOnly", False),
                           ("networkEnabled", True), ("hostCredentials", True), ("mountedHost", True)]:
            with self.subTest(key=key):
                e = valid()
                e["workspace"][key] = value
                self.blocked(e, "WORKSPACE")

    def test_no_paid_api_permissions_or_outbound_actions(self):
        for key in POLICY:
            with self.subTest(key=key):
                e = valid()
                e["policy"][key] = True
                self.blocked(e, "POLICY")
        e = valid()
        del e["policy"]["externalApiCalls"]
        e["policy"]["unused"] = False
        self.blocked(e, "POLICY")

    def test_capability_scope_may_only_narrow(self):
        e = valid()
        e["tools"] = ["read-file"]
        e["readPaths"] = ["dist/freshbites/fresh.js"]
        e["writePaths"] = []
        e["budget"]["maxActions"] = 2
        self.assertEqual(self.result(e)["status"], "ENVELOPE_STRUCTURE_COMPLETE")

    def test_unknown_tools_and_untrusted_tools_block(self):
        e = valid()
        e["tools"].append("terminal")
        self.blocked(e, "TOOLS")
        e = valid()
        e["tools"].append("inspect-evidence")
        self.blocked(e, "TOOLS")

    def test_path_scope_no_prefix_alias_or_upward_expansion(self):
        for p in ["dist/freshbites-other", "dist", "other"]:
            with self.subTest(p=p):
                e = valid()
                e["writePaths"] = [p]
                self.blocked(e, "PATH_SCOPE")

    def test_unsafe_paths_block(self):
        for p in ["/tmp/public", "../dist", "dist/freshbites/../private", "dist\\freshbites",
                  "dist/freshbites/.git/config", "dist/freshbites/.env", "dist/freshbites/.ssh/id_rsa",
                  "dist/freshbites/.codex/sessions/private", "dist/freshbites//fresh.js", "dist/freshbites/x.pem"]:
            with self.subTest(p=p):
                e = valid()
                e["readPaths"] = [p]
                self.blocked(e, "PATHS")

    def test_write_needs_explicit_tool_and_scoped_read(self):
        e = valid()
        e["tools"].remove("write-file")
        self.blocked(e, "WRITE_BOUNDARY")
        e = valid()
        e["readPaths"] = ["tests"]
        self.blocked(e, "WRITE_BOUNDARY")

    def test_budget_finite_positive_bounded_by_trusted_scope(self):
        for key, value in [("maxActions", 0), ("maxActions", 9), ("maxActions", True),
                           ("maxSeconds", float("inf")), ("maxSeconds", 121), ("maxRetries", 2),
                           ("maxRetries", -1)]:
            with self.subTest(key=key):
                e = valid()
                e["budget"][key] = value
                self.blocked(e, "BUDGET")

    def test_invalid_trusted_scope_rejected_too(self):
        for change in ({"revision": "new"}, {"allowedTools": ["external-api"]},
                       {"writePaths": ["../workspace"]}, {"budget": {"maxActions": 10000,
                                                                   "maxSeconds": 1, "maxRetries": 0}}):
            with self.subTest(change=change):
                expected = dict(SCOPE, **change)
                self.blocked(valid(), "TRUSTED_SCOPE", expected)

    def test_independent_readonly_review_scope(self):
        s = review_scope()
        self.assertEqual(self.result(valid(s), s)["status"], "ENVELOPE_STRUCTURE_COMPLETE")
        same = dict(s, actor=" Worker-One ")
        self.blocked(valid(same), "TRUSTED_SCOPE", same)
        writable = dict(s, allowedTools=s["allowedTools"] + ["write-file"], writePaths=["dist/freshbites"])
        self.blocked(valid(writable), "TRUSTED_SCOPE", writable)
        fake = dict(s, role="engineering-made-up-role")
        self.blocked(valid(fake), "TRUSTED_SCOPE", fake)

    def test_reviewer_cannot_add_test_execution_or_write(self):
        s = review_scope()
        for tool in ("run-local-check", "write-file"):
            e = valid(s)
            e["tools"].append(tool)
            self.blocked(e, "TOOLS", s)

    def test_receipt_identity_and_budget(self):
        for key, value in [("revision", OTHER), ("actor", "other"), ("taskId", "other"),
                           ("workspaceId", "host"), ("elapsedSeconds", 121), ("retries", 2)]:
            with self.subTest(key=key):
                e = valid()
                e["receipt"] = receipt(**{key: value})
                self.blocked(e, "RECEIPT_SCOPE" if key in {"revision","actor","taskId","workspaceId"}
                             else "RECEIPT_BUDGET")

    def test_receipt_declared_pass_is_metadata_not_execution(self):
        e = valid()
        e["receipt"] = receipt(events=[event(), event(2, "write-file")])
        r = self.result(e)
        self.assertEqual(r["status"], "ENVELOPE_STRUCTURE_COMPLETE")
        self.assertEqual(r["receiptStatus"], "DECLARED_PASS")
        self.assertTrue(r["receiptAccepted"])

    def test_receipt_event_scope_and_allowed_tool(self):
        for ev, reason in [(event(path="dist/salon/file.js"), "EVENT_SCOPE"),
                           (event(tool="shell"), "EVENT_TOOL"),
                           (event(tool="write-file", path="tests/one.js"), "EVENT_SCOPE"),
                           (event(path="../private"), "EVENT_SCOPE")]:
            with self.subTest(ev=ev):
                e = valid()
                e["receipt"] = receipt(events=[ev])
                self.blocked(e, reason)

    def test_receipt_cannot_claim_pass_without_evidence_or_success(self):
        for events in [[], [event(evidenceRef="")], [event(status="FAIL")], [event(status="NOT RUN", evidenceRef="")]]:
            with self.subTest(events=events):
                e = valid()
                e["receipt"] = receipt(events=events)
                self.blocked(e, "RECEIPT_PASS")

    def test_receipt_events_are_finite_and_gapless(self):
        e = valid()
        e["receipt"] = receipt(events=[event(i+1) for i in range(9)])
        self.blocked(e, "RECEIPT_BUDGET")
        for seq in [2, True]:
            e = valid()
            e["receipt"] = receipt(events=[event(seq)])
            self.blocked(e, "EVENT_SEQUENCE")

    def test_malformed_receipt_does_not_throw(self):
        e = valid()
        e["receipt"] = receipt(verdict="CHANGES REQUIRED", events=[event(status=[])])
        self.blocked(e, "EVENT_SCHEMA")

    def test_write_tool_without_any_write_scope_is_ambiguous(self):
        e = valid()
        e["writePaths"] = []
        self.blocked(e, "WRITE_BOUNDARY")

    def test_receipt_not_run_distinct_from_pass(self):
        e = valid()
        e["receipt"] = receipt(verdict="NOT RUN", elapsedSeconds=0, events=[])
        r = self.result(e)
        self.assertEqual(r["receiptStatus"], "NOT RUN")
        self.assertFalse(r["receiptAccepted"])
        e["receipt"]["events"] = [event()]
        self.blocked(e, "RECEIPT_NOT_RUN")

    def test_receipt_changes_required_never_pass(self):
        e = valid()
        e["receipt"] = receipt(verdict="CHANGES REQUIRED", events=[event(status="FAIL")])
        r = self.result(e)
        self.assertEqual(r["status"], "ENVELOPE_STRUCTURE_COMPLETE")
        self.assertEqual(r["receiptStatus"], "DECLARED_CHANGES_REQUIRED")
        self.assertTrue(r["receiptAccepted"])

    def test_schema_rejects_implicit_approval_or_raw_event_payload(self):
        e = valid()
        e["executionAuthorized"] = True
        self.blocked(e, "REQUEST")
        e = valid()
        e["receipt"] = receipt(events=[event(command="unapproved command")])
        self.blocked(e, "EVENT_SCHEMA")

    def test_cli_valid_and_bounded_invalid_json(self):
        with tempfile.TemporaryDirectory() as tmp:
            d = Path(tmp)
            a, b = d/"envelope.json", d/"expected.json"
            a.write_text(json.dumps(valid()))
            b.write_text(json.dumps(SCOPE))
            args = [sys.executable, "-B", str(TOOL), str(a), str(b)]
            out = subprocess.run(args,capture_output=True,text=True,check=False)
            self.assertEqual(out.returncode,0)
            self.assertEqual(json.loads(out.stdout)["receiptStatus"],"NOT RUN")
            for raw in ('{bad', '{"taskId":"a","taskId":"b"}', '{"x":NaN}', " "*(256*1024+1)):
                a.write_text(raw)
                out = subprocess.run(args,capture_output=True,text=True,check=False)
                self.assertEqual(out.returncode,1)
                self.assertEqual(json.loads(out.stdout)["status"],"BLOCKED")
                self.assertFalse(json.loads(out.stdout)["executionAuthorized"])


if __name__ == "__main__":
    unittest.main()
