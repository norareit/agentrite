# No guard for a failure that nobody named

## Context

Units gain code for failures that nobody asked to be guarded against. It starts in the spec, with a requirement worded
so widely that it covers every failure imaginable, and it grows in the plan, where a mechanism is designed for such a
failure without anyone finding out whether the work needs it.

It happened in unit 0001 of another project on the kit, a small command that starts another program, asks it one
question and exits. The usage its spec supported was one person on one machine:

* The spec required that no process is left running whatever the outcome, and an answer within 30 seconds of the start
  of the command. Neither wording named a failure, so both covered all of them
* For the first, the planner designed a process group, a kill of that group and the handling of three signals, about
  30 of the 400 lines of source, with tests besides. It had tried that the mechanism works, and not whether it was
  needed. The started program turned out to exit by itself within 29 ms once its input closes
* For the second, the reviewer returned a blocking finding on a settings file whose read never ends. The implementer
  proposed to decline it, which stopped the run for the human
* The human then corrected the spec by hand, and the extra code was to be removed. The spec review had flagged neither
  wording

What goes wrong at runtime without this unit is that: a specifier writes the absolute, a planner builds for it, a
reviewer blocks by it, and the human pays for code and a stopped run that the supported usage never needed.

## Requirements

- R1: `roles/specifier.md` says, once, that a requirement worded as an absolute, as "always", "never" or "whatever the
  outcome", names the failures it covers, and that a failure it does not name is outside the usage the unit supports
- R2: `roles/planner.md` says, once, that before the planner plans a mechanism that serves only a failure case, it
  tries or checks what happens without that mechanism, and that where the requirement holds without it, under the usage
  the spec supports, it plans the work without it
- R3: The same text says that the planner then logs in `record.md`, as a decision, which failure is left unguarded and
  why, naming what it tried or checked
- R4: The same text says that this decision is the planner's own: it is none of the cases in which the planner stops
  and the unit goes back to the specifier and the human, and it asks nothing of the human
- R5: The same text says that the planner leaves unguarded no failure that the spec names, and none that a claim of
  the spec to be safe, isolated or secure covers
- R6: The texts of R1 to R5 are added sentences. The unit rewords and removes no sentence that `roles/specifier.md`
  and `roles/planner.md` hold, and the two files together gain at most 150 words
- R7: The unit changes no other file that an agent loads as an instruction: not `process.md`, `standards.md`, another
  file under `roles/` or `extra-roles/`, nor a template under `templates/`
- R8: The unit adds no command, no option, no status, no form of a record entry and no check of a script. The entry of
  R3 is free text that no command reads

## Decisions

- The usage this unit supports: an agent that takes on the specifier's or the planner's role under the kit's own role
  files, in any harness, by hand or in a step of the orchestrator, on a unit whose spec is written after the release
  that ships this unit. A project that replaced either role file by one of its own is outside it. So is a spec approved
  before that release: its absolutes were written without R1, a planner and a reviewer will read them by R1 all the
  same, and a failure such a spec meant to cover without naming it is then covered only if the human names it in a
  correction of that spec. Recorded as a limitation. In this repository it concerns the units that are approved and not
  yet planned when the release is installed
- The unit is a feature and not a task, since where each rule goes, what the planner does when it cannot check, and
  whether the reviewer's file changes are decisions
- R1 goes in the specifier's file and R2 to R5 in the planner's, and neither in `process.md`. Every session pays for
  the words of `process.md`, and the two rules are each applied by one role. The two roles that judge by them read them
  where they are: the reviewer reads the role files of the specifier and the planner as what the work is judged
  against, and the spec reviewer reads the specifier's
- The second sentence of R1 is what stops the reviewer's blocking finding of the incident. The first blocking case of
  `process.md` holds a requirement false only under the usage the spec supports. With R1 a failure the absolute does
  not name is outside that usage, so the requirement is not false by it. An absolute that names no failure at all
  therefore holds for the ordinary course of the work and for what the rest of the spec describes, and for nothing
  more
- The reviewer's and the implementer's role files stay as they are. `process.md` was read for whether it is enough,
  and it is:
    * What the planner leaves unguarded by R2 is, by R5, never a failure the spec names or a claim covers. It fails
      only outside the supported usage, which the first blocking case says is not a false requirement. The second case
      takes a broken rule, and with R2 the planner followed one
    * `process.md` says that a limitation recorded as a decision does not block, in `spec.md` or `record.md`, whoever
      recorded it. `roles/reviewer.md` has the reviewer report it once as a residual risk and leave it
    * Where the planner was wrong, and the requirement is false under the supported usage without the mechanism, the
      reviewer reports that fact, which `roles/reviewer.md` already admits as new information on a recorded decision,
      and it blocks by the first case. This is wanted: it is what keeps R2 from excusing the skipping of something
      that was asked for
    * The implementer follows the plan and keeps the unit's scope, so it builds no mechanism the plan left out
- `roles/reviewer.md` says of a limitation recorded as a decision that it was put to the human and answered. For a
  decision of R3 that is not so until the human reads the record. The sentence is left as it is, since nothing blocks
  or stops by it, and rewording it is BTR2
- R5 is the boundary the human set as the most important one. It is on what is left unguarded, not on how a failure is
  met. Where trying shows that the simple version meets the requirement for a failure the spec names, the planner
  plans the simple version, nothing is left unguarded, and the plan's tests show the requirement holding for that
  failure as for any other
- Where the planner cannot establish that the requirement holds without the mechanism, the condition of R2 is not met
  and it plans the mechanism. Rejected: planning the simple version unchecked, which would trade a requirement for a
  guess, and stopping for the human, which R4 rules out. The role file does not spell this out, since it is what R2
  says when its condition fails
- The human overrules a decision of R3 by having the failure named in the spec. In a run of the orchestrator the plan
  is followed by the implementation without a stop, so the human may read the decision only after the unit is built.
  Accepted, since R4 asks for no stop: what was left unguarded is outside the supported usage, and naming it afterwards
  is a correction of the spec or a new unit
- R6 allows only additions, so that the rule of this repository on rewording text of an instruction file, with its
  check of the commits that wrote the text, does not come into play. The bound of 150 words makes "a few sentences"
  checkable: R1 takes about 40 words and R2 to R5 about 100
- No reference document changes. `README.md` describes the planner by its input and output, which stay the same, and
  no document describes how a planner weighs a mechanism
- Units 0192 and 0194, approved and draft, work on the same waste further down: on what a reviewer reports and what an
  implementer does with a finding. This unit works before the plan exists, depends on neither and changes no text
  either of them changes
- Three statements of this spec rest on reasoning about how an agent reads the texts, and nobody has tested them:
    * That a reviewer, with R1 to R5 in the role files and `process.md` as it is, does not block on a failure the
      planner recorded as left unguarded
    * That a planner with R2 to R5 tries the simple version and plans it, without stopping and without asking
    * That a planner with R5 still plans the guard for a failure the spec names, or one a claim of safety covers,
      also where the simple version looks sufficient at first sight
  `agentrite-evals` is where such a statement is tested, with the incident as the case that should improve and a spec
  that names a failure as the case that must still work. The human decides whether that comes before the approval. A
  result that contradicts a statement is settled by a revision of this spec

## Non-goals

- No rule for the implementer on a mechanism it comes to think unnecessary during the work. It follows the plan, and
  what it may put to the human on the cost of a correction is unit 0192's
- No change to how a reviewer reports, grades or blocks
- No rewriting of a spec that exists, and no removal of code from a unit that was built
- No evaluation in this repository. Experiments on the kit's instructions are kept in `agentrite-evals`
- No test in the suite of the wording of R1 to R5, beyond what the suite already checks of the role files

## Beyond the request

1. The spec reviewer reports an absolute that names no failure as a finding, by one more sentence in
   `roles/spec-reviewer.md`, under the missing decision. It costs about 20 words there and one more finding that a
   review round can return. Without it the spec reviewer may still report it, since it judges a spec against the
   specifier's file, but nothing prompts it to, and the spec review of the incident flagged neither wording. An
   absolute that passes unflagged then covers no failure it does not name, by R1, so no extra code is built. What is
   lost is the human's chance to notice before the approval that they meant a failure to be covered
2. `roles/reviewer.md` says of a recorded limitation that it was decided, by the human or by the planner under R3, in
   place of saying that it was put to the human and answered. It costs a reworded sentence in a file in scope, with the
   check of the commits that wrote it. Without it the sentence is inexact for a decision of R3, and nothing blocks or
   stops because of it
