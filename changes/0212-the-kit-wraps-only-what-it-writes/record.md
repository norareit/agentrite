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
- 2026-12-26T22:23:08Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` fully
  at `b8bcc8ff`. Findings: `F1`, `F2`, `F3`, `F4`, `F5`, `F6`, `F7`, `F8`. Saved in
  `.reviews/0212-the-kit-wraps-only-what-it-writes/spec-review-2026-12-26T222220Z-openai-gpt-6.3-astra.md`. Could not
  verify the exact historical 619-file trial, changes in rumdl defaults across releases or the original request beyond
  the unit documents.

## Amendments
