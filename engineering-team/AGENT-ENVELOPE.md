# Local agent envelope: OpenHands architecture adaptation

Inspiration only: [OpenHands Software Agent SDK, pinned de083aaac0ffa744f25bca5ff09adcd10b892a57](https://github.com/OpenHands/software-agent-sdk/tree/de083aaac0ffa744f25bca5ff09adcd10b892a57) (MIT). Its README separates agents, tools, conversations, workspaces and events; the workspace package and agent-server test guide describe remote/ephemeral workspaces, synthetic in-process testing and resource budgets. No SDK, workspace, server, proxy, model, credential binding, browser or automation was installed or activated. We did not execute upstream code.

This modest offline validator checks request and receipt metadata against a separate externally captured exact task scope. It is not a sandbox, scheduler, agent runner, permission system or evidence authentication service. The existing task-plan validator coordinates task dependencies/handoffs; free-route validates separate pricing metadata. This envelope does neither.

## Command

    python3 engineering-team/tools/check_agent_envelope.py envelope.json trusted-scope.json

Both JSON inputs are limited to 256 KiB; duplicate keys, malformed or nonfinite JSON are rejected. The coordinator independently captures the trusted task ID, exact starting SHA, assigned role/actor, implementation actor, scope and budget. Keep inputs synthetic and omit raw commands, tokens, customer files and logs.

Synthetic trusted-scope example:

    {
      "taskId":"case-ui", "revision":"1111111111111111111111111111111111111111",
      "role":"developer", "actor":"worker-one", "mode":"worker",
      "implementationActor":"worker-one", "workspaceId":"synthetic-01",
      "allowedTools":["read-file","run-local-check","write-file"],
      "readPaths":["dist/freshbites","tests"], "writePaths":["dist/freshbites"],
      "budget":{"maxActions":8,"maxSeconds":120,"maxRetries":1}
    }

Matching request example:

    {
      "taskId":"case-ui", "revision":"1111111111111111111111111111111111111111",
      "role":"developer","actor":"worker-one","mode":"worker",
      "implementationActor":"worker-one",
      "workspace":{"id":"synthetic-01","mode":"isolated-synthetic","syntheticDataOnly":true,
        "networkEnabled":false,"hostCredentials":false,"mountedHost":false},
      "tools":["read-file","run-local-check","write-file"],
      "readPaths":["dist/freshbites","tests"],"writePaths":["dist/freshbites"],
      "budget":{"maxActions":8,"maxSeconds":120,"maxRetries":1},
      "policy":{"externalApiCalls":false,"paidCalls":false,"approvalGranted":false,
        "permissionExpansion":false,"outboundActions":false,"persistentSessionAccess":false},
      "receipt":null
    }

The request may narrow the caller's tool/path/time/action/retry scope, never expand it. Allowed tool names are abstract local capability labels, not APIs: read-file, list-files, search-local, inspect-evidence, run-local-check, write-file. No general shell, network, external API, credential access, new model, approval or customer outreach. A write tool requires a nonempty explicit write scope inside read scope. Paths are lexically project-relative; traversal, common credential/session paths, absolute paths and ambiguous separators are rejected. This cannot prove physical isolation, absence of symlinks/mounts, data classification, or real permissions.

The existing developer role is the worker. A reviewer uses mode reviewer and an existing project-local regular engineering-*.toml card; the validator checks only that direct file's existence, not its contents or execution. The caller must independently verify the role roster, identity/actor and assignment. Reviewer and implementation actor must differ; only read/list/search/inspect-evidence labels and zero write paths are allowed. The coordinator conducts any actual verification commands through already-approved tools, outside this metadata gate.

Ceilings: 128 actions, 3600 seconds, 2 retries; the caller sets smaller finite limits. No paid or external calls, regardless of apparent budget.

## Receipt

Before any separately authorized local work, receipt is null (NOT RUN). If collecting post-task metadata, receipt may contain taskId, revision, actor, workspaceId, elapsedSeconds, retries, verdict and an ordered events list. Each event supplies contiguous seq (1...), tool, project-relative path, status (PASS, FAIL, NOT RUN), and evidenceRef (short opaque ID for an authorized local artifact; empty only for NOT RUN). No commands or raw log text. All events must fit the declared capability/path/action/time/retry scope. PASS requires at least one event, all PASS with evidence IDs; CHANGES REQUIRED is a recorded finding rather than approval; NOT RUN has no events/time/retries. The receipt binds to the starting revision; it is not proof of resulting head, which the existing handoff checker handles separately.

Exit 0: ENVELOPE_STRUCTURE_COMPLETE. Exit 1: BLOCKED. receiptAccepted and DECLARED_PASS mean only supplied metadata conformed; no execution, authenticity, successful tool call, physical sandbox or actual evidence is proven. Every response sets executionAuthorized, permissionGranted and releaseApproval false. In particular NOT RUN is never a successful task result. Keep the existing independent exact-head CI and owner approval boundaries.
