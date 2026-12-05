# 0134 Wrap Markdown prose with a command

## Approach

The work has four parts, in this order: the pure wrapping module with its unit tests; the `wrapWidth` setting; the
`wrap` command; then the `pre-commit` hook, the record commands and the documents. Each part leaves `npm test` passing.

### The wrapping module (R7 to R14, R24)

`scripts/agentrite-wrap.mjs` exports one function, `wrapMarkdown(text, width)`, which returns the text rewrapped. It
reads no file and runs no program. It is line based, with no parser dependency, as the spec decides.

* **Lines.** The text is split into lines that keep their own ending (`\r\n`, `\n`, or none for a last line without
  one). A line not rewrapped is copied with its ending, byte for byte (R12, R13)
* **Front matter.** A first line of exactly `---` opens front matter, which runs to the next line of `---` or `...`. It
  is copied as it is. Without a closing line, the whole file is left as it is (R12)
* **Containers.** Each line is read under the stack of block quotes and list items open at it. A block quote's prefix is
  `>` with its optional space, as written. A list item's marker is `-`, `+`, `*`, or one to nine digits and `.` or `)`,
  followed by one to four spaces, and its content column is where its text starts. A line indented to at least that
  column continues the item. A blank line keeps the item open when the next non-blank line is indented to its column. A
  non-blank line that is less indented, and that would continue a paragraph of the item, is a lazy continuation line and
  joins the paragraph (R11)
* **Where the container rule takes effect.** The rule of requirement 11 that a paragraph in more than two containers
  is left as it is takes effect when a paragraph opens: its containers are counted there, as the quotes read from the
  line's prefix plus the list items open at it, and a paragraph above two is kept with its lines and copied when it
  ends. The count reads a quote indented to an open item's content column as inside that item, whichever line of the
  item the quote is on, so that a quote, an item and a quote are three. Where the nesting is in doubt, the decision of
  the spec lets prose stay as written
* **Left as written.** Inside its containers, a line that opens one of these is copied as it is, with what the block
  holds: a fence of three or more backticks or tildes, to its closing fence or the end of the container; an indented
  code block, four or more spaces past the content column, not inside a paragraph; an ATX heading; a paragraph whose
  next line is a setext underline, with the underline; a thematic break; a table, a line that starts with `|` or a
  paragraph line followed by a delimiter row, and the lines with a `|` after it to a blank line; a link reference
  definition, `[label]:`; a footnote definition line, `[^label]:`; an HTML block or comment, a line that starts with `<`
  and a tag name, `</`, `<!` or `<?`, to a blank line, or for a comment to its `-->`. Any other line that is not prose
  is also copied (R12)
* **Paragraphs.** A paragraph is the run of prose lines of one container between the blocks above, blank lines, and the
  start of another item or quote. A line that ends in a hard break, two or more spaces or a backslash, ends its segment
  with the break as written, and the next line starts a new segment (R10). Each segment's lines are joined: leading
  indentation and trailing spaces are dropped at each join and one space is put there. The joined text is rewrapped
  greedily from the first line's prefix, with each following line given the continuation prefix: the quote's `>` prefix
  as written, and the item's content column in spaces (R7, R11)
* **Break points.** The joined text is cut into tokens at single spaces. No token boundary is made inside a code span (a
  run of N backticks to the next run of exactly N, the run being literal when there is none), inside the destination of
  a link or image (`](` to its matching `)`), inside an autolink (`<scheme:...>` or `<address@host>`), or inside an
  inline HTML tag. A run of two or more spaces between words is not a break point either, and is kept as written (R8,
  R14)
* **Refused breaks.** A break is not made before a token that, at the start of a line, Markdown would read as the start
  of a block: a list marker (`-`, `+`, `*`, or one to nine digits and `.` or `)`, followed by a space or the end of the
  line), `#` up to six times followed by a space or the end, `>`, three or more backticks or tildes, `|`, a thematic
  break or a setext underline (a token of only `-`, `*`, `_` or `=`), or the start of an HTML block. Nor is a break made
  after a token that ends in a backslash. The line is broken at the space before instead, and when none is left it goes
  past the width, as a word longer than the width does (R7, R9)
* **Endings.** The lines of a rewrapped segment end with the ending of its first line, or `\n` when it has none, and its
  last line ends as the segment's last line did, so the file ends as it did (R13)

A segment rewrapped to the lines it had is the same text, so a file that is already wrapped comes back equal, which is
what lets the command leave it unwritten and keep its modification time (R2, R13).

Two readings, logged in `record.md`. First, R9's list is read with its rule, "a character sequence that Markdown reads
as the start of a block", so a thematic break, a setext underline and the start of an HTML block are refused at a line's
start too, since each would change the file's meaning. Second, a break is made at a single space only: breaking at a run
of spaces would remove it, and the join of the next run puts back one space, which may then fit, so the output would
change when given back, against R14. Keeping the run whole satisfies R7, R8 and R14 together.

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

Each Markdown file the unit changes is first rewrapped by the command in a commit of its own, so that the commits of
content show only their content, as the spec decides that each file the unit touches is wrapped by the command. The
unit's `spec.md` is left as approved: a rewrap changes no requirement, and the approved text stays the one approved. Its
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
- `package.json`: the two new modules in `files`
- `tests/agentrite-wrap.test.mjs`, `tests/agentrite-wrap-command.test.mjs`, `tests/pre-commit-hook.test.mjs`: new
- `tests/agentrite-settings.test.mjs`, `tests/agentrite-config.test.mjs`, `tests/installed-kit.mjs`,
  `tests/agentrite-hook.test.mjs`, `tests/agentrite-init.test.mjs`, `tests/agentrite-refresh.test.mjs`,
  `tests/agentrite-record.test.mjs`, `tests/agentrite-log.test.mjs`, `tests/agentrite-approve.test.mjs`,
  `tests/agentrite-cancel.test.mjs`, `tests/agentrite-complete.test.mjs`, `tests/sandbox-commit-msg.test.mjs`: the cases
  below, and the expected output of `init` and `refresh` where it lists the hook's lines
- `process.md`, `AGENTS.md`, `COMMANDS.md`, `SETUP.md`, `SANDBOX.md`, `README.md`: the documents

## Tasks

### The wrapping module

- [x] Write `tests/agentrite-wrap.test.mjs`, a case per rule: a paragraph joined and broken greedily, with a line of
  exactly the width kept and one over it broken; a word longer than the width alone and unbroken (R7); no break inside a
  code span, also one of two backticks holding a space, a link or image destination, an autolink and an inline HTML tag,
  with their spaces kept (R8); no break before `-`, `+`, `*`, `1.`, `1)`, `#`, `>`, a fence, `|`, `---`, `===` or
  `<div`, nor after a token ending in `\`, each breaking at the space before, and a line going past the width when no
  space is left (R9); hard breaks by two spaces and by a backslash kept and not joined across (R10); list items of each
  marker, ordered numbers kept, continuation at the content column, lazy continuation lines, nested lists and quotes,
  quotes with and without the space after `>` (R11); each block of R12 left byte for byte, an unclosed front matter and
  an unknown line among them (R12); `\r\n` and `\n` kept per line, new breaks taking the first line's ending or `\n`, a
  file without a final ending (R13); a run of two spaces kept and not broken at; idempotence over every case's output
  and over each of this repository's Markdown files, and a file already wrapped returned equal (R14) (R24)
  The cases of requirement 11 on nesting are told apart in pairs: a paragraph in three containers is returned byte for
  byte, and the same layout with one container less, such as a quote after an item that has ended, wraps with its prefix
  kept. A case that is left as written has its neighbour that is supported, so that a test of the skip cannot pass
  because everything around it is skipped as well
- [x] Write `scripts/agentrite-wrap.mjs` by the approach until the tests pass (R7 to R14, R24)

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
  Run in a git repository: a named file rewrapped in place with `wrapped <path>`, an unchanged one not written and its
  modification time kept, nothing printed and `0` when none changes (R2); with no file named, from a subdirectory, the
  staged `.md` files rewrapped from the top and a staged file of another kind and a deleted one left, nothing staged
  (R1, R2); `--check` printing `would change` and the closing line with `1`, and nothing with `0` (R3); `--check`
  judging the index when the staged and work tree versions differ, either way (R1, R3); a named and a staged symbolic
  link, and a file under a symbolic link to a directory, ending with `1` with nothing written; a file that cannot be
  read ending with `1` before any other is written (R4); outside a git repository, `1` with what git said with no file
  named, and the named file rewrapped (R5); the width from `wrapWidth`, from the directory named when files are named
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
