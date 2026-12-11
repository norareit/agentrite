---
kind: bug
status: in-progress
timestamp: 2026-12-11T15:31:14Z
---

# 0158 Junie's instants in the followed file

## Log

- 2026-12-11T15:31:42Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on the human's request, wrote the spec
  of a bug: the follower of Junie gives no event the instant Junie prints for it, and a step that continues a session
  takes the session's earlier tasks as its own events. The status is `draft`
- 2026-12-11T21:08:26Z [human] approved the spec. The status is `approved`
- 2026-12-11T21:16:33Z [Claude Code, anthropic/claude-opus-5-5] as the planner, wrote the plan. A resumed run of Junie
  26.12.1, build 4289.3, showed that it reprints the session's earlier tasks with the instant of the reprint, each
  ending in a TASK RESULT step or a line that the task was interrupted, so the follower of a step that continues a
  session skips as many tasks as Junie's tasks.json of the session lists
- 2026-12-11T21:17:01Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work. The status is
  `in-progress`

## Amendments
