---
kind: bug
status: approved
timestamp: 2026-12-09T10:46:13Z
---

# 0145 A command's output is cut off at 65536 bytes through a pipe

## Log

- 2026-12-09T10:46:32Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, wrote the spec of a bug the work on
  the Herdr mod found: a command's output through a pipe stops at 65536 bytes, since the command ends by process.exit
  and drops what the pipe had not yet taken. Reproduced with runs --json on this repository and with a two-line Node
  program. Status left at draft for the human's approval
- 2026-12-09T10:56:54Z [human] approved the spec. The status is `approved`
- 2026-12-09T11:00:06Z [Claude Code, anthropic/claude-opus-5-5] as the planner, wrote the plan: one module in container/
  waits until standard output and standard error have taken what was written, or are closed or failed, and then ends by
  process.exit, and every entry of the kit's scripts that ends by process.exit ends by it. publish-check.mjs and the
  pointer package agentrite-roles are left out, as they are not commands of the kit

## Amendments
