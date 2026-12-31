# PR release evidence: Cursor Team Kit adaptation

Pinned official [Cursor Team Kit](https://github.com/cursor/plugins/tree/572c11662fb2a377c3704d21a73bd0ab1034459f/cursor-team-kit): loop-on-ci, ci-watcher, verify-this (MIT). Original local adaptation, not an installed Cursor plugin or external watcher.

The existing evidence checker validates test counts, and Deep Audit validates affected-diff review axes. This narrower checker validates the structure of supplied PR-attached required-check evidence. Branch CI alone cannot satisfy it. The authorized coordinator independently captures current PR-attached checks, required check policy, exact base/head and PR identity. This tool cannot authenticate those inputs, run tests, push, merge, or publish.

## Offline command

    python3 engineering-team/tools/check_release_evidence.py report.json expected.json

Input files are limited to 256 KiB each. Duplicate JSON keys and nonfinite numbers are rejected. Use exact check identifiers (including workflow/provider when needed), normalized explicit states, and approved artifact references without private contents or credentials.

Expected scope fixture (illustrative, not a real PR):

    {
      "repo": "example/project",
      "pr": 42,
      "base": "0000000000000000000000000000000000000000",
      "head": "1111111111111111111111111111111111111111",
      "requiredChecks": ["Quality / verify"]
    }

Report fixture:

    {
      "scope": {
        "repo": "example/project",
        "pr": 42,
        "base": "0000000000000000000000000000000000000000",
        "head": "1111111111111111111111111111111111111111",
        "requiredChecks": ["Quality / verify"]
      },
      "checks": [
        {
          "id": "Quality / verify",
          "source": "pr-attached",
          "base": "0000000000000000000000000000000000000000",
          "head": "1111111111111111111111111111111111111111",
          "status": "PASS",
          "attempt": 1,
          "evidence": "synthetic check artifact"
        }
      ],
      "rechecks": []
    }

A required check must be PR-attached at the exact base/head, not branch-ci. Missing checks explicitly report NOT RUN. PASS requires a nonempty evidence pointer; PENDING, SKIPPED, FAIL, STALE, CANCELLED, NEUTRAL, TIMED_OUT, ACTION_REQUIRED and NOT RUN are not PASS. Unknown states are invalid. Additional nonrequired PR checks and branch CI are supplementary, not replacements.

A diagnostic attempt number represents this local evidence cycle, not the provider's absolute run attempt. For a known flaky or transient-infrastructure failure, at most one same-scope recheck is allowed for each required check. If the current row has attempt 2, supply one rechecks record: id; exact prior scope; reason (flaky or transient-infra); nonempty diagnosis; previous full PR-attached row with attempt 1, same base/head, FAIL or TIMED_OUT and distinct evidence; and resultEvidence matching the actual current row's evidence. The current row still must independently be PASS. No skipped/pending test is overridden. A change to base, head, required set or PR identity demands a fresh complete scope and evidence; it is not a retry. A second retry requires explicit human review.

Exit 0 means STRUCTURE_COMPLETE; exit 1 means BLOCKED. Per-check evidence_accepted means supplied metadata passes these structural checks, not independently verified CI. Every result returns false for release, merge and publish approval. A complete structure is not an authenticated CI verdict, does not certify local/manual device checks, and never substitutes for the existing verified release workflow and owner decision.
