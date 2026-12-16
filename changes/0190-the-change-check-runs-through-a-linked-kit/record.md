---
kind: bug
status: draft
timestamp: 2026-12-16T23:39:37Z
---

# 0190 The change check runs through a linked kit

## Log

- 2026-12-16T23:39:37Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master`, wrote `spec.md` on the
  request of the human to specify the old check of the entry point that the reviews of 0186 noted in
  `scripts/check-changes.mjs`, reproduced in a worktree whose `node_modules` is a link. The unit is built on a default
  branch that holds 0186. The status is `draft`

## Amendments
