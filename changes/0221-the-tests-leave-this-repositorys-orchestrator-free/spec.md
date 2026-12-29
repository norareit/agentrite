# The tests leave this repository's orchestrator free

## Context

This repository runs its own units by a definition of its own, `orchestrator.project.json`, which is configuration as
any project has it and is not in the package. Some tests of the suite hold what that definition says: that no step has
a name, that its repeat is named `review`, that `agentrite.json` names that file, and, in a run with fake harnesses, the
harness, model, effort and order of every step. So a change of a model or a step here needs a change of tests, though
nothing of the kit changed, and the tests find no fault of the kit by it.

The run with fake harnesses, "the installed release runs the units of this repository with three reviewers at once",
runs the installed release and not the working tree, so it says nothing of the code a unit changes. What the working
tree does with a group of reviewers, the review-merger, a role of the project's own and the rounds of a repeat is tested
on definitions written for those tests, in `tests/agentrite-definition.test.mjs`,
`tests/agentrite-orchestrate-group.test.mjs` and the other tests of the orchestrator.

The extension `agentrite-noar` publishes this definition as it was before its third reviewer, on `gemini-4-neon`, was
added, and with a name on each step. The test that forbids names keeps the two files from being the same, also where
their steps agree.

## Requirements

- R1: No test fails because the definition that the root's `agentrite.json` names was changed, or because
  `agentrite.json` names another, as long as the installed release accepts the definition with the roles and harnesses
  of `agentrite.json`. Names on its steps, other models, harnesses, efforts and prompts, and other steps are such
  changes
- R2: The suite no longer holds the tests "orchestrator.project.json parses and names no step", "the repeat of
  orchestrator.project.json is named review, and the definition is of the form", "the root agentrite.json names the
  definition of this repository" and "the installed release runs the units of this repository with three reviewers at
  once", nor a helper that only they used
- R3: A test still fails when the installed release refuses the definition that the root's `agentrite.json` names. It
  takes the path from `agentrite.json`, and does not hold it itself
- R4: A test still fails when the package would hold the root's `agentrite.json` or `orchestrator.project.json`
- R5: The tests of the kit's default definition, `orchestrator.json`, and of the definitions that `ORCHESTRATOR.md` and
  `WORKFLOWS.md` show are unchanged
- R6: `orchestrator.project.json`, `agentrite.json`, and the code and documents the package holds are unchanged

## Decisions

- The usage this unit supports: the suite of this repository, run by the human or by a role, on a definition that the
  human chose for this repository's own units
- The unit is a feature and not a task, since which tests go, and what stays checked, are decisions
- The run with fake harnesses goes and is not moved to the default definition. The default has one reviewer and no
  merger, and the tests of the orchestrator already run definitions with both on the working tree. Rejected: keeping it
  on a definition written for it, which would test a release that is already published
- What goes with it is the check that this repository's definition does not tell the implementer to propose declining
  every finding it disagrees with, of R6 of unit 0204. That is a rule on what the human writes in the definition, which
  the human sees when they change it
- That the installed release accepts the definition stays checked, since a definition it refuses stops the next unit
  run, and the check is one call of a command
- The tests of what the package leaves out stay, since a file shipped by mistake reaches every project
- This repository keeps its own copy of the definition and of the blocking judge, and does not install `agentrite-noar`.
  That extension names the kit as its peer, so a new major release of the kit could be taken here only after a release
  of an extension that itself waits for the kit
- This replaces the decision of unit 0198 that this repository's own definition gets no names. It may have them, and
  need not

## Non-goals

- A change of the definition, such as names on its steps
- Keeping the copies here and in `agentrite-noar` the same, by a command or a test
- The tests of this repository's role files and of the list of its roles, which hold the files of `extra-roles/` and
  not the definition
- The tests that the installed release's `refresh` leaves the root's files as they are

## Beyond the request

None
