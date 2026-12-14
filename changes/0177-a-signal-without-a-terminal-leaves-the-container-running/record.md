---
kind: bug
status: draft
timestamp: 2026-12-14T22:05:54Z
---

# 0177 A signal without a terminal leaves the container running

## Log

- 2026-12-14T22:06:05Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, wrote `spec.md` on the human's
  request, from the report of a session that builds `agentrite-variants`. Reproduced it for each of the three signals
  with the real sandbox, in a throwaway project with a stand-in for the harness, and tried the fix there. The fix
  differs from the reported one in that it does not depend on whether there is a terminal. Confirmed in the container
  that npm holds the `SIGINT`, which the report had inferred. Not established: what happens when the window of a
  terminal is closed. Not tried: a real model, macOS, and a project with `--sandbox-only`. The fix is a few lines of the
  wrapper with a test and a passage of `SANDBOX.md`, and needs no `plan.md`. Open for the human: the three items of
  "Beyond the request". The spec holds 1412 words. The status is `draft`

## Amendments
