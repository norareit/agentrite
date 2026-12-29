# ROLES.md explains the roles

## Approach

The unit is one new document, edits to six existing ones, one line of `package.json` and tests. No code changes.

### The outline of ROLES.md

After the title and one sentence on what the document answers, its headings are these and no others:

* `## Overview`
* `## The core roles`, with `### specifier`, `### planner`, `### implementer` and `### reviewer`
* `## The optional roles`, with `### spec-reviewer` and `### review-merger`
* `## Replacing and adding roles`

Each `###` section opens with a paragraph on what the role is for, and then holds the five parts as `####` headings:
"When it runs", "What it is given and what it produces", "What it may change", "The status it sets" and "The model for
it". The anchors of the repeated headings are numbered, so nothing links to one of them: a link goes to the role's
heading.

`process.md`, the role files and `orchestrator.json` are named in code spans and not linked, as the other documents do.
A link goes to a document at the root, relative to it, so that it reads the same in the package, on GitHub and on the
website.

### What the sections say

The sources are the files under `roles/` and `process.md` of the working tree, read again as each section is written.
These points are easy to get wrong:

* **A unit the role may not work on.** Only two role files give an answer for a unit's status or documents. The
  spec-reviewer says the status and stops, writing nothing. The implementer stops and says what is missing when an
  approved unit lacks the plan, or for a bug the entry that it needs none. For the other four the section says what
  holds and invents no refusal:
    * specifier: its file names no status it refuses. By `process.md` the spec of an `implemented` or `cancelled` unit
      is frozen, and the change is a new unit that supersedes it
    * planner: it is given an `approved` unit, and its file says nothing of another status. Where the spec is unclear,
      contradicts itself or no longer fits the tree, it stops and logs what it found, and the unit goes back to the
      specifier and the human. A task has no plan
    * reviewer: its file names no status it refuses. It runs once the implementation is committed, at `in-progress`
    * review-merger: it merges nothing when there is no source review to merge, when the work changed since the newest
      source review, or when the human decided a finding after the oldest one, and says which
* **The specifier after the approval.** It corrects the spec on the unit's branch. Neither file says what becomes of
  the status then, so the section says only that it leaves a unit it writes at `draft`
* **The implementer and `implemented`.** Outside the orchestrator it may leave a unit there that meets the bar of
  `process.md`. In a step of the orchestrator it sets nothing later than `in-progress`
* **The ways a role is run.** `agentrite run` takes a unit that has a directory, so the specifier of a new unit is
  started in a session. The orchestrator starts from an `approved` unit, so the work before the approval is run in the
  two other ways
* **Models.** The kinds and reasons are those of the spec's decision on models. The default definition holds
  no step of the review-merger, so `orchestrator.json` is named for the planner, the implementer and the reviewer alone
* BTR2 and BTR3 were left out, so the document has no diagram and does not mention `parallelizable`

### Forms

Where a section mentions a form, it links to the entry that gives it and quotes none of it:

| Mentioned in               | Form                               | Entry of `CONTRACTS.md`, or section of `ORCHESTRATOR.md` |
|----------------------------|------------------------------------|----------------------------------------------------------|
| Every role                 | An entry of the record             | C2                                                       |
| All but specifier, planner | The files of `.reviews/`           | C12                                                      |
| planner                    | The entry that a bug needs no plan | C29                                                      |
| implementer                | The declines, proposed and not     | C6 and C36                                               |
| reviewer                   | Its entry, and a source review's   | C3 and C4                                                |
| review-merger              | Its entry, and how it ends a step  | C5, and "The outcome of a step"                          |
| spec-reviewer              | Its labels and entry               | C27                                                      |

### The places of R14

These are all the places where the three documents speak of the four, by a search for "four" and for paragraphs that
name all four roles. Only the first mention in each changes, to "core roles":

* `SETUP.md`, nine: the paragraph on the list `.agentrite/instructions.md` in "How the kit's instructions reach an
  agent"; in "The project's settings", the item on `standards` and `roles`, and the end of the item on the name of a
  role; the first paragraph of "Replacing a role or the standards"; in "Adding a role", the first paragraph, the
  paragraph "It is added by its name" and the item "which of the four roles it runs before or after"; in "Updating a
  project to a newer kit", the paragraphs on the review-merger and on the spec-reviewer
* `COMMANDS.md`, three: the item of "agentrite init" on writing the file, and the paragraphs of "agentrite config" and
  "agentrite roles" that say what `roles` holds and which roles come first
* `WORKFLOWS.md`, one: "Use it when" of "With roles and a definition of the project's own"

## Files

- `ROLES.md`: new, the document
- `package.json`: `ROLES.md` in `files`, between `ORCHESTRATOR.md` and `SETUP.md`
- `README.md`: the list of what the kit holds, "How it works", "The documents" and "What is here"
- `SETUP.md`, `WORKFLOWS.md`: the pointers of R13 and the words of R14
- `COMMANDS.md`: the words of R14
- `standards.project.md`: the row and the rule
- `tests/roles-document.test.mjs`: new, the sections of `ROLES.md`
- `tests/document-links.test.mjs`: the links from and to `ROLES.md`
- `tests/document-links.mjs`: how a path of a link is read, and the links to a Markdown file that does not exist
- `tests/package-documents.test.mjs`: the package holds `ROLES.md`

## Tasks

Tests:

- [x] In `tests/package-documents.test.mjs`, add `ROLES.md` to `SHIPPED_DOCUMENTS` and, between `ORCHESTRATOR.md` and
  `SETUP.md`, to the list that `packageJson.files` is compared with (R1, R12)
- [x] Write `tests/roles-document.test.mjs`, on `headings` of `tests/markdown.mjs`. It tests that the `##` headings are
  the four of the outline, in order; that the `###` headings under "The core roles" are `ROLE_NAMES` of
  `scripts/agentrite-roles.mjs`, in order; that the `###` headings of both groups together are, as a set and with none
  twice, the names of the files under `roles/`, read from the directory; and that the `####` headings of each role are
  the five of R4, in order. A failure names the role (R3, R4, R12)
- [x] In `tests/document-links.test.mjs`, add `ROLES.md` and `CONTRACTS.md` to `DOCUMENTS`. `CONTRACTS.md` is not
  judged today, and `ROLES.md` links to its entries. Its own links have no fault on this tree (R12)
- [x] There, test that every link of `ROLES.md` that is no `https:` address names a file that exists and a heading it
  holds: `linkFaults` with the targets of `ROLES.md` itself as the names, since with `DOCUMENTS` a mistyped file name
  is not judged (R12)

The document:

- [x] Add `ROLES.md` to `files` of `package.json` (R1)
- [x] Write the title and "Overview" of `ROLES.md`: the four core roles and their stages, the optional roles, with the
  sentence that an optional role is an extra role as "Adding a role" of `SETUP.md` defines one, which the kit ships; one
  table of the six with when each runs and what it produces; the branch each works on; and the three ways to run a role,
  linking to "The base flow" of `WORKFLOWS.md`, "agentrite run" of `COMMANDS.md` and the start of `ORCHESTRATOR.md`
  (R1, R2)
- [x] Write the four sections of "The core roles", by "What the sections say" and "Forms" above (R3, R4, R5, R6, R7)
- [x] Write the two sections of "The optional roles", the same way (R3, R4, R5, R6, R7)
- [x] Write "Replacing and adding roles", with links to "Replacing a role or the standards" and "Adding a role" of
  `SETUP.md`, and that the document describes the roles as the kit ships them, so that a project which replaced one
  reads its own file (R8)
- [x] Check each statement of `ROLES.md` on a role against its file under `roles/` and `process.md`, and each point of
  R5 against the section that has to say it. Correct what differs (R5)

The other documents:

- [x] In `README.md`, have the list of what the kit holds say "four opinionated core roles", named as today, and that
  the kit ships optional roles besides, linking to `ROLES.md`. In "How it works", say "four core roles" before the table
  and in the paragraph "Each of the four roles", keep the table, and say after it that the kit ships optional roles that
  run within a stage, linking to `ROLES.md`. Name no optional role in either (R9)
- [x] In `README.md`, add to "The documents" a line for `ROLES.md`, after that of `SETUP.md`, with the question "what
  does each role do, and what may it change?". In "What is here", add its row after that of `SETUP.md`, and have the row
  of `roles/` say that it holds the instructions of the four core roles and of the optional roles (R9)
- [x] In `standards.project.md`, add the row of `ROLES.md` after that of `SETUP.md`, with the question and the content
  R10 gives, and the rule of R11 to the list below the table, after the rule on `HARNESSES.md` (R10, R11)
- [x] Add a line that points to `ROLES.md` for what the shipped roles do to "Replacing a role or the standards" and
  "Adding a role" of `SETUP.md`, and to "Set up" of "The base flow" of `WORKFLOWS.md` (R13)
- [x] Change the thirteen places under "The places of R14" to say "core roles" at the first mention, and nothing else
  of what they say. Search the three documents for "four" again afterwards, in case the tree changed (R14)

Review findings, added after the review of `3c617f32`:

- [x] Test that a role's section outside the two groups is counted, and count it (R12, `S3`)
- [x] Test that a link written as `./ROLES.md` is judged and that a link to a Markdown file that does not exist fails,
  and judge both (R12, `S4`)
- [x] In `ROLES.md`, correct the specifier's status, the reviewer's delta review and the sentence on the outcome of a
  merger step, and add the missing links to entries of `CONTRACTS.md` (R5, R7, `S1`, `S2`, `S5`, `P1`, `C2`)
- [x] Name the variable of the link test of `ROLES.md` in full (`C1`)

Review findings, added after the review of `23dc94b9`:

- [ ] Test that a broken link to `ROLES.md` fails from any document at the root, and judge them all (R12, `S4`)
- [ ] Test that a role's section outside the two groups is held to the five headings, and hold it to them (R12, `S6`)
- [ ] Correct the comment on the link test of `ROLES.md` (`C3`)

## Verification

- [x] `npx rumdl fmt` was run on the Markdown files of each commit before it, and no line it leaves alone is over 120
  characters but the rows of tables
- [x] `npm test` passes on the final tree
- [x] `npm run check-changes` passes on the final tree, committed
- [x] `npm pack --dry-run` lists `ROLES.md`
- [x] `ROLES.md` holds no id and no version of a model, no HTML and no em dash
- [x] The diff touches nothing under `roles/`, `templates/` or `scripts/`, nor `process.md`, `standards.md` or
  `CHANGELOG.md`

## Commit Points

- [x] The tests, before the document. The tests of `package.json` and of `ROLES.md` fail there, and every other passes
- [x] `ROLES.md` with its line in `package.json`. The suite passes from here on
- [x] `README.md`, `standards.project.md` and the pointers of R13
- [x] The words of R14
