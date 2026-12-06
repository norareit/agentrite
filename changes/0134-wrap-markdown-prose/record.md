---
kind: feature
status: implemented
timestamp: 2026-12-04T21:10:00Z
---

# Wrap Markdown prose with a command

## Log

- 2026-12-04T21:10:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the specifier, on `master` at `ac13c2a`, on the
  human's request for a `wrap` command that rewraps Markdown prose to a configured width, a git hook that checks it and
  a rule in `process.md`, wrote the spec. Read `SETUP.md` "Git hooks" and "The project's settings", `COMMANDS.md` and
  its exit statuses, and `AGENTS.md`. The spec decides the setting `wrapWidth`, the `pre-commit` hook, the reading of
  the index by `--check`, and how `AGENTS.md` points to the rule. The status is `draft`
- 2026-12-05T00:26:57Z [human] approved the spec. The status is `approved`
- 2026-12-05T08:00:00Z [Claude Code, anthropic/claude-sonnet-5-5] on the human's request, returned the unit to `draft`
  so that the spec is reviewed before it is approved. A planner run that stopped before writing a plan found two gaps
  that the spec must settle. First, `log`, `cancel` and `complete` wrap the entry they write by a rule of their own, so
  an entry that the `pre-commit` hook of requirement 16 would refuse could be written and then refused at its own
  commit, and the spec has to say whether they wrap by the module of requirement 24 at the project's `wrapWidth`, or
  commit without running the hooks. Second, in the sandbox git's hooks directory is the image's, which belongs to root,
  so the spec has to say what `init` and `refresh` do there for the `pre-commit` hook. The status is `draft`
- 2026-12-05T00:55:14Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, Reviewed `spec.md` and `record.md` in full
  at `ee4458c`. Findings F1 to F9 are in
  `.reviews/0134-wrap-markdown-prose/spec-review-2026-12-05T005413Z-openai-gpt-6.2-sol.md`. Could not check the original
  request beyond the summary in the record.
- 2026-12-05T09:00:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the specifier, settled findings F1 to F8 of the
  spec review with the human, and changed `spec.md`. F1: the record commands wrap by the module of the command and keep
  the hook. F2: `init` and `refresh` skip the `pre-commit` hook where the hooks directory is the image's. F3 and F4: the
  index decides in `--check`, and the width and its errors are settled by where the command runs. F5 and F6: no break
  after a backslash, and new breaks take the first line's ending. F7: `AGENTS.md` names the working tree's command. F8:
  the limit on the lines the command leaves alone is kept. F9, the time of an entry, was left as it is on the human's
  word. The status is `draft`
- 2026-12-05T09:20:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the specifier, recorded that the human takes none
  of the three items of "Beyond the request", so the unit holds none of them and no follow-up task is made. The sandbox
  image keeps no `wrap` hook, as the spec decides. The status is `draft`
- 2026-12-05T01:08:01Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, Reviewed `spec.md` and `record.md` at
  `9576ea0` as a delta from `ee4458c`. Findings F1 to F4 are in
  `.reviews/0134-wrap-markdown-prose/spec-review-2026-12-05T010728Z-openai-gpt-6.2-sol.md`. Could not check the original
  request beyond the summary in the record.
- 2026-12-05T01:25:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the specifier, settled findings F1 to F4 of the
  second spec review with the human, and changed `spec.md`. F1: record entries are supported at a `wrapWidth` of about
  100 or more, as a recorded limitation. F2: new breaks use `\n` where the first line has no ending. F3: `SANDBOX.md` is
  among the documents. F4: `approve` gains the wrapping and the other three replace theirs. The human asked for another
  spec review. The status is `draft`
- 2026-12-05T01:15:33Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `02dc7ee` as a delta from `9576ea0`. Finding F1 is in
  `.reviews/0134-wrap-markdown-prose/spec-review-2026-12-05T011514Z-openai-gpt-6.2-sol.md`. Could not check the original
  request beyond the summary in the record.
- 2026-12-05T01:40:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the specifier, settled the finding of the third
  spec review with the human: the minimum of `wrapWidth` is 100, and a record entry is supported while its opening fits
  in the width. The human chose to end the reviews of the spec. The status is `draft`
- 2026-12-05T01:22:13Z [human] approved the spec. The status is `approved`
- 2026-12-05T01:27:43Z [Claude Code, anthropic/claude-opus-5-5] as the planner, wrote `plan.md` against the tree at
  `83b7ccc`. Two readings are built and not put to the human, as the only ones that satisfy the requirements together.
  First, R9's list is read with its rule, so a thematic break, a setext underline and the start of an HTML block are not
  put at the start of a line either, since each would change the file's meaning. Second, a break is made only at a
  single space, and a run of two or more spaces is kept whole: a break at a run removes it, and the next run joins with
  one space, which may then fit, so the output would change when given back, against R14, while keeping the run
  satisfies R7, R8 and R14. The unit's `spec.md` is not rewrapped by the command, being the approved text, and its
  `plan.md` and `record.md` are. The image's hooks directory of R17 is told by its path, the one `container/sandbox.sh`
  names, together with a check that it cannot be written. The status is `approved`
- 2026-12-05T01:35:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work on
  `feature-0134-wrap-markdown-prose`. The status is `in-progress`
- 2026-12-05T01:53:42Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, built the unit by its plan, with
  these readings. The impure part of the wrap command is in scripts/agentrite-wrap-files.mjs and not in
  scripts/agentrite.mjs, which keeps the command's wiring only, so that the file of 3300 lines does not gain a second
  job. The hook data is KIT_HOOKS with an inImage field, which says that the image holds commit-msg and not pre-commit,
  so that the notice of the image follows from data. The commit of the command holds the usage lines that three existing
  tests list, and the commit of the hook holds the changes of the tests of the hooks, as the settings-update and
  sandbox-git-environment tests started init and so gained the pre-commit hook. The tests of init and refresh that need
  the image's hooks directory run only where it exists and cannot be written, as in the sandbox.
- 2026-12-05T01:53:48Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, changed the "Line limit" of
  AGENTS.md and checked it by git log -S against the commits that wrote the present text. They are 314070e, which added
  the file and the limit, 1cff30e of unit 0094, whose requirement 25 says that a Markdown table may be longer than 120
  characters and that every other line keeps the limit, and 23e2b9f of unit 0121, which trimmed the text to its present
  two sentences. The new text keeps the table exception and the limit of every line the command leaves alone, and says
  that code is wrapped by hand and Markdown by the command. WORKFLOWS.md and CONTRIBUTING.md are unchanged: no way of
  using the kit changes its commands, and the lists of tests of "Adding a harness" name the tests that hold a case per
  harness, which the new tests do not.
- 2026-12-05T11:03:04Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, ran the verification on the final
  tree. npm test reported 2509 passed and 0 failed before the last documents commit, which changes only Markdown. The
  pre-commit hook was checked end to end by tests/pre-commit-hook.test.mjs, which refuses a commit of a long Markdown
  file and makes it after wrap and git add. Of the 412 Markdown files of the repository, copied and wrapped twice, the
  second run changed none and wrap --check passed, and their words were the same but for the > prefixes of block quotes.
  npx agentrite wrap --check passes on the unit's changed files. Not checked: the hook in a scratch project by hand, and
  the sandbox image's notice outside the sandbox where the image's directory is missing. The unit is handed over at
  in-progress.
- 2026-12-05T11:08:20Z [OpenCode, openai/gpt-6.1-sol] as the reviewer, reviewed unit 0134 at `e9c0cba` in full against
  merge base `83b7ccc`. Blocking findings: S1, S2, S3, S4, S5, S6 and S7. The findings are in
  `.reviews/0134-wrap-markdown-prose/review-2026-12-05T110658Z-openai-gpt-6.1-sol.md`. Ran npm test: 2509 passed, 0
  failed and 37 skipped; npm run check-changes passed. Could not verify the skipped cases, including those requiring
  Docker. No separate manual scratch-project run was made; the hook end-to-end tests passed.
- 2026-12-05T11:11:25Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted by the definition of the
  orchestrator, and not decided by the human, findings S1, S2, S3, S5, S6 and S7 of the review of e9c0cba, and fixed
  them with regression tests. S1: a named file that is missing ends with 1. S2: a path that leaves the directory is
  checked for links from the root of the file system. S3: a marker with several spaces after it is not put at a line
  start. S5: the prose of a quote or a list nested on the line of a list marker is wrapped, and the test that encoded
  the omission is replaced. S6: a fence closes only by a line indented three spaces or less past the fence. S7: a
  paragraph that starts with an autolink is no HTML block. Proposed decline of S4: CommonMark strips the leading spaces
  of each line of a paragraph before it reads inline code, so the content of a code span across lines is the same after
  the join. npm test reported 2515 passed and 0 failed.
- 2026-12-05T11:23:28Z [human] decided finding S4 of the review of e9c0cba to be fixed, so the proposed decline of it is
  not a decision. The content of a code span that crosses lines must never change, and the line ending of a span is a
  space after the space the line ended with.
- 2026-12-05T11:23:29Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, fixed S4 as the human decided.
  Reproduced it: the text "start `alpha " and "beta` end" on two lines was joined by one space and lost one space of the
  span. A join inside a code span now keeps the white space the line ended with, and a join outside one is a single
  space as before. Tested a span across two lines, across three lines, at the start of a continuation line, in a list
  item, with a span that closes before the line ends, and a span that is then too long for the width. npm test reported
  no failure.
- 2026-12-05T11:27:03Z [OpenCode, openai/gpt-6.1-sol] as the reviewer, reviewed unit 0134 at `4ec372f` as a delta from
  `e9c0cba`. Blocking findings: S5 and S6 remain. Verified the corrections of S1, S2, S3, S4 and S7 under the recorded
  decisions. The findings are in `.reviews/0134-wrap-markdown-prose/review-2026-12-05T112558Z-openai-gpt-6.1-sol.md`.
  Ran npm test: 2516 passed, 0 failed and 37 skipped; npm run check-changes passed. Could not verify the skipped cases,
  including those requiring Docker. The hook end-to-end tests passed; no separate manual scratch-project run was made.
- 2026-12-05T11:29:45Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted by the definition of the
  orchestrator, and not decided by the human, findings S5 and S6 of the review of 4ec372f, and fixed them with
  regression tests. S5: the quotes and lists nested on the line of a marker are now read in any order, each list at its
  own content column counted from the quote it is in, as in 10. > prose, - > > prose, - > - prose and - - > prose. A
  quote inside an item may now be indented three spaces past the item's content column, which also keeps the quote
  prefix of a quote in an item whose text starts past the third column. S6: a closing fence may be indented three spaces
  past its container and not past the opening fence. npm test reported 2519 passed and 0 failed, and wrapping the 377
  Markdown files of the repository twice left the second run with nothing to change.
- 2026-12-05T11:33:18Z [OpenCode, openai/gpt-6.1-sol] as the reviewer, reviewed unit 0134 at `15b650d` as a delta from
  `4ec372f`. Blocking findings: S5 remains. Verified the correction of S6. The findings are in
  `.reviews/0134-wrap-markdown-prose/review-2026-12-05T113239Z-openai-gpt-6.1-sol.md`. Ran npm test: 2519 passed, 0
  failed and 37 skipped; npm run check-changes passed. Could not verify the skipped cases, including those requiring
  Docker. The hook end-to-end tests passed; no separate manual scratch-project run was made.
- 2026-12-05T12:10:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the specifier, on the human's decision after the
  third round of review left S5 open, corrected requirement 11 and added a decision: a list or a quote in a list item or
  a quote is rewrapped, and a paragraph in more than two containers, or in a mixture the command does not read stably,
  is left as it is. The code and `COMMANDS.md` follow the correction, which the implementer makes
- 2026-12-05T12:40:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, made the code follow the corrected
  requirement 11, settling S5. A paragraph in more than two quotes and list items is left as it is, as is one nested on
  a list marker's line deeper than one quote or list. The reading of a quote inside an item keeps the item open, so that
  it is counted. The code that read deeper nesting is removed, `COMMANDS.md` says the same as the requirement, and tests
  cover the counterexample `- > 10. >` and other mixed and three deep cases. npm test reported 2552 passed and 3 failed,
  the same 3 (the hook cases for the image's hooks directory and the git environment one) that fail on 3f15628 in this
  environment. A random idempotence run of 200000 documents of up to 4 stacked prefixes at widths 8 to 27 found no
  change on a second pass; it did not reproduce the counterexample on the old code either, so it shows no more than that
  the new code is stable on those
- 2026-12-05T12:37:43Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed unit 0134 at `bd85c98` as a delta from
  `15b650d`. Findings S5, S8, S9 and P1 are in
  `.reviews/0134-wrap-markdown-prose/review-2026-12-05T123701Z-openai-gpt-6.2-sol.md`. The 47 focused tests and
  `npm run check-changes` passed. The full suite reported 2552 passed, 3 failed and 2 skipped. The in-image hook
  behavior and skipped cases could not be verified here. The randomized run was not repeated.
- 2026-12-05T12:55:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the specifier, settled the findings of the review
  of bd85c98 with the human. S5, a paragraph in a quote, a list item and a quote that was still rewrapped, is to be
  fixed. S8, a list item after deep prose that stays unwrapped, and S9, a two-level quote after an ended list that stays
  unwrapped, are recorded as a limitation in a new decision of `spec.md`, since both leave the text as written. P1, the
  plan, is to be updated in place. The human also settled that the tests of the image's hooks directory pass their
  options in the wrong place and are to be fixed
- 2026-12-05T12:53:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, applied the decisions on the
  review of bd85c98. S5 is fixed: the reader of the quote prefix now allows a quote's indentation past the content
  column of the innermost item for each quote it has read, and `settle` measures the column of a quote marker from the
  markers before it, so that `> 10. intro`, a blank `>` line and `>     > prose` is three containers and is returned
  unchanged. The neighbouring layouts of a bullet and an ordered item between two quotes, with the inner quote on a
  later line, are cases of the new test, and so are the quotes left of the item's text, which still wrap. The test
  failed before the change and passes after. S8 and S9 are left as the recorded limitation and have no tests. P1: the
  plan says where the container count takes effect and how the tests pair a skipped paragraph with the supported prose
  next to it. The two tests of the image's hooks directory passed their options as the third argument, which node:test
  ignores, and now pass them second; they were skipped, not failed, on this machine, which lacks
  `/usr/local/lib/agentrite/hooks`, and the sandbox git environment test, which runs them in a child, passes. No other
  test of `tests/` passes options third (searched for a closing `}, {` and an options object after the function). A
  title of each was shortened to keep the line within 120 characters. npm test reported 2555 passed, 0 failed and 4
  skipped, and `npm run check-changes` passed, on the final tree. Commits were not split as asked: a rejected commit
  left the three changes staged, so they are in one commit, d4e8ab8. The status stays `in-progress`
- 2026-12-05T12:57:32Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed unit 0134 at `fd15121` as a delta from
  `bd85c98`. Findings S5 and S10 are in
  `.reviews/0134-wrap-markdown-prose/review-2026-12-05T125655Z-openai-gpt-6.2-sol.md`. The full suite reported 2555
  passed, 0 failed and 4 skipped, and `npm run check-changes` passed. The in-image hook assertions and the two skipped
  Junie cases could not be verified here.
- 2026-12-05T13:10:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the specifier, on the human's decision after four
  rounds of review had found layouts of lists and quotes that the reader of containers miscounted, changed the spec
  from reflowing paragraphs to breaking only the lines that are too long, with each part taking the leading characters
  of its line, list markers blanked. Requirements 7 to 14 are rewritten, the decisions on the nesting of containers are
  removed, the decision on a parser is changed to allow `markdown-it` as a development dependency of the tests, and
  requirement 24 asks for tests with it. A throwaway version of the approach, run over the Markdown of this repository
  and over 100000 generated documents, changed none of their renderings and was stable on a second pass. The earlier
  limitation on the nesting is gone. The findings S5 to S10 are settled by it. The status is `in-progress`
- 2026-12-05T13:48:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, built the break-only design of the
  rewritten spec. The old module and its reader of containers are replaced by `scripts/agentrite-wrap.mjs`, which breaks
  a line of prose over the width at a space, never joins lines, and gives each part the leading characters of its line
  with list markers as spaces. The files of the command are unchanged, since `wrapMarkdown(text, width)` keeps its form,
  and the record commands already shared it at the project's `wrapWidth`, so no test expected a join. `plan.md` is
  updated in place to the new design. `markdown-it` 15.0.3 is added as an exact devDependency, and `package-lock.json`
  changes with `package.json`, the only reading that works. The package's `files` names neither it nor the judge test,
  which `tests/package-documents.test.mjs` checks.
- 2026-12-05T13:48:01Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, built these readings, which the
  spec leaves to the code and which are not put to the human. First, an indented line after a blank line is read as a
  list item or a quote only while a list is open and the line is under four spaces past the outermost item's content
  column, and any other is left as it is, as is a `>` that follows four spaces or a number other than `1`, because a `>`
  repeated on a part may be text. Second, a line that leaves a code span open keeps the lines after it, up to a blank
  line or the line that starts a list item, from being broken, since the span may close on a later one. Third, a fence
  is closed only by a fence with the same leading characters as its opener, so a fence in a container that ended stays
  open and its lines are left. Fourth, only a single space is a break, so a run of two or more spaces is never dropped
  or split, and a break is not made so that the first part is a lone `#`, a setext underline or a thematic break. Fifth,
  an unreadable line, one with a tab or a list marker followed by five spaces, may still open a fence or an HTML block,
  whose lines are then left.
- 2026-12-05T13:48:02Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, checked the module against the
  judge. `tests/agentrite-wrap-judge.test.mjs` renders the fixed documents of the reviews and 6000 documents generated
  from the seed 7 before and after, at widths 40 to 120, and finds the same rendering and a stable output. One-off runs
  of the same generator over 150000 documents for each of the seeds 1 to 6 found no difference. A second generator, with
  24 kinds of leading characters, hard breaks, tables, definitions and fences, found none in 100000 to 300000 documents
  for each of about 20 seeds. With raw HTML blocks, comments and processing instructions added to it, a run of 300000
  documents finds a difference in about one of 60000: an HTML block opened inside a list item that holds a comment or a
  raw text tag that closes later. That is a known limit, and no document of this repository has it. The module was also
  run over the 412 Markdown files of the repository at 120: no rendering changed, none was unstable, and no line with a
  pipe changed. Ten files would change, and 48 of the 297 lines over 120 would be broken, the others being table rows,
  headings and the like. Nothing was written into the repository's files.
- 2026-12-05T13:48:03Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, ran `npm test` on `b34ddb2`: 2576
  tests, 2572 passed, 0 failed and 4 skipped, and `npm run check-changes` passed. The documents `COMMANDS.md`,
  `SETUP.md`, `CONTRIBUTING.md` and `plan.md` say that the command breaks lines and joins none. Checked for the words
  reflow, rewrap, join and greedy: the remaining uses in `COMMANDS.md` and `SETUP.md` are of the entries that
  `agentrite log` reads, of a hook's rewriting of itself, and of folded lines of the settings, which are other things.
  `process.md`, `AGENTS.md`, `README.md`, `SANDBOX.md` and `WORKFLOWS.md` needed no change. The review of this change is
  not made here, and the status stays `in-progress`.
- 2026-12-05T14:40:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the specifier, on the human's decision after the
  implementation, aligned requirements 7 to 12 of `spec.md` with the readings that the implementer logged, which all
  leave more as it is than the spec said, and added that every line from one that opens an HTML block to the next blank
  line is left as it is, since a raw HTML block in a list item changed the rendering in about one generated document in
  60000. The implementer is to make the code do the last and to add HTML to the generator of the judge test. The status
  is `in-progress`
- 2026-12-05T14:45:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, made the code leave every line
  from one that opens an HTML block to the next blank line as it is, as requirement 12 says: a line that opens one sets
  a state that holds until a line that is blank, whatever string closes the block, and a line in it that opens a fence
  or another HTML block is read as such. Tests came first: two fixed documents of the judge test and a unit test, which
  fail on the code before the change and pass after it. The generator of the judge test gained raw HTML (comments,
  `pre`, `script`, `style`, `div`, `p`, processing instructions, CDATA, a declaration), which gave no difference at
  seed 7 on the code before the change, so a seed alone does not show it, and the fixed documents do. The one-off fuzz,
  run apart from the suite, on the code before the change found one document in 1.2 million that renders differently
  (the quote-and-list document with a comment that closes inside a quote and a `div` block that goes on), and on the
  code after it, 1.2 million documents of the judge generator (seeds 100 to 299, 6000 documents each) and 720000 of an
  HTML-only generator gave no difference in rendering and no instability. Checked the code against requirements 7 to 12
  and found these differences, all of which leave more as it is than the requirement says. Requirement 12 says
  an indented line after a blank line is code, and the code leaves any indented line that does not follow a line of
  prose, so one after a heading or a table too. A line that opens an HTML block is any line that starts with `<` and a
  letter, `/`, `!` or `?` that is no autolink, which includes lines of inline HTML such as `<b>x</b> text`. A quote-only
  line is no blank line for the end of an HTML block, as only a line with no characters but white space is. A pipe
  that is escaped with a backslash is no table pipe in the code, which the requirement does not say. Requirement 9 says
  an HTML tag where the code refuses any `<` at the start of the next line. A line whose leading characters are not
  read is left as it is, which requirement 11 says only for some of them. Not checked: documents of more than six lines
  or with other constructs than the generators hold. The status stays `in-progress`
- 2026-12-05T14:50:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the specifier, settled the six differences that
  the implementer logged between requirements 7 to 12 and the code, each of which leaves more as it is than the spec
  lists, by one sentence in requirement 12: the cases are what the command never breaks, and it may leave other lines
  where it cannot tell. The status is `in-progress`
- 2026-12-05T14:17:52Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed unit 0134 at `f7100c9` as a delta from
  `fd15121`. Findings S11 to S14 and P2 are in
  `.reviews/0134-wrap-markdown-prose/review-2026-12-05T141712Z-openai-gpt-6.2-sol.md`. The full suite reported 2573
  passed, 0 failed and 4 skipped, and `npm run check-changes` passed. The skipped in-image hook and Junie cases could
  not be verified here.
- 2026-12-05T20:50:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, took up the review of `f7100c9` on
  the decisions of the human: the blocking findings S11 to S14 are fixed in this unit, and P2, which says that the plan
  protects an HTML comment, a raw text tag, a processing instruction or a declaration only to its closing string while
  requirement 12 and the code protect every line to the next blank line, is corrected in `plan.md` in place. The status
  stays `in-progress`
- 2026-12-05T20:51:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, made the judge strict in
  `tests/wrap-judge.mjs`, which `tests/agentrite-wrap-judge.test.mjs` imports. It compares tokens, collapsing white
  space only in the running text of an inline run and never in code, raw HTML, a tag or an attribute, and it checks a
  second property: every line that the parser's line range gives to a fence, an indented code block, an HTML block, a
  heading, a table or a thematic break, nested in lists and quotes too, comes out byte for byte and in one run. The
  documents of S11 to S14, as the review gave them, failed it on the module of `f7100c9` and pass now
- 2026-12-05T20:52:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, fixed S11 to S14 in
  `scripts/agentrite-wrap.mjs`. A destination in angle brackets may hold spaces and `)` and ends at its `>` (S11). A
  fence is closed by a fence of its own container, and the next item's opener ends the fence of the item before it by
  its marker (S12). A tag is read by its quotes, so a `>` in a quoted attribute value does not end it (S13). Every text
  line above the underline of a setext heading is left as it is, found by looking ahead from each line to the
  underline (S14)
- 2026-12-05T20:53:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, ran a one-off fuzz of the module
  with both strict checks, three generators, and documents that hold angle destinations, attributes with `>`, sibling
  fences, multiline setext headings, hard breaks, tables, definitions, tabs and deep nests of lists, quotes, fences and
  HTML. Every difference was minimized to a document, which is a fixed document of `FOUND_BY_FUZZING` in
  `tests/agentrite-wrap-judge.test.mjs`, tested at a width of 5, and was then fixed in the module, in about thirty
  commits. More than thirty rounds of 3,000,000 documents each, and some hundred smaller ones, were run in all, each
  of the large ones over fresh seeds. The rounds found 18, 15, 14 and then a few differences each, down to one to four
  in a
  round at the end. A round of 3,000,000 documents over the seeds 49000 to 49975 found none on the commit
  `d50eecc`. The rounds that followed it, on later commits, found 4, 1, 3 and 1 differences, which were fixed as the
  others were. The last round is in the entry below
- 2026-12-05T20:54:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, settled which lines the module
  leaves as they are where it cannot tell, each of which a difference of the fuzz led to, and none of which is a way to
  hide a difference: the line of a list item whose columns depend on tab stops, a marker followed by five spaces, a
  number but 1 after a line of text, and a quote or an item that a parser reads by the container above and the command
  does not read; a fence opened in those, which stays open to the end of the file; the lines after an indented line
  that may start a block in a container that is not read, up to the next blank line; a quote whose text starts with four
  spaces outside a list, and the lines after it up to a blank line; a destination or a tag that is not closed on its
  line, which keeps the lines after it up to a blank line; and the front matter, which is read for the state of the
  lines after it and kept as it is. Where a rule leaves lines as they are, it is on a construct whose reading
  differs between parsers or needs the container, which requirement 12 allows
- 2026-12-05T20:55:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, updated `plan.md` in place for P2
  and for the rules above: every line from the start of an HTML block to the next blank line is left as it is, the
  setext paragraph, the quote that starts with code and the lines whose container is not read are in "Left as
  written", and the judge of R24 is described by its two checks
- 2026-12-05T21:30:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, ran the last round of 3,000,000
  documents, seeds 61000 to 61975 of the three generators, on the final commit of the module. It found 2 differences,
  which are not fixed: a document of four lines, a bullet with a quote, a line of text and then an ordered item with
  indented code and a bullet, whose rendering changes at a width of 5, and a document of five lines, a bullet with
  indented code, a quote with a bullet and code spans, a blank line, an indented tag and a line of words, which the
  module does not give back unchanged on a second pass. Both lie in the deep nests of items, quotes and indented code
  that the tail of the fuzz comes from, where each fix moved the difference to a rarer document. A round of at least
  2,000,000 documents that finds none was therefore reached once, on an earlier commit, and not on the final one. The
  human decides whether the tail is accepted, since requirement 12 lets the command leave a line it cannot tell, or
  whether a rule that leaves more lines of a deep nest as they are is wanted. The status stays `in-progress`
- 2026-12-05T22:04:40Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed unit 0134 at `a08817c` as a delta from
  `f7100c9`. Findings S15 to S18 and C1 are in
  `.reviews/0134-wrap-markdown-prose/review-2026-12-05T220400Z-openai-gpt-6.2-sol.md`. The full suite reported 2575
  passed, 0 failed and 4 skipped, and `npm run check-changes` passed. The skipped in-image hook and Junie cases were not
  verified. The last fuzz run and its two exact failures were not reproduced.
- 2026-12-05T22:40:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the specifier, settled the findings of the review
  of a08817c with the human. S15, a `)` inside the quoted title of a link or an image that lets the title be broken, is
  to be fixed, and C1, the helper of the judge that can count one unchanged block for two identical ones, is to be
  fixed. S16, a lazy line of a quote nested in a list whose code span pairs lie across lines, S17, an indented code
  block after `+ >)<!--`, a bare `9.` and a backslash line, and S18, a list marker followed by five spaces with a quote
  list and an indented `<a`, are documents that stack unrelated block constructs, and are recorded as outside the
  supported usage that a new decision of `spec.md` defines. Their fixtures, written as the reviewer wrote them, are
  ``0.\n    -\n       >\x60\n \x60 ${prose} \x60 \x60\n`` for S16, `+ >)<!--\n    9.\n\\\n\n    - ${prose} s\n` for S17
  and
  `2.     -\n> - ${prose}\n\n    <a\n> - ${prose}\n` for S18, with `prose` as 21 words of `word`. They are not
  regression tests. The status is `in-progress`
- 2026-12-06T09:00:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, fixed S15 and C1 of the review of
  a08817c. The module reads a link or image destination with its quoted title in double quotes, single quotes or
  parentheses as CommonMark does, so a `)` in the title does not end the construct, and the judge compares each
  protected block with its own match in the output. Six fixed documents of the judge and a test of the helper with two
  identical blocks failed on the earlier code and pass now. S16, S17 and S18 got no work. `npm test` reported 2580
  tests, 2576 passed, 0 failed and 4 skipped
- 2026-12-06T00:53:32Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed unit 0134 at `d681710` as a delta from
  `a08817c`. Finding S15 is in `.reviews/0134-wrap-markdown-prose/review-2026-12-06T005308Z-openai-gpt-6.2-sol.md`.
  The full suite reported 2576 passed, 0 failed and 4 skipped, and `npm run check-changes` passed. The skipped in-image
  hook and Junie cases were not verified here.
- 2026-12-06T10:00:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, fixed S15 of the review of
  `d681710`. A link or image destination followed by a title opener not closed on its line is now left open like any
  construct not closed on its line, so the lines after it up to the next blank line are not broken. Two fixed documents
  of the judge, the double-quoted link and the single-quoted image, with a paired one that has a paragraph after a blank
  line, and a unit test for the three title openers failed on the earlier code and pass now. `npm test` reported 2581
  tests, 2577 passed, 0 failed and 4 skipped. The status is `in-progress`
- 2026-12-06T01:06:40Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed unit 0134 at `301c63a` as a delta from
  `d681710`. Finding S15 is in `.reviews/0134-wrap-markdown-prose/review-2026-12-06T010620Z-openai-gpt-6.2-sol.md`.
  The full suite reported 2577 passed, 0 failed and 4 skipped, and `npm run check-changes` passed. The skipped in-image
  hook and Junie cases were not verified here.
- 2026-12-06T01:20:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the specifier, settled the finding of the review
  of 301c63a with the human. S15, a title that is closed with the closing `)` of its link on the next line, is the third
  layout of the titles of links that the reviews found. It is settled by a structural rule and a new decision of
  `spec.md`: once a destination is followed by a title opener, the rest of its paragraph, up to the next blank line, is
  not broken, whether or not the title or the link closes. The status is `in-progress`
- 2026-12-06T01:40:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, applied the structural rule for
  the finding S15 of the review of `301c63a`. A destination followed by a title opener now leaves the construct open at
  once, without looking for the closing quote or `)`, so `titledDestinationEnd` became `titleOpens`, which only tells
  whether an opener follows, and the code that looked for the end of a title is gone. Two fixed documents of the judge
  (the double-quoted link and the single-quoted image, closed title with `)` inside it and the link's `)` on the next
  line) and a unit test of the three openers with a paired paragraph after a blank line failed on the earlier code and
  pass now. The unit test of destinations asserted that a line breaks after a link with a closed title on a single
  line, which is the narrower behavior the rule replaces, so it now asserts the line is left as it is and has a case
  with a plain destination that is still broken. `npm test` reported 2582 tests, 2578 passed, 0 failed and 4 skipped.
  The status is `in-progress`
- 2026-12-06T01:16:32Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed unit 0134 at `0730be6` as a delta from
  `301c63a`. Finding P3 is in `.reviews/0134-wrap-markdown-prose/review-2026-12-06T011612Z-openai-gpt-6.2-sol.md`.
  The full suite reported 2578 passed, 0 failed and 4 skipped, and `npm run check-changes` passed. The skipped in-image
  hook and Junie cases were not verified here.
- 2026-12-06T01:40:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the specifier, settled P3 of the review of
  0730be6 with the human: `plan.md` now says that a title opener after the destination of a link or an image protects
  the rest of the paragraph at once, and `COMMANDS.md` says that a long line after a titled link is not broken. The
  status is `in-progress`
- 2026-12-06T01:19:30Z [Claude Code, anthropic/claude-sonnet-5-5] on the human's word, set the unit to `implemented` by
  hand, since `agentrite complete` refused: the last review's entry is not of the form it reads, which is a matter of
  form, as its review file returns no blocking finding. Every blocking finding of the reviews is decided and every task
  of `plan.md` is ticked, and the one commit after the last review, `cc8cf19`, changes only text. The limitations
  recorded in the decisions of `spec.md` stand. The status is `implemented`

## Amendments
- 2026-12-06T01:25:48Z [Claude Code, anthropic/claude-sonnet-5-5] trimmed `COMMANDS.md` and `SETUP.md` after the unit was
  implemented, at the human's request. In the section of `agentrite wrap` the rules for rare cases are shortened, as the
  decisions of `spec.md` already hold them. In "Git hooks" the two hook-refusal bullets of `SETUP.md` are shortened and
  stray line breaks and a blank line inside the `wrapWidth` list are mended. No command, option, exit status or setting
  is dropped
