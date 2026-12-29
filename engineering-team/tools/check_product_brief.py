"""Validate one lean product brief for a scoped change. No execution or approval."""
import argparse
import json
import math
from pathlib import Path
import re
import sys

# Reuse the established Stack12 lexical scope and strict JSON helpers.
from check_task_plan import contains, identifier, path_ok, reject_constant, sha, unique_object

MAX_BYTES = 32 * 1024
ACCEPTANCE_ID = re.compile(r"AC-[0-9]{3}")
ISSUE_ID = re.compile(r"I-[0-9]{3}")
FIELDS = {"id", "base", "intent", "scenario", "scope", "writePaths", "constraints",
          "nonGoals", "acceptance", "issues"}
ACCEPTANCE_FIELDS = {"id", "observable", "unit", "operator", "target", "method"}
ISSUE_FIELDS = {"id", "kind", "impact", "state", "summary", "handling"}


def text(value, limit=240):
    return (isinstance(value, str) and 0 < len(value) <= limit and value == value.strip()
            and all(c.isprintable() for c in value))


def text_fields(value, fields):
    return isinstance(value, dict) and set(value) == fields and all(text(x) for x in value.values())


def text_list(values, limit=12):
    return (isinstance(values, list) and 1 <= len(values) <= limit
            and all(text(x) for x in values) and len({x.casefold() for x in values}) == len(values))


def paths(values):
    return (isinstance(values, list) and 1 <= len(values) <= 16
            and all(path_ok(x) for x in values) and len({x.casefold() for x in values}) == len(values))


def number(value):
    return type(value) is int or (type(value) is float and math.isfinite(value))


def stable_id(value, pattern):
    return isinstance(value, str) and pattern.fullmatch(value) is not None and value[-3:] != "000"


def result(errors=(), acceptance=(), blockers=(), minor_open=()):
    errors = sorted(set(errors))
    return {
        "status": "INVALID" if errors else "BLOCKED" if blockers else "BRIEF_COMPLETE",
        "errors": errors,
        "acceptanceIds": [] if errors else list(acceptance),
        "blockingIssues": [] if errors else list(blockers),
        "nonBlockingOpenIssues": [] if errors else list(minor_open),
        "implementationAuthorized": False,
        "releaseApproval": False,
        "evidenceVerified": False,
    }


def acceptance_target(row):
    operator, unit, target = row.get("operator"), row.get("unit"), row.get("target")
    if operator == "equals" and unit == "boolean":
        return type(target) is bool
    if operator == "equals" and unit == "text":
        return text(target, 80)
    return (operator in ("at_most", "at_least", "equals") and unit not in ("boolean", "text")
            and number(target))


def validate(brief, expected_base, authorized_scope):
    """Use independently supplied base and literal write scopes; never inspect Git or files."""
    errors = []
    if not isinstance(brief, dict):
        return result(["BRIEF_SCHEMA"])
    if set(brief) != FIELDS or not identifier(brief.get("id")):
        errors.append("BRIEF_SCHEMA")
    if not sha(expected_base) or not sha(brief.get("base")) or brief.get("base") != expected_base:
        errors.append("BASE")
    if not paths(authorized_scope):
        errors.append("AUTHORIZED_SCOPE")
    if not paths(brief.get("writePaths")):
        errors.append("WRITE_PATHS")
    elif "AUTHORIZED_SCOPE" not in errors:
        if any(not any(contains(scope, path) for scope in authorized_scope) for path in brief["writePaths"]):
            errors.append("PATH_OUTSIDE_SCOPE")
    if not text_fields(brief.get("intent"), {"problem", "outcome"}):
        errors.append("INTENT")
    if not text_fields(brief.get("scenario"), {"actor", "context", "action", "expected"}):
        errors.append("SCENARIO")
    for key, code in (("scope", "SCOPE"), ("constraints", "CONSTRAINTS"), ("nonGoals", "NON_GOALS")):
        if not text_list(brief.get(key)):
            errors.append(code)

    acceptance, seen = [], set()
    rows = brief.get("acceptance")
    if not isinstance(rows, list) or not 1 <= len(rows) <= 16:
        errors.append("ACCEPTANCE")
    else:
        for row in rows:
            if not isinstance(row, dict) or set(row) != ACCEPTANCE_FIELDS:
                errors.append("ACCEPTANCE_SCHEMA")
                continue
            aid = row.get("id")
            if not stable_id(aid, ACCEPTANCE_ID):
                errors.append("ACCEPTANCE_ID")
            elif aid in seen:
                errors.append("DUPLICATE_ACCEPTANCE")
            else:
                seen.add(aid)
                acceptance.append(aid)
            if not (text(row.get("observable"), 120) and text(row.get("unit"), 40)
                    and text(row.get("method"))):
                errors.append("ACCEPTANCE_SCHEMA")
            if not acceptance_target(row):
                errors.append("ACCEPTANCE_TARGET")

    blockers, minor_open, seen = [], [], set()
    issues = brief.get("issues")
    if not isinstance(issues, list) or len(issues) > 12:
        errors.append("ISSUES")
    else:
        for row in issues:
            if (not isinstance(row, dict) or set(row) != ISSUE_FIELDS
                    or not stable_id(row.get("id"), ISSUE_ID)
                    or row.get("kind") not in ("risk", "decision")
                    or row.get("impact") not in ("consequential", "minor")
                    or row.get("state") not in ("open", "deferred", "resolved")
                    or not text(row.get("summary")) or not text(row.get("handling"))):
                errors.append("ISSUE_SCHEMA")
                continue
            iid = row["id"]
            if iid in seen:
                errors.append("DUPLICATE_ISSUE")
                continue
            seen.add(iid)
            if row["state"] != "resolved":
                (blockers if row["impact"] == "consequential" else minor_open).append(iid)
    return result(errors, acceptance, blockers, minor_open)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("brief", type=Path, help="local JSON product brief")
    parser.add_argument("--base", required=True, help="independently captured full base SHA")
    parser.add_argument("--scope", required=True, action="append",
                        help="independently authorised repo-relative write scope (repeatable)")
    args = parser.parse_args()
    try:
        with args.brief.open("rb") as file:
            raw = file.read(MAX_BYTES + 1)
        if len(raw) > MAX_BYTES:
            raise ValueError("brief too large")
        brief = json.loads(raw, object_pairs_hook=unique_object, parse_constant=reject_constant)
        out = validate(brief, args.base, args.scope)
    except (OSError, ValueError, TypeError, RecursionError):
        out = result(["INVALID_INPUT"])
    print(json.dumps(out, ensure_ascii=True))
    return int(out["status"] != "BRIEF_COMPLETE")


if __name__ == "__main__":
    sys.exit(main())
