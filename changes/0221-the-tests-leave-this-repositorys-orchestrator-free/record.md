---
kind: feature
status: in-progress
timestamp: 2026-12-29T22:12:55Z
---

# The tests leave this repository's orchestrator free

## Log

- 2026-12-29T15:45:05Z [Claude Code, anthropic/claude-opus-5-6] as the specifier, wrote `spec.md` on the human's request
  that the suite stops testing this repository's own orchestrator configuration. Read the tests on it and those of the
  orchestrator on the working tree, and ran none of them. The specifier's choices, which the human has not decided: the
  run with fake harnesses goes and is not moved to another definition, and the tests of the role files stay. The status
  is `draft`
- 2026-12-29T22:04:53Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` in full
  at `a0805cee`. Findings F1, F2 and F3 are in
  `.reviews/0221-the-tests-leave-this-repositorys-orchestrator-free/spec-review-2026-12-29T220431Z-openai-gpt-6.3-astra.md`
- 2026-12-29T22:06:30Z [Claude Code, anthropic/claude-opus-5-6] as the specifier, corrected `spec.md` by findings F1, F2
  and F3 of the spec review of `a0805cee`, all three accepted: the test with fake harnesses names three reviewers since
  `ee29c9d0`, `agentrite-noar` 0.1.0 lacks the third reviewer, and unit 0198 left this repository's steps unnamed by a
  decision and not by its R2. No requirement changes but for the title of that test in R2. The status is `draft`
- 2026-12-29T22:09:39Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `5165e67c` as a delta from `a0805cee`. No findings. The review is in
  `.reviews/0221-the-tests-leave-this-repositorys-orchestrator-free/spec-review-2026-12-29T220928Z-openai-gpt-6.3-astra.md`
- 2026-12-29T22:09:59Z [human] approved the spec. The status is `approved`
- 2026-12-29T22:12:36Z [Claude Code, anthropic/claude-opus-5-6] as the planner, wrote `plan.md`. Ran the suite in a
  clone with this repository's definition renamed and changed: the four tests of R2 and the test of R3 failed, and no
  other
- 2026-12-29T22:12:55Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, began the work. The status is
  `in-progress`

## Amendments
