---
kind: feature
status: implemented
timestamp: 2026-12-16T13:16:11Z
---

# A regression run names its finding

## Log

- 2026-12-16T13:16:56Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master`, wrote `spec.md` on the
  human's request that the implementer, for each review finding it fixes in code, has a test that fails before the fix
  and logs that run in one fixed form, so that the findings a test proves can be counted from the records. Made it a
  feature, since the form, the entry for a fix no test can show and the contract are decisions. Read
  `roles/implementer.md`, `roles/specifier.md`, the entries C6 and C7 of `CONTRACTS.md`, unit 0184, and the regression
  runs logged in units 0177, 0180, 0022 of harness-telemetry and 0001 of agentrite-variants. The counts of the Context
  are those of task 0172. The specifier's choices, which the human has not decided: the opening words
  `regression run of`, the entry with `none`, the rule in the role file rather than in `process.md`, and the bound of
  120 words. The status is `draft`
- 2026-12-16T13:27:30Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` in full
  at `43d67bfe`. Returned `F1`, `F2`, `F3` and `F4`. The findings are in
  `.reviews/0185-a-regression-run-names-its-finding/spec-review-2026-12-16T132653Z-openai-gpt-6.3-astra.md`
- 2026-12-16T14:27:12Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, settled the findings of the spec
  review of `43d67bfe`, on the human's request to process them. F1: fixed, R1 covers a finding the human decided to be
  fixed after a proposed decline as well as one the implementer agreed with. F2: fixed, R2 has each label of an entry in
  backticks of its own and never as a range. F3: fixed, the bound of 120 words leaves the requirements and is BTR4, R5
  being removed, since the request did not ask for it and the length rule of `AGENTS.md` holds without it. F4: fixed,
  BTR2 accepts a test committed after the fix and taken to the commit before it for the run, as the role allows. The
  spec grows from 978 to 1067 words. The status stays `draft`
- 2026-12-16T14:37:41Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, recorded the human's decisions: the
  settlement of `F1` to `F4` stands, and BTR1, BTR2, BTR3 and BTR4 are left out of the unit. The status stays `draft`
- 2026-12-16T14:39:00Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, recorded that the human accepts the
  choices the first entry named as undecided: the opening words `regression run of`, the entry with `none`, the rule in
  the role file rather than in `process.md`, and the kind `feature`. The status stays `draft`
- 2026-12-16T14:40:09Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `9c668899` as a delta from `43d67bfe`. Checked `F1` through `F4`. Returned `F5`. The findings are in
  `.reviews/0185-a-regression-run-names-its-finding/spec-review-2026-12-16T143946Z-openai-gpt-6.3-astra.md`
- 2026-12-16T14:52:45Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, settled `F5` of the delta spec review
  of `9c668899`: fixed. The entry of 14:39:00Z named the kind `feature` among the choices the first entry gave as
  undecided, and the first entry gave instead the bound of 120 words. That bound became BTR4, which the human left out.
  The human accepted the kind `feature` as well, when the specifier put it to them with the other three choices. The
  status stays `draft`
- 2026-12-16T14:54:17Z [human] approved the spec. The status is `approved`
- 2026-12-16T17:08:36Z [Claude Code, anthropic/claude-opus-5-5] as the planner, wrote `plan.md` against `f8e76806`. The
  new example entry stands before the two that the test of C6 and C7 takes by position, so the plan changes that test
  first to find them by their text, and brings the line numbers of `roles/implementer.md` in C6, C7 and C12 of
  `CONTRACTS.md` to the moved lines. The status stays `approved`
- 2026-12-16T17:09:01Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work. The status is
  `in-progress`
- 2026-12-16T17:09:26Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, added the bullet of the regression
  run of a finding to `roles/implementer.md`. It adds 190 words by `wc -w`, its example entry among them
- 2026-12-16T17:11:10Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, ran the suites on `f4bbe3e6`:
  `npm test` ran 3382 tests, of which 3342 passed, 40 were skipped and none failed, and `npm run check-changes` passed.
  The status stays `in-progress`
- 2026-12-16T17:14:38Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at
  `e4d682613c0488ba0aed223e27d1781fd516f85e` for merging as a full review. Returned `C1`. The findings are in
  `.reviews/0185-a-regression-run-names-its-finding/review-2026-12-16T171405Z-openai-gpt-6.3-astra.md`. The suite
  skipped 40 tests.
- 2026-12-16T17:14:53Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `e4d682613c0488ba0aed223e27d1781fd516f85e` for merging as a full review. Returned `S1` and `C1`. The findings are in
  `.reviews/0185-a-regression-run-names-its-finding/review-2026-12-16T171433Z-openai-gpt-6.2-sol.md`. `npm test` and
  `npm run check-changes` passed; 40 tests were skipped.
- 2026-12-16T17:19:49Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at
  `e4d682613c0488ba0aed223e27d1781fd516f85e` for merging as a full review. Returned `S1` and `S2`. The findings are in
  `.reviews/0185-a-regression-run-names-its-finding/review-2026-12-16T171937Z-anthropic-claude-fable-5-2.md`. Did not
  verify when the implementer ran the suites, only their result, made again on that commit, nor the tests that need
  Docker, which were skipped
- 2026-12-16T17:20:29Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `e4d682613c0488ba0aed223e27d1781fd516f85e` into one. Returned `S1`, `S2`, `S3` and `C1`. Blocking findings: `S1`,
  `C1`. The merged review is
  `.reviews/0185-a-regression-run-names-its-finding/merged-2026-12-16T172028Z-anthropic-claude-sonnet-5-5.md`, of the
  source reviews `review-2026-12-16T171405Z-openai-gpt-6.3-astra.md`, `review-2026-12-16T171433Z-openai-gpt-6.2-sol.md`
  and `review-2026-12-16T171937Z-anthropic-claude-fable-5-2.md`. None was left out
- 2026-12-16T17:20:54Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, added to `plan.md` the tasks of
  the findings `S1`, `S2`, `S3` and `C1` of the merged review of `e4d68261`, each accepted by the definition of the
  orchestrator
- 2026-12-16T17:21:06Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, fixed `S1`, accepted by the
  definition of the orchestrator: C34 of `CONTRACTS.md` says that the labels are those of the last review of the run and
  are never written as a range
- 2026-12-16T17:21:06Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, fixed `C1`, accepted by the
  definition of the orchestrator: the predicate of the example lookup in the test of C6 and C7 is typed as returning
  `boolean`
- 2026-12-16T17:21:06Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, regression run of `C1`: none, the
  fix changes a JSDoc type alone, which no test of the suite checks
- 2026-12-16T17:21:07Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, fixed `S2`, accepted by the
  definition of the orchestrator: the new bullet of `roles/implementer.md` says that it holds with or without a
  `plan.md`
- 2026-12-16T17:21:07Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, fixed `S3`, accepted by the
  definition of the orchestrator: the new bullet has the text of the entry open with the fixed words. With `S2`, the
  unit now adds 199 words to `roles/implementer.md` by `wc -w`
- 2026-12-16T17:22:45Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, ran the suites on `156b174c`:
  `npm test` ran 3382 tests, of which 3342 passed, 40 were skipped and none failed, and `npm run check-changes` passed.
  The status stays `in-progress`
- 2026-12-16T17:25:56Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at
  `a5f37801eef2c38f75b42799f921de6c49c2746a` for merging as a delta review from
  `e4d682613c0488ba0aed223e27d1781fd516f85e`. Checked `S1`, `S2`, `S3` and `C1`. Returned `P1`. The findings are in
  `.reviews/0185-a-regression-run-names-its-finding/review-2026-12-16T172409Z-openai-gpt-6.3-astra.md`. The suite
  skipped 40 tests.
- 2026-12-16T17:25:57Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `a5f37801eef2c38f75b42799f921de6c49c2746a` for merging as a delta review from
  `e4d682613c0488ba0aed223e27d1781fd516f85e`. Returned no findings. The review is in
  `.reviews/0185-a-regression-run-names-its-finding/review-2026-12-16T172438Z-openai-gpt-6.2-sol.md`. `npm test` and
  `npm run check-changes` passed; 40 tests were skipped.
- 2026-12-16T18:06:03Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at
  `a5f37801eef2c38f75b42799f921de6c49c2746a` for merging as a delta review from
  `e4d682613c0488ba0aed223e27d1781fd516f85e`. Checked `S1`, `S2`, `S3` and `C1`. Returned no findings. The review is in
  `.reviews/0185-a-regression-run-names-its-finding/review-2026-12-16T180558Z-anthropic-claude-fable-5-2.md`. Did not
  verify when the implementer ran the suites, only their result, made again, nor the tests that need Docker, which were
  skipped
- 2026-12-16T18:06:27Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `a5f37801eef2c38f75b42799f921de6c49c2746a` into one. Returned `P1`; `S1`, `S2`, `S3` and `C1` are corrected.
  Blocking findings: none. The merged review is
  `.reviews/0185-a-regression-run-names-its-finding/merged-2026-12-16T180626Z-anthropic-claude-sonnet-5-5.md`, of the
  source reviews `review-2026-12-16T172409Z-openai-gpt-6.3-astra.md`, `review-2026-12-16T172438Z-openai-gpt-6.2-sol.md`
  and `review-2026-12-16T180558Z-anthropic-claude-fable-5-2.md`. None was left out
- 2026-12-16T18:06:38Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, fixed `P1`, accepted by the
  definition of the orchestrator: the task of `C1` in `plan.md` names its requirement, `R2`
- 2026-12-16T18:08:22Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, ran the suites on `b2bbb9d2`:
  `npm test` ran 3382 tests, of which 3342 passed, 40 were skipped and none failed, and `npm run check-changes` passed.
  The status stays `in-progress`
- 2026-12-16T18:11:26Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at
  `023eeb2d96609423e3d867a0895ebe42ec3044d5` for merging as a delta review from
  `a5f37801eef2c38f75b42799f921de6c49c2746a`. Checked `P1`. Returned no findings. The review is in
  `.reviews/0185-a-regression-run-names-its-finding/review-2026-12-16T181122Z-anthropic-claude-fable-5-2.md`. Did not
  verify when the implementer ran the suites, only their result, made again on that commit, nor the tests that need
  Docker, which were skipped
- 2026-12-16T18:11:32Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `023eeb2d96609423e3d867a0895ebe42ec3044d5` for merging as a delta review from
  `a5f37801eef2c38f75b42799f921de6c49c2746a`. Returned no findings. The review is in
  `.reviews/0185-a-regression-run-names-its-finding/review-2026-12-16T181117Z-openai-gpt-6.2-sol.md`. `npm test` and
  `npm run check-changes` passed; 40 tests were skipped.
- 2026-12-16T18:11:36Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at
  `023eeb2d96609423e3d867a0895ebe42ec3044d5` for merging as a delta review from
  `a5f37801eef2c38f75b42799f921de6c49c2746a`. Checked `P1`. Returned no findings. The review is in
  `.reviews/0185-a-regression-run-names-its-finding/review-2026-12-16T181117Z-openai-gpt-6.3-astra.md`. The suite
  skipped 40 tests.
- 2026-12-16T18:11:55Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `023eeb2d96609423e3d867a0895ebe42ec3044d5` into one. Returned no findings; `P1` is corrected. Blocking findings:
  none. The merged review is
  `.reviews/0185-a-regression-run-names-its-finding/merged-2026-12-16T181155Z-anthropic-claude-sonnet-5-5.md`, of the
  source reviews `review-2026-12-16T181122Z-anthropic-claude-fable-5-2.md`,
  `review-2026-12-16T181117Z-openai-gpt-6.2-sol.md` and `review-2026-12-16T181117Z-openai-gpt-6.3-astra.md`. None was
  left out
- 2026-12-16T18:21:03Z [human] set the unit to implemented, on the review at `023eeb2d96609423e3d867a0895ebe42ec3044d5`.
  The status is `implemented`

## Amendments
