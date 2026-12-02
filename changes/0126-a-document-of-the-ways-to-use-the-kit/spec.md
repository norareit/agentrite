# 0126 A document of the ways to use the kit

## Context

`COMMANDS.md` answers what a command takes, does and exits with, and the human publishes it on the kit's website,
agentrite.dev. No document answers the question a reader brings before that one: which way of using the kit fits
them, and what they run for it, in what order. That knowledge is spread over the quick start of `README.md`,
`SANDBOX.md`, `ORCHESTRATOR.md` and `SETUP.md`, each ordered by its own subject, and the ways combine: the sandbox, the
orchestrator, variants and several reviewers may each be used with or without the others.

The human wants one document, written for the people who use the kit and published on the website as `COMMANDS.md`
is, that describes each way and how the ways combine.

## Requirements

### The document

1. The package holds a document `WORKFLOWS.md` at its root. It describes the ways a project uses the kit, each in a
   section of its own, and how they combine, as R2 to R12 give.
2. Each way's section says, in this order: what the way gives the reader and when it fits; what the project sets up
   for it, as the options of `npx agentrite init` and the settings of `agentrite.json` it needs; the commands of one
   unit from its approval to its merge, in the order they are run; and which other ways it combines with. It links to
   the section of `COMMANDS.md`, `SANDBOX.md`, `ORCHESTRATOR.md` or `SETUP.md` that holds the reference of what it
   uses, and does not repeat the options, refusals or exit statuses those give.
3. The document opens with a table of the ways, a row each, with what each adds to the base flow and a link to its
   section, followed by a table of which ways combine with which, with each pair that does not combine saying why in
   its cell.

### The ways

4. **The base flow.** On the host, without the sandbox or the orchestrator: the specifier on the default branch, the
   approval, the unit's branch cut by hand, then the planner, the implementer and the reviewer one at a time, the
   implementer taking the reviewer's findings until none blocks, `npx agentrite complete` and the merge. Each role is
   taken on in a session of a harness that the reader opens and asks to act as that role for the unit, as in
   `claude` followed by a request to act as the planner for unit 0007, or in a harness started with the role as its
   agent, as `claude --agent specifier` is in the quick start. The section names `npx agentrite run` as the command
   that starts such a session for one role and one unit, and does not make it the way the flow is shown. It says that
   each role may run in a harness and on a model of its own, and that a session may be continued, as the implementer
   is when it takes the findings of a review.
5. **With the sandbox.** The base flow with the planner, the implementer and the reviewer run in a unit run of
   `./sandbox.sh`, each in a session of a harness opened in the sandbox's shell as R4 gives, and the work brought back
   to the host when it exits.
6. **With the orchestrator.** The roles after the approval run by `npx agentrite orchestrate`, both on the host and in
   the sandbox, with a resume of a run that stopped.
7. **With variants.** Two or more runs of one unit, each on a variant's branch, with or without the orchestrator,
   compared with git, one taken and the others deleted, as "Two implementations of one unit" of `SANDBOX.md` gives.
8. **With several reviewers.** Reviews of more than one model in a round, merged into one review, as unit
   `0125-several-reviewers-merged-into-one-review` gives. This section is written only when 0125 is `implemented` on the
   commit this unit's branch is cut from. Otherwise the document holds no such way, and R15 has 0125 add it.
9. **With roles and a definition of the project's own.** A project that adds roles of its own to the kit's four, as
   "Adding a role" of `SETUP.md` gives, and takes the unit through them by hand, as R4 gives, or by a definition of
   the orchestrator of its own, which `orchestrator` in `agentrite.json` names or `--definition` gives for one run.
   It shows a definition that adds a role of the project's own as a step, such as a security reviewer after the
   reviewer, and that picks a harness, a model and an effort per step, and links to "The definition" of
   `ORCHESTRATOR.md` for its form.
10. **Two agents on one unit.** Two harnesses in the container of one unit run, on one tree, by
    `./sandbox.sh --connect`, such as the implementer in one terminal and the reviewer in another, as "Two agents on
    one unit" of `SANDBOX.md` gives. It says how this differs from variants: one clone and one branch, shared, where
    variants have one each.
11. **The sandbox without the change process.** A project set up with `npx agentrite init --sandbox-only`, which runs
    a harness in the sandbox on a branch rather than a unit, with no specifier, approval, roles or orchestrator, as
    "Running on a branch without the change process" of `SANDBOX.md` gives. The table of R3 marks it as combining with
    none of the other ways but R10, whose `--connect` it takes with a branch.
12. **Combinations.** A section that runs one unit through every way R4 to R10 give that the document holds, at once:
    in the sandbox, by a definition of the project's own, in two variants, each with several reviewers where R8 is
    written, with a second command connected to one of the variants. It gives the commands in order and links to the
    sections of the ways rather than repeating them.

### Its place among the documents

13. `WORKFLOWS.md` is in `files` of `package.json`, in "What is here" and in the map of the documents, "The
    documents", of `README.md`.
14. The table "The documents" of `AGENTS.md` holds a row for `WORKFLOWS.md`, with the question "Which way of using
    the kit fits me, and what do I run for it?" and what goes in it as R1 to R3 give.
15. `AGENTS.md` says that a unit that adds, changes or removes a way of using the kit, or changes the commands a way
    of `WORKFLOWS.md` runs, changes `WORKFLOWS.md` in the same unit.
16. Every command `WORKFLOWS.md` gives is written as a project that installed the kit runs it, `npx agentrite`, as in
    `COMMANDS.md`, and every link in it is relative to the root of the package, as those of `COMMANDS.md` are, so that
    it reads the same in the package, on GitHub and on the website.

## Decisions

* **The name `WORKFLOWS.md`.** The kit's documents name what they hold, and `README.md` already calls the path of a
  unit through its roles "the workflow", with a diagram of that name. A way of using the kit is a variant of that
  path, so the plural reads as more of the same thing. `USE-CASES.md` was rejected because a use case names what a
  user wants to achieve, and every way here achieves the same thing, a unit merged. `USAGE.md` was rejected as too
  broad, since `COMMANDS.md` and `SANDBOX.md` describe usage too. `RECIPES.md` was rejected because a recipe suggests
  one fixed list of steps, where these combine
* **The ways as additions to one base flow, with a table of combinations, rather than a section per combination.** Five
  ways that combine freely make dozens of combinations. Describing each way as what it adds to the base flow, and one
  section that combines all of them, covers every combination with each fact written once
* **A guide that links to the references rather than repeating them.** Each option, refusal and exit status already
  has one home. Repeating them here would be a second copy to keep true, which `AGENTS.md` keeps every other document
  from
* **When a way fits is said, and why it was built is not.** The rule of `AGENTS.md` that the why of a change is
  written in its unit holds: what a way gives a reader is usage, while the reasons for a design belong to the units
* **Several reviewers wait for 0125.** 0125 is `draft`, and its spec may still change. Writing its way here before it
  is built would describe what does not exist. Whichever of the two is built second adds it, by R8 or R15
* **A role is shown taken on in a session the reader opens, not by `npx agentrite run`.** That is how the kit is used
  in practice: the reader opens a harness and asks it to act as a role, and often goes on talking with it. Showing
  every step as `npx agentrite run` would teach a form few readers use, while naming the command keeps it findable
* **It ships in the package**, as `COMMANDS.md` does, so that a project reads the version of the guide that matches
  the kit it installed

## Non-goals

* Changing "Quick start" or "The writers current workflow" of `README.md`. The latter overlaps with the base flow, and
  removing or moving it is the human's to decide, as BTR3 offers
* The website itself, how it renders the document and where it shows it
* Diagrams of the ways
* Changing any command, role or behavior of the kit. The document describes what exists

## Beyond the request

1. BTR1: taken, now R10
2. BTR2: taken, now R11
3. **Moving "The writers current workflow" out of `README.md`** into `WORKFLOWS.md`, as an example of the base flow
   with the sandbox and of the harnesses and models a writer picks per role. It costs the move and a line in the
   README pointing at it. Without it the two overlap, and the README keeps a section that reads as a guide
4. **Local models**, `"modelServer": true` with OpenCode, as a way of the sandbox: a role run on a model server on the
   host. It costs a section and a row. Without it the reader finds it in "The local model server" of `SANDBOX.md` only
5. BTR5: taken, now R9
6. **Running on the tree as it is**, `./sandbox.sh --in-place` or `--workdir`, as a way. It costs a section and a
   row. Without it the reader finds it in `SANDBOX.md` only
7. **Tasks and bugs without a plan**, as a note of the base flow that the planner is skipped for them. It costs a
   paragraph. Without it a reader of the guide expects a plan for every unit
8. **A diagram per way**, in `diagrams/` as the README's are. It costs a Mermaid source and an SVG per way, kept with
   `npm run diagrams`. Without it the guide is text and tables
9. **An orchestrator of the project's own**, a script that runs the roles by `npx agentrite run --headless` in an
   order and on conditions that a definition cannot express, as a way. It costs a section with an example script and
   what such a script must do of what the orchestrator does, such as reading the outcome of a step. Without it a
   reader who outgrows a definition finds the parts in `COMMANDS.md` and `ORCHESTRATOR.md` and puts them together
10. **Standards of the project's own**, replacing the kit's `standards.md` as "Replacing a role or the standards" of
    `SETUP.md` gives, as a note of R9. It costs a paragraph. Without it the reader finds it in `SETUP.md` only
11. **A shape the website can read.** Every way's section holds the same headings, in the order R2 gives, and its
    steps as one ordered list in which each item names who acts, where it runs, what is run or typed, and the unit's
    status after it, each in a fixed form. The combinations table of R3 has a fixed form as well. It costs that form,
    written down in `AGENTS.md`, and a way kept to it. Without it the website reads the steps from a copy of its own,
    which drifts from the document, or the form is added to every section later
