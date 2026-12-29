---
kind: feature
status: draft
timestamp: 2026-12-29T11:26:54Z
---

# Delegation to a role of an extension

## Log

- 2026-12-29T11:27:54Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, wrote `spec.md` on the human's
  request, from the decisions of 2026-12-13 on the delegation: a grant per action in `agentrite.json`, an ask in the
  extension's manifest, `--role` and `--author` on `approve` and `complete`, and the entries they then write. Whether a
  grant is bound to the units an extension made is left to the human as BTR1. The status is `draft`
- 2026-12-29T11:54:13Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, took out of R9, on the human's
  decision, that `process.md` says cancelling and `complete --force` are never delegated, and recorded the reason as a
  decision: the commands refuse it and the existing rule covers the rest
- 2026-12-29T11:56:57Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, revised the spec on the human's
  decisions: BTR2 is taken as R12, so that a delegated command reads the grant from the default branch, BTR1, BTR3 and
  BTR4 are left out, and a project that points the delegated role at a file of its own loses the delegation, as the spec
  had it. The spec is 2270 words or so, which the human has not yet read

## Amendments
