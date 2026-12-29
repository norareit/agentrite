---
kind: feature
status: in-progress
timestamp: 2026-12-29T11:26:54Z
---

# Delegation to a role of an extension

## Log

- 2026-12-29T11:27:54Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, wrote `spec.md` on the human's
  request, from the decisions of 2026-12-13 on the delegation: a grant per action in `agentrite.json`, an ask in the
  extension's manifest, `--role` and `--author` on `approve` and `complete`, and the entries they then write. Whether a
  grant is bound to the units an extension made is left to the human as BTR1. The status is `draft`
- 2026-12-29T11:54:13Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, took out of R9, on the human's
  decision, that `process.md` says cancelling and `complete --force` are never delegated, and recorded the reason as a
  decision: the commands refuse it and the existing rule covers the rest
- 2026-12-29T11:56:57Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, revised the spec on the human's
  decisions: BTR2 is taken as R12, so that a delegated command reads the grant from the default branch, BTR1, BTR3 and
  BTR4 are left out, and a project that points the delegated role at a file of its own loses the delegation, as the spec
  had it. The spec is 2270 words or so, which the human has not yet read
- 2026-12-29T11:59:48Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` fully
  at `99e524561c8ac75d2f5c797c4911c9e3ed4c42b4`. Findings `F1`, `F2`, `F3` and `F4` in
  `.reviews/0216-delegation-to-a-role-of-an-extension/spec-review-2026-12-29T115913Z-openai-gpt-6.3-astra.md`. Could not
  verify how `agentrite-epic` approves units today.
- 2026-12-29T12:02:03Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, revised the spec on the spec review.
  `F1` accepted: R12 judges the grant and the faults with `extensions` and `roles` of the default branch and refuses a
  working tree that gives the granted role another file. `F2` recorded as an exception among the decisions, with no
  change to the planner's file. `F3` accepted as a decision: the local default branch only, and a refusal without it.
  `F4` accepted: R10 names the one project that has something to do at the update
- 2026-12-29T12:04:09Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `770aebc867826d019a168cb75449079744613842` as a delta from `99e524561c8ac75d2f5c797c4911c9e3ed4c42b4`. Finding `F5` in
  `.reviews/0216-delegation-to-a-role-of-an-extension/spec-review-2026-12-29T120336Z-openai-gpt-6.3-astra.md`.
- 2026-12-29T12:05:34Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, revised the spec on the delta spec
  review. `F5` accepted: the decision on where the grant is read now says, as R12 does, that a delegated command reads
  the whole of `extensions` and `roles` from the default branch, and every other setting from the working tree
- 2026-12-29T12:05:48Z [human] approved the spec. The status is `approved`
- 2026-12-29T12:31:59Z [Claude Code, anthropic/claude-opus-5-6] as the planner, wrote `plan.md` against the tree at
  `2e5caed8`. The status stays `approved`
- 2026-12-29T12:32:32Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, began the work. The status is
  `in-progress`

## Amendments
