---
kind: task
status: in-progress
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

## Amendments
