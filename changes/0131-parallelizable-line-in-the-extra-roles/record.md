---
kind: task
status: draft
timestamp: 2026-12-04T11:00:00Z
---

# The parallelizable line in the extra roles

Unit 0127 leaves the line `parallelizable: false` out of `extra-roles/spec-reviewer.md` and
`extra-roles/security-reviewer.md`, by a decision in its `spec.md` that departs from its requirement 10. The installed
release of the kit does not read the line, and two tests that run it against this repository fail while the files hold
it. This task adds the line back to both files, as the last step before the next release is made, once the release that
reads it is the one the repository is about to publish.

The work:

* add the line `parallelizable: false` after the description in both files
* change the test of the front matter of the role files in `tests/agentrite-roles.test.mjs` back to the form of unit
  0127's requirement 10: the line present in every role file, `true` for the reviewer alone
* run `npm test`, which fails the two tests of the installed release until the release that reads the line is
  installed, as step 3 of `RELEASING.md` has the human decide

## Log

## Amendments
