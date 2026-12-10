# 0153 Ship the spec-reviewer in the package

## Context

The spec-reviewer, which reviews the spec of a draft unit before the human approves it, is a role of this repository's
own, in `extra-roles/spec-reviewer.md`, and the package leaves it out. Projects that use it, harness-telemetry and
norareit among them, keep a copy of their own by hand, which no release updates. The human reports that
harness-telemetry has already reviewed a spec with a copy taken from 9.1.0, which predates unit 0148.

Unit 0148 tied the spec-reviewer to the kit's specifier: the spec-reviewer reports a spec of a feature or a bug that
does not state the usage it supports as a missing decision, and only the specifier of 0148 knows to state it. A copy
from before 0148 judges a spec by rules its specifier no longer follows, and a copy from after it judges a spec of an
older specifier by rules that specifier never had. The two must therefore be of the same release, which only the
package can make sure of.

This unit ships the spec-reviewer in the package as an optional role, as unit 0125 shipped the review-merger: `init`
and `config` write it into `roles` of `agentrite.json`, and no command requires it.

## Requirements

### The role in the package

1. The package holds the spec-reviewer's role file as `roles/spec-reviewer.md`, beside the kit's other role files.
   `extra-roles/` no longer holds it, and keeps the security reviewer.
2. The role file asks of the spec-reviewer what `extra-roles/spec-reviewer.md` asks today. Its links to the kit's
   files lead to them from the file's place in the package, as the links of the kit's other role files do, so that
   each link of the file opened at `node_modules/agentrite/roles/spec-reviewer.md` in a project names a file of the
   installed kit.

### `init` and `config`

3. Where `init` writes `roles` of `agentrite.json`, and in the file `config` writes, `roles` holds the spec-reviewer
   after the review-merger, with the path `node_modules/agentrite/roles/spec-reviewer.md`.
4. The spec-reviewer is not one of the roles `roles` must hold: no command requires it there, a project may take it
   out, and an `agentrite.json` without it is accepted as it is today. No command but `init` and `config` writes it
   into `roles`.

### The documents

5. `SETUP.md` says what R3 and R4 say, in the default file and in "The project's settings". "Adding a role" says
   that the spec reviewer its table names is one the kit ships, and where its file is.
6. "Updating a project to a newer kit" of `SETUP.md` holds a paragraph, as the one for the review-merger, saying that
   a project whose `agentrite.json` lacks the spec-reviewer adds it to `roles` after the four roles, and after the
   review-merger where `roles` holds it, with the line it gives, the file committed and `npx agentrite refresh` run
   after. This paragraph and the one for the review-merger each say that a project adds its role only if it wants it,
   so that neither tells a project to add the review-merger.
7. The sections of `init` and `config` in `COMMANDS.md` say what R3 and R4 say, and their rows in its table where a
   row changes.
8. `WORKFLOWS.md` says that the spec-reviewer may review the spec after the specifier and before the approval, and how
   it is dispatched, in a session of a harness or with `npx agentrite run`. Every reference in `WORKFLOWS.md` and
   elsewhere to a step of its base flow names the step it named before.
9. "What is here" in `README.md` names the spec-reviewer among the instructions of `roles/`. Every place in the
   documents of "The documents" of `AGENTS.md`, and in `AGENTS.md` itself, that names the file of the spec-reviewer,
   as the entries of `CONTRACTS.md` that say where a form is stated, names it at `roles/spec-reviewer.md`, with the
   lines it is stated at there. The documents of units under `changes/` and the sections of `CHANGELOG.md` of earlier
   releases keep the old path.

### This repository

10. This repository's `agentrite.json` names the spec-reviewer with the path `roles/spec-reviewer.md`, the working
    tree's file, and its wrappers and `.agentrite/instructions.md` name that file, as `npx agentrite refresh` writes
    them.
11. `CONTRIBUTING.md`, where it says what the root's `agentrite.json` holds and when a unit changes it, says that its
    spec-reviewer names the working tree's file, as an exception to the root's files changing only when the repository
    moves to the release that holds the change.

### The diagrams

12. The components diagram of `README.md` shows that the kit ships optional roles besides the four, and its SVG is
    generated from its source in the same unit.

## Decisions

* **The usage the unit supports.** A project that installed the kit under `node_modules` and uses the change process
  takes the spec-reviewer from the package. The human dispatches it after the specifier has written a unit and before
  approving it, in a session of a harness or with `npx agentrite run spec-reviewer <harness> <unit>`, as today. The
  requirements hold for a project whose `roles` names the package's file. A project that names a copy of its own gets
  what that copy says, as with any role it replaces
* **In the package, rather than a copy per project.** The alternative was to keep the role out of the package and
  have each release say what changed in it, for projects to copy. A release would then still not update the copy, and
  a project that skipped the note would review with a spec-reviewer of another release than its specifier, which is
  what harness-telemetry met. Shipped beside the specifier, the two are of one release whenever both name the
  package's files
* **Optional by opt-out, as the review-merger is.** Installed, the role costs the description in its wrappers, which
  a harness gives every session. Against that small cost, a project that wants spec reviews finds the role in place.
  It is only ever dispatched by the human, so a project that wants none dispatches none, or takes it out of `roles`.
  The alternative, a role each project adds with one line, is what "Updating a project to a newer kit" still gives a
  project set up before this unit
* **After the four roles and the review-merger in `roles`.** The order of `roles` is the order of the list in
  `.agentrite/instructions.md`. `init` and `config` write the spec-reviewer after the review-merger, which they always
  write. The review-merger is optional, so R6 places the spec-reviewer after it only where `roles` holds it, and
  otherwise after the four, so that updating takes no role the project left out
* **A project's own copy is left to the project.** A project whose `roles` names a spec-reviewer file of its own, as
  harness-telemetry and norareit do, does not lack the role, and R6 does not apply to it. Whether to point at the
  package's file instead, and what to do with the copy, is the project's decision, as for any role a project
  replaced. The kit and its documents tell it nothing about its copy, since a copy may have been changed on purpose.
  BTR1 was written before R6 left such a project alone, and stays as it was written: without its notice, such a
  project keeps its copy until its owner decides otherwise
* **An update adds no role.** An update changes `package.json` and `package-lock.json`, and `refresh` writes `roles`
  of no `agentrite.json`, as for the review-merger. An existing project takes the role by R6
* **The security reviewer stays in `extra-roles/`.** It depends on this repository's audit script and its rules on
  security findings in `AGENTS.md`, which no other project has
* **This repository reviews with the working tree's spec-reviewer.** It reviews its specs today with the file in its
  working tree, so that a change to the spec-reviewer holds from its next review, before any release, and this unit
  keeps that. As a limitation, this repository's specifier stays the installed release's, so that between a change to
  the specifier and the spec-reviewer and the release that ships it, the spec-reviewer here may judge a spec by a rule
  the specifier that wrote it does not yet hold, as it does today. Likewise the links of the working tree's file lead
  to the working tree's `process.md` and other files, which may be newer than the installed release's that this
  repository's sessions load. Pointing the specifier at the working tree too is outside the request
* **The requirements name paths.** `process.md` says that a spec holds no file paths. As an exception, R1 to R3, R6, R9
  and R10 name the path of the role file, because it is what the unit gives those who use it: the path `init` and
  `config` write into `agentrite.json`, the line a project adds to `roles`, where the documents say the file is, and
  what this repository's `roles` names. Left out, the planner would choose where a project's `roles` points, which
  approving the unit is meant to decide
* **The role's instructions are moved, not reworded.** Only the links change, so the words of the files in scope of
  "The length of the kit's instructions" stay as they are, and no text is shortened or reworded that would need its
  commits checked by `git log -S`
* **The orchestrator does not run the spec review.** The review is made before the approval, and `orchestrate` runs
  a unit from the approval on

## Non-goals

* A step of the spec-reviewer in the kit's default `orchestrator.json`, or the orchestrator running the spec review
* A change to what the spec-reviewer reviews or reports, or to its record entry
* Moving the security reviewer into the package
* Changing harness-telemetry, norareit or any other project, or telling a project what to do with a copy of its own
* The section of `CHANGELOG.md` for the release that ships this unit, which `AGENTS.md` leaves to the release

## Beyond the request

1. A notice from `init` or `refresh` when `roles` names a file for the spec-reviewer outside the installed kit, saying
   that the kit ships one and where. It would cost code, a test and a line in `COMMANDS.md`, and would flag every
   project that replaced the role on purpose. Without it a project with a copy of its own keeps reviewing with that
   copy until someone reads the release's notes or R6
