# 0177 A signal without a terminal leaves the container running

## Context

A command that starts unit runs without a terminal, such as the extension `agentrite-variants`, cannot end them
properly. On a signal the wrapper of the sandbox ends at once, the work stays in the clone, and after `SIGINT` the
container goes on with nothing on the host waiting for it. The unit 0001 of `agentrite-variants` waits for this fix: its
command has to pass a signal on and wait until every run of the sandbox has ended.

## Observed behavior

A unit run without a terminal gets `SIGINT`, `SIGTERM` or `SIGHUP`, sent to its process group:

* The wrapper ends within a tenth of a second, with 130, 130 and 129. It says that the container is still running and
  that nothing was fetched
* After `SIGTERM` and `SIGHUP` the container ends 0.3 seconds later. Its commits stay in the clone
* After `SIGINT` the container goes on, with `npx agentrite orchestrate` and its harness in it, and also with a
  `sh -c` that waits for a command. It was still running after 40 seconds

## Expected behavior

The signal ends the command in the container. The wrapper waits until the container has ended and then brings the work
back, as it does after Ctrl-C typed at a terminal.

## Steps to reproduce

1. In a project with the sandbox and an approved unit 0029, start
   `./sandbox.sh 0029 sh -c 'git commit --allow-empty -m try; echo ready; sleep 120'` in a process group of its own,
   with
   its input from `/dev/null` and its output to a file
2. Once the file holds `ready`, send `SIGINT` to the process group
3. The wrapper ends with 130, `docker ps` still lists the container, and the commit is not on the unit's branch

## Root cause

Two causes, which together give the behavior after `SIGINT`:

* Without a terminal, `docker compose run` ends on the signal without waiting for the container. The wrapper is written
  as if it waited: its trap only keeps the wrapper alive, and it then asks once whether the container runs. The answer
  is yes, so it fetches nothing
* The container's init passes a signal to its one child and not to the processes below it, where Ctrl-C at a terminal
  reaches them all. For `npx agentrite orchestrate` that child is npm, which does not end on `SIGINT` and does not pass
  it on. Seen in the container: 3 seconds after `SIGINT` every process was still there, and `SIGINT` sent to the
  orchestrator's own process ended it, its harness and the container. `SIGTERM` to the same child ends all of them

Reproduced on 2026-12-14 with the wrapper of agentrite 9.5.0, which is the one of this repository, Docker 28.4.0 and
Compose 2.39.2 on Linux, in a throwaway project with a stand-in for the harness.

## Fix

The wrapper remembers that it got a signal. When `docker compose run` has returned and the wrapper got one, it has
Docker stop the container, which sends `SIGTERM`, waits up to 30 seconds and then kills, before it asks whether the
container runs.

Tried in the same project, with every signal and `npx agentrite orchestrate`: the wrapper ended after 0.3 seconds with
the same status as before, no container was left and the commit was on the branch. With a command that ignores `SIGINT`
and `SIGTERM` the same held after 30 seconds. A signal during the start, before the command ran, left no container
either.

## Requirements

- R1: When a unit run without a terminal gets `SIGINT`, `SIGTERM` or `SIGHUP`, sent to its process group, the command in
  the container ends, and the wrapper ends only after the container has
- R2: The wrapper then brings the work back as after any other end of the container: the commits are on the host's
  branch, and a clone that holds what the host lacks is kept and named
- R3: A command that does not end on `SIGTERM` is killed after 30 seconds, and R1 and R2 hold for it too
- R4: The wrapper's exit status after a signal is the one `docker compose run` gave, as before the fix
- R5: A run that gets no signal, and Ctrl-C typed at the terminal of a run, work as before the fix: the wrapper stops no
  container
- R6: A regression test fails on the wrapper as it was before the fix. It covers each of the three signals, with a
  container that goes on after `docker compose run` has returned, and needs no Docker
- R7: "Getting the work back" in `SANDBOX.md` says what a signal does to a unit run without a terminal, with the 30
  seconds, and the comment at the trap of the wrapper says what the wrapper does

## Decisions

- The supported usage: a program or a script on the host starts a unit run, or a run on a branch in a sandbox-only
  project, without a terminal, and ends it by a signal to its process group. R6 checks the wrapper against a stand-in
  for Docker. What a real Docker and npm do rests on the runs of this spec, and on the trial that `agentrite-variants`
  repeats with the fix
- The container is stopped by `SIGTERM` whichever signal came. Rejected: only waiting for the container, which after
  `SIGINT` would wait for as long as the orchestrator runs. Rejected: changing what runs between the init and the
  command so that `SIGINT` arrives. It would not help a command that ignores it, and the wrapper would still not wait
- A command that ends cleanly on `SIGINT` gets `SIGTERM` right after it. Giving it time first would make every
  orchestrator run wait for nothing, since npm holds its `SIGINT`
- 30 seconds, where Docker's default is 10, leaves a command time to finish a commit. What is killed has its files in
  the clone
- The fix does not depend on whether there is a terminal, unlike the one that was reported. Ctrl-C typed at a terminal
  reaches the container as a key and the wrapper not at all, so the condition would protect nothing. Without it, a run
  with a terminal that gets `SIGHUP` sent to its process group is fixed too: there the wrapper ended early as well, and
  with the fix it brought the work back
- Limitation: a second signal while the wrapper waits for the stop makes it end at once with the message that the
  container is still running. Docker still ends the container within the 30 seconds, and the same command then brings
  the work back
- Limitation: `SIGINT` sent by another program to a run that has a terminal does not end `npx agentrite orchestrate`,
  since `docker compose run` then waits for the container and the wrapper does not get to the stop. `SIGTERM` ends it
- Limitation: what happens when the window of a run's terminal is closed was not established. With a simulated terminal
  the container went on and the wrapper waited, with and without the fix

## Non-goals

- `--connect`, whose command runs beside the run and does not own the container
- The orchestrator's own handling of signals, which works once a signal reaches it

## Beyond the request

1. The same for `--in-place` and `--workdir`. After `SIGINT` without a terminal their container goes on too, and after
   `SIGTERM` and `SIGHUP` it ends just after the wrapper. It costs a wrapper that stays until the container has ended,
   where it now hands over to `docker compose run`, and a name for that container. Without it, a program that ends such
   a run uses `SIGTERM`, or the developer finds the container with `docker ps` and stops it. No work is lost, since it
   is in the mounted directory
2. A signal sent to the wrapper's process alone, as `kill <pid>` sends it. The wrapper takes no notice of it until the
   command has ended by itself, with and without the fix. It costs running `docker compose run` in the background of the
   wrapper, which changes how a run gets its input and its terminal. Without it, the sender signals the process group or
   uses `docker stop`
3. A second signal that does not cut the waiting short. It costs a loop around the stop and a test. Without it, the
   limitation above holds, and the message says how to bring the work back
