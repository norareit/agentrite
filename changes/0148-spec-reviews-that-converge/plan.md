# 0148 Spec reviews that converge

## Approach

The unit changes the text of two role files, `extra-roles/spec-reviewer.md` and `roles/specifier.md`, and the entries
of `CONTRACTS.md` that point into them. No code changes and no test is added, as the spec decides. The suite is run
after the change, as after every change.

The spec-reviewer's role changes in two places:

* Under "What you look for", the bullet **Missing decision** is rewritten to the threshold of R1 and the exclusions
  and the extra finding of R5, and a new bullet **Plan detail** is added for R6
* The section "A second review" loses the reason that opens it (R9), gains the full review the human asks for (R8),
  and tells the two delta reviews apart by the review whose commit they compare with (R7)

The specifier's role changes in two places:

* Under "Writing the spec", the bullet on a unit that claims to be safe becomes a bullet that has every spec of a
  feature or a bug state its supported usage as a decision, and keeps what it asks of a unit that claims to be safe,
  isolated or secure (R2)
* A new section "Revising the spec on a finding", between "Writing the spec" and "Handing over", holds R3 and R4

How the spec-reviewer tells a delta review compared with a full review from one compared with a delta review: by the
entry `as the spec-reviewer` that names the comparison commit, which already says whether it reviewed fully or as a
delta (C27 of `CONTRACTS.md`). A full review made on the human's request writes an entry that says it reviewed fully,
so the delta review after it compares with a full review and reviews every kind, which is how R7 starts the count
again. This is the only reading that works, and the implementer logs it in one line of `record.md`.

"An accepted finding that the verification shows is not corrected is reported again under its label" is written for
the delta review compared with a delta review alone, as R7 states it, since R7 keeps the delta review compared with a
full review as it is.

The wording below is what each change has to say. The implementer may phrase it otherwise, keeping every condition,
and holds it to "Instruction files" of the standards and "The length of the kit's instructions" of `AGENTS.md`: each
thing said once, no reason that does not guide how the rule is applied.

## Files

- `extra-roles/spec-reviewer.md`: the bullet **Missing decision**, a new bullet **Plan detail**, the section "A second
  review"
- `roles/specifier.md`: the bullet on a unit that claims to be safe, a new section "Revising the spec on a finding"
- `CONTRACTS.md`: the line numbers of C12, C13, C19 and C27 that point into the two files, and what C27 says the next
  spec-reviewer relies on
- `changes/0148-spec-reviews-that-converge/record.md`: the log entries of the implementer, among them the units and
  commits that `git log -S` finds for the reworded text

## Tasks

- [x] In `extra-roles/spec-reviewer.md`, replace the bullet **Missing decision** with one that reports a behavior the
  documents leave open only when the readings a planner could build of it differ in what the unit does for those who
  use it, a developer, a reader of a document or a role: what they see, type, must do or are refused, or what is
  written, kept or lost. The finding names the readings and what differs between them. A behavior whose readings differ
  only in how the work is done, or that has one reading that works, is no finding, since the planner settles it (R1)
- [x] In the same bullet, say that a case the spec places outside the usage it supports, or that a decision records
  as a limitation, is no missing decision, and that a spec of a feature or a bug that does not state the usage it
  supports is a missing decision (R5)
- [x] After **Missing decision**, add the bullet **Plan detail**: a requirement or a decision that states how the work
  is done rather than what will be true, as a file path, an order of tasks, or a mechanism that no one who uses the
  unit sees. A form that others read, as a file the kit writes or the JSON of a command, is what will be true and no
  plan detail (R6)
- [x] In "A second review", remove the sentence that gives why a second review is a delta, the one on sampling once
  more from everything the documents could be judged on (R9)
- [x] In "A second review", make the opening say that a review is a delta when `record.md` already holds an entry
  `as the spec-reviewer`, unless the human asks for a full review, which is then made as a first review is (R8)
- [x] In "A second review", keep the first bullet, the verification of each accepted finding, and make the second
  bullet depend on the entry that names the comparison commit: where that entry reviewed fully, review what changed
  for every kind, as today; where it reviewed as a delta, review what changed for contradictions and unfounded
  statements alone, report no finding of any other kind, the missing statement of the supported usage among them, and
  report again under its label an accepted finding that the verification shows is not corrected (R7)
- [x] Check that "Record that you reviewed" still has the entry say whether the review was full or a delta, which the
  next review reads, and leave it as it is where it does (R7, R8)
- [x] In `roles/specifier.md`, replace the last bullet of "Writing the spec" with one that has the spec of a feature
  or a bug state the usage the unit supports, as a decision: who uses what the unit builds, for what, and under which
  conditions its requirements hold. It keeps that a unit that claims to be safe, isolated or secure names who or what
  it defends against and what it does not, so that a reviewer can tell a real hole from an input the unit never
  promised to survive (R2)
- [x] Add the section "Revising the spec on a finding" before "Handing over", saying that where the human's decision
  on a finding leaves to the specifier how it is settled, a case the request does not need is settled by recording it
  as outside the supported usage, as a limitation among the decisions, and not by a requirement for it (R3)
- [x] In the same section, say that a revision states what will be true and not how the work is done, and leaves to
  the plan a case whose readings differ only in how (R4)
- [x] Wrap both role files with `npx agentrite wrap` (R1 to R9)
- [x] For each text of the two role files that the unit rewords or removes, the bullet **Missing decision**, the
  opening and the second bullet of "A second review" and the bullet on a unit that claims to be safe, find the commits
  that wrote it with `git log -S`, searching a phrase that stands on one line. Check the change against the
  requirements of their units, and where a commit has no unit, as `03112fb7`, against the text as it wrote it. The
  commits found so far are `1d3187fb` (0067), `eb120221` (0121) and `51baad6b` (0108) for the spec-reviewer's role,
  and `49647037` (0033), `03112fb7` (no unit) and `50f5d0f6` (0121) for the specifier's. Log in `record.md` the units
  and commits checked against, and any change made because of them (R1, R2, R7, R8, R9)
- [x] In `CONTRACTS.md`, update to the new lines every line number that points into `extra-roles/spec-reviewer.md` or
  `roles/specifier.md`: C12 (the spec-reviewer's 83), C13 (the specifier's 55 to 58, the spec-reviewer's 63 and 64),
  C19 (the specifier's 71) and C27 (the spec-reviewer's 74, 104 to 118 and 120 to 134). Find them all with
  `grep -n 'specifier.md\|spec-reviewer.md' CONTRACTS.md` (R6 to R9)
- [x] In C27 of `CONTRACTS.md`, add to "Written by, relied on by" that the next spec-reviewer reads from the last entry
  whether it reviewed fully or as a delta, to choose the kinds of a delta review, and to "Breaks" that an entry that
  does not say so leaves the next review without the kinds it reviews for, as the rule of `CONTRACTS.md` asks of a
  change to a form (R7)
- [x] Log in `record.md` the reading of how a delta review tells which review it compares with, given under
  "Approach", in one line (R7, R8)

## Verification

- [x] Every requirement is met by the text: read R1 to R9 against the two role files and name, for each, the
  sentence that delivers it
- [x] `npx agentrite wrap --check extra-roles/spec-reviewer.md roles/specifier.md CONTRACTS.md` passes, and no
  line of the three is over 120 characters
- [x] Every line number of `CONTRACTS.md` that points into the two role files names the line of the text it describes
- [x] `npm test` passes
- [x] `npm run check-changes` passes after the last commit

## Commit Points

- [x] `feature-0148 Plan spec reviews that converge`: this plan and the planner's log entry, already made by the
  planner. The unit adds no test, so there is no commit of tests
- [x] `feature-0148 Narrow what the spec-reviewer reports`: `extra-roles/spec-reviewer.md`, its lines in
  `CONTRACTS.md`, and the record's entries for it
- [x] `feature-0148 Have the specifier state the supported usage`: `roles/specifier.md`, its lines in
  `CONTRACTS.md`, and the record's entries for it
