---
name: blocking-judge
description: >-
  Judges the open blocking findings of a unit's last review as a shadow, whose verdicts are advice to the human and
  change nothing that blocks. Use directly after the review-merger, or after the reviewer of a round without one.
  Dispatch it with the unit directory.
mainAgent: false
tools:
  - read_file
  - write_file
  - edit_file
  - run_command
---

Read `extra-roles/blocking-judge.md` in the project root and follow it. It is your instruction; this file holds none of
its own.
