---
kind: feature
status: in-progress
timestamp: 2026-12-10T21:23:11Z
---

# 0156 Statistics of the spec reviews

## Log

- 2026-12-10T21:23:41Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master`, on the human's request to
  keep in this repository the script that measured the spec reviews before release 9.2.0, as the baseline to compare the
  reviews after it with. Made it a feature rather than a task, since the periods, the reading of the findings and the
  command need decisions. Ran the scratch script on the records and `.reviews` of this repository for the baseline in
  the Context, read "What the repository holds besides the package" and "Commands" of `CONTRIBUTING.md` and "Exit
  statuses" of `COMMANDS.md`, and stated the usage the unit supports, as the specifier of 9.2.0 asks. Wrote `spec.md`.
  The status is `draft`
- 2026-12-10T21:25:35Z [human] approved the spec. The status is `approved`
- 2026-12-10T21:29:45Z [Claude Code, anthropic/claude-opus-5-5] as the planner, wrote `plan.md` against the tree of the
  unit's branch. Read R2 as the only reading that works where git finds no commit that added an entry or cannot show
  `spec.md` at it: that count of words is unknown and the unit has no growth. The plan reads the kinds from a list in
  the command that a test holds equal to `roles/spec-reviewer.md`, and ends with a task that compares the command's
  output with the baseline of the Context
- 2026-12-10T21:30:09Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work. The status is
  `in-progress`

## Amendments
