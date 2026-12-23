# 0205 Wrap only the paths a project lists

## Context

`npx agentrite wrap` wraps every Markdown file it is named, and with no file named every staged one. The `pre-commit`
hook runs it with `--check` on every staged `.md` file, and `process.md` tells agents to run it on the Markdown files of
every commit. So the kit wraps all the Markdown of a project: READMEs, posts, notes and the files of other tools alike.
Agents reflow files that were meant to be left alone, and the hook refuses commits over files the developer never
wanted wrapped.

The kit itself needs the wrapping only for the unit documents in `changes/`, which its commands `log`, `approve`,
`cancel` and `complete` append wrapped entries to. Which other files are a project's documentation, worth wrapping,
only the project knows.

This unit makes `wrap`, and so the hook, apply only to the paths a project lists in `agentrite.json`, the unit documents
`spec.md`, `plan.md` and `record.md` in `changes/` by default. It replaces draft unit 0178, which would have had the
project list the paths to leave alone instead.

## Requirements

The setting:

- R1: `agentrite.json` has a twelfth key, `wrapPaths`, a list of entries, as `["changes", "docs", "*.md"]`. The list
  may be empty. Each entry is a string that is not empty, is not absolute and does not lead outside the project, judged
  on the entry as written, as the paths of `standards` and `roles` are. An entry need not name anything that exists
- R2: The key is required, as every other key is. A file that lacks it, whose value is not a list, or that holds an
  entry that does not hold by R1, is refused by every command that reads the whole file, naming the file and the key and
  saying what it must hold. For a missing key the message gives the line to add, with the default list of R4
- R3: `wrap`, and so the hook, judges `wrapWidth` and `wrapPaths` and no other key, refusing a fault in either as R2
  says, whether or not there is a file to wrap, as it does for `wrapWidth` today
- R4: `npx agentrite config` and `npx agentrite init`, with any of its options, write `wrapPaths` as the last key of the
  file they write, after `wrapWidth`, holding the default list
  `["changes/*/spec.md", "changes/*/plan.md", "changes/*/record.md"]`, and the default file in `SETUP.md` holds it
- R5: This repository's own `agentrite.json` gets, as its last key, `wrapPaths` holding the default list of R4 followed
  by `"roles"`, `"extra-roles"`, `"templates"` and `"*.md"`

What an entry covers:

- R6: An entry is read after a leading `./` and a trailing `/` are dropped and its `.` and `..` components resolved, and
  is split at `/` into components. Within a component, `*` stands for any run of characters, the empty run included,
  and every other character stands for itself, `?`, `[`, `]` and `\` among them. Characters are compared in the case as
  written
- R7: An entry covers a file when the file's path, split at `/`, has at least as many components as the entry, and each
  component of the entry matches the component of the path at the same place. So `changes` covers
  `changes/0001-a/spec.md`, and not `changes-old/a.md`; `changes/*/spec.md` covers `changes/0001-a/spec.md`, and not
  `changes/0001-a/notes.md`; `*.md` covers `README.md`, and not `docs/README.md`;
  `docs/*.md` covers `docs/a.md`, and not `docs/guides/b.md`; and the entries `.` and `*` cover every file
- R8: The path a file is judged by is relative to the directory whose `agentrite.json` the command reads: the top of the
  work tree when no file is named, and the directory the command runs in when files are named. A named file is judged
  however it is named, with `./` or `..` components or absolute, by its path with `.` and `..` resolved as written and
  no link followed. A named file whose path leads outside that directory is covered by no entry

What `wrap` does with a file no entry covers:

- R9: With no file named, a staged file that no entry covers is neither read nor checked nor wrapped, with `--check` and
  without it, and nothing is printed for it. One that would be refused today, as a symbolic link, is not refused, since
  it is not read
- R10: A named file that no entry covers is neither read nor checked nor wrapped, with `--check` and without it, and the
  command prints `skipped <path>, which wrapPaths does not cover`, the path as it was named, one line per such file in
  the order they were named, before any other line it prints. Whether a named file is skipped is decided on its path
  alone, so a skipped file that does not exist is not refused either. A named file that does not end in `.md` is still
  a wrong argument, as today
- R11: A skipped file changes no exit status: the command exits as if the file had not been named, so `--check` exits
  `0` where every file named is skipped. The named files that an entry covers are wrapped and checked as today, in the
  same run
- R12: A file an entry covers is read, wrapped, checked and printed exactly as today

The documents:

- R13: `COMMANDS.md`, "agentrite wrap": that the command takes only the files `wrapPaths` covers, with R6 to R8, under
  "Which files"; that `wrapPaths` is judged with `wrapWidth`, under "The width"; the line of R10 and its place under
  "What it prints"; and the exit status of R11. The row of `wrap` in the table at the top of `COMMANDS.md` says that it
  wraps the files `agentrite.json` lists. The sections of `config`, `init` and `refresh` name the new key wherever they
  name `wrapWidth` as a key the file holds or one whose absence is refused
- R14: `SETUP.md`, "The project's settings": the key in the table and the count of keys, the default file, and a bullet
  for `wrapPaths` that says R1, R2, R6 to R8, R9 and R10, that it holds the default list of R4 in the file `config` and
  `init` write, that a project adds the paths of its own documentation to it, and that the entries `log`, `approve`,
  `cancel` and `complete` write are wrapped whatever it holds. Under what to run after a change of a setting, that a
  change of `wrapPaths` needs nothing and holds from the next run of `wrap`
- R15: `SETUP.md`, "Git hooks", the row of `pre-commit` in the table at the top of "Installing it into a project" and
  "Using Prettier or another formatter": the hook judges only the staged Markdown files that `wrapPaths` covers, and
  no sentence says that `wrap` or the hook takes all the Markdown of a project
- R16: `SETUP.md`, "Updating a project to a newer kit": a part as the one for `wrapWidth`, that a project whose file
  lacks `wrapPaths` adds it after `wrapWidth`, with the comma before it added, before any command that reads the file
  runs again and before its next commit, holding the default list of R4 with the paths of its documentation added, and
  that `["."]` keeps every Markdown file wrapped and checked as before
- R17: `CONTRACTS.md`, C30: its form holds for the Markdown of a commit in the files `wrapPaths` covers
- R18: No instruction file changes: `process.md` still says to run `npx agentrite wrap` on the Markdown files of a
  commit, and a named file outside the list is skipped by R10

The tests:

- R19: Unit tests cover what R1, R2 and R6 to R8 decide: entries taken and refused, an empty list, a missing key, and
  which paths each kind of entry covers. Tests of the command cover R9 to R12: staged files outside the list with
  `--check` and without, among them a symbolic link; a named file outside the list in each form of R8 beside a named
  file that is wrapped; the exit status of `--check` where every named file is skipped; and the hook refusing a file
  that lacks the key. That `config` and `init` write the key is tested where they are

## Decisions

- **Supported usage.** A developer, an agent following `process.md` or the `pre-commit` hook runs `wrap` in a project
  that has the process, on the host or in the sandbox, on the project's own Markdown. `wrapPaths` is written by the
  project and committed with it. The unit makes no claim of safety: an entry can cover any file of the project, and
  leaving any file out is the project's choice
- **An include list, the unit documents by default.** The human decided on a list of what to wrap rather than of what to
  leave alone, which unit 0178 proposed. A list of exclusions keeps wrapping every file a project has not thought of,
  which is the complaint; a list of inclusions wraps nothing the project has not named. The default is `spec.md`,
  `plan.md` and `record.md` of each unit, because they are what the kit's commands write and what its roles commit in
  every unit. Other Markdown a unit's directory holds, as results or notes, is the project's to list. Rejected:
  `changes`, which wraps every Markdown file of a unit's directory
- **The key is `wrapPaths`.** It sits beside `wrapWidth`, and the two are the settings of `wrap`. Rejected: `wrap`,
  which reads as a switch or an object of settings rather than a list; `wrapInclude`, which only makes sense beside an
  exclude list that does not exist
- **The key is required, with no default when it is missing.** `SETUP.md` says that no command takes a missing key for
  its default value, and unit 0168 removed the one exception, `wrapWidth`, because a key the kit does not know is
  ignored, so a misspelled optional key shows only as the missing one. Here a missing key would also change behavior
  silently: a project would stop having its documentation checked at the update, without a word. Being refused makes
  each project choose its list once. The cost is that every project on the kit adds the line at the update, and that
  until it does its commits are refused by the hook, as unit 0168 made it for `wrapWidth`. Rejected: an optional key
  standing for the default or for `["."]`, the exception unit 0168 removed for the same reason
- **`refresh` refuses a file that lacks the key, and does not add it.** `refresh` never writes `agentrite.json`, as unit
  0168 kept it. The refusal names the line to add, and "Updating a project to a newer kit" says what to put in it.
  Rejected: `refresh` adding the default, which would write the project's committed settings and choose for it the
  smaller scope it may not want
- **Patterns are one `*` within a component, and nothing more.** The human asked for simple patterns, so that a project
  need not list its root documents one by one. A `*` that never crosses a `/`, matched component by component from the
  project root, gives `*.md` for the root documents and `docs/*.md` for one folder's, and needs no rules beyond R6 and
  R7. The same component rule makes a folder cover everything under it, so a path and a pattern are matched by one rule.
  `**`, `?`, character classes and negation are left out: each is a syntax to document, test and choose between git's,
  the shell's and a library's forms, for a case no project has named. `**` is two `*`, each within the component, so
  `**/README.md` covers a `README.md` one folder deep and no deeper. Refusing it is item 1 of "Beyond the request". `*`
  matches a leading `.` too, as in a `.gitignore`, so that the rule has no exception
- **The empty list is taken.** It means that `wrap` and the hook wrap and check nothing, which a project that does not
  want the kit's wrapping at all may choose. Nothing of the kit breaks: the entries its commands write are wrapped by
  the commands, and the change check reads an entry by its text across its lines. For the same reason a list without the
  unit documents is taken
- **A named file outside the list is skipped, with a line.** Agents name the files of their commit, as `process.md`
  says. A named file that was wrapped anyway would leave the list to work for the hook alone, and agents would go on
  reflowing what the project left out. The line says why a file that was named was not touched, and that it is the
  setting and not a fault, so that the agent neither wraps the file by hand nor stops. A staged file is skipped without
  a line, since nobody named it. The lines come first, so that the closing line of `--check` stays last. A way to wrap a
  file outside the list all the same is item 2 of "Beyond the request"
- **`process.md` does not change.** Its rule stays correct: running `wrap` on every Markdown file of a commit wraps
  those the list covers and skips the rest with a line. A rule that named the list would add words every session pays
  for, to say what the command already does. `standards.project.md` does not change either: the files of this
  repository the list leaves out are written by the kit's code or are test fixtures, which no agent wraps
- **The kit's own commands keep wrapping.** The entries that `log`, `approve`, `cancel` and `complete` write are wrapped
  at `wrapWidth` whatever `wrapPaths` holds. They are not `wrap`, and a record whose entries break on one line and not
  another would be harder to read for no gain
- **What this repository lists.** Its Markdown that is wrapped and checked today and is documentation lies in the unit
  documents of `changes/`, `roles/`, `extra-roles/`, `templates/` and the files at its root, which `*.md` covers. Left
  out are the role wrappers under `.claude/`, `.opencode/`, `.junie/`, `.agents/` and `.github/` and the list
  `.agentrite/instructions.md`, which `refresh` writes; the fixtures under `tests/fixtures/`, which must stay as the
  code writes them; the README of the pointer package under `pointers/`, which the human did not name and which changes
  about once a year; and the other Markdown of the unit directories, as the results of research, which is no unit
  document
- **An entry that names nothing is taken.** A folder may be empty or not made yet, and a folder that is removed would
  otherwise make the hook refuse every commit until the entry goes. A misspelled entry covers nothing, which shows as a
  file that is not wrapped and a `skipped` line where it is named

## Non-goals

- The hook wrapping files instead of refusing a commit
- Wrapping only the lines a commit changes
- Joining lines, so that a paragraph is reflowed to the width
- A change of what `wrap` does to a file it wraps
- Keeping any other tool off the files the list leaves out. The advice of "Using Prettier or another formatter" stays,
  corrected only where it says that `wrap` takes all Markdown
- The `commit-msg` and `reference-transaction` hooks

## Beyond the request

1. Refusing an entry that holds `**`, so that a developer who writes `**/README.md` expecting every folder is told
   that the kit does not match across folders. It costs a check, a message and a test. Without it, such an entry
   covers one folder deep, and a deeper `README.md` is left unwrapped with no word, which shows only as a `skipped`
   line where the file is named. Not recommended, as no project has written one
2. An option of `wrap`, as `--all`, that wraps a named file whatever the list holds. It costs an option, its
   documentation and tests. Without it, a developer who wants such a file wrapped once adds its entry for the run.
   Not recommended
3. Refusing an entry that names nothing in the working tree. It costs a check that reads the tree in every command that
   reads the whole file, and a hook that refuses every commit once a listed folder is removed. Without it, a misspelled
   entry covers nothing, which shows as above. Not recommended
4. Narrowing the advice of "Using Prettier or another formatter" in `SETUP.md`, from keeping Prettier off all Markdown
   to keeping it off the files `wrapPaths` covers and those the kit writes, `CLAUDE.md`, `.agentrite/instructions.md`
   and the role wrappers. It costs a rewrite of that section and a list of the kit's files kept in step with what
   `refresh` writes. Without it, a project that wants Prettier on the rest of its Markdown writes its own
   `.prettierignore`, and the section's advice is wider than needed but not wrong. Not recommended in this unit
