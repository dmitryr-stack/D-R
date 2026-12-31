# Acceptance trace (Spec Kit method only)

Reference: [GitHub Spec Kit 571736d35db0f0611f2faf90bc0703f2eb632670](https://github.com/github/spec-kit/tree/571736d35db0f0611f2faf90bc0703f2eb632670), README and `spec-driven.md`. Adapt the spec → acceptance → implementation tasks → contract tests → convergence idea to D | R. No Specify CLI, extensions, hooks, installers, external agents, paid requests, new task board or automatic branch creation. Existing AGENTS.md, BMAD acceptance decisions, local task-plan validator and owner release process remain authoritative.

## Offline trace

Before implementation, the owner/coordinator fixes acceptance IDs (for example BMAD `AC-001`), permitted repository scope and reproducible expected contract test commands; retain the independently approved catalog separately from the work report. Keep using the existing [Task Plan](TASK-PLAN.md). After integration, the coordinator captures the exact base and actual candidate head independently from Git and records test evidence obtained on that head, including exit status. Intermediate worker SHA may differ from integrated candidate SHA; test evidence must match the integrated candidate SHA. Re-test on any candidate change. This tool cannot itself establish ancestry, prove that all worker diffs reached the candidate, authenticate an owner or evidence, inspect a log, execute tests, or authorize release.

The independently accepted requirements JSON (example; file and test paths are illustrative):

```json
{
  "requirements": [
    {
      "id": "AC-001",
      "scope": ["dist/pools/engine.js", "tests/pool-contract.test.cjs"],
      "contractTests": [
        {"id": "CT-001", "command": "node --test tests/pool-contract.test.cjs"}
      ]
    }
  ]
}
```

The completed trace uses existing worker task IDs from the task plan, and references the accepted requirement and exact test IDs. It includes the command as **recorded data**, not instructions to execute. The SHA values below are illustrative and must be replaced with actual independently captured base/candidate IDs:

```json
{
  "base": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
  "head": "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
  "links": [
    {
      "requirementId": "AC-001",
      "taskIds": ["pool-copy"],
      "tests": [
        {
          "id": "CT-001",
          "head": "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
          "status": "PASS",
          "command": "node --test tests/pool-contract.test.cjs",
          "exitCode": 0,
          "evidence": "approved journal run reference for candidate bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"
        }
      ]
    }
  ]
}
```

```sh
python3 engineering-team/tools/check_spec_trace.py /path/to/trace.json \
  --requirements /path/to/accepted-requirements.json \
  --plan /path/to/existing-task-plan.json \
  --base <full-base-sha> --head <full-integrated-head-sha>
python3 -m unittest discover -s engineering-team/tests -p test_spec_trace.py -v
```

- IDs use bounded ASCII identifiers, including `AC-001`. Each expected acceptance ID must occur exactly once in the trace and each contract ID exactly once within its requirement. A shared physical command can test multiple requirements; record separate scoped contract IDs and the same genuine evidence pointer. Duplicate or unapproved IDs, missing coverage, stale head, wrong expected command, missing evidence, nonzero exit, or NOT RUN/FAIL cannot yield `STRUCTURE_COMPLETE`.
- The existing task plan must independently validate and all listed workers/reviewers must be verified, not queued/blocked. Each worker must be mapped to an acceptance ID, and its write scopes must fit the union of its mapped requirements' allowed scopes. Each mapped worker must concern that requirement; if it reports changes, at least one reported path must fit that requirement. Many requirements may share one worker. Verifiers are checked through the existing plan, not represented as a second implementation task. Worker PASS is not independent review: include needed verifier tasks in that plan. Include test file scopes where changing tests is authorized. A no-change worker may prove existing behavior; a changed worker cannot report candidate=head base.
- Independent requirements may originate from the existing BMAD acceptance IDs; the coordinator enriches them with approved scopes and exact contract commands before implementation. This trace is a narrow supplement to the current plan and real release evidence, not a separate PRD, copy of the task board or another workflow engine.
- Exit 0 means only `STRUCTURE_COMPLETE` for the supplied metadata. Exit 1 `BLOCKED` lists codes with affected IDs; no commands are executed. `releaseApproval` is always false; real authorization, diff inspection, reproducibility, independent review, actual logs and deployment gates remain separate. No credentials, private chat content, customer data or private evidence links in a public repo.
