---
kind: feature
status: draft
timestamp: 2026-12-16T15:12:34Z
---

# 0187 The full suites run before a commit, not after every edit

## Log

- 2026-12-16T15:12:40Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master`, wrote `spec.md` on the
  human's request to keep the testing rule of the standards from making every edit wait for the full suite, after the
  implementers of 0180 and 0181 ran `npm test` about 30 times between them. Made it a feature. Read the instruction
  files under `roles/` and `extra-roles/`, `process.md`, `templates/changes/plan.md`, `templates/project/AGENTS.md` and
  the plan of 0180, of which none asks for a run after each edit, and checked the rule against 03112fb7 and b2b30b85 of
  feature-0052 by `git log -S`. The specifier's choices, which the human has not decided: the wording of R1, the gate at
  each commit that touches a file outside `changes/` in place of the plan's commit points alone, "the full suites" in
  place of "the end-to-end tests", and "run" in place of "pass". The status is `draft`
- 2026-12-16T15:54:52Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` fully
  at `3651aa633f173c4543835b9967a579861e4b91bc`. Findings F1 to F3 are in
  `.reviews/0187-the-full-suites-run-at-a-commit/spec-review-2026-12-16T155430Z-openai-gpt-6.3-astra.md`. Could not
  independently verify the reported run counts, edits between runs, waiting time or context use in the sessions for 0180
  and 0181.

## Amendments
