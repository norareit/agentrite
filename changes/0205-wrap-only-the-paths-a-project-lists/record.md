---
kind: feature
status: cancelled
timestamp: 2026-12-21T00:02:26Z
supersedes: 0178-exclude-files-from-wrap
---

# 0205 Wrap only the paths a project lists

## Log

- 2026-12-21T00:03:25Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on the human's request, wrote
  `spec.md`: `wrap` and the `pre-commit` hook take only the files that the new required key `wrapPaths` covers,
  `["changes"]` by default, with paths and a `*` within one component as its entries, a named file outside it skipped
  with a line, and no instruction file changed. It replaces draft unit 0178, which the human is to cancel with `--by`
  this unit. The status is `draft`
- 2026-12-23T13:25:20Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on the human's request, narrowed the
  default of `wrapPaths` from `changes` to the unit documents,
  `["changes/*/spec.md", "changes/*/plan.md", "changes/*/record.md"]`, so that other Markdown of a unit's directory is
  the project's to list, and this repository's list to that default with `roles`, `extra-roles`, `templates` and `*.md`.
  The status stays `draft`
- 2026-12-26T22:12:38Z [human] cancelled the unit: Replaced by a unit in which the kit wraps only the entries it writes
  itself and leaves every other file to the project. The unit `0212-the-kit-wraps-only-what-it-writes` did the work or
  made it moot. The status is `cancelled`

## Amendments
