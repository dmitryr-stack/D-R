"""Lint a local teaching checkpoint; declared evidence is never verified here.

Method adapted from Cursor Teaching at 572c11662fb2a377c3704d21a73bd0ab1034459f.
The tool validates one public-safe record, does not execute its content, open
evidence references, change instructions, store transcripts, or certify skills.
"""
import json
import math
import re
import sys
from pathlib import Path

IDENTIFIER = re.compile(r"[A-Za-z0-9][A-Za-z0-9._-]{0,127}\Z")
REVISION = re.compile(r"[0-9a-f]{40}\Z")
MAX_REPORT_BYTES = 16 * 1024
REFERENCE = re.compile(r"[A-Za-z0-9][A-Za-z0-9._/#-]{0,159}\Z")
OPERATORS = {"at_least", "at_most"}


def _text(x, limit=240):
    return (isinstance(x, str) and 0 < len(x) <= limit and x == x.strip()
            and all(c.isprintable() for c in x))


def _identifier(x):
    return isinstance(x, str) and bool(IDENTIFIER.fullmatch(x))


def _revision(x):
    return isinstance(x, str) and bool(REVISION.fullmatch(x))


def _reference(x):
    # Local, relative evidence identifiers only; never resolve/read the target.
    return (isinstance(x, str) and bool(REFERENCE.fullmatch(x))
            and all(p not in ("", ".", "..") for p in x.split("/")))


def _number(x):
    return type(x) is int or (type(x) is float and math.isfinite(x))


def _result(status, errors):
    return {
        "status": status,
        "errors": errors,
        "proficiency_verified": False,
        "evidence_verified": False,
        "instructions_changed": False,
    }


def check(report, expected_head=None):
    """Return bounded validation codes, not user-supplied text or evidence."""
    errors = []

    def object_fields(value, allowed, name):
        if not isinstance(value, dict):
            errors.append(name + "_not_object")
            return {}
        if set(value) - allowed:
            errors.append(name + "_unknown_fields")
        return value

    def text_field(obj, key, name, limit=240):
        if not _text(obj.get(key), limit):
            errors.append(name + "_invalid_" + key)

    def criteria(value, name):
        obj = object_fields(value, {"metric", "unit", "operator", "target"}, name)
        text_field(obj, "metric", name, 80)
        text_field(obj, "unit", name, 40)
        if not isinstance(obj.get("operator"), str) or obj.get("operator") not in OPERATORS:
            errors.append(name + "_invalid_operator")
        if not _number(obj.get("target")):
            errors.append(name + "_invalid_target")
        return obj

    def observation(value, name, allowed_status):
        obj = object_fields(value, {"revision", "status", "value", "evidence_ref"}, name)
        if not _revision(obj.get("revision")):
            errors.append(name + "_invalid_revision")
        status = obj.get("status")
        if not isinstance(status, str) or status not in allowed_status:
            errors.append(name + "_invalid_status")
        elif status == "NOT RUN":
            if obj.get("value") is not None or obj.get("evidence_ref") is not None:
                errors.append(name + "_unrun_measurement")
        else:
            if not _number(obj.get("value")):
                errors.append(name + "_invalid_value")
            if not _reference(obj.get("evidence_ref")):
                errors.append(name + "_invalid_evidence_ref")
        return obj

    if not isinstance(report, dict):
        return _result("INVALID", ["report_not_object"])
    report = object_fields(report, {
        "checkpoint_id", "skill", "practice", "expected_revision", "baseline",
        "acceptance", "outcome", "reflection", "blockers", "next_practice"
    }, "report")
    if not _identifier(report.get("checkpoint_id")):
        errors.append("report_invalid_checkpoint_id")
    if not _revision(report.get("expected_revision")):
        errors.append("report_invalid_expected_revision")
    if not _revision(expected_head):
        errors.append("invalid_independent_head")
    elif report.get("expected_revision") != expected_head:
        errors.append("expected_head_mismatch")
    for field in ("skill", "practice", "reflection"):
        text_field(report, field, "report")
    acceptance = criteria(report.get("acceptance"), "acceptance")
    baseline = observation(report.get("baseline"), "baseline", {"OBSERVED", "NOT RUN"})
    outcome = observation(report.get("outcome"), "outcome", {"PASS", "FAIL", "NOT RUN"})
    if outcome.get("revision") != report.get("expected_revision"):
        errors.append("outcome_revision_mismatch")

    blockers = report.get("blockers")
    if not isinstance(blockers, list) or len(blockers) > 5 or not all(_text(x) for x in blockers):
        errors.append("invalid_blockers")
    elif (baseline.get("status") == "NOT RUN" or outcome.get("status") in ("FAIL", "NOT RUN")) and not blockers:
        errors.append("blocker_required")

    next_practice = object_fields(report.get("next_practice"),
                                  {"task", "timebox_minutes", "acceptance"}, "next_practice")
    text_field(next_practice, "task", "next_practice")
    timebox = next_practice.get("timebox_minutes")
    if type(timebox) is not int or not 1 <= timebox <= 480:
        errors.append("next_practice_invalid_timebox")
    criteria(next_practice.get("acceptance"), "next_acceptance")

    value, target, operator = outcome.get("value"), acceptance.get("target"), acceptance.get("operator")
    observed = outcome.get("status")
    if (observed in ("PASS", "FAIL") and _number(value) and _number(target)
            and isinstance(operator, str) and operator in OPERATORS):
        meets = value >= target if operator == "at_least" else value <= target
        if meets != (observed == "PASS"):
            errors.append("outcome_status_conflict")

    if errors:
        return _result("INVALID", errors)
    if observed == "NOT RUN":
        return _result("NOT_RUN", [])
    if observed == "FAIL":
        return _result("BELOW_TARGET", [])
    if baseline.get("status") == "NOT RUN":
        return _result("BASELINE_PENDING", [])
    return _result("DECLARED_TARGET_MET", [])


class DuplicateJSONKey(ValueError):
    pass


def _unique_pairs(pairs):
    obj = {}
    for key, value in pairs:
        if key in obj:
            raise DuplicateJSONKey()
        obj[key] = value
    return obj


def main(argv):
    try:
        if len(argv) != 4 or argv[1] != "--head":
            result = _result("INVALID", ["independent_head_required"])
        elif not _revision(argv[2]):
            result = _result("INVALID", ["invalid_independent_head"])
        else:
            with Path(argv[3]).open("rb") as file:
                raw = file.read(MAX_REPORT_BYTES + 1)
            if len(raw) > MAX_REPORT_BYTES:
                result = _result("INVALID", ["report_too_large"])
            else:
                report = json.loads(raw.decode("utf-8"), object_pairs_hook=_unique_pairs)
                result = check(report, expected_head=argv[2])
    except DuplicateJSONKey:
        result = _result("INVALID", ["duplicate_json_key"])
    except (OSError, ValueError, UnicodeError, RecursionError):
        result = _result("INVALID", ["unreadable_report"])
    print(json.dumps(result, ensure_ascii=False, indent=2))
    # This is a structure lint, so an honest unrun or below-target report is
    # valid input. The status (not this exit code) distinguishes its outcome.
    return 1 if result["errors"] else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
