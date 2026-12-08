# 0143 `runs` reads the files of a run through symbolic links

## Context

`AGENTS.md` holds that code of the kit that runs on the host treats what a unit run brings back as written by an
adversary, `.orchestrator` among it, and follows no symbolic link there. A unit run of the sandbox mounts the host's
`.orchestrator/` into its clone with write access, so an agent in the sandbox can make any file there, a symbolic link
among them, and a link is resolved on the host when code on the host reads it. A resume follows the rule already: it
opens a file of a run with `O_NOFOLLOW`. `npx agentrite runs` does not, and it runs on the host, by the developer's
hand and, in the human's plan, by a front end that polls it for every project.

This is the part of milestone M1 of the human's plan for a front end that unit 0142 leaves out.

## Observed behavior

`runs` reads a run's `state.json`, `definition.json` and `heartbeat`, and checks its followed file, through a symbolic
link at their names, and reads whatever the link names, wherever it is:

* With `state.json`, `definition.json` and `heartbeat` each a link to a file outside `.orchestrator/` that holds a run's
  state, a definition and a recent instant, `runs` listed the run as `running`, read from the files outside
* With the followed file of the run's step a link to a file outside `.orchestrator/`, `runs --json` gave its path as
  `followed`, and gave `null` when the file the link names was missing, so its value tells whether a file outside
  exists
* With `state.json` a link to a file outside `.orchestrator/` that is not JSON, `runs` refused, and its message quoted
  the first ten characters of that file: `state.json is not JSON: Unexpected token 's', "secret-tok"... is not valid
  JSON`, for a file that opens with `secret-token=`

Read from the code at `5ec4fb2b` and not reproduced: the name of a step's followed file is made of the step's number
and its role, and the role is read from the run's `definition.json`. A role that holds `/` or `..` gives a name outside
the run's directory, and `runs` checks whether a file is there and gives its path as `followed`, so a run's files tell
whether a file elsewhere exists. Unit 0142 keeps the other files of a step to the run's directory, and found this one
as it does.

Not reproduced, and read from the code alone: a link to a file that is not a regular file, as a device that never
ends or a named pipe nobody writes to, makes the read of `state.json`, `definition.json` or `heartbeat` run on or
block, since nothing checks the kind of file before it is read.

## Expected behavior

`runs` follows no symbolic link at the name of a file of a run and reads no file of a run that is not a regular file,
as a resume reads them, and takes no name of a file of a run that is not that of a file directly in the run's
directory. A link or another kind of file at the name of a file the run must have is a fault of the run, and one at
the name of a file the run may lack reads as missing.

## Steps to reproduce

1. In a directory, make `.orchestrator/0001-x/2026-12-08T10:00:00Z/`
2. Outside `.orchestrator/`, write a `state.json` with `"at": null` and no end, a copy of the kit's `orchestrator.json`
   as `definition.json`, and a `heartbeat` that holds the current instant and a line break
3. Make `state.json`, `definition.json` and `heartbeat` in the run's directory symbolic links to those three files
4. Run `npx agentrite runs`: it lists the run as `running`
5. Make the file that `state.json` names hold `secret-token=abc123` instead, and run `npx agentrite runs` again: it
   refuses, quoting `"secret-tok"`

## Root cause

Reproduced in a scratch project with the working tree's `agentrite` at `66953726`. The function that reads the runs of a
project for `runs` reads `state.json` and `definition.json` by `readFileSync` on their paths, finds whether a run has
a `state.json` by `statSync`, reads `heartbeat` after a check by `statSync`, and checks the followed file by `statSync`,
at the name it makes of the role the run's `definition.json` gives, with no check that the name is that of a file in
the run's directory. Each of these follows a symbolic link at the name, and none checks that the file is a regular file
before it reads it. The functions a resume reads the same files with, which open them with `O_NOFOLLOW`, are not used
by `runs`.

## Fix

`runs` opens each file of a run it reads or reports without following a symbolic link at its name, and reads it only
when it is a regular file, without blocking on one that is not, and only at a name of a file directly in the run's
directory.

## Requirements

- R1: `runs` reads `state.json`, `definition.json` and `heartbeat` of a run, and finds whether the run has a
  `state.json`, without following a symbolic link at the file's name, and reads none of them unless it is a regular
  file. Opening a file that is not a regular file, as a named pipe, does not block
- R2: A symbolic link, or a file that is not a regular file, at the name of `state.json` or `definition.json` is a
  fault of the run, refused as a file that cannot be read is, naming the file and that it is no regular file. A run
  whose directory holds no `state.json` at all is left out of the listing as before
- R3: A symbolic link, or a file that is not a regular file, at the name of `heartbeat` reads as no heartbeat, as a
  resume reads it, so the run without an end is `stale`
- R4: A symbolic link, or a file that is not a regular file, at the name of a step's followed file reads as no followed
  file, so `followed` is `null`. The same holds for every other file of a step that `runs` gives or reads, those that
  unit 0142 adds among them, whichever of the two units is built first
- R5: A name of a file of a run that `runs` makes from a value of the run's own files, as the followed file's name from
  the role of a step in `definition.json`, is taken only when it is that of a file directly in the run's directory. One
  that is not, as a role that holds `/` or `..` gives, reads as no such file, so `followed` is `null`, and `runs` checks
  nothing at it
- R6: The message of a refusal, or of the fault of a run, quotes nothing of the text of a file that a symbolic link
  names
- R7: Unit tests and an end-to-end test of `runs` cover a symbolic link at the name of each file of R1 to R4, to a
  regular file outside `.orchestrator/`, and a named pipe at the name of `state.json` and of `heartbeat`, with the
  listing or the refusal of R2 to R4 and no read of the file outside. They also cover a role in `definition.json` that
  holds `/` and one that holds `..`, naming a followed file that exists outside the run's directory, with `followed`
  `null` (R5)

## Decisions

- **Written as a bug, with its reproduction.** The kit has no users but the human so far, so the human chose the bug,
  as the kit's process makes a code error, over specifying the fix by what it makes true and keeping it unpushed until
  a release ships it, as `AGENTS.md` requires for a finding of the security reviewer
- **The resume's way of reading.** A resume already reads these files without following a link, and treats a link at
  `heartbeat` as no heartbeat. `runs` reads them as it does, so that the two commands judge a run alike
- **A link at `state.json` is a fault, not a run left out (R2).** Leaving it out would hide a run by a link, where the
  listing's rule is that a run is not hidden by a fault of its files. Unit 0142 turns the refusal into an entry
  `faulty` of the listing, and this unit's fault is then one of them
- **A name outside the run's directory reads as missing, not as a fault (R5).** Unit 0142 treats the names of the
  other files of a step so, and the followed file is one the run may lack. A definition that a run kept is read with
  any role that is a string that is not empty, so the listing judges the name it makes, and not the role
- **Only regular files.** A link is one way to a file that never ends or blocks. A named pipe or a device made at the
  name itself is another, so the kind of file is checked too

## Non-goals

- No change to `.orchestrator/` itself or a unit's directory in it as a symbolic link: `runs` lists a directory of a
  run only when its entry is a directory and not a link already, and `.orchestrator/` itself is the mount point of the
  sandbox, which an agent there cannot replace
- No change to how the orchestrator writes the files of a run, which removes a link before it writes
- No change to the commands that read `changes/`, as `units`, which read the project's tracked files

## Beyond the request

None
