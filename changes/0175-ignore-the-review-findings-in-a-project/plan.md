# 0175 Ignore the review findings in a project

## Approach

### The file

`scripts/agentrite.mjs` gets a constant beside `DOCKERIGNORE`, `REVIEWS_IGNORE`, an object of the `path`
`.reviews/.gitignore` and the `content` `*\n!.gitignore\n`. The content is a constant and no template, as that of
`.dockerignore` is, because nothing in it is filled in and a `.gitignore` under `templates/` would act on that
directory. Its comment says why `!.gitignore` is there: the file is committed, so that it is in every clone before a
role saves findings.

`init` and `refresh` each build a list of the kit's own files, `processFiles` and `kitOwnedFiles`, and both open with
the wrappers and `listFile`. A third file in both would repeat that a second time, so a function
`processOwnedFiles(harnesses, standards, roles)` gives the files both open with, and the new file is added there alone,
after the list. The lines are then printed in this order:

* `init`: the wrappers, the list, `.reviews/.gitignore`, `AGENTS.md`, `CLAUDE.md` and the files of the sandbox
* `refresh`: the wrappers, the list, `.reviews/.gitignore` and `sandbox.sh`

The loops of `init` and `refresh` do not change. They already make the directory, print the words of R2 and R3, and
leave what is no regular file. A sandbox-only project is planned by neither function, so R4 takes no code. R5 takes none
either.

### This repository

The root's `.gitignore` ignores `.reviews/`, so git does not show the file here, and no unit commits it. The root is
refreshed by the installed release, which does not write the file yet. The test "the refresh of the installed release
finds every file it writes at the root up to date, changing none" runs that `refresh` in a copy of the tracked files.
With the next release it would find the file missing and fail in the release's own step, so this unit puts the file in
the copy. The test passes with the installed release too.

### The sandbox

A unit run mounts the host's `.reviews` over the clone's, and `container/` does not change. A run that commits the file,
after a `refresh` or a merge in the sandbox, writes it through the mount to the host and not to the clone's own
directory. This was seen with `land_clone` of `container/unit-clone.sh` on a clone whose commit holds the file and whose
directory lacks it:

* The wrapper keeps the clone and lists `.reviews/.gitignore` as not committed, although it is
* The host has the file untracked, and git refuses to overwrite it, also with the same content. So a branch that is
  checked out is not fast-forwarded, and another checkout of the branch is refused

Nothing is lost, and it happens once, at the run that brings the file to the branch. The spec's limitation on the
sandbox does not name it. `AGENTS.md` asks for an entry in `SANDBOX.md` for what a developer meets in the sandbox and
recovers from, so one entry gives it, with the two states the spec's limitation names.

## Files

- `scripts/agentrite.mjs`: `REVIEWS_IGNORE`, `processOwnedFiles`, and the JSDoc of `kitOwnedFiles` and `processFiles`,
  which lists the files
- `tests/agentrite-init.test.mjs`, `tests/agentrite-refresh.test.mjs`: the new tests, and the lists of files they pin
- `tests/agentrite-config.test.mjs`, `tests/settings-update.test.mjs`: the lists of files they pin
- `tests/repository-own-files.test.mjs`: the file in the copy of the repository
- `COMMANDS.md`: the sections of `init` and `refresh`
- `SETUP.md`: "Installing it into a project" and "Updating a project to a newer kit"
- `SANDBOX.md`: an entry of "When something goes wrong"

No instruction file, no file of `container/` and neither `.gitignore` nor `.reviews/` of this repository changes.

## Tasks

The shared list, with no change of behavior:

- [x] Add `processOwnedFiles(harnesses, standards, roles)` to `scripts/agentrite.mjs`, which gives the wrappers and the
  list, and call it in `processFiles` and `kitOwnedFiles`. The suite passes with no test changed (R2, R3)

The tests:

- [x] In `tests/agentrite-init.test.mjs`, test that `init` writes `.reviews/.gitignore` with exactly `*\n!.gitignore\n`
  and prints `wrote .reviews/.gitignore`, with the sandbox and with `--no-sandbox` (R1, R2)
- [x] There, test that `init` leaves a file, a directory and a dangling link at the path as they are, prints
  `skipped .reviews/.gitignore, which exists` and exits 0 (R2)
- [x] There, test what git does with it: after `init`, with a file saved at `.reviews/0001-a-unit/review.md`,
  `git status --porcelain --untracked-files=all` names `.reviews/.gitignore` and nothing else under `.reviews/`, and
  `git add .` stages only that file there. Do so for a project at the root of its repository and for one in a
  subdirectory (R1)
- [x] There, add `.reviews` to the paths and the output that `assertNoProcessFiles` refuses, so that the tests of a
  sandbox-only `init` cover it (R4)
- [x] In `tests/agentrite-refresh.test.mjs`, test that `refresh` prints `wrote`, then `up to date`, then `refreshed`
  after the content was changed, and leaves the kit's content each time, with the sandbox and without it (R3)
- [x] There, test that a directory and a dangling link at the path are left and named on standard error as
  `agentrite: left .reviews/.gitignore, which is not a regular file`, that the other files are written and that the exit
  status is 1. Extend the test that does this for the list to both paths rather than copying it (R3)
- [x] There, in the tests of a sandbox-only `refresh`, assert that no `.reviews` is made, and that a
  `.reviews/.gitignore` of another content is left and not named (R4)
- [x] In both files, test that the project's own `.gitignore` is neither read nor written: one with content is byte for
  byte the same after the command, by an entry in `PROJECT_OWNED` for `refresh`, none is made where there was none, and
  with a directory at its path the command exits 0 and prints the same lines (R5)
- [x] Add the file to what the existing tests pin: `KIT_OWNED` and `staleProject` in `tests/agentrite-refresh.test.mjs`,
  with the lists its tests write out, the two tests of the order of the list in `tests/agentrite-init.test.mjs`, the
  paths and their count, now 15, in `tests/agentrite-config.test.mjs`, and the lines of both tests in
  `tests/settings-update.test.mjs`. The first of those has `.reviews` in its `.gitignore`, and its `git status` stays as
  it is (R2, R3)
- [x] Add the file to the lines that two more tests of `tests/agentrite-refresh.test.mjs` write out: the one on each
  value of the two settings and the one that a `refresh` of claude and opencode touches nothing of Codex (R3)
- [x] In `tests/repository-own-files.test.mjs`, write `.reviews/.gitignore` with the kit's content into the copy before
  the test of the installed release's `refresh`, with a comment that the root's `.gitignore` keeps it out of git. Assert
  that its content and its time of modification stay, and expect it among the paths of the copy (R3)

The code:

- [x] Add `REVIEWS_IGNORE` to `scripts/agentrite.mjs`, give it after the list in `processOwnedFiles`, and name it in the
  JSDoc of `processFiles` and `kitOwnedFiles`. Every test passes (R1, R2, R3, R4, R5)

The documents:

- [x] In `COMMANDS.md`, section `agentrite init`: name the file where the opening sentence lists what `init` writes. Add
  a paragraph that gives its two lines, what git then does, that it is committed unless the project's own `.gitignore`
  ignores `.reviews/` already, that it is written when nothing is at its path and left otherwise, and the two lines
  `init` prints. Name it in the paragraph of `--no-sandbox` among what is written, and in that of a sandbox-only project
  among what is not written, changed or read (R6)
- [x] In `COMMANDS.md`, section `agentrite refresh`: after the list, say that it writes a missing `.reviews/.gitignore`
  and rewrites one that holds anything else, with `sandbox` `true` and `false`, and what it does where something other
  than a regular file is at the path. Name it in the paragraph of a sandbox-only project among what is not written (R6)
- [x] In `SETUP.md`, "Installing it into a project": add a row to the table after that of the list, "Not written" in a
  sandbox-only project. Name the file beside the list in the bullet on what a project may edit, as committed and not
  edited, in the bullet on a sandbox-only project among what it does not get, and in the paragraph that names the files
  not to edit (R7)
- [x] In `SETUP.md`, "Updating a project to a newer kit": name the file among those `refresh` rewrites or writes, and
  among those that are replaced whole. Say that it is committed with the wrappers, and that in a project whose own
  `.gitignore` ignores `.reviews/` and that does not track the file yet, git does not show it and there is nothing to
  commit (R7)
- [x] In `SANDBOX.md`, "When something goes wrong", add an entry in its form of what is seen, why and what to do, after
  the one on a branch that is left as it is. It holds the four cases below, and nothing else of `SANDBOX.md` describes
  them (R1)
    - In a unit run git shows `.reviews/.gitignore` as untracked: the host has the file and the unit's branch lacks it.
      Commit nothing of it. Bring the work back, then on the host merge a branch that holds the file into the unit's
    - In a unit run git shows it as deleted: the unit's branch holds the file and the host's checkout does not. Commit
      nothing of it. Bring the work back, then on the host check out a branch that holds it, or merge one
    - The wrapper keeps the clone and lists `.reviews/.gitignore` alone: the run committed the file. Make sure that
      nothing else is listed, then remove the clone with `rm -rf <clone>`
    - Git on the host refuses to overwrite `.reviews/.gitignore`, at a checkout, a merge or the wrapper's fast-forward:
      the run left it there untracked. Remove that file on the host, then give the checkout or the merge
      again, or run the `git merge sandbox/<branch>` the wrapper names, which writes it again
- [x] Check that `git diff` against the default branch names no `process.md`, `standards.md`, `AGENTS.md`, role file,
  template or `CLAUDE.md` (R8)

## Verification

- [x] `npm test` passes
- [x] `npm run check-changes` exits 0
- [x] `npx agentrite wrap --check` finds nothing in the Markdown files the unit changes
- [x] In a new git repository with a `package.json` and the working tree linked at `node_modules/agentrite`,
  `init claude` and then `refresh` print `wrote .reviews/.gitignore` and `up to date .reviews/.gitignore`, and a file
  saved under `.reviews/` is not in `git status`

## Commit Points

- [x] `processOwnedFiles`, with every test passing
- [x] The tests. Only those that are new or changed for the file fail, with `tests/sandbox-git-environment.test.mjs`,
  which runs some of them. The one of `tests/repository-own-files.test.mjs` passes
- [x] The code, with every test passing
- [x] The documents
