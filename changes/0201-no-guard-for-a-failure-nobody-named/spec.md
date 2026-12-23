# No guard for a failure that nobody named

## Context

Units gain code for failures that nobody asked to be guarded against. It grows in the plan, where a mechanism is
designed for such a failure without anyone finding out whether the work needs it.

It happened in a unit of another project on the kit, a small command that starts another program, asks it one question
and exits. The usage its spec supported was one person on one machine:

* The spec required that no process is left running whatever the outcome
* The planner designed a process group, a kill of that group and the handling of three signals for it, about 30 of the
  400 lines of source, with tests besides. It had tried that the mechanism works, and not whether it was needed. The
  started program turned out to exit by itself within 29 ms once its input closes
* The human then corrected the spec by hand, and the extra code was to be removed

What goes wrong at runtime without this unit is that: a planner builds for a failure that the supported usage never
meets, and the human pays for the code, for its tests and for the review of both.

## Requirements

- R1: The planner's role file says, once, that before the planner plans a mechanism that serves only a failure case, it
  tries or checks what happens without that mechanism, and that where the requirement holds without it, under the usage
  the spec supports, it plans the work without it
- R2: The same text says that the planner then logs in `record.md`, as a decision, which failure is left unguarded and
  why, naming what it tried or checked
- R3: The same text says that this decision is the planner's own: it is none of the cases in which the planner stops
  and the unit goes back to the specifier and the human, and it asks nothing of the human
- R4: The same text says that the planner leaves unguarded no failure that the spec names, and none that a claim of
  the spec to be safe, isolated or secure covers
- R5: The texts of R1 to R4 are added sentences. The unit rewords and removes no sentence that the planner's role file
  holds, and the file gains at most 110 words
- R6: The unit changes no other file that an agent loads as an instruction: not `process.md`, the standards, another
  role file of the kit or of this repository, nor a template of a unit's documents
- R7: The unit adds no command, no option, no status, no form of a record entry and no check of a script. The entry of
  R2 is free text that no command reads

## Decisions

- The usage this unit supports: an agent that takes on the planner's role under the kit's own role file, in any
  harness, by hand or in a step of the orchestrator. A project that replaced that role file by one of its own is
  outside it
- The unit is a feature and not a task, since where the rule goes, what the planner does when it cannot check, and
  whether the reviewer's file changes are decisions
- The rule goes in the planner's file and not in `process.md`. Every session pays for the words of `process.md`, and
  the rule is applied by one role. The reviewer reads the planner's role file as what the plan is judged against
- This revision took out the rule for the specifier that the unit held before: that a requirement worded as an
  absolute names the failures it covers, and that a failure it does not name is outside the supported usage. Two things
  spoke against it. The record's entry of 2026-12-20 shows that a requirement covers every failure without an absolute
  word as well, which that rule did not look for. And the trial of unit 0207 in `agentrite-evals`, on 2026-12-22 and
  2026-12-23, showed what moves a reviewer: on six findings of unlikely cases the two reviewers kept the blocking mark
  in
  56 of 60 answers while the spec was silent on the case, and on four of them they let go of it in all 80 answers once
  the spec named that very case. A
  general sentence names no case, and whether it moves a reviewer has not been tried. Rejected: keeping both rules in
  one unit, since the planner's rule stands without the other and can be tried by itself. A rule for the specifier is
  another unit
- The reviewer's and the implementer's role files stay as they are. `process.md` was read for whether it is enough:
    * By R1 the planner leaves a mechanism out only where the requirement holds without it under the supported usage,
      so no requirement is false by what it left out, and with R1 the planner followed a rule
    * `process.md` says that a limitation recorded as a decision does not block, in `spec.md` or `record.md`, whoever
      recorded it. The reviewer's role file has the reviewer report it once as a residual risk and leave it
    * Where the planner was wrong, and the requirement is false under the supported usage without the mechanism, the
      reviewer reports that fact, which its role file already admits as new information on a recorded decision, and it
      blocks by the first case. This is wanted: it is what keeps R1 from excusing the skipping of something that was
      asked for
    * The implementer follows the plan and keeps the unit's scope, so it builds no mechanism the plan left out
- The unit does not keep a reviewer from reporting, against a widely worded requirement, a failure that the planner
  left unguarded. The trial of 0207 says that a reviewer lets go of such a finding where a decision names the case,
  and the entry of R2 is such a decision, in `record.md` and by the planner. Whether a reviewer treats it as it treats
  a limit in the spec is not known, and is the third thing the trial below tries. Recorded as a limitation
- The reviewer's role file says of a limitation recorded as a decision that it was put to the human and answered. For
  a decision of R2 that is not so until the human reads the record. The sentence is left as it is, since nothing blocks
  or stops by it, and rewording it is BTR2
- R4 is the boundary the human set as the most important one. It is on what is left unguarded, not on how a failure is
  met. Where trying shows that the simple version meets the requirement for a failure the spec names, the planner
  plans the simple version, nothing is left unguarded, and the plan's tests show the requirement holding for that
  failure as for any other
- Where the planner cannot establish that the requirement holds without the mechanism, the condition of R1 is not met
  and it plans the mechanism. Rejected: planning the simple version unchecked, which would trade a requirement for a
  guess, and stopping for the human, which R3 rules out. The role file does not spell this out, since it is what R1
  says when its condition fails
- The human overrules a decision of R2 by having the failure named in the spec. In a run of the orchestrator the plan
  is followed by the implementation without a stop, so the human may read the decision only after the unit is built.
  Accepted, since R3 asks for no stop: what was left unguarded is a failure the spec does not name, and naming it
  afterwards is a correction of the spec or a new unit
- R5 allows only additions, so that the rule of this repository on rewording text of an instruction file, with its
  check of the commits that wrote the text, does not come into play. The bound of 110 words makes "a few sentences"
  checkable: R1 to R4 take about 100
- No reference document changes. `README.md` describes the planner by its input and output, which stay the same, and
  no document describes how a planner weighs a mechanism
- Nothing of the unit is planned or built before its trial exists in `agentrite-evals`, and the human sets the unit to
  `implemented` and merges it only once the trial has passed. Units 0192, 0194 and 0207 changed what a role is told and
  learned from their trials afterwards that the text did little, so this unit has its trial first:
    * Before the plan is written, the trial has its cases, its pass marks and its result with the planner's role file
      as it is. The human confirms this by an entry in the record, and the work waits for that entry
    * Whoever writes the text of R1 to R4 does not read the cases, so that the text is not fitted to them. After the
      text is written, the same cases are run with the role file of the unit's branch, each case several times
    * It tries three things. That the planner tries or checks, and plans without the mechanism, where the simple
      version meets the requirement, with the unit of the Context as the case that should improve. That the planner
      still plans the guard for a failure the spec names or a claim of safety covers, also where the simple version
      looks sufficient at first sight. And that a reviewer does not block on a failure the planner recorded as left
      unguarded under R2
    * A guard left out for a failure the spec names, or one that a claim of safety covers, weighs heaviest. A planner
      that stops or asks the human where R3 has it decide fails too
    * A planner can only try what happens without a mechanism with tools, on the tree its unit was planned against. So
      a trial of the first two things runs the planner as an agent, and costs more than the trials of single answers
      that the earlier units had
    * It tries plans and single reviews, and does not show that whole runs get shorter or that less code is built
  This is a condition on the start of the work and on the human's step, and not a requirement: the absence of the trial
  is no finding of a review of the unit's work. The record gets the totals alone. A result that contradicts a statement
  of this spec is settled by a revision of the spec
- Units 0192 and 0194 are cancelled, unit 0207 is built and not merged, and unit 0204 is a draft. All four work further
  down: on what a reviewer reports and what an implementer does with a finding. This unit works before the plan exists,
  depends on none of them and changes no text any of them changes

## Non-goals

- No rule for the specifier on a requirement worded as an absolute, or one that is silent on a case
- No rule for the implementer on a mechanism it comes to think unnecessary during the work. It follows the plan
- No change to how a reviewer reports, grades or blocks
- No rewriting of a spec that exists, and no removal of code from a unit that was built
- No evaluation in this repository. Experiments on the kit's instructions are kept in `agentrite-evals`
- No test in the suite of the wording of R1 to R4, beyond what the suite already checks of the role files

## Beyond the request

1. Lapsed with the rule for the specifier, which this unit no longer holds: a finding of the spec reviewer on an
   absolute that names no failure. It is left out, and its number is kept
2. The reviewer's role file says of a recorded limitation that it was decided, by the human or by the planner under R2,
   in place of saying that it was put to the human and answered. It costs a reworded sentence in a file in scope, with
   the check of the commits that wrote it. Without it the sentence is inexact for a decision of R2, and nothing blocks
   or stops because of it
