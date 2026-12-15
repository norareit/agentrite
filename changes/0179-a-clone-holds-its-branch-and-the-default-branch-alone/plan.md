# 0179 A clone holds its branch and the default branch alone

## Approach

`prepare_clone` in `container/unit-clone.sh` makes a new clone in git calls that all run before any container has
written the clone:

1. `git clone --quiet --no-local --single-branch --no-tags --origin origin --branch "$branch" -- "$root" "$clone"`.
   `--no-local` makes git use the pack protocol instead of copying the host's object store, so the pack holds only what
   the branch reaches. `--single-branch` takes `origin/<branch>` alone, `--no-tags` takes no tag and sets
   `remote.origin.tagOpt` to `--no-tags`, and `--origin origin` names the remote whatever `clone.defaultRemoteName`
   says. `--no-hardlinks` is dropped: with `--no-local` there is no object store to link, and the existing test that
   the clone shares no inode with the host still guards it.
2. When the host has a local branch `refs/heads/<default branch>` and the default branch is not the run's branch,
   `git -C "$clone" fetch --quiet --no-tags --update-shallow origin <refspec>`, with the refspec
   `"+refs/heads/<default>:refs/remotes/origin/<default>"`. The fetch goes over the same protocol, so it brings only
   what the default branch reaches. When the host has no such branch,
   nothing is fetched and the run goes on (R3). When the fetch fails, `prepare_clone` says that it failed, that the
   clone is at its path without `origin/<default branch>`, and that discarding the clone as "Where things are kept
   on the host" of `SANDBOX.md` says gives a new one, and fails, so the wrapper exits under `set -e` with no
   container started (the recorded limitation)

Checked on git 2.47.3 in a throwaway repository with a tag, a branch `f1--opus` with a commit of its own and a branch
`other` checked out: the clone held `refs/heads/f1--x`, `refs/remotes/origin/f1--x` and `refs/remotes/origin/master`,
and only the objects `git rev-list --objects` reaches from them. Giving the second refspec to `git clone
--single-branch` by `--config remote.origin.fetch=...` fails with "couldn't find remote ref", so the two calls stay
apart. A branch named `HEAD` or under `HEAD/` is outside the supported usage, as the spec records.

The git command that `unit-clone.sh` runs inside the clone is the fetch, which takes `--update-shallow`. It runs before
any container has written the clone, so the clone's configuration and hooks are those `git clone` wrote, and the comment
at
the head of the file says so in place of saying that nothing runs git in the clone.

The wrapper, `container/sandbox.sh`, reads the default branch for a new clone in the block that already refuses a
second run and an unlanded `sandbox/<branch>` before the build (around the `refuse_unlanded` call). When
`clone_is_new "$clone"`, it runs the kit's reader, `node "$settings_reader" "$root"`, as `resolve_unit_branch` and
`resolve_branch` run it. When the reader refuses the file, its message is on standard error, and the wrapper adds
`sandbox.sh: so no clone is made for '<unit as given>'.` and exits 1, before a build and before any container starts
(R4). As built, the wrapper has by then read the Compose
configuration and asked whether a container runs, which R4 allows.
The path of the reader, now given in two places as `"$here/../scripts/agentrite-settings.mjs"`, is set once as
`settings_reader` beside the sourcing of `unit-clone.sh` and used in all three places. A resumed clone reads nothing,
and `--in-place`, `--workdir` and `--connect` never reach the block. A run that cuts a branch keeps reading the file
inside `resolve_unit_branch` or `resolve_branch` as before, and reads it a second time here when its clone is new,
which R4 allows. The value read is passed to `prepare_clone` as a fourth argument, `default_branch`.

Landing (`land_clone`), the clone's path, the install of a new clone's dependencies and the removal rule are left as
they are (R6). The existing landing tests cover R6 and run unchanged.

## Files

- `container/unit-clone.sh`: `prepare_clone` takes the default branch, clones by the pack protocol with its branch
  alone and no tags, and fetches the default branch; the comments at the head of the file and over `prepare_clone`
  say what the clone holds and that the git commands run in the clone run before any container
- `container/sandbox.sh`: `settings_reader` set once; the reading of `defaultBranch` for a new clone before the build;
  `default_branch` passed to `prepare_clone`; the comments at the head of the file (the unit run) and over the
  branch's resolution, which say the file is read only when a branch is cut, updated to say a new clone reads it too
- `tests/sandbox-unit-run.test.mjs`: the regression test of R8, the tests of R3 and R4, and the R7 test of 0058, 0097
  and 0104 changed for the runs that make a new clone
- `tests/sandbox-only.test.mjs`: a test that a run on a branch of a sandbox-only project makes its clone by the same
  rule
- `SANDBOX.md`: what a clone holds, in place of the line that the host's other branches are in it, and that a run that
  makes a new clone reads `defaultBranch`

## Tasks

- [x] In `tests/sandbox-unit-run.test.mjs`, add the regression test of R8 beside the other variant tests: in the
  repository of `setUp`, commit to `master` a change the unit's branch lacks, tag `master` (`git tag released`), give
  `feature-0010-init` a commit of its own, and cut `${branch}--opus` from `${branch}` with a commit of its own. The
  agent script writes, from inside the clone, `git for-each-ref --format='%(refname) %(objectname)'`, `git tag` and
  `git cat-file --batch-all-objects --batch-check='%(objectname)'` to files under the test's base. Run
  `[branch, '--variant', 'x', 'echo', 'hi']`, and assert: status 0; the refs are exactly
  `refs/heads/${branch}--x` and `refs/remotes/origin/${branch}--x` at the commit of the host's `${branch}--x`, and
  `refs/remotes/origin/master` at the commit of the host's `master`, with at most `refs/remotes/origin/HEAD` besides;
  no tag; and the set of objects equals the set of object ids of the host's
  `git rev-list --objects refs/heads/${branch}--x refs/heads/master`, so that neither the commit of
  `${branch}--opus`, that of `feature-0010-init` nor the tag object is in it (R1, R2, R3, R8)
- [x] In `tests/sandbox-unit-run.test.mjs`, add a test that a unit run of `${branch}` in a repository whose `master` is
  renamed to `main`, while `agentrite.json` still names `master`, exits 0 and its clone holds
  `refs/heads/${branch}` and `refs/remotes/origin/${branch}` alone, reported from inside the clone as above (R3)
- [x] In `tests/sandbox-unit-run.test.mjs`, add a test, on `setUpWithBuildDue`, for an `agentrite.json` that holds
  `bell`, `modelServer` and `harnesses` alone, since the start refuses a missing or invalid file with its own message
  before the reader of `defaultBranch` runs: a run of `${branch}`, whose branch exists, exits 1, its standard error
  holds the reader's message and `sandbox.sh: so no clone is made for 'task-0026-doc'.`, `dockerCalls()` and
  `npmCalls()` are
  empty, and the state directory does not exist (R4)
- [x] In `tests/sandbox-unit-run.test.mjs`, change the R7 test "a run that cuts no branch makes the calls it makes with
  a
  valid file" so that its `unit` forms run on a clone an earlier run left: before each `unit` form, on each host,
  make the clone of `${branch}` at the host's clone path with `git clone --quiet --branch ${branch} <root> <clone>`,
  since the run before it lands and removes its clone. The forms with a file of `bell`, `modelServer` and
  `harnesses` alone then resume the clone and read no `defaultBranch`. Keep `0026` among the forms, which finds the
  branch and so resumes too. Rename the test and its comment to say these are runs that cut no branch and make no
  clone. The rows of no file and of a file that is not valid stay at `connect` alone, since a resumed clone still
  reads `bell`, `modelServer` and `harnesses` (R4)
- [x] In `tests/sandbox-only.test.mjs`, add a test that a run on a branch of a sandbox-only project, with the host
  holding another branch with a commit of its own and a tag, gives a clone with the refs of R1 and the objects of R2,
  reported from inside the clone as in the regression test (R1, R2)
- [x] Run `node --test tests/sandbox-unit-run.test.mjs tests/sandbox-only.test.mjs` and check that the new tests of
  R1, R2, R3 and R8 fail on the wrapper as it is, and the R4 test and the changed R7 test fail only where the wrapper
  does not yet read `defaultBranch` for a new clone
- [x] Commit the tests (first commit point)
- [x] In `container/unit-clone.sh`, change `prepare_clone` to take `default_branch` as its fourth argument and make the
  clone as in "Approach", with the message and the failure of a failed fetch; update its comment and the comment at
  the head of the file (R1, R2, R3)
- [x] In `container/sandbox.sh`, set `settings_reader` once and use it in the calls of `resolve_branch` and
  `resolve_unit_branch`; read `default_branch` for a new clone in the block of `refuse_unlanded`, with the refusal of
  R4; pass it to `prepare_clone`; and update the comments at the head of the file and over the resolution of the
  branch (R3, R4)
- [x] In `SANDBOX.md`, under "Before the container starts", replace the line that the host's other branches are in the
  clone as `origin/*` with what a new clone holds: its branch, `origin/<branch>` and `origin/<default branch>` at the
  commit the host's local default branch is at, no other branch, no tag and no object only something else of the
  host reaches; that with no local default branch the clone holds its branch alone; and that
  `origin/<default branch>` is the base the change check compares with. Say there that a clone an earlier run left
  is resumed with what it holds, also when it was made before this rule, and that discarding it as "Where things are
  kept on the host" says gives a clone by the rule (R7)
- [x] In `SANDBOX.md`, change the paragraph that says a run that cuts no branch reads only `bell`, `modelServer` and
  `harnesses` so that it says a run that makes a new clone reads `defaultBranch` too, from the same file as when a
  branch is cut, and is refused with the reader's message when the file is refused; and that a resumed clone,
  `--in-place` and `--workdir` read only the three, and `--connect` none (R4, R7)
- [x] Run `npx agentrite wrap` on `SANDBOX.md` and on the unit's Markdown files
- [x] Commit the fix and the documentation (second commit point)
- [x] Added in the work: the clone-independence test compares the inodes of the whole object store, as the pack
  protocol writes no loose object; `tests/sandbox-dev.test.mjs` writes a valid whole `agentrite.json` for the unit runs
  of the shim that make a new clone
- [x] Added after the review: the clone names its remote `origin`; tests of a renamed default
  remote, of a run on the default branch itself, of a failed fetch and of a default branch that is shallow beyond what
  the run's branch reaches; the
  shared helpers `reportClone` and `assertCloneHolds` in `tests/wrapper-fixture.mjs`, which allow an `origin/HEAD` that
  points to one of the two branches; `SETUP.md` and `SANDBOX.md` entries
- [x] Added after the suite ran on the host with Docker: in `tests/sandbox-project-dockerfile.test.mjs`, the test of a
  unit run whose project's file sets `ENTRYPOINT` writes a valid whole `agentrite.json` and the kit's instruction
  files, since its unit run makes a new clone and so reads `defaultBranch`. The setup is one helper,
  `writeUnitRunSettings` in `tests/wrapper-fixture.mjs`, which `tests/sandbox-dev.test.mjs` uses too (R4)

## Verification

- [x] `node --test tests/sandbox-unit-run.test.mjs tests/sandbox-only.test.mjs` passes
- [x] `npm test` passes
- [x] `npm run check-changes` passes

## Commit Points

- [x] `bugfix-0179 Test what a clone holds`: the tests of R1 to R4 and R8, and the changed R7 test
- [x] `bugfix-0179 Clone the branch and the default branch alone`: `container/unit-clone.sh`, `container/sandbox.sh`
  and `SANDBOX.md`
