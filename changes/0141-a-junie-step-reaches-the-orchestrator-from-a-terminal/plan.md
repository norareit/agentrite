# 0141 A Junie step reaches the orchestrator from a terminal

## Approach

The step's `agentrite run` is spawned by `runGrouped` in `scripts/agentrite.mjs` with
`stdio: ['ignore', 'pipe', 'inherit']`, so the harness inherits the orchestrator's standard error. The fix spawns it
with `['ignore', 'pipe', 'pipe']` and relays the pipe to `process.stderr`, byte for byte. A step outside a group has
each chunk written as it arrives. A step of a group has each complete line written, with its line break, in one write as
soon as its line break arrives, and what is left after the last line break when the pipe ends, so that no line of one
step is cut by a line of another (R2). Only `\n` ends a line, as on standard output.

`runGrouped` already splits standard output into lines with a `partial` buffer. The relay needs the same splitting, so
the splitting is first extracted, unchanged in behavior, into one exported function used for both streams, in a commit
of its own.

A step ends once its process has exited and its standard output has closed, and not at `child.on('close')`, which would
wait for the standard error pipe too, however long a process the harness left holds it. That pipe is given a short
bounded time to close, which starts again for as long as the relay holds the stream back because the command's
standard error has not taken what was written, and the step then waits until what was written to the command's standard
error has been taken,
since the command exits by `process.exit`, which drops what is still queued (R2, R4).

R3 follows from R1 by the cause the spec states, and is proven in a test by a fake Junie that behaves as the real one
does: it prints its lines on standard error when its standard error is the orchestrator's own, and on standard output
otherwise (R5). The fake tells the two apart by `[ /dev/stderr -ef "$FAKE_DIR/orchestrator.err" ]`, a builtin of `sh`,
the test starting the orchestrator with its standard error on that file. Before the fix the step's harness inherits
that file, and its outcome lands there. A check with the real Junie in the sandbox from a terminal is left to the human.

R7 changes the `none` case of `endLine` in `scripts/agentrite-orchestrate.mjs`: when `result.response` is `undefined`
the line ends in `the harness gave no final response.`, and otherwise in `its final response holds no block marked
json.` A step that timed out is judged `timeout` before `none`, so its line is unchanged.

## Files

- `scripts/agentrite.mjs`: the extracted line splitter; `runGrouped` spawning standard error as a pipe and relaying it;
  the doc comments of `runGrouped` and `runStep` saying so
- `scripts/agentrite-orchestrate.mjs`: the `none` case of `endLine`
- `tests/orchestrate-project.mjs`: the fake harness's new mode, its helper and a run of the command with its standard
  error on a file
- `tests/agentrite-orchestrate.test.mjs`: the unit tests of the splitter, the regression test of a Junie step, the test
  of a relayed line, and the tests of the two end lines
- `tests/agentrite-orchestrate-group.test.mjs`: the test of whole lines from two steps of a group
- `ORCHESTRATOR.md`: what it says of the harness's standard error, and the two end lines

## Tasks

### The splitter, a refactoring

- [x] In `scripts/agentrite.mjs`, extract from `runGrouped` the splitting of a stream into lines as an exported
  function, as `lineSplitter(line)`, that returns `{ add(chunk), end() }`: `add` gives `line` each complete line of
  what is kept plus `chunk`, without its line break, and keeps the rest; `end` returns the rest, which may be empty.
  `runGrouped` uses it for standard output, giving `line` the rest on the end of the stream when it is not empty, with
  `stdout` still accumulated as before. No behavior changes (R2, R4)
- [x] Unit test `lineSplitter` in `tests/agentrite-orchestrate.test.mjs`: a line split across two chunks is given once
  and whole, two lines in one chunk are given in order, an empty line between two breaks is given as `''`, and `end`
  returns the rest after the last break, and `''` when the last chunk ended in a break (R2)
- [x] Run `npm test`; every test passes

### The relay: tests first

- [x] In `tests/orchestrate-project.mjs`, add to `FAKE_HARNESS` a mode `own-err-<n>`: when the file exists and the
  fake's standard error is the file `$FAKE_DIR/orchestrator.err` by `-ef`, the lines of `out-<n>` are printed on
  standard error and not on standard output. The lines of `err-<n>` go to standard error in either case. Describe the
  mode in the comment above `FAKE_HARNESS`, and add a helper `printsOnOwnError(number)` that writes the marker, next to
  `complains` (R5)
- [x] In `tests/orchestrate-project.mjs`, add to what `project` returns `agentriteErrorToFile(...args)`: the command
  run as `agentrite` runs it, but with standard error opened on `$FAKE_DIR/orchestrator.err`, giving its status, its
  standard output and the text of that file once it has exited (R5)
- [x] In `tests/agentrite-orchestrate.test.mjs`, next to the tests of unit 0129, add the regression test: in
  `junieProject`, step 1 answers `juniePrinted(responseOf({ ...DONE, summary: 'Reviewed.' }))` with
  `printsOnOwnError(1)` and complains `junie complains\n`; the command run by `agentriteErrorToFile` with
  `--definition junie.json --follow` exits 0, makes one call, prints `I read the unit.` and `Summary: Reviewed.` on
  standard output, records `JUNIE_SESSION` in `state.json`, and the file holds `junie complains\n` (R1, R3, R5)
- [x] In `tests/orchestrate-project.mjs`, add to what `started` returns `errorOutput()`, what the command printed on
  standard error so far, beside `output()` (R2)
- [x] In `tests/agentrite-orchestrate.test.mjs`, add a test that a line the harness prints on standard error reaches
  the command's standard error while the step still runs: the fake complains a line, then `waits` some seconds; the
  test starts the command with `started`, sees the line in `errorOutput()` before the fake's process ends, then ends
  it as the tests of `waits` do. It pins what the inherited standard error did already, and passes before the fix (R2)
- [x] In `tests/agentrite-orchestrate-group.test.mjs`, beside the end-to-end test of two steps of a group starting
  together, add a test in which step A, by `before`, prints `first half ` on standard error, waits until step B has
  printed (by polling for a file B writes, through `sleep` in a loop) and then prints `second half\n`, while step B
  prints `other step\n` on standard error and writes that file. The command's standard error holds `first half second
  half\n` and `other step\n` as whole lines (R2)
- [x] In the test of the group, bound A's wait for B's file to some seconds, so that the test cannot hang (R2)
- [x] Run `npm test`. Two new tests fail, each for want of the fix: the regression test by its outcome not being read,
  nothing of the step reaching standard output, and the test of the group by the line of B cutting that of A. Every
  other test passes, the test of a line arriving while the step runs among them

### What the relay keeps as it was

- [x] In `tests/agentrite-orchestrate.test.mjs`, add a test that a step ends once its harness has exited and its
  standard output has closed, while a process it left holds its standard error alone, and that what the harness printed
  there without a line break reaches the command's standard error. It passes before the fix (R2, R4)
- [x] In `tests/agentrite-orchestrate.test.mjs`, add a test that bytes on the harness's standard error that are not
  UTF-8, and what stands after the last line break, reach the command's standard error as printed. It passes before the
  fix (R2)

### The relay: the code

- [x] In `runGrouped` of `scripts/agentrite.mjs`, spawn with `stdio: ['ignore', 'pipe', 'pipe']` and relay standard
  error to `process.stderr`: for a step of a group through a `lineSplitter` whose `line` writes `${text}\n` in one call,
  with the rest that `end` returns written at the end of the stream as it is, with no line break added, so that the text
  stays unchanged (R1, R2, R4)
- [x] In `runGrouped`, split the lines of a step of a group as `latin1`, which keeps every byte (R2)
- [x] In `runGrouped`, do not wait for the end of standard error to end a step: once the process has exited and standard
  output has closed, wait for it for a short bounded time only, which the task of `S3` below starts again while the
  stream is held back, then write what is kept of an unfinished line, and go
  on relaying what a process left behind prints without that pipe keeping the command running. `end` of `lineSplitter`
  drops the rest it returns, so that it is written once (R2, R4)
- [x] Update the doc comments of `runGrouped` and `runStep`: the harness's standard error is a pipe whose lines are
  written to the command's standard error as they arrive, and no longer "reaches the terminal" by inheritance (R1, R2)
- [x] Run `npm test`; every test passes, the existing tests of a step past its limit, of a harness that ignores
  `SIGTERM`, of `lingers` and of `complains` among them unchanged (R4)
- [x] In `ORCHESTRATOR.md`, "How a run ends", replace "The harness's standard error reaches the terminal." with
  that the harness's standard error is not the terminal: the command reads it and writes each line to its own standard
  error as it arrives, unchanged, and the lines of the steps of a group whole. Read the rest of that paragraph, the
  paragraph on the frames of `--follow` ("what the harness prints on standard error then stands outside the frames")
  and the line `What it printed on its standard error stood on the terminal.` of the report, and keep them true (R6)

### The end line of no final response

- [x] In `tests/agentrite-orchestrate.test.mjs`, in the test "the report of a step with no outcome of the form gives
  the path of its response, or that there is none", add that a stop by `none` with `{ response: undefined }`, as an ask
  again or a step whose session is not known, gives `Step 1 stopped the run: the harness gave no final response.`
  followed by `The harness gave step 1 no final response.`, beside the existing assertion of the line for
  `{ response: 'No block.' }`, which stays (R7)
- [x] Run `npm test`; the new assertion fails, every other test passes (R7)
- [x] In `endLine` of `scripts/agentrite-orchestrate.mjs`, make `none` give `the harness gave no final response.` when
  `result.response` is `undefined`, and `its final response holds no block marked json.` otherwise (R7)
- [x] In `ORCHESTRATOR.md`, "How a run ends", after the paragraph on the ask again that ends with "one not of the
  form.", name the two lines apart: a step whose final response holds no block marked `json` stops the run with
  `Step <n> stopped the run: its final response holds no block marked json.`, and one whose harness gave no final
  response with `Step <n> stopped the run: the harness gave no final response.` (R7)
- [x] Run `npm test`; every test passes (R7)

### The findings of the review

- [x] In `tests/agentrite-orchestrate.test.mjs`, add a test that all a step prints on standard error reaches a reader of
  the command's standard error that reads late, and one that a step outside a group has text without a line break
  written while it runs. Both fail before their fix (`S1`, `S2`, R2)
- [x] In the test of a process that holds standard error alone, end that process also when an assertion fails (`C3`,
  R4)
- [x] Run `npm test`; the two new tests fail, every other test passes
- [x] Export `relayStandardError`, given the stream, the function that writes and whether it writes whole lines, which
  is so for a step of a group. It writes the chunks as they arrive otherwise, settles once what it wrote has been taken,
  and makes no empty write of a rest (`S1`, `S2`, `C2`, R2)
- [x] Unit test `relayStandardError`: the two ways of writing, a close before the bounded time, which cancels it, the
  bounded time running out, after which it still relays, and its settling only once its writes are taken (`C1`, R2)
- [x] In `ORCHESTRATOR.md`, say that only a step of a group has its lines held until they are whole (`S2`, R6)
- [x] Run `npm test`, `npm run check-changes` and `npx agentrite wrap` on the Markdown files of the unit

### The findings of the second review

- [x] In `tests/agentrite-orchestrate.test.mjs`, add a test that a step past its limit while a reader of the command's
  standard error does not read is ended at its limit. It fails before the fix (`S3`, R4)
- [x] Have the test of a late reader also cover a step that exits before the reader reads (R2)
- [x] In `relayStandardError`, stop reading the stream while the command's standard error has not taken what was
  written, so that the harness waits as it did on the inherited one, and do not let the bounded time run out while the
  stream is held back (`S3`, R2, R4)
- [x] Unit test both (`S3`, R4)
- [x] Run `npm test`, `npm run check-changes` and `npx agentrite wrap` on the Markdown files of the unit

## Verification

- [x] `npm test` passes
- [x] `npx agentrite wrap` leaves `ORCHESTRATOR.md` and the unit's documents unchanged, and their lines that the
  command does not wrap are within 120 characters
- [x] `npm run check-changes` passes
- [x] Every requirement has a task: R1, R2, R3, R4, R5, R6 and R7, and every task but those that only run checks names
  one

## Commit Points

- [x] `bugfix-0141` the extraction of `lineSplitter` with its unit tests, a refactoring that changes no behavior
- [x] `bugfix-0141` the tests of the relay and the fake's new mode, the regression test failing before the fix
- [x] `bugfix-0141` the tests of what the relay keeps as it was, passing before the fix
- [x] `bugfix-0141` the relay of the harness's standard error, its doc comments and `ORCHESTRATOR.md` on it
- [x] `bugfix-0141` the test of the line of a step with no final response, failing before the fix
- [x] `bugfix-0141` the line of a step with no final response and `ORCHESTRATOR.md` on the two lines
- [x] `bugfix-0141` the tests of the findings on standard error, failing before their fix
- [x] `bugfix-0141` the fix of the findings, with the unit tests of the relay and `ORCHESTRATOR.md`
- [x] `bugfix-0141` the tests of a slow reader of standard error, that of the limit failing before its fix
- [x] `bugfix-0141` the holding back of a step's standard error, with its unit tests
