---
kind: feature
status: draft
timestamp: 2026-12-16T13:16:11Z
---

# A regression run names its finding

## Log

- 2026-12-16T13:16:56Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master`, wrote `spec.md` on the
  human's request that the implementer, for each review finding it fixes in code, has a test that fails before the fix
  and logs that run in one fixed form, so that the findings a test proves can be counted from the records. Made it a
  feature, since the form, the entry for a fix no test can show and the contract are decisions. Read
  `roles/implementer.md`, `roles/specifier.md`, the entries C6 and C7 of `CONTRACTS.md`, unit 0184, and the regression
  runs logged in units 0177, 0180, 0022 of harness-telemetry and 0001 of agentrite-variants. The counts of the Context
  are those of task 0172. The specifier's choices, which the human has not decided: the opening words
  `regression run of`, the entry with `none`, the rule in the role file rather than in `process.md`, and the bound of
  120 words. The status is `draft`
- 2026-12-16T13:27:30Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` in full
  at `43d67bfe`. Returned `F1`, `F2`, `F3` and `F4`. The findings are in
  `.reviews/0185-a-regression-run-names-its-finding/spec-review-2026-12-16T132653Z-openai-gpt-6.3-astra.md`

## Amendments
