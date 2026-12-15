---
kind: feature
status: draft
timestamp: 2026-12-15T17:39:33Z
---

# 0181 A run keeps its sessions to itself

## Log

- 2026-12-15T17:40:19Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, wrote `spec.md` on the human's
  request, by the rule the human chose: every run shares only the logins, settings and caches, and keeps everything else
  in a directory of its own under `logs/`, the home volume included. Listed read-only what the log directory and the
  home volume of `agentrite-variants` hold, and found that OpenCode keeps its login and its sessions in one database, so
  R6 has the planner establish each harness's files first and bring a harness that cannot be split to the human. Named
  the directory after the branch rather than the unit, as the clone is, so that it also serves runs that name no unit.
  Left at `draft` for the human

## Amendments
