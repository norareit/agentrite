---
kind: bug
status: in-progress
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

## Amendments
