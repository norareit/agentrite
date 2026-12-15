# 0177 A signal without a terminal leaves the container running

## Approach

Both ways to run go through one function of `container/sandbox.sh`, which runs `docker compose run` with a container
name, keeps its status, and stops a container that a signal left running. The planner tried this shape in a copy of the
tree at `bbf4f547`: the 12 signal cases below failed on the wrapper as it is and passed with the fix, and the whole
suite passed once the assertions named below were updated. No Docker was there, so the real Docker rests on the runs of
the spec.

**The wrapper.** A refactoring comes first, with no change of behavior:

* `unit_container_running` becomes `container_running`, since it will serve the runs in place too. Its comment says
  "under the run's name"
* The `docker compose run` of the unit run, with the `trap`, `status=0`, `export_secrets` and `unexport_secrets` around
  it, moves into a function `see_container_out`, defined after `unexport_secrets` and above `if [ -z "$branch" ]`. It
  reads `container_name` and the array `work_mounts`, takes the command as its arguments, and sets `status`.
  `work_mounts` takes the place of `process_mounts` and opens with `--volume "$clone:/work"`, followed, outside a
  sandbox-only project, by the two mounts of `.reviews` and `.orchestrator`. The order of the arguments of the call
  stays

The fix then moves `export_secrets` before the `trap`, so that the trap is set right before the call and a signal
before it ends the wrapper, and adds the stop at the end of the function, after `unexport_secrets`. `stop_container`
runs `docker stop -t 30`, with `--signal SIGTERM` when `docker stop --help` names that option:

```sh
case "$status" in
  129 | 130 | 143) ! container_running || stop_container || true ;;
esac
```

and makes the run in place use the function in place of its `exec`:

```sh
if [ -z "$branch" ]; then
  container_name="$project-run-$$-$RANDOM"
  work_mounts=(--volume "$workdir:/work")
  see_container_out "$@"
  exit "$status"
fi
```

* 129, 130 and 143 are the statuses of `SIGHUP`, `SIGINT` and `SIGTERM`. Compose 2.39.2 gives 130 for `SIGTERM`, and 143
  is there for a Compose that gives the signal's own
* `--signal SIGTERM` keeps a `STOPSIGNAL` or `stop_signal` of the project from choosing another signal. A Docker before
  23.0 has no such option and sends the signal those name
* `-t` is the short option that Docker has had under both of its long names, `--time` and `--timeout`
* The stop leaves `status` as it is, also when it fails. Docker's error then goes to standard error. The check that a
  unit run makes after it, whether the container still runs, stays and says that nothing was fetched
* The process id keeps the names of runs that go on at the same time apart, and the random number keeps a name apart
  from that of a container that a crash left behind

The comments that change, as R7 asks: the bullet "In place" of the header, which says that the wrapper ends in
`docker compose run` and becomes what it waits for, also for a run detached from; the comment above the `trap`, which
moves to the function and says why the container is stopped,
that the status is read because bash cannot trap a signal that was ignored when it started, and that a status of 0, as
after Docker's detach keys, stops nothing; and the comment "A container that outlived its `run`", whose example becomes
a run the developer detached from or a stop that was cut short. The header's sentence on the name of a unit run's
container stays.

**The stand-in for Docker.** `fakeHost` of `tests/wrapper-fixture.mjs` gains:

* a file `outlivedRun`: when it is there, a `run`, after it played the agent, hands over to a Node script that the
  fixture writes. The script takes handlers for the three signals, writes `runningContainer` as the sign that the run is
  under way, and on a signal exits at once with what Compose gives, 130 for `SIGINT` and `SIGTERM` and 129 for `SIGHUP`,
  or for `SIGTERM` the status that `outlivedRun` holds, leaving `runningContainer` there. It ends by itself after some
  seconds, so that a failing test leaves no process. It
  is Node and not bash because it has to notice a `SIGINT` that was ignored when it started, as Compose does
* a `stop`, recorded as every other call, which runs the file `stopScript` with `bash` when that is there, and then
  removes `runningContainer`. The script stands for what the command does before it ends. A file `oldDocker` makes it
  the `stop` of a Docker before 23.0, which takes no `--signal`
* `dockerCalls` gives `<run>` in place of the process id and the random number of a name of a run in place, and
  `dockerCallsAsMade` gives the calls as they were made. The exact assertions on runs in place in three test files then
  hold `--name project-sandbox-run-<run>` after `run --rm`

**The documents.** In `SANDBOX.md`, after the numbered list of "Getting the work back":

```markdown
A unit run without a terminal, as a script or another program starts it, is ended by `SIGINT`, `SIGTERM` or `SIGHUP`
sent to the process group of the wrapper. When the container still runs after the signal, the wrapper stops it: the
command gets `SIGTERM`, and is killed when it has not ended after 30 seconds. The wrapper waits until the container has
ended and then brings the work back as above. A signal sent to the wrapper's process alone, as `kill <pid>` sends it,
ends neither the command nor the container. A Docker before 23.0 sends, in place of `SIGTERM`, the stop signal that the image or
the compose file names, when either names one.
```

At the end of "Running on the tree as it is":

```markdown
A run with `--in-place` or `--workdir` without a terminal is ended by `SIGINT`, `SIGTERM` or `SIGHUP` sent to the
process group of the wrapper, as a unit run is: when the container still runs after the signal, the command gets
`SIGTERM` and is killed when it has not ended after 30 seconds, and the wrapper ends once the container has. There is no
work to bring back. A signal sent to the wrapper's process alone ends neither the command nor the container.
```

In "Two agents on one unit", the sentence on the container of `--in-place` and `--workdir`, whose name Compose made up,
says that the wrapper made the name up. The limits on connecting stay.

`COMMANDS.md` stays: no argument, option or exit status changes. No way of working, harness or contract changes either.

## Files

- `container/sandbox.sh`: `container_running`, `see_container_out` with the stop, the run in place through it, and the
  comments
- `tests/wrapper-fixture.mjs`: the run that its container outlives, `stop`, and the two readings of the calls, with the
  comment of `fakeHost` kept true
- `tests/sandbox-unit-run.test.mjs`: the new tests, beside "the wrapper sees the container out and lands its work when
  it is interrupted meanwhile"
- `tests/sandbox-wrapper.test.mjs`: the name in `runCommand`, `opencodeRun` and the run written out in "the run of a
  project of claude and opencode"
- `tests/sandbox-only.test.mjs`: the name in the test of `--in-place` and `--workdir`
- `tests/sandbox-dev.test.mjs`: the name in the five expected runs in place
- `SANDBOX.md`: the passages above

## Tasks

- [x] Rename `unit_container_running` to `container_running` and move the `docker compose run` of the unit run into
  `see_container_out` with `work_mounts`, changing no call the wrapper makes (R1, R8)
- [x] Extend `fakeHost` with `outlivedRun`, `stop`, `stopScript`, the `<run>` in `dockerCalls` and `dockerCallsAsMade`
  (R6)
- [x] Add the regression test, for a unit run, `--in-place` and `--workdir`, each with `SIGINT`, `SIGTERM`, `SIGHUP`,
  `SIGINT` to a wrapper started with it ignored, as by `bash -c "trap '' INT; exec ..."`, and `SIGTERM` with a Compose
  that gives 143. Start the wrapper in a process group of its own with `spawn` and `detached: true`, wait for
  `runningContainer` with a deadline, signal the group, and assert the exit status 130, 129 for `SIGHUP` or 143, that
  `runningContainer` is gone when the wrapper's process exits, and that the last call is
  `docker stop -t 30 --signal SIGTERM` with the name of the `run` call (R1, R3, R4, R6, R8)
- [x] Add three tests of a signalled unit run: that a commit its `stopScript` makes in the clone is on the host's branch
  and the clone is gone, which shows that the wrapper waited for the stop, that the work waits at `sandbox/<branch>`
  when the host's branch moved meanwhile, and that a `stopScript` which leaves a file that is not committed has the
  clone kept and named (R2)
- [x] Add a test, for the three ways to run and `SIGINT`, `SIGTERM` and `SIGHUP`, that a signal which reaches the
  wrapper
  before the run, sent by a `DEBUG` trap that `BASH_ENV` sets, ends it and starts no run (R1, R8)
- [x] Add tests for a unit run and for `--in-place` that pass before and after the fix: a run whose container goes on
  after `docker compose run` gave 0, as after a detach, makes no `stop` call and exits with 0, a command that exits with
  130 and leaves no container makes no `stop` call and exits with 130, and a command of `--in-place` that exits with 7
  makes the wrapper exit with 7 (R5, R8)
- [x] Add a test that two runs with `--in-place` that go on at the same time give their containers different names, read
  from `dockerCallsAsMade` (R8)
- [x] Put `--name project-sandbox-run-<run>` into the exact assertions on runs in place in
  `tests/sandbox-wrapper.test.mjs`, `tests/sandbox-only.test.mjs` and `tests/sandbox-dev.test.mjs` (R7, R8)
- [x] Add the stop to `see_container_out`, for the statuses 129, 130 and 143 of a container that still runs (R1, R2, R3,
  R4, R5)
- [x] Run `--in-place` and `--workdir` through `see_container_out`, with the container named
  `<Compose project>-run-<process id>-<random number>`, in place of the `exec` (R1, R3, R4, R5, R8)
- [x] Add a test that with a Docker whose `stop` takes no `--signal` the container of a signalled run is stopped, and
  stop through `stop_container`, which gives the option only where `docker stop --help` names it (R1, R3)
- [x] Correct the comments of `container/sandbox.sh` as the approach lists them (R7)
- [x] Write the passages of `SANDBOX.md` in "Getting the work back" and "Running on the tree as it is", and correct the
  sentence on the name of the container in "Two agents on one unit" (R7)

## Verification

- [x] `bash -n container/sandbox.sh`
- [x] At the commit of the tests, `node --test tests/*.test.mjs` fails only in the regression tests, the tests of
  R2, the test of the two names and the tests whose assertions got the name
- [x] `npm test` passes after the fix, with the tests that need Docker skipped in the sandbox
- [x] `grep -n "unit_container_running\|process_mounts" container/sandbox.sh` finds nothing
- [x] `npm run check-changes` passes

## Commit Points

- [x] The refactoring of `container/sandbox.sh`, on which the whole suite passes
- [x] The fixture and all the tests, before the fix
- [x] The fix, with the comments of `container/sandbox.sh`
- [x] `SANDBOX.md`
