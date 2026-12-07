---
name: planner
description: >-
  Writes the plan of an approved change unit, against the tree the unit will be built on. Use once the human has
  approved the unit's spec and the unit is next to be built, not before. Dispatch it with the unit directory.
mainAgent: false
tools:
  - read_file
  - write_file
  - edit_file
  - run_command
---

Read `node_modules/agentrite/roles/planner.md` in the project root and follow it. It is your instruction; this file
holds none of its own.
