# A command's output is cut off at 65536 bytes through a pipe

## Context

A front end reads the kit's JSON through a pipe: a mod of the Herdr desktop app runs a command with its `exec`, which
gives the command's standard output once it has ended. On 2026-12-09, `runs --json` on this repository gave such a
reader JSON that does not parse, since only its first 65536 bytes arrived. Any command whose output is larger than a
pipe's buffer, and any reader that reads more slowly than the command writes, meets the same loss.

## Observed behavior

On Linux, with Node 26.9.0, on this repository at `1399ae53` and with release 9.1.0 alike:

* `node scripts/agentrite.mjs runs --json | wc -c` prints `65536`, and `runs --limit 0 --json | wc -c` prints `65536`
  too
* The same commands with the output sent to a file write 77994 and 81782 bytes, the whole documents
* The command exits 0 in every case, so the reader is not told that anything is missing

## Expected behavior

Every byte a command writes to its standard output and its standard error reaches them, whatever their size and
whether they are a terminal, a file or a pipe, and the command exits with the status it exits with now.

## Steps to reproduce

1. In this repository, which has more than 64 KiB of runs under `.orchestrator/`, run
   `node scripts/agentrite.mjs runs --json | wc -c`
2. See `65536`, where `node scripts/agentrite.mjs runs --json > file && wc -c < file` gives the whole size

The cause reproduces without the kit: `node -e 'process.stdout.write("x".repeat(200000)); process.exit(0)' | wc -c`
prints `65536`, and the same without `process.exit(0)` prints `200000`.

## Root cause

Reproduced as above. The entry of `agentrite`, like those of the kit's other scripts, ends a command by
`process.exit` with its status as soon as the command returns. A write to a pipe that is full does not block in
Node: what the pipe cannot take is queued and written as the reader reads. `process.exit` ends the process at once
and drops what is still queued. Linux's pipe buffer holds 65536 bytes, so that is what a reader that had not yet read
gets. A terminal and a file are written synchronously, which is why the loss is not seen there.

The kit already knows that `process.exit` drops what is queued: the relay of a step's standard error waits until
what it wrote was taken, for that reason. The command's own output has no such wait.

## Fix

Before a command ends by `process.exit`, the kit waits until its standard output and its standard error have taken
everything written to them, and then exits with the same status. The command still ends by `process.exit`, so that a
process a step left behind, or any other open handle, does not keep it running. The wait ends as well when a stream
is closed or fails, as when the reader stopped reading and went away, so that the command does not hang on a reader
that is gone.

## Requirements

- R1: Every command of the kit gives the whole of what it writes to its standard output and its standard error when
  they are pipes, also when it is larger than the pipe's buffer and the reader reads slowly, and exits with the
  status it exits with now
- R2: A command whose standard output is a pipe that the reader closed before reading everything ends, and does not
  wait forever for its output to be taken
- R3: A command still ends once its own output is taken, also when a process it started, or another handle, is still
  open
- R4: A regression test runs a command of the kit with its standard output as a pipe, with output larger than 65536
  bytes and a reader that starts reading only after the command has written, and checks that every byte arrived and
  the exit status

## Decisions

- **Wait for the output, keep `process.exit`.** Setting `process.exitCode` and letting the process end by itself
  would also write everything, and was rejected: the process would then wait for every open handle, such as a process
  a step left behind, which `process.exit` is there to cut off, as the relay of a step's standard error describes
- **Every entry, not only `runs`.** The loss belongs to how a command ends, not to `runs`, so the fix is at the end of
  every script of the kit that ends by `process.exit` after writing, `agentrite`, the change check, and the scripts of
  the settings and the sandbox among them
- **A reader that never reads and never closes holds the command.** A reader that keeps the pipe open and reads
  nothing holds the command forever, as it would hold `cat`. A time limit on the wait was rejected: it would bring the
  loss back for a reader that is only slow

## Non-goals

- A reader on Windows, where the kit's commands do not run
- A change to what any command writes, or to its form

## Beyond the request

None
