---
kind: bug
status: implemented
timestamp: 2026-12-30T00:34:12Z
---

# `agentrite log` takes the unit's own prefix in the spellings a caller gives it

## Log

- 2026-12-30T00:34:12Z [Claude Code, anthropic/claude-opus-5-6] as the specifier, wrote `spec.md` on the human's request
  for a bug unit on a subject that opens with the unit's own prefix and a colon. Reproduced it with the installed kit
  9.9.0 in a scratch repository, tried the other spellings, the `commit-msg` check and the subjects `approve`, `cancel`
  and `complete` write, and searched the history of this repository for doubled prefixes. Unit 0144 decided the rule
  this unit changes. The status is `draft`
- 2026-12-30T00:36:13Z [Claude Code, anthropic/claude-opus-5-6] as the specifier, revised the spec on the human's
  decisions: BTR1 is taken as R7, so a prefix in another letter case or with other punctuation marks after it is handled
  as one with a colon, and BTR2 is declined. Any mark counts before a space or the end of the subject, and the decisions
  say how this departs from unit 0144. The title now covers these spellings. The spec went from 1235 to 1449 words. The
  status is `draft`
- 2026-12-30T00:38:26Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` in full
  at `57d33e17`. Findings F1, F2 and F3 are in
  `.reviews/0223-log-takes-a-prefix-with-a-colon/spec-review-2026-12-30T003807Z-openai-gpt-6.3-astra.md`. Could not
  verify the reported OpenCode run in `agentrite-epic` from this repository.
- 2026-12-30T00:40:09Z [Claude Code, anthropic/claude-opus-5-6] as the specifier, revised the spec on the findings of
  the spec review at `57d33e17`, which the human asked to have processed. Fixed F1: R7 now says that all the marks
  before a space or the end are removed, a colon among them, so `feature-0001::` is refused. Fixed F3: the root cause
  names no file paths. F2, on whether R2 stays in the unit, is left to the human, and R2 is unchanged. The status is
  `draft`
- 2026-12-30T00:41:16Z [Claude Code, anthropic/claude-opus-5-6] as the specifier, recorded the human's decision on F2 of
  the spec review at `57d33e17`: R2 stays in the unit as written. No finding of that review is open. The status is
  `draft`
- 2026-12-30T00:41:45Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `e5f12f80` as a delta from `57d33e17`. No findings. The review is in
  `.reviews/0223-log-takes-a-prefix-with-a-colon/spec-review-2026-12-30T004131Z-openai-gpt-6.3-astra.md`.
- 2026-12-30T00:41:59Z [human] approved the spec. The status is `approved`
- 2026-12-30T10:46:40Z [Claude Code, anthropic/claude-opus-5-6] as the planner, wrote `plan.md` against the tree at
  `71a08603`. The fix stays in the prefix pattern and `logMessage` of `log`, whose pattern was tried on the subjects of
  the spec before it went into the plan. A refusal names a prefix as the caller wrote it, without the marks after it,
  which the spec leaves open. The status stays `approved`
- 2026-12-30T10:47:16Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, began the work. The status is
  `in-progress`
- 2026-12-30T10:49:14Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, saw the regression tests fail at
  `50e1a79f`, without the fix: `tests/agentrite-log.test.mjs` failed in 6 tests, the one through the command on the
  doubled prefix and 5 of `logMessage`, and passed in 60. The fix is `c558dd74`
- 2026-12-30T10:49:14Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, built the plan. On `c04d9355`,
  `npm test` reported 3693 tests passed, 41 skipped and none failed, and `npm run check-changes` and `rumdl check` on
  `COMMANDS.md` and the unit's documents passed. In a scratch repository with the working tree's `agentrite`, on a
  feature 0001, `feature-0001: Record the decision` was committed as `feature-0001 Record the decision`, and
  `feature-0002: Record` exited 2 and left `git status` empty. The status stays `in-progress`
- 2026-12-30T10:52:59Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `c72c17d1` for merging as a
  full review. Returned `S1`, `S2`, `S3` and `C1`. The findings are in
  `.reviews/0223-log-takes-a-prefix-with-a-colon/review-2026-12-30T105215Z-openai-gpt-6.2-sol.md`.
- 2026-12-30T10:53:12Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at `c72c17d1` for merging in
  full. Returned `S1`, `S2`, `S3`, `C1` and `C2`. The findings are in
  `.reviews/0223-log-takes-a-prefix-with-a-colon/review-2026-12-30T105233Z-openai-gpt-6.3-astra.md`. Did not verify the
  41 skipped tests or the external `agentrite-epic` run.
- 2026-12-30T10:57:07Z [Antigravity CLI, google/gemini-4-carbon] as the reviewer, reviewed the unit at `c72c17d1` for
  merging in full. No findings. The findings are in
  `.reviews/0223-log-takes-a-prefix-with-a-colon/review-2026-12-30T105636Z-google-gemini-4-carbon.md`. Did not verify
  the reported OpenCode run in `agentrite-epic` or the 41 Docker-dependent tests skipped in the sandbox
- 2026-12-30T10:58:40Z [Claude Code, anthropic/claude-sonnet-5-6] as the review-merger, merged the reviews of the unit
  at `c72c17d1` into one. Returned `S1`, `S2`, `S3`, `C1` and `C2`. Blocking findings: `S1`, `S2`, `S3`, `C1`, `C2`. The
  merged review is
  `.reviews/0223-log-takes-a-prefix-with-a-colon/merged-2026-12-30T105840Z-anthropic-claude-sonnet-5-6.md`, of the
  source reviews `review-2026-12-30T105215Z-openai-gpt-6.2-sol.md`, `review-2026-12-30T105233Z-openai-gpt-6.3-astra.md`
  and `review-2026-12-30T105636Z-google-gemini-4-carbon.md`. No source review was left out
- 2026-12-30T10:59:45Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, accepted `S1`, `S2`, `S3`, `C1`
  and `C2` of the merged review at `c72c17d1`, as accepted by the definition of the orchestrator, and added the tasks of
  their fixes to `plan.md`
- 2026-12-30T11:00:50Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, regression run of `S1` and `S2`:
  at `dd8db9f3`, without the fix, `tests/agentrite-log.test.mjs` failed in 3 tests, two of `S1` and one of `S2`, and
  passed in 66
- 2026-12-30T11:00:50Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, regression run of `C2`: none, it
  changes how two tests are written and no behavior. On `0786c1f5` the file's 66 tests passed
- 2026-12-30T11:00:50Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, fixed `S1` and `S2` in `67acd56f`,
  `C2` in `0786c1f5`, and `S3` and `C1` in `f6e74969`. On `f6e74969`, `npm test` reported 3696 tests passed, 41 skipped
  and none failed, and `npm run check-changes` passed. The status stays `in-progress`
- 2026-12-30T11:03:35Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at `d4e047b7` for merging as
  a delta review from `c72c17d1`. Returned `P1`, `C3` and `C4`. The findings are in
  `.reviews/0223-log-takes-a-prefix-with-a-colon/review-2026-12-30T110305Z-openai-gpt-6.3-astra.md`. Did not verify the
  41 skipped tests.
- 2026-12-30T11:03:38Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `d4e047b7` for merging as a
  delta review from `c72c17d1`. Returned `S4`, `P1` and `C3`. The findings are in
  `.reviews/0223-log-takes-a-prefix-with-a-colon/review-2026-12-30T110312Z-openai-gpt-6.2-sol.md`.
- 2026-12-30T11:05:17Z [Antigravity CLI, google/gemini-4-carbon] as the reviewer, reviewed the unit at `d4e047b7` for
  merging as a delta review from `c72c17d1`. Returned `P1` and `C3`. The findings are in
  `.reviews/0223-log-takes-a-prefix-with-a-colon/review-2026-12-30T110438Z-google-gemini-4-carbon.md`. Did not verify
  the 41 Docker-dependent tests skipped in the sandbox
- 2026-12-30T11:05:58Z [Claude Code, anthropic/claude-sonnet-5-6] as the review-merger, merged the reviews of the unit
  at `d4e047b7` into one. Returned `S4`, `P1`, `C3`, `C4` and `C5`. Blocking findings: `S4`, `C3`. The merged review is
  `.reviews/0223-log-takes-a-prefix-with-a-colon/merged-2026-12-30T110557Z-anthropic-claude-sonnet-5-6.md`, of the
  source reviews `review-2026-12-30T110305Z-openai-gpt-6.3-astra.md`, `review-2026-12-30T110312Z-openai-gpt-6.2-sol.md`
  and `review-2026-12-30T110438Z-google-gemini-4-carbon.md`. No source review was left out
- 2026-12-30T11:07:05Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, accepted `S4`, `P1`, `C3`, `C4`
  and `C5` of the merged review at `d4e047b7`, as accepted by the definition of the orchestrator. Updated the approach
  of `plan.md` and added the tasks of the fixes, among them a change of the entry point for `S4`, which the plan had
  left as it was
- 2026-12-30T11:08:03Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, regression run of `S4`: at
  `2bc3772d`, without the fix, `tests/agentrite-log.test.mjs` failed in 2 tests, the one through the command under
  `commit.cleanup=verbatim` and the unit test of the blanks, and passed in 68. The fix is `0bfa7229`
- 2026-12-30T11:08:03Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, regression run of `C3` and `C4`:
  none, they change how tests are written and not what the code does. On `f8135fde` the file's 69 tests passed
- 2026-12-30T11:08:03Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, fixed `S4` in `0bfa7229`, `C3` and
  `C4` in `f8135fde`, `C5` in `758fdc8e` and `P1` in the commit of the plan. On `758fdc8e`, `npm test` reported 3697
  tests passed, 41 skipped and none failed, and `npm run check-changes` passed. The status stays `in-progress`
- 2026-12-30T11:10:52Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `a6407c6d` for merging as a
  delta review from `d4e047b7`. Returned `C6`. The findings are in
  `.reviews/0223-log-takes-a-prefix-with-a-colon/review-2026-12-30T111032Z-openai-gpt-6.2-sol.md`. Did not verify the 41
  skipped tests.
- 2026-12-30T11:10:58Z [Antigravity CLI, google/gemini-4-carbon] as the reviewer, reviewed the unit at `a6407c6d` for
  merging as a delta review from `d4e047b7`. Returned `P2`. The findings are in
  `.reviews/0223-log-takes-a-prefix-with-a-colon/review-2026-12-30T111029Z-google-gemini-4-carbon.md`. Did not verify
  the 41 Docker-dependent tests skipped in the sandbox
- 2026-12-30T11:11:07Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at `a6407c6d` for merging as
  a delta review from `d4e047b7`. Returned `P2` and `C6`. The findings are in
  `.reviews/0223-log-takes-a-prefix-with-a-colon/review-2026-12-30T111037Z-openai-gpt-6.3-astra.md`. Did not verify the
  41 skipped tests.
- 2026-12-30T11:11:30Z [Claude Code, anthropic/claude-sonnet-5-6] as the review-merger, merged the reviews of the unit
  at `a6407c6d` into one. Returned `P2`, `C6` and `C7`. Blocking findings: `C7`. The merged review is
  `.reviews/0223-log-takes-a-prefix-with-a-colon/merged-2026-12-30T111130Z-anthropic-claude-sonnet-5-6.md`, of the
  source reviews `review-2026-12-30T111032Z-openai-gpt-6.2-sol.md`,
  `review-2026-12-30T111029Z-google-gemini-4-carbon.md` and `review-2026-12-30T111037Z-openai-gpt-6.3-astra.md`. No
  source review was left out
- 2026-12-30T11:20:37Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, accepted `C7`, `C6` and `P2` of
  the merged review at `a6407c6d`, as accepted by the definition of the orchestrator. Fixed `P2` in the files list of
  `plan.md`, and added the tasks of `C6` and `C7` to it
- 2026-12-30T11:21:44Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, regression run of `C6` and `C7`:
  at `beec4630`, without the fix, `tests/agentrite-log.test.mjs` failed as a whole for `C7`, since `commitSubject` did
  not exist. Run from a temporary copy of the file without that function's test and import, the test of `C6` failed,
  giving the subject `Unrelated commit`, and 70 tests passed. The fix is `f2b9432e`
- 2026-12-30T11:21:44Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, fixed `C7` and `C6` in `f2b9432e`,
  and `P2` in the commit of the plan. On `f2b9432e`, `npm test` reported 3699 tests passed, 41 skipped and none failed,
  and `npm run check-changes` passed. The status stays `in-progress`
- 2026-12-30T11:24:23Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `38523b18` for merging as a
  delta review from `a6407c6d`. Returned `S5`. The findings are in
  `.reviews/0223-log-takes-a-prefix-with-a-colon/review-2026-12-30T112401Z-openai-gpt-6.2-sol.md`. Did not verify the 41
  skipped tests.
- 2026-12-30T11:25:07Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at `38523b18` for merging as
  a delta review from `a6407c6d`. Returned `S5`. The findings are in
  `.reviews/0223-log-takes-a-prefix-with-a-colon/review-2026-12-30T112442Z-openai-gpt-6.3-astra.md`. Did not verify the
  41 skipped tests.
- 2026-12-30T11:25:29Z [Antigravity CLI, google/gemini-4-carbon] as the reviewer, reviewed the unit at `38523b18` for
  merging as a delta review from `a6407c6d`. No findings. The findings are in
  `.reviews/0223-log-takes-a-prefix-with-a-colon/review-2026-12-30T112414Z-google-gemini-4-carbon.md`. Did not verify
  the 41 Docker-dependent tests skipped in the sandbox
- 2026-12-30T11:25:57Z [Claude Code, anthropic/claude-sonnet-5-6] as the review-merger, merged the reviews of the unit
  at `38523b18` into one. Returned `S5`. Blocking findings: `S5`. The merged review is
  `.reviews/0223-log-takes-a-prefix-with-a-colon/merged-2026-12-30T112557Z-anthropic-claude-sonnet-5-6.md`, of the
  source reviews `review-2026-12-30T112401Z-openai-gpt-6.2-sol.md`, `review-2026-12-30T112442Z-openai-gpt-6.3-astra.md`
  and `review-2026-12-30T112414Z-google-gemini-4-carbon.md`. No source review was left out
- 2026-12-30T11:38:16Z [Claude Code, anthropic/claude-opus-5-6] as the specifier, corrected the approved spec on the
  human's decision to settle `S5` of the merged review at `38523b18` by a limitation and not by more code. R1 now says
  that the line of success gives the message handed to git, as before the unit. Reading the subject back from the
  commit, the handling of stray blanks and the handling of a letter that only folds to one of a prefix are taken out,
  with their tests, which also ends what `S1`, `S2`, `S4`, `C6` and `C7` were about. The spec went from 1480 to 1660
  words. The status stays `in-progress`
- 2026-12-30T11:44:03Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, on the spec as corrected in
  `7ce42dd1`, removed from `plan.md` the tasks of `S1`, `S2`, `S4`, `C3`, `C6` and `C7` whose work the spec takes out,
  and added the tasks of the removal
- 2026-12-30T11:44:58Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, regression run of `S5`: none, the
  human settled it by a correction of the spec, and the code it was about, the reading of the subject from the commit,
  is removed with its tests
- 2026-12-30T11:44:59Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, removed in `2cb19153` what the
  corrected spec takes out, with `scripts/agentrite.mjs` as on `origin/master`, and brought `COMMANDS.md` in line in
  `89f93038`. On `89f93038`, `npm test` reported 3693 tests passed, 41 skipped and none failed, and
  `npm run check-changes` passed. The status stays `in-progress`
- 2026-12-30T11:47:16Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `a9c12b34` for merging as a
  delta review from `38523b18`. No findings. The review is in
  `.reviews/0223-log-takes-a-prefix-with-a-colon/review-2026-12-30T114642Z-openai-gpt-6.2-sol.md`. Did not verify the 41
  skipped tests.
- 2026-12-30T11:47:30Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at `a9c12b34` for merging as
  a delta review from `38523b18`. No findings. The review is in
  `.reviews/0223-log-takes-a-prefix-with-a-colon/review-2026-12-30T114710Z-openai-gpt-6.3-astra.md`. Did not verify the
  41 skipped tests.
- 2026-12-30T11:53:04Z [Claude Code, anthropic/claude-sonnet-5-6] as the review-merger, merged the reviews of the unit
  at `a9c12b34` into one. Returned no findings. Blocking findings: none. The merged review is
  `.reviews/0223-log-takes-a-prefix-with-a-colon/merged-2026-12-30T115304Z-anthropic-claude-sonnet-5-6.md`, of the
  source reviews `review-2026-12-30T114642Z-openai-gpt-6.2-sol.md` and
  `review-2026-12-30T114710Z-openai-gpt-6.3-astra.md`. No source review was left out
- 2026-12-30T12:25:01Z [human] set the unit to implemented, on the review at `a9c12b34`. The status is `implemented`

## Amendments
