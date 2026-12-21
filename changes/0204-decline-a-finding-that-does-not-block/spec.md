# 0204 The implementer declines a finding that does not block

## Context

A finding that does not block cannot keep a unit from being set to `implemented`. Yet the implementer answers a finding
it disagrees with in only two ways: it fixes it or proposes to decline it, and every proposed decline stops the run
until the human decides it. A finding that need not be fixed still stops the run, which in an unattended run can hold
the work for hours over a decision whose answer is obvious.

In unit 0008 of MarvinTPA, a project on the kit, the merged review had seven findings. The implementer fixed the six
blocking ones and proposed to decline S2, which did not block: a settings file that is a symbolic link whose target is
gone. Nobody uses the program that way. The run stopped for that one decision, and the human declined S2.

The human wants the implementer to decline such a finding on its own, without stopping the run, with the decline kept
visible in `record.md` and open to the human's later decision. A blocking finding stays as it is.

## Requirements

- R1: The implementer may decline, without the human, a finding of the last review of its run that the
  `Blocking findings:` sentence of that review's record entry does not list. It writes one log entry for each such
  finding, whose text opens with ``declined `<label>`, which does not block: ``, with the finding's label, and then
  gives the reason. Such a decline is not a proposed decline: it is not among the `declines` of the step's outcome,
  needs no decision of the human and does not stop the run
- R2: The decline of R1 is not open for a finding the human has decided, for one whose proposed decline awaits the
  human's decision, or for one the implementer declined before in the run and a later review reported again. Such a
  finding, and every blocking finding, is fixed or proposed for declining as before
- R3: The human may decide a decline of R1 at any time, by an entry of `[human]` with no role whose text opens with
  ``decided the decline of `<label>`: `` followed by `declined` or `to be fixed`. A decision `to be fixed` reopens the
  finding: the implementer applies it, and a review after the decision sees it, as for a proposed decline decided `to be
  fixed`. A decision `declined` keeps the finding declined, now by the human
- R4: A later review of the run treats a finding declined under R1 as settled, as it treats one the human declined,
  unless the human decided it `to be fixed` or the reviewer has evidence that the reason of the decline does not answer.
  A reviewer that reports it again names that evidence, keeps the finding's label and says whether it blocks. The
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
- The change check reads no decline of either kind today, neither proposed nor decided, and refuses none. It stays so:
  `complete` is where the decisions are checked. Making the change check refuse as well is item 2 of "Beyond the
  request"
- How this unit fits unit 0192, approved and in progress, whose agent-accepted risk names the same cost in its
  context:
    * An agent-accepted risk says that a failure is real and contrived and its harm minor, of any finding, also a
      blocking one. It clears no blocker, and the next review checks it. A decline of R1 is of a finding that does not
      block, on any ground the implementer argues, and is settled at once unless a reviewer brings evidence. For a
      finding that does not block both are open, and neither stops the run
    * 0192 forbids accepting again a risk a review rejected, and asks a fix or a proposed decline. R2 forbids a decline
      of R1 after it in the same way, so that neither route follows the other for one finding in a run
    * 0192's documents need no change. Both units change the implementer's answer to a finding it disagrees with and
      the prompt of the definitions. The text on 0192's branch already meets R6, and whichever unit is merged second
      keeps one text that meets both
- How this unit fits unit 0207, a draft that supersedes 0194 and lets the implementer dispute a blocking finding, with
  its reasons put to the reviewer. The two act on separate findings: 0207 on those that block, and this unit on those
  that do not. Neither needs the other, and they are meant to be tried together:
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

## Non-goals

- Declining a blocking finding without the human, or changing the two grounds on which a finding blocks
- The findings of a spec review, which the specifier and the human settle as before
- A judge's verdict as a ground for anything this unit allows
- The documents of 0192 and 0207

## Beyond the request

1. An item in `afterwards` of the implementer's outcome for each decline of R1, so that the end report of an
   orchestrated run names the declines the human may want to decide. It costs a sentence of the implementer's role
   file. Without it, the human finds the declines only in `record.md`, and can still decide any of them later
2. The change check refusing an implemented unit whose record holds a decline of R1 of a blocking finding, or a
   proposed decline, without the human's decision. It costs the record's parsing in the change check, and its tests.
   Without it, only `complete --force` or a status edited by hand sets such a unit to `implemented`, both of them the
   human's choice
3. The listing of `npx agentrite units <number>` naming the declines of R1 the human has not decided. It costs code,
   tests and a line of the command's description. Without it, the human reads them in `record.md`
