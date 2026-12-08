# 0143 `runs` reads the files of a run through symbolic links

## Approach

Every read and check that `runs` makes of a file of a run is in `scripts/agentrite.mjs`, between `readRunFile` and
`stepFiles`: `readRunFile`, `isRunFile`, `readOptionalRunFile`, `hasRunState`, `runTexts`, `soundRun` and
`stepFiles`. The parsing in `scripts/agentrite-runs.mjs` takes texts and names and touches no file, so it does not
change.

The fix replaces how those functions reach a file, and keeps who calls them:

* One opener, `openRegularRunFile(root, path)`, opens the file with `READ_FLAGS | constants.O_NONBLOCK`, the flags a
  resume reads with and the flag that keeps the open of a named pipe from waiting for a writer. It returns the
  descriptor when `fstatSync` of it says it is a regular file. It closes the descriptor and returns `undefined` when
  it is not, and returns `undefined` for `ELOOP`, which `O_NOFOLLOW` gives for a symbolic link at the name. It throws
  any other error as it comes, `ENOENT` and `EACCES` among them. The text is then read from the descriptor, so what is
  checked is what is read
* The open of a socket fails instead of giving a descriptor, with an error that differs by system. So for any error of
  the open, `openRegularRunFile` asks `lstatSync` what stands at the name, and returns `undefined` when it is there and
  is no regular file, which covers `ELOOP` too. `stepFiles` keeps its check by `isRunFile` before it reads an outcome
  file, so that a name no file can have, as one too long, stays no file rather than a fault (R2, R3, R4)
* `readRunFile`, for `state.json`, `definition.json` and an outcome file, throws a `RunFault` of
  `<path> cannot be read: it is no regular file` for `undefined`, and of `<path> cannot be read: <error>` as now for an
  error (R1, R2, R6)
* `readOptionalRunFile`, for `heartbeat` and an outcome file, gives `undefined` for `ENOENT` and for no regular file,
  and throws a `RunFault` as `readRunFile` does for any other error, so a `heartbeat` that cannot be read stays a fault
  (R3, R4)
* `isRunFile`, for a followed file, `response.md` and `error.txt`, whose text `runs` does not read, asks `lstatSync`
  with `throwIfNoEntry: false` whether the name holds a regular file, and gives `false` for any error, as
  `isRegularFile` does now (R4)
* `hasRunState` asks `lstatSync` instead of `statSync`, so that a link at `state.json`, a dangling one among it,
  counts as a `state.json` and the run is read and refused, while a run with nothing at the name is left out (R2)
* The check that a name made from a role is that of a file directly in the run's directory, `basename(name) === name`,
  which `stepFiles` makes now, moves into one function, `runFilePath(directory, name)`, that gives the path or `null`.
  `stepFiles` and the `followed` of `soundRun` both take the path from it, and check nothing at a `null` (R5)

The resume's own readers, `readRunBytes` and `readRunHeartbeat`, stay as they are, since the spec asks nothing of the
resume. `readRunFile` and `readOptionalRunFile` are used by `runs` alone, which the implementer confirms by `grep`
before changing them.

`O_NOFOLLOW` gives `ELOOP` for a link at the name on Linux and on macOS, and `mkfifo` is on both, so the tests of a
named pipe need no skip.

## Files

- `scripts/agentrite.mjs`: `openRegularRunFile` and `runFilePath` added, and `readRunFile`, `readOptionalRunFile`,
  `isRunFile`, `hasRunState`, `soundRun` and `stepFiles` changed as above, with their doc comments
- `tests/agentrite-runs.test.mjs`: the unit tests of `readRuns` and the end-to-end tests of the command below, and the
  assertions of the existing test of a `state.json` that is a directory or links to itself changed to the new message
- `COMMANDS.md`: the section `agentrite runs`, on when a run is `faulty`, what is no fault, `heartbeat` and `followed`

## Tasks

- [x] In `tests/agentrite-runs.test.mjs`, add a helper that makes, outside `.orchestrator/`, a regular file a test
  names, and replaces a file of the run by a symbolic link to it, and one that makes a named pipe at a name by
  `spawnSync('mkfifo', [path])`, asserting its status is 0. Each test below that reads a file outside asserts that
  the listing holds nothing of it
- [x] Add unit tests of `readRuns`, beside a sound run by `besideASoundRun`, that a symbolic link to a regular file
  outside `.orchestrator/` at `state.json`, and one at `definition.json`, each holding a sound state or definition,
  makes the run `faulty` with the fault `<directory>/<file> cannot be read: it is no regular file` (R1, R2, R7)
- [x] Add a unit test that a symbolic link at `state.json` to a file outside that holds `secret-token=abc123` makes the
  run `faulty` with the same fault, and that the fault holds neither `secret` nor any other part of that text (R6,
  R7)
- [x] Add a unit test that a dangling symbolic link at `state.json` makes the run `faulty` with the same fault rather
  than leaving it out, and keep the test that a run with no `state.json` is left out passing as it is (R2)
- [x] Add a unit test that a named pipe at `state.json` makes the run `faulty` with the same fault, and that
  `readRuns` returns, which a test that blocks would never do (R1, R2, R7)
- [x] Add unit tests that a symbolic link at `heartbeat` to a file outside that holds the instant of `NOW` and a line
  break, and a named pipe at `heartbeat`, each give the run without an end `heartbeat` `null` and the state `stale`
  (R3, R7)
- [x] Add a unit test that a symbolic link at the followed file of the run's step to a regular file outside gives
  `followed` `null`, and one that a link at each of the four files of a step of `steps`, the outcome file holding an
  outcome of the form, gives that step `followed`, `outcome`, `response` and `error` `null` (R4, R7)
- [x] Add a unit test that a run whose step is of a role in `definition.json` that holds `/`, as `sub/shared`, and one
  of a role that holds `..`, as `a/../../shared`, each naming a followed file that exists outside the run's directory,
  gives `followed` `null`. The definition is read without the project's roles, so such a role is taken (R5, R7)
- [x] Add a unit test that a socket at `state.json` makes the run `faulty` with the same fault, and one that a socket
  at `heartbeat` reads as no heartbeat (R2, R3)
- [x] Add an end-to-end test that a symbolic link at `definition.json` alone lists the run as `faulty` naming it, and
  extend the one with `--json` below to a link at the outcome file, `response.md` and `error.txt` of a step (R2, R4,
  R7)
- [x] Change the existing test `readRuns lists a run with a state.json that is a directory or links to itself as
  faulty` to assert the fault `cannot be read: it is no regular file` for both, in place of the match of `ELOOP` (R2)
- [x] Add an end-to-end test that runs the command, as `runsCommand` does, in a directory set up by the steps to
  reproduce of the spec: `state.json`, `definition.json` and `heartbeat` of a run each a symbolic link to a file
  outside `.orchestrator/` holding a sound run without an end, a definition and the current instant. The run is
  listed as `faulty` with the fault on `state.json`, and not as `running`. With the file `state.json` names then holding
  `secret-token=abc123`, the output holds no `secret-tok`. The command exits 0 both times (R1, R2, R6, R7)
- [x] Add an end-to-end test that runs the command with `--json` on a sound run whose `heartbeat` and followed file are
  each a symbolic link to a file outside, and whose `heartbeat` is then a named pipe: the run is `stale`, its
  `heartbeat` and `followed` are `null`, and the command exits 0 (R3, R4, R7)
- [x] Add an end-to-end test that runs the command with `--json` on a run whose step's role in `definition.json` holds
  `/`, with the followed file it names there outside the run's directory: `followed` is `null` (R5, R7)
- [x] Run `npm test` and confirm that only the tests added or changed above fail, and each for the behavior it pins,
  not for an error in the test
- [x] In `scripts/agentrite.mjs`, add `openRegularRunFile` as in "Approach", and change `readRunFile` and
  `readOptionalRunFile` to read through it, by the descriptor it returns, closing it in a `finally` (R1, R2, R3, R6)
- [x] Change `isRunFile` to the check by `lstatSync` of "Approach", and `hasRunState` to `lstatSync` (R2, R4)
- [x] Change `stepFiles` to read the outcome file by `readOptionalRunFile`, entering it in `found` only when it gives a
  text, and to check the other three files by `isRunFile` (R4)
- [x] Add `runFilePath`, and take from it the path of each file of a step in `stepFiles` and of the followed file in
  `soundRun`, checking nothing at a `null` (R5)
- [x] Update the doc comments of the functions changed to say what each does with a link, a file that is not a regular
  file and a name outside the run's directory
- [x] In `COMMANDS.md`, section `agentrite runs`, say that a run is `faulty` when anything but a regular file, a
  symbolic link among it, stands at the name of its `state.json` or `definition.json`, which `runs` neither follows nor
  reads, and that a run whose directory holds a symbolic link at `state.json` is listed. Say that a symbolic link or
  anything but a regular file at the name of `heartbeat`, a followed file, an outcome file, `response.md` or
  `error.txt` is read as missing and is no fault, and that a name of a file of a step that is not that of a file
  directly in the run's directory, as a role holding `/` makes, is read as missing. Extend `heartbeat` and `followed`
  of the JSON document to match (R1 to R5)
- [x] Review finding `S1`: add the end-to-end cases of a named pipe at `state.json` and of the role that holds `..`
  (R7)
- [x] Review finding `C1`: give every run of the command in the tests a deadline, and make the unit tests of a named
  pipe call `readRuns` in a process of their own with the same deadline, so that a read that blocks fails the test
- [x] Review finding `C2`: add a unit test that `readRuns` leaves no descriptor open when `fstatSync` throws, and then
  close the descriptor in `openRegularRunFile` on every path that does not give it to the caller

## Verification

- [x] `npm test` passes
- [x] The steps to reproduce of the spec, run by hand in a scratch directory with the working tree's
  `npx agentrite runs`,
  list the run as `faulty` naming `state.json`, and the output with `secret-token=abc123` holds no `secret-tok`
- [x] `npx agentrite runs` in a scratch run with a named pipe at `heartbeat` returns at once, listing the run as
  `stale`
- [x] `npx agentrite wrap` leaves `COMMANDS.md` and the unit's documents unchanged, and `npm run check-changes` passes

## Commit Points

- [x] `bugfix-0143` The tests of `runs` for links, named pipes and names outside the run's directory, after the task
  that runs `npm test` on them
- [x] `bugfix-0143` `runs` reads a file of a run without following a link, only when it is a regular file, and only
  at a name directly in the run's directory, with the code tasks and their doc comments
- [x] `bugfix-0143` `COMMANDS.md` on what `runs` makes of a link or another kind of file
- [x] `bugfix-0143` The tests of the review findings
- [x] `bugfix-0143` The close of the descriptor on a failed check
