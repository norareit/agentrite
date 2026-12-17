---
kind: bug
status: implemented
timestamp: 2026-12-16T23:39:37Z
---

# 0190 The change check runs through a linked kit

## Log

- 2026-12-16T23:39:37Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master`, wrote `spec.md` on the
  request of the human to specify the old check of the entry point that the reviews of 0186 noted in
  `scripts/check-changes.mjs`, reproduced in a worktree whose `node_modules` is a link. The unit is built on a default
  branch that holds 0186. The status is `draft`
- 2026-12-16T23:47:40Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master`, took in `BTR1` on the
  request of the human, now R3, and dropped the non-goal it replaces
- 2026-12-16T23:49:54Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` in full
  at `e870dd651c9514057adab2ed197bae7b1bd175da`. Finding F1 in
  `.reviews/0190-the-change-check-runs-through-a-linked-kit/spec-review-2026-12-16T234936Z-openai-gpt-6.3-astra.md`. I
  reproduced both link layouts but could not independently verify the original worktree session of the specifier of 0186
- 2026-12-16T23:50:54Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master`, accepted `F1` of the spec
  review and corrected the context: the reviews of 0186 noted the change check from the second round on, not in every
  round
- 2026-12-16T23:51:08Z [human] approved the spec. The status is `approved`
- 2026-12-17T00:11:14Z [Claude Code, anthropic/claude-opus-5-5] as the planner, wrote `plan.md` against the tree at
  `10a986f7`: the change check and the five scripts of R3 tell their entry point by `isEntryPoint` of
  `container/entry-point.mjs`, with regression tests for a linked `node_modules` and a linked `node_modules/agentrite`
  committed first
- 2026-12-17T00:11:41Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work. The status is
  `in-progress`
- 2026-12-17T00:14:19Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, saw the regression tests fail
  without the fix: on `066b1f3e`, `node --test tests/check-changes.test.mjs` reported 50 passing and 4 failing, the
  tests of a fault and of two arguments where `node_modules` and where `node_modules/agentrite` is a link. With the fix
  of the change check, committed as `6fe4c238`, the same file reported 54 passing
- 2026-12-17T00:14:19Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, verified `9cf9f761`: `npm test`
  reported 3417 passing, 0 failing and 41 skipped; the test files of the five scripts of R3 reported 388 passing;
  through a directory link to the repository, `scripts/agentrite-settings.mjs .`, `spec-review-stats.mjs`,
  `startup-context.mjs --help`, `publish-check.mjs` and `scripts/agentrite-sandbox.mjs` with no arguments each gave the
  output and exit status they gave without it. `npm run check-changes` and `node scripts/check-changes.mjs` exited 0,
  with no link on `node_modules/agentrite`. `npm run check-changes` runs the installed release, 9.5.1, which does not
  hold the fix
- 2026-12-17T00:18:09Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `7dd27971c27d319b9ceba6c58fb334a81fd926a4` for merging as a full review. Returned no findings. The review is in
  `.reviews/0190-the-change-check-runs-through-a-linked-kit/review-2026-12-17T001809Z-openai-gpt-6.2-sol.md`. Could not
  run the Docker-dependent tests; two Junie prerelease tests were also skipped.
- 2026-12-17T00:18:39Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at
  `7dd27971c27d319b9ceba6c58fb334a81fd926a4` for merging in full. Returned no findings. The review is in
  `.reviews/0190-the-change-check-runs-through-a-linked-kit/review-2026-12-17T001821Z-openai-gpt-6.3-astra.md`. The
  suite skipped 39 tests that need Docker and two npm prerelease cases that do not apply to Junie.
- 2026-12-17T00:20:20Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at
  `7dd27971c27d319b9ceba6c58fb334a81fd926a4` for merging as a full review. Returned no findings. The review is in
  `.reviews/0190-the-change-check-runs-through-a-linked-kit/review-2026-12-17T001955Z-anthropic-claude-fable-5-2.md`.
  Did not verify the 41 tests the suite skipped, those that need Docker among them, nor `npm run check-changes` of this
  repository in a linked worktree, since it runs the installed release without the fix
- 2026-12-17T00:20:50Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `7dd27971c27d319b9ceba6c58fb334a81fd926a4` into one. Returned no findings. Blocking findings: none. The merged
  review is
  `.reviews/0190-the-change-check-runs-through-a-linked-kit/merged-2026-12-17T002050Z-anthropic-claude-sonnet-5-5.md`,
  of the source reviews `review-2026-12-17T001809Z-openai-gpt-6.2-sol.md`,
  `review-2026-12-17T001821Z-openai-gpt-6.3-astra.md` and `review-2026-12-17T001955Z-anthropic-claude-fable-5-2.md`. No
  source review was left out
- 2026-12-17T00:21:14Z [human] set the unit to implemented, on the review at `7dd27971c27d319b9ceba6c58fb334a81fd926a4`.
  The status is `implemented`

## Amendments
