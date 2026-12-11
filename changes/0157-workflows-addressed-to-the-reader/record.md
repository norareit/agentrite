---
kind: feature
status: implemented
timestamp: 2026-12-11T14:41:45Z
---

# 0157 Workflows addressed to the reader

## Log

- 2026-12-11T14:42:09Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on the human's request, wrote the spec
  of a feature that titles `WORKFLOWS.md` "Workflows", replaces its table of combinations with the exceptions, renames
  the subheadings of each way and addresses the steps to the reader. The status is `draft`
- 2026-12-11T14:53:34Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on the human's decision to take BTR1,
  moved it into the requirements as R8: no way's section has a "Combines with" subheading, and what those said is in
  "How the ways combine". R3, R5, R6 and the decisions follow. The status is `draft`
- 2026-12-11T15:18:26Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on the human's request, added R9: the
  reviewer of "With several reviewers" on `claude` with `claude-opus-5-5` runs on `agy` with `gemini-4-neon`, so that no
  reviewer shares the implementer's harness, with its decisions and BTR2 for the same pair in `ORCHESTRATOR.md`. The
  status is `draft`
- 2026-12-11T15:19:02Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on the human's decision to take BTR2,
  moved it into the requirements as R10: the reviewer of the examples of several reviewers of `ORCHESTRATOR.md` runs on
  `agy` with `gemini-4-neon` too. The status is `draft`
- 2026-12-11T15:19:50Z [human] approved the spec. The status is `approved`
- 2026-12-11T15:22:02Z [Claude Code, anthropic/claude-opus-5-5] as the planner, wrote the plan: the tests first, then
  the reviewer of several reviewers on `agy` in `WORKFLOWS.md` and `ORCHESTRATOR.md`, then the form of `WORKFLOWS.md`,
  then the row of `AGENTS.md`. The status is `approved`
- 2026-12-11T15:31:15Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work. The status is
  `in-progress`
- 2026-12-11T15:39:42Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, checked R5 against
  `master:WORKFLOWS.md` by a script in the scratchpad: all 37 fenced blocks of the old file are in the new one unchanged
  but for the three lines of the reviewer of R9, and the only link target lost is `#how-the-ways-combine`, which only
  the removed `Combines with` of the base flow used, its heading being kept. `npm test` reports 2912 passing and none
  failing
- 2026-12-11T15:39:51Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, checked the new row of
  `WORKFLOWS.md` in `AGENTS.md` against commit `f44aa645` of unit 0126, which wrote it, against R2 and R3 of unit 0126
  and against R2, R3 and R8 of this unit: it keeps the question and the table of the ways and the section of
  combinations, and names the exceptions, when to use it, what to set up and the steps in place of the table of how they
  combine and the four parts
- 2026-12-11T15:39:51Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, read R4 as the approach says: the
  steps that start the planner and the implementer tell the reader to start each with `claude --agent <role>` or to ask
  any Claude Code session to act as it, and the reviewer's step keeps `npx agentrite run reviewer opencode 0007`, since
  the reviewer runs in another harness and model
- 2026-12-11T15:41:22Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, ran the suites on the final tree
  `a520af52`: `npm test` reports 2912 passing and none failing, and `npm run check-changes` passes. The unit stays
  `in-progress` for the review
- 2026-12-11T15:53:20Z [Antigravity CLI, google/gemini-4-neon-high] as the reviewer, reviewed the unit at `b6176aba` as
  a full review. Returned `P1`, `P2`, `C1`, `C2` and `C3`. Blocking findings: `C1`. The findings are in
  `.reviews/0157-workflows-addressed-to-the-reader/review-2026-12-11T155231Z-google-gemini-4-neon-high.md`. Did not
  verify the 39 Docker-dependent tests skipped in this sandbox or the 2 process-reaping tests of
  `tests/agentrite-orchestrate-group.test.mjs` affected by the sandbox PID namespace
- 2026-12-11T15:57:27Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, took the findings of the review at
  `b6176aba` and fixed all five: `C1` and `P1` by giving `lines()` a source parameter that `numberedSteps` and the test
  of `How the ways combine` now use, so the table check ignores fenced code as planned, `P2` and `C2` by rewording the
  comment and the title of the test of the sections, and `C3` by restoring the blank line before
  `## How the ways combine`. `npm test` reports 2912 passing and none failing on the tree of this fix
- 2026-12-11T16:01:13Z [Antigravity CLI, google/gemini-4-neon-high] as the reviewer, reviewed the unit at `56fc51d2` as
  a delta review from `b6176aba`. Verified `P1`, `P2`, `C1`, `C2` and `C3` fixed and returned no findings. Blocking
  findings: none. The findings are in
  `.reviews/0157-workflows-addressed-to-the-reader/review-2026-12-11T160018Z-google-gemini-4-neon-high.md`. Did not
  verify the 39 Docker-dependent tests skipped in this sandbox or the 2 process-reaping tests of
  `tests/agentrite-orchestrate-group.test.mjs` affected by the sandbox PID namespace
- 2026-12-11T16:14:41Z [human] set the unit to implemented, on the review at `56fc51d2`. The status is `implemented`

## Amendments
