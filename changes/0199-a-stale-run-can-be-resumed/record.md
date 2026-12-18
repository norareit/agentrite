---
kind: feature
status: draft
timestamp: 2026-12-18T15:48:52Z
---

# A stale run of the orchestrator can be resumed

## Log

- 2026-12-18T15:49:46Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, wrote `spec.md` on the human's
  request, from the follow-up K2 of the first series of variants: a run that a crash left stale can be neither resumed
  nor replaced by a new run. Chose `--stale` beside `--resume` as the human's statement that nothing of the run still
  runs, the rule of 60 seconds there is, a rerun of the step the run was at from the session the run holds, and the
  stale run's directory left as it is. Checked against the tree at 9.7.0 that the gap still holds. Left at `draft` for
  the human
- 2026-12-18T16:55:14Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` in full
  at `6f6fb1554b6cec97cceee27ac5962405b3fe531c`. Findings F1 to F8 are in
  `.reviews/0199-a-stale-run-can-be-resumed/spec-review-2026-12-18T165432Z-openai-gpt-6.3-astra.md`. Could not
  independently verify the external K2 request, the reported `agentrite-variants` crash or what live harnesses persist
  of an interrupted turn.

## Amendments
