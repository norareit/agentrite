# 0178 Exclude files from wrap

## Context

`npx agentrite wrap` wraps every Markdown file it is given, and with no file named every staged one. The `pre-commit`
hook runs it with `--check` on every staged `.md` file, and `wrapWidth` is the only setting of either. Some projects
keep Markdown that is content rather than documentation, formatted by hand on purpose, such as the posts of a blog in
`posts/`. `wrap` reflows them.

Today such a project has two ways out, and neither works. Replacing or disabling the hook turns the check off for the
unit documents in `changes/` as well. And agents reflow the posts anyway, since `process.md` tells them to run
`npx agentrite wrap` on the Markdown files of every commit, which they do by naming the files.

This unit lets a project name, in `agentrite.json`, the files and folders that `wrap` leaves alone.

## Requirements

The setting:

- R1: `agentrite.json` has a twelfth key, `wrapExclude`, a list of paths relative to the project root, as
  `["posts", "notes/draft.md"]`. Each entry is a string that is not empty, is not absolute and does not lead outside
  the project, judged on the path as written, as the paths of `standards` and `roles` are. An entry may end with `/`
  and may begin with `./`. An entry need not name anything that exists
- R2: The key is required, as every other key is. A file that lacks it, whose value is not a list, or that holds an
  entry that does not hold by R1, is refused by every command that reads the whole file, naming the file and the key
  and saying what it must hold. For a missing key the message gives the line to add, `"wrapExclude": []`
- R3: `wrap`, and so the hook, judges `wrapWidth` and `wrapExclude` and no other key, refusing a fault in either as R2
  says, where and whether or not there is a file to wrap, as it does for `wrapWidth` today
- R4: `npx agentrite config` and `npx agentrite init` write `"wrapExclude": []` as the last key of the file they write,
  after `wrapWidth`, and the default file in `SETUP.md` holds it
- R5: This repository's own `agentrite.json` gets `"wrapExclude": []` as its last key

What is excluded:

- R6: A file is excluded when its path relative to the project root is an entry, or lies under the folder an entry
  names, compared component by component and in the case as written, so that `posts` covers `posts/a.md` and
  `posts/2026/b.md` and not `posts-old/c.md`. An entry `.` covers every file
- R7: With `wrapExclude` empty, `wrap` and the hook read, wrap, check and print exactly what they do today

What `wrap` does with an excluded file:

- R8: With no file named, an excluded staged file is neither read nor checked nor wrapped, with `--check` and without
  it, and nothing is printed for it. A staged excluded file that would be refused today, as a symbolic link, is not
  refused, since it is not read
- R9: A file named on the command line that is excluded is neither read nor checked nor wrapped, with `--check` and
  without it, and the command prints `skipped <path>, which wrapExclude excludes`, the path as it was named. It is
  excluded however it is named, relative to the directory the command runs in, with `./` or `..` components that stay
  in the project, or absolute
- R10: A skipped file changes no exit status: the command exits as if the file had not been named, so `--check` exits
  `0` where only excluded files were named. Named files that are not excluded are wrapped and checked as today, in the
  same run

The documents:

- R11: `COMMANDS.md`, "agentrite wrap": which files are left alone and how a project excludes them, under "Which
  files", the line R9 prints under "What it prints", and under "The width" that `wrapExclude` is judged with
  `wrapWidth`. The sections of `config`, `init` and `refresh` name the new key wherever they name `wrapWidth` as a key
  the file holds, or one whose absence is refused
- R12: `SETUP.md`, "The project's settings": the key in the table and the count of keys, the default file, and a
  bullet for `wrapExclude` that says R1, R2, R6, R8 and R9 and that it is `[]` in the file `config` and `init` write
- R13: `SETUP.md`, "Git hooks": the `pre-commit` hook leaves the files `wrapExclude` excludes alone, and a project that
  wants only some of its files kept away from the hook names them there rather than writing a hook of its own
- R14: `SETUP.md`, "Updating a project to a newer kit": a part as the one for `wrapWidth`, that a project whose file
  lacks `wrapExclude` adds `"wrapExclude": []` after `wrapWidth` before any command that reads the file runs again and
  before its next commit
- R15: No instruction file changes. `process.md` still says to run `npx agentrite wrap` on the Markdown files of a
  commit, and an excluded file named so is skipped by R9

The tests:

- R16: Unit tests cover what R1, R2 and R6 decide: valid and refused entries, a missing key, and which paths an entry
  covers. Tests of the command cover R7 to R10: staged excluded files with `--check` and without, a named excluded file
  in each of the forms of R9 beside a named file that is wrapped, the exit status of `--check` with only excluded files
  named, a staged excluded symbolic link, and the hook refusing a file that lacks the key. That `config` and `init`
  write the key is tested where they are

## Decisions

- **Supported usage.** A developer, an agent following `process.md` or the `pre-commit` hook runs `wrap` in a project
  that has the process, on the host or in the sandbox, on Markdown files of the project's own. `wrapExclude` is
  written by the project and committed with it. The unit makes no claim of safety: an entry can exclude any file of the
  project, `.` among them, and that is the project's choice
- **The key is required, and `[]` stands for nothing excluded.** The request asks that a project without the setting
  behave as today. `SETUP.md` says that no command takes a missing key for its default value, and unit 0168 removed the
  one exception, `wrapWidth`, because a key the kit does not know is ignored, so a misspelled optional key shows only as
  the missing one, and a project would see its posts reflowed with no word of why. A project that excludes nothing
  behaves as today with the line `"wrapExclude": []`, which `config` and `init` write. The cost is that every project
  on the kit adds the line at the update, and that until it does the hook refuses its commits, as unit 0168 made it for
  `wrapWidth`. Rejected: an optional key, an exception to the rule that unit 0168 removed for the same reason
- **The setting is in `agentrite.json`.** The request asks for it there, and `wrapWidth` is there. Rejected: an
  attribute in `.gitattributes`, which gives patterns for nothing but is a second place for the settings of `wrap`, is
  not read the same way for a named file outside git, and is a file the kit has never read. Rejected: a file of its own,
  as `.agentriteignore`, whose absence would stand for nothing excluded, the implicit setting the decision above rules
  out, and a new format besides
- **Paths, not patterns.** An entry names a file or a folder, and a folder covers everything under it. The request's
  case is a folder, and paths need no rules beyond R6. Patterns are item 1 of "Beyond the request"
- **A named excluded file is skipped, with a line.** The request asks that agents stop reflowing the posts, and agents
  name the files of their commit, as `process.md` says. A named file that was wrapped anyway would leave the exclusion
  to work for the hook alone, and `process.md` would need a rule on which files not to name. The line says why a file
  that was named was not touched. A staged file is skipped without a line, since nobody named it and the setting says
  why. A way to wrap an excluded file all the same is item 3 of "Beyond the request"
- **Any path may be excluded, `changes/` and the kit's instruction files among them.** The request asks whether to
  allow this. A project can already turn the check off for every file by replacing the hook, so a list of protected
  paths would forbid nothing a project cannot do another way. No command of the kit reads how a file is wrapped: the
  change check knows a record's entry by its text read across its lines. An excluded unit document is only less
  readable, which is the project's choice. A list of protected paths is item 2 of "Beyond the request"
- **An entry that names nothing is taken.** A folder may be empty or not made yet, and a folder that is removed would
  otherwise make the hook refuse every commit until the entry goes. A misspelled entry excludes nothing, and the file it
  meant is wrapped, which shows as a change to a tracked file, or as a refusal of the hook that names it

## Non-goals

- The entries that `log`, `approve`, `cancel` and `complete` write are wrapped at `wrapWidth` as before, also in a
  `record.md` that `wrapExclude` excludes. They are not `wrap`
- Keeping any other tool off the excluded files. "Using Prettier or another formatter" in `SETUP.md` does not change
- A change of what `wrap` does to a file it wraps
- The `commit-msg` hook

## Beyond the request

1. Patterns in entries, as `**/README.md` or `posts/*.md`. It costs matching rules and their documentation and tests,
   and a choice between the forms of git, of the shell and of a library. Without it, a project lists each folder or
   file, and a pattern across folders is written as one entry per file. Not recommended, as no project needs one
2. Refusing entries that cover `changes/`, `.agentrite/`, `CLAUDE.md`, `AGENTS.md` or the role wrappers. It costs a
   list kept in step with every file the process writes or relies on, a message and tests. Without it, a project may
   leave those files unwrapped, which it can already do by replacing the hook, and which only makes them less readable.
   Not recommended
3. An option of `wrap`, as `--include-excluded`, that wraps a named excluded file all the same. It costs an option, its
   documentation and tests. Without it, a developer who wants such a file wrapped once takes its entry out for the run.
   Not recommended
4. Refusing an entry that names nothing in the working tree. It costs a check that reads the tree in every command that
   reads the whole file, and a hook that refuses every commit once an excluded folder is removed. Without it, a
   misspelled entry excludes nothing, which shows as the file being wrapped or the hook refusing it. Not recommended
