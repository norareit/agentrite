---
kind: feature
status: in-progress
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

## Amendments
