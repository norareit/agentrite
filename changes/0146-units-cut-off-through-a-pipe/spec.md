# `units --json` is cut off at 65536 bytes through a pipe

## Context

A front end reads the kit's JSON through a pipe, as a mod of the Herdr desktop app does with its `exec`. A review of
that mod on 2026-12-09 found that `units --json` loses its end through a pipe, on a test project with many draft
units. Unit 0145 (a command's output cut off at 65536 bytes through a pipe) was found with `runs --json` and tests
the fix through `runs`. This unit is the same loss seen with `units`.

## Observed behavior

On Linux, with Node 26.9.0 and release 9.1.0, in a project of 600 units with status `draft`:

* `units --limit 0 --json > file` writes 151236 bytes, the whole document
* `units --limit 0 --json | wc -c` prints `65536`, and the JSON that arrives does not parse
* The command exits 0, so the reader is not told that anything is missing

## Expected behavior

`units --json` gives its whole document through a pipe, whatever its size and however slowly the reader reads, and
exits with the status it exits with now.

## Steps to reproduce

1. Make a project whose `changes/` holds 600 unit directories, each with a `record.md` of status `draft`
2. In it, run `npx agentrite units --limit 0 --json | wc -c` and see `65536`
3. Run `npx agentrite units --limit 0 --json > file && wc -c < file` and see the whole size

## Root cause

Reproduced as above with release 9.1.0. It is the root cause of unit 0145: a command ends by `process.exit` as soon
as it returns, and `process.exit` drops what a full pipe has not yet taken. `units` ends by the same path as every
other command of `agentrite`.

On 2026-12-09, the same steps run with the branch of unit 0145 at `5f2f81b9` gave all 151236 bytes through the pipe.

## Fix

The fix is that of unit 0145, the wait for a command's output to be taken before it exits, which this unit does not
change. This unit adds the test that holds `units --json` to it, so that a change to how `units` writes its output,
or to how it ends, cannot bring the loss back unseen. The unit's branch is cut once unit 0145 is merged into
`master`.

## Requirements

- R1: `units --json` gives the whole of its document through a pipe, also when it is larger than 65536 bytes and the
  reader starts reading only after the command has written, and exits 0
- R2: A regression test runs `units --limit 0 --json` in a project whose document is larger than 65536 bytes, with
  its standard output as a pipe that is read only after the command has written, and checks that the document
  arrived whole, parses and lists every unit, and that the command exited 0

## Decisions

- **A unit of its own.** The developer asked for the finding about `units` to be a unit of its own rather than added
  to unit 0145, which was being built when it was found
- **A test of `units`, no second fix.** The cause is shared by every command and fixed once, by unit 0145. A second
  fix in `units` would repeat it

## Non-goals

- A test through a pipe for each of the other commands
- A change to what `units` writes, or to its form

## Beyond the request

None
