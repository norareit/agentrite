---
kind: feature
status: implemented
timestamp: 2026-12-08T13:53:42Z
---

# 0142 `runs --json` gives the steps of a run, a faulty run as an entry, and what a run resumes

## Log

- 2026-12-08T13:53:43Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, wrote the spec, and left the status at
  `draft` for the human to approve
- 2026-12-08T14:12:31Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, reviewed `spec.md` and `record.md` in full
  at `f2925fde`. Findings F1, F2, F3, F4, F5 and F6 are in
  `.reviews/0142-runs-gives-the-steps-of-a-run/spec-review-2026-12-08T141144Z-openai-gpt-6.2-sol.md`. Could not check
  the original milestone request or how the Herdr front end handles older versions of the kit
- 2026-12-08T14:25:40Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, settled the findings of the spec
  review on the human's decisions, each taken as proposed: `F1` the form of `steps` and of `resumes` in R2 and R3, and a
  run not of it faulty; `F2` a file of one run that cannot be read makes that run faulty in R4, and a missing file is a
  fault only for `definition.json`; `F3` `fault` kept to one line, and the fault of an outcome file named in the words
  of the orchestrator's check; `F4` the promise of R6 held within a major version; `F5` the context and the first
  decision say what `state.json` keeps today; `F6` a resume added to the end-to-end test of R8
- 2026-12-08T14:30:59Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `275740e2` as a delta from `f2925fde`. Findings F1, F2 and F3 are in
  `.reviews/0142-runs-gives-the-steps-of-a-run/spec-review-2026-12-08T142946Z-openai-gpt-6.2-sol.md`. Could not check
  the original milestone request or how the Herdr front end handles older versions of the kit
- 2026-12-08T14:43:50Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, settled the delta review of `275740e2`
  with the human, who accepted all three findings: `F1` R1 gives the types and bounds of each entry of `steps`, as those
  of `at` and of the definition; `F2` R4 gives the line of `fault` for the faults no refusal names today; `F3` R4 judges
  whether a file is there by how `runs` reads it, so that what unit 0143 takes as missing is missing
- 2026-12-08T14:45:14Z [human] approved the spec. The status is `approved`
- 2026-12-08T14:49:02Z [Claude Code, anthropic/claude-opus-5-5] as the planner, wrote the plan. Took the one reading
  that works for a `state.json` that is not a regular file or cannot be examined: R4 lists it as missing only for the
  files it names, so such a run is listed as faulty with the line that it cannot be read, rather than refused or left
  out
- 2026-12-08T14:49:35Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work. The status is
  `in-progress`
- 2026-12-08T14:50:20Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, added to the plan a refactoring
  that takes `stepKeys` out of `runFrom`, since `stepEntry` would otherwise map a planned step to the same keys a second
  time
- 2026-12-08T14:53:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, added to the plan a test that a
  group resume leaves a kept step out of `steps`, which R1 states and no planned test covered. The new and changed tests
  were run with empty stand-ins for the missing exports, not committed: 33 of 384 tests of the three test files failed,
  each one a new or changed test
- 2026-12-08T15:00:17Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, added to the plan a change of
  `tests/document-links.test.mjs`, whose test of the table of commands took every section of `COMMANDS.md` but "Exit
  statuses" for a command, and failed on `5c864030` for the new section "The JSON documents"
- 2026-12-08T15:01:44Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, finished the plan. On `cb6bd141`,
  `npm test` reports 2682 tests, 2645 passing, 0 failing and 37 skipped, and the two tests of a `heartbeat` and an
  outcome file without read permission ran. `runs` and `runs --json` from `scripts/agentrite.mjs`, in a scratch
  directory with a sound run and a run whose `state.json` is not JSON, listed both and exited 0. `wrap --check` passed
  on `COMMANDS.md`, `ORCHESTRATOR.md` and the documents of the unit, and `check-changes` passed on `5c864030`. The
  status stays `in-progress` for the review
- 2026-12-08T15:04:54Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `8f2f7315` for merging as a
  full review. Returned `S1`, `S2`, `S3`, `P1` and `C1`. The findings are in
  `.reviews/0142-runs-gives-the-steps-of-a-run/review-2026-12-08T150421Z-openai-gpt-6.2-sol.md`. Did not verify the 37
  skipped cases or the test-first run with uncommitted stand-ins
- 2026-12-08T15:11:34Z [Junie, google/gemini-4-neon] as the reviewer, reviewed the unit at `8f2f7315` for merging as a
  full review. Returned `P1`, `C1` and `C2`. The findings are in
  `.reviews/0142-runs-gives-the-steps-of-a-run/review-2026-12-08T151103Z-google-gemini-4-neon.md`. Did not verify the 37
  skipped tests in the sandbox or the Herdr front end
- 2026-12-08T15:12:35Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `8f2f7315` into one. Returned `S1`, `S2`, `S3`, `P1`, `P2`, `C1` and `C2`. Blocking findings: `S1`, `S2`, `S3`,
  `C1`. The merged review is
  `.reviews/0142-runs-gives-the-steps-of-a-run/merged-2026-12-08T151234Z-anthropic-claude-sonnet-5-5.md`, of the source
  reviews `review-2026-12-08T150421Z-openai-gpt-6.2-sol.md` and `review-2026-12-08T151103Z-google-gemini-4-neon.md`. No
  source review was left out
- 2026-12-08T15:14:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, `S1`, `S2`, `S3`, `C1`, `C2` and
  `P2` of the merged review of `8f2f7315` are accepted by the definition of the orchestrator. Added the fixes of the
  first five to the plan. `P2` is answered by running `check-changes` on the final tree of this round and logging that
  commit
- 2026-12-08T15:14:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, proposed to decline `P1`: the
  tests of the checkpoint `6f5aad8f` import exports that did not exist yet, so two of its files could not load, and each
  new or changed test was seen to fail with empty stand-ins, as logged. Changing what that commit shows would rewrite
  it, which the project does not allow without a request
- 2026-12-08T15:16:06Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, fixed `S1`, `S2`, `S3`, `C1` and
  `C2`. On `852aeaaa`, the tests before the fixes, `tests/agentrite-runs.test.mjs` and `tests/agentrite-json.test.mjs`
  reported 98 tests with 2 failing on Node 26.14.0, of a value that cannot be serialized and of the files of a step, and
  6 failing on Node 22.23.5, those two and four of nested values. All 98 passed on both on `2afdcda3`. The test of `S3`
  passed before the fixes, as the behavior was there. On `7e1cd349`, `npm test` reports 2689 tests, 2652 passing, 0
  failing and 37 skipped, `wrap --check` passes on `COMMANDS.md`, `ORCHESTRATOR.md` and the documents of the unit, and
  `check-changes` passes, which answers `P2`. A type check of `agentrite-runs.mjs` and `agentrite-outcome.mjs` reported
  no error in either. `P1` waits for the decision of the human
- 2026-12-08T17:16:35Z [human] decided the proposed decline of `P1`: declined
- 2026-12-08T17:20:58Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `99f4ab90` for merging as a
  delta review from `8f2f7315`. Returned no findings. The review is in
  `.reviews/0142-runs-gives-the-steps-of-a-run/review-2026-12-08T172035Z-openai-gpt-6.2-sol.md`. Did not verify the 37
  skipped cases or rerun the recorded pre-fix suite
- 2026-12-08T17:24:42Z [Junie, google/gemini-4-neon] as the reviewer, reviewed the unit at `99f4ab90` for merging as a
  delta review from `8f2f7315`. Returned no findings. The findings are in
  `.reviews/0142-runs-gives-the-steps-of-a-run/review-2026-12-08T172407Z-google-gemini-4-neon.md`. Did not verify the 37
  skipped tests in the sandbox, the Node 22.23.5 nested-value run, the TypeScript compiler check, or the Herdr front end
- 2026-12-08T17:25:12Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `99f4ab90` into one. Returned no findings. Blocking findings: none. The merged review is
  `.reviews/0142-runs-gives-the-steps-of-a-run/merged-2026-12-08T172512Z-anthropic-claude-sonnet-5-5.md`, of the source
  reviews `review-2026-12-08T172035Z-openai-gpt-6.2-sol.md` and `review-2026-12-08T172407Z-google-gemini-4-neon.md`. No
  source review was left out
- 2026-12-08T17:55:08Z [human] set the unit to implemented, on the review at `99f4ab90`. The status is `implemented`

## Amendments
