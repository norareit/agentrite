---
kind: bug
status: in-progress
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
- 2026-12-15T17:30:08Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` in full
  at `1c0e96d8fcf14e80e0cda7d1d51a226cc5c87ceb`. Could not independently verify the external `agentrite-variants`
  sessions or the reported read count. Findings F1, F2, F3, F4 and F5 are in
  .reviews/0179-a-clone-holds-its-branch-and-the-default-branch-alone/spec-review-2026-12-15T172953Z-gpt-6.3-astra.md
- 2026-12-15T17:44:24Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, revised `spec.md` on the human's
  decisions on the spec review of 2026-12-15T172953Z. F1 fixed: R4 now says a resume reads no `defaultBranch` to make
  its clone, while cutting a branch reads it as before. F2 recorded as a limitation, a clone left without
  `origin/<default branch>` by a failed fetch. F3 fixed: R5 holds when the host has a local default branch. F4 fixed:
  the limitation on differing default branches names both outcomes of the change check. F5 fixed: the steps to reproduce
  use `./sandbox.sh` and name no file. The human left BTR2 out. The spec grew by about a hundred words
- 2026-12-15T17:46:50Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `41e4014e31fd2d3e120681927322cb375c5909f2` as a delta from `1c0e96d8fcf14e80e0cda7d1d51a226cc5c87ceb`. Findings F6 and
  F7 are in
  .reviews/0179-a-clone-holds-its-branch-and-the-default-branch-alone/spec-review-2026-12-15T174614Z-gpt-6.3-astra.md
- 2026-12-15T17:48:02Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, revised `spec.md` on the human's
  decisions on the spec review of 2026-12-15T174614Z. F6 fixed: R4 says that a run reads `defaultBranch` when it cuts a
  branch from the default branch, since a variant's branch is cut from the unit's. F7 fixed: the limitation on a failed
  fetch says the resumed clone lacks its dependencies too, so its work fails before the change check reaches the base
- 2026-12-15T17:48:36Z [human] approved the spec. The status is `approved`
- 2026-12-15T17:51:43Z [Claude Code, anthropic/claude-opus-5-5] as the planner, wrote `plan.md` against the tree of the
  unit's branch. A new clone is made by `git clone --no-local --single-branch --no-tags` and the default branch is
  fetched into it before any container, checked on git 2.47.3 in a throwaway repository; a single `git clone` with a
  second refspec fails, so the two calls stay apart. The R7 test of units 0058, 0097 and 0104 changes, since a run that
  makes a new clone now reads `defaultBranch`
- 2026-12-15T17:52:06Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work. The status is
  `in-progress`

## Amendments
