---
kind: task
status: implemented
timestamp: 2026-12-16T23:39:54Z
---

# 0191 The advice to merge covers every ignored file

Unit 0186 was set to `implemented` with two findings of its last review left open, `C15` and `C18` of the merged review
of round 6. They are taken up here, on a default branch that holds 0186.

Where the wrapper of the sandbox leaves the commits of a run at `sandbox/<branch>` because the branch is checked out
with a change to a tracked file, its advice to merge them warns only of an ignored file that the commits add. Either
merge it advises also removes an ignored file or directory where the commits add a path above or below it, as an ignored
directory `cache/` where they add a file `cache`, and an ignored file `cache` where they add `cache/output`. The warning
asks to move aside first any ignored file or directory that either merge would overwrite or remove, whatever its path,
as "Getting the work back" of `SANDBOX.md` does for untracked files, and the test of the advice asserts the warning as
it then reads.

The test that a branch which already has commits of its own is advised a merge that need not fast-forward asserts the
line that follows that condition, `'git merge sandbox/<branch>'.`, and not only the condition. It fails where that line
is missing or names `--ff-only`.

## Log

- 2026-12-16T23:39:54Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master`, drafted the task on the
  request of the human to take up `C15` and `C18`, which 0186 left open. The status is `draft`
- 2026-12-16T23:51:31Z [human] approved the record. The status is `approved`
- 2026-12-17T12:55:16Z [Claude Code, anthropic/claude-opus-5-5] as the planner, found that the task needs no plan: it is
  the last line of the advice in the first branch of `say_not_forwarded`, in `container/unit-clone.sh`, and two
  assertions in `tests/sandbox-unit-run.test.mjs`, and the record describes them in full. In a scratch repository,
  `git merge --ff-only` and a true merge each removed an ignored directory `cache/` where the commits add a file
  `cache`, and an ignored file `cache` where they add `cache/output`, as the record says. The assertion of the warning
  is in the test of a checked-out branch with a staged or an unstaged change, is changed and committed before the line
  it covers, and fails there. The assertion of the line after the condition is in the test of a diverged checked-out
  branch with a change. It passes on the tree as it is, so it is shown to fail with that line removed and with
  `--ff-only` in it. `SANDBOX.md` does not quote the warning, and "Getting the work back" there already says overwrite
  or remove, so no document changes
- 2026-12-17T12:59:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work. The status is
  `in-progress`
- 2026-12-17T12:59:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, changed the warning in the first
  branch of `say_not_forwarded` to ask to move aside any ignored file or directory that either merge would overwrite or
  remove, whatever its path, and the two assertions of `tests/sandbox-unit-run.test.mjs`. On `a3708e7a` the warning
  assertion failed and the line assertion passed. With the line after the condition naming `--ff-only` on the fix tree,
  the line assertion failed. On `ea62d08a`, `npm test` reported 3420 passed and 0 failed. No document changes, as the
  planner found
- 2026-12-17T13:02:00Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `ef7da07161f31162a9a7248d8cd2e5a0e028915f` for merging as a full review. Returned no findings. The findings are in
  `.reviews/0191-the-advice-to-merge-covers-every-ignored-file/review-2026-12-17T13:02:00Z-openai-gpt-6.2-sol.md`. The
  test suite and the change check passed; Docker-dependent tests and two Junie prerelease tests were skipped.
- 2026-12-17T13:02:03Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at
  `ef7da07161f31162a9a7248d8cd2e5a0e028915f` for merging as a full review. Returned no findings. The review is in
  `.reviews/0191-the-advice-to-merge-covers-every-ignored-file/review-2026-12-17T130137Z-openai-gpt-6.3-astra.md`. Did
  not verify the 41 skipped tests or when the working tree first showed `in-progress`.
- 2026-12-17T13:02:25Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `ef7da07161f31162a9a7248d8cd2e5a0e028915f` into one. Returned no findings. Blocking findings: none. The merged
  review is
  `.reviews/0191-the-advice-to-merge-covers-every-ignored-file/merged-2026-12-17T130222Z-anthropic-claude-sonnet-5-5.md`,
  of the source reviews `review-2026-12-17T13:02:00Z-openai-gpt-6.2-sol.md` and
  `review-2026-12-17T130137Z-openai-gpt-6.3-astra.md`. None was left out
- 2026-12-17T13:04:22Z [human] set the unit to implemented, on the review at `ef7da07161f31162a9a7248d8cd2e5a0e028915f`.
  The status is `implemented`

## Amendments
