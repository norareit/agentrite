# The project's standards are a list of files, and a rule of AGENTS.md does not block

## Approach

**A string becomes a list at the boundary.** `parseSettings` of `scripts/agentrite-settings.mjs` returns `standards` as
a list for either form, and everything past it takes `string[]`. Two exported functions hold the rule:
`areStandards(value)`, true for a path of the form or a list of one or more of them, and `standardsPaths(value)`, the
list of a value that holds. The key `standards` of `KEYS` uses the first, with the `must` "a list of one or more paths,
each the path of a file, relative to the project root, that does not lead outside the project, or one such path as a
string".
`checkKey` words the refusal, which prints the whole value as it does for `harnesses`. `checkSettingsFiles` gives one
pair `['standards', path]` for each path, so the message on a missing file keeps its words and names the one path.
`settingsText` writes the list on one line, as `harnesses`. No command rewrites an `agentrite.json` that exists, so
nothing more is needed for R2.

**The five files.** `instructionPaths(standards)` becomes `[PROCESS_PATH, ...standards]`, and every writer, judge and
`skipped` line follows from it. `isOwnStandards(standards)` is true when no path of the list normalizes to the kit's
file. The notices of the kit's standards name the list as `standards.join(' and ')`, the way the `skipped` lines join
paths. Every text for a list of one stays byte for byte what it is.

**`CLAUDE.md` keeps its placeholder.** The template's line stays `@{{standards}}`, filled with `standards.join('\n@')`.
`startup-context.mjs` fills the templates of older revisions with the working tree's `processFiles`, and `fillTemplate`
throws for a placeholder without a value, so a renamed placeholder would break `npm run startup-context -- <tag>` of
`RELEASING.md`. A comment at the fill says so.

**A path stands whole.** Only `.codex/config.toml` and `.junie/AGENTS.md` are judged by a path anywhere in a text.
`CLAUDE.md` is judged by whole lines, `opencode.json` by the entries of its list or by the path in quotes, and
`.agents/AGENTS.md` by `](../<path>)`, closed at both ends. In `pathsLacked` and `namesKitStandards` the parameter
`written` is replaced by `names: (text: string, path: string, paths: string[]) => boolean`, which each module gives.
`paths` are those the file is judged for, since a space or an `@` may stand within a path, which the text alone cannot
show:

* `agy.mjs`: the text holds `](../<path>)`, as today, so an import and a link in a sentence both name the path
* `junie.mjs`: `holdsWholePath(text, path, paths)`, a new export of `scripts/agentrite-instructions.mjs`
* `codex.mjs`: `holdsWholePath(tomlUnescaped(text), path, paths)`. `tomlUnescaped` gives `\b`, `\t`, `\n`, `\f` and `\r`
  as white space, `\uXXXX` as its character, and any other escaped character as itself. Without it the `n` of an escaped
  line break, or the backslash of `\"`, would count as part of the path beside it

`holdsWholePath` looks at every occurrence, by `indexOf`. One counts when the character before it is none of a letter, a
mark, a digit and `_ - . / \ ~ + % # $ &`, and what follows it is neither one of these other than `.`, nor a `.`
followed by one of them. An `@` before it goes on the path only where one of these stands before the `@`, and an
occurrence within one of `paths` does not count, but for one that is the path behind the `- ` of a list item. So a path
that ends a sentence counts, and `standards.md.bak` does not hold `standards.md`. By the words of R7, `./docs/rules.md`
and `../docs/rules.md` in a file are longer paths and do not name `docs/rules.md`.

**`npm run startup-context`** reads `standards` with its own check. It takes both forms through `areStandards` and
`standardsPaths`, and counts each file as an item of its own.

**What agents read.** The wording to write, wrapped as the files are:

* `process.md`, opening: the standards are "the files `.agentrite/instructions.md` names", and "What is specific to a
  project is in standards files of its own and in its `AGENTS.md`"
* `process.md`, "Where instructions belong" (R11):
  "A project's rule on what the committed result must look like, which the diff and the commits show, goes in a
  standards file. Where things are, which command to run and how an agent acts go in its `AGENTS.md`."
* `process.md`, after the two blocking cases, beside "Every other finding does not block" (R10):
  "A rule of a project's `AGENTS.md` is neither case, so a finding that rests on one alone does not block."
* `standards.md`, opening: what is specific to a project is in standards files of its own and in its `AGENTS.md`
* the role files and `extra-roles/security-reviewer.md`: "The standards are the files `.agentrite/instructions.md`
  names".
  `roles/review-merger.md` says neither of the two things of R12, so it is checked and stays as it is

**The move.** The five sections go to `standards.project.md` in the order they have, under a title and one sentence that
says what the file is. It stands at the root as `AGENTS.md` does, so every relative link resolves unchanged. The root's
`agentrite.json` and `.agentrite/instructions.md` are not touched.

## Files

- `scripts/agentrite-settings.mjs`: the two functions, the key, the type, `checkSettingsFiles` and `settingsText`
- `scripts/agentrite-instructions.mjs`: lists, `holdsWholePath`, `names`, one item per standards file
- `scripts/agentrite-harness.mjs`: the types of `instructions.init` and `instructions.refresh`
- `scripts/harnesses/claude.mjs`, `opencode.mjs`, `codex.mjs`, `junie.mjs`, `agy.mjs`: lists, the notices, `names`
- `scripts/agentrite.mjs`: the types, and the fill of `CLAUDE.md`
- `startup-context.mjs`: both forms, one item per file
- `templates/project/agentrite.json`, `templates/project/CLAUDE.md`, `templates/project/AGENTS.md`
- `process.md`, `standards.md`, `roles/specifier.md`, `roles/planner.md`, `roles/implementer.md`, `roles/reviewer.md`,
  `roles/spec-reviewer.md`, `extra-roles/security-reviewer.md`
- `standards.project.md`: new
- `AGENTS.md`, `CLAUDE.md`, `opencode.json`, `.codex/config.toml`, `.junie/AGENTS.md`, `.agents/AGENTS.md`
- `README.md`, `SETUP.md`, `COMMANDS.md`, `CONTRACTS.md`, `CONTRIBUTING.md`, `HARNESSES.md`, `RELEASING.md`
- `tests/agentrite-settings.test.mjs`, `tests/agentrite-config.test.mjs`, `tests/agentrite-instructions.test.mjs`,
  `tests/agentrite-harness.test.mjs`, `tests/agentrite-init.test.mjs`, `tests/agentrite-refresh.test.mjs`,
  `tests/contracts.test.mjs`, `tests/startup-context.test.mjs`, `tests/security-audit-scripts.test.mjs`
- `changes/0200-standards-as-a-list-of-files/record.md`: the account of the move

## Tasks

### The tests

- [x] In `tests/agentrite-settings.test.mjs`, test that `parseSettings` gives a list for a string, a list of one and a
  list of two in their order, and refuses `5`, `null`, `{}`, `[]`, `["a.md", 5]`, `["a.md", ""]`, `["a.md", "../x.md"]`
  and a missing key with the message of "Approach". Test that `readSettings` names the first path of the list that names
  no file, before one of `orchestrator`, and that `settingsText` writes the list on one line (R1, R2, R3, R9)
- [x] In `tests/agentrite-config.test.mjs`, change the pinned line of the default file to
  `"standards": ["node_modules/agentrite/standards.md"],` (R1, R9)
- [x] In `tests/agentrite-instructions.test.mjs` and `C26` of `tests/contracts.test.mjs`, give the functions lists, and
  test the list of the instruction files for two standards files, one item each, in their order, with the sentence on
  the whole set of rules (R4, R9)
- [x] In `tests/agentrite-instructions.test.mjs`, test `holdsWholePath`: at the start and the end of a text, in
  backticks, quotes and a list item, before the `.` of a sentence, not at the end of a longer path, not before `.bak` or
  a letter, and true for a text that holds a longer path and then the path itself (R7, R9)
- [x] In `tests/agentrite-harness.test.mjs`, give `init` and `refresh` lists, and test for each of the five files the
  notices of `init` and of `refresh` where it lacks one of two standards files, and where it lacks `standards.md` while
  it names `node_modules/agentrite/standards.md`, and the `skipped` line that names every path. Test a `CLAUDE.md` that
  lacks `@AGENTS.md` alone, a `.agents/AGENTS.md` that names a path by a link in a sentence, and a `.codex/config.toml`
  that holds its paths between `\n` and between `\"` (R7, R9)
- [x] In `tests/agentrite-harness.test.mjs`, test for each of the five files the notice of the kit's standards: printed
  for a list of two files of the project's own, naming both, and not printed for a list that holds the kit's file,
  written with and without `./` (R8, R9)
- [x] In `tests/agentrite-init.test.mjs`, test that `init` with a list of two writes each of the five files whole as R5
  gives it, that it writes them for a string and for a list of the kit's one file as it does today, that it amends an
  `opencode.json` that lacks one of two, and that it neither writes nor judges a file of a harness the project does not
  use (R5, R6, R7, R9)
- [x] In `tests/agentrite-refresh.test.mjs`, test that `refresh` with a string leaves `agentrite.json` byte for byte as
  it is and prints no notice for it, that with a list of two it writes the list with both items, and that it says
  nothing of the file of a harness the project does not use (R2, R4, R7, R9)
- [x] In `tests/startup-context.test.mjs`, test the counts of two standards files as two items in their order, a string
  and a list taken from `agentrite.json`, and the refusal of one that is neither. In
  `tests/security-audit-scripts.test.mjs`, take the paths of `standards` of the root's `agentrite.json` in either form
  (R2)
- [x] Run the changed test files, see that only new and changed assertions fail, and commit them alone

### The setting and the files

- [x] Add `areStandards` and `standardsPaths`, and change the key, the type, `parseSettings`, `checkSettingsFiles` and
  `settingsText` (R1, R2, R3)
- [x] Make `standards` of `templates/project/agentrite.json` the list of the kit's one file (R1)
- [x] Change `instructionPaths`, `isOwnStandards`, `pathsLacked`, `namesKitStandards` and `instructionsList` to lists,
  and add `holdsWholePath` (R4, R7, R8)
- [x] Change the five harness modules and the types of `agentrite-harness.mjs` to lists, with `names` and
  `tomlUnescaped` as "Approach" says. Copilot CLI shares the instructions of Claude Code: check that it follows (R5, R6,
  R7, R8)
- [x] Fill `CLAUDE.md` with every standards file in `processFiles` of `scripts/agentrite.mjs`, with the comment on the
  placeholder, and change the types there (R5, R14)
- [x] Change `readKitSettings`, `startupCounts` and `instructionItem` of `startup-context.mjs` (R2)
- [x] Run the full suite, and commit

### What agents read

- [x] Write the sentences of R10 and R11 into `process.md`, each once, and change its opening. Leave the two blocking
  cases as they are (R10, R11, R12, R16)
- [x] Change the opening of `standards.md`, the five role files, and `extra-roles/security-reviewer.md`. Check
  `roles/review-merger.md` and leave its rule on when a merged finding blocks (R12, R15, R16)
- [x] In `templates/project/CLAUDE.md`, have the sentence on `AGENTS.md` say where things are, which command to run and
  how an agent acts in this project, and change nothing else (R12, R14)
- [x] Rewrite the comment under "Specific to this project" of `templates/project/AGENTS.md`: what goes there by R11, as
  how the project's tests are run, and that a rule on the committed result goes in a standards file that `standards` of
  `agentrite.json` names. Check the rest of the template against R12 (R12, R13)
- [x] Find by `git log -S` the commits that wrote each reworded text, among them those of units 0010, 0054, 0121 and
  0153, check the new words against the requirements of their units, and log in `record.md` the units and commits (R28)
- [x] Run the full suite, and commit

### This repository's standards

- [x] Write `standards.project.md` with the five sections of `AGENTS.md`, each whole, "Line limit" under "General
  guidelines", and remove them from `AGENTS.md` (R21, R22, R23)
- [x] In "The length of the kit's instructions", have the files in scope name this `standards.project.md` and
  `AGENTS.md`. In "Ways of working" of `AGENTS.md`, have the pointer to the line limit name `standards.project.md`. Look
  through both files for any other sentence that names its own file or points at a section now in the other, and change
  only those (R23, R24)
- [x] Name `standards.project.md` after the kit's `standards.md` in `CLAUDE.md`, as a line `@standards.project.md`, in
  `opencode.json`, `.codex/config.toml` and `.junie/AGENTS.md`. In `CLAUDE.md`, have the opening sentence and the list
  of where instructions live name the new file, and the count of places follow (R25)
- [x] Below the two imports of `.agents/AGENTS.md`, add a sentence that says to read `standards.project.md`, linked to
  `../standards.project.md`, before anything else and to follow it, with no `@` before the link (R25)
- [x] Have "The length of the kit's instructions" in step 3 of `RELEASING.md` be of `standards.project.md`. Search every
  document, script, test and `.claude/` for another pointer to one of the five sections, and leave those to sections
  that stay (R29)
- [x] In `CONTRIBUTING.md`, add the row of `standards.project.md` to "What the repository holds besides the package",
  and have the rows of `CLAUDE.md`, `opencode.json`, `.codex/`, `.junie/` and `.agents/` stay true. In "The kit's own
  copy of the kit", say that these files name it already, and that `standards` of the root's `agentrite.json` names it
  once the repository moves to the release that holds this unit (R27, R29)
- [x] Log in `record.md`, section by section, where each moved section is, and each sentence whose words changed with
  why (R28)
- [x] Run the full suite, and commit

### The documents

- [x] In "The project's settings" of `SETUP.md`, change the row of `standards`, the default file, the bullet on
  `standards` and `roles`, the bullet on the form of a path, with a string read as the list of one, and the bullet on
  what to run after a change of the list (R17)
- [x] In "Replacing a role or the standards" of `SETUP.md`, write the three uses of the list, the dividing line of R11,
  what blocks and what does not, that nothing is merged or overridden and what a project that disagrees with one rule
  does, that the kit settles no contradiction, and that the kit's file no longer holds only with a list without it. Have
  the sentence on what the kit's role files say give the files. Keep every other rule of the section (R17)
- [x] In "Installing it into a project" and "How the kit's instructions reach an agent" of `SETUP.md`, give what each of
  the five files holds for a list of more than one, the notices of R7 and R8, that a path counts only where it stands
  whole, and what the marked section of `AGENTS.md` is for by R11 (R17)
- [x] In "Updating a project to a newer kit" of `SETUP.md`, say that a string stays valid and asks nothing, and give the
  steps that move rules on the committed result out of `AGENTS.md`. Change the two keys shown there to the default
  file's (R17)
- [x] In `COMMANDS.md`, change "agentrite init", "agentrite refresh" and "agentrite config" wherever they speak of one
  standards path: the default written, the files, the `skipped` lines, what counts as naming a path, the notices, the
  refusals (R18)
- [x] In `README.md`, change the sentence on replacing the standards. Read "How it works" and the paragraph on the rules
  each role works by, and leave them unless they are no longer true. The label of `diagrams/components.mmd` stays true
  of both, so no SVG is generated (R20)
- [x] In the output described under `npm run startup-context` of `CONTRIBUTING.md`, have the standards be each file of
  them (R2)
- [x] In the line of `HARNESSES.md` on the limit of `agy`, speak of standards files, give the bytes left, and say what a
  project past the limit does, as R20 has it. The bytes are 24,000 less those of `process.md`, `standards.md` and the
  `.agents/AGENTS.md` that `init` writes, measured on the final tree and rounded down to a hundred (R20)
- [x] In `CONTRACTS.md`, give the form of R4 in C26. For every `Stated at` that cites a line of a file this unit
  changed, compare the line at `master` with the working tree, and cite where the text now is. This is the last edit of
  the unit to any cited file (R19)
- [x] Run the checks of "Verification", and commit

### The findings of the review of 8aa19140

- [x] Test, then fix, that a path is not named by the tail of another listed path or of a scoped package (S1)
- [x] Wrap the six lines, type the file as read apart from the settings, build the message of `standards` from the
  path's, and write the test fixture of `rules/` once (C1 to C4)
- [x] Compare `CLAUDE.md` whole, and have the kit's literal path stand in the test of the notice with `./` (P1, C5)
- [x] Give the default `standards` in "agentrite config" of `COMMANDS.md`, name the commits of R28 in `record.md`, and
  correct the citations of `CONTRACTS.md` (S2, S3, S4)

### The findings of the review of 90eae27f

- [x] Test, then fix, that a listed path which is another path behind `- ` does not hide the list item of that path (S5)
- [x] Pin the import lines of `CLAUDE.md` in the test apart from the template (P1)
- [x] Say in this plan that `names` is given the paths the file is judged for, and why (P2)

## Verification

- [x] `npm test` passes on the final tree, the check that the installed release's `refresh` finds every file up to date
  among it (R26)
- [x] `npm run check-changes` passes
- [x] `git diff master -- agentrite.json .agentrite/instructions.md roles/review-merger.md package.json` prints nothing
  (R15, R21, R26)
- [x] `npm run kit -- refresh` at the root prints `up to date` for every file and no notice (R25, R26)
- [x] `refresh` of the `instructions` of each harness of the working tree's `HARNESSES`, given the root's own file and
  the list `["node_modules/agentrite/standards.md", "standards.project.md"]`, returns no notice (R25)
- [x] The lines of `AGENTS.md` at `master`, sorted, compared with the sorted lines of `AGENTS.md` and
  `standards.project.md`, differ only in the sentences the account in `record.md` names, and in the title and the
  sentence that open the new file (R22, R23)
- [x] Every relative link of `standards.project.md`, and the link of `.agents/AGENTS.md`, leads to a file and a heading
  that exist (R23, R25)
- [x] `grep -rn "standards are the file \`\|anything specific to\|specific to a project" process.md standards.md roles
  extra-roles templates/project` shows no sentence R12 rules out (R12)
- [x] The diffs of `process.md`, `standards.md` and the role files hold nothing but what R10 to R12 ask (R16)
- [x] Nothing of `SETUP.md` or `COMMANDS.md` is lost: each removed line of their diffs is accounted for by a new one

## Commit Points

- [x] The tests of the setting, of the files and of `startup-context`, before the code they cover
- [x] The setting and the files: the code and the default `agentrite.json`
- [x] What agents read: `process.md`, `standards.md`, the role files, the two templates and their log entry
- [x] This repository's standards: the move, the files that load it, the pointers and the account in `record.md`
- [x] The documents
