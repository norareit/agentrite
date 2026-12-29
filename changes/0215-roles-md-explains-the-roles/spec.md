# ROLES.md explains the roles

## Context

The kit ships six roles as files under `roles/`: the specifier, the planner, the implementer, the reviewer, the
review-merger and the spec-reviewer. `init` and `config` write all six into `roles` of `agentrite.json`. No document
explains them to the person who uses them:

* "How it works" of `README.md` has a table of four rows, for the specifier, the planner, the implementer and the
  reviewer, with what each is given and what it produces. It is the only description written for a human reader
* The review-merger and the spec-reviewer have no description of their own. `README.md` names them only in the row
  of `roles/` in "What is here". `WORKFLOWS.md`, `ORCHESTRATOR.md`, `SETUP.md` and `CONTRACTS.md` say how each is run
  or set up and which forms it writes, and `SETUP.md` says what each is for in one clause, where it tells how a
  project adds them when updating
* The README speaks of four roles, which is true of the roles the process needs and has no word that sets them
  apart from the two the kit ships besides
* `SETUP.md` is written for replacing a role and adding one, and what it says of a shipped role is said in passing
  there
* The role files are instructions for the agent that takes the role on. A person who chooses how to use the roles has
  to read them as such to learn what a role may change or which status it sets

The website of the kit generates its reference pages from the kit's documents, so a document on the roles in the
package is also the source of a page on them there.

## Requirements

- R1: A file `ROLES.md` at the root of the repository explains the roles the kit ships to a human reader. The package
  holds it, as it holds `SETUP.md` and `WORKFLOWS.md`
- R2: `ROLES.md` opens with an overview that says:
    - that the kit has four core roles, the specifier, the planner, the implementer and the reviewer, each covering
      one stage of the process in that order, and that the process needs these four and no other
    - that the kit ships optional roles besides, the review-merger and the spec-reviewer, which run within a stage,
      add none, and which a project uses or leaves out
    - for each of the six, in one table, when it runs and what it produces
    - on which branch each works: the specifier and the spec-reviewer on the default branch up to the approval, the
      other four on the unit's branch, and the specifier there too for a correction of the spec after the approval
    - the three ways a role is run, in a session of a harness, with `npx agentrite run` and as a step of the
      orchestrator, with a link to where each is described
- R3: `ROLES.md` has one section for each of the six roles, titled by the role's name as `roles` of `agentrite.json`
  gives it, in two groups: "The core roles", with the four in the order of their stages, and then "The optional
  roles", with the spec-reviewer and the review-merger in the order they run
- R4: Each role's section opens with what the role is for and holds the same five parts, each under a heading of its
  own, in this order and with these titles:
    - "When it runs": after and before which role or act of the human, at which status of the unit, and what it does
      when given a unit it may not work on
    - "What it is given and what it produces"
    - "What it may change": what it writes and commits, and what it never changes
    - "The status it sets": the status it moves the unit to, or that it sets none
    - "The model for it": as R6 gives it
- R5: What a section says of a role is true of the role's file under `roles/` and of `process.md` as they are on the
  tree the unit is built on. Among it:
    - the specifier leaves the unit at `draft`, writes no plan, and revises the spec after a spec review
    - the spec-reviewer runs only on a `draft` unit, changes nothing but its findings file and its one entry in the
      record, and sets no status
    - the planner never changes the spec, sets no status, and for a bug may log that the fix needs no plan
    - the implementer moves the unit to `in-progress`, never changes the spec, applies or declines the findings of a
      review, and may leave a unit that meets the bar of `process.md` at `implemented`, but not in a step of the
      orchestrator, where it sets no status later than `in-progress` and the human sets `implemented` after the run
    - the reviewer changes nothing under review, returns its findings and saves them under `.reviews/`, writes one
      entry in the record, makes a delta review after its first unless the human asks for a full one, and sets no
      status
    - the review-merger merges the source reviews of a round into one review, judges no finding, drops none, and sets
      no status
- R6: "The model for it" of each section names no model by its id or its version. It says which kind of model the
  role asks for, and why, as the decision on models below gives it, and points to `orchestrator.json` for the models
  the kit's default definition gives the planner, the implementer and the reviewer
- R7: `ROLES.md` does not restate a form: the text of a record entry, the name or the front matter of a file of
  `.reviews/`, or an outcome of a step. Where a section mentions one, it links to the entry of `CONTRACTS.md` or the
  section of `ORCHESTRATOR.md` that gives it
- R8: `ROLES.md` closes with a section that says a project can replace each role with a file of its own and add
  roles of its own, with links to "Replacing a role or the standards" and "Adding a role" of `SETUP.md`
- R9: `README.md` calls the four the core roles, and names no optional role:
    - its list of what the kit holds speaks of four core roles, named as today, and says that the kit ships optional
      roles besides, with a link to `ROLES.md`
    - "How it works" keeps its table of four rows, speaks of the four core roles wherever it speaks of the four
      roles, and says after the table that the kit ships optional roles that run within a stage, with a link to
      `ROLES.md`
    - "The documents" has a line for `ROLES.md` with the question of R10
    - "What is here" has a row for `ROLES.md`, and its row of `roles/` speaks of the instructions of the four core
      roles and of the optional roles, naming none
- R10: The table of the documents in `standards.project.md` has a row for `ROLES.md`. Its reader's question is "What
  does each role do, and what may it change?", and what goes in it is the overview, a section per shipped role under
  the same five headings, and the pointer to replacing and adding roles
- R11: `standards.project.md` holds, among the rules on how the documents are kept, that a unit which adds, removes
  or renames a shipped role, or changes when one runs, what it is given, what it produces, what it may change or which
  status it sets, changes `ROLES.md` in the same unit
- R12: The test suite fails when:
    - the package does not hold `ROLES.md`
    - a file under `roles/` has no section in `ROLES.md`, or `ROLES.md` has a role's section with no file under
      `roles/`
    - a role's section lacks one of the five headings of R4, or holds them in another order
    - a link between `ROLES.md` and one of the documents whose links the suite judges, which are `README.md`,
      `COMMANDS.md`, `CONTRACTS.md`, `ORCHESTRATOR.md`, `SETUP.md`, `WORKFLOWS.md`, `SANDBOX.md`, `HARNESSES.md`,
      `CONTRIBUTING.md` and `EXTENSIONS.md`, in either direction, names a file or a heading that does not exist
- R13: "Replacing a role or the standards" and "Adding a role" of `SETUP.md`, and "Set up" of the base flow of
  `WORKFLOWS.md`, each hold a line that points to `ROLES.md` for what the shipped roles do (was BTR1)
- R14: `SETUP.md`, `COMMANDS.md` and `WORKFLOWS.md` call the specifier, the planner, the implementer and the reviewer
  together the core roles: every paragraph, list item or table cell of them that speaks of the four roles, the kit's
  four or the four, meaning these roles, says "core roles" at its first mention of them. Nothing else of what those
  places say changes (was BTR4)

## Decisions

- The usage this unit supports: a person who has installed the kit, or considers it, reads `ROLES.md` in the
  repository, in `node_modules/agentrite/` or as a page of the website, to learn what each shipped role does before
  running or replacing it. No agent is told to read it and no role works by it. Where it and a role file differ, the
  role file is what the agent follows and `ROLES.md` is what is wrong
- The unit is a feature, since what the document covers, how it is ordered and what it says of models are decisions
- The document is a new file and not a longer "How it works" of `README.md`. The README answers what the kit is and
  how to start, and six sections of five parts each would bury that. The website also takes one page from one
  document. A section in `SETUP.md` was rejected for the same reason: its reader asks how to install and configure,
  and not what a role does
- `ROLES.md` is no instruction file. It is not named in `.agentrite/instructions.md`, no wrapper points to it, and it
  is outside the files that "The length of the kit's instructions" of `standards.project.md` holds in scope. The
  rules on documentation changes of `standards.md` hold for it as for the other documents
- Every role's section has the same five headings, as every harness's section of `HARNESSES.md` has the same six. A
  reader who compares two roles finds the same part in the same place, and a test can tell a role that was left out
  or half described. A table per role was rejected, since a cell cannot hold what a role does on a unit it may not
  work on. One table of all six is kept for the overview alone
- The four roles of the stages are called the core roles, and a role the kit ships besides is an optional role. The
  README's count of four was not wrong: the process needs the four, and most of the kit is explained without the
  others. What lacked was a word for the four. With it the README names no optional role, so that it does not change
  when one is added, which is likelier than a fifth core role. `ROLES.md` alone lists the optional roles
- An optional role is an extra role as "Adding a role" of `SETUP.md` defines one, a role that runs within a stage
  of a core role and sets no status, which the kit ships and `init` writes into `roles`. `SETUP.md` gives the
  spec-reviewer as such an example already. `ROLES.md` says so where it introduces the word, so that the two words do
  not read as two kinds
- The sections of `ROLES.md` are in two groups, the core roles and then the optional roles, and not in the order all
  six run. A reader who wants the process reads the first group and stops, and a new optional role is added at the
  end. The table of the overview says where each optional role runs
- The table of "How it works" in `README.md` keeps its four rows, since it shows the four stages
- This unit changes `README.md` in its list of what the kit holds and in "How it works", beyond a line of the map of
  the documents. `standards.project.md` allows that only to a unit that changes what the kit is, the quick start, a
  component or the workflow. This unit changes no component: it corrects what the README says of one. That is
  recorded here as an exception to the rule
- R10 and R11 add a row and one rule to `standards.project.md`, which every session loads. Without the row no rule
  says what the document covers, and without the rule a unit that changes a role leaves `ROLES.md` false with nothing
  to find it by, as happened to the README when the two roles were added
- On models, `ROLES.md` names kinds and no ids, since an id is outdated within a release or two and the default
  definition already names those of the day. What it says, drawn from the kit's default definition, the examples of
  `WORKFLOWS.md` and the workflow the README describes:
    - the specifier: the most capable model at hand, in a session with the human, since every later role works from
      what it writes
    - the spec-reviewer: a capable model, by preference another than the specifier's, since a model tends to accept
      its own reading
    - the planner: a capable model, since the plan decides how the work is done and the implementer follows it
    - the implementer: a model of the middle class is enough, also a local one, since the spec and the plan carry
      the decisions, and it does the most work, so its cost counts most
    - the reviewer: a capable model of another family than the implementer's, at a high effort, since it is the check
      on the work
    - the review-merger: a capable model of any family, since it judges nothing and has to follow forms exactly
- The document describes the roles as the kit ships them. A project that replaced a role reads its own file for what
  that role does, and `ROLES.md` says so in its closing section
- The links R12 has the suite judge are those between `ROLES.md` and the documents the link test lists, as for
  every other document of that list. A link to `ROLES.md` from any other file, as a role file or `standards.md`, is
  outside the unit: no such link exists or is asked for, and a reader who follows a broken one sees at once that it
  is broken. The first wording, any document of the repository, had no edge, and three rounds of review each found
  one more file or form of link the test did not reach. The tests written in those rounds stay, though R12 no longer
  asks for them

## Non-goals

- The page on the roles on the website, its place in the sidebar and the line on the roles of its home page. That is
  a unit of the website's repository, made after the release that ships `ROLES.md`
- The security reviewer and the blocking judge under `extra-roles/`. They are roles of this repository and not in
  the package, so a document of the package does not describe them
- Any change to a role file, to `process.md`, to `standards.md`, to a template or to code other than tests. The unit
  describes the roles and changes none
- `CHANGELOG.md`, which is written when a release is made
- Rewriting what `SETUP.md`, `WORKFLOWS.md`, `COMMANDS.md`, `ORCHESTRATOR.md` and `CONTRACTS.md` say of the roles.
  But for the pointers of R13 and the words of R14 they stay as they are, and `ROLES.md` links to them
- The words "core roles" in the role files and in `templates/project/AGENTS.md`, which speak of the four too. They
  are instruction files, their meaning is clear as they are, and rewording them is checked by the rules on the length
  of the kit's instructions, which this unit does not take on
- A check that what `ROLES.md` says of a role matches the role's file. A reviewer judges R5 by reading both, and R11
  keeps it true afterwards

## Beyond the request

1. BTR1: taken, now R13
2. A diagram of the six roles under `diagrams/`, shown in the overview of `ROLES.md`: the four stages with the
   spec-reviewer and the review-merger beside theirs. It costs a Mermaid source, its generated SVG and their upkeep
   with every change to when a role runs. Without it the overview has its table alone
3. A sentence in the overview of `ROLES.md` on the `parallelizable` key of a role file's front matter: that only the
   reviewer may run several at once. It costs one sentence and its upkeep. Without it a reader learns it from
   "Replacing a role or the standards" of `SETUP.md`
4. BTR4: taken, now R14
