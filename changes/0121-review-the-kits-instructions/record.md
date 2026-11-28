---
kind: feature
status: in-progress
timestamp: 2026-11-23T00:34:59Z
---

# 0121 Review the kit's instructions

## Log

- 2026-11-23T00:34:59Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master`, on the human's request
  for a short draft that holds the place of a review of the kit's instructions, to be specified with the human in a
  session of its own. Made it a feature, since the work needs decisions. Wrote `spec.md` with the growth by 0117 and
  0118, from their records and `wc -w`, and without requirements yet. The status is `draft`
- 2026-11-25T12:28:07Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master`, on the human's request
  wrote the requirements in a session with them. Split off keeping the files short into 0122, so that what this unit
  teaches can shape it. Widened the scope, on the human's request, to the templates of instructions and this
  repository's `AGENTS.md` and `CLAUDE.md`. Recorded as decisions that the specifier writes the plan in the human's
  session once the branch is cut, with the walk of each file as its tasks, and that the edits are made in that
  session. The status stays `draft`
- 2026-11-28T16:07:51Z [human] approved the spec. The status is `approved`
- 2026-11-28T16:10:13Z [Claude Code, anthropic/claude-opus-5-5] as the planner, wrote `plan.md` on the branch cut from
  `58c5b4d`, in the human's session, as the spec's decision asks. The tasks are the walk: a task per part of each file,
  a scan per file, and the word counts before and after. The plan keeps unchanged the text that code reads or tests
  pin. The status stays `approved`
- 2026-11-28T16:19:18Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, began the work in the human's
  session. `wc -w` at `58c5b4d`: `process.md` 2562, `standards.md` 1205, `AGENTS.md` 2096, `roles/specifier.md` 954,
  `roles/planner.md` 764, `roles/implementer.md` 1363, `roles/reviewer.md` 2482, `extra-roles/spec-reviewer.md` 1475,
  `extra-roles/security-reviewer.md` 3137, `templates/changes/spec.md` 97, `templates/changes/plan.md` 54,
  `templates/changes/record.md` 57, `templates/project/AGENTS.md` 269, `templates/project/CLAUDE.md` 95 and
  `CLAUDE.md` 97. The status is `in-progress`

## Amendments
