# Roles

This document says what each role that AgentRite ships does, when it runs and what it may change.

## Overview

AgentRite has four core roles, the specifier, the planner, the implementer and the reviewer. Each covers one stage of
the process, in that order. The process needs these four and no other.

The kit ships optional roles besides, the spec-reviewer and the review-merger. Each runs within a stage and adds none,
and a project uses it or leaves it out. An optional role is an extra role as [Adding a role](SETUP.md#adding-a-role)
defines one, a role that runs within a stage of a core role and sets no status, which the kit ships and
`npx agentrite init` writes into `roles` of `agentrite.json`.

| Role          | When it runs                                                                           | What it produces                                                                                                       |
|---------------|----------------------------------------------------------------------------------------|------------------------------------------------------------------------------------------------------------------------|
| specifier     | First, on a request, and again to correct what it wrote                                | What the unit must make true: its `spec.md`, or a task's `record.md`                                                   |
| spec-reviewer | Optional: after the specifier and before the human approves, on a `draft` unit         | Its findings on the unit's documents                                                                                   |
| planner       | After the approval, when the unit is next to be built                                  | The unit's `plan.md`, or for a bug [the entry that it needs none](CONTRACTS.md#c29-the-entry-that-a-bug-needs-no-plan) |
| implementer   | After the planner, or after the approval where there is no plan, and after each review | The implementation, with the plan ticked and the record kept                                                           |
| reviewer      | After the implementer has committed its work                                           | Its findings, which it does not apply                                                                                  |
| review-merger | Optional: after the reviews of a round that it merges, before the implementer          | One review, merged from the reviews of the round                                                                       |

The specifier and the spec-reviewer work on the default branch up to the approval. The planner, the implementer, the
reviewer and the review-merger work on the unit's branch. The specifier works there too when it corrects the spec after
the approval.

A role is run in one of three ways:

* in a session of a harness, as [The base flow](WORKFLOWS.md#the-base-flow) shows
* with `npx agentrite run`, for one role and one unit, as [agentrite run](COMMANDS.md#agentrite-run) describes. It takes
  a unit that has a directory, so the specifier of a new unit is started in a session
* as a step of the orchestrator, which [`ORCHESTRATOR.md`](ORCHESTRATOR.md) describes. It starts from an `approved`
  unit, so the work before the approval is run in one of the two other ways

## The core roles

### specifier

The specifier turns a request into a change unit that someone else can implement without coming back to ask what was
meant.

#### When it runs

It runs first, on a request, before the human approves and before anything is planned or implemented. The unit is new or
`draft` then. It runs again to revise the spec after a spec review, and when the spec has to be corrected, as when the
planner or the implementer finds that the unit has to go back to it. Its role file names no status that it refuses. By
`process.md`, the spec of an `implemented` or `cancelled` unit is frozen, so a change to it is a new unit that
supersedes the old one.

#### What it is given and what it produces

It is given the request, and the unit's directory when the unit exists. It produces `spec.md` for a feature or a bug, or
for a task the record alone, and [an entry in the record](CONTRACTS.md#c2-an-entry-of--log-and-of--amendments).

Before it writes a spec, it looks once among the specs under `changes/` for earlier units whose decisions bear on the
request. The spec names such a unit, and follows its decision or records why it departs from it.

#### What it may change

It writes the unit's `spec.md` and `record.md`. Up to and with the approval they are committed on the default branch, in
commits that hold nothing but that unit's documents. A correction after the approval is committed on the unit's branch.
It writes no `plan.md` and no implementation.

#### The status it sets

Before the approval, it leaves a unit that it writes or revises at `draft`, for the human to approve.

#### The model for it

The most capable model at hand, in a session with the human, since every later role works from what it writes.

### planner

The planner turns an approved unit into a plan that someone else can implement without coming back to ask what was
meant.

#### When it runs

It runs after the human approved the unit and before the implementer, when the unit is next to be built. It is given an
`approved` unit, and its role file says nothing of another status. A task has no plan. Where the spec is unclear,
contradicts itself, leaves open something the plan needs or no longer fits the tree, it stops and logs what it found,
and the unit goes back to the specifier and the human.

#### What it is given and what it produces

It is given the unit's directory, and reads its `spec.md` and `record.md`. It produces `plan.md` and
[an entry in the record](CONTRACTS.md#c2-an-entry-of--log-and-of--amendments) that the plan is written. For a bug whose
fix needs no plan it writes no `plan.md`, and logs [that the fix needs
none](CONTRACTS.md#c29-the-entry-that-a-bug-needs-no-plan).

#### What it may change

It writes `plan.md` and `record.md`, and commits them on the unit's branch, which it cuts when the unit has none. It
never changes `spec.md`, and decides nothing about what should be true.

#### The status it sets

It sets none.

#### The model for it

A capable model, since the plan decides how the work is done and the implementer follows it. `orchestrator.json` gives
the model of the kit's default definition.

### implementer

The implementer builds what an approved unit describes and leaves the unit's documents true.

#### When it runs

It runs after the planner, or after the approval for a task or for a bug that needs no plan, on an `approved` unit, and
before the reviewer. It runs again after a review, on the unit at `in-progress`, to take its findings. Where the unit
may not be built yet, as a feature without a `plan.md`, or a bug with neither a `plan.md` nor
[the entry that it needs none](CONTRACTS.md#c29-the-entry-that-a-bug-needs-no-plan), it stops and says what is missing.

#### What it is given and what it produces

It is given the unit's directory, and reads every document the unit has. After a review it takes the findings from the
[files under `.reviews/`](CONTRACTS.md#c12-the-files-of-reviews) of its run's last review. It produces the
implementation, with `plan.md` ticked where the unit has one, and [entries in the
record](CONTRACTS.md#c2-an-entry-of--log-and-of--amendments).

#### What it may change

It writes and commits the code, the tests and the documents that the work needs, ticks `plan.md`, adds to it work that
it did not foresee, and logs in `record.md`. It never changes `spec.md`. It applies a finding it agrees with, unless the
human decided otherwise, and one the human or a delegated role decided to be fixed. It answers one it disagrees with by
[declining it](CONTRACTS.md#c36-the-implementers-decline-without-the-human) or by
[proposing to decline it](CONTRACTS.md#c6-the-implementers-proposed-decline), as its role file says which.

#### The status it sets

It moves the unit to `in-progress` when it begins. Outside the orchestrator, it may leave a unit that meets the bar of
`process.md` at `implemented`, and runs `npx agentrite complete` for that only when the human made that decision and
asked for it to be recorded. In a step of the orchestrator it sets no status later than `in-progress`, and the human
sets `implemented` after the run.

#### The model for it

A model of the middle class is enough, also a local one, since the spec and the plan carry the decisions. It does the
most work, so its cost counts most. `orchestrator.json` gives the model of the kit's default definition.

### reviewer

The reviewer judges a finished unit against what it promised, and reports. It changes nothing under review.

#### When it runs

It runs after the implementer, once the implementation is committed, on a unit at `in-progress`, and before the
implementer takes its findings. Its role file names no status that it refuses. A review after its first is a delta
review, of what changed since the last one, unless the human asks for a full one.

#### What it is given and what it produces

It is given the unit's directory, and produces the diff itself. A full review is of the diff against the merge base. A
delta review verifies every finding of the last review of its run, also where the files it concerns did not change, and
reviews the diff since the commit that review named. The reviewer judges spec conformance, plan fidelity and code
quality, and runs the suites. It returns its findings in its response and saves them in the
[files under `.reviews/`](CONTRACTS.md#c12-the-files-of-reviews), and writes
[one entry in the record](CONTRACTS.md#c3-the-reviewers-entry), as
[every entry of the record](CONTRACTS.md#c2-an-entry-of--log-and-of--amendments) is written. When it is told that the
review-merger merges its review, it makes a source review, with
[an entry of its own form](CONTRACTS.md#c4-a-source-reviews-entry).

#### What it may change

It writes its findings file and its one entry in the record, and commits that entry alone. It changes nothing under
review, neither code nor documents, and applies none of its findings.

#### The status it sets

It sets none.

#### The model for it

A capable model of another family than the implementer's, at a high effort, since it is the check on the work.
`orchestrator.json` gives the model of the kit's default definition.

## The optional roles

### spec-reviewer

The spec-reviewer reviews the documents of a unit before the human approves them, so that a gap or a contradiction is
found while it is cheap to correct.

#### When it runs

It runs after the specifier and before the human approves, on a unit whose status is `draft`. Given a unit of any other
status, it says what the status is and stops, and writes nothing.

#### What it is given and what it produces

It is given the unit's directory, and reads its `spec.md` and `record.md`, or for a task that has only a record, the
record. It produces findings, which go to the human and to the specifier and block nothing. It saves them in the
[files under `.reviews/`](CONTRACTS.md#c12-the-files-of-reviews) and writes
[an entry in the record](CONTRACTS.md#c2-an-entry-of--log-and-of--amendments). The labels of its findings and the form
of its entry are in [C27](CONTRACTS.md#c27-the-spec-reviewers-labels-and-entry). A review after its first is a delta
review, unless the human asks for a full one.

#### What it may change

It changes nothing but its findings file and its one entry in the record, which it commits alone on the default branch.
It edits no document of the unit.

#### The status it sets

It sets none.

#### The model for it

A capable model, by preference another than the specifier's, since a model tends to accept its own reading.

### review-merger

The review-merger merges the source reviews of a round into one review, so that every round ends in exactly one review.
It judges no finding and drops none.

#### When it runs

It runs after the reviewers whose reviews it merges and before the implementer, on a unit at `in-progress`. It merges
nothing when there is no source review to merge, when the work changed since the newest source review, or when the human
decided a finding after the oldest one, and says which. The form of the outcome that a step of the orchestrator gives is
in [The outcome of a step](ORCHESTRATOR.md#the-outcome-of-a-step).

#### What it is given and what it produces

It is given the unit's directory and the files that the
[record entries of the source reviews](CONTRACTS.md#c4-a-source-reviews-entry) name. It produces the merged review,
saved in the [files under `.reviews/`](CONTRACTS.md#c12-the-files-of-reviews), and writes
[one entry in the record](CONTRACTS.md#c5-the-review-mergers-entry), as
[every entry of the record](CONTRACTS.md#c2-an-entry-of--log-and-of--amendments) is written.

#### What it may change

It writes the merged review and its one entry in the record, and commits that entry alone. It changes nothing under
review.

#### The status it sets

It sets none.

#### The model for it

A capable model of any family, since it judges nothing and has to follow forms exactly.

## Replacing and adding roles

A project can replace each role with a file of its own, as [Replacing a role or the
standards](SETUP.md#replacing-a-role-or-the-standards) says, and add roles of its own, as [Adding a
role](SETUP.md#adding-a-role) says. This document describes the roles as the kit ships them. A project that replaced one
reads its own file for what that role does.
