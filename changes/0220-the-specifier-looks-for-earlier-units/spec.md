# The specifier looks for earlier units

## Context

Nothing in `roles/specifier.md` mentions the earlier units under `changes/`. The specifier often reads some anyway and
misses others, and a spec then contradicts or repeats a decision that an earlier unit made. The human or a spec review
finds that later, or nobody does.

A section for the role file was tried on 2026-12-29 in the repository `agentrite-evals` beside this one, in its
experiment `experiments/specifier-earlier-units/` at its commit `35c15dd`. The README there holds the cases, the marks
that were set before any trial, the results and what they leave open. Each case is a request whose final spec names an
earlier unit for a decision that bears on it, run in the tree from before that spec, and a few controls have nothing to
find. The cases are units of the kit and of other projects.

On Claude Code with `claude-opus-5-6` at effort `medium`, over 22 requests, 19 with the 22 earlier units to find and
three controls:

| Role file                         | Units named | Median calls, the two sets | Cost in USD |
|-----------------------------------|-------------|----------------------------|-------------|
| As it is at `4b517df9`            | 14 of 22    | 33 and 31                  | 23.83       |
| With the section "Earlier units"  | 19 of 22    | 25 and 24                  | 17.12       |

The section met the marks. Each case ran once under each role file, so the direction is supported, in both sets, and
the size of the difference is not measured. The human wants the section in the role file as it was tried.

## Requirements

- R1: `roles/specifier.md` holds the section below, as a section of its own directly before "Writing the spec", with
  the heading and every word and mark of it as they are here. Only where its lines break may differ

  ```markdown
  ## Earlier units

  Before writing, look once for earlier units that decided something the request touches.

  * Search the specs under `changes/` for the terms of the request and for the commands, files and options it names
  * Read "Decisions" and "Non-goals" of the specs that match, and not their records. Stop at the first few that bear on
    the request
  * Where a decision there bears on the request, name the unit in the spec: follow the decision, or record as a decision
    why this unit departs from it. A unit this one replaces is its `supersedes`
  * Where nothing matches, go on, and do not widen the search
  ```

- R2: The unit rewords, moves and removes nothing that `roles/specifier.md` holds. It changes no other file that an
  agent loads as an instruction: not `process.md`, the standards, another role file of the kit or of this repository,
  nor a template
- R3: The specifier's section of `ROLES.md` says that, before it writes a spec, the specifier looks once among the
  specs under `changes/` for earlier units whose decisions bear on the request, and that the spec names such a unit
  and follows its decision or records why it departs from it
- R4: The unit adds no command, no option, no status, no form of a record entry and no check of a script. The name of
  an earlier unit in a spec is free text that no command reads

## Decisions

- The usage this unit supports: an agent that takes on the specifier's role under the kit's own role file, in any
  harness, to write the spec of a feature or a bug in a project whose earlier units are under `changes/`. A project
  that replaced the role file by one of its own is outside it. The trial ran one harness, one model and one effort,
  with tools that only read and search, and asked for the outline of the spec and not the spec. What the section does
  elsewhere is not tried
- The unit is a feature and not a task, since where the text goes, what follows in the documents and which limitations
  are accepted are decisions
- The text is the one of the trial's candidate `c2`, word for word, and the role file it was tried in is the one of
  today: `roles/specifier.md` has not changed since `4b517df9`. No role changes its wording, in the plan, the
  implementation or the answer to a finding of a review, since any other wording is untried. A finding against the
  wording is put to the human, who decides whether it is worth a new trial
- A first wording, the trial's candidate `c1`, had the specifier read five specs at most. It was rejected: the bound
  read as a number to reach, and the specifier opened exactly five units in most of its trials, the controls among
  them. It also failed the marks, with one more unit named than the role file of today where two were asked
- What goes wrong at runtime without the text, as "The length of the kit's instructions" of `standards.project.md`
  asks before text goes into a file in scope: a spec contradicts or repeats a decision of an earlier unit, which costs
  a round of spec review or a correction after the approval where it is found, and a unit built against an earlier
  decision where it is not. The trial measured where that begins and not the spec that follows: under the role
  file of today the specifier did not name 8 of the 22 earlier units whose decisions bear on the request, and under
  the text 3. The section adds 110 words to a file that every session of the specifier
  reads, and in the trial those sessions cost less with it than without
- The text goes in the specifier's role file and not in `process.md`, as unit 0201 decides for a rule of the planner:
  every session pays for the words of `process.md`, and this rule is applied by one role
- The unit adds text and shortens or rewords none, so the check of `standards.project.md` against the commits that
  wrote a text, by `git log -S`, does not apply to it
- `ROLES.md` changes by the rule of `standards.project.md` that a unit which changes what a shipped role is given or
  produces changes it in the same unit: with the section, the specs of the earlier units are part of what the specifier
  works from. Which of the five headings of the role's section takes the sentence is left to the plan. `README.md`,
  `WORKFLOWS.md`, `COMMANDS.md` and `SETUP.md` say nothing that the section makes false and stay as they are
- `CONTRACTS.md` stays as it is. The section sets no form: no code and no other role relies on how a spec names an
  earlier unit
- No test is asked for, since the unit adds no logic. A reviewer judges R1 by comparing the role file with the text
  above. A test that holds the role file to that text is item 1 of "Beyond the request"
- A task has a record and no spec, so a search of the specs does not reach it. In the trial three of the units to find
  were such tasks, and the section named two of them where the role file of today named all three. Recorded as a
  limitation, which the human accepted. This unit does not solve it
- An earlier unit that shares no wording with the request is not found by this text either. Two of the 22 were named
  under neither role file. Recorded as a limitation, which the human accepted, and a later unit may address it
- The section speaks of naming the unit in the spec, and the trial tried requests for a spec. What the specifier does
  with it when it writes a task's record is not tried and not specified. Recorded as a limitation
- The planner gets no such text in this unit. A text for it was tried later on 2026-12-29, in a pilot of the experiment
  `experiments/planner-earlier-units/` of `agentrite-evals` at its commit `ce2cfef`, with a shell that ran `git log`
  alone, and the human stopped the trial there: the planner under the role file of today ran `git log` unasked, and in
  the one case with units to find its plan covered what those units pin as the plan under the text did

## Non-goals

- A text on earlier units for the planner, the spec-reviewer or any other role
- A command that searches the units, a richer listing by `npx agentrite units`, or keywords or a summary kept with a
  unit, as ways to reach what a search of the specs misses
- A check, by a script or by the spec-reviewer, that a spec names the earlier units it should
- Changing the specs of earlier units, or the template of a spec
- `CHANGELOG.md`, which is written when a release is made

## Beyond the request

1. A test that fails when the section "Earlier units" of `roles/specifier.md` differs from the tried text or is not
   directly before "Writing the spec". It costs a test that holds a second copy of the 110 words, to be changed with
   every later change of the section. Without it, a later unit that rewords the section is held only by the rule of
   `standards.project.md` on rewording a file in scope, whose check leads to this spec, and by its review
