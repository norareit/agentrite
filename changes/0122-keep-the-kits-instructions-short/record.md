---
kind: feature
status: implemented
timestamp: 2026-11-25T12:28:07Z
---

# 0122 Keep the kit's instructions short

## Log

- 2026-11-25T12:28:07Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master`, on the human's request
  to split the work on the kit's instructions in two: 0121 trims them, and this unit keeps them short afterwards, to be
  specified once 0121 is done. Numbered 0122: the highest number in `changes/` is 0121. Made it a feature, since it
  needs decisions. Wrote `spec.md` with what is known: the human wants a rule on writing short and a reminder to the
  maintainer, and no rule that asks the human about every unit. The requirements are provisional. The status is
  `draft`
- 2026-12-01T23:10:30Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master`, specified the unit now
  that 0121 is implemented, with what 0121 found and the human's decisions on it. The context gives the counts, where
  the growth came from, the five ways the text grew, and the rules 0121's own trim weakened that its review found. The
  requirements are no longer provisional: units no longer log `wc -w` and no unit asks the human about growth; the rule
  on saying each thing once without weakening it is in `standards.md`; the practices for the kit's own files, with the
  check of a shortened text against the units that wrote it, are in this repository's `AGENTS.md`; and step 3 of
  `RELEASING.md` gives the counts against the previous release. Beyond the request holds a command that prints the
  counts. The status stays `draft`
- 2026-12-01T23:16:08Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master`, on the human's decision
  made the count at step 3 of `RELEASING.md` a gate the human holds: where the total grew since the previous release,
  the agent asks whether to release or to trim first, and trimming first stops the release before anything is committed
  and discards the release notes of step 2. Where the total did not grow, it gives the counts and asks nothing. The
  non-goal now rules out code that refuses a unit or a release for growth. The status stays `draft`
- 2026-12-02T10:42:49Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, reviewed `spec.md` and `record.md` in full
  at `43b672638434`. Returned F1 to F9. The findings are in
  `.reviews/0122-keep-the-kits-instructions-short/spec-review-2026-12-02T104203Z.md`.
  Could not independently verify the private 0121 walkthrough, the original discussion of 0122 or a live release.
- 2026-12-02T11:16:13Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master`, revised `spec.md` on the
  spec review, each finding by the human's decision. `F1`: requirement 6 removes the way through a release for an agent
  asked only for the release notes, a leftover of 0025 that 0028 kept, so that step 3 has one way through it. `F2`: a
  unit added at a refused `npm publish` is left uncounted as a recorded limitation. `F3`: settled by requirement 5
  giving only the counts against the previous release's tag, where the growth came from being worked out when the human
  asks. `F4`: a rule every role follows goes in `process.md` or in the standards, by what it is on. `F5`: the practice
  of reading the part a change touches holds for reference documents, and the instruction files a role works or is
  judged under are read whole where required. `F6`: text of a commit with no unit is checked against the text as that
  commit wrote it. `F7`: requirement 4 widens the runtime test to every file in scope, with its reason. `F8`: the
  example of the record template's growth is removed from the context. `F9`: the context says what 0107's growth was.
  The status stays `draft`
- 2026-12-02T11:17:57Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `dd7cc33ac9b0` as a delta from `43b672638434`. Returned F10 and F11 in
  `.reviews/0122-keep-the-kits-instructions-short/spec-review-2026-12-02T111736Z.md`.
  Could not verify whether a later session used the notes-only path. No live release was run.
- 2026-12-02T11:29:01Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master`, revised `spec.md` on the
  delta spec review, each by the human's decision. `F10`: the limitation on a refused `npm publish` now covers any
  change committed there, in fewer words. `F11`: the reason for widening requirement 4 is that the words of every file
  in scope are paid for at every reading, where it named who loads each. The decision on the release notes no longer
  claims the path was never used, which the review could not verify, but that the human does not use it. The human kept
  the non-goal on the documents for readers and left `BTR1` out. The status stays `draft`
- 2026-12-02T11:29:47Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `75691547b03c` as a delta from `dd7cc33ac9b0`. Returned no new findings. The review is in
  `.reviews/0122-keep-the-kits-instructions-short/spec-review-2026-12-02T112937Z.md`. No live release was run.
- 2026-12-02T11:32:21Z [human] approved the spec. The status is `approved`
- 2026-12-02T11:35:32Z [Claude Code, anthropic/claude-opus-5-5] as the planner, wrote `plan.md` against
  `4f612b3`, the head of `master` the branch was cut from: the rule of R2 in `standards.md`, the section of
  `AGENTS.md` rewritten for R1, R3 and R4, and step 3 of `RELEASING.md` with the count of R5 and without the way for
  the release notes alone of R6. The plan logs no `wc -w` for the unit's own length, since R1 ends that log, and adds
  no test, since the unit adds no logic. The status stays `approved`
- 2026-12-02T12:10:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work on the branch
  `feature-0122-keep-the-kits-instructions-short`. The status is `in-progress`. Found no review of the unit under
  `.reviews`, only the three spec reviews, so no finding is applied or proposed for a decline
- 2026-12-02T12:11:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, built the three tasks as the plan
  gives them, with the wording of its texts, in `0d51710` (`standards.md`), the next commit (`AGENTS.md`) and `35c66e1`
  (`RELEASING.md` and `AGENTS.md`). The rewrapped paragraph after the steps of `RELEASING.md` keeps its words but for
  the removed sentence and the added clause. Logged no `wc -w` of the files changed, as the plan says R1 ends it
- 2026-12-02T12:12:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, checked the reworded text of
  `AGENTS.md` against `37239a4`, which has no unit, and the paragraph of `RELEASING.md` against `4f6ecd8` of 0028. The
  `AGENTS.md` section keeps the rule on findings of `37239a4` with its condition, widened as R4 says. `git log -S` on
  the paragraph of `RELEASING.md` gives only `4f6ecd8`. Every other way through a release stays, `grep` finds no
  "asked only for" left, and the way to move the repository to a release already made stays
- 2026-12-02T12:13:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, ran the count of step 3 once, as
  a check of the instruction and not as the unit's length: the files in scope total 14597 words at `35c66e1` and
  14672 at `v8.5.0`, with a number for each file at both. The lines changed are within 120 characters and
  hold no em dash (checked on the diff)
- 2026-12-02T12:14:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, ran `npm test` on `35c66e1`: 2080
  tests, 2046 passed, 0 failed, 34 skipped. `npm run check-changes` exited 0. The plan is ticked. The status stays
  `in-progress`, for the review and the human
- 2026-12-02T11:40:44Z [OpenCode, openai/gpt-6.1-sol] as the reviewer, reviewed unit 0122 at `5ed6d36160e4`
  in full against merge base `4f612b3abfdb`. Returned non-blocking C1; no spec-conformance or plan-fidelity findings.
  The review is in `.reviews/0122-keep-the-kits-instructions-short/review-2026-12-02T114044Z.md`.
  Ran `npm test`: 2046 passed, 0 failed, 34 skipped; `npm run check-changes` exited 0. No live release was run,
  and Docker-dependent tests could not run in this environment.
- 2026-12-02T12:30:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted finding C1 of
  `review-2026-12-02T114044Z.md` by the definition of the orchestrator. The total of 14603 was counted before the last
  edit of `AGENTS.md` was committed. Corrected it in place to 14597 at `35c66e1`, which a recount gives. The status
  stays `in-progress`
- 2026-12-02T11:43:28Z [OpenCode, openai/gpt-6.1-sol] as the reviewer, reviewed unit 0122 at `6eea27a32aa5`
  as a delta from `5ed6d36160e4`. Verified the correction of C1 and returned no new findings on any axis.
  The review is in `.reviews/0122-keep-the-kits-instructions-short/review-2026-12-02T114328Z.md`.
  Ran `npm test`: 2046 passed, 0 failed, 34 skipped; `npm run check-changes` exited 0. No live release was run;
  Docker-dependent tests and the explanation of the original miscount could not be independently verified.
- 2026-12-02T11:49:26Z [human] set the unit to implemented, on the review at `6eea27a`, by hand, since `npx agentrite
  complete` does not read the form of the entry the reviewer of 8.5.0 writes. The status is `implemented`

## Amendments
