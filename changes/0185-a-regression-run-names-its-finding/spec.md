# A regression run names its finding

## Context

`roles/implementer.md` has a regression test seen to fail without its fix on a commit, and the run logged with the
commits it used and what it reported. It does not say that the entry names the review finding the test is of, nor in
what words. So whether an accepted finding was real, a test that failed before its fix being the one proof that needs no
judge, can be read from a record only by hand.

Over the 14 units that the orchestrator's last two sets of reviewers ran, a script that reads the implementers' free
words found such a test for 28 of 114 accepted blocking findings, and 4 more only in a count of failing tests beside a
batch of fixes. In 7 of the 14 units it found none, also where the implementer wrote tests for its fixes. The free words
also gave false matches, such as "a failed test" of a stand-in, which had to be taken out by eye. One implementer, in
unit 0177, wrote the run in a form that reads well and is easy to find: "regression run of `S5`: at `417d95dc`, with the
new test and the wrapper before the fix, `tests/sandbox-unit-run.test.mjs` failed in that test alone".

## Requirements

- R1: `roles/implementer.md` states that a review finding the implementer settles by a change to code, one it agreed
  with or one the human decided to be fixed, has a test that fails without the fix and passes with it, seen to fail on a
  commit as the role already says of a regression test. A finding settled only by a change to documentation, to
  `plan.md` or to the record needs none
- R2: The role file states the entry of such a run: its text opens with ``regression run of `<label>`: `` and then names
  the commit the run used without the fix and what failed, as in this one:

  ```markdown
  - 2026-12-16T10:20:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, regression run of `S1` and
    `C3`: at `1a2b3c4`, without the fix, `tests/clone.test.mjs` failed in 2 tests
  ```

  One entry may name several labels, each in backticks of its own and never as a range such as `` `S6` to `S8` ``, when
  one run shows the tests of all of them failing. The labels are those of the last review of the run, as for a proposed
  decline
- R3: The role file states that a finding settled by a change to code whose fix no test can show failing, as one the
  suite cannot reproduce, gets an entry that opens with ``regression run of `<label>`: none, `` and then gives the
  reason, so that a missing run can be told from one that cannot be made
- R4: `CONTRACTS.md` has an entry for the forms of R2 and R3, with the implementer as their writer, the human as the one
  who relies on them, and no test, since no code of the kit reads them

## Decisions

- The usage the unit supports: an implementer of the kit's role, in a step of the orchestrator or in a session, on a
  unit whose review findings it fixes, in this repository and in any project on the kit. The human, or a script of
  theirs, reads the entries afterwards to count the findings a test proves. Nothing in the kit reads them
- The form follows the entry of unit 0177 and opens with fixed words, as a proposed decline does, so that a script finds
  it by how the text starts and takes the labels from the backticks before the colon, without reading the free words
  after it
- The rule is in `roles/implementer.md`, beside the rule on regression tests that it extends, and not in `process.md`,
  since only the implementer writes the entry. `process.md` holds what every role follows
- The entry with `none` of R3 is part of the unit, since without it a count cannot tell a finding whose test the
  implementer left out from one no test can show, and only the first says something about the implementer
- It is a feature and not a task, since the form, the case of R3 and the contract are decisions that the approval
  approves

## Non-goals

- Records written before the unit are not rewritten, and a script reading them still reads the free words
- No check that every finding settled in code has its entry: neither the change check nor the reviewer looks for one
- The forms of the reviewer's, the review-merger's and the human's entries do not change

## Beyond the request

1. The reviewer checks that each finding settled by a change to code since the last review has its entry of R2 or R3,
   and raises one that has none as a finding. It costs a sentence in `roles/reviewer.md` and the reviewer as a second
   side of the entry of R4. Without it, an entry left out is seen only when the human counts
2. An eval of the implementer that checks the rule without a judge: a case with an accepted finding to fix in code, an
   implementer run on it, and a script that checks that the run has an entry of R2 and that the test committed for the
   finding fails at the commit the entry names, also where the test was committed after the fix and taken to that
   commit for the run, as the role allows, and passes with the fix. It costs a feature of its own, which can build on
   the eval of unit 0184 once that exists. Without it, whether implementers follow the rule shows only in the counts of
   real runs, which differ by unit
3. A command of this repository that counts, per unit or per set of reviewers, the findings an entry of R2 proves, in
   place of the script the human keeps outside the repository. It costs a feature with tests and a section in
   `CONTRIBUTING.md`. Without it, the count stays a script in `.reviews`
4. The text the unit adds to `roles/implementer.md` is at most 120 words. It costs a bound the reviewer checks by a
   count. Without it, the rule of `AGENTS.md` on the length of the kit's instructions still holds, and the reviewer
   judges the added text by that rule rather than by a number
