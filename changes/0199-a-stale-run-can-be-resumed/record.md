---
kind: feature
status: implemented
timestamp: 2026-12-18T15:48:52Z
---

# A stale run of the orchestrator can be resumed

## Log

- 2026-12-18T15:49:46Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, wrote `spec.md` on the human's
  request, from the follow-up K2 of the first series of variants: a run that a crash left stale can be neither resumed
  nor replaced by a new run. Chose `--stale` beside `--resume` as the human's statement that nothing of the run still
  runs, the rule of 60 seconds there is, a rerun of the step the run was at from the session the run holds, and the
  stale run's directory left as it is. Checked against the tree at 9.7.0 that the gap still holds. Left at `draft` for
  the human
- 2026-12-18T16:55:14Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` in full
  at `6f6fb1554b6cec97cceee27ac5962405b3fe531c`. Findings F1 to F8 are in
  `.reviews/0199-a-stale-run-can-be-resumed/spec-review-2026-12-18T165432Z-openai-gpt-6.3-astra.md`. Could not
  independently verify the external K2 request, the reported `agentrite-variants` crash or what live harnesses persist
  of an interrupted turn.
- 2026-12-18T16:57:09Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, revised `spec.md` for the minor
  findings F4 to F8 of the spec review, each a statement that did not hold and had one correction: the sentences of R4
  no longer say that the step had not ended (F4), the decision on the session says that a continued session is in
  `state.json` and that what it holds of the turn cut off was not checked for any harness (F5), R10 names
  `--resume --stale` only for a stale run that was at a step (F6), the refusal and the decision on a stale run at no
  step no longer assume a stopped run before it (F7), and the context says that a run that died before a step set the
  status leaves the unit `approved` (F8). F1 to F3, on a stale run at a group, wait for the human's decision. The spec
  is 2535 words, from 2411
- 2026-12-18T23:24:21Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, revised `spec.md` on the human's
  decisions. For F1 to F3 of the spec review, a stale run at a group reruns every step of the group and keeps no
  outcome, in R3, R11 and a decision, with the context corrected on what a stale run holds of a group, and keeping the
  outcomes of steps that had ended left out as BTR5. The human declined BTR1 to BTR4 and BTR5, and confirmed the rule of
  60 seconds. The spec is 2744 words, from 2535
- 2026-12-18T23:40:13Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` as a
  delta from `6f6fb1554b6cec97cceee27ac5962405b3fe531c` at `de0b1a03102cdcc1b229f52caf9a2bc4660e4f4b`. Finding F9 is in
  `.reviews/0199-a-stale-run-can-be-resumed/spec-review-2026-12-18T233952Z-openai-gpt-6.3-astra.md`. Could not
  independently verify what live harnesses persist of an interrupted turn.
- 2026-12-18T23:46:37Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, revised `spec.md` for the minor
  finding F9 of the delta spec review, on the human's request: the sentences of R4 now hold for a step of a group that
  the stale run had not started too, saying that the run ended at this step or at a step of the same group, and that
  what the run did may stand in the tree. The spec is 2752 words, from 2744
- 2026-12-18T23:47:33Z [human] approved the spec. The status is `approved`
- 2026-12-18T23:51:37Z [Claude Code, anthropic/claude-opus-5-5] as the planner, wrote `plan.md` against the tree at
  `59c56833`: the tests first, then a refactoring of what both kinds of resume share, the code and the documents. One
  function judges the state of the latest run for `--resume` with and without `--stale`, and the numbers of the steps of
  a group a stale run was at are worked out from the step it was at, since a stale run holds no `group`. A run of 9.0.0
  can be at an ask again in a group and hold no `steps`, and its numbers are read from the names of its files. The
  status stays `approved`
- 2026-12-18T23:54:36Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work. The status is
  `in-progress`
- 2026-12-19T00:00:41Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, departed from `plan.md` in three
  points of the tests. The end-to-end file of this unit spells out the two sentences of R4 itself, so that each of its
  tests is seen to fail before the code, and not the file on a missing export. After the tests' commit point, `3387e071`
  corrects the refusal one test expected for a changed `state.json`, and makes the test of steps running at the same
  time wait 60 seconds in each step, since with 2 seconds it would have passed for steps run one after the other
- 2026-12-19T00:00:41Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, at the tests' commit `8f5ec6c4`
  `node --test tests/*.test.mjs` failed in 31 tests, of the usage line, of the new behavior and of the file that reruns
  the tests of `init`, and at the refactoring commit `3cbd6f69` in the same ones. `npm test` on `8faffd6c` passed 3476
  tests, failed none and skipped 41, and `npm run check-changes` passed. Not verified: a resume after a real crash of a
  machine or of a unit run, what a real harness keeps of a turn cut off, and the commands of "A stale run" of
  `ORCHESTRATOR.md` on a host or with Docker. The end-to-end tests kill the command with `SIGKILL` once, with a fake
  harness
- 2026-12-19T00:03:40Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at
  `c9a40ebaff4cdd6280789c8c5104c71f3c632457` for merging as a full review. Returned `S1`, `S2`, `P1`, `C1` and `C2` in
  `.reviews/0199-a-stale-run-can-be-resumed/review-2026-12-19T000309Z-openai-gpt-6.3-astra.md`. `npm test` passed 3476
  and skipped 41, and `npm run check-changes` passed. Did not rerun the historical failing suites or verify a machine
  crash, live harness session recovery or Docker.
- 2026-12-19T00:04:33Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `c9a40eba` for merging as a
  full review. Returned `S1` and `S2`. The findings are in
  `.reviews/0199-a-stale-run-can-be-resumed/review-2026-12-19T000356Z-openai-gpt-6.2-sol.md`. Did not verify real
  machine crash recovery, live harness session persistence or the documented Docker recovery commands.
- 2026-12-19T00:05:06Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `c9a40eba` into one. Returned `S1`, `S2`, `P1`, `C1` and `C2`. Blocking findings: `S1`, `S2`, `C1`, `C2`. The
  merged review is `.reviews/0199-a-stale-run-can-be-resumed/merged-2026-12-19T000506Z-anthropic-claude-sonnet-5-5.md`,
  of the source reviews `review-2026-12-19T000309Z-openai-gpt-6.3-astra.md` and
  `review-2026-12-19T000356Z-openai-gpt-6.2-sol.md`, and none was left out
- 2026-12-19T00:09:36Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, `S1`, `S2`, `P1`, `C1` and `C2` of
  the merged review are accepted by the definition of the orchestrator, which accepts findings the implementer agrees
  with from round 2, and are settled. `plan.md` holds the changed count for `S1` and the tasks added, among them the
  module `tests/orchestrate-group-project.mjs`
- 2026-12-19T00:09:36Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, regression run of `S1`: at
  `9427ffcb`, without the fix, `tests/agentrite-stale-run.test.mjs` failed in 2 tests
- 2026-12-19T00:09:36Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, regression run of `S2`, `P1`, `C1`
  and `C2`: none, each is a gap or a fault of the tests themselves, settled in the tests with no change to the code they
  cover
- 2026-12-19T00:09:36Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, limit of the fix of `S1`, for the
  human: a stale run of 9.0.0, which holds no `steps`, at an ask again in a group, of which another step failed with no
  outcome, can be resumed under numbers that are not those the group had, when the numbers before the group's hold a
  step of the same role as its first, or nothing, as for a step a resume kept. The files of two different runs are then
  the same, so no reading of them settles it. Left as it is, which I recommend, rather than refusing such a run, which
  would be a change to what the spec promises
- 2026-12-19T00:10:54Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, final tree `3803df87`: `npm test`
  passed, 3480 of 3521 tests with 41 skipped and none failed. The skipped ones include those that need Docker, and no
  real harness was resumed
- 2026-12-19T00:12:49Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `ff6e4f25` for merging as a
  delta review from `c9a40eba`. Returned `S1`. The findings are in
  `.reviews/0199-a-stale-run-can-be-resumed/review-2026-12-19T001223Z-openai-gpt-6.2-sol.md`. Did not verify real
  machine crash recovery, live harness session persistence or the documented Docker recovery commands.
- 2026-12-19T00:12:50Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at
  `ff6e4f25b0e65c1389b4c16b22d82b94f89e8f6e` for merging as a delta review from `c9a40eba`. Returned `S1` in
  `.reviews/0199-a-stale-run-can-be-resumed/review-2026-12-19T001224Z-openai-gpt-6.3-astra.md`. `npm test` passed 3480
  and skipped 41, and `npm run check-changes` passed. Did not verify live harness recovery, a physical crash or Docker.
- 2026-12-19T00:13:11Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `ff6e4f25` into one. Returned `S1`. Blocking findings: `S1`. The merged review is
  `.reviews/0199-a-stale-run-can-be-resumed/merged-2026-12-19T001310Z-anthropic-claude-sonnet-5-5.md`, of the source
  reviews `review-2026-12-19T001223Z-openai-gpt-6.2-sol.md` and `review-2026-12-19T001224Z-openai-gpt-6.3-astra.md`, and
  none was left out
- 2026-12-19T00:14:34Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, `S1` of the merged review of
  `ff6e4f25` is accepted by the definition of the orchestrator, which accepts findings the implementer agrees with from
  round 2, and is settled in `8bf7de09`: the step asked again must have no outcome, and the first number of the group is
  at least the count of items before it. `plan.md` holds the changed count
- 2026-12-19T00:14:34Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, regression run of `S1`: at
  `33311443`, without the fix, `tests/agentrite-stale-run.test.mjs` failed in 2 tests
- 2026-12-19T00:14:34Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, limit of the fix of `S1`, for the
  human, in the place of the one logged for the first round, which was too wide, since the definition and the files do
  settle the case of a group with one item before it and one number before its own: a stale run of 9.0.0, which holds no
  `steps`, at an ask again in a group of which another step failed with no outcome, can still be resumed under wrong
  numbers when more numbers come before the group than the definition has items before it, as after an earlier group or
  in a later round, and the number before the group's holds a step of the role of its first, or nothing. Called with
  such names, `staleGroupNumbers` gave 1, 2 and 3 where one history of them has 2, 3 and 4. Left as it is, which I
  recommend, rather than refusing such a run, which would be a change to what the spec promises
- 2026-12-19T00:15:17Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, final tree `eb35de39`: `npm test`
  passed, 3482 of 3523 tests with 41 skipped and none failed. The skipped ones include those that need Docker, and no
  real harness was resumed
- 2026-12-19T00:17:19Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at
  `3b650809a0c9b1e6cd3fb4f51444be7927befe6e` for merging as a delta review from `ff6e4f25`. Returned `S1` and `C3` in
  `.reviews/0199-a-stale-run-can-be-resumed/review-2026-12-19T001652Z-openai-gpt-6.3-astra.md`. `npm test` passed 3482
  and skipped 41, and `npm run check-changes` passed. Did not verify physical crash recovery, live harness sessions or
  Docker.
- 2026-12-19T00:17:26Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `3b650809` for merging as a
  delta review from `ff6e4f25`. Returned `S1`. The findings are in
  `.reviews/0199-a-stale-run-can-be-resumed/review-2026-12-19T001705Z-openai-gpt-6.2-sol.md`. Did not verify real
  machine crash recovery, live harness session persistence or the documented Docker recovery commands.
- 2026-12-19T00:17:53Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `3b650809` into one. Returned `S1` and `C3`. Blocking findings: `S1`, `C3`. The merged review is
  `.reviews/0199-a-stale-run-can-be-resumed/merged-2026-12-19T001753Z-anthropic-claude-sonnet-5-5.md`, of the source
  reviews `review-2026-12-19T001652Z-openai-gpt-6.3-astra.md` and `review-2026-12-19T001705Z-openai-gpt-6.2-sol.md`, and
  none was left out
- 2026-12-19T00:37:25Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, corrected `spec.md` on the human's
  decision on `S1` of the merged review of `3b650809`, which three rounds did not settle: `--resume --stale` refuses a
  stale run that was at a group and whose `state.json` holds no `steps`, a run of 9.0.0, in R8 and R10 with a decision,
  so that the numbers of a group are never worked out from the names of files. The limit the implementer proposed for
  such a run is not taken. `plan.md` and the code still hold that reading, for the implementer to remove, which takes
  `C3` with it. The spec is 2961 words, from 2752
- 2026-12-19T00:44:43Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, `S1` and `C3` of the merged review
  of `3b650809` are accepted by the definition of the orchestrator and settled in `ae199bdb` by the spec corrected in
  `b2badb85`: a stale run at a group with no `steps` is refused, and the reading of a group's numbers from file names is
  removed, with the check `C3` found no test for. `plan.md`, `COMMANDS.md` and `ORCHESTRATOR.md` say the same, the last
  as R12 has it describe the resume of a stale run. The limit logged for `S1` before no longer applies
- 2026-12-19T00:44:43Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, regression run of `S1`: at
  `2589d128`, without the code, the three tests of the refusal in `tests/agentrite-stale-run.test.mjs` and
  `tests/agentrite-orchestrate-stale.test.mjs`, and the table of refusals, which takes the new argument, failed. The
  end-to-end one also expected a wrong step line there, corrected in `ae199bdb`
- 2026-12-19T00:44:43Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, regression run of `C3`: none, the
  check it names is removed with the code that held it
- 2026-12-19T00:44:43Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, final tree `ae199bdb`: `npm test`
  passed, 3481 of 3522 tests with 41 skipped and none failed. The skipped ones include those that need Docker, and no
  real harness was resumed
- 2026-12-19T00:46:42Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at
  `071bc5b5d46c41238f8b6832ead6466fd15dacb3` for merging as a delta review from `3b650809`. Returned `P2` and `C4` in
  `.reviews/0199-a-stale-run-can-be-resumed/review-2026-12-19T004618Z-openai-gpt-6.3-astra.md`. `npm test` passed 3481
  and skipped 41, and `npm run check-changes` passed. Did not verify physical crash recovery, live harness sessions or
  Docker.
- 2026-12-19T00:46:51Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `071bc5b5` for merging as a
  delta review from `3b650809`. Returned `P2`. The findings are in
  `.reviews/0199-a-stale-run-can-be-resumed/review-2026-12-19T004629Z-openai-gpt-6.2-sol.md`. Did not verify real
  machine crash recovery, live harness session persistence or the documented Docker recovery commands.
- 2026-12-19T00:47:11Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `071bc5b5` into one. Returned `P2` and `C4`. Blocking findings: none. The merged review is
  `.reviews/0199-a-stale-run-can-be-resumed/merged-2026-12-19T004711Z-anthropic-claude-sonnet-5-5.md`, of the source
  reviews `review-2026-12-19T004618Z-openai-gpt-6.3-astra.md` and `review-2026-12-19T004629Z-openai-gpt-6.2-sol.md`, and
  none was left out
- 2026-12-19T00:55:07Z [human] set the unit to implemented, on the review at `071bc5b5`. The status is `implemented`

## Amendments
