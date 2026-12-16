---
kind: feature
status: implemented
timestamp: 2026-12-16T14:37:18Z
---

# 0186 A branch takes no commit with a forbidden trailer

## Log

- 2026-12-16T14:38:02Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master`, wrote `spec.md` on the
  human's request to keep a harness from committing a forbidden trailer past the `commit-msg` hook, after Junie did so
  with `--no-verify` in 22 commits of three projects. Made it a feature. Read Junie's sessions of 2026-12-11 and
  2026-12-12 and the prompt in its jar, "Git hooks" of `SETUP.md`, "Commit messages" and "Getting the work back" of
  `SANDBOX.md`, C16 of `CONTRACTS.md`, the hooks of the image and the bring-back of the wrapper, and tried the hook in a
  scratch repository. The human chose the rule in the standards, the refusal message and the `reference-transaction`
  hook in one unit, commits on a remote-tracking ref as known history, and the host's hook in place of a check of its
  own at the bring-back, and declined recording the commits elsewhere. The specifier's choices, which the human has not
  decided: the wording of R1, R2 and R6, the refs under `refs/remotes/sandbox/` as not known, and the commands R4 names.
  The status is `draft`
- 2026-12-16T15:09:03Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master`, added to the non-goals
  the check of wrapping where a branch moves, on the human's decision, after another session noted that `--no-verify`
  skips the `pre-commit` hook too. None of the 22 commits with Junie's trailer holds Markdown that `npx agentrite wrap`
  would change. The status is `draft`
- 2026-12-16T18:01:41Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master`, moved BTR2 into the
  requirements as R11 on the human's decision: `init` and `refresh` give a notice where git is older than 2.28. The
  status is `draft`
- 2026-12-16T18:07:01Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` in full
  at `4e342136e95e38023907d49d99630f8c7d203c15`. Findings F1, F2, F3, F4, F5 and F6 are in
  `.reviews/0186-a-branch-takes-no-forbidden-trailer/spec-review-2026-12-16T180557Z-openai-gpt-6.3-astra.md`. Could not
  verify that no Junie setting disables the trailer or that the hook was installed for each of the 22 commits.
- 2026-12-16T18:16:48Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master`, revised `spec.md` on the
  spec review at `4e342136`, on the human's decisions. Fixed F1 by stating in R5 that a commit a branch or
  remote-tracking ref still reaches makes the hook refuse nothing, and recording a branch made again at a commit only a
  deleted branch reached as a limitation. Fixed F2 by having R6 say to run the command of a commit again without the
  lines, since `git commit --only` and `-a` leave the index as it was, and added its test to R10. Fixed F3 by R8 putting
  the work tree and index of a checked-out branch back as they were after a refused bring-back, the human choosing this
  over a check of the wrapper's own, with its test in R10, and recorded a refused `git merge` outside the bring-back as
  a limitation. Fixed F4 by R8 giving the advice to make the commits again only when the hook named a forbidden trailer.
  Recorded F5, a push of a detached `HEAD` or of a refspec naming a commit, as a limitation, with the corrected reason.
  Fixed F6 by saying that `pre-commit` asks for the wrapping once a later commit stages the file. Narrowed the Context
  to what was verified: Junie's prompt has no condition on a setting and its documentation names none, and the hook
  refused the first commit in this repository. Reproduced F2 and F3 with git 2.53 first. The spec is 2279 words, against
  1861 first. The status is `draft`
- 2026-12-16T18:19:02Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `ffefdb8bf544071ad877451a56d7e97fc190976a` as a delta from `4e342136e95e38023907d49d99630f8c7d203c15`. Finding F1 of
  this delta is in
  `.reviews/0186-a-branch-takes-no-forbidden-trailer/spec-review-2026-12-16T181846Z-openai-gpt-6.3-astra.md`.
- 2026-12-16T18:48:45Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master`, fixed F1 of the delta
  spec review at `ffefdb8b`, on the human's decision: R5 names a known commit, as R4 defines it, in place of restating
  the definition without the refs under `refs/remotes/sandbox/`. The status is `draft`
- 2026-12-16T18:49:09Z [human] approved the spec. The status is `approved`
- 2026-12-16T18:54:18Z [Claude Code, anthropic/claude-opus-5-5] as the planner, wrote `plan.md`, in seven commit points,
  against the tree of the unit's branch, after trying a `reference-transaction` hook with git 2.47 in a scratch
  repository: it refused `git commit --no-verify`, a fetch into a branch and a fast-forward merge, and
  `git read-tree -m -u` put back the work tree and index a refused merge had written. One hook file,
  `container/hooks/reference-transaction`, serves the host and the image. BTR1 is not planned, since it was not taken
  into the requirements. The status is `approved`
- 2026-12-16T18:55:38Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work. The status is
  `in-progress`
- 2026-12-16T18:58:23Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, added to `plan.md` the handling of
  a sandbox image that lacks the new hook: without it `init` and `refresh` failed there on writing into the hooks
  directory, which belongs to root, as they would have in the image of this session, whose kit is older. Its tests are
  in the commits of points 3 and 4
- 2026-12-16T19:01:37Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, changed how a refused bring-back
  puts a checked-out branch back, against `plan.md` as written, after trials with git 2.47 in scratch repositories.
  `git read-tree -m -u <ref> HEAD` dropped a staged change of the developer that was the same as one of the run, so the
  wrapper takes the index as a tree before the merge and reads back to that. With `merge.autoStash` set, the refused
  merge left the developer changes in `MERGE_AUTOSTASH` and not in the work tree, so the wrapper merges with autostash
  off: a developer who sets it and whose local changes overlap the commits of a run now gets the branch left and the
  advice to merge. The merge and the fetch run with `LC_ALL=C`, since the refusal of a hook is told by the message of
  git. The tests of `tests/sandbox-unit-run.test.mjs` cover the staged file and the autostash
- 2026-12-16T19:02:52Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, updated the line numbers that C6,
  C10, C16, C22, C24, C25 and C28 of `CONTRACTS.md` cite in the files the unit lengthened
- 2026-12-16T19:16:54Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, ran `npm test` on each of the
  commits of points 1, 3 and 5, after the fact, in a clone. At `106147e6` and `9d48a704` the failures are in the tests
  those commits add or change, and in `tests/sandbox-git-environment.test.mjs`, which runs some of them nested. At
  `ef22cdc4` the tests of `tests/commit-msg-hook.test.mjs`, `tests/pre-commit-hook.test.mjs` and
  `tests/settings-update.test.mjs` failed too: commit point 4 had broken them, their projects getting the new hook
  without its checker, and `9ecbe76e` fixes them. So the check of `plan.md` for commit point 5 did not hold, and was
  removed from it
- 2026-12-16T19:16:54Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, the suites on `0b885bef`:
  `npm test` ran 3421 tests, of which 3380 passed, none failed and 41 were skipped, those that need Docker among them,
  so the image build with the new files and the commits in a container are not verified. By hand, in a scratch
  repository where `init` wrote the hooks, with git 2.47, `git commit --no-verify` with `Co-authored-by` was refused
  with the text of R6. A git before 2.28 was stood in for by its version string alone
- 2026-12-16T19:16:54Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, two things left as they are. After
  a refused bring-back, a new run of the same unit still says to merge `sandbox/<branch>` first, a merge the hook
  refuses again, with its own advice. And in this repository `npx agentrite init` and `refresh` run the working tree, so
  they would write the new hook while `node_modules/agentrite` holds a release without its checker, and every commit
  would then be refused until that release is installed
- 2026-12-16T19:21:53Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `ca0826b0933b50ae3ec6d28a03d9485c5df7d1a6` for merging as a full review. Returned `S1`, `S2`, `S3`, `C1` and `C2`. The
  findings are in `.reviews/0186-a-branch-takes-no-forbidden-trailer/review-2026-12-16T192121Z-openai-gpt-6.2-sol.md`.
  Did not verify the Docker-backed tests or run an actual Git older than 2.28.
- 2026-12-16T19:22:34Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at `ca0826b0` for merging in
  full. Returned `S1`, `S2`, `S3`, `S4`, `S5`, `S6`, `P1`, `C1`, `C2`, `C3` and `C4` in
  `.reviews/0186-a-branch-takes-no-forbidden-trailer/review-2026-12-16T192117Z-openai-gpt-6.3-astra.md`. Could not
  verify the Docker cases or run a git older than 2.31.
- 2026-12-16T19:28:30Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at
  `ca0826b0933b50ae3ec6d28a03d9485c5df7d1a6` for merging, as a full review. Returned `S1`, `P1`, `C1`, `C2`, `C3`, `C4`
  and `C5`, and two notes. The findings are in
  `.reviews/0186-a-branch-takes-no-forbidden-trailer/review-2026-12-16T192742Z-anthropic-claude-fable-5-2.md`. Did not
  verify the image build and the tests that need Docker, which were skipped, the hook under a git before 2.47, nor the
  executable bit of the hook file in the published package
- 2026-12-16T19:30:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `ca0826b0933b50ae3ec6d28a03d9485c5df7d1a6` into one. Returned `S1`, `S2`, `S3`, `S4`, `S5`, `S6`, `S7`, `S8`, `P1`,
  `C1`, `C2`, `C3`, `C4`, `C5`, `C6`, `C7` and `C8`. Blocking findings: `S1`, `S2`, `S3`, `S4`, `S5`, `S6`, `S7`, `S8`,
  `C1`, `C2`, `C3`, `C4`. The merged review is
  `.reviews/0186-a-branch-takes-no-forbidden-trailer/merged-2026-12-16T193000Z-anthropic-claude-sonnet-5-5.md`, of the
  source reviews `review-2026-12-16T192121Z-openai-gpt-6.2-sol.md`, `review-2026-12-16T192117Z-openai-gpt-6.3-astra.md`
  and `review-2026-12-16T192742Z-anthropic-claude-fable-5-2.md`. No source review was left out
- 2026-12-16T19:35:35Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, as the definition of the
  orchestrator accepts them, and not as a decision of the human, took up the findings of the merged review of
  `ca0826b0`: `S1` to `S8`, `P1` and `C1` to `C8` are accepted, and none is proposed to be declined. Added their tasks
  to `plan.md` before the work
- 2026-12-16T19:44:01Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, regression run of `S1`, `S3` and
  `S5`: at `ca0826b0`, without the fix, with the tests of `d3f77d3d`, `tests/sandbox-unit-run.test.mjs` failed in the
  test of the unstaged deletion and the ignored mode (S1, S5) and in that of the autostash (S3)
- 2026-12-16T19:44:01Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, regression run of `S2`: at
  `ca0826b0`, without the fix, with the tests of `d3f77d3d`, `tests/sandbox-unit-run.test.mjs` failed in the two tests
  of a check that cannot run
- 2026-12-16T19:44:02Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, regression run of `S4` and `S6`:
  at `ca0826b0`, without the fix, with the tests of `d3f77d3d` and `container/entry-point.mjs` present for them to copy,
  `tests/reference-transaction-hook.test.mjs` failed in the test of the linked kit (S4) and in that of the symbolic
  branch (S6)
- 2026-12-16T19:44:02Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, regression run of `S7`: at
  `ca0826b0`, without the fix, with the tests of `d3f77d3d`, `tests/agentrite-init.test.mjs` failed with a git of 2.27.0
  and of 2.30.0, which a stand-in on the `PATH` imitates
- 2026-12-16T19:44:02Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, regression run of `C1`: at
  `ca0826b0`, without the fix, with the tests of `d3f77d3d`, `tests/check-branch-commits.test.mjs` failed in the three
  tests of a malformed line
- 2026-12-16T19:44:02Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, regression run of `C7` and `C8`:
  at `ca0826b0`, without the fix, with the tests of `d3f77d3d`, `tests/agentrite-hook.test.mjs` failed to load, since it
  imports `isWrittenHook`, and with an empty function of that name added it failed in the tests of the notice without a
  repository (C7) and of the hooks written (C8)
- 2026-12-16T19:44:02Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, regression run of `C2`, `C3` and
  `C4`: none, since C2 is a change to a test that needs Docker, C3 to names and C4 to how code is written, whose
  behavior the tests of the bring-back hold. The script of the C2 test was run on the host with an empty hooks
  directory, and made both commits
- 2026-12-16T19:44:02Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, settled `S1`, `S3` and `S5` by
  having the wrapper ask the hooks of the host about the move, in a transaction it aborts, before it merges a
  checked-out branch, in place of merging and putting the files back, which the Decisions of `spec.md` describe. The
  requirement of R8 reads the same, and the wrapper still judges no commit itself. With nothing to put back,
  `merge.autoStash` applies again. The decision is left to the human to confirm
- 2026-12-16T19:44:03Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, for `S6`, a symbolic branch onto a
  ref outside `refs/heads/` is checked as it is made and makes no commit known. That ref moving later moves the branch
  with nothing checked, since git reports no change of a branch then
- 2026-12-16T19:45:41Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, verified the work of round 2 in
  the sandbox at 95950fbd: `npm test` ran 3433 tests, 3392 passed, none failed and 41 were skipped, those that need
  Docker among them, so that the image build, its copy of `entry-point.mjs` and the changed commit tests in a container
  were not run. No git older than 2.31 was run, only a stand-in for one
- 2026-12-16T19:49:29Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `6aee1be5f52253a49e4beeb39f48b44ed757c051` for merging as a delta review from
  `ca0826b0933b50ae3ec6d28a03d9485c5df7d1a6`. Returned `S6`, `S9`, `C1` and `C9`. The findings are in
  `.reviews/0186-a-branch-takes-no-forbidden-trailer/review-2026-12-16T194853Z-openai-gpt-6.2-sol.md`. Did not verify
  the Docker cases or run an actual Git older than 2.31.
- 2026-12-16T19:49:55Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at `6aee1be5` for merging as
  a delta review from `ca0826b0`. Returned `S2`, `S6`, `S9`, `S10`, `C1`, `C9` and `C10`. The findings are in
  `.reviews/0186-a-branch-takes-no-forbidden-trailer/review-2026-12-16T194906Z-openai-gpt-6.3-astra.md`. Could not
  verify the Docker cases or run a git older than 2.31.
- 2026-12-16T19:57:39Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at
  `6aee1be5f52253a49e4beeb39f48b44ed757c051` for merging, as a delta review from
  `ca0826b0933b50ae3ec6d28a03d9485c5df7d1a6`. Returned `S6`, `S9`, `P2`, `C9` and `C10`. The findings are in
  `.reviews/0186-a-branch-takes-no-forbidden-trailer/review-2026-12-16T195631Z-anthropic-claude-fable-5-2.md`. Did not
  verify the 41 tests that need Docker, the build of the image among them, or a real git older than 2.31, of which only
  a stand-in was run
- 2026-12-16T19:59:02Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `6aee1be5f52253a49e4beeb39f48b44ed757c051` into one. Returned `S2`, `S6`, `S9`, `S10`, `P2`, `C1`, `C9` and `C10`.
  Blocking findings: `S2`, `S6`, `S9`, `C1`. The merged review is
  `.reviews/0186-a-branch-takes-no-forbidden-trailer/merged-2026-12-16T195902Z-anthropic-claude-sonnet-5-5.md`, of the
  source reviews `review-2026-12-16T194853Z-openai-gpt-6.2-sol.md`, `review-2026-12-16T194906Z-openai-gpt-6.3-astra.md`
  and `review-2026-12-16T195631Z-anthropic-claude-fable-5-2.md`. No source review was left out
- 2026-12-16T20:02:24Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, as the definition of the
  orchestrator accepts them, and not as a decision of the human, took up the findings of the merged review of
  `6aee1be5`: `S2`, `S9`, `S10`, `P2`, `C1`, `C9`, `C10` and the first two cases of `S6` are accepted, and the third
  case of `S6` is proposed to be declined
- 2026-12-16T20:09:01Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, regression run of `S2`, `C1` and
  `C10`: at `6aee1be5`, without the fix, with the tests of `1eb3d67f`, `tests/sandbox-unit-run.test.mjs` failed in the
  test of a `node` ending with status 3 (S2) and `tests/check-branch-commits.test.mjs` in the tests of a tab in a branch
  and of an empty line (C1) and in those of a refused message, which now ends with 1 (C10)
- 2026-12-16T20:09:01Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, regression run of `S9`: at
  `6aee1be5`, without the fix, with the tests of `1eb3d67f`, `tests/sandbox-unit-run.test.mjs` failed in the test of a
  bring-back refused only during the merge
- 2026-12-16T20:09:01Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, regression run of `S6`: at
  `6aee1be5`, without the fix, with the tests of `1eb3d67f`, `tests/reference-transaction-hook.test.mjs` failed in the
  test of a symbolic branch made with its target in one transaction and in that of a commit a symbolic branch reaches
- 2026-12-16T20:09:01Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, regression run of `P2` and `C9`:
  none, since P2 is on the plan and C9 on how lines are wrapped
- 2026-12-16T20:09:01Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, settled `S10`, and `S1`, `S3` and
  `S5` anew, in place of the entry of round 2 on them: the wrapper no longer asks the hooks before the merge. It merges,
  and after a refusal puts back copies of the index and of the files the merge may write, as the Decisions of `spec.md`
  describe, with modes, unstaged deletions and a stashed change kept. A hook of the host now runs once, and nothing of
  this is left for the human to confirm
- 2026-12-16T20:09:01Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, proposed to decline `S6`: as to
  its third case alone, a symbolic branch that moves with the ref outside `refs/heads/` it names, its first two cases
  being accepted and fixed. Such a branch is made by nothing a harness does to commit, so that it takes an agent that
  sets out to get past the check, which the first Decision of `spec.md` leaves undefended. The hook cannot follow every
  such move either: at `prepared`, `git for-each-ref` of git 2.47 leaves out a symbolic branch whose target does not
  exist yet. `SETUP.md` says that the move is not checked
- 2026-12-16T20:10:39Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, verified the work of round 3 in
  the sandbox at 7a7a006e: `npm test` ran 3443 tests, 3402 passed, none failed and 41 were skipped, those that need
  Docker among them. No macOS host, no git older than 2.31 and no image build was run. The status is `in-progress`
- 2026-12-16T22:14:49Z [human] decided the proposed decline of `S6`: declined, as to its third case, a symbolic branch
  that moves with the ref outside `refs/heads/` it names
- 2026-12-16T22:15:04Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, corrected `spec.md` after the human
  declined the third case of `S6` of the review of `6aee1be5`: the first Decision counts making a branch a symbolic ref
  to a ref outside `refs/heads/` and moving that ref among what an agent does to get past the checks, and the
  limitations say that such a branch moves unchecked. No requirement changed
- 2026-12-16T22:18:46Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, after the decision on the third
  case of `S6` and the correction of `spec.md`, found nothing left to apply: the decision declines what no code holds,
  and `SETUP.md` already says that the move is not checked. At 5e65be14 `npm test` ran 3443 tests, 3402 passed, none
  failed and 41 were skipped, those that need Docker among them
- 2026-12-16T22:22:40Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `731d57af3323b4865c11dee6effe764a946fa539` for merging as a delta review from
  `6aee1be5f52253a49e4beeb39f48b44ed757c051`. Returned `S6`, `S11`, `S12`, `P3` and `C1`. The findings are in
  `.reviews/0186-a-branch-takes-no-forbidden-trailer/review-2026-12-16T222202Z-openai-gpt-6.2-sol.md`. Did not verify
  the Docker cases, a macOS host, or an actual Git older than 2.31.
- 2026-12-16T22:24:23Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at
  `731d57af3323b4865c11dee6effe764a946fa539` for merging as a delta review from
  `6aee1be5f52253a49e4beeb39f48b44ed757c051`. Returned `S6`, `S11`, `S12`, `P3`, `C1`, `C11`, `C12` and `C13`. The
  findings are in `.reviews/0186-a-branch-takes-no-forbidden-trailer/review-2026-12-16T222320Z-openai-gpt-6.3-astra.md`.
  Did not verify the Docker cases or image build, macOS or an actual git older than 2.31.
- 2026-12-16T22:31:23Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at
  `731d57af3323b4865c11dee6effe764a946fa539` for merging, as a delta review from
  `6aee1be5f52253a49e4beeb39f48b44ed757c051`. Returned `S11`, `S12`, `P3`, `C11` and `C12`. The findings are in
  `.reviews/0186-a-branch-takes-no-forbidden-trailer/review-2026-12-16T223023Z-anthropic-claude-fable-5-2.md`. Did not
  verify the 41 tests that need Docker, a git before 2.46, or the `cp` of macOS, which the bring-back now runs on the
  host
- 2026-12-16T22:32:31Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `731d57af3323b4865c11dee6effe764a946fa539` into one. Returned `S6`, `S11`, `S12`, `S13`, `P3`, `C1`, `C11`, `C12`
  and `C13`. Blocking findings: `S6`, `S11`, `S12`, `C1`, `C11`. The merged review is
  `.reviews/0186-a-branch-takes-no-forbidden-trailer/merged-2026-12-16T223231Z-anthropic-claude-sonnet-5-5.md`, of the
  source reviews `review-2026-12-16T222202Z-openai-gpt-6.2-sol.md`, `review-2026-12-16T222320Z-openai-gpt-6.3-astra.md`
  and `review-2026-12-16T223023Z-anthropic-claude-fable-5-2.md`. No source review was left out
- 2026-12-16T22:39:43Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, corrected `spec.md` on the human's
  decisions after the merged review of `731d57af`, whose open findings `S11`, `S12`, `C11` and `C13` came from putting
  back a work tree that held the developer's changes. R8 now has the wrapper merge into a checked-out branch only when
  no tracked file is changed, staged or not, leave the commits at `sandbox/<branch>` with advice otherwise, and after a
  refusal set the index and tracked files back to the branch's commit. R10 tests that, and the sixth Decision gives the
  reasons and what was rejected. The first Decision counts making a branch a symbolic ref to a ref outside `refs/heads/`
  as getting past the checks, and the limitations say that the commit such a branch is made at may go unchecked, through
  a chain of symbolic refs or on a git before 2.46, for `S6` and `S13`. The spec is 2667 words, against 2279 that the
  human last accepted
- 2026-12-16T22:43:53Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, as the definition of the
  orchestrator accepts them, and not as a decision of the human, took up the findings of the merged review of
  `731d57af`: `S11`, `S12`, `S13`, `P3`, `C1`, `C11`, `C12` and `C13` are accepted, `S11` and `S12` being settled by R8
  as the specifier corrected it on the human's decisions. `S6` is settled by the same correction, which leaves its case
  outside the usage, and nothing is proposed to be declined
- 2026-12-16T22:50:54Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, regression run of `S11`, `S12` and
  `C11`: at `731d57af`, without the fix, with the tests of `d2a55fd1`, `tests/sandbox-unit-run.test.mjs` failed in the
  four tests of a checked-out branch with a change, in that of a `git status` that fails and in that of files of a
  refused merge that cannot be put back
- 2026-12-16T22:50:54Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, regression run of `C1`: at
  `731d57af`, without the fix, with the tests of `d2a55fd1`, `tests/check-branch-commits.test.mjs` failed in the five
  tests of names git takes for no branch
- 2026-12-16T22:50:54Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, regression run of `C12`: none, the
  finding is the time the hook takes, which no test can show reliably. It is settled by no longer resolving the target
  of a symbolic ref made in the same change, which the corrected spec leaves outside the usage, so the hook reads its
  lines as they come again
- 2026-12-16T22:50:54Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, regression run of `S13`, `P3` and
  `C13`: none, they are findings of the documents and the plan
- 2026-12-16T22:50:55Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, verified the tree of the last
  commit of round 4: `npm test` ran 3449 tests, 3408 passed, none failed and 41 were skipped, those that need Docker
  among them
- 2026-12-16T22:51:05Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, `npm run check-changes` passed on
  the commits of round 4. The status stays `in-progress`
- 2026-12-16T22:54:46Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `ca904a43192023e7e618f9638769c58e323ee4f0` for merging as a delta review from
  `731d57af3323b4865c11dee6effe764a946fa539`. Returned `S14` and `C14`. The findings are in
  `.reviews/0186-a-branch-takes-no-forbidden-trailer/review-2026-12-16T225412Z-openai-gpt-6.2-sol.md`. Did not verify
  the Docker cases, a macOS host, or an actual Git older than 2.46.
- 2026-12-16T22:55:48Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at
  `ca904a43192023e7e618f9638769c58e323ee4f0` for merging as a delta review from
  `731d57af3323b4865c11dee6effe764a946fa539`. Returned `S14`, `S15`, `S16`, `P4`, `C14` and `C15`. The findings are in
  `.reviews/0186-a-branch-takes-no-forbidden-trailer/review-2026-12-16T225452Z-openai-gpt-6.3-astra.md`. Did not verify
  Docker or the image build, macOS or an actual git older than 2.46.
- 2026-12-16T22:58:04Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at
  `ca904a43192023e7e618f9638769c58e323ee4f0` for merging, as a delta review from
  `731d57af3323b4865c11dee6effe764a946fa539`. Returned `S11`, `P4` and `C14`. The findings are in
  `.reviews/0186-a-branch-takes-no-forbidden-trailer/review-2026-12-16T225718Z-anthropic-claude-fable-5-2.md`. Did not
  verify the 41 tests that need Docker, a git before 2.46, or that the human made the decisions the entry of the
  specifier names for the corrected R8
- 2026-12-16T22:59:02Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `ca904a43192023e7e618f9638769c58e323ee4f0` into one. Returned `S11`, `S14`, `S15`, `S16`, `P4`, `C14`, `C15` and
  `C16`. Blocking findings: `S14`, `S15`, `S16`. The merged review is
  `.reviews/0186-a-branch-takes-no-forbidden-trailer/merged-2026-12-16T225901Z-anthropic-claude-sonnet-5-5.md`, of the
  source reviews `review-2026-12-16T225412Z-openai-gpt-6.2-sol.md`, `review-2026-12-16T225452Z-openai-gpt-6.3-astra.md`
  and `review-2026-12-16T225718Z-anthropic-claude-fable-5-2.md`. No source review was left out
- 2026-12-16T23:05:02Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted `S15`, `S16`, `P4`,
  `C15`, `C16` and, of `C14`, the sentence on untracked files, by the definition of the orchestrator. Began their fixes
- 2026-12-16T23:07:56Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, regression run of `S15`: at
  `fcf7f966`, without the fix, with its tests, `tests/sandbox-unit-run.test.mjs` failed in the test of a staged change
  where `git merge-base --is-ancestor` fails and in that of a diverged branch with a change
- 2026-12-16T23:07:56Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, regression run of `C15`: at
  `fcf7f966`, without the fix, with its tests, `tests/sandbox-unit-run.test.mjs` failed in the four tests of a
  checked-out branch with a change, on the missing line about ignored files
- 2026-12-16T23:07:56Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, regression run of `C16`: at
  `fcf7f966`, without the fix, with its test, `tests/check-branch-commits.test.mjs` failed in the test that git is asked
  about each branch name once
- 2026-12-16T23:07:57Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, regression run of `S16`, `P4` and
  `C14`: none, they are findings of the tests as written, of the record and of a document
- 2026-12-16T23:07:57Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, on `P4`: the tests of commit point
  15, `0ac7077e`, held an apostrophe that kept their file from loading, so they were seen to fail only on the code of
  `731d57af` with the file as `d2a55fd1` holds it, which commit point 16 retitled. The task that took `cp` and `rmdir`
  out of `tests/wrapper-fixture.mjs` was added with commit point 17 because the copying that ran them was gone
- 2026-12-16T23:07:57Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, proposed to decline `S11`: R8 is
  true, since the index and tracked files are those of the commit. Directories and their modes are not tracked content,
  and keeping them needs the copying of the work tree that the sixth Decision rejects. What is left is the wording of
  that Decision, that the way taken loses nothing of the developer's, which is for the specifier to qualify or keep on
  the human's decision
- 2026-12-16T23:07:57Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, proposed to decline `S14`: a file
  marked `assume-unchanged` or `skip-worktree`, and a mode under `core.filemode=false`, are changes the developer told
  git not to see. Tried with git 2.47.3: the merge refuses to overwrite such an edited file that the commits change, and
  a plain fast-forward under `core.filemode=false` resets the mode too. A guard would hold back every merge in a sparse
  checkout, whose files are marked `skip-worktree`, or would read and compare every tracked file
- 2026-12-16T23:07:57Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, proposed to decline `C14`: the
  part asking that the recovery entry of `SANDBOX.md` cover a change to commit or stash. The wrapper's message names why
  it held the merge back and what to do, and `AGENTS.md` keeps such a refusal out of `SANDBOX.md`
- 2026-12-16T23:07:57Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, verified the tree of commit point
  20, `c1e459ed`: `npm test` ran 3452 tests, 3411 passed, none failed and 41 were skipped, those that need Docker among
  them. The status stays `in-progress`
- 2026-12-16T23:10:52Z [human] decided the proposed decline of `S11`: declined
- 2026-12-16T23:10:52Z [human] decided the proposed decline of `S14`: declined
- 2026-12-16T23:10:53Z [human] decided the proposed decline of `C14`: declined, as to the part on the recovery entry of
  `SANDBOX.md`
- 2026-12-16T23:11:12Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, corrected `spec.md` after the human
  declined `S11` and `S14` of the review of `ca904a43`: R8 reads a change to a tracked file as one that `git status`
  shows, the sixth Decision says the reset loses no such change, and the limitations name what is no change in that
  sense and what a refused bring-back does not put back. The spec is 2791 words, against 2667 at the last correction
- 2026-12-16T23:13:32Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, found nothing left to fix after
  the human's decisions on `S11`, `S14` and `C14` and the correction of `spec.md`, which changed no code, test or
  document outside this directory. On the tree of `eac2602a`, `npm test` ran 3452 tests, 3411 passed, none failed and 41
  were skipped, those that need Docker among them, and `npm run check-changes` passed. The status stays `in-progress`
- 2026-12-16T23:16:57Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `dab6ba8fab76614f43b28c3897efcad8b0fc5733` for merging as a delta review from
  `ca904a43192023e7e618f9638769c58e323ee4f0`. Returned `C14`, `C15` and `C17`. The findings are in
  `.reviews/0186-a-branch-takes-no-forbidden-trailer/review-2026-12-16T231518Z-openai-gpt-6.2-sol.md`. Did not verify
  the Docker cases, a macOS host, or an actual Git older than 2.46.
- 2026-12-16T23:17:22Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at
  `dab6ba8fab76614f43b28c3897efcad8b0fc5733` for merging as a delta review from
  `ca904a43192023e7e618f9638769c58e323ee4f0`. Returned `C14` and `C15`. The findings are in
  `.reviews/0186-a-branch-takes-no-forbidden-trailer/review-2026-12-16T231549Z-openai-gpt-6.3-astra.md`. Did not verify
  Docker or the image build, macOS or an actual git older than 2.46.
- 2026-12-16T23:19:49Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at
  `dab6ba8fab76614f43b28c3897efcad8b0fc5733` for merging, as a delta review from
  `ca904a43192023e7e618f9638769c58e323ee4f0`. Returned `C17`. The findings are in
  `.reviews/0186-a-branch-takes-no-forbidden-trailer/review-2026-12-16T231940Z-anthropic-claude-fable-5-2.md`. Did not
  verify the 41 tests that need Docker, a git before 2.46, or macOS
- 2026-12-16T23:20:31Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `dab6ba8fab76614f43b28c3897efcad8b0fc5733` into one. Returned `C14`, `C15` and `C17`. Blocking findings: none. The
  merged review is
  `.reviews/0186-a-branch-takes-no-forbidden-trailer/merged-2026-12-16T232031Z-anthropic-claude-sonnet-5-5.md`, of the
  source reviews `review-2026-12-16T231518Z-openai-gpt-6.2-sol.md`, `review-2026-12-16T231549Z-openai-gpt-6.3-astra.md`
  and `review-2026-12-16T231940Z-anthropic-claude-fable-5-2.md`. No source review was left out
- 2026-12-16T23:21:45Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted `C14`, `C15` and `C17` of
  the review of `dab6ba8f` by the definition of the orchestrator, and began their fixes
- 2026-12-16T23:24:19Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, regression run of `C15` and `C17`:
  at `f0c111b1`, without the fix, with its tests, `tests/sandbox-unit-run.test.mjs` failed in the four tests of a
  checked-out branch with a change and in that of a diverged one
- 2026-12-16T23:24:19Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, regression run of `C14`: none, it
  is a finding of a document
- 2026-12-16T23:24:19Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, verified the tree of commit point
  23, `476747a5`: `npm test` ran 3452 tests, 3411 passed, none failed and 41 were skipped, those that need Docker among
  them. The status stays `in-progress`
- 2026-12-16T23:27:51Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `7bb86c79976fcf41c2652e9d71e5c1ec46b24621` for merging as a delta review from
  `dab6ba8fab76614f43b28c3897efcad8b0fc5733`. Returned `C15`. The findings are in
  `.reviews/0186-a-branch-takes-no-forbidden-trailer/review-2026-12-16T232556Z-openai-gpt-6.2-sol.md`. Did not verify
  the Docker cases, a macOS host, or an actual Git older than 2.46.
- 2026-12-16T23:27:57Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at
  `7bb86c79976fcf41c2652e9d71e5c1ec46b24621` for merging, as a delta review from
  `dab6ba8fab76614f43b28c3897efcad8b0fc5733`. Returned no finding. The findings file is
  `.reviews/0186-a-branch-takes-no-forbidden-trailer/review-2026-12-16T232752Z-anthropic-claude-fable-5-2.md`. Did not
  verify the 41 tests that need Docker, a git before 2.46, or macOS
- 2026-12-16T23:28:24Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at
  `7bb86c79976fcf41c2652e9d71e5c1ec46b24621` for merging as a delta review from
  `dab6ba8fab76614f43b28c3897efcad8b0fc5733`. Returned `C15` and `C18`. The findings are in
  `.reviews/0186-a-branch-takes-no-forbidden-trailer/review-2026-12-16T232631Z-openai-gpt-6.3-astra.md`. Did not verify
  Docker or the image build, macOS or an actual git older than 2.46.
- 2026-12-16T23:33:37Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `7bb86c79976fcf41c2652e9d71e5c1ec46b24621` into one. Returned `C15` and `C18`. Blocking findings: none. The merged
  review is
  `.reviews/0186-a-branch-takes-no-forbidden-trailer/merged-2026-12-16T233336Z-anthropic-claude-sonnet-5-5.md`, of the
  source reviews `review-2026-12-16T232556Z-openai-gpt-6.2-sol.md`, `review-2026-12-16T232631Z-openai-gpt-6.3-astra.md`
  and `review-2026-12-16T232752Z-anthropic-claude-fable-5-2.md`. No source review was left out
- 2026-12-16T23:37:22Z [human] ended the run after the merged review of `7bb86c79`, which holds no blocking finding, and
  left `C15` and `C18` open: neither makes a requirement false, `C15` asks for advice on what git does to ignored files
  at any merge of the branch, and `C18` for an assertion of a line the code prints. A task takes both up after the unit
  is merged
- 2026-12-16T23:37:40Z [human] decided the proposed decline of `S6`: declined. This is the decision of
  2026-12-16T22:14:49Z on its third case, written again in the form that `complete` reads
- 2026-12-16T23:37:40Z [human] decided the proposed decline of `C14`: declined. This is the decision of
  2026-12-16T23:10:53Z on the part on the recovery entry of `SANDBOX.md`, written again in the form that `complete`
  reads
- 2026-12-16T23:37:42Z [human] set the unit to implemented, on the review at `7bb86c79976fcf41c2652e9d71e5c1ec46b24621`.
  The status is `implemented`

## Amendments
