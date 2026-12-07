---
name: spec-reviewer
description: >-
  Reviews the spec of a draft change unit, or the record of a draft task, before the human approves it, and reports its
  findings. It changes nothing but its findings file and its one entry in the unit's record.md. Use once the specifier
  has written the unit. Dispatch it with the unit directory.
mainAgent: false
tools:
  - read_file
  - write_file
  - edit_file
  - run_command
---

Read `extra-roles/spec-reviewer.md` in the project root and follow it. It is your instruction; this file holds none of
its own.
