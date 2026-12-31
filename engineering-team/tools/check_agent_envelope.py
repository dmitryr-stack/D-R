"""Offline agent request/receipt metadata check; NOT an executor or sandbox."""
import json
from pathlib import Path
import re
import sys

SHA = re.compile(r"[a-f0-9]{40}")
ID = re.compile(r"[A-Za-z0-9][A-Za-z0-9_-]{0,63}")
PART = re.compile(r"[A-Za-z0-9._-]{1,128}")
EVIDENCE_ID = re.compile(r"[A-Za-z0-9][A-Za-z0-9._-]{0,127}")
READ_TOOLS = {"read-file", "list-files", "search-local", "inspect-evidence"}
TOOLS = READ_TOOLS | {"run-local-check", "write-file"}
POLICY = {"externalApiCalls", "paidCalls", "approvalGranted", "permissionExpansion",
          "outboundActions", "persistentSessionAccess"}
IDENTITY = {"taskId", "revision", "role", "actor", "mode", "implementationActor"}
TRUSTED_KEYS = IDENTITY | {"workspaceId", "allowedTools", "readPaths", "writePaths", "budget"}
REQUEST_KEYS = IDENTITY | {"workspace", "tools", "readPaths", "writePaths", "budget", "policy", "receipt"}
WORKSPACE_KEYS = {"id", "mode", "syntheticDataOnly", "networkEnabled", "hostCredentials", "mountedHost"}
BUDGET_KEYS = {"maxActions", "maxSeconds", "maxRetries"}
RECEIPT_KEYS = {"taskId", "revision", "actor", "workspaceId", "elapsedSeconds", "retries", "verdict", "events"}
EVENT_KEYS = {"seq", "tool", "path", "status", "evidenceRef"}
MAX_INPUT_BYTES = 256 * 1024
MAX_PATHS = 64
MAX_ACTIONS = 128
MAX_SECONDS = 3600
MAX_RETRIES = 2
REVIEW_ROLE_DIR = Path(__file__).resolve().parents[2] / ".codex/agents"


def match(regex, value):
    return isinstance(value, str) and regex.fullmatch(value) is not None


def identifier(value):
    return match(ID, value)


def keys(value, expected):
    return isinstance(value, dict) and set(value) == expected


def path_ok(value):
    """Lexical project-relative paths; no filesystem lookup or symlink claim."""
    if not isinstance(value, str) or not 1 <= len(value) <= 512:
        return False
    for part in value.split("/"):
        lower = part.casefold()
        if (not match(PART, part) or part in {".", ".."} or part.endswith(".")
                or lower in {".git", ".ssh", ".aws", ".gnupg", ".config", "sessions",
                             "transcripts", "credentials", "secrets", "id_rsa", "id_ed25519"}
                or lower.startswith(".env") or lower.endswith((".key", ".pem", ".p12", ".pfx", ".kdbx"))):
            return False
    return True


def unique_list(value, check, limit):
    return (isinstance(value, list) and len(value) <= limit and all(check(x) for x in value)
            and len({x.casefold() for x in value}) == len(value))


def tool_ok(tool):
    return isinstance(tool, str) and tool in TOOLS


def within(path, scopes):
    return any(path == scope or path.startswith(scope + "/") for scope in scopes)


def budget_ok(b):
    return (
        keys(b, BUDGET_KEYS)
        and type(b["maxActions"]) is int and 1 <= b["maxActions"] <= MAX_ACTIONS
        and type(b["maxSeconds"]) is int and 1 <= b["maxSeconds"] <= MAX_SECONDS
        and type(b["maxRetries"]) is int and 0 <= b["maxRetries"] <= MAX_RETRIES
    )


def identity_ok(v):
    if (not all(identifier(v.get(x)) for x in ("taskId", "role", "actor", "implementationActor"))
            or not match(SHA, v.get("revision"))):
        return False
    actor, author = v["actor"].casefold(), v["implementationActor"].casefold()
    # Existing D | R developer is the worker. Engineering cards are review roles.
    if v.get("mode") == "worker":
        return v["role"] == "developer" and actor == author
    if v.get("mode") == "reviewer":
        card = REVIEW_ROLE_DIR / (v["role"] + ".toml")
        return (v["role"].startswith("engineering-") and actor != author
                and card.is_file() and not card.is_symlink())
    return False


def trusted_ok(s):
    if (not keys(s, TRUSTED_KEYS) or not identity_ok(s) or not identifier(s["workspaceId"])
            or not unique_list(s["allowedTools"], tool_ok, len(TOOLS)) or not s["allowedTools"]
            or not unique_list(s["readPaths"], path_ok, MAX_PATHS) or not s["readPaths"]
            or not unique_list(s["writePaths"], path_ok, MAX_PATHS) or not budget_ok(s["budget"])):
        return False
    if s["mode"] == "reviewer":
        return not s["writePaths"] and set(s["allowedTools"]) <= READ_TOOLS
    return (bool(s["writePaths"]) == ("write-file" in s["allowedTools"])
            and all(within(p, s["readPaths"]) for p in s["writePaths"]))


def workspace_ok(w, expected):
    return (keys(w, WORKSPACE_KEYS) and w["id"] == expected["workspaceId"]
            and w["mode"] == "isolated-synthetic" and w["syntheticDataOnly"] is True
            and all(w[k] is False for k in ("networkEnabled", "hostCredentials", "mountedHost")))


def result(errors=(), receipt_status="NOT RUN"):
    errors = sorted(set(errors))
    return {
        "status": "BLOCKED" if errors else "ENVELOPE_STRUCTURE_COMPLETE",
        "errors": errors,
        "receiptStatus": "NOT ACCEPTED" if errors else receipt_status,
        "receiptAccepted": not errors and receipt_status.startswith("DECLARED_"),
        "executionAuthorized": False,
        "permissionGranted": False,
        "releaseApproval": False,
    }


def check_receipt(receipt, envelope):
    errors = []
    if receipt is None:
        return errors, "NOT RUN"
    if not keys(receipt, RECEIPT_KEYS):
        return ["RECEIPT_SCHEMA"], "NOT RUN"
    if (any(receipt[k] != envelope[k] for k in ("taskId", "revision", "actor"))
            or receipt["workspaceId"] != envelope["workspace"]["id"]):
        errors.append("RECEIPT_SCOPE")
    b = envelope["budget"]
    seconds, retries, events = receipt["elapsedSeconds"], receipt["retries"], receipt["events"]
    if (type(seconds) is not int or not 0 <= seconds <= b["maxSeconds"]
            or type(retries) is not int or not 0 <= retries <= b["maxRetries"]
            or not isinstance(events, list) or len(events) > b["maxActions"]):
        errors.append("RECEIPT_BUDGET")
    verdict = receipt["verdict"]
    if not isinstance(verdict, str) or verdict not in {"PASS", "CHANGES REQUIRED", "NOT RUN"}:
        errors.append("RECEIPT_SCHEMA")
    if errors:
        return errors, "NOT RUN"
    for seq, row in enumerate(events, 1):
        if not keys(row, EVENT_KEYS) or not isinstance(row["status"], str) or row["status"] not in {"PASS", "FAIL", "NOT RUN"}:
            errors.append("EVENT_SCHEMA")
            continue
        if type(row["seq"]) is not int or row["seq"] != seq:
            errors.append("EVENT_SEQUENCE")
        if not tool_ok(row["tool"]) or row["tool"] not in envelope["tools"]:
            errors.append("EVENT_TOOL")
        elif envelope["mode"] == "reviewer" and row["tool"] not in READ_TOOLS:
            errors.append("EVENT_TOOL")
        scopes = envelope["writePaths"] if row["tool"] == "write-file" else envelope["readPaths"]
        if not path_ok(row["path"]) or not within(row["path"], scopes):
            errors.append("EVENT_SCOPE")
        if row["status"] == "NOT RUN":
            if row["evidenceRef"] != "":
                errors.append("EVENT_EVIDENCE")
        elif not match(EVIDENCE_ID, row["evidenceRef"]):
            errors.append("EVENT_EVIDENCE")
    if verdict == "PASS":
        if (not events or errors or any(row["status"] != "PASS" for row in events)):
            errors.append("RECEIPT_PASS")
        return errors, "DECLARED_PASS"
    if verdict == "NOT RUN":
        if events or seconds or retries:
            errors.append("RECEIPT_NOT_RUN")
        return errors, "NOT RUN"
    if not events or not any(isinstance(row, dict) and isinstance(row.get("status"), str)
                             and row["status"] in {"PASS", "FAIL"} for row in events):
        errors.append("RECEIPT_EVIDENCE")
    return errors, "DECLARED_CHANGES_REQUIRED"


def validate(envelope, expected):
    """Validate metadata against a separate caller-supplied trusted scope; no action."""
    if not trusted_ok(expected):
        return result(["TRUSTED_SCOPE"])
    if not keys(envelope, REQUEST_KEYS):
        return result(["REQUEST"])
    errors = []
    if not identity_ok(envelope) or any(envelope[k] != expected[k] for k in IDENTITY):
        errors.append("IDENTITY")
    if not workspace_ok(envelope["workspace"], expected):
        errors.append("WORKSPACE")
    if not keys(envelope["policy"], POLICY) or any(v is not False for v in envelope["policy"].values()):
        errors.append("POLICY")
    tools, reads, writes = envelope["tools"], envelope["readPaths"], envelope["writePaths"]
    tools_ok = unique_list(tools, tool_ok, len(TOOLS)) and bool(tools)
    paths_ok = unique_list(reads, path_ok, MAX_PATHS) and bool(reads) and unique_list(writes, path_ok, MAX_PATHS)
    if not tools_ok or not set(tools) <= set(expected["allowedTools"]):
        errors.append("TOOLS")
    if not paths_ok:
        errors.append("PATHS")
    else:
        if (not all(within(p, expected["readPaths"]) for p in reads)
                or not all(within(p, expected["writePaths"]) for p in writes)):
            errors.append("PATH_SCOPE")
        if (tools_ok and bool(writes) != ("write-file" in tools)
                or writes and (not tools_ok or not all(within(p, reads) for p in writes))):
            errors.append("WRITE_BOUNDARY")
    if expected["mode"] == "reviewer" and (writes or (tools_ok and not set(tools) <= READ_TOOLS)):
        errors.append("REVIEWER_BOUNDARY")
    if (not budget_ok(envelope["budget"]) or any(envelope["budget"][k] > expected["budget"][k] for k in BUDGET_KEYS)):
        errors.append("BUDGET")
    if errors:
        return result(errors)
    receipt_errors, receipt_status = check_receipt(envelope["receipt"], envelope)
    return result(receipt_errors, receipt_status)


def unique_object(items):
    obj = {}
    for key, value in items:
        if key in obj:
            raise ValueError("ambiguous JSON")
        obj[key] = value
    return obj


def reject_constant(_value):
    raise ValueError("nonfinite JSON value")


def load(path):
    with Path(path).open("rb") as stream:
        raw = stream.read(MAX_INPUT_BYTES + 1)
    if len(raw) > MAX_INPUT_BYTES:
        raise ValueError("input too large")
    return json.loads(raw.decode("utf-8"), object_pairs_hook=unique_object, parse_constant=reject_constant)


def main(argv=None):
    argv = sys.argv[1:] if argv is None else argv
    try:
        if len(argv) != 2:
            raise ValueError("expected envelope and trusted scope files")
        response = validate(load(argv[0]), load(argv[1]))
    except (OSError, ValueError, UnicodeError, RecursionError, TypeError):
        response = result(["INVALID_INPUT"])
    print(json.dumps(response, ensure_ascii=True, indent=2))
    return 0 if response["status"] == "ENVELOPE_STRUCTURE_COMPLETE" else 1


if __name__ == "__main__":
    sys.exit(main())
