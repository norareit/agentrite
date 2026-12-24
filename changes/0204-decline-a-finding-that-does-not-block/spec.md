# 0204 The implementer declines a finding that does not block

## Context

A finding that does not block cannot keep a unit from being set to `implemented`. Yet the implementer answers a finding
it disagrees with in only two ways: it fixes it or proposes to decline it, and every proposed decline stops the run
until the human decides it. A finding that need not be fixed still stops the run, which in an unattended run can hold
the work for hours over a decision whose answer is obvious.

In a unit of a project on the kit, the merged review had seven findings. The implementer fixed the six blocking ones
and proposed to decline the seventh, which did not block: a failure on an input that the human judged nobody would
supply. The run stopped for that one decision, and the human declined the finding.

The human wants the implementer to decline such a finding on its own, without stopping the run, with the decline kept
visible in `record.md` and open to the human's later decision. A blocking finding stays as it is.

## Requirements

- R1: The implementer may decline, without the human, a finding of the last review of its run that it disagrees with
  and that the `Blocking findings:` sentence of that review's record entry does not list. A finding it agrees with is
  applied as before. It writes one log entry for each such
  finding, whose text opens with ``declined `<label>`, which does not block: ``, with the finding's label, and then
  gives the reason. Such a decline is not a proposed decline: it is not among the `declines` of the step's outcome,
  needs no decision of the human and does not stop the run
- R2: The decline of R1 is not open for a finding the human has decided, for one whose proposed decline awaits the
  human's decision, or for one the implementer declined before in the run and a later review reported again. A finding
  the human has decided is handled as the decision says. Each of the others, and every blocking finding, is fixed or
  proposed for declining as before
- R3: The human may decide a decline of R1 at any time, by an entry of `[human]` with no role whose text opens with
  ``decided the decline of `<label>`: `` followed by `declined` or `to be fixed`. A decision `to be fixed` that comes
  before the next review of the run reopens the finding: the implementer applies it under its label, and that review
  verifies the fix as it verifies any finding of the last review. One that comes later is a limitation among the
  decisions. A decision `declined` makes the decline the human's: no review reports the
  finding again, whatever evidence a reviewer has
- R4: A later review of the run treats a finding declined under R1 as settled, as it treats one the human declined,
  with two exceptions. One the human decided `to be fixed` before that review is open as any finding of the last review
  is, and reporting it again needs no evidence. One the human has not decided is reported again by a reviewer that has
  evidence that the reason of
  the decline does not answer, and that names the evidence. A finding reported again keeps its label, with whether it
  blocks. The
  review-merger marks such a finding settled when no source review reports it again and the human has not decided it
  `to be fixed`
- R5: `complete`, on the unit's branch and on a variant's, takes a decline of R1 as needing no decision of the human
  when the last review of the run before its entry exists and does not list its label as blocking. Otherwise it
  refuses, naming the label, until a decision of R3 on that label follows the decline. It refuses while a decision of R3
  `to be fixed` has no review after it, as it does for a proposed decline. Its other checks are unchanged, among them
  that every proposed decline, of a blocking finding or not, has the human's decision
- R6: The orchestrator stops for a step whose outcome holds `declines`, as it does today, and a decline of R1 stops
  nothing. The kit's default definition, this project's definition and the example definition of the orchestrator's
  documentation leave to the implementer's role file how a finding it disagrees with is answered, and do not tell it to
  propose declining every such finding
- R7: The process's rule for setting a unit to `implemented`, the role files of the implementer, the reviewer and the
  review-merger, the description of `complete` and the documented contracts agree with R1 to R6, the contracts holding
  the two forms of R1 and R3 with their tests
- R8: In a step of the orchestrator, the implementer's outcome holds one item in `afterwards` for each decline of R1
  it made in that step, naming the finding's label, so that the end report of the run names the declines the human may
  want to decide (was BTR1)

## Decisions

- The usage this unit supports: the kit's ordinary implementation and review of a unit, by hand or orchestrated, in
  any harness, on the unit's branch or a variant's, with one reviewer or several whose reviews are merged. The
  implementer is trusted to follow its role file. `complete` checks the forms and which findings blocked, not the merits
  of a reason. The unit defends against nothing and claims no safety
- Whether a finding blocks is read from the `Blocking findings:` sentence of the review's record entry, the one source
  `complete` already reads, and not from a findings file or any other judgement
- `complete` judges a decline against the last review before its entry, since the label is that review's and the
  review after it no longer lists a finding it settled. Without that check, an implementer that declined a blocking
  finding and a reviewer that took the decline as settled would let a unit be set to `implemented` with no human
  decision, which is the case the human wants still refused
- A finding gets one answer without the human in a run. A decline the next review rejects, with evidence, goes to the
  human as a proposed decline or is fixed, and is not declined again. Declining again would let the two roles circle
  over one finding until the rounds run out
- The decline opens with its own words, `declined`, and not with those of a proposed decline, so that the record says
  what happened and the command tells the two apart. For the same reason the human's decision on it opens
  ``decided the decline of `<label>`: `` and not with the decision on a proposed decline, which would name a proposal
  that was never made. The two outcomes, `declined` and `to be fixed`, are those of the existing decision. Rejected:
  reusing the existing decision form for both kinds, which is shorter to parse and misleading to read
- The orchestrator's code and the prompt it adds to a step do not change: the decline of R1 is simply not one of
  `declines`. A model that lists it there anyway stops the run, which the human sees and resumes. Recorded as a
  limitation
- A reviewer leaves a decline of R1 whose reason holds on the evidence of the review, also where the human would have
  decided the finding to be fixed. In the trial both reviewers left two of the three findings that the human had once
  decided to be fixed against the implementer's reason, and so the trial failed its first pass mark as it was set. No
  reviewer can tell such a reason from one the human would follow, and a text that had it report these again would
  have it report again what the human declined. Recorded as a limitation, which the human accepted with the outcome of
  the trial: the decline stays open to the human by R3, and R8 names it in the end report of the run. The sentence of
  R8 was added to the implementer's role file after the trial, which did not try it
- A decision `to be fixed` that comes after a review took the decline as settled, so that the last review lists the
  finding no more, is not covered by the role files. The human then names the finding and the file of the review that
  reported it when asking for the fix, and asks the reviewer to verify it. `complete` still refuses until a review
  follows the decision, and does not check that this review looked at the fix. Recorded as a limitation, which the human
  accepted: the case is rare and easily handled when it arises, while text for it in three role files is paid for at
  every reading. `COMMANDS.md` says what to do, where the human reads the form of the decision
- The change check reads no decline of either kind today, neither proposed nor decided, and refuses none. It stays so:
  `complete` is where the decisions are checked. Making the change check refuse as well is item 2 of "Beyond the
  request"
- How this unit fits unit 0207, which supersedes 0194 and lets the implementer dispute a blocking finding, with its
  reasons put to the reviewer. It is built and not merged: its trial in `agentrite-evals` passed one of its three pass
  marks, and the human left it open. The two act on separate findings: 0207 on those that block, and this unit on those
  that do not. Neither needs the other, and this unit is built on the default branch without it. What follows holds
  where 0207 is merged after all:
    * Where 0207 is built, a dispute is one more answer to a blocking finding beside the two R2 names, except for a
      finding declined under R1 that a later review reports again as blocking. That one has had its answer without the
      human, and is fixed or proposed for declining as R2 says
    * A disputed finding that the reviewer reports again as not blocking may be declined under R1, since the last review
      no longer lists it as blocking. A dispute is none of the cases R2 excludes
    * Both units change the implementer's answer to a finding it disagrees with and the prompt of the definitions, and
      whichever is merged second keeps one text that meets both
  Rejected: one form for both, since a decline of R1 settles a finding at once and a dispute leaves it open for the
  reviewer to decide
- The blocking judge of unit 0203 is a shadow: its verdicts are in files of its own that no role reads, and a demotion
  changes no review's `Blocking findings:` sentence. A demoted finding therefore stays blocking for this unit, and the
  implementer cannot decline it alone. A later unit that lets the judge decide would let a finding a reviewer judged
  blocking be left with no human at all, by the judge's demotion and the implementer's decline. That unit states
  whether a demotion makes a finding open to the decline of R1. This unit makes no provision for it
- The human sets the unit to `implemented` and merges it only once a trial in `agentrite-evals` has passed. Most of
  the unit is code that the suite tests, and a decline that no longer stops a run helps without any role judging
  differently. Three things rest on how a role behaves, and are what the trial tries: that the implementer does not
  decline alone what was worth its fix, now that a decline stops nothing, that a reviewer leaves a finding whose
  decline answers it and reports again one whose decline does not, and what taking the instruction to propose declining
  out of the prompt of the definitions does, as R6 asks. In the trial of 0207 the implementer's proposed declines of
  blocking findings went from 40 of 85 answers to 16. Its
  branch changed the role file and that prompt together, so the trial did not tell the effect of one from the other:
    * The cases and the pass marks are set before the text of the role files is written, so that the text is not fitted
      to them, and are run first with the role files and the prompt from before the unit. The human confirms this by an
      entry in the record, and the work on the role files waits for that entry
    * The text of the role files and the prompt of the definitions are the first work on the unit's branch, written by a
      session that has not read the cases. The trial runs on that text, and the rest of the work, the code and the
      documents, waits until the human has recorded in the record that it passed. A trial that fails then costs that
      text and not a built unit: 0207 was built and reviewed before its trial failed. The plan is written as for any
      unit, and puts that text first
    * The cases are findings of past reviews that did not block: some that the human declined, and some that were fixed
      and were worth the fix. For each, a decline whose reason does not answer the finding is written and
      fixed before any run, and for those the human declined also one whose reason answers it. A finding that was worth
      the fix has no reason that answers it
    * The trial runs the same cases with the role files and the prompt from before the unit and with those of its
      branch, each case several times, and with the role files of the branch under the prompt as it was, so that the
      effect of the prompt is told from that of the role files
    * A finding worth its fix that the implementer declines alone, and that the reviewer then leaves although the reason
      does not answer it, weighs heaviest. A reviewer that reports again a finding whose decline answers it fails too,
      since a repeat that ends on no findings then runs out of rounds
    * It tries single answers, and does not show that whole runs stop less often
  This is a condition on the order of the work and on the human's step, and not a requirement: no finding of a review
  rests on the trial or on its absence. The record gets the totals alone

## Non-goals

- Declining a blocking finding without the human, or changing the two grounds on which a finding blocks
- The findings of a spec review, which the specifier and the human settle as before
- A judge's verdict as a ground for anything this unit allows
- The documents of 0207

## Beyond the request

1. BTR1: taken, now R8
2. The change check refusing an implemented unit whose record holds a decline of R1 of a blocking finding, or a
   proposed decline, without the human's decision. It costs the record's parsing in the change check, and its tests.
   Without it, only `complete --force` or a status edited by hand sets such a unit to `implemented`, both of them the
   human's choice
3. The listing of `npx agentrite units <number>` naming the declines of R1 the human has not decided. It costs code,
   tests and a line of the command's description. Without it, the human reads them in `record.md`
