# Teaching: short practice and retrospective checks

Method reference: [Cursor Teaching](https://github.com/cursor/plugins/tree/572c11662fb2a377c3704d21a73bd0ab1034459f/teaching), MIT, pinned `572c11662fb2a377c3704d21a73bd0ab1034459f`. Adapted concepts: assess the baseline, choose a small measurable outcome, practise one task, compare observed results, identify blockers and set the next time-boxed practice. No installation, external model, automatic retraining, instruction rewriting, or provider call.

Use the existing engineering-team/wiki and review workflow as the knowledge and feedback record. This local linter is a checkpoint format, not a second wiki, curriculum engine, skill registry or release gate. Keep the report public-safe: short facts, relative evidence identifiers referring to already authorised artifacts, and a concise retrospective. Do not include transcripts, credentials, personal/customer material, or private repository contents. The linter never reads the referenced evidence. A valid declaration is not verified evidence or proficiency; verify the source/result independently before recording a real lesson in the existing wiki.

## One synthetic example (not a measured D | R result)

Save this example as a temporary JSON file if practising the format:

```json
{
  "checkpoint_id": "responsive-01",
  "skill": "Mobile tab isolation",
  "practice": "Compare unexpected visible panels before and after a tab change.",
  "expected_revision": "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
  "baseline": {
    "revision": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
    "status": "OBSERVED",
    "value": 2,
    "evidence_ref": "fixtures/baseline.json"
  },
  "acceptance": {
    "metric": "unexpected visible panels",
    "unit": "count",
    "operator": "at_most",
    "target": 0
  },
  "outcome": {
    "revision": "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
    "status": "PASS",
    "value": 0,
    "evidence_ref": "fixtures/after.json"
  },
  "reflection": "Synthetic example only; not a real test or independently verified result.",
  "blockers": [],
  "next_practice": {
    "task": "Repeat the exercise on another viewport.",
    "timebox_minutes": 30,
    "acceptance": {
      "metric": "unexpected visible panels",
      "unit": "count",
      "operator": "at_most",
      "target": 0
    }
  }
}
```

From repository root:

```sh
python engineering-team/tools/check_learning.py --head bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb /tmp/checkpoint.json
python -m unittest discover -s engineering-team/tests -p 'test_learning.py'
```

Rules: use the same metric/unit for the baseline and outcome; a finite numeric target with `at_most` or `at_least`; name the exact lowercase 40-character Git SHA for each observation. The outcome revision must match the record’s expected revision and the independently supplied `--head` from the coordinating reviewer (never read it from the report). The repeating synthetic SHA above is only for the synthetic example; for a real local checkout use an independently obtained `git rev-parse HEAD` or the verified review head. The CLI rejects duplicate JSON keys at any depth and reads at most 16 KiB plus one overflow-detection byte. A measurement declared `NOT RUN` has no value or evidence reference; state the blocker and next practice. An honest failed/unrun checkpoint is valid input but not a success. The CLI exits 1 on invalid structure, 0 on a valid report (including `NOT_RUN`, `BASELINE_PENDING` or `BELOW_TARGET`), so interpret the JSON status, not the exit code as proficiency. `DECLARED_TARGET_MET` only means the supplied value satisfies its threshold; it does not prove improvement, evidence authenticity, independence, or a learned capability. All outcomes explicitly leave proficiency and evidence unverified and instructions unchanged.
