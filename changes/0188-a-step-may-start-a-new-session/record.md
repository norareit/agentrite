---
kind: feature
status: draft
timestamp: 2026-12-16T15:18:35Z
---

# A step may start a new session

## Log

- 2026-12-16T15:19:16Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, wrote `spec.md` on the human's
  request, for a comparison of runs with and without carrying a step's session into later rounds, after the sessions of
  0179, 0180 and 0181 showed later rounds reading the same files again on top of the history they carried. Chose a key
  per step, `session` with the one value `"new"`, a new session at each start of the step and at a rerun of a resume, an
  ask again that continues, no addition to the prompt and `state.json` unchanged, the usage being compared through the
  session trace. Gave the unit no `supersedes`, since 0133 split a step and this unit does not. Left at `draft` for the
  human

## Amendments
