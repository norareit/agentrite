# The standards of this repository

These rules on what a commit of this repository must look like hold beside the kit's [`standards.md`](standards.md).

## General guidelines

### Line limit

Wrap code by hand at 120 characters, the default of IntelliJ. Markdown is wrapped at 120 by rumdl as `.rumdl.toml`
configures it: run `npx rumdl fmt` on the Markdown files of a commit before making it. The repository's `pre-commit`
hook checks them. The lines rumdl does not break, such as headings, lines of code and link reference definitions, are
held to 120 characters by hand. A line of a Markdown table may be longer, in every document of the repository, since a
row cannot be wrapped and rumdl leaves it as it is.

## The documents

Each document answers the question its reader brings to it. Before a change to what a document covers, read the parts
of it the change touches, and keep them true as below:

| Document          | The reader's question                                                     | What goes in it                                                                                                                                                     |
|-------------------|---------------------------------------------------------------------------|---------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| `README.md`       | What is the kit, and how do I start?                                      | What the kit is, its components, the quick start, how it works, the map of the documents, "What is here"                                                            |
| `WORKFLOWS.md`    | Which way of using the kit fits me, and what do I run for it?             | The table of the ways, the exceptions to how the ways combine, a section per way with when to use it, what to set up and its steps, and the section of combinations |
| `COMMANDS.md`     | What does a command take, do and exit with?                               | The table of every command, each command's section with every argument, option and environment variable, and the exit statuses                                      |
| `CONTRACTS.md`    | Which forms do the pieces of the kit rely on?                             | The entries of the contracts: the form, who writes and relies on it, where it is stated, what breaks, the roles it binds and its test                               |
| `ORCHESTRATOR.md` | How does the orchestrator take a unit through its roles?                  | Its definition, the outcome of a step, how a run ends, what `.orchestrator` holds, where it runs                                                                    |
| `SETUP.md`        | How do I install, configure and update the kit?                           | Installing it, the git hooks, the project's settings, replacing and adding roles, updating                                                                          |
| `ROLES.md`        | What does each role do, and what may it change?                           | The overview, a section per shipped role under the same five headings, and the pointer to replacing and adding roles                                                |
| `SANDBOX.md`      | How do I run an agent in the sandbox?                                     | What a developer does with the sandbox and meets in it, by what they are doing                                                                                      |
| `HARNESSES.md`    | What do I do to use a harness with the kit, and what is particular to it? | The table of the harnesses, and a section per harness under the same six headings                                                                                   |
| `EXTENSIONS.md`   | How do I write an extension, and what may it do?                          | For who writes an extension: naming one, what it may add and never does, the manifest, its commands and what to build on                                            |
| `CONTRIBUTING.md` | How do I work on the kit itself?                                          | This repository's own commands, tests, copy of the kit and sandbox, what it holds besides the package, and what adding a harness takes                              |
| `ANOMALIES.md`    | Which anomalies were seen, and how often?                                 | A section per kind, with its count and a row per occurrence                                                                                                         |

They are kept as follows.

* A unit changes `README.md` only when it changes what the kit is, the quick start, a component or the workflow.
  Otherwise it changes `README.md` at most by a line of the map of the documents, "The documents"
* `COMMANDS.md` describes every command a project can run, with every argument, option and environment variable. A
  unit that adds, changes or removes one changes its section and its row in the table at the top of `COMMANDS.md` in
  the same unit. The same holds for `CONTRIBUTING.md` and this repository's own commands
* A unit that adds, changes or removes a way of using the kit, or changes the commands a way of `WORKFLOWS.md` runs,
  changes `WORKFLOWS.md` in the same unit
* The two tables are kept up to date: "What is here" in `README.md`, for what the package holds, and "What the
  repository holds besides the package" in `CONTRIBUTING.md`. A unit that adds, removes or renames a file or
  directory at the root of the repository, or changes whether it is in the package, changes the table it belongs
  in, in the same unit
* The documents say what there is and how to use it: what a command, a file or the sandbox does, what a reader
  types, sees, must do or must not do, what is refused and how to recover. The rule on refusals below is the
  exception for `SANDBOX.md`. The why of a change is written in its unit under `changes/` and not in them
* A unit that adds a harness, or changes what a developer does to use one, the hosts it is admitted or what is
  particular to it, changes `HARNESSES.md` in the same unit
* A unit that adds, removes or renames a shipped role, or changes when one runs, what it is given, what it produces,
  what it may change or which status it sets, changes `ROLES.md` in the same unit
* `diagrams/` holds each diagram of the README as its Mermaid source and the SVG generated from it. A unit that
  changes a source generates its SVG with `npm run diagrams` and commits both in the same unit. A unit that changes
  a component or the workflow the diagrams show changes the diagram
* A unit that adds, changes or removes something a developer does with the sandbox, or meets in it, changes
  `SANDBOX.md` in the same unit
* `SANDBOX.md` is ordered by what a reader does, and a unit that adds to it puts the text in the section of what the
  reader is doing
* A refusal whose message names both why it refused and what to do is not described in `SANDBOX.md`. One whose
  message leaves either out is an entry of "When something goes wrong"
* A failure of the sandbox that a reader recovers from by doing something is an entry of "When something goes
  wrong" in `SANDBOX.md`, with what is seen, why and what to do, and is described nowhere else in it. "Where things
  are kept on the host" is kept up to date, its table and what it says of each place. A unit that changes either
  changes that section in the same unit
* No document of the repository holds HTML. A table is a Markdown table

## Exit statuses

Every command of the kit, and every command of this repository's own, follows "Exit statuses" of
[COMMANDS.md](COMMANDS.md#exit-statuses). A unit that adds a command, or a status of one, does so by that section.

## Code on the host and what a unit run brings back

Code of the kit that runs on the host treats what a unit run brings back as written by an adversary: the files of the
clone, its `.git` among them, and everything under `.reviews` and `.orchestrator`.

* Such code follows no symbolic link there, and writes only inside the directory it means to write in
* It runs no program that such content selects, as a filter or a hook that a file there names
* It passes a value read there into the arguments of a program only where the program cannot take it for an option:
  after `--`, joined to its option by `=`, or when the value matches an exact pattern that rules out a leading `-`
* Free text that a harness takes as an instruction, as the prompt of a step, reaches a harness from there only out of
  a file that the kit's record shows the kit wrote, unchanged since
* The content of the commits of the unit's branch is outside the rule, as it is outside what the sandbox defends
  against in "What the sandbox defends against" of [SANDBOX.md](SANDBOX.md)

## The length of the kit's instructions

The files in scope are `process.md`, `standards.md`, this `standards.project.md`, `AGENTS.md`, the files under `roles/`
and `extra-roles/`, the templates under `templates/changes/`, `templates/project/AGENTS.md`,
`templates/project/CLAUDE.md` and this repository's `CLAUDE.md`. Their words are paid for at every reading, so they grow
only where the words are needed.
Step 3 of [`RELEASING.md`](RELEASING.md) gives the human their counts at each release.

* A rule every role follows is stated once: in `process.md` when it is on how work is done, and in the standards
  when it is on how text, documentation, commits, code or tests are written. A role file points to it rather than
  restating it
* A file does not list what a file every session loads holds. It may describe another file as the trigger to read
  it
* A rule carries a reason only where the reason guides how it is applied
* An example is no longer than its form needs
* A file asks for the parts of a reference document that a change touches to be read, as of `README.md` or
  `COMMANDS.md`, and not the whole document. An instruction file that a role works or is judged under, as
  `process.md`, the standards or a role file, is read whole where it is required reading
* A unit that shortens or rewords text in a file in scope finds the commits that wrote the text by `git log -S`. It
  checks the change against the requirements of their units, and where a commit has no unit, against the text as
  that commit wrote it, keeping its meaning, its conditions and its strength. Its record names the units and commits
  it checked against
* Before a finding is settled by text in a file in scope, the specifier says what goes wrong at runtime without it.
  Where nothing that matters goes wrong, as for a rare case the text would only spell out, the finding is settled in
  the unit's `spec.md` as a decision or a recorded limitation, which only the unit's workers read
