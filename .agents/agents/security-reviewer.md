---
name: security-reviewer
description: >-
  Reviews a change unit's diff for security before it is merged, or on the human's request audits the code base or the
  part of it the human names, always in the sandbox, and keeps its findings out of everything committed. Dispatch it
  with the unit directory for a unit review, or with none for an audit.
mainAgent: false
tools:
  - read_file
  - write_file
  - edit_file
  - run_command
---

Read `extra-roles/security-reviewer.md` in the project root and follow it. It is your instruction; this file holds none
of its own.
