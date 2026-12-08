# 0140 The orchestrator reports the status of its run to its terminal

## Approach

Two pure functions are added in a new module, and the command calls them at the points of a run that R3 to R7 name.
The escape of R9 is applied where the text a harness or an agent gave is turned into what the command prints.

**The new module.** `scripts/agentrite-terminal.mjs` holds what the kit writes to a terminal beyond plain text:

* `statusReport(state, title, msg)` gives the report of R2 as a string: `\x1b]7501;`, then
  `state=<state>:app=agentrite:title=<title>:msg=<msg>`, then `\x1b\\`, with no space or line break in it. `title` and
  `msg` are encoded as the base64 of their UTF-8 bytes, with padding, as `Buffer.from(text, 'utf-8').toString('base64')`
  writes it. `state` is typed as the union `'working' | 'done' | 'blocked' | 'error' | 'clear'`
* `visibleText(text)` gives `text` with each character of U+0000 to U+0008, U+000B to U+001F, U+007F and U+0080 to
  U+009F replaced by `\x` and its two hexadecimal digits in lower case, as `\x1b` and `\x9b`, and the line feed
  U+000A and the tab U+0009 kept. The carriage return is no line break and is escaped as `\x0d`. Its output holds no
  control character but those two, so applying it twice gives the same text, which matters where an escaped part
  stands in a text escaped as a whole

**What the orchestrator module adds.** In `scripts/agentrite-orchestrate.mjs`, beside `exitStatus`:

* `startedMessage(planned)`: the line before a step without `: started`, that is the head and, for an ask again,
  `, asked again for its outcome`. `stepLine(planned)` without `ended` becomes `${startedMessage(planned)}: started`,
  so that the two cannot drift apart (R3)
* `endState(end)`: `'done'` for `complete`; `'error'` for a stop by `timeout`, `harness`, `none`, `several` and
  `malformed`; `'blocked'` for a stop by `needs-human`, `failed`, `questions`, `declines` and `stopWhen`, and for
  `ran-out`. It is a `Record<Stop, ...>` of the stops, as `endLine` has, so that a stop added later fails the type
  check until it is given a state (R4, R5)
* `statusTitle(directory, variant)`: the unit's directory, and for a variant `--` and the variant, as
  `0081-export--opus` (R2)
* `OWN_ERROR_MESSAGE`, the `msg` of R7 for an error of the command: `The orchestrator ended by an error of its own.`
* `signalMessage(signal)`, the `msg` of the `clear` of R7: `The run was ended by <signal>.`, as
  `The run was ended by SIGINT.` The spec gives the fields of every report and no `msg` for `clear`, which herdr-core
  removes the status by, so this text is shown nowhere and only fills the field R2 asks for

**The escape of R9.** It is applied to what is printed, never to what is kept:

* `followedText` escapes the text of a message, after its trailing line breaks are cut, and the call's text.
  `callText` escapes its whole result, the tool's name and the label, so that the refused calls of the end report
  are escaped by it too. `callLabel` is left as it is, since `followedLine` writes it to the followed file
* `endReport` escapes the whole text it returns. Every part of it that is not the kit's own, the summary, findings,
  questions, proposed declines, items of `afterwards`, the error the harness reported, the refused calls and the
  fault of an outcome not of the form in the line that says how the run ended, is then escaped, and the kit's own
  parts hold no control character to change. The fault is included because `JSON.parse` quotes the text of the block
  in its message and `JSON.stringify` writes U+007F to U+009F as they are
* `warningText` in `scripts/agentrite-tree-check.mjs` escapes the text it returns, since the subjects of the commits
  and the paths it lists were written by the steps' agents. This is the warning frame `orchestrate` prints, which R9
  covers as text that `orchestrate` writes to a terminal and that an agent gave
* `state.json`, the followed files, `outcome.json`, `response.md`, `error.txt`, the record of the run and the `line`
  of `state.json`, which is the `msg` of R5, keep the text as before. The `msg` of a report is base64, so the line is
  given to `statusReport` unescaped

**The command.** In `scripts/agentrite.mjs`, `runPrepared` reads `process.stdout.isTTY === true` once, as
`terminal`, and builds `reportStatus(state, msg)`, which writes `statusReport(state, title, msg)` by
`process.stdout.write` when `terminal` holds and does nothing otherwise, with `title` from
`statusTitle(directory, variantOf(branch))`. A write to a terminal is synchronous in Node on Linux and macOS, so a
report written before `process.exit` or before the signal is raised again is not lost. The reports go straight to
`process.stdout` and not through the `RunOutput`, so that the frames of `--follow`, which track what was written last,
see nothing of them.

* In `started`, after `writeState(null)` and before `output.started`, it reports `working` with
  `startedMessage(planned)`. A step that a resume keeps never reaches `started`, so it reports nothing (R3)
* After `orchestrate` returns and `writeState` has written the end, and before `output.report`, it reports
  `endState(end)` with `endLine(end)`, the line `writeState` was given (R4, R5, R6)
* The `try` of `runPrepared` gains a `catch` that, when a `working` report was written and no report of R4 or R5
  was, reports `error` with `OWN_ERROR_MESSAGE`, and throws the error again, which `isMain` prints and ends with 1.
  A refusal is thrown before `runPrepared` or before its first step starts, and writes nothing (R7, R8)
* `passSignalsOn(running)` gains a second parameter, `ended(signal)`, which its listener calls first, before it
  passes the signal on to the groups of the steps and raises it again. `runPrepared` passes one that reports `clear`
  with `signalMessage(signal)` (R7)

**Tests.** Unit tests cover the module, `endState`, `startedMessage`, `statusTitle` and every place of the escape.
The end-to-end tests run the command under a pseudo-terminal given by `script` of util-linux, as the test of
`agentrite run` with a terminal does in `tests/agentrite-run.test.mjs`, and are skipped with the same reason on a host
without it. The output of a pseudo-terminal has `\r\n` for each line feed, and the reports hold none, so they are
found in it as they were written.

## Files

- `scripts/agentrite-terminal.mjs`: new, `statusReport` and `visibleText`
- `scripts/agentrite-orchestrate.mjs`: `startedMessage`, `endState`, `statusTitle`, `OWN_ERROR_MESSAGE`,
  `signalMessage`; `stepLine`, `callText`, `followedText` and `endReport` changed
- `scripts/agentrite-tree-check.mjs`: `warningText` escapes its text
- `scripts/agentrite.mjs`: `runPrepared` and `passSignalsOn`
- `package.json`: `scripts/agentrite-terminal.mjs` in `files`, after `scripts/agentrite-orchestrate.mjs`
- `tests/agentrite-terminal.test.mjs`: new, the unit tests of the module
- `tests/agentrite-orchestrate.test.mjs`: the unit tests of the new functions and of the escape, and the end-to-end
  tests
- `tests/orchestrate-project.mjs`: a helper that runs the command under a pseudo-terminal
- `tests/agentrite-tree-check.test.mjs`: the escape of the warning
- `tests/package-documents.test.mjs`: the new file in the list of `files`
- `ORCHESTRATOR.md`: "How a run ends", the reports and the escape
- `COMMANDS.md`: the section "agentrite orchestrate"
- `changes/0140-report-run-status-to-the-terminal/record.md`: the log entries

## Tasks

- [x] 1. Add `tests/agentrite-terminal.test.mjs` (R2, R9, R11):
    * `statusReport('working', '0029-x', 'step 0, planner, claude, claude-opus-5-5: x')` equals the exact string
      `\x1b]7501;state=working:app=agentrite:title=<base64>:msg=<base64>\x1b\\`, with the base64 computed in the
      test by `Buffer`, and its fields in that order
    * a `title` and a `msg` that hold `:`, `;`, ESC, BEL, `\x9c` and a character outside ASCII, as `é`, are decoded
      back from the report to the same text, and the report holds none of their bytes but in base64: the report
      matches `/^\x1b\]7501;state=[a-z]+:app=agentrite:title=[A-Za-z0-9+\/=]*:msg=[A-Za-z0-9+\/=]*\x1b\\$/`
    * each state of the union gives `state=<state>`, and an empty `msg` gives `msg=` at the end
    * `visibleText` writes each code point of U+0000 to U+001F but U+0009 and U+000A, U+007F and each of U+0080 to
      U+009F as `\x` with two lowercase digits, checked for all of them in a loop, as U+001B as `\x1b` and U+009B as
      `\x9b`; keeps the line feed and the tab; keeps `é`, U+00A0 and a character outside the BMP; and gives its own
      output back unchanged
- [x] 2. In `tests/agentrite-orchestrate.test.mjs`, add unit tests (R2, R3, R4, R5, R9, R11):
    * `endState` of `complete` is `done`; of a stop by each of `timeout`, `harness`, `none`, `several` and
      `malformed` is `error`; of a stop by each of `needs-human`, `failed`, `questions`, `declines` and `stopWhen`,
      and of `ran-out`, is `blocked`. Build the ends with the helpers the file has for `endLine`
    * `startedMessage` of a step in a round with an effort is
      `step 2, round 1 of 3, reviewer, opencode, openai/gpt-6.2-sol, effort high`, that of an ask again ends with
      `, asked again for its outcome`, and `stepLine(planned)` is it followed by `: started` for both
    * `statusTitle('0081-export', 'opus')` is `0081-export--opus` and `statusTitle('0081-export', null)` is
      `0081-export`
    * `followedText` of a text message holding `\x1b[31m` and `\x07` gives them as `\x1b[31m` and `\x07` written out,
      and of a call whose tool and description hold ESC gives both escaped inside the dimming, whose own `\x1b[2m`
      and `\x1b[22m` stay. `followedLine` of the same items keeps the characters, as `JSON.stringify` writes them
    * `endReport` of a stop whose outcome holds ESC and U+009B in its summary, a finding's id and summary, a question,
      a decline's finding and reason and an item of `afterwards`, gives each escaped, and the report holds no
      character of U+0000 to U+001F but the line feed, and none of U+007F to U+009F
    * `endReport` of a stop by `harness` with an error holding ESC and a carriage return inside a line, and refused
      calls whose tool and label hold ESC, gives them escaped, the carriage return as `\x0d`
    * `endReport` of a stop by `malformed` whose fault holds U+009B gives it as `\x9b` in the line that says how the
      run ended, while `endLine` of the same end keeps it, since that line is what `state.json` holds
- [x] 3. In `tests/agentrite-tree-check.test.mjs`, add a test that `warningText` of a commit whose subject holds ESC
  and of a path that holds U+009B gives them escaped, and that `warningOf` keeps them as they were (R9, R11)
- [x] 4. In `tests/package-documents.test.mjs`, add `scripts/agentrite-terminal.mjs` to the expected `files`, after
  `scripts/agentrite-orchestrate.mjs` (R1)
- [x] 5. In `tests/orchestrate-project.mjs`, add to what `project` returns `inTerminal(...args)`, which runs the
  command with those arguments under `script --quiet --return --command <command> /dev/null`, with the project's
  environment and `SHELL=/bin/sh`, the path of `script` looked up on the test's own `PATH` as `SLEEP` and `GIT` are.
  The command is a line of `sh` that writes `$$` to `terminal-pid` of `FAKE_DIR` and then `exec`s node with the
  command's script and the arguments, each quoted for `sh`, so that the process id it writes is that of the command.
  It keeps the input of `script` open until `script` has ended, as the test of `agentrite run` does and says why, and
  gives a promise of `{ status, signal, output }`, with `output` all that `script` printed, and the process id read
  from `terminal-pid` once the file is there. Export the skip of a host without `script` of util-linux from the same
  file, with the reason of `tests/agentrite-run.test.mjs` (R11)
- [x] 6. In `tests/agentrite-orchestrate.test.mjs`, add the end-to-end tests, each with the skip of task 5, and a
  helper that gives the reports found in an output, each decoded to its state, app, title and msg, in their order
  (R1, R3 to R8, R11):
    * a definition of two steps whose steps give done, run under the terminal: it exits 0 and the reports are, in
      order, `working` with the message of step 0, `working` with that of step 1, and `done` with
      `The run ran every item of the definition to its end.`, each with `app=agentrite` and the title
      `0029-try-the-orchestrator`. The `done` report stands before the first line of the end report in the output
    * a run whose first step gives `needs-human`, under the terminal: it exits 3 and the reports are `working` and
      `blocked`, with `msg` the `line` of the end in `state.json`, before the end report. Then a resume of it under
      the terminal, whose rerun gives done, reports `working` with the message of the rerun first, and `done` last
    * a run whose step's harness exits 1, under the terminal: it exits 3 and its last report is `error` with the `line`
      of `state.json`
    * a run whose step gives no block marked json and whose ask again gives none either: its last report is `error`
    * a run whose directory is replaced by a link while its step runs, as the existing test of that case does it,
      under the terminal: it exits 1 and its last report is `error` with
      `The orchestrator ended by an error of its own.`
    * a run under the terminal that the command signals with `SIGTERM` while its step waits, the process id taken
      from `terminal-pid` once the harness has written its own: it ends by the signal, as the existing test of the
      signals checks it, and its last report is `clear` with `The run was ended by SIGTERM.`, after a `working`
    * a run of a unit that is not approved, under the terminal: it exits 1 and its output holds no `\x1b]7501`
    * the two-step run of the first case on a pipe, by `agentrite`: it exits 0 and its standard output holds no
      `\x1b]7501`, nor does that of a run that stops
    * a run with `--follow` on a pipe whose step's text message and outcome summary hold ESC: its standard output
      holds them as `\x1b` written out, and the step's `outcome.json` and followed file keep the character (R9)
- [x] 7. Run the suite. The tests of tasks 1, 2, 3, 4 and 6 fail, those of task 1 and those that import the new
  functions for want of them, and every other test passes. Commit the tests (R11)
- [x] 8. Add `scripts/agentrite-terminal.mjs` with `statusReport` and `visibleText` as the approach gives them, each
  with a JSDoc that names the protocol and the rule of R9, and add it to `files` in `package.json` (R1, R2, R9)
- [x] 9. In `scripts/agentrite-orchestrate.mjs`, add `startedMessage`, `endState`, `statusTitle`,
  `OWN_ERROR_MESSAGE` and `signalMessage`, and make `stepLine` use `startedMessage` (R2 to R5, R7)
- [x] 10. Apply `visibleText` in `followedText`, `callText` and `endReport`, and in `warningText` of
  `scripts/agentrite-tree-check.mjs`, as the approach gives it (R9)
- [x] 11. In `scripts/agentrite.mjs`, add `reportStatus` and the reports of `started`, of the end and of the `catch`
  to `runPrepared`, and the parameter `ended` to `passSignalsOn`, as the approach gives them. Run the suite: every
  test passes. Commit the code (R1, R3 to R8)
- [x] 12. In `ORCHESTRATOR.md`, under "How a run ends", after the paragraph on the exit statuses, add the reports: that
  the command reports the status of its run to its terminal by OSC 7501, the Program Status Protocol of herdr-core,
  when and only when its standard output is a terminal, on a run and a resume alike; the form of a report and its
  fields, `title` with the variant and `title` and `msg` in base64; `working` at each step that starts, a step of a
  group and an ask again among them, with the line before the step without `: started`, and none for a step a resume
  keeps; `done` and `blocked` and `error` at the end, which stops give which state, the `msg`, and that the report
  stands before the end report; `error` with its own `msg` for a run that ends by an error of the command after a
  step started; `clear` for a run a signal ends; no report for a run the command refuses; and that a terminal that
  does not know OSC 7501 shows nothing of them (R10)
- [x] 13. In `ORCHESTRATOR.md`, give the rule of R9 where `--follow` is described, after the list of what a text
  message and a tool call print as, and where the end report is described, after its paragraph on what it takes from
  a step: which characters are written as `\x` and two lowercase digits, that the line feed and the tab are kept,
  that it holds on a pipe as on a terminal, that the warning of a tree that differs follows it too, and that the
  followed files, the outcome files and `state.json` keep the text as the harness gave it. Keep the sentence that a
  line break in a call's label is written as `\n` and a carriage return as `\r` (R9, R10)
- [x] 14. In `COMMANDS.md`, in the section "agentrite orchestrate", add after its first paragraph that the command
  reports the status of its run to its terminal, pointing to "How a run ends" in `ORCHESTRATOR.md`. The table at the
  top of `COMMANDS.md` is unchanged, since no argument or option changes (R10)
- [x] 15. Run `npx agentrite wrap` on `ORCHESTRATOR.md` and `COMMANDS.md`, check that no line it leaves is over 120
  characters, and commit the documents (R10)
- [x] 16. Tests of the findings of the review of `dc809c2e`, seen to fail, and committed before the fixes: that
  `callText` and `followedText` give a carriage return as `\x0d`, a trailing one of a message among it, while
  `callLabel` still gives `\r`; that the end report gives a lone carriage return at the end of a harness's error as
  `\x0d`, while `endError` is as before; end to end, that a run under the terminal that a callback of the command ends,
  by a time of an OpenCode event that no date holds, reports `error` last; and that the error of a run whose
  directory is replaced by a link to a path that holds ESC gives it as `\x1b` (R7, R9)
- [x] 17. Give the carriage return as `\x0d` where it is printed: `callText` labels from the text before `callLabel`
  rewrites it, `followedText` cuts only line breaks from the end of a message, and the end report splits an error of
  the harness at line breaks alone. `callLabel`, the followed file and `endError` stay as they were. This replaces,
  for what is printed, the sentence task 13 keeps, which then holds for the followed file (R9)
- [x] 18. Report the `error` of R7 when the process exits, with a status other than 0 and 3 after a `working` report,
  in place of the `catch` of task 11, so that an error a callback throws and one after the report of the end are
  covered too. Escape what `orchestrate` throws, by `visibleText` (R7, R9)
- [x] 19. Move the skip of a host without `script` of util-linux into `tests/terminal-skip.mjs`, which both suites
  import, in place of the export of task 5, and name the test context of the new end-to-end tests `testContext`
- [x] 20. Run the two-step definition in the test of a run on a pipe that ends, as task 6 says
- [x] 21. Tests of `S1` of the review of `af30af93`, seen to fail, and committed before the fix: that `followedText`
  and the end report give as `\x0d` a carriage return before a line feed, at the end of a message, at the end of one
  of two errors and inside one. The expectation of the report of an error ending in a carriage return and a line feed
  changes with it (R9)
- [x] 22. Cut and split at line feeds alone what is printed of a message and of a harness's error, and say in
  `ORCHESTRATOR.md` how the label of the followed file differs from the printed one. `endError` stays as it was (R9)
- [x] 23. Find `script` of util-linux in `tests/terminal-skip.mjs` alone, for the bell and sandbox suites too, each
  keeping its own skip, and wrap the comment of `followedLine`

## Verification

- [x] At the commit of the tests, the only failing tests are those tasks 1 to 6 add or change, and they fail for want
  of the new module, the new functions and the reports
- [x] `npm test` passes after the commit of the code and after that of the documents, on a host with `script` of
  util-linux, so that the end-to-end tests of task 6 run rather than skip
- [x] Each of R1 to R11 is checked against the code, the tests and the documents as committed, and each task's
  requirements are delivered
- [x] `npx agentrite wrap` was run on every Markdown file of each commit, and no line it leaves is over 120
  characters
- [x] `npm run check-changes` passes

## Commit Points

- [x] After task 7: the tests, before the code they cover
- [x] After task 11: the module, the reports and the escape
- [x] After task 15: the documents
