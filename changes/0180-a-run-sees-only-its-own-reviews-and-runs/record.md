---
kind: feature
status: draft
timestamp: 2026-12-15T17:28:38Z
---

# 0180 A run sees only its own reviews and runs

## Log

- 2026-12-15T17:29:20Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, wrote `spec.md` on the human's
  request, by the layout the human chose: the variant's name moves from the file and the run directory into a directory
  of the run, and a unit run mounts only its own directory of `.reviews` and of `.orchestrator`. Found while specifying
  that the project's log directory and the home volume are shared by every run too, and hold every harness's sessions,
  raised as BTR2. Left at `draft` for the human
- 2026-12-15T17:40:18Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, the human decided that BTR2, a log
  directory and a home of its own for each run, is specified as unit 0181 and not in this unit. The decision and the
  non-goal on them now name 0181, and BTR2 stays as written, left out

## Amendments
