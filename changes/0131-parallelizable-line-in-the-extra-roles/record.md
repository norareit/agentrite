---
kind: task
status: implemented
timestamp: 2026-12-04T11:00:00Z
---

# The parallelizable line in the extra roles

Unit 0127 leaves the line `parallelizable: false` out of `extra-roles/spec-reviewer.md` and
`extra-roles/security-reviewer.md`, by a decision in its `spec.md` that departs from its requirement 10. The installed
release of the kit does not read the line, and two tests that run it against this repository fail while the files hold
it. This task adds the line back to both files right after the next release, once step 6 of `RELEASING.md` has
installed that release as this repository's own dependency: the installed release then reads the line. The files are
not in the package, so doing this after the publish changes nothing the release ships.

The work:

* add the line `parallelizable: false` after the description in both files
* change the test of the front matter of the role files in `tests/agentrite-roles.test.mjs` back to the form of unit
  0127's requirement 10: the line present in every role file, `true` for the reviewer alone
* run `npm test`, whose two tests of the installed release pass with the line once that release is installed

## Log

- 2026-12-07T01:14:03Z [human] approved the record. The status is `approved`
- 2026-12-07T01:14:19Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, began the work. The status is
  `in-progress`
- 2026-12-07T01:15:36Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, added `parallelizable: false` after
  the description of `extra-roles/spec-reviewer.md` and `extra-roles/security-reviewer.md`, and changed the test of the
  role files in `tests/agentrite-roles.test.mjs` back to the form of requirement 10 of unit 0127, in 8385207, by
  reversing that unit's commit 2f72d00 for those three files. On 8385207, with AgentRite 9.0.0 installed, `npm test` ran
  2602 tests: 2598 passed, 4 skipped and none failed, among them the two that run the installed release against this
  repository, and `npm run check-changes` exited 0. The unit is handed over at `in-progress` for its review
- 2026-12-07T01:18:41Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `47364e9` in full. Returned
  no findings. Blocking findings: none. The findings are in
  `.reviews/0131-parallelizable-line-in-the-extra-roles/review-2026-12-07T011828Z-openai-gpt-6.2-sol.md`.
- 2026-12-07T01:19:07Z [human] set the unit to implemented, on the review at `47364e9`. The status is `implemented`

## Amendments
