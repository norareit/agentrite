# 0153 Ship the spec-reviewer in the package

## Approach

The work falls in four parts. The tests come first, the code they cover next, then the documents, and last the
diagram, which is generated on the host.

1. **The tests.** New tests pin what the unit adds: `init` and `config` write `spec-reviewer` after `review-merger`
   with the kit's path, a project without it is taken as it is, the package ships `roles/spec-reviewer.md` and every
   link of a kit role file leads to a file the package ships, and `extra-roles/` keeps only the security reviewer. The
   tests that pin the default file's roles move with it: the wrappers `init` and `refresh` list, the list
   `.agentrite/instructions.md` of the default file, the file `config` prints, and the fixtures of the kit's wrappers,
   which gain `spec-reviewer.md` for Claude Code and OpenCode. The test of this repository's own roles names the
   working tree's file.
2. **The role and the default file.** `extra-roles/spec-reviewer.md` moves to `roles/spec-reviewer.md` by
   `git mv`, its two links to `process.md` become `../process.md`, as in the kit's other role files, and nothing else
   of its words changes. The folded `description` of its front matter is broken at the places its wrapper breaks it,
   which the test of the kit's role files requires of every role of the default file. The words stay the same, and
   the block keeps its three lines. `templates/project/agentrite.json` gains `spec-reviewer` after `review-merger`,
   with the path `node_modules/agentrite/roles/spec-reviewer.md`. `init` and `config` both write this template, so
   nothing in `scripts/` changes, and no code makes the role one `roles` must hold. This repository's `agentrite.json`
   names `roles/spec-reviewer.md`, and `npm run kit -- refresh` rewrites its wrappers and `.agentrite/instructions.md`.
3. **The documents.** `SETUP.md`, `COMMANDS.md`, `WORKFLOWS.md`, `README.md`, `CONTRACTS.md` and `CONTRIBUTING.md`, by
   R5 to R9 and R11. In `WORKFLOWS.md` the spec review is written into step 1 of the base flow, not as a step of its
   own, so that no step is renumbered and every reference to a step names the step it named before (R8).
4. **The diagram.** The node of the roles in `diagrams/components.mmd` names the optional roles the kit ships, and the
   SVG is generated with `npm run diagrams`, which runs on the host only, since the sandbox cannot download the
   browser it renders in.

The texts the documents gain are decided here, so that the implementer writes them rather than re-deriving them:

* `README.md`, "What is here", the row of `roles/`: `The specifier, planner, implementer, reviewer, review-merger and
  spec-reviewer instructions`
* `CONTRIBUTING.md`, the row of `extra-roles/`: `The security reviewer, a role of this repository's own, which is not
  in the package`
* The node of the roles in `diagrams/components.mmd`: `<b>Roles</b><br/>specifier · planner · implementer ·
  reviewer<br/>optional: review-merger · spec-reviewer<br/>and roles the project adds`

## Files

- `roles/spec-reviewer.md`: moved from `extra-roles/spec-reviewer.md`, with the links to `../process.md` and the
  description folded as its wrapper folds it (R1, R2)
- `templates/project/agentrite.json`: `spec-reviewer` after `review-merger` (R3)
- `agentrite.json`: `spec-reviewer` names `roles/spec-reviewer.md` (R10)
- `.agentrite/instructions.md`, `.claude/agents/spec-reviewer.md`, `.opencode/agents/spec-reviewer.md`,
  `.codex/agents/spec-reviewer.toml`, `.junie/agents/spec-reviewer.md`, `.agents/agents/spec-reviewer.md`: as
  `npm run kit -- refresh` writes them (R10)
- `tests/agentrite-init.test.mjs`: the tests of R3 and R4, and the wrappers of `init codex`, `init junie` and
  `init agy` with `spec-reviewer`
- `tests/agentrite-settings.test.mjs`: the file `config` prints, with `spec-reviewer`
- `tests/agentrite-refresh.test.mjs`: the lines `refresh` prints, with the wrappers of `spec-reviewer`
- `tests/agentrite-instructions.test.mjs`: `DEFAULT_LIST`, with the line of `spec-reviewer`
- `tests/agentrite-roles.test.mjs`: the comment on `KIT_ROLE_NAMES`, and the files of the test of `parallelizable`
- `tests/fixtures/claude-agents/spec-reviewer.md`, `tests/fixtures/opencode-agents/spec-reviewer.md`: new, the
  wrappers the kit writes for the role at the kit's path
- `tests/agentrite-run.test.mjs`, `tests/agentrite-config.test.mjs`, `tests/agentrite-definition.test.mjs`,
  `tests/settings-update.test.mjs`: the lists and counts of the default file's roles that the spec-reviewer changed
- `tests/repository-own-files.test.mjs`: the tests of R1 and R2, and the path of the spec-reviewer in the test of the
  installed release's roles (R10)
- `SETUP.md`: the default file, "The project's settings", "Adding a role", "Updating a project to a newer kit" (R5, R6)
- `COMMANDS.md`: the sections of `init` and `config` (R7)
- `WORKFLOWS.md`: step 1 of the base flow (R8)
- `README.md`: the row of `roles/` in "What is here" (R9)
- `CONTRACTS.md`: the "Stated at" of C12, C13 and C27 (R9)
- `CONTRIBUTING.md`: the row of `extra-roles/`, and "The kit's own copy of the kit" (R11)
- `diagrams/components.mmd`, `diagrams/components.svg`: the node of the roles (R12)

## Tasks

### Part 1: the tests

- [x] In `tests/agentrite-init.test.mjs`, beside the tests of 0125 R19, test that `init claude opencode` with no
  `agentrite.json` writes `roles` with the keys `specifier`, `planner`, `implementer`, `reviewer`, `review-merger`
  and `spec-reviewer` in that order, `spec-reviewer` with the path `node_modules/agentrite/roles/spec-reviewer.md`,
  prints `wrote .claude/agents/spec-reviewer.md` and `wrote .opencode/agents/spec-reviewer.md`, and that the Claude
  Code wrapper opens its body with ``Read `node_modules/agentrite/roles/spec-reviewer.md` in`` (R3)
- [x] In `tests/agentrite-init.test.mjs`, test that a project whose `agentrite.json` is the default file without
  `spec-reviewer` is taken by `init` with no argument and by `refresh`, both exiting 0, that neither writes a wrapper
  of the spec-reviewer, and that `agentrite.json` is byte for byte as it was written after both (R4)
- [x] In `tests/agentrite-init.test.mjs`, add `spec-reviewer` after `review-merger` to the wrappers the tests of
  `init codex`, `init junie` and `init agy` expect (R3)
- [x] In `tests/agentrite-settings.test.mjs`, add the line
  `"spec-reviewer": "node_modules/agentrite/roles/spec-reviewer.md"` after the review-merger's to the file `config`
  is expected to print, with the comma the review-merger's line then takes (R3)
- [x] In `tests/agentrite-refresh.test.mjs`, add `wrote .claude/agents/spec-reviewer.md` and
  `wrote .opencode/agents/spec-reviewer.md` after the lines of the review-merger to the lines the test near line 391
  expects, and to any other list of the default file's wrappers that the suite then shows to fail (R3)
- [x] In `tests/agentrite-instructions.test.mjs`, add to `DEFAULT_LIST`, after the review-merger's line, the line of
  the spec-reviewer in the same form, its link text and target `node_modules/agentrite/roles/spec-reviewer.md` and
  `../node_modules/agentrite/roles/spec-reviewer.md`, split across two strings as the review-merger's is (R3)
- [x] Write `tests/fixtures/claude-agents/spec-reviewer.md` and `tests/fixtures/opencode-agents/spec-reviewer.md` in
  the form of the fixtures of the review-merger: the description of the spec-reviewer folded as the kit folds it, and
  the body that reads `node_modules/agentrite/roles/spec-reviewer.md`. Compare them with
  `.claude/agents/spec-reviewer.md` and `.opencode/agents/spec-reviewer.md` of this repository, which differ only in
  the path and its wrapping (R3)
- [x] In `tests/agentrite-roles.test.mjs`, say in the comment on `KIT_ROLE_NAMES` that the default file holds the four
  roles it requires, the review-merger and the spec-reviewer, and in the test of `parallelizable` push only
  `extra-roles/security-reviewer.md` after the files of `KIT_ROLE_NAMES` (R1)
- [x] In `tests/repository-own-files.test.mjs`, beside the test that the package leaves `extra-roles` out, test that
  `roles/spec-reviewer.md` exists, that `files` of `package.json` holds `roles`, and that `extra-roles/` holds
  `security-reviewer.md` and no other file (R1)
- [x] In `tests/repository-own-files.test.mjs`, test that every link of every file under `roles/`, read with
  `markdownLinks` of `tests/document-links.mjs`, that is not an address and not an anchor alone, resolves from
  `roles/` to a file that exists and that `files` of `package.json` ships, by an entry equal to the path or to a
  directory that holds it (R2)
- [x] In `tests/repository-own-files.test.mjs`, in the test of the installed release's roles, expect
  `roles/spec-reviewer.md` as the path of `roles[5]`, and name the test after what it checks, the spec reviewer
  naming the working tree's file (R10)
- [x] Run `npm test`, and see that the tests failing are only the ones this part added or changed
- [x] Commit the tests of part 1

### Part 2: the role and the default file

- [x] Move `extra-roles/spec-reviewer.md` to `roles/spec-reviewer.md` with `git mv` (R1)
- [x] In `roles/spec-reviewer.md`, change the links `../node_modules/agentrite/process.md` of lines 18 and 102 to
  `../process.md`, and change no other word (R2)
- [x] In `roles/spec-reviewer.md`, break the lines of the folded `description` where `.claude/agents/spec-reviewer.md`
  breaks them, keeping its words and its three lines (R2)
- [x] Run `npx agentrite wrap roles/spec-reviewer.md`, and check with `git diff -M --stat` and `git diff -M` that the
  move changes the two links and the breaks of the description alone (R2)
- [x] Add `"spec-reviewer": "node_modules/agentrite/roles/spec-reviewer.md"` to `roles` of
  `templates/project/agentrite.json`, after `review-merger` (R3)
- [x] In this repository's `agentrite.json`, change the path of `spec-reviewer` to `roles/spec-reviewer.md`, run
  `npm run kit -- refresh`, and check that it rewrote the five wrappers of the spec-reviewer and
  `.agentrite/instructions.md` to name `roles/spec-reviewer.md`, and changed nothing else (R10)
- [x] Run `npx agentrite refresh`, the working tree's, and check that it changes none of those files (R10)
- [x] Run `npm test`, see it pass, and commit part 2

### Part 3: the documents

- [x] In `SETUP.md`, add the line of the spec-reviewer after the review-merger's in the default file under "The
  project's settings", and in its bullet on `standards` and `roles` say that the file `config` and `init` write holds
  the review-merger and then the spec-reviewer after the four, neither of which any command requires, so that a
  project may take either out (R5)
- [x] In "Adding a role" of `SETUP.md`, say below the table that the spec reviewer its first row names is one the kit
  ships, `node_modules/agentrite/roles/spec-reviewer.md`, which `init` and `config` write into `roles` (R5)
- [x] In "Updating a project to a newer kit" of `SETUP.md`, reword the paragraph of the review-merger so that a
  project adds it only if it wants it, and add after it a paragraph in the same form: a project that wants the
  spec-reviewer, which reviews the spec of a draft unit before the human approves it, and whose `agentrite.json` lacks
  it, adds it to `roles` after the four, and after the review-merger where `roles` holds it, with the file committed
  and `npx agentrite refresh` run after, and the line
  `"spec-reviewer": "node_modules/agentrite/roles/spec-reviewer.md"` in a `json` block. Say nothing of a project's
  copy of its own (R6)
- [x] In the section of `init` in `COMMANDS.md`, say beside the review-merger that `roles` holds, after it, the
  spec-reviewer with the path of the kit's `roles/spec-reviewer.md`, which no command requires there and a project may
  take out. In the section of `config`, say that the default file's `roles` holds the four roles, the review-merger and
  the spec-reviewer, and that no command requires the two. Leave the rows of `init` and `config` in the table at the
  top as they are, since neither names the roles (R7)
- [x] In step 1 of the base flow of `WORKFLOWS.md`, after its code block, say that the spec-reviewer may then review
  the spec, before the approval and on the default branch, in a session of a harness started with the role as its
  agent or with `npx agentrite run spec-reviewer opencode 0007`, and that the specifier takes its findings with you,
  as a code block of the `run` command. Add no step, and check with `grep -n "step" WORKFLOWS.md` that every reference
  to a step of the base flow names the step it named before (R8)
- [x] In "What is here" of `README.md`, write the row of `roles/` as the Approach gives it, and keep the table aligned
  (R9)
- [x] In `CONTRACTS.md`, change `extra-roles/spec-reviewer.md` to `roles/spec-reviewer.md` in the "Stated at" of C12,
  C13 and C27, and check each line number they give against `roles/spec-reviewer.md`, correcting those that the move
  shifted (R9)
- [x] Run `grep -rn "extra-roles/spec-reviewer" --exclude-dir=node_modules --exclude-dir=changes --exclude-dir=.git
  --exclude-dir=.reviews .`, and check that the only matches left are in sections of `CHANGELOG.md` of earlier
  releases (R9)
- [x] In "What the repository holds besides the package" of `CONTRIBUTING.md`, write the row of `extra-roles/` as the
  Approach gives it. In "The kit's own copy of the kit", say that the root's `roles` holds the kit's roles of the
  installed release's default file, then the spec-reviewer naming the working tree's `roles/spec-reviewer.md`, then
  the security reviewer, and that the spec-reviewer's path is an exception to the root's files changing only when the
  repository moves to the release that holds the change (R11)
- [x] Run `npx agentrite wrap` on every Markdown file of this part, check that the lines it leaves are of 120
  characters at most, but for table rows, and that no document holds HTML
- [x] Run `npm test`, see it pass, and commit part 3

### Part 4: the diagram

- [x] In `diagrams/components.mmd`, write the label of the node `roles` as the Approach gives it, and commit the
  source (R12)
- [ ] Run `npm run diagrams` on the host, check that `diagrams/components.svg` shows the new label and that
  `diagrams/workflow.svg` is unchanged or only regenerated, and commit the SVG. In the sandbox, where the command
  cannot run, leave this task open, log in `record.md` that the SVG waits for the host, and name it to the human, as
  unit 0130 did. A review of the unit follows the commit of the SVG (R12)

## Verification

- [ ] `npm test` passes on the final tree, and its result is logged in `record.md`
- [ ] `npm run check-changes` passes on the final tree
- [ ] `npm run kit -- refresh` prints `up to date` for every file it writes at the root
- [ ] Every requirement R1 to R12 is traced to a ticked task above, and the trace is logged in `record.md`

## Commit Points

- [x] The tests of part 1, before the code they cover
- [x] The role file, the default file and this repository's settings and wrappers of part 2
- [x] The documents of part 3
- [x] The diagram's source of part 4
- [ ] The SVG of the diagram, generated on the host
