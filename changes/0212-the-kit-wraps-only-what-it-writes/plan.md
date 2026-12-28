# 0212 The kit wraps only what it writes

## Approach

The work goes in four steps, each leaving a coherent tree: this repository moves to rumdl first, so that its Markdown
has a tool before `wrap` goes; then the breaking of an entry changes; then the command, the hook and the rule go; then
the documents and contracts that are left. Each step has its tests in a commit before its code. A document that
describes what a step changes and that a test reads is changed in that step.

### The breaking of an entry

`scripts/agentrite-wrap.mjs` keeps its name and is reduced to one export, `wrappedEntry(entry, width)`, with `width` a
number or `null`, which returns the lines of the entry. It moves there from `scripts/agentrite-record.mjs`, whose
version only calls `wrapMarkdown`. `wrapMarkdown` and all that reads a whole file go: `splitLines`, `leftAloneLines`,
`LineReader`, `tableLines`, `frontMatterLength`, `setextTextLines`, `unreadLead`, `readLead`, and the patterns only they
use. An entry always opens with `- ` and a timestamp, so its first line has the prefix `- ` and each further one two
spaces, and no marker is read.

With `null`, the result is the entry as one line. With a number, spaces at the end of the entry stay on its last line
and do not count for its length, as today, and lines are cut from the front until the rest fits. R2 asks for today's
lines wherever they meet R13, and today's kit is more cautious than R13, so a space has one of three grades:

- **Forbidden** by R13, never a break: inside a closed code span, the destination or title of a real link or image, an
  autolink or a closed HTML tag or comment; before what opens a block: a list marker, an ATX heading, `>`, a fence, a
  thematic break, an HTML block or a definition (`DEFINITION_START`); where the line before the break, or the whole rest
  after it, would read as a heading underline or a thematic break; and where either would read as the delimiter row of a
  table and it or the line before it holds a pipe. A tab counts as a space does after a marker
- **Avoided** by today's kit but not forbidden: a run of two or more spaces; what follows a backtick run, a `](`, or a
  tag that is not closed, or a link with a title, to the end of the text; a space after a backslash; and before what
  `BLOCK_START` matches and the list above does not, as `|`, `<https://x.y>` or `=== a`
- **Free**: every other space

Each cut takes the last free space that lets the line fit, else the last avoided one that does, else the first of either
grade after the width, else the rest stays whole. A break replaces the whole run of spaces. This gives today's lines
whenever those meet R13: where today's kit finds a free space that fits, it is the one taken, and where it finds none,
its line is right only if no avoided one would have shortened it. A pipe or a tab in the text no longer keeps a line
whole. An opener that is not closed is plain text for the forbidden grade, since an entry is a whole paragraph and
nothing after it can close it.

`unbreakableSpaces`, `unbreakableConstruct` and the functions under them stay as the source of the avoided grade. The
forbidden grade needs the exact end of a link with a title, and a scan that goes on after an opener that is not closed.
Where one scanner can give both, as by each construct saying whether it is closed, it does, rather than two being kept
side by side.

### The hook of the earlier kit

`KIT_HOOKS` loses `pre-commit`. Every hook left is in the image, so its field `inImage` goes too, and `isWrittenHook` is
told only whether the directory is the image's and whether the hook is there. `scripts/agentrite-hook.mjs` names the
hook that `refresh` removes in a constant of its own, with its name and its mark, which `isKitHook` takes as it takes a
hook.

### This repository's hook

`pre-commit.sh` is a bash script that bash 3.2 can run, run by git from the top of the work tree:

- The paths come from `git diff --cached --name-only -z --diff-filter=ACMR -- '*.md'`, read with `read -r -d ''`. Git
  gives the hook `GIT_INDEX_FILE`, so the script sets no index of its own and judges the right one for
  `git commit -- <path>` and for `log --message`. With no path it exits 0 before it looks for `node` or rumdl
- Each file is read by `git cat-file blob ":0:$path"` and piped into `node <top>/node_modules/rumdl/bin/rumdl check`,
  with the options `--no-cache`, `--quiet`, `--config <top>/.rumdl.toml`, `--stdin` and `--stdin-filename="$path"`,
  joined so that a name that begins with `-` is read as a name. Nothing is written: `--no-cache` keeps rumdl from making
  `.rumdl_cache/`. Checked with 0.4.4: it prints `<path>:<line>:<column>: [MD013] ...` on standard output and exits 1,
  for paths with spaces too
- Every file is judged before the script refuses, so that one run names them all. It then says to run `npx rumdl fmt` on
  them and stage them
- rumdl that cannot run also exits non-zero, with nothing on standard output, as when its package for the platform is
  missing. The script then refuses with what rumdl said, and does not say to run `fmt`. A failure of git refuses too

The link is made by
`ln -sf "$(git rev-parse --show-toplevel)/pre-commit.sh" "$(git rev-parse --git-path hooks)/pre-commit"`, run at the
root of the main work tree on the host. The target is the script's absolute path, so it also holds for a hooks directory
that `core.hooksPath` puts elsewhere, and the command is run again after the repository moves.

### What the implementer meets on the way

- `npx agentrite` here runs the working tree. Until the commit that removes `wrap`, wrap the Markdown of a commit with
  `npx agentrite wrap`, and from that commit on with `npx rumdl fmt`. The installed `process.md` names
  `npx agentrite wrap` until the repository moves to the release of this unit, and `standards.project.md` says what
  holds here
- `npx rumdl fmt` is run on the files of a commit alone, and never on the whole repository, since rewrapping existing
  Markdown is a non-goal
- `CHANGELOG.md` is not changed, as `AGENTS.md` says under "Releasing"

## Files

New:

- `.rumdl.toml`: the configuration of R20, as it stands there
- `pre-commit.sh`: this repository's hook, executable
- `tests/repository-pre-commit.test.mjs`: the hook end to end, in temporary repositories

Deleted:

- `scripts/agentrite-wrap-command.mjs`, `scripts/agentrite-wrap-files.mjs`, `templates/project/pre-commit`
- `tests/agentrite-wrap-command.test.mjs`, `tests/agentrite-wrap-judge.test.mjs`, `tests/wrap-judge.mjs`,
  `tests/pre-commit-hook.test.mjs`

Changed, code and settings:

- `package.json`, `package-lock.json`: `rumdl` at `0.4.4` in, `markdown-it` out, since only `tests/wrap-judge.mjs`
  imports it, and the two deleted scripts out of `files`
- `scripts/agentrite-wrap.mjs`: reduced to `wrappedEntry`
- `scripts/agentrite-record.mjs`: without `wrappedEntry`
- `scripts/agentrite-approve.mjs`, `scripts/agentrite-log.mjs`: the import, and the width typed as a number or `null`
- `scripts/agentrite-settings.mjs`: the key `wrapWidth` holds `null` too, its type and message say so, and
  `parseWrapWidth` and `WRAP_WIDTH_KEY` go
- `scripts/agentrite-hook.mjs`: as "The hook of the earlier kit" says, without `imageHooksNotice`
- `scripts/agentrite.mjs`: the imports, `COMMANDS`, `plannedHooks`, `refreshHooks` and their comments, and the type in
  `completeUnit`

Changed, tests:

- `tests/agentrite-wrap.test.mjs`: the cases of `wrappedEntry`, moved from `tests/agentrite-record.test.mjs` and added
  to, in the place of those of `wrapMarkdown`
- `tests/agentrite-record.test.mjs`, `tests/agentrite-settings.test.mjs`, `tests/agentrite-hook.test.mjs`,
  `tests/agentrite-init.test.mjs`, `tests/agentrite-refresh.test.mjs`, `tests/agentrite-run.test.mjs`,
  `tests/agentrite-extensions.test.mjs`, `tests/settings-update.test.mjs`, `tests/package-documents.test.mjs`,
  `tests/contracts.test.mjs`
- `tests/record-command.mjs`, `tests/agentrite-log.test.mjs`, `tests/agentrite-approve.test.mjs`,
  `tests/agentrite-cancel.test.mjs`, `tests/agentrite-complete.test.mjs`: `null`, and `assertWrapCheckPasses` gone
- `tests/commit-msg-hook.test.mjs`, `tests/reference-transaction-hook.test.mjs`: they no longer remove a `pre-commit`
  hook that `init` wrote
- `tests/sandbox-git-environment.test.mjs`: the new hook test in the place of the deleted one in `FILES`

Changed, documents:

- `process.md`, `standards.project.md`, `CONTRACTS.md`, `COMMANDS.md`, `SETUP.md`, `SANDBOX.md`, `README.md`,
  `CONTRIBUTING.md`, and the unit's `record.md`

## Tasks

This repository moves to rumdl:

- [x] 1. Install rumdl with `npm install --save-dev --save-exact rumdl@0.4.4`, see that the lockfile holds its packages
  for every platform and not only this one, and add `.rumdl.toml` with the content of R20 (R20)
- [x] 2. Write `tests/repository-pre-commit.test.mjs`. Each case makes a temporary repository with `pre-commit.sh`,
  `.rumdl.toml`, a link to the installed rumdl and the hook linked by the command of `CONTRIBUTING.md`, with an
  environment free of the sandbox's git configuration, as `tests/pre-commit-hook.test.mjs` does. Cases: a staged file
  with a line over 120 refused, naming the file and `npx rumdl fmt`; two such files both named; a path with a space; a
  wrapped file let through; the index judged and not the work tree, both ways round; `git commit -- <path>` judging that
  path and not another staged file; `log --message` let through with a long entry, and refused on a record that holds an
  overlong line, with `record.md` and the index as they were; a commit with no Markdown let through with rumdl and
  without; rumdl missing and `node` missing each refused with what to do; and no `.rumdl_cache/` or other new file left
  (R21, R25)
- [x] 3. In `tests/package-documents.test.mjs`, assert that `rumdl` is a devDependency at exactly `0.4.4` and that
  `files` of `package.json` holds neither `.rumdl.toml` nor `pre-commit.sh` (R20)
- [x] 4. Write `pre-commit.sh`, executable, with a comment that says what it is and that `CONTRIBUTING.md` describes it,
  and without the line `# agentrite: pre-commit hook`. `tests/shell-scripts.test.mjs` runs ShellCheck on it once git
  tracks it (R21)
- [x] 5. Reword the line limit of `standards.project.md` by R22 (R22)
- [x] 6. In `CONTRIBUTING.md`, add the rows of `.rumdl.toml` and `pre-commit.sh` to "What the repository holds besides
  the package", and a section `### pre-commit.sh` under "Commands" with the command of the link, that it replaces the
  hook of the earlier kit, that it is run on the host, what the hook refuses, and that it needs `npm ci` (R21, R23)

The breaking of an entry and `null`:

- [x] 7. Move `wrappedEntry` as it is from `scripts/agentrite-record.mjs` to `scripts/agentrite-wrap.mjs`, with the
  imports of its callers and tests, and its cases from `tests/agentrite-record.test.mjs` to
  `tests/agentrite-wrap.test.mjs` with their expected lines unchanged. Nothing changes in what it does, and every test
  passes (R2)
- [x] 8. Add to `tests/agentrite-wrap.test.mjs` for `wrappedEntry`: `null` gives one line whatever the length; a text
  with a pipe, a tab or two spaces between its words is broken, each line within the width; a run of spaces is replaced
  by the break; a free space is taken before an avoided one that fits later; no break inside a code span, a destination,
  a title, an autolink or a tag; words after a link with a title and after an opener that is not closed are broken; no
  line opens a block or reads as a heading underline or, after a line with a pipe, as a table's delimiter row; and a
  line is left long where only such breaks are left (R2, R3, R13, R25)
- [x] 9. In `tests/agentrite-settings.test.mjs`, take `null` as a value of `wrapWidth` that `parseSettings` holds, and
  refuse `99`, `0`, `-120`, `100.5`, `"120"`, `false`, `true`, a list and a missing key, each message naming the file,
  the key and `null`. In the tests of `log`, `approve`, `cancel` and `complete`, add for each a project with `wrapWidth`
  `null` whose entry is one line, longer than 120 where the command's text can give that length, by
  `commitWrapWidth(given, null)`. The text of `approve` is fixed and shorter than 100, so its case shows that the entry
  is one line. For `complete` the review it reads is one line too (R1, R3, R25)
- [x] 10. Take `null` in the key `wrapWidth` of `scripts/agentrite-settings.mjs`. What it must hold reads: a whole
  number of 100 or more, the width the kit breaks its entries at, or null, for entries on one line. `whenMissing` stays
  (R1)
- [x] 11. Give `wrappedEntry` the width `null` and the grades above, and type the width of its callers as a number or
  `null`. `wrapMarkdown` keeps its behavior until task 17, since the command still uses it (R2, R3, R13)
- [x] 12. Compare the new lines with those of the base commit's `wrappedEntry` by a scratch script that is not
  committed: every entry of `## Log` in `changes/`, joined to one line, and some thousands of generated texts of words,
  runs of spaces, code spans, links with and without titles, tags, pipes, tabs and block openers, at 100 and 120. Where
  the old lines meet R13 the new ones are equal, and the new ones always meet R13. Record in `record.md` what was
  compared and the outcome, and turn each difference that was a fault into a case of task 8 (R2, R13)

What goes:

- [x] 13. Change the tests of the command. `wrap` is refused with what an unknown name gives and exit status 2, the
  usage texts in `tests/agentrite-init.test.mjs` and `tests/agentrite-run.test.mjs` lose its line,
  `tests/agentrite-extensions.test.mjs` loses its run, and the list in `tests/package-documents.test.mjs` loses the two
  scripts. The test there of `markdown-it` goes, and its assertion that the package has no `dependencies` stays, in the
  test of task 3 (R4, R5, R25)
- [x] 14. Change the tests of the hooks. `tests/agentrite-hook.test.mjs`: two hooks, no notice that names `pre-commit`
  or Markdown, and the one outside a git repository naming the two checks.
  `tests/agentrite-init.test.mjs`: no `pre-commit` hook written or printed, one that is there left with no line, and
  none in the image's directory or a sandbox-only project. `tests/agentrite-refresh.test.mjs`: a marked regular file
  removed with `removed .git/hooks/pre-commit`, and under `core.hooksPath` with the path printed as the hooks' are; an
  unmarked file, and a symbolic link to a marked file, left with no line and no notice; none written where there is
  none; and a marked one left in a sandbox-only project. `tests/settings-update.test.mjs`: without the line of the hook
  (R6, R7, R8, R25)
- [x] 15. Delete `tests/agentrite-wrap-command.test.mjs`, `tests/agentrite-wrap-judge.test.mjs`, `tests/wrap-judge.mjs`
  and `tests/pre-commit-hook.test.mjs`, the cases of `wrapMarkdown` in `tests/agentrite-wrap.test.mjs` and those of
  `parseWrapWidth` in `tests/agentrite-settings.test.mjs`. Remove `assertWrapCheckPasses` and rename the tests that
  called it, remove the `rmSync` of `pre-commit` from the two other hook tests, and swap the file in
  `tests/sandbox-git-environment.test.mjs`, whose test title then says that the files start `init` or `refresh` or run a
  hook (R5, R6)
- [x] 16. Remove `wrap` from `COMMANDS`, the two scripts, their entries in `files`, `parseWrapWidth` and
  `WRAP_WIDTH_KEY`, and `markdown-it` with `npm uninstall` (R4, R5)
- [x] 17. Reduce `scripts/agentrite-wrap.mjs` to what `wrappedEntry` uses, its opening comment included (R5)
- [x] 18. Remove `templates/project/pre-commit`, `pre-commit` of `KIT_HOOKS`, `inImage` and `imageHooksNotice`, and
  simplify `isWrittenHook` and `plannedHooks`, with the calls of `isWrittenHook` in `tests/agentrite-hook.test.mjs` (R6,
  R8)
- [x] 19. Have `refresh` remove the hook of the earlier kit after it has written the others: a regular file with the
  mark, at `pre-commit` in the directory `hooksDirectory` gives, with `removed <path>` by `printedHookPath`. `init` does
  not look at the path (R7)
- [x] 20. Remove the bullet of `process.md` on `npx agentrite wrap`, and see with
  `grep -rn "agentrite wrap" process.md standards.md roles templates` that no instruction file or template of the
  package names it (R9)
- [x] 21. Log in `record.md` the check of the instruction files: `git log -S` finds `02ea3324` of unit 0134 for the rule
  of `process.md`, and `02ea3324` and `44e0359f` of units 0134 and 0200 for the line limit, whose text on headings and
  definitions goes back to `1cff30e2` of unit 0094. Run the search again on the final wording, check the change against
  the requirements of those units, and name what was found (R24)

The contracts and the documents:

- [x] 22. In `tests/contracts.test.mjs`, remove the test `C30` and the import of `wrapMarkdown`, and add the test `C39`:
  entries of a reviewer, a review-merger, a proposed decline and its decision, laid out at 120 and again with breaks at
  other spaces and the opening on the first line, give equal results of `logEntries` in all but `firstLine`, which holds
  the opening in both, and a record whose rewrapped entry stood after a blank line at the base gives no violation of
  `findSplitEntries` (R11)
- [x] 23. In `CONTRACTS.md`, reduce C30 to its heading and the line `Removed`, and add C39 after C38 with the content of
  R10. Then check every line number the document cites of a file this unit changed, `scripts/agentrite.mjs`,
  `scripts/agentrite-record.mjs`, `scripts/agentrite-log.mjs`, `scripts/agentrite-approve.mjs` and `process.md` among
  them, against the final tree, and correct those that moved (R10)
- [x] 24. In `COMMANDS.md`, remove the row and the section of `wrap`, bring `init`, `config` and `refresh` to R12, give
  the rules of R13 in the section of `log`, and in `approve`, `cancel` and `complete` say that their entries are broken
  as that of `log` is and name `commit-msg` alone among the kit's hooks that the commit runs. Links to `#agentrite-wrap`
  go with it (R12, R13)
- [x] 25. In `SETUP.md`, bring "Installing it into a project", "On a fresh clone" and "Git hooks" to R14: the row, the
  count, the table, the marks, the messages, what each command does with the hooks, the call from a hook of the
  project's own, the sandbox-only paragraph and `--no-verify` (R14)
- [x] 26. In `SETUP.md`, "The project's settings", bring the row and the bullet of `wrapWidth`, the bullet on what reads
  `agentrite.json`, and the one on what to run after a change to R15 (R15)
- [x] 27. In `SETUP.md`, rewrite "Using Prettier or another formatter" by R16, keeping its two points on `CLAUDE.md` and
  on the files `refresh` writes back. Try each statement on rumdl against 0.4.4 with the configuration of R20 before
  writing it (R16)
- [x] 28. In `SETUP.md`, "Updating a project to a newer kit", add the three points of R17, take `wrap` and the hook out
  of the paragraphs of `extensions` and `wrapWidth`, and out of the list of the hooks that `refresh` rewrites (R17)
- [x] 29. In `SANDBOX.md`, remove the bullet on the `pre-commit` hook with its notice, and see that no other text there
  relied on it (R18)
- [x] 30. In `README.md`, change the row of `templates/project/` to one of the kit's git hooks, and nothing else (R19)
- [x] 31. In `CONTRIBUTING.md`, under "The kit's own tests", take out the test of the wrapping and `markdown-it`, say
  that the test of the repository's hook needs `npm ci` for rumdl, and name the test of `refresh` in the image's hooks
  directory by what it now shows (R23)

## Review findings of round 1

- [x] 32. Add tests that fail for `S1`, `S2`, `S3` and `S5`, and see them fail on a commit
- [x] 33. `S1`: forbid a break only before what opens an HTML block in a paragraph. `S2`: take a backslash before a
  space in a link's destination as text, and keep the openers of links outside an open image
- [x] 34. `S3`: join the name to `--stdin-filename` in `pre-commit.sh`. `S5`: link the hook by the absolute path of the
  script, in `CONTRIBUTING.md` and its test
- [x] 35. `S4`: name the readers of C39 and where they are. `P1`: in task 9, say what the `approve` case can show
- [x] 36. `C1`: wrap the long lines. `C2` and `C3`: take the reading of a span's spaces out of the scanner's loop and
  delete the unused pattern, changing no behavior

## Review findings of round 2

- [x] 37. Add tests that fail for `S1` and `S6`, and see them fail on a commit
- [x] 38. `S1`: read the CDATA opener, and the other openers that are no tag name, as written. `S6`: take `![` as an
  image opener only where the scanner reads the `!`
- [x] 39. `C4`: return the positions of a span's spaces rather than add them to an argument. `P2`: give the hook's
  argument and link as built in "This repository's hook"

## Verification

- [x] `npm test` passes, with ShellCheck on the `PATH`, and the tests skipped are only those that need Docker or another
  host
- [x] `npm run check-changes` passes
- [x] `npx rumdl check` passes on each Markdown file this unit changed, but for lines that were there before and that
  `fmt` cannot break, which are named in `record.md`
- [x] `git grep -nE` for each of `agentrite wrap`, `wrap --check`, `wrapMarkdown`, `parseWrapWidth`, `imageHooksNotice`
  and `markdown-it`, outside `changes/` and `CHANGELOG.md`, finds only what R17 has `SETUP.md` say of the hook of the
  earlier kit and of a project's own, and tests that assert an absence
- [x] `git grep -n "pre-commit" -- . ':!changes' ':!CHANGELOG.md'` finds only the removal by `refresh`, this
  repository's own hook, a project's own hook, and tests
- [x] `npm pack --dry-run` lists neither `.rumdl.toml`, `pre-commit.sh`, `templates/project/pre-commit` nor the two
  deleted scripts
- [x] In a scratch project set up by the installed release with `npm run kit -- init`, `refresh` of the working tree
  prints `removed .git/hooks/pre-commit`, and a second one prints nothing of it
- [x] The last message of the implementer lists for the human, for after the merge and on the host: run `npm ci`, then
  the command of `CONTRIBUTING.md` that links the hook

## Commit Points

- [x] rumdl and `.rumdl.toml`, with the tests of tasks 2 and 3, of which those of the hook fail
- [x] `pre-commit.sh`, `standards.project.md` and the parts of `CONTRIBUTING.md` on them (tasks 4 to 6)
- [x] The move of `wrappedEntry` (task 7)
- [x] The tests of tasks 8 and 9, which fail for `null` and the new breaks
- [x] The settings key and `wrappedEntry` (tasks 10 to 12)
- [x] The changed tests of tasks 13 and 14, of which those on the command and the hook fail. The deletions of task 15
  are not in it
- [x] The removal of the command, the hook and the rule, with task 15, the removal of the test `C30` and of the text of
  C30 in `CONTRACTS.md`, which read what goes, and the entry of task 21 (tasks 15 to 21)
- [x] The test `C39`, which passes, since it pins what the readers do today (task 22)
- [x] `CONTRACTS.md`, `COMMANDS.md`, `SETUP.md`, `SANDBOX.md`, `README.md` and `CONTRIBUTING.md` (tasks 23 to 31)
