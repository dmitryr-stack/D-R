# Local task-plan check (Orchestrate method only)

Reference: [Cursor Orchestrate, pinned 572c11662fb2a377c3704d21a73bd0ab1034459f](https://github.com/cursor/plugins/tree/572c11662fb2a377c3704d21a73bd0ab1034459f/orchestrate), MIT. D | R uses the idea of isolated scoped work, a dependency plan, upward handoffs and a separate verifier. Cursor's cloud SDK, Bun installer, Slack integration, credentials and autonomous loop are **not installed or run**. Use the existing coordinator and approved branch/review workflow, not an additional runner.

## Run (offline)

Prepare a local JSON task plan. Pin its base to the independently captured full Git SHA of the candidate. Replace the illustrative SHA below before using this for real work. The CLI does not launch agents, alter the plan, inspect Git or publish anything:

```sh
python3 engineering-team/tools/check_task_plan.py /path/to/plan.json --base <full-base-sha>
python3 -m unittest discover -s engineering-team/tests -p test_task_plan.py -v
```

```json
{
  "base": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
  "tasks": [
    {
      "id": "pool-copy", "kind": "worker", "owner": "developer-pool",
      "base": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      "dependsOn": [], "writePaths": ["dist/pools/engine.js"],
      "status": "queued", "retries": 0, "dependencyHeads": {}
    },
    {
      "id": "review-pool", "kind": "verifier", "owner": "reviewer-pool",
      "base": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      "dependsOn": ["pool-copy"], "writePaths": [], "verifies": "pool-copy",
      "status": "queued", "retries": 0, "dependencyHeads": {}
    }
  ]
}
```

- IDs/owner labels are bounded ASCII identifiers, unique task IDs; use stable actual owner identifiers. Paths are literal repo-relative POSIX paths (files or directory scopes); no traversal, globs or Git metadata. Unordered workers cannot claim overlapping scopes, including case-only paths. Explicit dependency order allows sequential same-scope work, but does **not** integrate edits: the coordinator must validate the actual diff and, if integration changes the base, start a new pinned plan. This is a lexical plan check, not OS file permissions or a symlink-safe sandbox.
- `queued` tasks have empty `dependencyHeads`; only queued tasks whose entire upstream prerequisite set is verified become `ready`. `working` and `verified` tasks declare each direct prerequisite's accepted handoff SHA in `dependencyHeads`. A blocked ancestor prevents readiness. `blocked` never auto-requeues. `retries` is the number of consciously approved additional attempts (0–2); the coordinator records the failure and increments before a new attempt, never repeats completed work blindly. Retry history and transitions remain in the existing journal, not inferred from a snapshot.
- `verified` means a structural `handoff` object is present: `base` exact plan base, `head` full actual result SHA, `verdict` `PASS`, `evidence` concise evidence pointer, and `changedPaths` exact declared worker changes. Every changed path must fit the scope; a no-change result uses the base SHA. A blocked task may have a handoff with `FAIL`, `CHANGES REQUIRED` or `NOT RUN`; if it could not start, leave handoff absent. A worker `verified` is only a delivered PASS handoff for that worker, **not an independent review**. Independent verifier has a distinct owner, zero write paths and a specific dependent worker target. Any later review-gated task must depend explicitly on the verifier ID (and, if it also directly consumes the worker result, on the worker ID); a dependency on the worker alone does not establish independent acceptance. Its result head must match that worker's exact accepted head and its changed paths must be empty. A missing, stale or failed prerequisite is never ready. Results are in plan order; malformed or oversized input fails closed with no ready tasks.
- Example worker result after actual verified work (the SHA is illustrative):

```json
{"base":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","head":"bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb","verdict":"PASS","evidence":"exact-head regression output in approved evidence journal","changedPaths":["dist/pools/engine.js"]}
```

The local CLI returns JSON and exits 0 for a structurally valid snapshot; `ready` can be empty, including blocked/waiting work. Exit 1 and `INVALID` means a scope/graph/status/evidence contract violation. It does **not** authenticate owner names, prove Git revisions, run reviews, validate actual file writes or tests, establish provider connectivity, or give release approval (`releaseApproval: false` always). Verify the named evidence and actual diff independently, and apply the existing owner release gate. Never put secrets, private chat text or private evidence links into a public plan.
