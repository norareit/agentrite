---
kind: bug
status: approved
timestamp: 2026-12-07T20:53:08Z
---

# 0141 A Junie step reaches the orchestrator from a terminal

## Log

- 2026-12-07T20:53:09Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, wrote `spec.md` from the runs of unit
  0139 that stopped at the Junie reviewer, and from probes of Junie in the sandbox that reproduced the cause: Junie
  prints its JSON lines to the terminal when its standard error is one. The human asked for the bug unit, and declined a
  row of `ANOMALIES.md` for it, the cause being known. Left the status at `draft` for the human to approve
- 2026-12-07T20:57:59Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, took in BTR1 on the human's decision
  as R7, a stop line of its own for a step whose harness gave no final response, and removed the non-goal that pointed
  to it. The status is `draft`
- 2026-12-07T21:00:16Z [human] approved the spec. The status is `approved`

## Amendments
