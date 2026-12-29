---
kind: bug
status: cancelled
timestamp: 2026-12-29T15:45:05Z
---

# The list of the instruction files keeps to the wrap width

## Log

- 2026-12-29T15:45:05Z [Claude Code, anthropic/claude-opus-5-6] as the specifier, wrote `spec.md` on the human's request
  for a bug unit on the line of the list that is longer than `wrapWidth`. Reproduced it with the kit 9.9.0 in a project
  that installed the extension, and with the code of the working tree. The status is `draft`
- 2026-12-29T22:16:44Z [human] cancelled the unit: The list is a generated file, so a project that wraps its Markdown
  keeps it out of its formatter by one line of configuration, which costs less than having the kit break the lines and
  holds for any width and path. The status is `cancelled`

## Amendments
