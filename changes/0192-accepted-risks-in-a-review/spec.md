# 0192 Agent-accepted risks in a review

## Context

The human wants fewer findings and fixes for contrived failures without losing legitimate findings. Where the cost of
meeting a requirement is out of proportion to the harm it prevents, the human wants the choice of revising it before the
work is done.

A reviewer can show that a failure is possible without showing how anyone using the unit would meet it. Even a finding
that does not block costs another round in a repeat until `no-findings`. The implementer either fixes it or proposes
declining it, which stops the run for the human.

In 0186 one reviewer judged a case outside the stated usage and reported it as a finding anyway. The merger put it
together with two cases that needed fixing. The implementer fixed those two, and the run stopped for the human to
decline the third. In 0179 an attempt to support an unusual branch name replaced a single git command with a hand-built
clone. The next review found problems with that clone, among them that a failed start could remove another run's clone.
The human chose to record the limitation and go back to the single command.

## Requirements

- R1: The process gives the reviewer and the implementer one test for a failure scenario. Who or what could bring it
  about, in what supported use or under what stated threat, and with what consequence and cost of recovery? A
  reproduction shows what happens, not how the preconditions come about. A credible route needs no past occurrence. An
  input a tool accepts is not by itself evidence that a user or producer of the unit would supply it.
- R2: An **agent-accepted risk** needs no human decision. It qualifies only when it takes contrived conditions with no
  credible route in that usage or threat model, its consequences are minor and readily recoverable, and leaving it alone
  breaks no applicable requirement, process rule or standard. A harmless possibility with nothing useful to tell the
  reader is omitted. Rarity, difficulty of a fix and absence of a reproduction do not by themselves qualify a case.
  Neither role may narrow the approved usage, waive an explicit guarantee or override a human decision. Where the
  boundary is genuinely in doubt, the ordinary finding and decision rules apply.
- R3: For a finding about a failure the reviewer gives the conditions and consequence, and says how the conditions arise
  in practice or what makes the case matter despite its remoteness. A broad requirement is read under the stated usage
  and threat model. This test holds afresh for a more exotic variation after a fix. An agent-accepted risk is reported
  once as a note, with the conditions, consequence and reason for leaving it alone. It has no finding label, asks for no
  work or decision and appears in neither `findings` nor `declines`. As with other notes it is in the response and saved
  review, and a source note stays a note through merging.
- R4: The process makes one exception to keeping the review out of the record. The reviewer who ends the round, or the
  review-merger for a merged round, records a short account of each new agent-accepted risk in the existing review
  entry, even when no implementer follows. Source reviewers leave it to the merger. Where another source reports the
  same case as an open finding, the note does not settle it and the merger records no acceptance of it. The merger
  judges no case, drops no finding and keeps the blocking judgement of any source that reports it open.
- R5: Before taking up a finding the implementer applies R1 and R2 independently, including to a case labelled blocking.
  For a qualifying case the implementer logs the finding's label, the case and the reasoning of R3 as an agent-accepted
  risk, without a fix, a proposed decline or a request to the human. This does not clear a blocking review entry. If a
  later review of the run rejects that acceptance under R7 and reports the case again, the implementer must fix it or
  propose declining it and may not accept it again in that run. A proposal already made still needs the human's
  decision. In a finding with several cases the outcome of each is explicit and acceptance of one settles no other.
- R6: Before adding machinery out of proportion to the failure, especially when a fix has brought a still rarer case,
  the implementer weighs the harm avoided against the cost and new failure modes of the fix. Where meeting the approved
  requirement would take such a change, the implementer puts the trade-off and a cheaper limitation to the human and
  specifier before building it. The reviewer still reports the broken requirement as blocking and may recommend that
  limitation. Only the human can agree to change the promise. Other findings are fixed or proposed for declining as
  before.
- R7: Each later review, full or delta, accounts by label for every finding of the last review of its run. The reviewer
  checks an implementer's acceptance against R1 and R2. Where justified the case is settled as an agent-accepted risk,
  not claimed fixed. Where unjustified the reviewer gives the contrary evidence or applicable rule and reports the
  finding again with its label and whether it blocks. A settled risk is not raised or logged again without new evidence
  that changes the judgement. A label stays open for any outstanding case. The merger closes a previous finding on these
  grounds only when every source accounts for it as settled or corrected and none reports it open. The existing rules
  for human decisions, labels, variants and the list of open blockers still apply.
- R8: The kit's default orchestrator definition, this project's definition and the documented example leave the handling
  of agent-accepted risks to the roles. From round two the definition still accepts findings the implementer agrees
  with, without attributing that acceptance to the human. Tests of the definitions and example cover the revised prompt.
  The documented contracts for review entries, declines and accounting for earlier findings agree with the roles.

## Decisions

- The supported usage is the kit's ordinary implementation and review of a unit, by hand or orchestrated, in any
  harness, on the unit's branch or a variant's, with a single reviewer or several. For a task the approved description
  in its record gives the scope. The test is about failure scenarios, not a filter on evidence of missing work,
  incorrect documentation, gaps in promised tests or broken standards.
- Two different costs matter. A contrived case with negligible harm can be left alone. A rare but credible failure that
  can lose work or leave a command waiting indefinitely merits a finding. A case explicitly covered by the spec may
  instead show that the promise costs more than it is worth. In 0165 the whole-line guarantee was real. After three
  rounds of increasingly complicated recovery the human changed the requirement. R6 brings that choice forward rather
  than letting an agent make it.
- R3 and R4 extend the note of 0169. A note alone would disappear with the ignored review files. A brief account of the
  risk in the round's one concluding entry keeps the reason with the unit. The term "agent-accepted risk" distinguishes
  this judgement from a security risk accepted by the human. Recording it grants no waiver of a requirement, process
  rule or standard. Other notes and the rules on what is never a note are unchanged.
- R5 and R7 extend the outcomes of 0117 and 0125. A reviewer can misclassify a case, so an implementer needs a way to
  push back without stopping the run. Allowing the implementer to repeat a rejected acceptance could exhaust the
  remaining rounds over the same disagreement. Only a later review can remove a blocker from the last review. A
  non-blocking finding alone would still consume rounds, and letting the merger choose between reviewers would lose
  independent findings.
- The runtime cost of omitting R8 is that the prompt still directs the implementer to propose declining all other
  findings, stopping the run even when the roles say to record a risk. Projects with their own prompts decide whether to
  adopt the wording.
- This is a feature: it adds a way to account for a case. The instructions and the agreements between roles are what can
  be checked in this unit. Judgement varies between runs. Comparing it on historical cases is separate from
  implementing, reviewing and releasing the unit.

## Non-goals

- Changing the two grounds for blocking, the commands, the forms read by code, the step outcome schema or when the
  orchestrator stops
- Changing the spec-reviewer, security reviewer, reviewer selection or the number of rounds
- A risk register, a scoring tool or an eval in the kit

## Beyond the request

None.
