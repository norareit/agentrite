# 0151 The orchestrator names its unit in the terminal's title

## Approach

The title is built by two pure functions and written by the command at the one place it writes a report of
`working`, the `started` effect of `runPrepared`. Nothing else of the reports of unit 0140 changes.

**The sequence.** `scripts/agentrite-terminal.mjs` gains `titleSequence(title)`, which gives `\x1b]2;`, then `title`
with each character of U+0000 to U+001F, U+007F and U+0080 to U+009F written as `\x` and its two hexadecimal digits
in lower case, then `\x1b\\` (R1, R3). Unlike `visibleText`, it keeps neither the tab nor the line feed, so it has a
regex of its own, `CONTROL = /[\x00-\x1f\x7f-\x9f]/g`, beside `HIDDEN_CONTROL`. How a character is written out, `\x`
and two lowercase digits, is one decision that both functions encode, so it is first extracted from `visibleText`
into a module-private `writtenOut(character)`, in a commit of its own that changes no behavior, and both use it.

**The title.** `scripts/agentrite-orchestrate.mjs` gains `terminalTitle(title, role)`, beside `statusTitle`, which
gives `` `${title} · ${role}` ``, with ` · ` being a space, U+00B7 MIDDLE DOT and a space. The command passes it the
`title` it already builds by `statusTitle(directory, variantOf(branch))` for the reports, so the unit and the variant
are named as in the reports, and `planned.step.role` (R2, R7).

**The command.** In `runPrepared` of `scripts/agentrite.mjs`, `reportStatus` is kept for every state, and a closure
`reportWorking(planned)` is added beside it. When `terminal` holds, it writes in one `process.stdout.write` the
concatenation of `titleSequence(terminalTitle(title, planned.step.role))` and
`statusReport('working', title, startedMessage(planned))`, so that the title stands directly before the report with
nothing between them, and when `terminal` does not hold it writes nothing (R1). `started` calls
`reportWorking(planned)` where it now calls `reportStatus('working', startedMessage(planned))`. Every step that
starts reaches `started`, an ask again and each step of a group among them, so the title is set again at each step,
and in a group the title that stands is that of the step whose `started` ran last (R2). The reports of `done`,
`blocked`, `error` and `clear` stay on `reportStatus`, which writes no title, and nothing is added at the exit or on a
signal (R4).

**The documents.** `ORCHESTRATOR.md`, under "How a run ends", gains a paragraph after the list of the reports, and the
section "agentrite orchestrate" of `COMMANDS.md` extends its sentence on the reports (R5). `CONTRACTS.md` describes no
form of OSC 7501, and neither `README.md`, `WORKFLOWS.md` nor `SANDBOX.md` describes the reports, so none of them
changes.

**Tests.** Unit tests in `tests/agentrite-terminal.test.mjs` cover `titleSequence`, and one in
`tests/agentrite-orchestrate.test.mjs` covers `terminalTitle`. The end-to-end tests of unit 0140 in
`tests/agentrite-orchestrate.test.mjs`, which run the command under a pseudo-terminal by `script` of util-linux and
are skipped by `TERMINAL_SKIP` on a host without it, are extended to find the title (R6).

## Files

- `scripts/agentrite-terminal.mjs`: `writtenOut`, used by `visibleText`, and `titleSequence` with `CONTROL`
- `scripts/agentrite-orchestrate.mjs`: `terminalTitle`
- `scripts/agentrite.mjs`: the import of `titleSequence` and `terminalTitle`, `reportWorking` in `runPrepared`, and
  its call in `started`
- `tests/agentrite-terminal.test.mjs`: the tests of `titleSequence`
- `tests/agentrite-orchestrate.test.mjs`: the test of `terminalTitle`, the import of it, and the title in the
  end-to-end tests of the reports
- `ORCHESTRATOR.md`: the title, under "How a run ends"
- `COMMANDS.md`: the title, in the section "agentrite orchestrate"

## Tasks

The refactoring:

- [x] In `scripts/agentrite-terminal.mjs`, extract from `visibleText` the replacement of a character into a
  module-private `writtenOut(character)`, giving `\x` and the two lowercase hexadecimal digits of its code, and
  have `visibleText` use it. `npm test` passes unchanged (R3)

The tests, which fail until the code below is written:

- [x] In `tests/agentrite-terminal.test.mjs`, import `titleSequence` and add a comment heading naming 0151 R1 and R3.
  Test that `titleSequence('0081-export--opus · reviewer')` is exactly
  `'\x1b]2;0081-export--opus · reviewer\x1b\\'` (R1, R6)
- [x] Test that each character from U+0000 to U+001F, U+007F and each from U+0080 to U+009F, the tab and the line
  feed among them, in `a<character>b`, gives `\x1b]2;a\x<two lowercase digits>b\x1b\\`, and that the result
  holds no byte of that range between its opening `\x1b]2;` and its closing `\x1b\\` (R3, R6)
- [x] Test that printable text is kept as it is: the JavaScript string `'0081-export · reviewer é \u{1f600} \\x1b'`,
  whose last four characters are a backslash, `x`, `1` and `b`, gives itself between the opening and the closing (R3,
  R6)
- [x] Test that `titleSequence('a\x1b\t\nb\x9c\x7fc')` writes out every control character of a title that holds
  several, so that a pattern without the `g` flag fails it (R3, R6). Added on the review of `8405a567`
- [x] In `tests/agentrite-orchestrate.test.mjs`, import `terminalTitle` and test, beside the test of `statusTitle`,
  that `terminalTitle(statusTitle('0081-export', 'opus'), 'reviewer')` is `'0081-export--opus · reviewer'` and
  `terminalTitle(statusTitle('0081-export', null), 'planner')` is `'0081-export · planner'` (R2, R6, R7)
- [x] In the end-to-end tests of the reports in `tests/agentrite-orchestrate.test.mjs`, add beside `REPORT` a
  regex `TITLE` of the sequence, `/\x1b\]2;([^\x1b]*)\x1b\\/g`, and a helper `titlesIn(output)` that gives, for
  each title sequence, its text, its index and its end index. Add a helper `titledWorking(output)` that gives,
  for each report of `working`, the text of the title sequence whose end index is the report's index, or `null`
  when no title ends there (R1, R6)
- [x] In "a run on a terminal reports working at each step and done before its report", assert that
  `titledWorking(output)` is `` [`${UNIT} · implementer`, `${UNIT} · reviewer`] `` and that `titlesIn(output)`
  has two entries, so that `done` and the exit write none (R1, R2, R4, R6, R7)
- [x] In "a stop reports blocked with the line of the end, and its resume working and then done", assert for the
  stopped run that `titledWorking` is `` [`${UNIT} · implementer`] `` and that `titlesIn` has one entry, and for
  the resume that `titledWorking` is `` [`${UNIT} · implementer`] `` and that `titlesIn` has one entry (R1, R4,
  R6)
- [x] In "a step without a block, also when asked again, reports working twice and error", assert that
  `titledWorking` is `` [`${UNIT} · implementer`, `${UNIT} · implementer`] `` and that `titlesIn` has two
  entries, so that `error` writes none (R1, R2, R4, R6)
- [x] In "a run that ends by an error of the command reports error" and "a run that a signal ends reports clear and
  ends by the signal", assert that `titlesIn(output)` has as many entries as `reportsIn(output)` has reports of
  `working`, so that the `error` of the exit and `clear` write none (R4, R6)
- [x] In "a run the command refuses reports nothing", assert that the output holds no `\x1b]2;`, and in "a run whose
  output is a pipe reports nothing, whether it ends or stops", assert for both runs that `result.stdout` holds no
  `\x1b]2;` (R1, R6)

The code:

- [x] In `scripts/agentrite-terminal.mjs`, add `CONTROL = /[\x00-\x1f\x7f-\x9f]/g` with a comment that it is every
  control character of C0 and C1 and DEL, and the exported `titleSequence(title)`, with a JSDoc that it sets the
  terminal's title by OSC 2 and writes out every control character, since a title is one line, giving
  `` `\x1b]2;${title.replace(CONTROL, writtenOut)}\x1b\\` `` (R1, R3)
- [x] In `scripts/agentrite-orchestrate.mjs`, add the exported `terminalTitle(title, role)` after `statusTitle`, with
  a JSDoc that it is the title of the terminal while a step runs, the report's title and the step's role, giving
  `` `${title} · ${role}` `` (R2, R7)
- [x] In `scripts/agentrite.mjs`, import `titleSequence` beside `statusReport` and `terminalTitle` beside
  `statusTitle`. In `runPrepared`, add `reportWorking(planned)` after `reportStatus`, writing, when `terminal`
  holds, `titleSequence(terminalTitle(title, planned.step.role))` followed by
  `statusReport('working', title, startedMessage(planned))` in one `process.stdout.write`, with a comment that
  the title is written with every report of `working`, as a step's harness may set a title of its own. In
  `started`, replace `reportStatus('working', startedMessage(planned))` by `reportWorking(planned)` (R1, R2, R4,
  R7)

The documents:

- [x] In `ORCHESTRATOR.md`, under "How a run ends", add after the list of the reports a paragraph saying that,
  directly before each report of `working`, the command sets the terminal's title by `ESC ] 2 ;`, then the
  title, then `ESC \`, when and only when its standard output is a terminal; that the title is the report's
  `title`, then ` · ` and the role of the step that starts, as `0081-export--opus · reviewer`, and in a group the
  role of the step that started last; that each control character of the title, the tab and the line feed among
  them, is written as `\x` and its two hexadecimal digits in lower case; and that the command writes no title
  with the other reports nor when it exits, so that the terminal keeps the title it has until something else
  changes it (R5)
- [x] In `COMMANDS.md`, section "agentrite orchestrate", extend the sentence on the reports to say that, when its
  standard output is a terminal, the command reports the status of its run to it and sets the terminal's title to
  its unit and the role of the step that runs, as "How a run ends" in `ORCHESTRATOR.md` gives (R5)

## Verification

- [x] `npm test` passes on Linux but for one failure that also occurs at the merge base, with the end-to-end tests
  under a pseudo-terminal run and not skipped
- [x] The two changed test files fail at the commit of the tests, on import, for the missing `titleSequence` and
  `terminalTitle`
- [x] `npx agentrite wrap` is run on `ORCHESTRATOR.md`, `COMMANDS.md` and the unit's Markdown files before their
  commits, and no line of code passes 120 characters
- [x] `npm run check-changes` passes after the last commit

## Commit Points

- [x] `feature-0151 Extract how a control character is written out`: the refactoring of `visibleText`
- [x] `feature-0151 Test the terminal's title`: the tests above, which fail for the missing title
- [x] `feature-0151 Set the terminal's title to the unit and the step`: `scripts/agentrite-terminal.mjs`,
  `scripts/agentrite-orchestrate.mjs` and `scripts/agentrite.mjs`
- [x] `feature-0151 Document the terminal's title`: `ORCHESTRATOR.md` and `COMMANDS.md`
