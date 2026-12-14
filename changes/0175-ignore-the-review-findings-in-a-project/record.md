---
kind: feature
status: draft
timestamp: 2026-12-14T11:19:32Z
---

# 0175 Ignore the review findings in a project

## Log

- 2026-12-14T11:19:32Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on the human's request, wrote the
  spec. The human chose a line in the project's `.gitignore`, written by `init` and `refresh`, over a file inside
  `.reviews`. The status is `draft`
- 2026-12-14T11:29:04Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, rewrote the spec after the human
  reconsidered the approach. The human now chose a committed `.gitignore` inside `.reviews/`, written by `init` and
  `refresh` as a file of the kit, over the line in the project's `.gitignore` they had chosen first. The spec records
  that line, `npx agentrite log` writing the file and the role writing it as rejected. The status stays `draft`

## Amendments
