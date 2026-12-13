---
kind: feature
status: cancelled
timestamp: 2026-12-13T15:03:12Z
---

# 0170 Commands that add and remove an extension

## Log

- 2026-12-13T15:04:20Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, on `master`, on the human's request
  for a command of the kit that writes an extension and the lines of its roles into `agentrite.json`, and for the way
  back, the unit that 0166 names as its own. Read the spec of 0166 whole, the human's notes on the change of direction,
  how the kit reads and writes `agentrite.json`, what `refresh` writes and removes, and how the orchestrator's
  definition names a role. Wrote `spec.md`. Decided by the human: the kit offers the command, it adds the package to
  `extensions` and a line to `roles` for each role the manifest lists and does what `refresh` does, the manifest lists
  the roles in a key the kit reads in this command alone, a role name the project has is left and named, and there is an
  opposite command. The specifier's choices, which the human has not decided: the names `extend` and `unextend`, no
  `npm` run by either, the file edited as text with the rest of it kept, a manifest's `roles` judged in `extend` alone,
  `unextend` going by the path of a role line and reading no manifest, so that it works for a package already
  uninstalled, `extend` never removing a line, the orchestrator's definition not read, and the entry of `CONTRACTS.md`
  of 0166 covering the new key. The human has not decided BTR1 to BTR4. The spec holds 2970 words. The status is `draft`
- 2026-12-13T17:45:27Z [human] cancelled the unit: The convenience of automating extension installation and removal does
  not justify the added complexity. The status is `cancelled`

## Amendments
