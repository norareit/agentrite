---
kind: bug
status: draft
timestamp: 2026-12-30T00:34:12Z
---

# `agentrite log` takes the unit's own prefix with a colon

## Log

- 2026-12-30T00:34:12Z [Claude Code, anthropic/claude-opus-5-6] as the specifier, wrote `spec.md` on the human's request
  for a bug unit on a subject that opens with the unit's own prefix and a colon. Reproduced it with the installed kit
  9.9.0 in a scratch repository, tried the other spellings, the `commit-msg` check and the subjects `approve`, `cancel`
  and `complete` write, and searched the history of this repository for doubled prefixes. Unit 0144 decided the rule
  this unit changes. The status is `draft`

## Amendments
