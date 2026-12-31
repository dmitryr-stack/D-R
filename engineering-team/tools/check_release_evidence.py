"""Offline PR-attached CI evidence shape gate. No API, authentication or release authority."""
import json
from pathlib import Path
import re
import sys

SHA = re.compile(r"[0-9a-f]{40}")
REPO = re.compile(r"[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+")
SCOPE_KEYS = {"repo", "pr", "base", "head", "requiredChecks"}
ROW_KEYS = {"id", "source", "base", "head", "status", "attempt", "evidence"}
RECHECK_KEYS = {"id", "scope", "reason", "diagnosis", "previous", "resultEvidence"}
STATES = {"PASS", "FAIL", "PENDING", "SKIPPED", "CANCELLED", "NEUTRAL",
          "NOT RUN", "STALE", "TIMED_OUT", "ACTION_REQUIRED"}
RETRYABLE = {"FAIL", "TIMED_OUT"}
MAX_INPUT_BYTES = 256 * 1024


def text(value):
    return isinstance(value, str) and bool(value.strip())


def check_id(value):
    return text(value) and value == value.strip() and len(value) <= 200 and not any(
        ord(ch) < 32 or ord(ch) == 127 or 0xD800 <= ord(ch) <= 0xDFFF for ch in value
    )


def sha(value):
    return isinstance(value, str) and SHA.fullmatch(value) is not None


def scope_valid(scope):
    if not isinstance(scope, dict) or set(scope) != SCOPE_KEYS:
        return False
    ids = scope["requiredChecks"]
    return (
        isinstance(scope["repo"], str) and REPO.fullmatch(scope["repo"]) is not None
        and type(scope["pr"]) is int and scope["pr"] > 0
        and sha(scope["base"]) and sha(scope["head"]) and scope["base"] != scope["head"]
        and isinstance(ids, list) and bool(ids)
        and all(check_id(i) for i in ids) and len(ids) == len(set(ids))
    )


def row_valid(row):
    return (
        isinstance(row, dict) and set(row) == ROW_KEYS
        and check_id(row["id"]) and isinstance(row["source"], str)
        and row["source"] in {"pr-attached", "branch-ci"}
        and sha(row["base"]) and sha(row["head"])
        and isinstance(row["status"], str) and row["status"] in STATES
        and type(row["attempt"]) is int and row["attempt"] in {1, 2}
        and isinstance(row["evidence"], str)
    )


def same_revision(row, expected):
    return row["base"] == expected["base"] and row["head"] == expected["head"]


def result(errors, required=None, branch_count=0):
    return {
        "status": "BLOCKED" if errors else "STRUCTURE_COMPLETE",
        "errors": sorted(set(errors)),
        "required": required if required is not None else [],
        "supplemental_branch_checks": branch_count,
        "release_approval": False,
        "merge_approval": False,
        "publish_approval": False,
    }


def validate(report, expected):
    """Expected scope is independently captured by the authorized caller; no provider proof."""
    if not scope_valid(expected):
        return result(["EXPECTED_SCOPE"])
    missing = [{"id": name, "status": "NOT RUN", "attempt": None, "evidence_accepted": False}
               for name in expected["requiredChecks"]]
    if (not isinstance(report, dict) or set(report) != {"scope", "checks", "rechecks"}
            or not isinstance(report["checks"], list) or not isinstance(report["rechecks"], list)):
        return result(["REPORT"], missing)
    if not scope_valid(report["scope"]) or report["scope"] != expected:
        return result(["SCOPE"], missing)

    errors, indexed, duplicates, bad_checks = [], {}, set(), set()
    for row in report["checks"]:
        if not row_valid(row):
            errors.append("CHECK_SCHEMA")
            continue
        key = (row["source"], row["id"])
        if key in indexed:
            errors.append("DUPLICATE_CHECK")
            duplicates.add(key)
            continue
        indexed[key] = row
        if row["status"] == "PASS" and not text(row["evidence"]):
            errors.append("CHECK_EVIDENCE")
            bad_checks.add(key)

    # A retry is only diagnostic evidence, not an override. The current PR
    # row must itself be independently reported as an exact-head PASS.
    rechecks, bad_rechecks, retry_seen = {}, set(), set()
    required_ids = set(expected["requiredChecks"])
    for recheck in report["rechecks"]:
        if (not isinstance(recheck, dict) or set(recheck) != RECHECK_KEYS
                or not check_id(recheck["id"]) or recheck["id"] not in required_ids):
            errors.append("RECHECK_SCHEMA")
            continue
        key = recheck["id"]
        before_count = len(errors)
        if key in retry_seen:
            errors.append("RECHECK_LIMIT")
            bad_rechecks.add(key)
            continue
        retry_seen.add(key)
        if not scope_valid(recheck["scope"]) or recheck["scope"] != expected:
            errors.append("RECHECK_SCOPE")
        if (not isinstance(recheck["reason"], str) or recheck["reason"] not in {"flaky", "transient-infra"}
                or not text(recheck["diagnosis"])):
            errors.append("RECHECK_EVIDENCE")
        previous = recheck["previous"]
        previous_ok = (row_valid(previous) and previous["source"] == "pr-attached"
                       and previous["id"] == key and previous["attempt"] == 1
                       and same_revision(previous, expected) and previous["status"] in RETRYABLE
                       and text(previous["evidence"]))
        if not previous_ok:
            errors.append("RECHECK_PREVIOUS")
        current = indexed.get(("pr-attached", key))
        if (not current or current["attempt"] != 2 or not same_revision(current, expected)
                or not text(recheck["resultEvidence"])
                or current["evidence"] != recheck["resultEvidence"]
                or (previous_ok and previous["evidence"] == current["evidence"])):
            errors.append("RECHECK_RESULT")
        if len(errors) == before_count:
            rechecks[key] = recheck
        else:
            bad_rechecks.add(key)

    required = []
    for name in expected["requiredChecks"]:
        k = ("pr-attached", name)
        row = indexed.get(k)
        state = "NOT RUN"
        attempt = None
        verified = False
        if not row:
            errors.append("REQUIRED_NOT_PR_ATTACHED" if ("branch-ci", name) in indexed
                          else "REQUIRED_NOT_RUN")
        else:
            attempt = row["attempt"]
            state = row["status"]
            if not same_revision(row, expected):
                state = "STALE"
                errors.append("REQUIRED_STALE")
            elif state != "PASS":
                errors.append("REQUIRED_NOT_PASS")
            elif k in duplicates or k in bad_checks or name in bad_rechecks:
                state = "NOT VERIFIED"
            elif attempt == 2 and name not in rechecks:
                state = "NOT VERIFIED"
                errors.append("RECHECK_MISSING")
            else:
                verified = True
        required.append({"id": name, "status": state, "attempt": attempt, "evidence_accepted": verified})
    return result(errors, required, sum(source == "branch-ci" for source, _ in indexed))


def _no_duplicate_keys(pairs):
    obj = {}
    for key, value in pairs:
        if key in obj:
            raise ValueError("ambiguous JSON")
        obj[key] = value
    return obj


def _reject_constant(_value):
    raise ValueError("nonfinite JSON value")


def _load(path):
    with Path(path).open("rb") as stream:
        raw = stream.read(MAX_INPUT_BYTES + 1)
    if len(raw) > MAX_INPUT_BYTES:
        raise ValueError("input too large")
    return json.loads(raw.decode("utf-8"), object_pairs_hook=_no_duplicate_keys,
                      parse_constant=_reject_constant)


def main(argv=None):
    argv = sys.argv[1:] if argv is None else argv
    try:
        if len(argv) != 2:
            raise ValueError("expected two input files")
        report, expected = map(_load, argv)
        outcome = validate(report, expected)
    except (OSError, ValueError, UnicodeError, RecursionError):
        outcome = result(["INVALID_INPUT"])
    print(json.dumps(outcome, ensure_ascii=True, indent=2))
    return 0 if outcome["status"] == "STRUCTURE_COMPLETE" else 1


if __name__ == "__main__":
    sys.exit(main())
