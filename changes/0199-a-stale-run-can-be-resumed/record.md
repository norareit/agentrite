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

## Amendments
