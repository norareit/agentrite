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
- 2026-11-28T17:21:30Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, on the human's request scanned the
  earlier sessions on the kit for reads of `COMMANDS.md`, 14169 words, since the walk found that `process.md` should not
  describe a command's options and the human wants the whole file read by no unrelated task. The scan was made by a
  subagent on `anthropic/claude-haiku-5-5`, and its counts are not checked by hand. Of 264 Claude Code transcripts in
  the kit's project directories, 223 of sessions and 41 of subagents, none read the file with the Read tool. One read it
  whole by `cat`, in another project, where the human had asked to look at the kit for context. 29 more printed a part
  of it, after finding its headings with `grep`, when their task named a command, and 44 only searched it with `grep`.
  Of 375 OpenCode sessions, 137 in the kit's directories, 23 read the file with the `read` tool, 15 of them whole and 8
  only in part. All 15 whole reads were of the reviewer or the spec-reviewer, for 0086, 0090, 0091, 0094, 0095, 0097,
  0100, 0101, 0104, 0105, 0106, 0107, twice for 0103, and for 0123. By `git log`, 6 of the 12 units reviewed, 0086,
  0090, 0091, 0101, 0105 and 0107, have no commit that changes `COMMANDS.md`. What made those sessions read it whole is
  not established. "Read before making changes" of `AGENTS.md` names `COMMANDS.md`, which the human considers dropping
  when the walk reaches `AGENTS.md`
- 2026-11-28T17:49:45Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on the human's request corrected the decision
  of `spec.md` on commits: the commits of a file are folded into one once the file is done, with every change named in
  its message and the message of each commit kept. Changed the loop and the commit points of `plan.md` to match. The
  status stays `in-progress`

## Amendments
