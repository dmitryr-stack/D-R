# BMAD: compact product brief (optional method)

Pinned reference: [BMAD Method](https://github.com/bmad-code-org/BMAD-METHOD/tree/2047f07bc848a1f92fa28790237092cf3d260427), MIT. Adapted from the official product brief template, planning guide and fast-lane workflow: clarify who needs the change, the outcome, boundaries and the checkable definition of done. A tiny low-risk fix needs no new document. Use this brief only when real scope, UX, or stakeholder decisions need to be explicit. No BMAD installer, runtime, specialist agent swarm, paid model or automated approval is introduced.

The existing D | R coordinator, task plan, evidence, review and release processes remain canonical. A brief is not a PRD requirement, execution plan, test result or sign-off. Existing GitHub/Drive/wiki records remain the source of approved product facts and decisions. Do not copy private chats, customer data, credentials, or confidential artifacts into a brief.

## Offline use

The caller captures the **actual full base SHA and the authorised literal repo-relative write scopes independently** from the brief. The validator checks the stated paths are within these scopes lexically (not a sandbox or proof of the Git working tree). A scope must be a file or directory path: no globs, traversal, absolute paths or Git metadata. Product-level `scope`, `constraints`, and `nonGoals` are concise intent statements, not path permissions.

Example below is synthetic, intentionally not a product claim or tested change. Save the JSON to a temporary file; replace the example base and scopes with independently verified and authorised real values for actual work.

```json
{
  "id": "dance-brief",
  "base": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
  "intent": {
    "problem": "The synthetic course selector exposes unrelated panels.",
    "outcome": "A person sees just their selected task screen."
  },
  "scenario": {
    "actor": "Mobile visitor",
    "context": "Browsing a demo timetable",
    "action": "Select Kurse",
    "expected": "Only the requested task is visible"
  },
  "scope": ["Keep the chosen task isolated", "Preserve a visible timetable"],
  "writePaths": ["dist/dance4you/app/index.html", "tests/dance.test.cjs"],
  "constraints": ["No external dependencies", "Keep accessible controls"],
  "nonGoals": ["No booking or production data"],
  "acceptance": [
    {
      "id": "AC-001", "observable": "Unexpected active panels", "unit": "count",
      "operator": "at_most", "target": 0, "method": "Count visible panels at 320px"
    },
    {
      "id": "AC-002", "observable": "Chosen course preserved", "unit": "boolean",
      "operator": "equals", "target": true, "method": "Select and reopen chosen course"
    }
  ],
  "issues": []
}
```

```sh
python3 engineering-team/tools/check_product_brief.py /tmp/brief.json --base aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa --scope dist/dance4you --scope tests/dance.test.cjs
python3 -m unittest discover -s engineering-team/tests -p test_product_brief.py -v
```

- Acceptance IDs are stable `AC-001` through `AC-999`, unique in the brief. Specify an observable value, unit, numeric `at_most`/`at_least` threshold (or exact `equals` number/boolean/text), and a method. Use `boolean` and `text` units for exact boolean or text equality. These are targets, not observed PASS evidence. In the independent Spec Trace requirements, reuse the exact same acceptance identifiers (e.g. AC-001, AC-002); the trace and existing evidence process later connect them to actual tests and exact-head results. The brief does not generate or verify a trace.
- Optional `issues` entries use unique `I-001` through `I-999`, `kind` `risk` or `decision`, `impact` `consequential` or `minor`, `state` `open`, `deferred`, or `resolved`, plus short `summary` and `handling` (next action or recorded resolution). Ask an owner only about consequential decisions unresolved after inspecting known project facts; mark lower-risk questions for later instead of adding ceremony. Consequential open/deferred items block; minor unresolved items remain visible but do not prevent non-conflicting work. Declaring a resolution or impact is not authority: the coordinator must validate the decision and its real consequences. Do not downclassify release/security/data risks to bypass review.
- The CLI reads no more than 32 KiB plus one overflow-detection byte, rejects duplicate JSON keys, unknown fields, malformed/oversized input, path escapes, stale base and ambiguous acceptance IDs. It does not evaluate arbitrary prose, check paths on disk, run commands, resolve evidence, infer intent from a measurement, or authorise work. `BRIEF_COMPLETE` (exit 0) means the record is structurally complete with no *declared* consequential unresolved issue. `BLOCKED` (exit 1) lists those issue IDs; `INVALID` (exit 1) lists structural error codes without echoing user text. All results retain `implementationAuthorized: false`, `releaseApproval: false`, and `evidenceVerified: false`. Existing task-plan and release gates still apply.
