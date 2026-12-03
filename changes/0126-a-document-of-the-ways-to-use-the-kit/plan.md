# 0126 A document of the ways to use the kit

## Approach

The unit adds one document, `WORKFLOWS.md`, at the root of the package, and wires it into the package and the
documents that name the documents. No command, role or behavior changes. The work falls in three parts, the tests of
each part before its text, and a fourth, added after the human's check of the finished unit, that fixes step 8 of the
base flow.

1. **The tests.** The suite already judges the documents: `tests/document-links.test.mjs` checks every link between
   the documents it lists, and `tests/package-documents.test.mjs` checks what the package ships. Both learn
   `WORKFLOWS.md`, and a new test file judges what R1 to R3 and R16 make checkable: the order of the sections, the
   two tables at the top, the four parts of each way's section, and that every command is written as a project runs
   it. These tests fail until the document exists.
2. **The document.** `WORKFLOWS.md`, written by the outline below. Every fact it states about a command, an option, a
   setting or a refusal is checked against the section of the reference it links to, and is not repeated beyond what
   the steps need (R2).
3. **Its place.** `package.json` `files`, the rows and lines of `README.md`, and the row and the rule of `AGENTS.md`
   (R13 to R15).

### The outline of `WORKFLOWS.md`

The title is `# Ways to use the kit`. A short paragraph says what the document is for: choosing the way of using the
kit that fits, and what is run for it, in what order; and that the references are `COMMANDS.md`, `SANDBOX.md`,
`ORCHESTRATOR.md` and `SETUP.md`. Then, in this order:

* `## The ways`: the table of R3, one row per way, in the order of the sections below, with the columns `Way`, `What
  it adds to the base flow` and `Section`, the last a link to the section, as `[The base flow](#the-base-flow)`. The
  row of the base flow says that it is the flow the others add to
* `## How the ways combine`: the table of combinations of R3, given below
* One `##` section per way, with these headings, in this order, matching R4 to R11:
    * `## The base flow` (R4)
    * `## With the sandbox` (R5)
    * `## With the orchestrator` (R6)
    * `## With variants` (R7)
    * `## With several reviewers` (R8)
    * `## With roles and a definition of the project's own` (R9)
    * `## Two agents on one unit` (R10)
    * `## The sandbox without the change process` (R11)
* `## Combinations` (R12)

Each way's section holds four `###` subsections, in the order of R2, with the same headings in every section, so that
a reader finds the same part at the same place:

* `### What it gives you`: what the way gives the reader and when it fits, as usage and not as the reason it was built
* `### What the project sets up`: the options of `npx agentrite init` and the keys of `agentrite.json` the way needs,
  each linked to its reference. Where the way needs nothing beyond the base flow, the subsection says so in one line
* `### One unit, from approval to merge`: an ordered list of the steps, each with the commands of the step in a block
  marked `sh`, from the approval to the merge. The base flow's list starts at the specifier, as R4 gives, and every
  other section's list starts at the approval and names the steps it shares with the base flow by a link to them
  rather than writing them again. The section of the sandbox without the change process, which has no approval,
  runs from the `init` to the merge of the branch
* `### Combines with`: the ways it combines with, by link to their sections, and those it does not, each with the
  reason the table gives

### The table of combinations

Its rows and columns are the seven ways after the base flow, which every way adds to and which the table therefore
leaves out, with a sentence above it saying so. A cell holds `Yes`, `Needs it` where the way of the row is run within
the way of the column, or `No` and why. The diagonal holds `-`. The cells, written by the row's way:

| Row \ Column         | Sandbox                                  | Orchestrator                     | Variants                         | Several reviewers                    | Own roles and definition             | Two agents                    | Sandbox alone                                   |
|----------------------|------------------------------------------|----------------------------------|----------------------------------|--------------------------------------|--------------------------------------|-------------------------------|-------------------------------------------------|
| Sandbox              | -                                        | Yes                              | Yes                              | Yes                                  | Yes                                  | Yes                           | No: it runs a unit, and that runs a branch      |
| Orchestrator         | Yes                                      | -                                | Yes                              | Yes                                  | Yes                                  | Yes                           | No: a sandbox-only project has no orchestrator  |
| Variants             | Needs it: `./sandbox.sh --variant` runs it | Yes                            | -                                | Yes                                  | Yes                                  | Yes                           | No: there are no variants, but two branches     |
| Several reviewers    | Yes                                      | Yes                              | Yes                              | -                                    | Yes                                  | Yes                           | No: a sandbox-only project has no roles         |
| Own roles and definition | Yes                                      | Yes                              | Yes                              | Yes                                  | -                                    | Yes                           | No: a sandbox-only project has no roles         |
| Two agents           | Needs it: it connects to a unit run      | Yes                              | Yes                              | Yes                                  | Yes                                  | -                             | Yes: `--connect` takes the branch               |
| Sandbox alone        | No: as in the row of the sandbox         | No: as in the row of the orchestrator | No: as in the row of variants | No: as in the row of several reviewers | No: as in its row                   | Yes: `--connect` takes the branch | -                                            |

The implementer words the cells in full sentences of the document's style where the reason needs it, and keeps every
`No` cell with its reason (R3) and the sandbox alone combining with two agents alone (R11). The variants are given as
needing the sandbox because "Two implementations of one unit" of `SANDBOX.md`, which R7 follows, runs them with
`./sandbox.sh --variant`.

### The steps of each way

What each list holds, so that the commands are decided here and not by the implementer. `0007` is the unit in every
example, `feature-0007-<name>` its branch, and `master` the default branch, as the quick start of `README.md` writes
them.

* **The base flow** (R4):
    1. The specifier on the default branch, in a session of a harness started with the role as its agent,
       `claude --agent specifier`, or a session of `claude` asked to act as the specifier
    2. The approval, `npx agentrite approve 0007`, on the default branch
    3. The unit's branch cut by hand from the default branch: `git checkout -b feature-0007-<name> master`
    4. The planner: `claude`, asked to act as the planner for unit 0007, or `claude --agent planner` with that request
    5. The implementer, in a session of its own, as the planner
    6. The reviewer, in a session of another harness and model, as `opencode --agent reviewer`
    7. The implementer continued with the reviewer's findings, as `claude --continue`, and 6 and 7 repeated until no
       blocking finding is left
    8. `git checkout feature-0007-<name>`, for a reader who is not on the unit's branch, as after a unit run in the
       sandbox, then `npx agentrite complete 0007`, `git checkout master` and `git merge feature-0007-<name>`

   Around the list: that each role may run in a harness and on a model of its own, with the model given as the
   harness takes it; and a paragraph that names `npx agentrite run <role> <harness> <unit>` as the command that
   starts such a session for one role and one unit, linked to [agentrite run](COMMANDS.md#agentrite-run), with one
   example and without making the list use it
* **With the sandbox** (R5): after the approval, `./sandbox.sh 0007`, which cuts the unit's branch and opens a shell
  in the container; in that shell the planner, the implementer and the reviewer each in a session of a harness
  opened there, as in the base flow; `exit`, which brings the work back to the unit's branch on the host; then
  step 8 of the base flow. Links to [Running a unit](SANDBOX.md#running-a-unit) and
  [Getting the work back](SANDBOX.md#getting-the-work-back). Setup: `sandbox` `true`, which `init` writes without
  `--no-sandbox`, and Docker, linked to [Before the first run](SANDBOX.md#before-the-first-run)
* **With the orchestrator** (R6): on the host, the unit's branch cut as in step 3 of the base flow, then
  `npx agentrite orchestrate 0007`; in the sandbox, `./sandbox.sh 0007 npx agentrite orchestrate 0007
  --skip-permissions`; a run that stopped for the human resumed where it ran, with
  `npx agentrite orchestrate 0007 --resume` on the host and `./sandbox.sh 0007 npx agentrite orchestrate 0007 --resume
  --skip-permissions` in the sandbox, `--prompt` named for the human's words; then step 8 of the base flow. Links to
  [The orchestrator](ORCHESTRATOR.md#the-orchestrator), [How a run ends](ORCHESTRATOR.md#how-a-run-ends) and
  [On the host and in the sandbox](ORCHESTRATOR.md#on-the-host-and-in-the-sandbox). Setup: `orchestrator` naming a
  definition, which `init` writes without `--no-orchestrator`
* **With variants** (R7): two terminals, `./sandbox.sh 0007 --variant opus` and `./sandbox.sh 0007 --variant gpt`,
  each with the roles by hand as in the sandbox, or each with a command of the orchestrator, as
  `./sandbox.sh 0007 --variant opus npx agentrite orchestrate 0007 --skip-permissions`; the comparison with
  `git diff feature-0007-<name>--opus feature-0007-<name>--gpt`; `npx agentrite complete 0007` on the branch of the
  variant taken; the unit's branch moved to it with `git branch --force feature-0007-<name>
  feature-0007-<name>--opus`; the other variant's branch deleted with `git branch --delete --force`; the merge as in
  step 8. Links to [Two implementations of one unit](SANDBOX.md#two-implementations-of-one-unit). Setup: nothing
  beyond the sandbox
* **With several reviewers** (R8): by hand, each reviewer told that the review-merger merges its review, as in
  `npx agentrite run reviewer opencode 0007 --prompt "The review-merger merges your review of this round."` or the
  same request in a session, then the review-merger, `npx agentrite run review-merger claude 0007` or a session of it,
  then the implementer with the merged review; by the orchestrator, a definition whose round runs two reviewer steps
  followed by a step of the review-merger, shown as in "The definition" of `ORCHESTRATOR.md`, without its rules.
  Links to [The definition](ORCHESTRATOR.md#the-definition) and
  [The project's settings](SETUP.md#the-projects-settings). Setup: `review-merger` in `roles`, which `init` writes
* **With roles and a definition of the project's own** (R9): the role added in `roles` with its file committed and
  `npx agentrite refresh` run, linked to [Adding a role](SETUP.md#adding-a-role); by hand, the role taken on at its
  moment as R4 gives, as `opencode --agent security-reviewer` after the reviewer; by a definition, a copy of
  `node_modules/agentrite/orchestrator.json` named in `orchestrator`, or given for one run with
  `npx agentrite orchestrate 0007 --definition trial.json`. It shows one definition, in a block marked `json`, that
  runs the planner, then a repeat of the implementer and the reviewer, then a step of `security-reviewer`, with
  `harness`, `model` and `effort` set per step, and links to [The definition](ORCHESTRATOR.md#the-definition) for its
  form
* **Two agents on one unit** (R10): `./sandbox.sh 0007 claude` in one terminal, `./sandbox.sh --connect 0007
  opencode` in another, as the planner and then the implementer in one and the reviewer in the other,
  once the plan is committed; the first command ended last;
  then step 8 of the base flow. A paragraph says that the two share one clone and one branch, where variants have
  one each. Links to [Two agents on one unit](SANDBOX.md#two-agents-on-one-unit)
* **The sandbox without the change process** (R11): `npx agentrite init --sandbox-only claude`, linked to
  [Installing it into a project](SETUP.md#installing-it-into-a-project); `./sandbox.sh docs-rewrite claude`, which cuts
  the branch from the default branch and runs on a clone of it; `./sandbox.sh --connect docs-rewrite` for a second
  command; the merge of the branch with git. It says there is no specifier, approval, role or orchestrator, and
  links to [Running on a branch without the change process](SANDBOX.md#running-on-a-branch-without-the-change-process)
* **Combinations** (R12): one unit through every way of R4 to R10 at once, the commands in order, each step linking to
  the section of the way it comes from:
    1. The specifier and `npx agentrite approve 0007`, as the base flow
    2. The project's definition, `orchestrator.json` named in `orchestrator`, with a round of the implementer, two
       reviewers and the review-merger, and the project's `security-reviewer` after the repeat
    3. In two terminals, `./sandbox.sh 0007 --variant opus npx agentrite orchestrate 0007 --skip-permissions` and
       `./sandbox.sh 0007 --variant gpt npx agentrite orchestrate 0007 --skip-permissions --definition
       orchestrator-gpt.json`, the second a copy with other models
    4. In a third terminal, `./sandbox.sh --connect 0007 --variant opus`, a shell beside the first variant, as for
       `npx agentrite runs 0007` or `git log`
    5. The comparison, the completion on the variant taken, the move of the unit's branch, the deletion of the other
       branch and the merge, as in the section of variants

## Files

- `tests/workflows-document.test.mjs`: new; the shape of `WORKFLOWS.md` by R1 to R3 and R16
- `tests/document-links.test.mjs`: `WORKFLOWS.md` in `DOCUMENTS`, so that its links are judged (R16)
- `tests/package-documents.test.mjs`: `WORKFLOWS.md` among the documents the package ships, and in the list of
  `files` (R13)
- `WORKFLOWS.md`: new, by the outline above (R1 to R12, R16)
- `package.json`: `WORKFLOWS.md` in `files`, after `SETUP.md` (R13)
- `README.md`: a row of "What is here" and a line of "The documents" (R13)
- `AGENTS.md`: a row of the table of "The documents" and a bullet under it (R14, R15)

## Tasks

### Part 1: the tests

- [x] In `tests/package-documents.test.mjs`, add `WORKFLOWS.md` to the list of documents the loop of R19 of unit 0094
  checks, with a comment naming R13 of unit 0126, and add `'WORKFLOWS.md'` after `'SETUP.md'` in the list of `files`
  that `package.json keeps the one command and the files the package holds` expects (R13)
- [x] In `tests/document-links.test.mjs`, add `'WORKFLOWS.md'` to `DOCUMENTS` after `'SETUP.md'`, with the comment
  naming R16 of unit 0126 beside R26 of unit 0094 (R16)
- [x] Write `tests/workflows-document.test.mjs`, reading `WORKFLOWS.md` from the root, with these tests, each with a
  comment naming its requirement of unit 0126:
    - the `##` headings, outside fenced code, are exactly `The ways`, `How the ways combine`, the eight ways' headings
      of the outline and `Combinations`, in that order (R1, R3, R4 to R12)
    - the first table of the document stands before the second `##` heading and has one row per way, in the order of
      the eight sections, each row's last cell a link to `#` and the anchor of its section, by `headingAnchors` of
      `tests/document-links.mjs` (R3)
    - the section `How the ways combine` holds a table whose header names the seven ways after the base flow and has
      seven rows, and in which every cell that opens with `No` holds more than the word, a reason (R3)
    - each of the eight ways' sections holds the four `###` headings of the outline, in that order, and no other
      `###` heading (R2)
    - every line of a block marked `sh` that runs the kit's command runs it as `npx agentrite`, and no line of the
      document holds `npm run kit` or `node_modules/agentrite/scripts/agentrite.mjs` (R16)
    - no link of the document, by `markdownLinks` of `tests/document-links.mjs`, has a target that opens with `../`,
      `/` or `https://github.com/norareit/agentrite/blob/` (R16)
- [x] Run `npm test` and see the new and changed tests fail on the missing document and the missing entry of `files`,
  and nothing else fail

Commit point: `feature-0126 Test the shape and place of WORKFLOWS.md`.

### Part 2: the document

- [x] Write the opening of `WORKFLOWS.md`, the title and the paragraph of the outline, and `## The ways` with its
  table (R1, R3)
- [x] Write `## How the ways combine` with the sentence that the base flow is left out since every way adds to it,
  and the table of combinations above, its cells worded as the outline says (R3, R11)
- [x] Write `## The base flow` by the outline: its four subsections, the eight steps, the sentence on a harness and a
  model per role, the continued session of the implementer, and the paragraph naming `npx agentrite run` (R2, R4)
- [x] Write `## With the sandbox` (R2, R5)
- [x] Write `## With the orchestrator`, on the host and in the sandbox, with the resume (R2, R6)
- [x] Write `## With variants`, with and without the orchestrator, with the comparison, the completion, the take and
  the deletion (R2, R7)
- [x] Write `## With several reviewers`, by hand and by a definition, with the example round of two reviewers and the
  review-merger (R2, R8)
- [x] Write `## With roles and a definition of the project's own`, by hand and by a definition, with the example
  definition that adds `security-reviewer` as a step and sets a harness, a model and an effort per step, and the link
  to "The definition" (R2, R9)
- [x] Write `## Two agents on one unit`, with how it differs from variants (R2, R10)
- [x] Write `## The sandbox without the change process`, saying in `### Combines with` that it combines with two
  agents alone (R2, R11)
- [x] Write `## Combinations`, the five steps of the outline, each linking to the section of its way (R12)
- [x] Check every command, option, key and section the document names against the reference it links to: each
  option is in the table of its command in `COMMANDS.md`, each key in "The project's settings" of `SETUP.md`, each
  JSON example parses and holds only keys "The definition" of `ORCHESTRATOR.md` takes, and each example definition
  passes the form check of `npx agentrite orchestrate`: in a throwaway project in a temporary directory, with the
  example's roles in `roles` and its harnesses in `harnesses`, run the command with `--definition` on a unit that is
  `draft`, which judges the definition first and then refuses at the status, starting nothing. A refusal that names
  the definition is a fault of the example. Remove any option,
  refusal or exit status that repeats the reference beyond the step that uses it (R2)
- [x] Run `npm test`: the tests of part 1 that judge the document pass, and only the entry of `files` still fails

Commit point: `feature-0126 Describe the ways to use the kit in WORKFLOWS.md`.

### Part 3: its place among the documents

- [x] In `package.json`, add `"WORKFLOWS.md"` to `files` after `"SETUP.md"`. `package-lock.json` does not change,
  since it holds no `files` (R13)
- [x] In "What is here" of `README.md`, add the row `` `WORKFLOWS.md` `` after the row of `SETUP.md`, saying that it
  holds the ways to use the kit, what each is for, what is run for it and how they combine, padded to the table's
  columns (R13)
- [x] In "The documents" of `README.md`, add a line for [`WORKFLOWS.md`](WORKFLOWS.md) as the first item, with the
  question it answers, which way of using the kit fits the reader and what they run for it, since it is the
  document read before the references (R13)
- [x] In the table "The documents" of `AGENTS.md`, add the row of `WORKFLOWS.md` after that of `README.md`, with the
  question `Which way of using the kit fits me, and what do I run for it?` and what goes in it: the table of the
  ways, the table of how they combine, a section per way with what it gives, what it sets up, its commands in order
  and what it combines with, and the section of combinations. Pad the table's columns to the new widest cell (R14)
- [x] In the list under that table in `AGENTS.md`, add a bullet after the one on `COMMANDS.md`: a unit that adds,
  changes or removes a way of using the kit, or changes the commands a way of `WORKFLOWS.md` runs, changes
  `WORKFLOWS.md` in the same unit (R15)
- [x] Run `npm test`, and see every test pass

Commit point: `feature-0126 Ship WORKFLOWS.md and name it among the documents`.

### Part 4: the human's check of the finished unit

- [x] In step 8 of `## The base flow`, check out the unit's branch before `npx agentrite complete`, and say why, so
  that every way that ends by step 8 after a unit run in the sandbox runs `complete` on the unit's branch (R2, R5)
- [x] Run `npm test`, and see every test pass

## Verification

- [x] `npm test` passes, the new tests among it
- [x] No line of `WORKFLOWS.md`, of the tests or of the lines changed in `README.md` and `AGENTS.md` is longer than
  120 characters, but a line of a Markdown table: `awk 'length > 120 && !/^\|/' WORKFLOWS.md`, and the same for the
  other files, prints nothing
- [x] `WORKFLOWS.md` holds no em dash and no HTML
- [x] `npm pack --dry-run` lists `WORKFLOWS.md`
- [x] `npm run check-changes` passes, after the last commit
- [x] Every requirement R1 to R16 is ticked by a task above, and every task names a requirement

## Commit Points

- [x] `feature-0126 Test the shape and place of WORKFLOWS.md`, after part 1
- [x] `feature-0126 Describe the ways to use the kit in WORKFLOWS.md`, after part 2
- [x] `feature-0126 Ship WORKFLOWS.md and name it among the documents`, after part 3
- [x] `feature-0126 Check out the unit's branch before complete in WORKFLOWS.md`, after part 4
