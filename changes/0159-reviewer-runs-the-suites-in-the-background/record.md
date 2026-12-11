---
kind: feature
status: in-progress
timestamp: 2026-12-11T15:46:02Z
---

# 0159 The reviewer runs the suites in the background

## Log

- 2026-12-11T15:46:15Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on the human's request, wrote the spec
  of a feature: the reviewer's role file has the reviewer start the full suites in the background at the outset, with
  their output in a file outside the working tree, and take their result from it. The status is `draft`
- 2026-12-11T16:17:09Z [human] approved the spec. The status is `approved`
- 2026-12-11T16:18:42Z [Claude Code, anthropic/claude-opus-5-5] as the planner, wrote the plan: one paragraph added to
  "What you read" of `roles/reviewer.md`, with no planned tests since the unit adds no logic
- 2026-12-11T16:19:57Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work. The status is
  `in-progress`
- 2026-12-11T16:23:10Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, added the paragraph to
  `roles/reviewer.md` on `58ff4b5e`. On that tree: the removed-line count of `git diff --numstat 5b2d7fa1` is 0 (4
  added); the diff of the other role files, `process.md`, `standards.md`, `extra-roles` and `tests/fixtures` exits 0;
  the phrase on the record claim is counted once and the section title twice, as on `5b2d7fa1`; the added paragraph
  holds no em dash; `npx agentrite wrap --check` on the role file, plan and record exits 0; `npm test` reports 2916
  tests, 2912 passed, 0 failed, 4 skipped, whose reasons I did not look into. The commit has no Co-Authored-By trailer,
  as the standards forbid it
- 2026-12-11T16:32:30Z [Junie, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `0f167873` as a full review.
  Returned `P1` and `P2`. Blocking findings: none. The findings are in
  `.reviews/0159-reviewer-runs-the-suites-in-the-background/review-2026-12-11T163202Z-openai-gpt-6.2-sol.md`. Could not
  verify which checks the implementer ran on the final tree or their skip reasons. Did not verify harness behavior with
  the new instruction.

## Amendments
