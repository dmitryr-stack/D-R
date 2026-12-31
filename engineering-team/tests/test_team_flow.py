import hashlib
import json
import os
import unittest
from pathlib import Path
import tomllib

TEAM = Path(__file__).resolve().parents[1]
OVERLAY_ROOT = TEAM.parent
ROOT = Path(os.environ.get("DR_ROLE_BASE", OVERLAY_ROOT)).resolve()
ROLE_CARDS = {p.relative_to(ROOT).as_posix():p for p in (ROOT / ".codex/agents").glob("*.toml")}
for p in (OVERLAY_ROOT / ".codex/agents").glob("*.toml"):
    ROLE_CARDS[p.relative_to(OVERLAY_ROOT).as_posix()] = p
REGISTRY = json.loads((TEAM / "TOOL-REGISTRY.json").read_text())
FLOW = json.loads((TEAM / "TEAM-FLOW.json").read_text())
TOOLS = {tool["name"]: tool for tool in REGISTRY["tools"]}


class TeamFlow(unittest.TestCase):
    def test_registry_unique_and_supported(self):
        self.assertEqual(len(REGISTRY["tools"]), len(TOOLS))
        modes = {"active", "active-local-pilot", "applied", "evaluated", "available-reference", "not-connected"}
        self.assertTrue(all(tool["mode"] in modes for tool in TOOLS.values()))

    def test_all_thirty_role_files(self):
        mapped = [r["implementation"] for r in FLOW["roles"].values()
                  if r["implementation"].startswith(".codex/agents/")]
        self.assertEqual(len(mapped), 30)
        self.assertEqual(set(mapped), set(ROLE_CARDS))
        for rel in mapped:
            card = tomllib.loads(ROLE_CARDS[rel].read_text())
            self.assertEqual(set(card), {"name", "description", "developer_instructions"})
            self.assertEqual(card["name"], Path(rel).stem)
            self.assertNotIn("model", card)
            self.assertIn("no", card["developer_instructions"].lower())

    def test_new_role_scope_and_safety(self):
        required = {
            "product": "business acceptance",
            "mobile-platform": "safe-area",
            "design-system": "six distinct identities",
            "motion-assets": "actual 3D geometry",
            "accessibility": "VoiceOver/TalkBack",
            "release-devops": "explicit owner release gate",
            "frontend-state": "stable node identity",
            "backend-contract": "request schema",
            "migration-history": "ordered D1 migrations",
            "pwa-cache": "cache name/version",
            "localization": "DE/EN/RU",
            "product-copy": "drafts do not imply submitted orders/bookings",
            "usability-research": "consent-safe task protocols",
            "brand-identity": "six case identity separation",
            "pixel-layout": "320/390/430px",
            "test-automation": "deterministic fixture construction",
            "privacy-minimization": "minimization and privacy-by-design",
            "license-governance": "SOURCE-INDEX.json",
            "observability": "synthetic traces",
            "build-reproducibility": "source-to-output parity",
            "customer-handoff": "tested-versus-not-tested statements",
        }
        self.assertEqual(FLOW["roleTemplates"]["existing"], 15)
        self.assertEqual(FLOW["roleTemplates"]["new"], 15)
        self.assertEqual(FLOW["roleTemplates"]["total"], 30)
        self.assertFalse(FLOW["roleTemplates"]["runtimeExecutionVerified"])
        self.assertFalse(FLOW["roleTemplates"]["autonomousProvider"])
        generated = {key for key, role in FLOW["roles"].items() if role.get("mode") == "local-role-template"}
        self.assertEqual(generated, set(required))
        for key, phrase in required.items():
            role = FLOW["roles"][key]
            self.assertFalse(role["runtimeExecutionVerified"])
            card = tomllib.loads(ROLE_CARDS[role["implementation"]].read_text())
            self.assertEqual(set(card), {"name", "description", "developer_instructions"})
            self.assertEqual(card["name"], Path(role["implementation"]).stem)
            instr = card["developer_instructions"]
            for marker in (phrase,"PASS / CHANGES REQUIRED / NOT RUN","exact revision/scope",
                           "Do not switch provider/model","read-only by instruction",
                           "parent permissions still apply"):
                self.assertIn(marker, instr, key)
            self.assertNotIn("api_key", instr.lower())

    def test_exact_rc208_base_and_original_new_cards(self):
        manifest = json.loads((TEAM / "ROLE-EXTENSION-RC208.json").read_text())
        self.assertEqual(len(manifest["priorRoles"]), 15)
        self.assertEqual(len(manifest["newRoles"]), 15)
        prior = set(manifest["priorRoles"])
        for rel, expected in manifest["priorRoles"].items():
            self.assertEqual(hashlib.sha256(ROLE_CARDS[rel].read_bytes()).hexdigest(), expected,
                             "prior role changed: "+rel)
        new = {r["path"] for r in manifest["newRoles"]}
        self.assertEqual(len(new), 15)
        self.assertFalse(prior & new)
        self.assertEqual(prior | new, set(ROLE_CARDS))
        for r in manifest["newRoles"]:
            self.assertEqual(FLOW["roles"][r["id"]]["implementation"], r["path"])
            self.assertIn("no upstream code imported", r["origin"])
            self.assertIn("runtime execution not verified", r["status"])
        index = manifest["sourceIndex"]
        self.assertEqual(hashlib.sha256((ROOT / index["path"]).read_bytes()).hexdigest(), index["sha256"],
                         "SOURCE-INDEX provenance changed")

    def test_role_templates_status_consistent(self):
        entry = TOOLS["Codex / internal engineering roles"]["roleTemplates"]
        self.assertEqual(entry["total"], 30)
        self.assertEqual(entry["existing"] + entry["proposedLocal"], 30)
        self.assertEqual(entry["mode"], "local-role-templates")
        self.assertFalse(entry["newRuntimeExecutionVerified"])
        self.assertIn("no new autonomous providers", TOOLS["Agency Agents"]["evidence"])

    def test_routes_match_registry_modes(self):
        expected = {"existing": "active", "method-only": "applied", "local-pilot": "active-local-pilot",
                    "reference": "available-reference", "evaluated": "evaluated", "disabled": "not-connected"}
        for row in FLOW["toolRoutes"]:
            self.assertEqual(TOOLS[row["tool"]]["mode"], expected[row["route"]], row["tool"])
            self.assertTrue(set(row["roles"]) <= set(FLOW["roles"]))
        route_tools = {r["tool"] for r in FLOW["toolRoutes"]}
        self.assertEqual(len(route_tools), len(FLOW["toolRoutes"]))
        stage_tools = {s["tool"] for s in FLOW["hubStages"]} & set(TOOLS)
        self.assertEqual(route_tools | stage_tools, set(TOOLS))

    def test_disabled_tools_have_no_assignment(self):
        for name in (t["name"] for t in TOOLS.values() if t["mode"] == "not-connected"):
            row = next(r for r in FLOW["toolRoutes"] if r["tool"] == name)
            self.assertEqual(row["route"], "disabled")
            self.assertEqual(row["roles"], [])
            self.assertIsNone(row["input"])
            self.assertIsNone(row["output"])

    def test_agency_is_not_an_active_provider(self):
        row = next(r for r in FLOW["toolRoutes"] if r["tool"] == "Agency Agents")
        self.assertEqual(row["route"], "method-only")
        self.assertEqual(set(row["roles"]), set(FLOW["roles"]) - {"coordinator", "developer"})
        self.assertIn("no external execution", row["output"])

    def test_hub_edges_release_gate(self):
        path = ["tool", "role", "github", "ci", "drive", "sites"]
        self.assertEqual([(e["from"], e["to"]) for e in FLOW["edges"]], list(zip(path, path[1:])))
        self.assertEqual([s["id"] for s in FLOW["hubStages"]], path[2:])
        stages = {s["id"]: s for s in FLOW["hubStages"]}
        for stage in ("github", "drive", "sites"):
            self.assertEqual(TOOLS[stages[stage]["tool"]]["mode"], "active")
        self.assertIn("exact-head", stages["ci"]["gate"])
        self.assertIn("explicit owner approval", stages["sites"]["gate"])
        self.assertIn("not a deployment trigger", FLOW["edges"][-1]["kind"])

    def test_policy_no_new_permission(self):
        for key in ("paidOverage", "autoInstallExternalTools", "sharePrivateSessions"):
            self.assertIs(FLOW["policy"][key], False)
            self.assertIs(REGISTRY["policy"][key], False)
        self.assertIs(FLOW["policy"]["externalProviderExecution"], False)
        self.assertIs(FLOW["policy"]["publishRequiresOwnerApproval"], True)
        self.assertIs(FLOW["policy"]["mergeRequiresOwnerReleaseWorkflow"], True)
        self.assertIs(REGISTRY["policy"]["publishRequiresOwnerApproval"], True)

if __name__ == "__main__":
    unittest.main()
