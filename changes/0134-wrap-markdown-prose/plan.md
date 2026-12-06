# 0134 Wrap Markdown prose with a command

## Approach

The work has four parts, in this order: the pure wrapping module with its unit tests; the `wrapWidth` setting; the
`wrap` command; then the `pre-commit` hook, the record commands and the documents. Each part leaves `npm test` passing.

### The wrapping module (R7 to R14, R24)

`scripts/agentrite-wrap.mjs` exports one function, `wrapMarkdown(text, width)`, which returns the text with each line of
prose that is longer than the width broken, and every other line as it is. It reads no file and runs no program. It is
line based, with no parser dependency, as the spec decides, and it reads no container.

* **Lines.** The text is split into lines that keep their own ending (`\r\n`, `\n`, or none for a last line without
  one). A line left as it is is copied with its ending, byte for byte, and a part cut from a line ends with that line's
  ending, or `\n` where the line has none (R12, R13)
* **The leading characters.** A line's leading characters are its quote markers, its list markers and its indentation,
  up to its first text character. A part after the first repeats them with each list marker, and the spaces after it,
  as spaces, so that it lies in the containers of its line (R11). A quote marker that has no space after it and stands
  before a list marker gives one more space, since a quote marker takes an optional space that the list marker did not
  give it. A line whose leading characters are not read this way is left as it is: a list marker followed by five or
  more spaces, and a `>` that follows four or more spaces or a number but `1`, which is a quote only in some contexts
  and plain text in others, so repeating it could add text
* **Left as written.** A line is left as it is when it is one of: a line with a tab; a line inside a fence of three or
  more backticks or tildes, to the closing fence of the container it opened in, which is told by its leading
  characters, or to the end of the file; every line from one that starts an HTML block, a line that starts with `<` and
  is no autolink, to the next blank line, and to its closing string where that comes later, as for a raw text tag, since
  a block that ends at its closing string may go on as a paragraph in a container, and which it is cannot be told
  without reading containers; a line of a block that holds a table delimiter row between blank lines, and any other line
  with a pipe outside
  a code span; an indented line, four spaces or more past any quote markers, that does not follow a line of prose,
  except a list item or a quote while a list is open and the line is less than four spaces past its content column; an
  ATX heading; a setext underline and every line of the paragraph above it, which is found by looking ahead from each
  line to the underline across the lines that go on a paragraph; a quote whose text starts with four spaces outside a
  list, and the lines after it up to a blank line, since it is indented code or a line that a parser reads by the quote
  above, and which of the two is not told; a thematic break; a link reference or footnote
  definition; and a front matter block at the top of the file (R12)
* **Code spans that cross lines.** A line that leaves a code span open, with a run of backticks that has no closing run
  on it, keeps every line after it, up to the next blank line or the line that starts a list item, from being broken,
  since the span may close on a later line and which line it closes on cannot be told without reading containers
* **Where to break.** The line over the width is cut at the last space where the part before it fits, else at the first
  space after the width. Only a single space is a break, and the spaces of the break are dropped. A space is no break
  inside a code span, a link or image destination, an autolink, an inline tag or an inline comment (R7, R8). A
  destination
  in angle brackets may hold spaces and `)` and ends at its `>`, and a tag is read by its quotes, so a `>` inside a
  quoted attribute value does not end it. A code span, a destination, a tag or a comment that is not closed on its line
  blocks the rest of it and keeps the lines after it up to a blank line, as an open code span does. So does a title
  opener, `"`, `'` or `(`, after the destination of a link or an image, at once and whether or not the title or the link
  closes on that line, since the end of a title cannot be told without reading it in every layout. It is no
  break where the next line would start with a list marker, `#`, `>`, a fence, `|`, a run of `-`, `=`, `_` or `*`, or
  `<`, nor after a backslash, nor so that the first part would be a lone `#`, setext underline or thematic break
  (R9). Trailing spaces and a trailing backslash stay on the last part (R10)

The module is the prototype's approach written as named functions: `splitLines`, `brokenLine`, `breakParts`, `readLead`,
`breakPoint`, `isBreakAcceptable`, `unbreakableSpaces`, `leftAloneLines` and a `LineReader` class that holds what the
lines before a line opened: a fence, an HTML block, a code span, a list.

Where the container of a line is not read, as for a line with a tab, an item whose marker is followed by five spaces,
or a number but 1 after a line of text, the reader does not guess: it treats what follows as it may be, which leaves
every line of a fence it opens, and every indented line after it up to a blank line, as they are, so that no later
line is broken on a guess about where an item ends.

Two readings, logged in `record.md`. First, the exception of R12 for an indented line that is a list item or a quote is
applied only while a list is open and within its content column, and a `>` after four spaces is left as it is, since the
command reads no container and must not repeat a `>` that may be text. Second, a line that follows a line that leaves a
code span open is left as it is up to the next blank line, which keeps the white space of a span that crosses lines.

### The setting (R6, R23)

`scripts/agentrite-settings.mjs` gains `DEFAULT_WRAP_WIDTH = 120` and a key description for `wrapWidth`, held by an
integer of at least 100, with its `must` text. It is optional: `parseSettings` judges it only when present, after the
nine keys, and returns `wrapWidth` in `Settings` with the default when absent. `parseWrapWidth(text)` reads that key
alone, as `parseStart` reads its keys: it refuses a text that is not JSON or not an object, naming the file, and a value
that does not hold, naming the file and the key, and returns the default when the key is absent. `settingsText` writes
`"wrapWidth"` after `"roles"`, as the tenth key, and `templates/project/agentrite.json` holds `"wrapWidth": 120` at the
same place, so that `config` and `init` write it. `init`'s `settingsToWrite` takes it from the template. `refresh`
writes no `agentrite.json`, so a file without the key stays as it is and gets the default.

### The command (R1 to R6)

`scripts/agentrite-wrap-command.mjs` holds what is pure of the command, as the modules of the other commands do:
`WRAP_FORM` (`usage: agentrite wrap [--check] [<file>...]`), `parseWrapArgs(args)`, which throws the form for an option
other than `--check`, `--check` twice, a file twice, or a file not ending in `.md`, and the lines it prints:
`wrapped <path>`, `would change <path>`, and the closing line of `--check`,
`Run npx agentrite wrap on these files, and stage them`. `parseArgs` already ends with `2` and the form for what a
parser throws.

`wrap(root, parsed)` in `scripts/agentrite.mjs` does the reading and writing:

1. With no file named, it runs `git rev-parse --show-toplevel` in `root`. When git cannot be run, or fails, it throws
   what git said, which ends with `1` (R5). It lists the staged files with
   `git diff --cached --name-only -z --diff-filter=ACMR` and keeps those ending in `.md`. The git it runs inherits the
   environment, so that in the hook `GIT_INDEX_FILE` names the index of the commit being made (R1)
2. The width comes from `agentrite.json` in `root` when files are named, and at the top of the work tree when none is,
   by `parseWrapWidth`, and is the default where there is no file. A file that cannot be read for another reason is
   refused with `1`, naming it (R6)
3. Every file is read before any is written. With `--check` and no file named, a staged file is read from the index: its
   mode and object by `git ls-files -s -z -- <path>`, its text by `git cat-file blob <object>`. A mode of `120000` is a
   symbolic link and a mode other than `100644` or `100755` is not a file: both end with `1`, with the path and the
   reason (R3, R4). Otherwise a file is read from disk, the named one from `root` and the staged one from the top. Every
   component of its path from there is checked by `lstat`, and a symbolic link among them ends with `1` with the path; a
   file opened is opened with `O_NOFOLLOW`. A staged file missing from the work tree is skipped. A file that cannot be
   read ends with `1` with the path and the reason, before anything is written (R1, R4)
4. Each text is given to `wrapMarkdown` at the width. Without `--check`, each file whose text changes is written in
   place, through a descriptor opened with `O_WRONLY | O_TRUNC | O_NOFOLLOW`, which keeps its mode, and `wrapped <path>`
   is printed; nothing is staged; it ends with `0` (R2). With `--check`, nothing is written, each file that would change
   is printed as `would change <path>`, then the closing line, and it ends with `1`, or with `0` and nothing printed
   when none would change (R3)

Paths are printed as named, and for staged files from the top of the work tree.

### The hook (R15 to R18)

`templates/project/pre-commit` is a shell script in the form of `commit-msg`, with the mark
`# agentrite: pre-commit hook` on its second line. It finds the top with `git rev-parse --show-toplevel`, refuses with
`pre-commit: the kit's command is not at <path>.` and what to do when
`<top>/node_modules/agentrite/scripts/agentrite.mjs` is missing, refuses with
`pre-commit: node is not on the PATH that git gives the hook, ...` and what to do when `node` is missing, and otherwise
runs `cd "$top" && exec node "$command" wrap --check`, whose output git shows and whose status it takes.

`scripts/agentrite-hook.mjs` holds the kit's hooks as data: `KIT_HOOKS`, one record per hook, with its name, its mark,
its template file and the sentence its foreign notice gives of what goes unchecked. `isKitHook(text, mark)`,
`foreignHookNotice(printed, hook)` and the notices iterate it or take one of it, so that neither `init` nor `refresh`
names a hook. `noRepositoryNotice(reason)` becomes one notice for both hooks: no git hook was written, why, what is then
not checked, and that `npx agentrite refresh` in a git repository writes them. A new `imageHooksNotice(printed)` says
that no `pre-commit` hook was written, because git's hooks directory there is the sandbox image's and cannot be written,
that the sandbox runs no `wrap` hook, and that `process.md` says to run `npx agentrite wrap` before a commit.

In `scripts/agentrite.mjs`, `hookPath` becomes `hooksDirectory(root)`, returning the directory or the reason there is
none. `writeHook` and `refreshHook` run over `KIT_HOOKS` with the hook's path in it, as they do today for `commit-msg`.
Before the `pre-commit` hook is written, `isImageHooksDirectory(directory, writable)`, a pure function of the hook
module, decides whether the directory is `/usr/local/lib/agentrite/hooks`, the one `container/sandbox.sh` names for a
project with the process, and cannot be written, as `accessSync(directory, W_OK)` tells. Then that hook is neither
written nor read, the notice is given, and the status is `0`. The `commit-msg` hook keeps its behavior there (R17). A
sandbox-only project gets neither hook, as now.

### The record commands (R25)

`wrappedEntry(entry, width)` in `scripts/agentrite-record.mjs` returns the lines of `wrapMarkdown(\`${entry}\n\`,
width)`, so an entry, a list item, is continued at its content column, two spaces, as today. `log`, `cancel` and `complete` give it the `wrapWidth` of the settings they already read, and `approve` wraps its entry through it, by a width argument of `approvedRecord`, `logEntry`, and the callers of `wrappedEntry`.
They commit with the hooks as before.

### The documents and the instructions (R19 to R22)

Each Markdown file the unit changes is first wrapped by the command in a commit of its own, so that the commits of
content show only their content, as the spec decides that each file the unit touches is wrapped by the command. The
unit's `spec.md` is left as approved: a wrap changes no requirement, and the approved text stays the one approved. Its
`plan.md` and `record.md` are wrapped by the command with the documents.

## Files

- `scripts/agentrite-wrap.mjs`: new, `wrapMarkdown`
- `scripts/agentrite-wrap-command.mjs`: new, the form, the parser and the printed lines of `wrap`
- `scripts/agentrite.mjs`: the command `wrap`, the hooks directory, `writeHook` and `refreshHook` over the kit's hooks,
  the width given to the record commands
- `scripts/agentrite-settings.mjs`: `wrapWidth`, its default, `parseWrapWidth`, `settingsText`
- `scripts/agentrite-hook.mjs`: `KIT_HOOKS`, the marks, the notices, `isImageHooksDirectory`
- `scripts/agentrite-record.mjs`: `wrappedEntry` by the module, at a width
- `scripts/agentrite-log.mjs`, `scripts/agentrite-approve.mjs`: the width of the entry
- `templates/project/pre-commit`: new, the hook
- `templates/project/agentrite.json`: `"wrapWidth": 120`
- `package.json`: the two new modules in `files`, and `markdown-it` as a devDependency, with `package-lock.json`
- `tests/agentrite-wrap.test.mjs`, `tests/agentrite-wrap-judge.test.mjs`, `tests/agentrite-wrap-command.test.mjs`,
  `tests/pre-commit-hook.test.mjs`: new
- `tests/agentrite-settings.test.mjs`, `tests/agentrite-config.test.mjs`, `tests/installed-kit.mjs`,
  `tests/agentrite-hook.test.mjs`, `tests/agentrite-init.test.mjs`, `tests/agentrite-refresh.test.mjs`,
  `tests/agentrite-record.test.mjs`, `tests/agentrite-log.test.mjs`, `tests/agentrite-approve.test.mjs`,
  `tests/agentrite-cancel.test.mjs`, `tests/agentrite-complete.test.mjs`, `tests/sandbox-commit-msg.test.mjs`: the cases
  below, and the expected output of `init` and `refresh` where it lists the hook's lines
- `process.md`, `AGENTS.md`, `COMMANDS.md`, `SETUP.md`, `SANDBOX.md`, `README.md`: the documents

## Tasks

### The wrapping module

- [x] Write `tests/agentrite-wrap.test.mjs`, a case per rule of R7 to R14: a line cut at the last space that fits, a
  line
  of exactly the width kept, lines never joined, a word longer than the width alone (R7); no break inside a code span,
  one not closed on its line, a link or image destination, an autolink, an inline tag and a comment (R8); no break
  before a block start, nor after a backslash, at an earlier space, and past the width when none is left (R9); hard
  breaks kept at the end of the last part (R10); the leading characters of each kind of list item and quote, the
  layouts that the reviews of this unit found, and a line that is left as it is because its leading characters are not
  read (R11); each block of R12 left byte for byte and its neighbour broken, so that a skip cannot pass because
  everything around it is skipped; the line endings and the final ending (R13); idempotence of every case's output and
  of this repository's Markdown (R14) (R24)
- [x] Write `scripts/agentrite-wrap.mjs` by the approach until the tests pass (R7 to R14, R24)
- [x] Add `markdown-it` as a pinned devDependency, with `package-lock.json` in step, and write
  `tests/wrap-judge.mjs` and `tests/agentrite-wrap-judge.test.mjs`, the judge of R24: fixed documents and documents
  generated from a fixed seed parse to the same tokens before and after, in CommonMark mode with tables, with white
  space collapsed only in the running text of an inline run and never in code, raw HTML, a tag or an attribute, and are
  stable on a second pass. A second check takes the line ranges that the parser gives to a fence, an indented code
  block, an HTML block, a heading, a table and a thematic break, nested in lists and quotes too, and requires every line
  of such a block to come out byte for byte, in one run. The package's `files` names neither `markdown-it` nor the
  tests (R24)

### The setting

- [x] Add cases to `tests/agentrite-settings.test.mjs`: `parseWrapWidth` gives 120 for a file without the key, the value
  for 100 and 140, and refuses 99, 0, `100.5`, `"120"` and `null` naming the file and `wrapWidth`, and a text that is
  not JSON naming the file; `parseSettings` returns `wrapWidth`, defaulted, and refuses a bad value; `settingsText`
  writes it after `roles`. Add to `tests/agentrite-config.test.mjs` that `config` writes `"wrapWidth": 120` after
  `roles`, and that a file without the key is skipped byte for byte. Give `kitSettingsText` in `tests/installed-kit.mjs`
  a `wrapWidth` defaulting to 120 (R6, R23)
- [x] Add `wrapWidth` to `scripts/agentrite-settings.mjs`, `templates/project/agentrite.json` and `settingsToWrite` of
  `init` until the tests pass, and assert in `tests/agentrite-refresh.test.mjs` that `refresh` leaves an
  `agentrite.json` without the key unchanged (R6, R23)

### The command

- [x] Write `tests/agentrite-wrap-command.test.mjs`. For `parseWrapArgs`: an unknown option, `--check` twice, a file
  twice and a file not ending in `.md` throw the form, and the command run with each ends with `2` and prints it (R4).
  Run in a git repository: a named file wrapped in place with `wrapped <path>`, an unchanged one not written and its
  modification time kept, nothing printed and `0` when none changes (R2); with no file named, from a subdirectory, the
  staged `.md` files wrapped from the top and a staged file of another kind and a deleted one left, nothing staged
  (R1, R2); `--check` printing `would change` and the closing line with `1`, and nothing with `0` (R3); `--check`
  judging the index when the staged and work tree versions differ, either way (R1, R3); a named and a staged symbolic
  link, and a file under a symbolic link to a directory, ending with `1` with nothing written; a file that cannot be
  read ending with `1` before any other is written (R4); outside a git repository, `1` with what git said with no file
  named, and the named file wrapped (R5); the width from `wrapWidth`, from the directory named when files are named
  and from the top when none is, the default without the file, and a bad value and a file that is not JSON refused with
  `1` (R6) (R24)
- [x] Write `scripts/agentrite-wrap-command.mjs` and `wrap` in `scripts/agentrite.mjs`, add `wrap` to `COMMANDS`, and
  add both new modules to `files` of `package.json`, until the tests pass (R1 to R6)

### The hook

- [x] Add to `tests/agentrite-hook.test.mjs` that the template `pre-commit` holds its mark, that `isKitHook` tells each
  mark apart, the text of the foreign notice of each hook, the notice for both hooks outside a repository, the image's
  notice, and `isImageHooksDirectory` true only for the image's path when it cannot be written. Add to
  `tests/sandbox-commit-msg.test.mjs` that the image's path in the hook module is the directory that
  `container/sandbox.sh` exports for a project with the process (R15, R17)
- [x] Add to `tests/agentrite-init.test.mjs` and `tests/agentrite-refresh.test.mjs` the cases of `commit-msg` for
  `pre-commit`: written executable beside it, at `core.hooksPath`, skipped by `init` when a file is there, rewritten by
  `refresh` when marked, left with the notice when not, a symbolic link left, none in a sandbox-only project, and the
  one notice outside a repository. Update the expected output of the cases that list the hook lines (R15, R17)
- [x] Write `tests/pre-commit-hook.test.mjs`, in the form of `tests/commit-msg-hook.test.mjs`, with the kit's `scripts/`
  copied under `node_modules/agentrite`: a commit of a staged Markdown file that `wrap` would change refused with the
  command's output, the same commit made after `npx agentrite wrap` and `git add`; a commit of wrapped files and of
  files of other kinds made; a commit with `--no-verify` made; the refusals when the kit is not at the path and when
  `node` is not on the `PATH` (R16, R18, R24)
- [x] Write `templates/project/pre-commit`, `KIT_HOOKS`, the notices and `isImageHooksDirectory` in
  `scripts/agentrite-hook.mjs`, and `hooksDirectory`, `writeHook` and `refreshHook` over the hooks in
  `scripts/agentrite.mjs`, until the tests pass (R15 to R18)

### The record commands

- [x] Change the cases of `wrappedEntry` in `tests/agentrite-record.test.mjs` to give a width, and add that an entry is
  not broken before a list marker or inside a code span, and that an entry at 100 and at 120 is as `wrapMarkdown` leaves
  it. Add to the tests of `log`, `approve`, `cancel` and `complete` a project with `"wrapWidth": 100`, whose entry is
  wrapped at 100 and passes `wrap --check`, and to those of `complete` a review entry whose opening through the role is
  of 99 characters, written by `log` at 100 and read by `complete` (R25)
- [x] Wrap the entries by the module at the project's `wrapWidth` in `scripts/agentrite-record.mjs`,
  `scripts/agentrite-log.mjs`, `scripts/agentrite-approve.mjs` and the callers in `scripts/agentrite.mjs`, until the
  tests pass (R25)

### The documents

- [x] Run `npx agentrite wrap` on `process.md`, `AGENTS.md`, `COMMANDS.md`, `SETUP.md`, `SANDBOX.md` and `README.md`,
  check by `git diff --word-diff` that no word changed, and commit them alone
- [x] `process.md`, "Commits": one bullet that says to run `npx agentrite wrap` on the Markdown files of a commit before
  making it, and not to wrap by hand and correct the length afterwards, naming no width and no rule on what the command
  leaves alone (R19)
- [x] `AGENTS.md`, "Line limit": code is wrapped at 120 characters by hand; Markdown is wrapped by `npx agentrite wrap`
  as `process.md` says, this repository keeping `wrapWidth` at its default; the lines the command leaves as they are, as
  headings and link reference definitions, are held to 120 characters by hand; the exception for a line of a table is
  kept. Find the commits that wrote the present text with `git log -S`, check the change against their units'
  requirements as "The length of the kit's instructions" says, and log the units and commits checked in `record.md`
  (R20)
- [x] `COMMANDS.md`: the row of `npx agentrite wrap [--check] [<file>...]` in the table, after `refresh`'s, and a
  section "agentrite wrap" after "agentrite refresh", in the form of the others, with its forms, its files, the staged
  files and the index under `--check`, `--check`, the width and where it is read, what it prints, the symbolic links,
  its exit statuses by "Exit statuses", and a pointer to "Git hooks" of `SETUP.md`. In `init`, `refresh` and `config`,
  the hooks and `wrapWidth` where the hook and the file are described. In `log`, `approve`, `cancel` and `complete`,
  that the entry is wrapped by the command's rules at `wrapWidth`, that an entry is supported while its opening through
  the role fits on one line at that width, and the `pre-commit` hook beside `commit-msg` among the repository's hooks
  (R21, R25)
- [x] `SETUP.md`: "Git hooks" written for two hooks, with what each does and refuses, their marks, the refusals of
  `pre-commit`, what both share stated once, and `--no-verify`; the row of `.git/hooks/pre-commit` among the files
  `init` writes; "On a fresh clone" for both hooks; `wrapWidth` as the tenth key of "The project's settings" in its
  table, its paragraph and the default file shown. `SANDBOX.md`: in "Commit messages", the image's `pre-commit` notice
  of `init` and `refresh` and that the sandbox runs no `wrap` hook, with the notice shown. `README.md`: the line of
  `templates/project/` in "What is here" names both hooks (R17, R18, R21, R22)
- [x] Check `WORKFLOWS.md` and `CONTRIBUTING.md`: no way's commands change, and the lists of tests in "Adding a harness"
  name the tests that hold a case per harness, which the new tests do not, so neither changes; log that in `record.md`
  (R22)
- [x] Run `npx agentrite wrap` on every Markdown file the unit changed, its `plan.md` and `record.md` among them and its
  `spec.md` not, and check that `npx agentrite wrap --check` passes on what is staged (R19, R20)

## Verification

- [x] `npm test` passes
- [x] `npm run check-changes` passes after the commits
- [x] In a scratch project set up by the working tree's `init`, a commit of a Markdown file with a long line is refused
  by the hook, and made after `npx agentrite wrap` and `git add`
- [x] `npx agentrite wrap --check` on every Markdown file of the repository ends, and running `wrap` twice on a copy of
  each leaves the second run with nothing to change

## Commit Points

- [x] `feature-0134 Plan the wrap command`: `plan.md` and the planner's entry in `record.md`
- [x] `feature-0134 Add the wrapping of Markdown prose`: the module and its tests. No command changes
- [x] `feature-0134 Add the wrapWidth setting`: the setting, the template and their tests
- [x] `feature-0134 Add the wrap command`: the command, `package.json` and their tests
- [x] `feature-0134 Add the pre-commit hook`: the hook, `init` and `refresh`, and their tests
- [x] `feature-0134 Wrap record entries by the wrap command`: the record commands and their tests
- [x] `feature-0134 Rewrap the documents the unit changes`: the output of the command alone
- [x] `feature-0134 Document the wrap command and its hook`: the documents, and the final rewrap
