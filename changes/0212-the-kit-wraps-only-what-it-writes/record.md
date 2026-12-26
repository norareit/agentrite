---
kind: feature
status: draft
timestamp: 2026-12-26T22:11:54Z
supersedes: 0205-wrap-only-the-paths-a-project-lists
---

# 0212 The kit wraps only what it writes

## Log

- 2026-12-26T22:12:04Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on the human's request, wrote
  `spec.md`: the kit drops `wrap`, its `pre-commit` hook and the rule of `process.md` to run it, and wraps only the
  entries it writes, at `wrapWidth` or on one line with the new value `null`; `refresh` removes the hook it wrote; a new
  contract, C38, says what the readers of `record.md` rely on when a project's formatter rewraps it; `SETUP.md` gives
  rumdl as an example; and this repository moves to rumdl 0.4.4 with a pre-commit hook of its own that checks. It
  replaces draft unit 0205, which the human is to cancel with `--by` this unit. The status is `draft`

## Amendments
