---
kind: bug
status: draft
timestamp: 2026-12-15T17:17:49Z
---

# 0179 A clone holds its branch and the default branch alone

## Log

- 2026-12-15T17:18:30Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, wrote `spec.md` on the human's
  request, from the evidence of the first series of variants of `agentrite-variants`, where a variant cloned late read
  another variant's branch. Reproduced it with the kit's `prepare_clone` in a throwaway repository, and found that a
  `--single-branch` clone from the host's path, the fix first outlined, still copies every object of the host, so the
  requirement is on objects and the clone is made by the pack protocol. Raised as BTR1 that `.reviews` and
  `.orchestrator` show a variant the others' work too. Left at `draft` for the human
- 2026-12-15T17:29:20Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, the human decided that BTR1, a
  variant's container seeing only its own files of `.reviews` and `.orchestrator`, is specified as unit 0180 and not in
  this unit. The non-goal on them now names 0180, and BTR1 stays as written, left out

## Amendments
