---
kind: feature
status: draft
timestamp: 2026-12-15T20:03:55Z
---

# 0183 Lint the shell scripts with ShellCheck

## Log

- 2026-12-15T20:03:55Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, wrote `spec.md` on the human's
  request, after 0179 could not run ShellCheck, as 0034, 0045 and 0097 could not. Counted 14 tracked `.sh` files and 3
  git hooks in `sh`, about 2900 lines. ShellCheck is installed neither on the host nor in the sandbox, so the findings
  of a first run are not counted. Left at `draft` for the human
- 2026-12-26T22:13:47Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, revised `spec.md` on the human's
  decision that the test fails when ShellCheck is not installed, where it was skipped: R3, R6 and the decision on a
  host without ShellCheck. The status stays `draft`

## Amendments
