# 0142 `runs --json` gives the steps of a run, a faulty run as an entry, and what a run resumes

## Approach

The orchestrator writes each step to `steps` in `state.json` as it starts. `runs` checks `steps` and `resumes` as it
checks the rest of `state.json`, gives them in its JSON with what the run's directory holds of each step, and turns
every fault of one run into an entry of that run instead of a refusal of the listing.

**The entries of `steps` (R1).** In `scripts/agentrite-orchestrate.mjs`, beside `stepHead`, a pure
`stepEntry(planned)` gives the entry of a step that starts:
`{ number, round: planned.round?.at ?? null, rounds: planned.round?.of ?? null, role, harness, model,
effort: planned.step.effort ?? null, asked: planned.asked }`, the keys in that order. In `runPrepared` of
`scripts/agentrite.mjs` a list `steps`, empty at the start of every run and of every resume, is added to, by
`stepEntry`, in `started(planned)` before its `writeState(null)`, and `writeState` writes it in `state.json` as `steps`,
after `running`. `started` is called only for a step that runs, never for a step of a group that a resume keeps, so
such a step is in no list. The command's own steps are numbered on from the run a resume resumes already, so the
resume's entries are too.

**The check of `steps` and `resumes` (R2, R3, R4).** In `scripts/agentrite-runs.mjs`:

* `STATE_PLACE` takes `steps`, after `running`, and its sentence names it. A `steps` that is missing is no fault, as
  for a run from before this unit. Otherwise it is checked by `listOf` with a check of each entry against a new
  `STEP_PLACE`, keys `number`, `round`, `rounds`, `role`, `harness`, `model`, `effort`, `asked`, each required: `number`
  by `countAt(0)`, `round` and `rounds` each by `nullOr(countAt(1))`, `role`, `harness` and `model` by `filledAt`,
  `effort` by `nullOr(filledAt)`, and `asked` true or false. Then a pair check, as `roundFault` makes for `at` and
  `of`: when exactly one of `round` and `rounds` is `null`, or `round` is greater than `rounds`, the fault is
  `jsonFault(path, entry, 'a round and rounds that are both null, or a round of at most rounds')`
* `resumes` is checked by a new check that takes `undefined`, `null` and a string for which `isRunDirectory` holds, and
  gives otherwise `jsonFault(path, value, 'null or the name of the directory of a run')`
* `stateFault`'s comment says `steps` may be missing in a run from before unit 0142. `RunState` gains
  `steps?: StepEntry[]`, with a typedef `StepEntry` of the keys of R1, which `stepEntry` returns too

A resume reads its run by `parseRun`, so it judges `steps` and `resumes` by the same checks.

**A fault of one run (R4).** A new `RunFault extends Error` in `scripts/agentrite-runs.mjs` marks what is wrong with
one run's files, so that `readRuns` turns it into an entry while an error of the kit itself still ends the command.
Its message is the line of the refusal of today. It is thrown by:

* `parseState`, for a `state.json` that is not JSON, holds no object or has a fault, with the words it throws today
* `parseRun`, for the error `parseDefinition` throws, its message kept, and for an `at` that names no step
* `readRunFile` of `scripts/agentrite.mjs`, as `<path> cannot be read: <message>`, so that a missing or unreadable
  `state.json` or `definition.json` is one
* the read of `heartbeat`, of an outcome file, as `<path> cannot be read: <message>`, and the check of an outcome
  below

A resume still refuses on these: `RunFault` is an `Error` with the same message, and `prepareResume` does not catch it.

`hasRunState` takes every result of `statSync` but `ENOENT` as a run that has a `state.json`, no longer refusing the
listing for a path that cannot be examined. Its `readRunFile` then gives the run its fault, `cannot be read`, as for
a `state.json` that is a directory. `state.json` is not one of the files that R4 reads as missing when they are no
regular file.

**Whether a file of a run is there (R4).** The files a run may lack are judged in one place of
`scripts/agentrite.mjs`, so that unit 0143 changes how they are read there alone:

* `isRunFile(root, path)`: whether the file at `path` is there, which is `isRegularFile` of its resolved path, as
  `followed` is judged today
* `readOptionalRunFile(root, path)`: the text of the file when `isRunFile` holds, read by `readFileSync`, `undefined`
  when it does not, and a `RunFault` `<path> cannot be read: <message>` when the read throws. `readHeartbeat` becomes
  `readOptionalRunFile` of the run's `heartbeat`

**The steps of a run (R2).** `runFrom` stays pure and gives a run two keys more:

* `resumes`: `null` when `state.resumes` is missing or `null`, and otherwise `.orchestrator/<unit>/<resumes>`, in the
  form of `directory`
* `steps`: `null` when `state.steps` is missing, and otherwise one object for each entry, in order, holding the entry
  and `names`, the names of its four files by `stepFileName(definition, number, role, kind)` for the kinds
  `followed.jsonl`, `outcome.json`, `response.md` and `error.txt`

`readRuns` of `scripts/agentrite.mjs`, for each step of such a run, judges `isRunFile` of the followed, response and
error files and `readOptionalRunFile` of the outcome file, and hands what it found to a pure `listedSteps(directory,
steps, found)` of `scripts/agentrite-runs.mjs`, where `found` maps the name of each file that is there to its text,
the empty string for a file whose text is not read. `listedSteps` gives each step its keys of R1 in their order, then
`followed`, `outcome`, `response` and `error`: the path `${directory}/${name}` of each file that is there and `null`
for each that is not, and for `outcome` the outcome that `readOutcomeText` of `scripts/agentrite-outcome.mjs` reads
of the text, or `null`. When `readOutcomeText` gives `malformed`, it throws the `RunFault`
`<path of the outcome file>: <fault>`, the fault in the words of `readOutcomeText`.

**The faulty run (R4, R5).** `readRuns` wraps the reading of each run, its texts, `runFrom`, the files of its steps and
`followed`, in a `try` that catches a `RunFault` alone and gives, by a pure `faultyRun(unit, name, message)` of
`scripts/agentrite-runs.mjs`, a run with `number`, `unit`, `variant`, `run` and `directory` as `runFrom` gives them,
`state: 'faulty'`, `fault` the message made one line, and every other key `null`. A sound run gets `fault: null`.
`Listed` becomes the union of the two, its `state` `'running' | 'stale' | 'ended' | 'faulty'`. `selectRuns` places a
faulty run by the same keys as any.

The line of `fault` is made by a function `oneLine(text)` that writes a line feed as `\n` and a carriage return as `\r`.
`callLabel` does this today, so `oneLine` is taken out of it into `scripts/agentrite-orchestrate.mjs` and exported, and
`callLabel` calls it, in a commit of its own before the behavior changes.

**What is printed (R2 to R5).** `runsJson` gives each run its keys of today in their order, then `resumes`, `steps` and
`fault`. `detailOf` gives the `fault` of a faulty run, so its line in the text listing is its instant, its unit,
`faulty`
and the line. `readRuns`'s and `runs`'s comments no longer say a run is refused.

**The documents (R6, R7).** `COMMANDS.md` gains a section "The JSON documents", before "Exit statuses", with the
promise of R6. "agentrite runs" and "agentrite units" each point to it from their paragraph on `--json`. "agentrite
runs" gives `resumes`, `steps` with every key of an entry, and `fault`, the state `faulty` in the list of states and in
the `state` of the JSON, and the line of a faulty run, and its paragraph of what it refuses keeps only the arguments,
saying that a faulty run is listed and the command exits 0. The refusal of a resume in "agentrite orchestrate" that
reads "as `agentrite runs` refuses them" says instead that these are the faults for which `agentrite runs` lists a run
as `faulty`. "What .orchestrator holds" of `ORCHESTRATOR.md` gives `steps` of `state.json` and that it is missing in a
run from before it, and its paragraph on a resume says that the resume's `steps` holds only the steps it starts.

## Files

- `scripts/agentrite-orchestrate.mjs`: `stepEntry`, `oneLine`, and `callLabel` calling `oneLine`
- `scripts/agentrite-runs.mjs`: `RunFault`, the checks of `steps` and `resumes`, `StepEntry`, `resumes` and `steps` of
  `runFrom`, `listedSteps`, `faultyRun`, `fault`, the state `faulty` in `Listed`, `detailOf` and `runsJson`
- `scripts/agentrite.mjs`: `steps` in `runPrepared`, `RunFault` from `readRunFile`, `hasRunState`, `isRunFile`,
  `readOptionalRunFile`, `readHeartbeat`, `readRuns`
- `tests/agentrite-orchestrate.test.mjs`: unit tests of `stepEntry` and `oneLine`, the keys of `state.json` in the test
  "a run writes resumes as null", and the end-to-end tests of R8
- `tests/agentrite-runs.test.mjs`: unit tests of R2 to R5, and the tests of refusals that become faulty runs
- `COMMANDS.md`: "The JSON documents", "agentrite runs", "agentrite units", "agentrite orchestrate"
- `ORCHESTRATOR.md`: "What .orchestrator holds"

## Tasks

- [x] Take `oneLine` out of `callLabel` into an exported function of `scripts/agentrite-orchestrate.mjs`, and add a unit
  test that it writes a line feed as `\n` and a carriage return as `\r` and leaves other text as it is. The tests of
  `callLabel` pass unchanged (R4)
- [x] Take the keys of a step that the JSON of a run gives out of `runFrom` into a function `stepKeys` of
  `scripts/agentrite-orchestrate.mjs`, which `stepEntry` builds on. The tests pass unchanged (R1)
- [x] Write the unit tests of R1 in `tests/agentrite-orchestrate.test.mjs`: `stepEntry` of a step outside a repeat
  gives `round` and `rounds` `null`, of a step in round 2 of 3 gives `2` and `3`, of a step without an effort gives
  `effort: null`, of one with an effort gives it, and gives `asked` `true` for an ask again and `false` otherwise, the
  keys in the order of R1 (R1, R8)
- [x] Write the unit tests of the form of `steps` and `resumes` in `tests/agentrite-runs.test.mjs`, by `parseRun`: a
  `state.json` with `steps` an empty list and with entries of the form is taken, one without `steps` is taken; each
  of these is a fault at its place: `steps` no list, an entry no object, an entry with a key more and with each key
  missing, `number` `-1` or `1.5`, `round` `0`, `round` set and `rounds` `null`, `round` `3` of `rounds` `2`, `role`,
  `harness` or `model` `""`, `effort` `""` or `1`, `asked` `"yes"`; `resumes` `null`, missing and the name of a run
  directory with and without a variant are taken, and `""`, `"latest"` and `1` are faults (R2, R3, R4, R8)
- [x] Write the unit tests of the run in `tests/agentrite-runs.test.mjs`: `runFrom` gives `resumes` as the path of the
  run's directory in the same unit, `null` for `null` and for a `state.json` without it, and `steps` `null` for a
  `state.json` without `steps`; `listedSteps` gives each step its keys of R1 then `followed`, `outcome`, `response`
  and `error`, a path for each file found and `null` for each not, the outcome as the object the file holds, and
  throws the `RunFault` naming the outcome file in the words of `readOutcomeText` for a text that is not JSON and for
  one that is no outcome of the form; `faultyRun` gives the keys of a run with `state` `faulty`, `fault` one line with
  `\n` and `\r` for a line feed and a carriage return, and every other key `null`; `runsJson` gives `resumes`,
  `steps` and `fault` after `ended`, `fault` `null` for a sound run; `runsListing` gives a faulty run's line as its
  instant, unit, `faulty` and its fault, the columns lined up with the other runs (R2, R3, R4, R5, R8)
- [x] Write the tests of `readRuns` in `tests/agentrite-runs.test.mjs`, one faulty run beside a sound run in each, the
  faulty one listed in its place with its fault and the sound one as it is: `state.json` not JSON, not of the form, a
  `steps` and a `resumes` not of the form, a `state.json` that is a directory and one that is a symbolic link to
  itself, `definition.json` missing and not of the form, an `at` naming no step, a `heartbeat` that cannot be read, as
  a directory made unreadable is not, so as a file with no read permission, skipped when the test runs as root, an
  outcome file that cannot be read, likewise, that is not JSON, and that is no outcome of the form; and that a missing
  heartbeat, followed, outcome, response and error file is no fault, and a directory at the name of an outcome file
  reads as missing. Change the tests "readRuns refuses a state.json that is a directory", "readRuns refuses a run whose
  definition.json is missing" and "a malformed state.json exits 1" to find the run faulty, the command exiting 0 and
  printing the run's line, in the text and in `--json` (R4, R8)
- [x] Change the test "a run writes resumes as null" in `tests/agentrite-orchestrate.test.mjs` to the keys of
  `state.json` with `steps` after `running`, and to find in it the three steps of the stopped run, the last an ask
  again (R1, R8)
- [x] Write the end-to-end tests of R8 in `tests/agentrite-orchestrate.test.mjs`, with the stub harness, by `stoppedRun`
  and `resume`: the run that stops at the ask again of `NO_OUTCOME`, whose `runs --json` holds its three steps, 0 to 2,
  with their `role`, `harness`, `model`, `effort`, `round`, `rounds` and `followed`, the planner with its `outcome`, the
  implementer with its `response` and `asked` `false`, and the ask again with its `response` and `asked` `true`, and
  `resumes` `null` and `fault` `null`; then its resume by `orchestrate --resume`, answered as in the test "a resume
  after an ask again", which runs to its end and which `runs --json` lists with `resumes` equal to the `directory` of
  the stopped run and its two steps numbered 1 and 2, the rerun of the implementer and the reviewer, each with its
  `outcome`; and a project with one run whose `state.json` is not JSON and one sound run, where `runs` and `runs --json`
  exit 0 and give both, the faulty one with its line (R1, R2, R3, R4, R8)
- [x] Assert in the test "a resume reruns the step that stopped the run under its number and keeps the other" of
  `tests/agentrite-orchestrate-group.test.mjs` that the resume's `steps` leaves the kept step out (R1)
- [x] Commit the tests. Those of `oneLine` pass, and the new and changed tests of the other tasks fail
- [x] Add `stepEntry` and `StepEntry` to `scripts/agentrite-orchestrate.mjs`, and write `steps` in `runPrepared` of
  `scripts/agentrite.mjs`, after `running` (R1)
- [x] Add `RunFault`, the checks of `steps` and `resumes`, and `steps` in `STATE_PLACE` and `RunState`, to
  `scripts/agentrite-runs.mjs`, and throw `RunFault` from `parseState` and `parseRun` (R2, R3, R4)
- [x] Give `runFrom` `resumes` and `steps`, and add `listedSteps` (R2, R3)
- [x] Add `faultyRun`, `fault` of a sound run, `faulty` in `Listed`, and `faulty` in `detailOf`, and add `resumes`,
  `steps` and `fault` to `runsJson` (R2, R3, R4, R5)
- [x] In `scripts/agentrite.mjs`, add `isRunFile` and `readOptionalRunFile`, throw `RunFault` from `readRunFile`, make
  `readHeartbeat` read by `readOptionalRunFile`, make `hasRunState` refuse nothing, and make `readRuns` read the files
  of each step, give each run its `steps`, and list a run that throws a `RunFault` as faulty. Update the comments of
  `readRuns` and `runs` (R2, R4)
- [x] Add "The JSON documents" to `COMMANDS.md` and point "agentrite units" and "agentrite runs" to it (R6)
- [x] Name "The JSON documents" in `tests/document-links.test.mjs` among the sections of `COMMANDS.md` that are of no
  command, for which its test of the table of commands asks no form (R6)
- [x] Change "agentrite runs" and the refusal of a resume in "agentrite orchestrate" in `COMMANDS.md`, and "What
  .orchestrator holds" in `ORCHESTRATOR.md`, as the approach says (R7)

- [ ] Test that a step whose file names are not names of files directly in the run's directory has none of them, that
  a deeply nested value in `state.json`, `definition.json` or an outcome file makes its run faulty, that a fault names
  a value that cannot be serialized, and that a `definition.json` that is not JSON makes its run faulty (R2, R4, R8,
  review findings S1, S2 and S3)
- [ ] Look in `stepFiles` of `scripts/agentrite.mjs` only for names of files directly in the run's directory (R2,
  review finding S1)
- [ ] Add `shownValue` to `scripts/agentrite-json.mjs`, which does not throw, and give the value of a fault by it there
  and where `agentrite-runs.mjs`, `agentrite-definition.mjs` and `agentrite-outcome.mjs` say that a value is no JSON
  object (R4, review finding S2)
- [ ] Narrow what `readOutcomeText` returns to an outcome or a malformed block, and drop the cast of its consumer
  (review finding C1)
- [ ] Name the ended run in the sentence of `COMMANDS.md` before the line of a harness error (review finding C2)

## Verification

- [x] `npm test` passes in full, the end-to-end tests of `tests/agentrite-orchestrate.test.mjs` among them
- [x] In a scratch directory, `npx agentrite runs` and `npx agentrite runs --json` of a project with a sound run and a
  run whose `state.json` is `not json` list both, the faulty one with `faulty` and the line, and exit 0
- [x] `npx agentrite wrap --check` passes on the Markdown files changed
- [x] `npm run check-changes` passes

## Commit Points

- [x] `oneLine` taken out of `callLabel`, with its test
- [x] `stepKeys` taken out of `runFrom`
- [x] The tests of R1 to R5 and R8, failing but those that pin existing behavior
- [x] The orchestrator writes `steps`, and `runs` gives `steps`, `resumes` and `fault` and lists a faulty run
- [x] `COMMANDS.md` and `ORCHESTRATOR.md`
