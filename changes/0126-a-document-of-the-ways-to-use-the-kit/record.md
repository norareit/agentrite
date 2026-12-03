---
kind: feature
status: implemented
timestamp: 2026-12-01T09:50:40Z
---

# 0126 A document of the ways to use the kit

## Log

- 2026-12-01T09:50:40Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master`, on the human's request
  for a document for the kit's users, published on the website as `COMMANDS.md` is, that describes the ways the kit
  is used and how they combine. Made it a feature, since the work needs decisions. Wrote `spec.md`. The status is
  `draft`
- 2026-12-02T17:52:11Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master`, corrected R4 and R5
  on the human's word that a role is taken on in practice by opening a harness and asking it to act as the role, with
  `npx agentrite run` as the command that does so for one role and one unit, and recorded the decision. The status is
  `draft`
- 2026-12-02T17:54:45Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master`, added R9 on the human's
  request that a project's own roles, taken through by a definition of the orchestrator of its own, be a way. It takes
  BTR5. Renumbered the requirements after it, and added BTR9 and BTR10. The status is `draft`
- 2026-12-02T17:59:48Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master`, added BTR11, a fixed
  shape of the sections that the website can read to walk a reader through the steps, on the human's request. The
  status is `draft`
- 2026-12-02T23:14:28Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master`, took BTR1 and BTR2 on the
  human's decision, as R10 and R11, and renumbered the requirements after them. The status is `draft`
- 2026-12-02T23:16:01Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master`, made R8 and R12 describe
  several reviewers without a condition, and removed the decision that they wait, since 0125 is `implemented`. The
  human kept the name `WORKFLOWS.md` and declined BTR3, BTR4 and BTR6 to BTR10. The status is `draft`
- 2026-12-02T23:20:53Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master`, logged that the human
  declined BTR11. The status is `draft`
- 2026-12-02T23:20:53Z [human] approved the spec. The status is `approved`
- 2026-12-02T23:23:49Z [Claude Code, anthropic/claude-opus-5-5] as the planner, wrote `plan.md`: the tests of the
  document's shape and place first, then `WORKFLOWS.md` by an outline that fixes its sections, the table of
  combinations and the commands of each way, then its place in `package.json`, `README.md` and `AGENTS.md`. The
  status is `approved`
- 2026-12-02T23:40:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work. The status is
  `in-progress`
- 2026-12-02T23:59:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, wrote the tests, `WORKFLOWS.md`
  and its place in `package.json`, `README.md` and `AGENTS.md`, in three commits. Checked the two JSON examples of the
  document: both parse, and `npx agentrite orchestrate 0007 --definition` on a throwaway project with a `draft` unit
  passed the form check and refused only at the status. Not checked: the example commands were not run in a sandbox.
  `npm test` reported 2079 passing and none failing, `npm run check-changes` passed and `npm pack --dry-run` lists
  `WORKFLOWS.md`, on the final tree. The status is `in-progress`
- 2026-12-02T23:33:23Z [OpenCode, openai/gpt-6.1-sol] as the reviewer, made a full review of unit 0126 at
  `48e299283eefbb87fa95019309cf010aed72fef8`. Returned S1 in
  `.reviews/0126-a-document-of-the-ways-to-use-the-kit/review-20261202T233323Z.md`. Ran `npm test`: 2079 passed,
  none failed, 34 skipped; `npm run check-changes`, `npm pack --dry-run` and the diff whitespace check passed.
  Interactive harness sessions and actual Docker execution of the examples were not verified.
- 2026-12-03T00:10:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted S1 of the review of
  `48e2992` by the definition of the orchestrator: the two-agent list of `WORKFLOWS.md` now has the planner before the
  implementer, and the plan's outline says so. `npm test` passes on the final tree. The status is `in-progress`
- 2026-12-02T23:38:01Z [OpenCode, openai/gpt-6.1-sol] as the reviewer, made a delta review of unit 0126 at
  `bfbf26c428853dfcad6176a88c8984723525cc11`, from `48e299283eefbb87fa95019309cf010aed72fef8`. Returned no findings;
  the review is `.reviews/0126-a-document-of-the-ways-to-use-the-kit/review-20261202T233801Z.md`.
  `npm test` reported 2079 passed, none failed and 34 skipped; the change and diff whitespace checks passed.
  Interactive harness sessions and actual Docker execution of the example were not verified.
- 2026-12-02T23:53:30Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, took a finding of the human's check
  of `1d4faf6`, outside the reviews: after a unit run in the sandbox the reader is on the branch they were on, and the
  ways that end by step 8 of the base flow ran `npx agentrite complete` without checking out the unit's branch. Added
  part 4 to `plan.md` to fix it. Rewrapped the specifier's entry of 2026-12-02T23:20:53Z at 120 characters, its words
  unchanged. The status is `in-progress`
- 2026-12-02T23:53:42Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, made step 8 of the base flow in
  `WORKFLOWS.md` check out the unit's branch before `npx agentrite complete`, saying why, and rewrapped its own entry
  above at 120 characters. `npm test` reported 2113 passing and none failing on the final tree. Not checked: the
  commands were not run in a sandbox. The status is `in-progress`
- 2026-12-03T00:07:09Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `ac70dd96df96` as a delta
  review from `bfbf26c42885`. Returned `P1`. Blocking findings: none. The findings are in
  `.reviews/0126-a-document-of-the-ways-to-use-the-kit/review-20261203T000709Z.md`. `npm test` reported 2113 passed,
  none failed or skipped; the change, whitespace and package checks passed. Did not run the documented workflow
  end to end with interactive harness sessions
- 2026-12-03T00:11:29Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, accepted P1 of the review of
  `ac70dd9`: the approach of `plan.md` now names part 4, and its outline of step 8 begins with the check-out of the
  unit's branch. Only `plan.md` and `record.md` changed. The status is `in-progress`
- 2026-12-03T00:12:14Z [human] set the unit to implemented, on the review at `ac70dd96df96`. The status is `implemented`

## Amendments
