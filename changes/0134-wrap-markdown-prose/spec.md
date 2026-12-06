# Wrap Markdown prose with a command

## Context

The line limit of Markdown is kept by hand today: an agent wraps its text while writing it and breaks it again after an
edit, and a reviewer finds a line that is too long. Prettier does this for prose, but it also rewrites code, tables and
the rest of a file, which the kit does not want, and it is a dependency of its own.

The kit gains one command, `wrap`, that breaks the lines of prose in Markdown files that are longer than a width the
project sets, and a git hook that refuses a commit while a file it holds has such a line. The instruction to run it goes
into `process.md`,
so that an agent runs the command on the files before committing and does not wrap by hand and then fix the length.

The kit's `commit-msg` hook, its settings in `agentrite.json`, and the exit statuses of its commands already exist and
are extended, not replaced.

## Requirements

### The command

1. `npx agentrite wrap [--check] [<file>...]` breaks the lines of prose of Markdown files that are too long. A file
   named is read from disk. With
   no file named, the files are the staged files, the ones git lists as added, copied, modified or renamed, whose name
   ends in `.md`, taken from the top of the work tree whatever directory the command runs in. A staged file of another
   kind is not read. A staged file that no longer exists in the work tree is skipped when the command writes. With
   `--check` the index decides whether such a file exists and what kind of file it is
2. Without `--check` it writes each file whose text would change, in place, and prints `wrapped <path>` for each. It
   stages nothing. A file that is already as it would be written is not written, so its modification time is kept.
   With no file left to change it prints nothing and exits `0`
3. With `--check` it writes nothing. It prints `would change <path>` for each file that would change and then a line
   that says to run `npx agentrite wrap` on them, and exits `1`. It exits `0` and prints nothing when no file
   would change.
   With no file named, `--check` reads each staged file as it is in the index, not in the work tree, so that it judges
   what the commit holds. Without `--check` and with no file named, the work tree's file is read and written
4. A file named that does not end in `.md`, an option the command does not take, and `--check` or a file given twice
   are wrong arguments and end with `2`, with the form of the command printed, as "Exit statuses" of `COMMANDS.md`
   says. A file, named or staged, that cannot be read or that is a symbolic link ends with `1`, with the path and the
   reason, and writes nothing. The command never reads or writes through a symbolic link
5. A project that is not in a git repository, or where git cannot be run, gets `1` with what git said, when no file is
   named. With files named, git is not run
6. The command takes its width from `wrapWidth` in `agentrite.json`, a positive integer of at least 100, and `120` when
   the key is absent. A value that is not of that form, or a file that is not valid JSON, is refused with `1`, naming
   the file and, for a value, the key. The command finds `agentrite.json` in the directory it runs in when files are
   named, and at the top of the work tree when none is, the directory the kit's other commands are given. The hook
   reads the one of the work tree. Where there is none, the default holds

### What it breaks

7. It breaks each line of prose that is longer than the width, at a space, and changes no other line. It never joins
   lines and never moves a word from one line to another beyond the break it makes, so text that is wrapped already,
   by hand or at another width, is kept. A line is cut at the last space where the part before it fits the width, and
   the rest is cut again in the same way while it is too long. A word that is longer than the width stands on a line
   of its own, as it is, and is never cut. The spaces at a break are dropped, and the part before it ends with no space
8. A line break is made only at a space. It is never made inside an inline code span, inside the destination of a
   link or an image, inside an autolink, or inside an inline HTML tag, and the spaces there are kept as written. A code
   span that is not closed on its line keeps the spaces after its opening, and the lines after it, up to a blank line or
   a list item, are not broken, since the span may close on one of them. Only a single space is a break, so a run of
   spaces is never dropped or split
9. A break is never made so that the next line would start with a character sequence that Markdown reads as the start
   of a block: a list marker (`-`, `+`, `*` or a number followed by `.` or `)`), `#`, `>`, a code fence, a table pipe,
   a setext underline or an HTML tag. Nor is a break made right after a backslash, which would turn it into a hard
   break. The line is broken at an earlier space, or, where there is none, at the first space after the width, and the
   sequence stays inside the line. Nor is a break made so that the part before it is a lone `#`, a setext underline or a
   thematic break
10. A line that ends with a hard break, two or more spaces or a backslash, keeps it at its end, on the last of the
    parts it is cut into. The other parts have none
11. A part after the first has the leading characters of the line it was cut from: its quote markers and its
    indentation, with each list marker, and the spaces after it, replaced by as many spaces. A part therefore lies in
    the same containers as its line, and the command reads and counts no container. A line whose leading characters it
    does not read this way, such as a list marker followed by five or more spaces, is left as it is, as is a quote
    marker that follows four or more spaces or a list number other than `1`, since repeating it on a part could add
    text. A fence is closed only by a fence with the same leading characters as its opener
12. It leaves as they are, byte for byte: fenced code blocks, fenced by backticks or tildes, indented code blocks and
    any indented line after a blank line unless it is a list item or a quote that lies under four spaces past the
    content column of the outermost open list item, headings of either kind with the
    underline of a setext heading, thematic breaks, link reference definitions, footnote definition lines, HTML
    blocks and HTML comments, every line from one that opens an HTML block to the next blank line, a front matter block
    at the top of a file, and any line that holds a tab. Tables are left whole:
    every line of a block of lines that holds a table delimiter row, and every other line with a pipe outside an inline
    code span. A line it does not recognise as prose is left as it is, and so is any line where it cannot tell, which
    may be more than the cases above: the list is of what it never breaks, and it never breaks a line more than the
    judge of requirement 24 allows
13. A line keeps its line ending, and a part it is cut into ends with the ending of that line. A file keeps whether it
    ends in a line ending. A file whose text is not changed is not rewritten
14. The command is idempotent: its output, given to the command, is not changed. It does not change the words, the
    spaces inside a line other than at the breaks it makes, or the order of anything. After it, no line of prose is
    longer than the width unless it holds a word, or a code span, destination or tag, that cannot be broken

### The hook

15. `npx agentrite init` and `npx agentrite refresh` write a `pre-commit` git hook beside the `commit-msg` hook, by the
    rules "Git hooks" of `SETUP.md` gives the `commit-msg` hook: where it is written, the mark on its second line,
    that `init` skips a file already there and `refresh` rewrites the kit's own, leaves any other and says so, and the
    notices outside a git repository. The mark is `# agentrite: pre-commit hook`
16. The hook runs `node <top>/node_modules/agentrite/scripts/agentrite.mjs wrap --check` from the top of the work tree
    git runs it in, so that it uses the kit installed in that work tree, and refuses the commit when the command exits
    non-zero, with the command's own output shown. When it cannot run the command it refuses the commit and says which
    of the two cases it is and what to do, as the `commit-msg` hook does for its checker: the kit is not at the path,
    and `node` is not on the `PATH` git gives
17. A sandbox-only project gets no `pre-commit` hook, as it gets no `commit-msg` hook. The sandbox image runs no
    `wrap` hook. Where git's hooks directory is the image's and cannot be written, `init` and `refresh` write no
    `pre-commit` hook, give the notice that the hooks there are the image's, and end with `0`. A project that does not
    want the hook puts a file of its own at the path, which `refresh` leaves
18. `git commit --no-verify` skips the hook, which `SETUP.md` says as it says of `commit-msg`

### The instructions and documents

19. `process.md` states the rule, in "Commits", in one bullet: before a commit, run `npx agentrite wrap` on the
    Markdown files of the commit and do not wrap by hand and then correct the length afterwards. It names no width and
    no rule on what the command leaves alone, which the command's own documentation holds
20. `AGENTS.md` of this repository no longer restates the rule on Markdown. Its "Line limit" keeps what is true of this
    repository alone: code is wrapped at 120 characters by hand, and Markdown is wrapped by `npx agentrite wrap`
    as `process.md` says, this repository keeping `wrapWidth` at its default. The lines the command leaves as they are,
    such as headings and link reference definitions, are held to 120 characters by hand, as before. The exception for
    a long line of a table is kept, which the command leaves as it is
21. `COMMANDS.md` gains a row of the table at the top and a section "agentrite wrap" in the form of the others, with
    its forms, arguments, options, what it prints and its exit statuses by requirements 1 to 6, and a pointer to "Git
    hooks" of `SETUP.md`. `SETUP.md` has the `pre-commit` hook in "Git hooks", its row among the files `init` writes,
    and `wrapWidth` as the tenth key of "The project's settings", in its table and in the default file shown. The
    section of "Git hooks" is written for two hooks and does not repeat what is true of both. `SANDBOX.md` has the
    notice of requirement 17, in the section of what a reader is doing when `init` or `refresh` gives it
22. `README.md` keeps true the line of "What is here" that names the hook among the files of `templates/project/`, and
    the other documents of AGENTS.md "The documents" are changed only where a statement of them stops being true.
    `WORKFLOWS.md` is changed if a way's commands change by this unit, and `CONTRIBUTING.md` for its own commands and
    its list of the tests of the hooks, if they are affected
23. `npx agentrite config` writes the default `agentrite.json` with `wrapWidth` set to `120`, and `init` does the
    same. A project whose file lacks the key is not changed by `refresh`, and gets the default
24. The command's logic of wrapping is a pure function of the text and the width, in a module of its own, with unit
    tests that cover every rule of requirements 7 to 14, among them each layout of lists and quotes that an earlier
    reading of the unit got wrong, and a test with the judge of the decision on the parser: a set of fixed documents
    and of documents generated from a fixed seed, of lists, quotes, code spans, links, tables and headings, whose
    rendering does not change and whose output the command does not change again. The command and the hook have tests
    that run them in a git
    repository: the staged files, `--check`, the exit statuses, a file given, a symbolic link, the width from
    `agentrite.json`, and the hook refusing and allowing a commit
25. `log`, `cancel` and `complete` wrap the entry they write by the module of requirement 24, at the project's
    `wrapWidth`, in place of the wrapping at 120 they have, and `approve`, which writes its entry on one line, gains
    that wrapping, so that an entry they write is as `wrap --check` leaves it. They commit with the hooks as before,
    and `COMMANDS.md` says that their wrapping is the command's, and that an entry is supported while its opening,
    through the role, fits on one line at the `wrapWidth`

## Decisions

* **The command breaks the lines that are too long and never reflows.** What is wanted is the line limit, which the
  hand wrapping it replaces kept by breaking a long line. Reflowing a paragraph, as prettier does, needs the paragraph's
  start and end, and so every container around it, which is a Markdown parser. Three rounds of review found a new
  layout of lists and quotes in which a hand-written reader of the containers miscounted, and one of them changed the
  structure of the text. A part cut from a line takes that line's own leading characters, with list markers blanked, so
  it lies in the same containers by construction, and nothing is counted. The cost is that a paragraph that an edit
  left with short lines keeps them, which is inside the limit. Rejected: reflowing paragraphs, and reading containers
  to the depth of two
* **`--check` with no file reads the index.** The hook should judge what the commit would hold. Reading the work tree
  would judge unstaged edits and miss a staged version that differs. Writing, on the other hand, changes the work tree
  and stages nothing, so that the developer sees the change and adds it. Rejected: staging the result for the developer,
  which stages hunks they had left out of a partial commit
* **The setting is `wrapWidth`, with a default of `120`, of at least 100.** A minimum keeps a typo such as `12`
  from producing a file of one word per line, and keeps the opening of a record entry on one line, as the next decision
  says. A fixed lower bound is a rule the command can test at the boundary. The
  default is the limit this repository already holds. A project whose file lacks the key gets the default, so updating
  needs no change to it
* **A break is never made where the next line would start a block.** Prettier escapes such a character instead, which
  changes the text. The kit breaks only, so it breaks at an earlier space and may leave a line shorter. If no earlier
  space exists the line goes past the width, as for a word that is too long
* **Only `.md`.** `.markdown`, MDX and plain text files are other formats with other rules, and the request is for
  Markdown. A file of another name is refused when named and skipped when staged, so the hook stays quiet for the rest
  of a project
* **The hook is a `pre-commit` hook and checks only.** A hook that rewrote files would change what the commit holds
  while git is making it, and for a partial commit it would write hunks the developer left out. A refusal that names
  the command gives the developer the rewrite as one step of their own
* **No `wrap` hook in the sandbox.** An agent in the sandbox is told by `process.md` to run the command, and the
  review of a unit finds a long line. Rejected: adding the hook to the image
  now, since it would have to run the kit's command of the clone and the clone's `node_modules` may be absent when a
  commit is made. It can be taken up as its own unit if agents skip the rule
* **No width in `process.md`.** The width is a setting of the project, and `process.md` is read by every project of the
  kit. It would be stated in two places, and wrong in the projects that set another
* **`AGENTS.md` points to the rule and states only what differs.** `process.md` is the one place that says to run the
  command, and "The length of the kit's instructions" of `AGENTS.md` says a rule every role follows is stated once.
  What is left in `AGENTS.md` is not the rule: it is the command in this repository's form, which is the working tree's,
  and that code, which the command does not wrap, keeps its 120 characters. Without those two facts an agent here runs
  the wrong command or wraps code to nothing. The repository relies on the default width, so 120 is not set twice
* **After the title of a link, the rest of its paragraph is not broken.** A link or an image whose destination is
  followed by a title opener, `"`, `'` or `(`, leaves every line after the opener, up to the next blank line, as it is,
  whether or not the title or the link closes on that line. A title can hold a `)` and can span lines, and the closing
  `)` of the link can come on a later line, so the rule that needs no end is the one that cannot be wrong. The cost is
  that a long line after a titled link is not broken. This is a recorded limitation, and no document of this
  repository holds a titled link. Rejected: reading each layout of title, which three rounds of review found to have no
  end
* **The supported usage is documents as people and agents write them.** The command is a tool that a developer runs on
  the files of their own project, and it has no threat model of hostile input. It is supported for prose, lists, quotes,
  tables, fences, code spans, links, images and HTML in the layouts that such documents hold. A document that stacks
  unrelated block constructs at random, such as a bare list marker, a quote, an indented tag and a lazy line in a few
  lines, is outside it, and so is a document that no reader would write. A requirement that fails only outside the
  supported usage is not false, by `process.md`. The command must still never damage text in the supported usage, and
  the judge and the generators of its tests are kept to constructs that such documents hold. Where the generators found
  a document outside the supported usage, the document is a regression test only where it is a layout that could occur
  in a real document, and the rest are recorded in `record.md` as outside it. Rejected: reading every combination of
  block constructs, which three rounds of review and more than a hundred found documents showed to have no end
* **No dependency of the kit on a Markdown parser library, and one for the tests.** The rules above are a line-based
  reading of the few structures that decide whether a line may be broken. The rule "a line it does not recognise as
  prose is left as it is" makes a construct the reader does not know an unchanged file and not a damaged one. A parser
  would be a dependency of the kit for a command that changes whitespace only. The tests use `markdown-it` as a
  development dependency, in CommonMark mode with tables, as the judge of what the command must not change: a document
  and its output render the same once white space is collapsed. It is not part of the package
* **The record commands share the module and do not skip the hook.** An entry they write passes the hook because
  the same function broke it, and an older entry that the former rule wrapped at 120 has no line the hook refuses. A
  commit that a long line refuses names the command to run, as for any file, and no way around the hook is made for
  these commands
* **A record entry is supported while its opening fits in the width.** `complete` needs the opening of a review
  entry, through the role, on the first line, and the wrapping splits it where it is longer than the width. The minimum
  of 100 holds for any usual harness and model name, the longest openings being about 90 characters. A name so long
  that the opening passes the width is outside the supported usage for record entries, which is a recorded limitation,
  and the test uses the minimum with a long opening. Rejected: making `complete` read a split opening, which changes a
  command the unit has no other reason to touch
* **This repository meets the command through the working tree.** The installed kit has no `wrap` until the release
  that holds it is installed, so `AGENTS.md` names `npx agentrite wrap`, which runs the working tree's kit here, and
  the `pre-commit` hook reaches this repository when the installed kit is updated
* **Running the command on this repository's files is not part of the unit.** Only a line over the width changes, so a
  pass over the repository is a small diff, which is still a change of its own, see BTR1. Each file the unit touches is
  wrapped by the command
* **A staged file that is also modified in the work tree.** `--check` judges the index, as above. When the developer
  runs `wrap` without `--check`, it breaks the lines of the work tree's file, which they then add. This is a known limit
  of a
  partial commit and is not handled

## Non-goals

* Wrapping code, comments, JSON, or any file but `.md`
* Any other formatting that prettier does: tables, list markers, emphasis markers, headings, blank lines, escapes
* Joining lines, and reflowing a paragraph
* A check or a rewrap of text inside code fences, tables and HTML
* A rule on the length of a commit message
* A hook for the sandbox image, or a setting to turn the hook off, beyond putting a file of one's own at its path
* A rewrap of files this repository already holds, and wrapping at a width per file or per directory
* A `--width` option on the command. The width is one setting of the project, and a second source of it is a second
  place to be wrong

## Beyond the request

1. A task, after this unit, that runs `npx agentrite wrap` on every Markdown file of this repository and commits the
   result alone, so that a later change to a file does not carry the rewrap of lines it did not touch. It costs one
   large diff in a commit of its own, and without it the first commit that touches an old file holds that file's
   rewrap too
2. A `.wrapignore` or a `wrapIgnore` key to skip files, such as a generated `CHANGELOG.md`. It costs a setting and its
   matching rules, and without it a file that must not be rewrapped is committed with `--no-verify`
3. An accompanying check in the change check script for CI, so that a push that skipped the hook fails there. It costs
   a second place that runs the command and the need to read the whole tree, and without it a developer who skips the
   hook can commit a long line, which the next person's `wrap` on that file corrects
