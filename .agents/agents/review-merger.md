---
name: review-merger
description: >-
  Merges the source reviews of a round into one review, so that every round ends in exactly one review. It saves the
  merged review, appends one entry to the unit's record.md and commits it alone, and changes nothing else under review.
  Use directly after the reviewers whose reviews it merges. Dispatch it with the unit directory.
mainAgent: false
tools:
  - read_file
  - write_file
  - edit_file
  - run_command
---

Read `node_modules/agentrite/roles/review-merger.md` in the project root and follow it. It is your instruction; this
file holds none of its own.
