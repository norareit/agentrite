---
kind: bug
status: in-progress
timestamp: 2026-12-08T14:08:46Z
---

# 0143 `runs` reads the files of a run through symbolic links

## Log

- 2026-12-08T14:08:52Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, wrote the spec, and left the status at
  `draft` for the human to approve
- 2026-12-08T17:17:21Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, added R5 on the human's decision: a
  name of a file of a run that `runs` makes from the run's own files, as the followed file's from a role in
  `definition.json`, is taken only when it names a file directly in the run's directory. The implementer of unit 0142
  found it, which keeps the other files of a step so. The requirements after it are renumbered
- 2026-12-08T21:08:18Z [human] approved the spec. The status is `approved`
- 2026-12-08T21:10:37Z [Claude Code, anthropic/claude-opus-5-5] as the planner, wrote the plan against the tree at
  0e649bdf. The resume's own readers are left as they are, since the spec asks nothing of the resume
- 2026-12-08T21:11:37Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work. The status is
  `in-progress`
- 2026-12-08T21:11:37Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, added to the plan the handling of
  a socket, whose open fails rather than giving a descriptor, so the planned opener would not have met R2 and R3 for
  one, with its tests. Also added end-to-end cases for a link at `definition.json`, an outcome file, `response.md` and
  `error.txt`, which R7 asks for

## Amendments
