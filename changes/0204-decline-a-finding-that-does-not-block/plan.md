# The implementer declines a finding that does not block

## Approach

The work is in two parts with a stop between them, as the spec's decision on the trial sets the order.

**Part 1** is the text of the three role files and the prompt of the definitions, with the tests that pin that prompt.
Nothing else changes in it: no code, no `process.md`, no `CONTRACTS.md`, and of `ORCHESTRATOR.md` only the example
definition, which a test holds equal to `orchestrator.json`. Whoever writes it has not read the cases of the trial and
opens nothing of `agentrite-evals`.

**The stop** is a task of its own. The trial runs on the last commit of part 1, and part 2 begins only once an entry of
`[human]` in `record.md` says that it passed. In a step of the orchestrator the implementer ends there with
`needs-human`, so that no reviewer runs on half a unit, and a resume goes on from the task. The implementer never writes
that entry on its own judgement.

**Part 2** is the code of `complete` with its tests, then `process.md` and the documents.

These points of the tree shape the work:

- The prompt becomes `From round 2, this definition accepts review findings you agree with.` The second sentence,
  `Propose declining others.`, goes and nothing takes its place, since the role file says how a finding the implementer
  disagrees with is answered
- The tests that look for the prompt with `includes` pass on the old prompt too, since the new one is its beginning. The
  test of this repository's definition therefore also asserts that `Propose declining` is gone
- The roles of this repository's own runs come from `node_modules/agentrite`, the installed release. Neither it nor
  `agentrite.json` changes, so the new answer is in use here only once a release holds it. Until then the installed role
  file has every finding disagreed with proposed, also under the shorter prompt
- `complete` reads the run's entries in their order. `lastReview` throws where a run has no usable review, so the review
  before a decline needs a lookup of its own, which shares with `lastReview` what counts as a review of the run
- A review before the decline that is not of the form `reviewForm` reads does not show that the label did not block, so
  the decline is refused as if there were no review
- `agentrite log` puts the variant's phrase in every entry on a variant's branch, a human's too, and needs no change.
  Neither do `scripts/agentrite-orchestrate.mjs`, `scripts/agentrite-outcome.mjs` and `scripts/check-changes.mjs`

## Files

Part 1:

- `roles/implementer.md`, `roles/reviewer.md`, `roles/review-merger.md`: the decline, the human's decision on it, and
  how a later review takes both
- `orchestrator.json`, `orchestrator.project.json`, `ORCHESTRATOR.md`: the prompt of the implementer's step
- `tests/orchestrate-helpers.mjs`, `tests/agentrite-definition.test.mjs`, `tests/package-documents.test.mjs`,
  `tests/repository-own-files.test.mjs`: the prompt they expect

Part 2:

- `scripts/agentrite-log-forms.mjs`: the two forms
- `scripts/agentrite-complete.mjs`: the refusal, and the decisions to fix of both forms
- `scripts/agentrite.mjs`: the comments of `complete` and `reviewedCommit` that say what is checked
- `tests/agentrite-log-forms.test.mjs`, `tests/agentrite-complete.test.mjs`, `tests/contracts.test.mjs`
- `process.md`, `CONTRACTS.md`, `COMMANDS.md`, `ORCHESTRATOR.md`

## Tasks

### Part 1: the text the trial runs on

- [x] In the four test files of part 1, expect the new prompt, and in the test of `orchestrator.project.json` in
  `tests/repository-own-files.test.mjs` also assert that no call holds `Propose declining`. See the tests of the three
  definitions fail (R6)
- [x] Change the prompt in `orchestrator.json`, `orchestrator.project.json` and the example of `ORCHESTRATOR.md` (R6)
- [x] In "Review findings" of `roles/implementer.md`, split the answer to a finding the implementer disagrees with. A
  finding that the `Blocking findings:` sentence of the last review's entry does not list may be declined without the
  human, in one entry for each, with the opening of R1 and the reason, and with an example entry in a `markdown` block.
  Say that such a decline is not among the `declines` of the outcome, needs no decision and does not stop the run (R1)
- [x] There, name the three findings that are not open to it, as R2 gives them, and that each of these and every
  blocking finding is fixed or proposed for declining as today, a decided one being handled as the decision says. Keep
  the form of the proposed decline and its example as they are (R2)
- [x] There, give the human's decision on such a decline, with the opening of R3 and an example entry, written by an
  agent only for a decision of the human, as for the existing one. Say what each outcome asks of the implementer:
  `to be fixed` is applied under its label, from the file of the review that reported it when the last review lists it
  no more, and `declined` asks nothing. Make the two places that tie labels to the last review of the run, the first
  bullet of the section and the bullet on the regression run, allow for that finding (R3)
- [x] In `roles/reviewer.md`, change the sentence of "Reporting" that says the implementer proposes declining the
  others, and the bullet of "Re-reviewing a unit" on verifying the findings of the last review. The rule holds in a
  delta and in a full review, and for every decline of the run and not only of a finding the last review lists (R3, R4):
    - a finding the implementer declined under R1 is settled, and is not reported under its label or as a new finding
    - one the human decided `declined` is never reported again, whatever the evidence
    - one the human decided `to be fixed` is verified as a finding of the last review is, also when that review does not
      list it, and is reported again without evidence until its fix is seen
    - one the human has not decided is reported again only with evidence that the decline's reason does not answer,
      which the finding names
    - a finding reported again keeps its label, with whether it blocks
- [x] In "How you merge" of `roles/review-merger.md`, mark a finding declined under R1 as settled when no source review
  reports it again and the human has not decided it `to be fixed`, and as settled when the human decided it `declined`.
  Count a finding decided `to be fixed` among those to mark, also when the review before does not list it: it is
  corrected or open by the existing rule. Let a finding reported again by a label of an earlier review of the run than
  the last keep that label (R3, R4)
- [x] Read the three files together against R1 to R4 and against "Instruction files" of `standards.md`. Each rule is
  said once, in the file of the role that follows it, and the reviewer and the merger point to the implementer's file
  for the forms. Check the reworded text against the units that wrote it, found by `git log -S`, and name them in
  `record.md`, as `standards.project.md` asks. Keep the phrases of these files that `tests/contracts.test.mjs` matches
  on one line (R7)
- [x] Run `npm test` and log the result with the commit the trial is to run on

### The stop for the trial

- [x] Find in `## Log` an entry of `[human]` that says the trial in `agentrite-evals` passed on the text of part 1.
  Without one, stop, and ask the human to run the trial on the commit logged above and to have its outcome recorded, in
  totals alone. When the entry says that the trial failed, stop too, since what follows is the human's decision. When
  the text of the role files or the prompt has changed since the commit the entry names, ask whether the trial still
  holds

### Part 2: the code and the documents

- [x] In "Review findings" of `roles/implementer.md`, say that in a step of the orchestrator the outcome holds one item
  in `afterwards` for each decline of R1 made in that step, naming its label (R8)
- [x] Without a change of behavior, prepare the shared pieces: in `scripts/agentrite-complete.mjs`, take out of
  `lastReview` whether an entry is a review of the run that is not a source review, and in
  `scripts/agentrite-log-forms.mjs`, take out of `declineDecision` the reading of a label and a decision by a pattern.
  The existing tests pass unchanged (R5)
- [x] In `tests/agentrite-log-forms.test.mjs`, test the two new readers. `implementerDecline(text)` gives the label of
  ``declined `S2`, which does not block: a reason``, and `null` for a proposed decline, for a text without
  `, which does not block:` and for one with no space or end after the colon. `implementerDeclineDecision(entry)` gives
  the label and the decision, on one line and wrapped, on the unit's branch and with a variant, and `null` for an agent,
  for an entry with a role, for another word, for a word that only starts with one of the two, and for the decision on a
  proposed decline. `proposedDecline` and `declineDecision` give `null` for the new forms (R1, R3)
- [x] In `tests/agentrite-complete.test.mjs`, test `decisionsRefusal` for a decline of R1, on the unit's branch and on a
  variant's (R5):
    - passes when the review before it does not list the label, with the decline after the last review and with a review
      after it
    - refuses, naming the label, when the review before it lists the label as blocking and a later review lists nothing,
      when no review of the run stands before it, when only a source review or a review of another run does, and when
      the review before it is not of the form
    - judges by the review directly before the decline, and not by an older one or by the last of the run
    - each refused case passes once a decision of R3 on the label follows, and still refuses for a decision before the
      decline, on another label, of another run, or in the form for a proposed decline
    - refuses a decision of R3 `to be fixed` after the last review, for a decline that was allowed too, and passes it
      with a review after it
    - a proposed decline of a finding that does not block still needs its decision, and a decision of R3 does not settle
      it
- [x] There, add to the runs of the command itself a unit completed with a decline of R1 and no decision, on the unit's
  branch and on a variant's, and to `REFUSALS` a decline of a blocking finding that the next review no longer lists, and
  a decision of R3 `to be fixed` after the last review (R5)
- [x] In `tests/contracts.test.mjs`, add `C36` for the implementer's decline and `C37` for the human's decision on it.
  Each reads its example from `roles/implementer.md` with the reader of the form and pins what `decisionsRefusal` does
  with it: a decline of a label that the review before lists as blocking holds the unit back, one it does not list does
  not, and an entry that is not of `[human]` is no decision (R7)
- [x] Fill in `implementerDecline` and `implementerDeclineDecision` in `scripts/agentrite-log-forms.mjs`, stubs until
  here, the second reading
  only an entry of `human` with no role. `declineDecision` keeps what it accepts today (R1, R3)
- [x] In `decisionsRefusal`, after the proposed declines with no decision and before the decisions to fix, refuse the
  declines of R1 that need a decision and have none, naming each label once:
  `the review before the decline of S2 does not show that it does not block, and the human decides it`, with a plural
  for several labels.
  Take the decisions to fix after the last review from both forms, with the message as it is. Bring the comments of
  `decisionsRefusal`, and of `complete` and `reviewedCommit` in `scripts/agentrite.mjs`, up to date (R5)
- [x] In `process.md`, add to the rule for `implemented` that a decline of the implementer without the human is of a
  finding that the last review before it did not list as blocking, or has the human's decision. Let the bullet on
  decisions to be fixed, the sentence that names the forms the role files give, and the sentence on what names the
  variant cover both kinds of decline and decision (R7)
- [x] In `CONTRACTS.md`, add the entries `C36` and `C37` at the end, each with every field the others have. Bring C6 in
  line, which says that every finding disagreed with is proposed, and C2, C7, C8, C9 and C34 where they name declines,
  what settles a finding or the labels of the last review. Bring the line numbers under "Stated at" that the unit moved
  up to date in every entry (R7)
- [x] In "agentrite complete" of `COMMANDS.md`, give the two forms with an example each, change the count of the forms
  read from five to seven, say that a decline not of the form is not seen, add the new refusal at its place in the list,
  let the last refusal cover both decisions, and let the text on `--force` cover the declines of both kinds (R5, R7)
- [x] In "How a run ends" of `ORCHESTRATOR.md`, say that a finding the implementer declines without the human, as its
  role file allows, is not among `declines` and stops no run (R6)

### Part 3: the length of the instructions

- [x] In the text this unit added or reworded in `process.md`, `roles/implementer.md`, `roles/reviewer.md` and
  `roles/review-merger.md`, take out what is said twice or in more words than its meaning needs. The forms of the
  entries and their examples stay, and so does every sentence whose shortening would lose meaning, a condition or
  strength. Check the change against R1 to R8 and the units that wrote the text, and bring the line numbers under
  "Stated at" of `CONTRACTS.md` that it shifts up to date (R7)

The spec's correction of R3 and R4 during this part takes the later decision `to be fixed`, on a finding the last review
lists no more, out of the role files. The tasks of part 1 that put it there no longer hold for it.

- [x] Take the text for that decision out of `roles/implementer.md`, `roles/reviewer.md`, `roles/review-merger.md` and
  C34 of `CONTRACTS.md`, and say in "agentrite complete" of `COMMANDS.md` what the human does with it (R3, R4)
- [x] In `roles/implementer.md`, give the human's decision on both kinds of decline in one bullet with one example. The
  contract test of C37 takes the opening from the role file's text, as that of C4 does, in place of the example, with
  its assertions unchanged (R3, R7)

## Verification

- [x] Each clause of R1 to R4 is found in the role file of the role it binds, read beside the spec, and the three role
  files, `process.md`, `CONTRACTS.md` and `COMMANDS.md` give the two forms alike
- [x] `grep -rn "Propose declining"` finds nothing outside `changes/`, `node_modules/` and the assertion that it is gone
- [x] `git diff --name-only` against the default branch lists, besides the unit's documents, the files of "Files" and
  nothing else, and at the last commit of part 1 only those of part 1
- [x] `npx agentrite wrap` was run on the Markdown files of each commit before it, and no line but a table row is longer
  than 120 characters
- [x] `npm test` and `npm run check-changes` pass on the final tree

## Commit Points

- [x] `feature-0204 Expect the prompt that leaves declining to the role file`: the four test files of part 1, where only
  the tests that expect the new prompt fail
- [x] `feature-0204 Let the implementer decline a finding that does not block`: the role files, the definitions and the
  example, with all tests passing. The trial runs on this text
- [x] `feature-0204 Name the declines without the human in the end report`: the role file, for R8
- [x] `feature-0204 Share the reading of reviews and decisions`: the refactoring, with no test changed
- [x] `feature-0204 Test the declines without the human in complete`: the three test files of part 2, and the two
  readers as stubs that give `null`, so that the files load and only the new tests fail
- [x] `feature-0204 Check the declines without the human in complete`: the scripts
- [x] `feature-0204 Describe the declines without the human`: `process.md`, `CONTRACTS.md`, `COMMANDS.md` and
  `ORCHESTRATOR.md`
- [x] `feature-0204 Shorten the instructions on declines`: the four instruction files and `CONTRACTS.md`
- [x] `feature-0204 Read the opening of the decision on a decline from the text in its contract test`: the test alone
- [x] `feature-0204 Take the rare case and the second example out of the role files`: the role files, `CONTRACTS.md` and
  `COMMANDS.md`
