---
kind: bug
status: approved
timestamp: 2026-12-09T12:08:48Z
---

# 0146 `units --json` is cut off at 65536 bytes through a pipe

## Log

- 2026-12-09T12:09:09Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, wrote the spec of a bug a review of
  the Herdr mod found: units --json through a pipe stops at 65536 bytes. Reproduced with release 9.1.0 in a project of
  600 draft units, and seen whole with the branch of unit 0145 at 5f2f81b9. A unit of its own, as the developer asked,
  that adds a regression test for units to the fix of 0145. Status left at draft for the human's approval
- 2026-12-09T12:13:37Z [human] approved the spec. The status is `approved`
- 2026-12-09T12:14:25Z [Claude Code, anthropic/claude-opus-5-5] as the planner, judged the work against the tree: the
  fix of unit 0145 is in it, and what is left is one regression test of units --limit 0 --json through a slow pipe in
  tests/agentrite-units.test.mjs, beside the test of 0145 for runs, with no change to code or documents. The fix needs
  no plan

## Amendments
