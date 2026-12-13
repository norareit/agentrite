# 0169 What only a rewrite of a commit could settle is a note

## Context

A review sometimes reports what the history of a unit shows and the tree no longer does: what a commit that exists
holds, or when something was done. No new commit settles such a finding, and this repository rewrites no commit unasked.
The implementer can only propose to decline it, and a proposed decline stops a run of the
orchestrator for the human.

Unit 0118 made one such case a note: a planned test written with or after the code it covers. The same has happened
since with other cases, each proposed for declining because only a rewrite could settle it, and each declined by the
human:

| Unit | Finding | What the history showed                                            | Blocking |
|------|---------|--------------------------------------------------------------------|----------|
| 0142 | `P1`    | Two test files could not load at the tests' commit                 | no       |
| 0152 | `P2`    | The status was set to `in-progress` after the work was committed   | no       |
| 0159 | `P2`    | Log entries were committed beside the files the plan put them with | no       |
| 0165 | `P3`    | Three test files could not load at the tests' commit               | no       |
| 0155 | `P7`    | Two commits mix reformatting with other work                       | yes      |
| 0162 | `C7`    | A commit restructures a test and changes what it checks            | yes      |

The four that did not block stopped a run for a decision that was the same every time. The two that blocked rest on a
rule of the standards, and the human's decision on them is the exception `process.md` asks to be recorded.

## Requirements

- R1: `roles/reviewer.md` says that what a review would report is a note and not a finding when both hold:
    - no change to the tree or to the unit's documents could settle it, since it is on what a commit that exists holds
      or on when something was done
    - it is neither of the blocking cases of `process.md`
- R2: The late planned test of 0118 is given as a case of R1, and the rule holds for every other case alike, as a test
  that could not run at its commit point, a commit point that holds other files than the plan gave it, and a status set
  later than the role file says
- R3: A note of R1 has the form 0118 gave the note of a late planned test, in the words `roles/reviewer.md` holds for it
  now: a review reports it when it shows in the diff that review covers, in the response and in the findings file, apart
  from the findings and with no label of an axis. It is not one of the `findings` of a step's outcome, never blocks, and
  asks nothing of the implementer, neither a fix nor a proposed decline
- R4: `roles/reviewer.md` still says, with the meaning and strength it has now:
    - that a test found to be needed during the work, added to `plan.md` where there is one and logged in `record.md`,
      is never a note
    - that a planned test that was not written, new logic with no unit test, and a regression test that nothing shows
      failing without the fix are findings
    - that when a box was ticked is neither a finding nor a note
- R5: What a commit that exists holds stays a finding when it is one of the blocking cases, as a commit that breaks a
  rule of the standards or of `process.md` on commits. `roles/reviewer.md` says so in no more words than R1 needs to
  exclude it
- R6: `roles/review-merger.md` says that every note of a source review is carried into the merged review as a note, and
  not only that of a late planned test
- R7: No other file in scope of "The length of the kit's instructions" of `AGENTS.md` changes. `record.md` logs `wc -w`
  of `roles/reviewer.md` and `roles/review-merger.md` on the commit the unit's branch is cut from and once the work is
  done

## Decisions

- The supported usage: a reviewer of a unit, in any harness, started by hand or by the orchestrator, alone or as a
  source of a merged review, and the review-merger. The spec-reviewer and the security reviewer report under their own
  files and are not changed
- The line is the blocking cases of `process.md`, since they are defined already and a reviewer applies them to every
  finding. Rejected:
    - Every finding only a rewrite could settle as a note, the blocking ones among it. A broken rule of the standards
      needs an exception recorded by the human, as for `P7` of 0155 and `C7` of 0162, and a note would let the run pass
      it
    - Only the test that could not load at its commit, added to the rule of 0118. `P2` of 0152 and `P2` of 0159 are
      other cases, and a list of cases grows with each new one
- What goes wrong at runtime without it: a run of the orchestrator stops, with the status 3, for a decision the human
  has made the same way four times between 2026-12-08 and 2026-12-13
- The rule widens the first sentence of 0118's paragraph and reuses the rest, so that the reviewer's file grows by some
  40 words. The implementer's and the planner's files hold nothing on notes and stay as they are
- A note is read by the human in the review's response and in its findings file, as 0118 decided. A note may be repeated
  by a later review, as 0118 decided
- A regression test that nothing shows failing without the fix stays a finding (R4), since a later run on the commit
  before the fix settles it. A test of new behavior that could not run at its commit point has no such run in the
  implementer's role file, and is a note
- A reviewer may take for a note what a new commit could settle. The test of R1 is whether a change to the tree or the
  documents settles it, and a finding wrongly made a note is seen by the human in the findings file. This is accepted

## Non-goals

- A rewrite of any commit, or a rule on when the human asks for one
- A change to the blocking cases of `process.md`, to the orchestrator, to the outcome of a step or to when a run stops
- A change to how the implementer answers a finding, or to the form of a proposed decline
- Keeping the cases of the table from happening, as BTR2 would for one of them

## Beyond the request

1. Have the end report of a run of the orchestrator list the notes of its reviews. It costs a member of a step's
   outcome, its contract and tests, and words in the reviewer's file to fill it. Without it the human reads the notes in
   the findings files, as now
2. Have `roles/planner.md` schedule the tests' commit so that its test files load, as by naming the stand-ins they need.
   It costs some 30 words of the planner's file and a longer plan. Without it a test file that imports what does not
   exist yet cannot run at the tests' commit, which the reviewer reports as a note
