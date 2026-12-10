---
kind: task
status: implemented
timestamp: 2026-12-10T15:53:26Z
---

# 0154 When a box of the plan was ticked is no finding of the reviewer

The implementer's role file asks it to tick each box of `plan.md` as its task is done, and not in a sweep at the end.
The reviewer's role file says nothing of when a box was ticked: under "Plan fidelity" the one finding on a ticked box
is a box whose task the diff does not show. Reviewers still report boxes ticked in one sweep as a finding of plan
fidelity, as in the reviews of units 0127, 0145, 0149 and 0151. Such a finding never blocks and leaves nothing wrong in
the work, since every box is true on the final tree and the commits show the order of the work. It cannot be applied
either, since the ticks cannot be made again as the tasks were done, so the implementer proposes to decline it and
the run stops for the human's decision, which in 0151 was to decline it. That stop is what goes wrong without the rule.

Task 0118 settled a like case, a planned test written with or after the code it covers, as a note and not a finding.
A late tick is made neither, since a late test can mean the test was never seen to fail, which is worth the human's
eye, and a late tick shows nothing of the work.

The task:

* Add to "Plan fidelity" in `roles/reviewer.md` that when a box was ticked, as in one sweep at the end, is neither a
  finding nor a note, since a box is judged by whether the diff shows its task
* Leave the rule of `roles/implementer.md` on ticking as its task is done as it is

## Log

- 2026-12-10T15:53:27Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on the human's request that the
  reviewer no longer report boxes of the plan ticked in a sweep, wrote the record. Numbered 0154: the highest number in
  `changes/` is 0153. Made it a task, as 0118 was for the like case of a late planned test, since the change is one
  sentence of `roles/reviewer.md`. The status is `draft`
- 2026-12-10T15:54:49Z [human] approved the record. The status is `approved`
- 2026-12-10T15:55:29Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, began the work. The status is
  `in-progress`
- 2026-12-10T15:56:07Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, on the human's decision, did the
  work on `master` and not on the unit's branch, as an exception to the rule of `process.md` that work after the
  approval is done on the unit's branch
- 2026-12-10T16:02:39Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, ran the suites on b471fa5f:
  `npm test` passed 2782 of 2787 tests and failed 1, the test of `tests/repository-own-files.test.mjs` that the
  installed release runs this repository's units with two reviewers at once, since `orchestrator.project.json` names
  three reviewers since 1211c62b, which came before this unit. `npm run check-changes` passed
- 2026-12-10T16:07:42Z [human] set the unit to `implemented` by hand on `master`, without a review, as an exception to
  the rule of `process.md` for `implemented`. The status is `implemented`

## Amendments
