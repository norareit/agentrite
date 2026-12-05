# A comparison with other frameworks

## Context

GitHub Spec Kit is a widely used framework for spec-driven development with coding agents. Its commands take a feature
from a spec through a plan and tasks to an implementation, and since its command `converge` it also checks the code
against those documents. That is much of what AgentRite's roles do, and a reader who knows Spec Kit will ask how
AgentRite differs and whether AgentRite can be used with it.

The human considered supporting Spec Kit in AgentRite and decided against it. Two ways were weighed. The first lets the
orchestrator run Spec Kit's own commands as steps. The second takes a Spec Kit spec as the first step of AgentRite's
process and lets AgentRite's roles do the rest. The first leaves AgentRite's own process out of the run. The second
breaks the link between the roles: each of AgentRite's roles judges against what the role before it was told to write,
and a Spec Kit spec does not hold what AgentRite's planner and reviewer read.

This unit writes the outcome down in a document, so that a reader can tell the two apart and see why AgentRite does not
support Spec Kit.

A project that tried Spec Kit and moves to AgentRite keeps what it made with it. Its `specs/` is history, as the
directories under an older naming of a project that adopted AgentRite later are. What `process.md` says of those covers
that `specs/` is left as it is, but not how an agent reads what Spec Kit left there: an unticked task in a `tasks.md`
looks like open work, the constitution looks like rules in force, and a Spec Kit spec looks like requirements a unit is
held to. The document therefore also gives what such a project adds to its own `AGENTS.md`.

## Requirements

1. A document `COMPARISON.md` at the root of the repository says how AgentRite differs from other frameworks for working
   with coding agents, with a section of its own for each framework it compares
2. It holds a section on GitHub Spec Kit, which names the release of Spec Kit it was compared against, `v1.4.8`, and
   links to Spec Kit's repository
3. The section states the focus of each in a paragraph:
    * Spec Kit turns a request into a spec, a plan and tasks, and has the code converge on them: `converge` adds every
      gap it finds as a new task and `implement` builds it, with no step where the human decides a finding
    * AgentRite keeps the human's decisions on record, has the work reviewed by another model in a session of its own,
      enforces its process with scripts and git hooks, runs agents in a sandbox, and takes a unit through its roles with
      the orchestrator
4. The section holds a Markdown table with a row for each of AgentRite's roles, `specifier`, `spec-reviewer`, `planner`,
   `implementer`, `reviewer`, `review-merger` and `security-reviewer`, and a row for the project's rules, with the Spec
   Kit commands closest to each and how they differ. The table pairs them as follows:

   | AgentRite                         | Spec Kit                                          |
   |-----------------------------------|---------------------------------------------------|
   | `specifier`                       | `specify`, with `clarify` for its open questions  |
   | `spec-reviewer`                   | `clarify` and `checklist`                         |
   | `planner`                         | `plan` and `tasks`, checked by `analyze`          |
   | `implementer`                     | `implement`                                       |
   | `reviewer`                        | `converge`                                        |
   | `review-merger`                   | None                                              |
   | `security-reviewer`               | None among its commands                           |
   | The standards and `AGENTS.md`     | `constitution`                                    |

5. The column of how they differ states at the least:
    * For the specifier, that AgentRite's spec records decisions with their reasons, non-goals, what was left out as
      beyond the request, and the usage and threat model of a unit that claims to be safe, where Spec Kit's spec holds
      user stories, requirements, success criteria and assumptions
    * For the planner, that AgentRite's plan is one file of ordered tasks with tests first and commit points, where Spec
      Kit writes a plan with research, a data model, contracts and a quickstart, and its tasks in a file of their own
    * For the reviewer, that AgentRite's review is made by another model in a session of its own, that a finding blocks
      only by the rule of `process.md`, and that the human decides each blocking finding and the implementer may propose
      to decline one, where `converge` turns every gap into a task
6. The section says that AgentRite does not support Spec Kit, and why, by the two ways of the context:
    * Running Spec Kit's commands as steps of the orchestrator makes AgentRite a runner of Spec Kit's process, without
      the approval, the frozen documents and the recorded decisions of its own
    * Starting AgentRite's process from a Spec Kit spec gives its roles a spec that does not hold what they judge
      against: the reviewer's rule for a blocking finding rests on the usage and the threat model a spec states, and a
      review of Spec Kit's `implement` by AgentRite's reviewer would judge the work by rules its builder was never given
7. `COMPARISON.md` is in the package. "What is here" in `README.md` has a row for it, "The documents" of `README.md` a
   line for it, and the table of "The documents" in `AGENTS.md` a row with its reader's question, which asks how
   AgentRite differs from other frameworks, why it does not support them and how a project moves from one to it, and
   what goes in it
8. The Spec Kit section holds a part on moving a project from Spec Kit to AgentRite, with the text a project adds to its
   own `AGENTS.md` as a fenced block to copy. The text says:
    * That `specs/` holds the features the project built with Spec Kit before it adopted AgentRite, which are
      directories under an older naming as `process.md` describes them. It names `specs/` as such and does not restate
      the rule of `process.md`
    * That an unticked task in a `tasks.md` under `specs/` is not open work
    * That `.specify/memory/constitution.md` is not in force, and that the project's rules are its standards and its
      `AGENTS.md`
    * That a spec, a plan, a data model or a contract under `specs/` is background for the specifier and the planner on
      the work it describes, and not a requirement a unit is held to
    * That a unit which changes work described under `specs/` names in its spec's context the Spec Kit feature it
      changes
9. The part on moving gives the steps of the move besides that text: moving the principles of the constitution the
   project keeps into its standards or its `AGENTS.md`, and removing the Spec Kit commands installed for each harness,
   so that no new feature is started outside `changes/`

## Decisions

* The document is a file of its own, `COMPARISON.md`, and not a section of `README.md`. `AGENTS.md` lets a unit change
  `README.md` only when what the kit is changes, and a comparison grows by a section per framework. Its name fits the
  other documents at the root, named in capitals for what they hold
* It ships in the package, as `SETUP.md` and `WORKFLOWS.md` do, since it is written for a user of the kit choosing it,
  and not for a contributor
* It compares only Spec Kit for now, under a title that holds more, so that a later unit adds a framework as a section
  and changes nothing else
* Every claim about Spec Kit is taken from its command files at the release the section names, and not from a video or
  an article, so that a reviewer can check each against that release. Naming the release tells a reader how old the
  comparison is, since Spec Kit changes often
* The document says that AgentRite does not support Spec Kit and why, and does not say it cannot. The orchestrator could
  run Spec Kit's commands as roles, and the document would not be true if it claimed otherwise. What it states is what
  each way would give up
* The reasons are stated as what each way would do to the process, and are the content of the document rather than the
  why of a change, which `AGENTS.md` keeps out of the documents. A reader choosing a framework needs them
* The table pairs each role with the closest command, and says where there is none. It does not claim the two do the
  same work, which is what its column of differences is for
* The part on moving is in the Spec Kit section of `COMPARISON.md`, and not in `SETUP.md`. It holds only for a project
  that used Spec Kit, and a reader finds all that concerns Spec Kit in one place. `SETUP.md` stays on installing the
  kit, which the move does as any project does
* The text for `AGENTS.md` goes in the project's own `AGENTS.md` and not in the kit's instructions, since it holds only
  for a project that used Spec Kit, and is copied rather than linked, so that it is in force without a new mechanism of
  the kit. It names `specs/` as directories under an older naming rather than restating the rule of `process.md`, since
  a rule is stated in one place
* The text keeps `specs/` and `.specify/` where Spec Kit put them, as `process.md` keeps directories under an older
  naming, so that the links between Spec Kit's files and the branches that name them still resolve. Only the commands
  are removed, since they would start new features outside the process

## Non-goals

* Support for Spec Kit, an adapter for it or a role that runs its commands
* Converting what is under `specs/` into units under `changes/`
* Sections on other frameworks
* Ideas taken from Spec Kit into AgentRite, as `converge`'s check of work nobody asked for. Each would be a unit of its
  own
* A change to what `README.md` says the kit is

## Beyond the request

1. Sections on other frameworks, as the BMAD Method, Kiro or OpenSpec. It costs reading each framework at a release of
   it. Without it, the document compares one framework under a title that promises more, which a later unit fixes by
   adding a section
2. A sentence in what `README.md` says the kit is, on how it differs from Spec Kit. It costs a change to `README.md`.
   Without it, a reader of the README sees the difference only by opening `COMPARISON.md` from the map of the documents
3. A step in `RELEASING.md` that checks the compared release of Spec Kit against its latest one. It costs a step at
   every release. Without it, the comparison grows stale, but it names its release, so a reader can tell how old it is
4. The text for `AGENTS.md` as a file the kit ships, which a project's `AGENTS.md` links to instead of holding a copy.
   It costs a new kind of file in the package and a way for a project to name it. Without it, a project's copy does not
   follow a later change of the text, which is a few lines it can update by hand
