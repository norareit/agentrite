---
kind: feature
status: draft
timestamp: 2026-12-10T10:33:03Z
---

# 0149 Overrule the rounds of a repeat

## Log

- 2026-12-10T10:33:08Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on the human's request to overrule the
  round limit of a repeat when the orchestrator starts or resumes a run, as decided with the human: a required name for
  every repeat, `--rounds <name>=<count>` with a new run and with `--resume`, the definition left unaltered and the
  limits kept in `state.json`, and a resume of a repeat that ran out going on with its next round. Made it a feature,
  since the work needs decisions. Read "The definition" and "How a run ends" of `ORCHESTRATOR.md`, "agentrite
  orchestrate" of `COMMANDS.md` and the reading of definitions and runs. Wrote `spec.md`. The status is `draft`
- 2026-12-10T12:12:13Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, reviewed `spec.md` and `record.md` in full
  at `f2dfa6671e4b6b95a25e78e1868d026696e2a2bc`. Findings: F1, F2, F3, F4 and F5, in
  `.reviews/0149-overrule-the-rounds-of-a-repeat/spec-review-2026-12-10T121139Z-openai-gpt-6.2-sol.md`. Checked scope
  against the recorded request; the original handover was not available.

## Amendments
