---
kind: feature
status: implemented
timestamp: 2026-12-13T14:06:26Z
---

# 0169 What only a rewrite of a commit could settle is a note

## Log

- 2026-12-13T14:06:38Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, on `master`, on the human's request
  for a unit that makes a note of what only a rewrite of a commit could settle, after `P3` of 0165 stopped a run as `P1`
  of 0142 had. Read `roles/reviewer.md`, the line of `roles/review-merger.md` on notes, the spec of 0118, and the six
  findings of the table in their review files and records. Wrote `spec.md`. The human chose that a broken rule on
  commits stays a finding. The specifier's choices, which the human has not decided: the kind `feature`, the line drawn
  at the blocking cases of `process.md`, and that the review-merger carries every note. The human has not decided BTR1
  and BTR2. The spec holds 1238 words. The status is `draft`
- 2026-12-13T14:15:36Z [human] approved the spec. The status is `approved`
- 2026-12-13T20:15:19Z [Claude Code, anthropic/claude-opus-5-5] as the planner, on
  `feature-0169-what-only-a-rewrite-settles-is-a-note`, cut from `20d0803a`, wrote `plan.md` against that tree, with
  every task traced to R1 to R7 and every requirement to a task. The role file of the reviewer names the late planned
  test as the one case of the rule, as R2 asks, and the other cases of R2 fall under the rule itself. The unit adds no
  logic, so the plan schedules no tests and has no commit point of them. Tried the wording and the text checks of the
  plan on the tree and restored the role files: `wc -w` went from 2245 to 2285 for `roles/reviewer.md` and from 926 to
  921 for `roles/review-merger.md`. `npm test` on `20d0803a` passed 3218 of 3222 tests, with 4 skipped and none failed.
  The status stays `approved`
- 2026-12-13T20:18:01Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work. The status is
  `in-progress`
- 2026-12-13T20:18:01Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, on `20d0803a`, `wc -w` printed
  2245 for `roles/reviewer.md` and 926 for `roles/review-merger.md`
- 2026-12-13T20:18:01Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, checked the two replaced texts
  against R5 and R6 of 0118 (`898c769c`) and R5 of 0125 (`70fbcb37`). The form of the note, its conditions and its
  strength are those of R5 of 0118, the exemption of a test found during the work is that of R6, and the carrying of a
  note into a merged review is that of R5 of 0125. What differs is what R1 and R6 of this unit widen: the note covers
  what only a rewrite could settle, unless it is a blocking case, and every note is carried
- 2026-12-13T20:18:01Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, on the finished work `wc -w`
  prints 2285 for `roles/reviewer.md` and 921 for `roles/review-merger.md`. The added words state the rule for every
  case only a rewrite could settle and its exception for the blocking cases
- 2026-12-13T20:19:37Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, ran the checks of "Verification"
  on `724320da`. The diff from `20d0803a` lists the two role files, `plan.md` and `record.md`, with one hunk in each
  role file. The three text checks printed 1, 1 and 1, and `late planned test` is counted 0 times in
  `roles/review-merger.md`. `npx agentrite wrap --check` on the four files and `npm run check-changes` exited 0, and no
  em dash is added. `npm test` passed 3218 of 3222 tests, with none failed and 4 skipped: the two on a pre-commit hook
  in the image's hooks directory, which need a directory that cannot be written, and two on a pre-release version of
  junie, which give no reason
- 2026-12-13T20:22:34Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `d96fc05c` in full. Returned
  `C1`. Blocking findings: none. The findings are in
  `.reviews/0169-what-only-a-rewrite-settles-is-a-note/review-2026-12-13T202216Z-openai-gpt-6.2-sol.md`. The suite
  skipped two sandbox-hook tests and two Junie pre-release tests.
- 2026-12-13T20:27:47Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, applied `C1`: the command of
  "Verification" that made a line of 164 characters is in a fenced block over two lines, and printed 1 as written there
- 2026-12-13T20:29:44Z [human] set the unit to implemented, on the review at `d96fc05c`. The status is `implemented`

## Amendments
