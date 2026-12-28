# 0212 The kit wraps only what it writes

## Context

The kit wraps the Markdown of every project that has the process. `npx agentrite wrap` breaks long lines of prose at
`wrapWidth`, the kit's `pre-commit` hook runs `wrap --check` on every staged `.md` file and refuses the commit, and
`process.md` tells agents to run `wrap` on the Markdown of every commit. Draft unit 0205 would have narrowed this to
the paths a project lists. The human decided instead that how a project wraps its Markdown is not the kit's concern,
and that the kit forces no wrapping on a project.

One width stays the kit's concern. `log`, `approve`, `cancel` and `complete` append an entry to `record.md` and commit
it at once. A project that wraps its Markdown with a tool of its own would rewrap an entry the kit wrote on one line
in a later, unrelated commit, or a hook of that tool that only checks would refuse the kit's commit. So the kit keeps
wrapping what it writes itself, at the project's width, and a project may choose no wrapping there.

This unit removes the command, the hook and the rule, keeps the wrapping of the kit's own entries, states what the kit's
readers of `record.md` rely on when a project's formatter rewraps it, and moves this repository's own wrapping to rumdl,
a Markdown linter and formatter, so that its rule that Markdown is wrapped at 120 stays true. It replaces draft unit
0205, which the human cancelled in its favour.

## Requirements

The width of the kit's entries:

- R1: `wrapWidth` of `agentrite.json` holds a whole number of 100 or more, or `null`. A file whose `wrapWidth` holds
  anything else, as `99`, `0`, `false` or `"120"`, or that lacks the key, is refused by every command that reads the
  whole file, naming the file and the key and saying what it must hold, `null` among it. `config` and `init` write
  `120`, as today
- R2: With a number, each entry that `log`, `approve`, `cancel` and `complete` write is broken by the rules of R13.
  Where the lines today's kit breaks an entry into meet those rules, it is broken into the same lines as today for the
  same text and width; where they do not, R13 decides
- R3: With `null`, each such entry is written on one line, whatever its length

What goes:

- R4: The kit has no `wrap` command. `npx agentrite wrap` is refused as any name that neither the kit nor an extension
  of the project gives a command, and the usage the kit prints does not name it
- R5: The package holds no code that wraps a Markdown file or checks how one is wrapped, but for the breaking of the
  line of one entry the kit writes. The code only the command, the hook or the wrapping of a whole file used is gone,
  with its tests. The commands that read the unit documents and the files of a project for the process read them as
  today
- R6: `init` and `refresh` write no `pre-commit` hook, and the package holds no template of one
- R7: `refresh`, in a project with the process, removes from git's hooks directory a `pre-commit` hook that is a
  regular file holding the line `# agentrite: pre-commit hook`, and prints `removed <path>`, the path printed as the
  paths of the hooks are. Anything else at that path, a file without the line or a symbolic link among it, is left as
  it is, with no line and no notice. `init` neither writes nor removes such a hook, and a sandbox-only project is as
  today: no hook is read or written there
- R8: No notice of `init` or `refresh` names the `pre-commit` hook or the checking of Markdown. The notice that no
  `pre-commit` hook was written in the sandbox image's hooks directory is gone, and the notice that no hook was written
  outside a git repository names only what the `commit-msg` and `reference-transaction` hooks check
- R9: `process.md` holds no rule to wrap Markdown or to run a command on it before a commit, and no instruction file or
  template of the package names `npx agentrite wrap`

What the kit's readers of `record.md` rely on:

- R10: `CONTRACTS.md` gives C30 as its heading and the line `Removed`, and has a new entry, C39, for what the readers of
  `record.md` rely on of a record that a project's formatter rewraps. Its form holds the front matter of C1 as written,
  `## Log` and `## Amendments` as headings of that form, each entry opening at the start of a line with `- `, each line
  that continues it indented and not blank, no blank line within or between the entries of a section, the text of each
  entry changed in nothing but where its lines break and a run of spaces between two words made one space, as with no
  character escaped, no backtick dropped and no list marker changed, and the opening of an entry of the reviewer and of
  the review-merger, through its role, on its first line. It names as relied on by `logEntries` for `complete`, the
  reading of the entries by the change check, the search of `complete` for the commit that added a review, and the
  readers of the front matter of C1; as stated at the section of `SETUP.md` of R16 and the code; what breaks for each
  part, an entry that is missing to `complete`, a review, decline or decision that is not read, a review refused for its
  opening, or a change check that fails; that it binds no role, since it binds a project's formatter; and its test
- R11: The test `C39` of `tests/contracts.test.mjs` shows that an entry whose lines are broken at other spaces, its
  opening kept on its first line, is read by `logEntries` as the same entry, and is the same entry to the change
  check

The documents of the kit:

- R12: `COMMANDS.md` has no section and no row of `wrap`, and names `npx agentrite wrap` nowhere. The sections of
  `config`, `init` and `refresh` say what `wrapWidth` is by R1 to R3, name only the `commit-msg` and
  `reference-transaction` hooks as those the kit writes, and give the notices of R8. The section of `refresh` gives
  the removal of R7 and its line
- R13: The section of `log` in `COMMANDS.md` gives the rules by which an entry is broken without naming `wrap`: at a
  space or a run of spaces, which the break replaces, so that no line is longer than `wrapWidth` but one in which the
  rules below leave no break that would shorten it, each line after the first indented by two spaces, never inside a
  code span, the destination or title of a link, an autolink or an HTML tag, and never where the next line would open as
  a block of Markdown does or would make the lines before it a heading or the header of a table; and that with `null`
  the entry is one line. A pipe or a tab in the text does not keep a line whole. It keeps that an entry is supported
  while its opening, through the role, fits on one line. The sections of `approve`, `cancel` and `complete` say their
  entries are broken as that of `log` is, and the paragraphs of the four on the commit name the kit's `commit-msg` hook,
  and no `pre-commit` hook of the kit, among the hooks the commit runs
- R14: `SETUP.md`, "Installing it into a project" and "Git hooks": no row, mark or command of a `pre-commit` hook of the
  kit, and no paragraph on one but the removal of R7; the count of the kit's hooks is two; what `init` and `refresh` do
  with the hooks gives R7 and R8; and the paragraph of a sandbox-only project no longer says that the hooks enforce a
  rule on wrapping. The paragraph of a fresh clone names the two hooks
- R15: `SETUP.md`, "The project's settings": the row of `wrapWidth` says it holds the width the kit breaks the entries
  it writes at, or `null`, read by `log`, `approve`, `cancel` and `complete`; the bullet of `wrapWidth` says R1 to R3
  and that a project's formatter that wraps Markdown uses the same width, as the section of R16 says; and under what to
  run after a change of a setting, that a change of `wrapWidth` needs nothing, holds from the next entry the kit
  writes, and leaves the entries written before as they are. The bullet on what reads `agentrite.json` names neither
  `wrap` nor the `pre-commit` hook as a reader of it
- R16: `SETUP.md`, "Using Prettier or another formatter", says what the kit writes and commits itself: the entries of
  `record.md` that `log` with `--message`, `approve`, `cancel` and `complete` commit at once, through an index of their
  own, broken at `wrapWidth` or on one line with `null`, and the files `refresh` writes back. It says that a formatter
  that wraps Markdown uses `wrapWidth` as its width, or with `null` leaves the records unwrapped, and keeps the form of
  C39, and what happens when it does not. It keeps what the section says today of Prettier and of `CLAUDE.md`,
  `.agentrite/instructions.md` and the role wrappers, but for the `pre-commit` hook. It gives rumdl, the npm package
  `rumdl`, as an example for a project that wants its Markdown wrapped: the `.rumdl.toml` of R20 with `line-length` set
  to `wrapWidth`, that `npx rumdl fmt` wraps and `npx rumdl check` checks, that it leaves a paragraph whose lines all
  fit and rewraps the whole of a paragraph that holds a line too long, joining the spaces between two words into one
  where it does, that `fmt` breaks no table, code block or heading while `check` reports a heading or a line of code
  longer than the width, that without `stern = true` the last word of a line may run past the width, that
  `code-spans = false` keeps `check` from reporting a line that only a code span makes too long, which neither the kit
  nor rumdl can break, and that a project pins its version, since its defaults have changed between versions. It says
  that a hook a project writes to run its formatter is its own, which the kit leaves as it is
- R17: `SETUP.md`, "Updating a project to a newer kit": that `refresh` removes the kit's `pre-commit` hook, and that
  until it runs the hook of the earlier kit refuses every commit with `unknown command: wrap`; that a hook of the
  project's own that calls `wrap --check`, as "Git hooks" gave it before, refuses every commit the same way until the
  project removes that call; and that a project that wants its Markdown kept wrapped sets up a formatter as the section
  of R16 says. The paragraphs of `extensions` and `wrapWidth` there name neither `wrap` nor the hook, and say no less
  than today of every other command
- R18: `SANDBOX.md` has no bullet on a `pre-commit` hook and names `npx agentrite wrap` nowhere
- R19: The row of `templates/project/` in "What is here" of `README.md` says that it holds one of the kit's git hooks.
  `README.md` changes in nothing else

This repository:

- R20: `rumdl` is a devDependency at the exact version `0.4.4`, and `.rumdl.toml` at the root holds:

  ```toml
  [global]
  enable = ["MD013"]

  [MD013]
  line-length = 120
  reflow = true
  reflow-mode = "default"
  stern = true
  code-spans = false
  ```

  Neither the configuration nor the hook of R21 is in the package
- R21: The repository's own `pre-commit` hook is the script `pre-commit.sh` at the root, run by git through a symbolic
  link at `pre-commit` in git's hooks directory, made by a command `CONTRIBUTING.md` gives, which replaces the hook of
  the earlier kit there. The script carries no line of the kit's mark. It judges the staged Markdown files of the
  commit, those added, copied, modified or renamed whose names end in `.md`, as the index git gives the hook holds them,
  the temporary index of `git commit -- <path>` and the index of its own that `log --message` commits through included.
  It refuses the commit when rumdl, at the configuration of R20, reports any of them, naming each file with what rumdl
  reported and saying to run `npx rumdl fmt` on them and stage them. It writes no file and stages nothing. A commit with
  no such file goes through, whether rumdl can be run or not. Where there is such a file and rumdl is not installed in
  the work tree, or `node` cannot be run, it refuses the commit and says what to do, as the kit's hooks do
- R22: The rule of the line limit in `standards.project.md` says that Markdown is wrapped at 120 by rumdl as
  `.rumdl.toml` configures it, run as `npx rumdl fmt` on the Markdown files of a commit before it is made, and checked
  by the repository's `pre-commit` hook, and names `npx agentrite wrap` and `wrapWidth` no longer. The lines rumdl does
  not break, as headings, lines of code and link reference definitions, are still held to 120 by hand, and a line of a
  table may still be longer
- R23: `CONTRIBUTING.md` has a row for `.rumdl.toml` and one for `pre-commit.sh` in "What the repository holds besides
  the package", a section under "Commands" with the command of R21, and says nothing of a test or a devDependency that
  is gone
- R24: The record names, for the text this unit removes or rewords in `process.md` and `standards.project.md`, the
  commits that wrote it, found by `git log -S`, and their units, as `standards.project.md` requires

The tests:

- R25: Tests cover R1, `null` taken and each kind of other value refused; R2, by the cases of the entries tested today,
  and an entry with a pipe, a tab or two spaces between its words broken; R3, for each of the four commands; R4; R6 and
  R7, a marked hook removed with its line and an unmarked file and a symbolic link left with none; and R21, a staged
  file rumdl reports refused, one it leaves let through, the index judged and not the work tree, a commit made with
  `git commit -- <path>`, one made by `log --message`, a commit with no Markdown with and without rumdl, and rumdl
  missing

## Decisions

- **Supported usage.** Developers and agents run the kit's commands in a project with the process, on the host or in
  the sandbox. Whatever a project does to its Markdown is its own, by a tool it chooses or none. The kit writes its
  entries for a project that formats its records with no tool, with a tool that keeps the form of C39 at `wrapWidth`,
  or with `null` and a tool that does not wrap them. This repository's hook runs for its developers on the host; in the
  sandbox git runs the image's hooks alone, so agents there run rumdl as `standards.project.md` says. `.rumdl.toml` is
  a committed file as any other, and a change of it on a unit's branch is outside what the kit defends against, as the
  content of a branch's commits is. The unit claims no safety
- **The kit wraps its own entries, at the project's width.** The commands commit an entry at once, so its lines are the
  ones the project's formatter meets in its next commit. An entry broken at the width the formatter uses is left as it
  is: rumdl, at the configuration of R20, leaves a paragraph whose lines all fit. Rejected: writing entries on one line
  always, which a wrapping formatter rewraps in an unrelated commit, and a check-only hook refuses at once
- **No wrapping is `null`.** `null` reads as no width, and keeps the key required: a present `null` is a choice, and a
  missing key is still refused. Rejected: `0`, a number that would mean the opposite of a width and an exception to
  the rule of 100 or more; `false`, a switch in a key named for a width; a key of its own, which every project would
  have to add for a case few have
- **The key keeps its name, stays required, and `120` stays the default.** Every key of `agentrite.json` is required,
  as unit 0168 made `wrapWidth` and 0205 kept for its key, so that a misspelled key shows as a missing one. A new name
  would make every project edit its file for no gain. `120` is right for a project with no formatter and for one that
  wraps at 120, while `null` is right only for one that does not wrap, and it keeps the records of every existing
  project as they are. The minimum of 100 stays for a number, since `complete` reads the opening of a review on its
  first line
- **The command, the hook and the rule go.** The human decided it. The hook does nothing but run `wrap --check`, and the
  rule in `process.md` exists only for the command. With them gone, the kit wraps and checks no Markdown it did not
  write. Rejected: unit 0205's list of paths, which still has the kit decide that a project wraps
- **`refresh` removes the hook it wrote.** Once the command is gone, the hook of the earlier kit refuses every commit,
  since it runs `wrap --check` for every commit. `refresh` already takes a regular file with the mark for the kit's and
  rewrites it, so it removes the same file. A hook without the mark, or a symbolic link, is the project's own and was
  never the kit's to write, and with no `pre-commit` hook of the kit there is nothing for a notice to tell it to call.
  `init` does not remove it: `refresh` is the step of an update, and an `init` in a project that holds the hook is
  followed by the update's `refresh`. Rejected: leaving the hook with a notice, which leaves every commit refused
- **What is kept of the wrapping code.** An entry is one list item on one line, so its breaking needs the reading of
  its marker and the rules of where a line may break, and none of the reading of a whole file, as front matter, fences,
  tables, HTML blocks, quotes and nested containers. Keeping the same lines as today, R2, means that a record that an
  earlier kit wrote and one this kit writes read alike and that a project's formatter meets the same lines
- **A pipe or a tab does not keep an entry's line whole.** Today's kit leaves a line holding a pipe outside a code span,
  or a tab, as it is, to keep a table whole, so an entry whose text holds one stays a line longer than the width, which
  rumdl at R20 reports and this repository's hook would refuse. `log --message` then writes nothing, so there is nothing
  on disk to fix, and running it again is refused again. An entry is one list item that the kit writes whole and holds
  no table, so it is broken by the rules of R13, which keep a line from reading as the header of a table. R2 keeps
  today's lines wherever they meet R13; where they do not, as for a text with two spaces between its words, which
  today's kit does not break at, R13 decides. Rejected: today's lines for such entries too, a line R13 says cannot occur
- **The lines the kit cannot break pass rumdl.** A line that a word, a code span, the title of a link or an HTML tag
  longer than the width makes too long, alone on a line after the first, passes rumdl 0.4.4 at R20, checked for each. A
  line the kit leaves too long because each break that would shorten it would open a block, as before a `>`, is reported
  by rumdl. It takes two words that together pass the width with nothing but spaces between them. Should rumdl report a
  line of an entry, this repository's hook refuses the commit of the command, and the developer writes the entry with
  `log --no-commit`, breaks the line by hand and commits
- **C39 is a new entry.** C2 is the form the kit writes. What a formatter must keep is a separate form with a separate
  outside party, and an entry of its own lets a project that adds a formatter read one entry. Line breaks are free:
  every reader joins an entry's lines, but for the opening of a review, which `complete` finds the adding commit by.
  The rest, the marker, the indent and the text, is matched literally, so a formatter that escapes a character or
  changes a marker hides an entry from `complete`. Rejected: making the readers tolerant of such changes, a guess at
  formatters no project has named
- **Prettier stays kept off Markdown in `SETUP.md`.** What the section says of Prettier joining the `@` lines of
  `CLAUDE.md` and changing the files `refresh` writes back is still true, and Prettier rewrites more of Markdown than
  its line breaks, as its markers of emphasis, which C39 rules out. rumdl with only MD013 changes line breaks and runs
  of spaces alone. It is given as an example and not as the kit's choice
- **This repository's hook checks, and does not fix.** A hook that rewrote files would change a commit while git makes
  it, and for a partial commit would rewrite and stage hunks the developer left out. The kit's own commands commit
  through an index of their own, by `git commit -- <path>` or, for `log`, by an index file it makes, which a fixing hook
  would have to stage into, while a check reads it as any index. The kit's entries are broken at 120 already, so a check
  lets them through. The facts of the trial on a copy of this repository's 619 tracked Markdown files, with rumdl 0.4.4:
  `fmt` changed 11 files, each of which `npx agentrite wrap --check` also flags, all of them older records and plans
  with lines over 120, and touched no table, code block or heading; `check` after it reported 6 lines in 5 old documents
  that `fmt` cannot break
- **The hook is a committed script behind a symbolic link.** The kit leaves a hook of the project's own in
  `.git/hooks` alone, and a symbolic link there is the project's own to both the installed release's `refresh` and
  this unit's, while the link makes the committed script the hook with no new install after a change of it. Rejected:
  `core.hooksPath` and the tools that set it, as husky and lefthook, which would take the kit's `commit-msg` and
  `reference-transaction` hooks out of play; an npm `prepare` script, which runs with every `npm ci`, among them the
  sandbox's, where the hooks directory is the image's and cannot be written. Until the repository moves to the release
  of this unit, `npm run kit -- refresh` prints its notice that the `pre-commit` hook is not the kit's, which is
  accepted. `.rumdl_cache/`, the cache rumdl writes where it runs, holds a `.gitignore` that ignores it, so git and the
  change check do not see it
- **rumdl 0.4.4, with the configuration of the trial and `code-spans = false`.** The facts of the trial hold for that
  version, and a newer one is taken by a deliberate bump, as the kit's own copy is. `code-spans = false` was added after
  it: a line that a code span longer than the width makes too long is one neither the kit nor `fmt` can break, and
  `npx agentrite wrap` left it alone. rumdl 0.4.4 reports such a line without it and passes it with it, and with
  `stern = true` passes a line that is one word longer than the width
- **A word longer than 120 needs nothing.** `fmt` puts such a word, as a long URL, on a line of its own, which `check`
  with `stern = true` passes, as `npx agentrite wrap` left such a line alone
- **Agents in the sandbox run rumdl by the standards.** `process.md` no longer tells them to run a command, and the
  sandbox runs no hook of the repository, so the rule in `standards.project.md` names the command. Without it, the units
  built in the sandbox would commit Markdown over 120, found only by the review as a broken rule

## Non-goals

- The kit enforcing, checking or advising any formatting of a project's Markdown beyond what its own entries need, or
  shipping a formatter, a configuration or a hook for one
- Rewrapping this repository's existing Markdown. A file rumdl would change is rewrapped when it is next committed, as
  `wrap --check` requires today
- Making the readers of `record.md` tolerant of a formatter that changes more than line breaks
- Wrapping the entries of `## Amendments`, which are written by hand
- A change to the `commit-msg` and `reference-transaction` hooks
- Moving other projects on the kit to rumdl, which the human does at the release
- Renaming `wrapWidth`

## Beyond the request

1. A `wrap` command kept only to say that it is gone and that `npx agentrite refresh` removes the hook that calls it.
   It costs a command, its documentation and a test, for one release. Without it, a project that commits after an
   update and before `refresh` is refused with `unknown command: wrap`, which R17 documents, and recovers by running
   `refresh`. Not recommended
2. A test of this repository that rumdl, at `.rumdl.toml`, reports nothing for entries that the kit writes at 120. It
   costs a test that runs rumdl over a set of entries. Without it, a disagreement after a bump of rumdl shows as the
   hook refusing a commit of a kit command, recovered by `npx rumdl fmt` on the record. Not recommended
3. A test that `line-length` of `.rumdl.toml` equals `wrapWidth` of `agentrite.json`. It costs a small test. Without
   it, a change of one of them alone shows as above. Not recommended
4. A notice of `refresh`, when it removes the hook, that the kit no longer checks Markdown, pointing at the section of
   R16. It costs a notice and its test. Without it, the developer sees `removed <path>` and reads why in the release
   notes. Not recommended
