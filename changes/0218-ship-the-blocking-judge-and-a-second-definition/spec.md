# Ship the blocking judge and a second definition of the orchestrator

## Context

The blocking judge of units 0203 and 0214 is a role of this repository's own, in `extra-roles/`. Seven other projects of
the human run it from a copy made by hand, and no release updates a copy: the circle of unit 0214 reached none of the
five that had one until each was replaced by hand.

The same holds for the definition those projects run, this repository's `orchestrator.project.json`: two reviewers on
two models at the same time, the review-merger and the blocking judge. Each project keeps a copy, and a change of a
model or a step is made in every one.

This unit ships both. A project names the role and the definition in the installed kit, and an update of the kit brings
their changes. The kit's default definition stays as it is.

## Requirements

### The blocking judge

- R1: The package holds the blocking judge as `roles/blocking-judge.md`. `extra-roles/` no longer holds it, and keeps
  the security reviewer
- R2: The words of the role file are those it has today. Only its link to `process.md` changes, so that it leads to the
  installed kit's file from `node_modules/agentrite/roles/`, as the links of the other role files do
- R3: Where `init` writes `roles` of `agentrite.json`, and in the file `config` writes, `roles` holds the blocking judge
  after the spec-reviewer, with the path `node_modules/agentrite/roles/blocking-judge.md`
- R4: No command requires the blocking judge in `roles`: an `agentrite.json` without it is accepted as today, and no
  command but `init` and `config` writes it there

### The second definition

- R5: The package holds the definition `orchestrators/two-reviewers.json`. It runs the steps `orchestrator.project.json`
  runs today, with the same harnesses, models, efforts, prompt, rounds and `until`: the planner, and then a repeat of
  the implementer, a group of two reviewers, the review-merger and the blocking judge
- R6: A project whose `orchestrator` is `node_modules/agentrite/orchestrators/two-reviewers.json`, and whose `roles` and
  `harnesses` name what the definition uses, runs it with `npx agentrite orchestrate <unit>`. In a project `init` has
  just set up with its defaults, setting `orchestrator` is the only change to `agentrite.json` this takes
- R7: The kit's default definition stays `orchestrator.json`, unchanged and at its place, and `init` and `config` write
  it as `orchestrator` as they do today

### The documents

- R8: `ROLES.md` holds the blocking judge as an optional role, in its overview and in a section with the same headings
  as the others. It says that the verdicts and the circles are advice to the human and change nothing that blocks, where
  they are read, and that the judge writes no entry in the record
- R9: `ORCHESTRATOR.md` says which definitions the kit ships, what the second one runs, which roles and harnesses it
  needs, and how a project names it. `WORKFLOWS.md` names it in the way of several reviewers, as the definition to use
  without writing one
- R10: `SETUP.md` and `COMMANDS.md` say what R3 and R4 say. "Updating a project to a newer kit" of `SETUP.md` gives the
  line that adds the blocking judge to `roles`, for a project that wants it, and says that a project with a copy of the
  role or of the definition can name the kit's file instead
- R11: `README.md` lists `orchestrators/` in "What is here". Every other place that names the file of the blocking judge
  or `orchestrator.project.json`, as the entries of `CONTRACTS.md` and the tables of `CONTRIBUTING.md`, names the new
  one. Units under `changes/` and earlier sections of `CHANGELOG.md` keep the old paths

### This repository

- R12: This repository's `agentrite.json` names the working tree's `roles/blocking-judge.md` and
  `orchestrators/two-reviewers.json`. `orchestrator.project.json` is gone, and the wrappers and
  `.agentrite/instructions.md` are as `refresh` of the installed release writes them. `CONTRIBUTING.md` names both as
  exceptions, beside the spec-reviewer, to the root's files being those of the installed release

### Tests

- R13: Tests cover that the package holds the role and the definition, that the working tree's check accepts the
  definition with the `roles` and `harnesses` that `init` writes by default, and that `init` and `config` write what R3
  says

## Decisions

- The usage this unit supports: a project with the kit installed under `node_modules`, that uses the change process and
  names the package's files. The definition needs Claude Code and OpenCode, each logged in, with access to the models it
  names. A project that names a copy of its own gets what the copy says
- The unit is a feature, since what `init` writes, the place and the name of the definition, and what this repository
  runs are decisions
- The blocking judge stays a shadow. Unit 0203 kept it out of the package until it might decide something. That is
  replaced: what the copies cost, a judge that lags behind the kit unseen, does not depend on whether it decides.
  Whether it ever does stays for another unit
- `init` writes the blocking judge into `roles`, as it does the two other optional roles, so that the second definition
  is one changed line away. It costs a description in every session of a project that never runs it, and such a project
  may take it out. Rejected: leaving it out of `roles`, by which the definition the kit ships is refused in a project
  the kit has just set up
- The definitions besides the default go in a directory of their own, `orchestrators/`, as the human asked. The default
  stays at the root, since every project that uses it names its path in `agentrite.json`
- The file is named for what sets it apart from the default, its two reviewers, and not for this repository or its
  author. The judge is advice and changes no outcome, so the name leaves it out
- This repository runs the file it ships and keeps no copy, which would drift as the others did. A change to how this
  repository runs its units is from then on a change to what the kit ships, and reaches other projects at the next
  release. R1 of unit 0137, by which the package leaves this repository's definition out, no longer holds
- This repository names the working tree's judge, as it does today, so that a change to it holds before a release
- The words of the role file stay, since the figures of the trials of units 0203 and 0214 hold for them alone. A finding
  on its wording is settled by a trial and not by an edit in this unit
- A project that names the kit's definition gets a changed model or step by updating the kit, without a change of its
  own. That is what the human wants for their projects, and a project that wants to choose keeps a copy, as
  `ORCHESTRATOR.md` describes
- The requirements name paths, as an exception to the rule of `process.md`, since they are what a project writes into
  its `agentrite.json`

## Non-goals

- The blocking judge deciding anything, or stopping a run on a circle
- A change to the default definition, or `init` asking which definition to use
- Moving the security reviewer into the package
- Changing the projects that hold a copy. That follows the release
- The section of `CHANGELOG.md`, which is written at the release

## Beyond the request

1. A `name` on each step of the second definition, as the default has, so that `--role` can give a step another model
   for one run. It costs six names and a changed test. Without it a project that names the kit's file has to copy it to
   try another model, and `--role` is refused with a message that says no step holds a name
