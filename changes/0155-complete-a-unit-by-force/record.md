---
kind: feature
status: implemented
timestamp: 2026-12-10T16:09:14Z
---

# 0155 Set a unit to implemented by force

## Log

- 2026-12-10T16:09:40Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on the human's request for a `--force`
  option of `npx agentrite complete` that skips its checks, wrote the spec. Numbered 0155: the highest number in
  `changes/` is 0154. Made it a feature, since which checks are skipped and what the entry says are decisions. Kept the
  checks whose failure leaves the repository wrong, as a feature's plan not ticked, which the change check refuses. The
  status is `draft`
- 2026-12-11T00:00:36Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `60dcca43` as a full spec review. Returned `F1` through `F6` in
  `.reviews/0155-complete-a-unit-by-force/spec-review-2026-12-10T235957Z-openai-gpt-6.2-sol.md`. The original request
  was available through the specifier’s entry.
- 2026-12-11T00:07:02Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, revised the spec on the six findings
  of the spec review, as the human decided. F1: added the usage supported as a decision, the entry of `--force`
  attesting to the completion commit alone and earlier work off the unit's branch needing its own entry by the human.
  F2: R2 keeps the refusal of a feature with no plan and of a task not ticked in the plan of any kind, and R9 tests a
  bug with a task not ticked. F3: R3 gives the commit prefix of the kind. F4: added R10, a refusal with no branch
  checked out whose message does not name the unit's branch, and a decision on it. F5: R8 adds C20 and C21 of
  `CONTRACTS.md`. F6: corrected the fallback of BTR1, since `log` writes no front matter. Added the new requirement as
  R10 so that the numbers the review names keep their meaning. The status stays `draft`
- 2026-12-11T00:08:44Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `30adfa55` as a delta spec review from `60dcca43`. Returned `F7` and `F8` in
  `.reviews/0155-complete-a-unit-by-force/spec-review-2026-12-11T000819Z-openai-gpt-6.2-sol.md`. The original request
  was available through the specifier’s entry.
- 2026-12-11T00:11:24Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, revised the spec on the two findings
  of the delta spec review. F7: the decision on the usage supported asks for an exception of its own only for earlier
  work on a branch that is neither the unit's branch nor a variant's branch of it. F8: R10 and the decision on a missing
  branch now say that the message with `--force` does not say that a unit is set to implemented on its branch, since the
  message without it names no branch. The status stays `draft`
- 2026-12-11T00:12:00Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `4bd557dd` as a delta spec review from `30adfa55`. No findings. The review is in
  `.reviews/0155-complete-a-unit-by-force/spec-review-2026-12-11T001146Z-openai-gpt-6.2-sol.md`. The original request
  was available through the specifier’s entry.
- 2026-12-11T00:13:53Z [human] approved the spec. The status is `approved`
- 2026-12-11T00:16:25Z [Claude Code, anthropic/claude-opus-5-5] as the planner, wrote the plan against the tree of the
  unit's branch at `8e5a1330`. The checks `--force` keeps and those it skips are split into functions that both paths of
  `completeUnit` share, the tests come first in a commit of their own, and `CONTRACTS.md` gets C20, C21 and the line
  numbers of the two scripts that the change moves. Every requirement R1 to R10 has a task. The status stays `approved`
- 2026-12-11T00:16:44Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work. The status is
  `in-progress`
- 2026-12-11T00:24:48Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, built the unit by its plan in
  three commits: the tests (`feature-0155 Test complete --force`, which failed on the missing export alone), the code
  and the documents. The tests of `--force` for the parsing, the entry, the command on `master` and on the unit's
  branch, the kept refusals and the missing branch are in `tests/agentrite-complete.test.mjs`
- 2026-12-11T00:24:48Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, on the final tree, `npm test`
  reports 2835 passing and 0 failing, and `npm run check-changes` passes. The Verification item that runs the command in
  a scratch clone was not run apart from the tests, which run the command in a temporary repository on `master` and with
  a detached `HEAD`. The status is `in-progress`
- 2026-12-11T00:30:52Z [Codex, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `06eb25c7` for merging as a
  full review. Returned `S1`, `S2`, `P1`, `P2`, `P3`, `P4`, `P5` and `C1`. The findings are in
  `.reviews/0155-complete-a-unit-by-force/review-2026-12-11T003037Z-openai-gpt-6.2-sol.md`. The suite skipped 37 cases,
  including Docker-dependent cases.
- 2026-12-11T00:30:58Z [Antigravity CLI, google/gemini-4-neon-high] as the reviewer, reviewed the unit at `06eb25c7` for
  merging as a full review. Returned `S1`, `P1`, `P2`, `P3`, `P4`, `C1`, `C2` and `C3`. The findings are in
  `.reviews/0155-complete-a-unit-by-force/review-2026-12-11T003011Z-google-gemini-4-neon-high.md`. Did not verify the 37
  Docker-dependent tests of `npm test`, which the sandbox skips for lack of Docker
- 2026-12-11T00:31:16Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `06eb25c7` for merging as a
  full review. Returned `S1` to `S4`, `P1` to `P3`, and `C1` and `C2`. The findings are in
  `.reviews/0155-complete-a-unit-by-force/review-2026-12-11T003042Z-openai-gpt-6.2-sol.md`. The suite passed with 37
  tests skipped, and the change check and wrap check passed
- 2026-12-11T00:31:22Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at `06eb25c7` for
  merging as a full review, the run holding no review of the unit before it. Returned `S1`, `P1` to `P4` and `C1` to
  `C3`. The findings are in
  `.reviews/0155-complete-a-unit-by-force/review-2026-12-11T003109Z-anthropic-claude-fable-5-2.md`. Ran the open item of
  the Verification of the plan in a scratch clone. Did not verify that the hooks of the kit run on the commit of
  `--force` apart from the tests
- 2026-12-11T00:35:51Z [Junie, google/gemini-4-neon] as the reviewer, reviewed the unit at `06eb25c7` for merging as a
  full review. Returned `S1`, `P1`, `P2`, `P3`, `C1` and `C2`. The findings are in
  `.reviews/0155-complete-a-unit-by-force/review-2026-12-11T003521Z-google-gemini-4-neon.md`. Did not verify the 37
  Docker-dependent tests skipped in the sandbox
- 2026-12-11T00:37:27Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `06eb25c7` into one. Returned `S1`, `S2`, `S3`, `P1`, `P2`, `P3`, `P4`, `P5`, `P6`, `P7`, `C1`, `C2` and `C3`.
  Blocking findings: `S1`, `S2`, `S3`, `P1`, `P6`, `P7`, `C1`, `C2`. The merged review is
  `.reviews/0155-complete-a-unit-by-force/merged-2026-12-11T003700Z-anthropic-claude-sonnet-5-5.md`, of the source
  reviews `review-2026-12-11T003037Z-openai-gpt-6.2-sol.md`, `review-2026-12-11T003011Z-google-gemini-4-neon-high.md`,
  `review-2026-12-11T003042Z-openai-gpt-6.2-sol.md`, `review-2026-12-11T003109Z-anthropic-claude-fable-5-2.md` and
  `review-2026-12-11T003521Z-google-gemini-4-neon.md`. None was left out
- 2026-12-11T00:40:25Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, as accepted by the definition of
  the orchestrator, applied `S1`, `P1`, `P3`, `P4`, `P5`, `P6`, `C1`, `C2` and `C3` of the merged review. S1:
  `COMMANDS.md` now says the no-branch message names the force wording and the old-format review refusal is made without
  `--force`. P1: ran the scratch clone on a scratch branch off the unit's commits with the plan ticked:
  `complete 0155 --force` exited 0 and committed `record.md` alone with the entry naming `scratch`, and with a detached
  `HEAD` it exited 1 with the message of R10. The box is ticked. P3: the line range of C25 is 2777 to 2781, found by the
  content of the original lines. P4: the bug-plan and detached `HEAD` refusal tests assert empty standard output, one
  `agentrite: ` line and the unchanged state. P5: the `--force` paragraph of `COMMANDS.md` now stands after the line
  printed on success. P6: the two reformatted tests are put back. C1: `assertForcedCompleted` calls `assertCompleted`
  with the pattern of its entry. C2: the test context is named `testContext`. C3: `completeUnit` tests `force` once,
  through `checkedBranchRun`. `P2` and `P4`'s remark on the test-first commit need no change: the import failure of
  `56f4003d` loaded no test of the file, so the tests failed together
- 2026-12-11T00:40:25Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, proposed to decline `S2`: the trim
  of the branch name is that of `checkedOutBranch`, which every command that names the branch uses, and a branch whose
  name ends in a no-break space is outside the usage the spec supports. The fix would change a function shared with
  other commands, which the unit does not ask for
- 2026-12-11T00:40:25Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, proposed to decline `S3`: R4 fixes
  the form of the entry, with the branch in one pair of backticks, and a backtick in a branch name is outside the usage
  the spec supports. Escaping it would change the form the spec and `COMMANDS.md` give
- 2026-12-11T00:40:25Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, proposed to decline `P7`: the tree
  needs no change, and rewriting the two commits is for the human to ask for, as `AGENTS.md` forbids a rewrite of a
  commit that exists unasked. The reformatted lines were put back in the later commit, and the code commits that follow
  keep the diff to the lines of the unit
- 2026-12-11T00:41:52Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, on the final tree after these
  changes, `npm test` reports 2835 passing and 0 failing, and `npm run check-changes` passes. The status is
  `in-progress`
- 2026-12-11T00:54:31Z [human] decided the proposed decline of `S2`: declined
- 2026-12-11T00:54:31Z [human] decided the proposed decline of `S3`: declined
- 2026-12-11T00:54:32Z [human] decided the proposed decline of `P7`: declined
- 2026-12-11T01:05:21Z [Codex, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `042a3e72` for merging as a
  delta review from `06eb25c7`. Returned `P2`, `P3`, `P4`, `P5` and `C4`. The findings are in
  `.reviews/0155-complete-a-unit-by-force/review-2026-12-11T010515Z-openai-gpt-6.2-sol.md`. The suite skipped 37 cases,
  including Docker-dependent cases.
- 2026-12-11T01:05:23Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `042a3e72` for merging as a
  delta review from `06eb25c7`. Returned `P2`, `P3`, `P4` and `P5`. The findings are in
  `.reviews/0155-complete-a-unit-by-force/review-2026-12-11T010451Z-openai-gpt-6.2-sol.md`. The suite passed with 37
  tests skipped, and the change check and wrap check passed
- 2026-12-11T01:05:31Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at `042a3e72` for
  merging as a delta review from `06eb25c7`, the commit of the merged review. Verified `S1`, `P1` to `P6` and `C1` to
  `C3` of it, and took the decisions of the human on `S2`, `S3` and `P7` from the record. Returned `P2`, `P4` and `P5`.
  The findings are in `.reviews/0155-complete-a-unit-by-force/review-2026-12-11T010526Z-anthropic-claude-fable-5-2.md`.
  Did not verify that the hooks of the kit run on the commit of `--force` apart from the tests, nor the 37 tests the
  suite skips here
- 2026-12-11T01:05:41Z [Antigravity CLI, google/gemini-4-neon-high] as the reviewer, reviewed the unit at `042a3e72` for
  merging as a delta review from `06eb25c7`. Returned `P2`, `P4` and `P5`. The findings are in
  `.reviews/0155-complete-a-unit-by-force/review-2026-12-11T010511Z-google-gemini-4-neon-high.md`. Did not verify the 37
  Docker-dependent tests of `npm test`, which the sandbox skips for lack of Docker
- 2026-12-11T01:08:39Z [Junie, google/gemini-4-neon] as the reviewer, reviewed the unit at `042a3e72` for merging as a
  delta review from `06eb25c7`. Returned `P2`, `P3`, `P4` and `P5`. The findings are in
  `.reviews/0155-complete-a-unit-by-force/review-2026-12-11T010756Z-google-gemini-4-neon.md`. Did not verify the 37
  Docker-dependent tests skipped in the sandbox
- 2026-12-11T01:09:36Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `042a3e72` into one. Returned `P2`, `P3`, `P4`, `P5` and `C4`. Blocking findings: `C4`. The merged review is
  `.reviews/0155-complete-a-unit-by-force/merged-2026-12-11T010936Z-anthropic-claude-sonnet-5-5.md`, of the source
  reviews `review-2026-12-11T010515Z-openai-gpt-6.2-sol.md`, `review-2026-12-11T010451Z-openai-gpt-6.2-sol.md`,
  `review-2026-12-11T010526Z-anthropic-claude-fable-5-2.md`, `review-2026-12-11T010511Z-google-gemini-4-neon-high.md`
  and `review-2026-12-11T010756Z-google-gemini-4-neon.md`. None was left out
- 2026-12-11T01:11:33Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, as accepted by the definition of
  the orchestrator, applied `C4`, `P3` and `P5` of the merged review at `042a3e72`. C4: the tests of a bug's plan and of
  no branch checked out call `assertRefused`, which takes the arguments. P3: C25 gives `scripts/agentrite.mjs` 2781 to
  2788, the `merging` array to the line that joins the prompt. P5: the note on the refusals made without `--force` alone
  stands in the list before the first of them. `P2` and `P4` need no change in the tree: `56f4003d` is a commit that
  exists, and failed on the missing export, which stopped the file from loading, so that the two usage tests failed with
  the rest of it. The kept-refusal tests that stay on the unit's branch do so because their setup is that branch's
- 2026-12-11T01:11:33Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, on the final tree, `npm test`
  reports 2835 passing and 0 failing, and `npm run check-changes` passes. The status is `in-progress`
- 2026-12-11T01:15:31Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at `a44b8921` for
  merging as a delta review from `042a3e72`, the commit of the merged review. Verified `P2` to `P5` and `C4` of it.
  Returned `S4`, `P2` and `P4`. The findings are in
  `.reviews/0155-complete-a-unit-by-force/review-2026-12-11T011528Z-anthropic-claude-fable-5-2.md`. Did not verify that
  the hooks of the kit run on the commit of `--force` apart from the tests, nor the 37 tests the suite skips here
- 2026-12-11T01:15:33Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `a44b8921` for merging as a
  delta review from `042a3e72`. Returned `P2` and `P4`. The findings are in
  `.reviews/0155-complete-a-unit-by-force/review-2026-12-11T011321Z-openai-gpt-6.2-sol.md`. The suite passed with 37
  tests skipped, and the change check and wrap check passed
- 2026-12-11T01:15:34Z [Codex, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `a44b8921` for merging as a
  delta review from `042a3e72`. Returned `P2`, `P3` and `P4`. The findings are in
  `.reviews/0155-complete-a-unit-by-force/review-2026-12-11T011527Z-openai-gpt-6.2-sol.md`. The suite skipped 37 cases,
  including Docker-dependent cases.
- 2026-12-11T01:15:49Z [Antigravity CLI, google/gemini-4-neon-high] as the reviewer, reviewed the unit at `a44b8921` for
  merging as a delta review from `042a3e72`. Returned `P2`, `P4` and `C5`. The findings are in
  `.reviews/0155-complete-a-unit-by-force/review-2026-12-11T011526Z-google-gemini-4-neon-high.md`. Did not verify the 37
  Docker-dependent tests of `npm test`, which the sandbox skips for lack of Docker
- 2026-12-11T01:16:59Z [Junie, google/gemini-4-neon] as the reviewer, reviewed the unit at `a44b8921` for merging as a
  delta review from `042a3e72`. Returned `P2`, `P4` and `C5`. The findings are in
  `.reviews/0155-complete-a-unit-by-force/review-2026-12-11T011624Z-google-gemini-4-neon.md`. Did not verify the 37
  Docker-dependent tests skipped in the sandbox
- 2026-12-11T01:17:46Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `a44b8921` into one. Returned `S4`, `P2`, `P3` and `P4`. Blocking findings: none. The merged review is
  `.reviews/0155-complete-a-unit-by-force/merged-2026-12-11T011746Z-anthropic-claude-sonnet-5-5.md`, of the source
  reviews `review-2026-12-11T011528Z-anthropic-claude-fable-5-2.md`, `review-2026-12-11T011321Z-openai-gpt-6.2-sol.md`,
  `review-2026-12-11T011527Z-openai-gpt-6.2-sol.md`, `review-2026-12-11T011526Z-google-gemini-4-neon-high.md` and
  `review-2026-12-11T011624Z-google-gemini-4-neon.md`. None was left out
- 2026-12-11T01:18:15Z [human] set the unit to implemented, on the review at `a44b8921`. The status is `implemented`

## Amendments
