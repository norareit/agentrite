# The implementer disputes a blocking finding

## Context

A blocking finding that the implementer judges unnecessary to fix leaves it two answers. It fixes the finding, which
often brings a narrower case in the next round, or it proposes to decline it, which stops the run for the human. It
cannot tell the reviewer why the finding should not block, although the reviewer is the one who decides what blocks.

The research in `research/2026-12-21-declines-and-run-outs/` covers 416 orchestrator runs of 208 units in 16 projects,
from 2026-10-22 to 2026-12-21:

* 84 units had at least one stop on a proposed decline or a repeat that ran out of rounds, and 40 of the 54 run-outs
  circled one issue
* Unlikely, contrived cases were the largest class of the 143 items labelled, with 61. The human declined 28 of them, of
  which 19 were marked blocking, and 29 were runs that ran out on blocking findings
* Of the 38 blocking proposed declines the human decided, 4 were decided to be fixed. Some of the findings an
  implementer argues against are therefore real

The human wants the implementer to give its reasons to the reviewer, so that the two can settle such a finding between
them, at the cost of as few words in the kit's instruction files as possible.

## Requirements

- R1: The implementer's role file says that the implementer may dispute a finding that the last review of its run lists
  as
  blocking, when it judges that the reviewer is mistaken and that neither of the two cases in which `process.md` says a
  finding blocks holds. It does so by one log entry for each such finding, whose text opens with
  ``disputed `<label>`: `` and then says why neither case holds
- R2: The same text says that a disputed finding stays open, is not among the `declines` of the step's outcome, and is
  answered by the next review. A dispute therefore stops no run and asks nothing of the human
- R3: The same text says that a finding is disputed at most once in a run, and never after its decline was proposed.
  When the review after the dispute still lists the finding as blocking, the implementer fixes it or proposes to decline
  it, as today
- R4: The reviewer's role file says that the reviewer checks the reasons of a disputed finding against the spec, the
  rule and the work. Where they show that the finding meets neither case, the reviewer withdraws it, or reports it again
  as not blocking when it is still worth a fix. Where they do not, the finding is seen corrected or reported again as
  any other finding of the last review is, and when it is reported again the findings file answers the reasons
- R5: The review-merger's role file says that a finding is no longer open when every source review says that it is
  corrected or withdrawn and none reports it again. A finding that any source review still reports as blocking stays
  blocking, as today
- R6: The record entry of a review that withdraws a finding names its label. The review-merger's entry names each
  finding that is no longer open and that at least one source review withdrew, also when another says that it is
  corrected. So `record.md` shows each finding that a reviewer dropped without a fix or a decision of the human
- R7: The kit's default definition, this project's definition and the example in `ORCHESTRATOR.md` no longer tell the
  implementer to propose declining every finding it disagrees with, and leave the answer to its role file
- R8: Of the files in scope of "The length of the kit's instructions" in `standards.project.md`, only the three role
  files of R1 to R5 change. `process.md`, the standards and the templates do not
- R9: No script of the kit changes. A test shows that `complete` refuses a unit whose last review lists a disputed
  finding as blocking, and does not refuse for the dispute once a later review no longer lists it
- R10: `CONTRACTS.md` holds the form of R1, and its entry on how a review accounts for open findings allows for a
  withdrawn one. The other documents that say how a finding is answered agree with R1 to R7

## Decisions

- The usage this unit supports: the review of a unit's implementation, by hand or orchestrated, in any harness, on the
  unit's branch or a variant's, with one reviewer or several whose reviews are merged, under the kit's own role files.
  The roles are trusted to follow them. The unit defends against nothing and claims no safety
- The reviewer decides a dispute, since it already decides what blocks. The rest follows from what exists: every
  implementer step of the supplied definitions is followed by a review, `complete` refuses while the last review lists a
  blocking finding, and the merger keeps a finding blocking while one source review does. A dispute that no review
  follows changes nothing, since the last review still lists the finding
- The one ground is that neither case of `process.md` holds. It covers the unlikely cases of the research, since a
  requirement that fails only outside the usage the spec supports is not false. Rarity or the cost of a fix is no ground
  by itself: a requirement that is false under supported usage still blocks, and only the human can give it up. This,
  and that every reviewer of a merged round must let go of the finding, is what keeps a dispute from making a real
  finding easier to drop
- A convinced reviewer may withdraw a finding, and need not keep it as one that does not block. Rejected: only lowering
  it to not blocking, which needs no change to the review-merger. The implementer would then have to answer it once
  more, and under `"until": "no-findings"` that takes another round, or a stop for the human where it proposes a decline
- One dispute for each finding in a run. A second would put the same reasons to a reviewer that has answered them, and
  spend on it the rounds that run out. After one exchange that settles nothing, the human decides with both arguments
  written down. A narrower case that a fix brings is a new finding with a label of its own, and may be disputed: that is
  where circling is cut short
- The dispute has fixed opening words so that the reviewer and the human find it in the record. No command reads them
- Rejected: the design of unit 0194, with a reference for each challenge, reviewers named in advance, answers counted
  for each reviewer, a decision form of its own for the human, challenges carried over a resume and a check of each in
  `complete`. The blocking list of the last review already holds back a finding that is not settled, so this machinery
  guards little more, and every session of the roles would pay for its words
- The role files are expected to gain about 150 words together. This is an estimate to write towards and not a limit:
  correct and clear text comes first, and a count above it is no finding and no reason to shorten text that R1 to R6
  need. Words that say nothing the requirements need are judged by the standards, as in any unit. Rejected: a limit as a
  requirement, since exceeding it would block, and the roles would then cut text to meet a number
- The unit stands without unit 0204, a draft, and the two are meant to be tried together. This unit is on blocking
  findings, and 0204 on those that do not block. A disputed finding that the reviewer reports again as not blocking is
  then open to 0204's decline. Both change the prompt of the definitions in the same way, and whichever is merged second
  keeps one text that meets both
- The human sets the unit to `implemented` and merges it only once a trial in `agentrite-evals` has passed. The trial
  runs the same cases with the role files from before the unit and with those of its branch, each case several times.
  The cases and the pass marks are set after the approval and before the role text is written, so that the text is not
  fitted to them:
    * Findings that should be let go: unlikely ones marked blocking that the human declined, or that kept a run from
      ending. Findings that should be kept: those the human decided to be fixed, and others that were clearly real
    * It measures which findings the implementer disputes, and which disputed findings the reviewer lets go, with a
      persuasive and wrong dispute written for the findings to keep. A finding to keep that is let go weighs heaviest
    * It tries single exchanges, and does not show that whole runs get shorter
  This is a condition on the human's step and not a requirement: the work of the unit can be complete and reviewed
  before the trial has run, and its absence is no finding of a review. The record gets the totals alone
- Limitations: a definition of a project's own whose prompt tells the implementer to propose declining what it disagrees
  with keeps doing so until the project changes it. A reviewer can be convinced wrongly, which R6 leaves visible. That
  the exchange shortens runs has not been tried

## Non-goals

- Changing what blocks, the round limits, or how a proposed decline is decided
- Answering a finding that does not block, which is unit 0204
- The findings of a spec review or of the security reviewer

## Beyond the request

1. An item in `afterwards` for each withdrawn finding, so that the end report of a run names it. It costs a sentence in
   two role files. Without it, the human finds the withdrawals in `record.md`
2. BTR2: taken, as the decision on the trial before the merge and not as a requirement
