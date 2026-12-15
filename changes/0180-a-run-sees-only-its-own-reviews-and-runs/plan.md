# 0180 A run sees only its own reviews and runs

## Approach

One name, the run's own directory name, decides where a run keeps both its reviews and its orchestrator runs: the
unit's directory alone on the unit's branch, and the unit's directory, `--` and the variant's name on a variant's
branch, as `0180-a-run-sees-only-its-own-reviews-and-runs--opus`. It is the string `statusTitle` in
`scripts/agentrite-orchestrate.mjs` already builds for a run's reports, so the code gets it from one function on the
side of the kit's scripts and from one function on the side of the wrapper.

**The orchestrator (R2, R3).** `statusTitle(directory, variant)` is renamed `ownDirectoryName(directory, variant)`,
first and alone, as a refactoring commit, and its comment says that the name is both the title of a run's reports and
the name of its directories in `.reviews` and `.orchestrator`. Beside it comes its inverse, `runOfDirectory(name)`,
which returns `{ unit, variant }` for a directory name of `.orchestrator`, or `null` for a name that is no run's own
directory: the variant is what follows the last `--`, as `variantOf` reads a branch, and must match `VARIANT_PATTERN`,
and the part before it, or the whole name when it holds no `--`, must pass `isUnitDirectory` of
`scripts/agentrite-units.mjs`. Both stay in `agentrite-orchestrate.mjs`, so that the form is written in one module.
Then:

- `makeRunDirectory(root, directory, variant)` makes `.orchestrator/<own>/<instant>/`, where `<own>` is
  `ownDirectoryName(directory, variant)`, and still makes `.orchestrator/.gitignore` hold `*` alone. `runName` is
  removed, since a run's directory is named by its instant alone
- `checkOrchestratorPaths(root, own)` checks `.orchestrator/<own>` in place of `.orchestrator/<unit-directory>`. In
  `prepareRun` the branch is read before it, so that the own directory is known when the paths are checked. The order
  of the refusals that `COMMANDS.md` gives for `orchestrate` stays: the form of the variant before the paths
- `latestRunName(root, own)` takes the latest run of `.orchestrator/<own>/`, with no filter by variant, and
  `prepareResume` reads the run at `.orchestrator/<own>/<name>/` and passes `<own>` to `parseRun`
- `isRunDirectory` takes an instant alone. A variant's run in the directory of before the change,
  `.orchestrator/<unit-directory>/<instant>--<name>/`, is so neither listed nor resumed, which is the limitation the
  spec records, and is never taken for a run of the unit's branch
- `readRuns` lists every directory of `.orchestrator` that `runOfDirectory` takes, those of the unit `number` names
  alone when it is given, and the runs in each. In `scripts/agentrite-runs.mjs`, `parseRun`, `runFrom`, `faultyRun`,
  `namedBy`, and `listedRun` and `soundRun` in `scripts/agentrite.mjs`, take the own directory's name in place of the
  unit's directory: `namedBy` gives `unit` and `variant` from `runOfDirectory`, and `directory` and `resumes` are
  `.orchestrator/<own>/...`. `variantOfRun` is removed. What `runs` prints and the keys of `--json` stay as they are
- `endReport` gets the run's own directory name as a field of its own, `ownDirectory`, and names
  `.reviews/<own>/` as where the reviewer's findings are. `unitDirectory` stays for the resume command, which takes
  the unit

**The wrapper (R4, R5, R6, R11).** `container/unit-clone.sh` gets `own_directory_of_branch BRANCH`, beside
`is_variant_branch`. It prints the own directory name for a branch of the form
`^(feature|bugfix|task)-([0-9]{4}-[a-z0-9]+(-[a-z0-9]+)*(--[a-z0-9]+(-[a-z0-9]+)*)?)$`, which is the second group,
and fails, printing nothing, for any other name. The shape is matched with `LC_ALL=C`, as `is_variant_name` does. It
admits neither `/` nor `..`, so the name is safe as a path below `.reviews` and `.orchestrator`.

In `container/sandbox.sh`, the block of a unit run that now mounts the whole `.reviews` and `.orchestrator`, when
`sandbox_only` is 0:

1. Takes `own="$(own_directory_of_branch "$branch")"`. When it fails, it prints to standard error, before the
   container starts, that the branch is not named as a unit's branch is, `<kind>-<unit directory>` with `--<variant>`
   for a variant, so neither `.reviews` nor `.orchestrator` is mounted and what the run writes there stays in its
   clone, and mounts and makes neither (R5). The run goes on
2. Otherwise makes the four sources on the host and the mount points in the clone with nothing followed:
   `$root/.reviews/<own>`, `$root/.orchestrator/<own>`, `$clone/.reviews/<own>` and `$clone/.orchestrator/<own>`.
   `make_mount_point` is given a third argument, `file` or `directory`, for what it makes last, and its refusal names
   what is mounted there, so that the one walk that makes each missing directory as the developer and refuses a link,
   or a place that is not a directory, serves the log directory's files and these. `AGENTS.md` treats `.reviews` and
   `.orchestrator` of the host and the clone as written by an adversary, since a run before the change wrote both
   whole, so a link at any of them refuses the start, naming the path and saying to remove it
3. Makes `$root/.orchestrator/.gitignore` hold `*` and a line break alone, as `makeRunDirectory` makes it: a link or a
   place that is not a regular file there refuses the start as in 2, and a missing file or one of another content is
   written whole. It is written before the container starts, and the container cannot reach it, so it holds `*` after
   the run (R11)
4. Mounts `--volume "$root/.reviews/<own>:/work/.reviews/<own>"` and
   `--volume "$root/.orchestrator/<own>:/work/.orchestrator/<own>"`, read-write
5. When `$root/.reviews/security-accepted.md` is there, refuses the start as in 2 when it is a link or not a regular
   file, and otherwise makes its mount point in the clone, an empty file made by `make_mount_point ... file`, and mounts
   it with `--volume "$root/.reviews/security-accepted.md:/work/.reviews/security-accepted.md:ro"`. When the wrapper
   made the empty file itself, it removes it once the container has ended and is not running, before `land_clone`,
   only when `$clone/.reviews` is still a directory and not a link and the file is still an empty regular file and not
   a link, so that a branch that does not ignore `.reviews` has no file of the wrapper's that would keep the clone

The forms of `--in-place`, `--workdir`, `--connect` and a sandbox-only project do not reach that block and are left as
they are (R6). The clone's own `.orchestrator/.gitignore`, which the orchestrator writes in the container, holds `*`
and so ignores itself, and `clone_changed_files` already leaves it out (R11): a test pins that.

**The tests (R8 and the rest).** The tests of the orchestrator come in a commit ahead of its code, and those of the
wrapper, of C12 and of R8 in a commit ahead of the wrapper's code. The end-to-end test of R8 runs real
containers and is skipped where Docker is lacking, as in the sandbox, so it runs on a host with Docker.

**The documents (R1, R7).** `process.md` says that a review of a variant is saved in
`.reviews/<unit-directory>--<name>/`
and one of the unit's branch in `.reviews/<unit-directory>/`, and no longer asks for `--<name>` in the file's name. The
role files that name `.reviews/<unit-directory>/` as where a review of the run is saved or read say the directory of
the run's branch instead, by pointing to `process.md`. The spec-reviewer's file keeps `.reviews/<unit-directory>/`,
since a spec review stays there.

## Files

- `scripts/agentrite-orchestrate.mjs`: `statusTitle` renamed `ownDirectoryName`, `runOfDirectory` added, `runName`
  removed, `endReport` names the run's own directory of `.reviews`
- `scripts/agentrite-runs.mjs`: `isRunDirectory` takes an instant alone, `variantOfRun` removed, the run functions take
  the own directory's name, and `selectRuns` orders the runs of one unit and instant by their variant
- `scripts/agentrite.mjs`: `makeRunDirectory`, `checkOrchestratorPaths`, `prepareRun`, `prepareResume`,
  `latestRunName`, `runDirectoryNames`, `readRuns`, `listedRun`, `soundRun`, `runPrepared` and the imports
- `container/unit-clone.sh`: `own_directory_of_branch`
- `container/sandbox.sh`: the mounts of a unit run, `make_mount_point` and its refusal, the `.gitignore`, the removal of
  the empty mount point, the comment at the head and that above the block
- `container/compose.yml`: the comment on what a unit run mounts under `/work`
- `tests/agentrite-orchestrate.test.mjs`, `tests/agentrite-runs.test.mjs`, `tests/sandbox-unit-run.test.mjs`,
  `tests/sandbox-orchestrator-mount.test.mjs`, `tests/sandbox-variant.test.mjs`, `tests/contracts.test.mjs`,
  `tests/agentrite-orchestrate-group.test.mjs`, and `tests/wrapper-fixture.mjs` where a fixture needs it
- `process.md`, `roles/reviewer.md`, `roles/review-merger.md`, `roles/implementer.md`,
  `extra-roles/security-reviewer.md`: where a review of the run is saved and read
- `ORCHESTRATOR.md`: "What .orchestrator holds", the end report, "On the host and in the sandbox"
- `CONTRACTS.md`: C12, C20 and C24, their "Stated at" lines, and the lines of every entry that cite a moved line of
  a changed file
- `COMMANDS.md`: the refusals of `orchestrate` on the paths, what `runs` lists, the end report where it is described,
  and the section of `sandbox.sh`
- `SANDBOX.md`: "Running a unit", "Two implementations of one unit", the table of
  "What the sandbox defends against" and its list, and the entry of `.reviews/.gitignore` in "When something goes
  wrong"
- `changes/0180-a-run-sees-only-its-own-reviews-and-runs/record.md`: the log

## Tasks

- [x] Rename `statusTitle` to `ownDirectoryName` in `scripts/agentrite-orchestrate.mjs`, its import in
  `scripts/agentrite.mjs` and its uses in `tests/agentrite-orchestrate.test.mjs`, with its comment saying that it also
  names the run's directories of `.reviews` and `.orchestrator`, and change nothing else (R2)
- [x] In `tests/agentrite-orchestrate.test.mjs`, test `runOfDirectory`: `0081-export` gives the unit and no variant,
  `0081-export--opus` and `0081-export--gpt-6-1` the unit and the variant, and `null` for `export`, `0081-export--Opus`,
  `0081-export--` and `0081`. Test that it is the inverse of `ownDirectoryName` for both kinds of run. Replace the test
  of `runName` by one that a new run's directory is `.orchestrator/<own>/<instant>/` for a run on the unit's branch and
  on a variant's, and change the fixtures of the resume tests, around the use of `runName` in the helper that makes a
  run's directory, so that a variant's run is in `.orchestrator/<unit-directory>--<name>/` (R2)
- [x] In `tests/agentrite-orchestrate.test.mjs`, test that `--resume` on a variant's branch resumes the latest run of
  `.orchestrator/<unit-directory>--<name>/`, also when the unit's branch has a later run, and that it refuses, as a unit
  with no run, a variant whose runs are only of the form of before the change, `<instant>--<name>` under the unit's
  directory. Test that `endReport` names `.reviews/<unit-directory>--<name>/` for a run on a variant and
  `.reviews/<unit-directory>/` for one on the unit's branch, and that the refusal of a link at `.orchestrator/<own>`
  names the variant's directory (R2, R3)
- [x] In `tests/agentrite-runs.test.mjs`, change the test of `isRunDirectory` so that `<instant>--opus` is no run, and
  test that `readRuns` lists the runs of `.orchestrator/<unit-directory>/` without a variant and those of
  `.orchestrator/<unit-directory>--<name>/` with the variant and the unit, that the number of a unit filters both, that
  `directory` and `resumes` are under the own directory, that a directory such as `0081-export--Opus` or `export` is not
  listed, and that a run of before the change at `.orchestrator/<unit-directory>/<instant>--<name>/` is not listed (R3)
- [x] Add `runOfDirectory` and remove `runName` in `scripts/agentrite-orchestrate.mjs`, and give `endReport` the field
  `ownDirectory` for the line of the reviewer's findings (R2)
- [x] In `scripts/agentrite.mjs`, make `makeRunDirectory`, `checkOrchestratorPaths`, `prepareRun`, `prepareResume`,
  `latestRunName`, `runDirectoryNames`, `readRuns`, `listedRun`, `soundRun` and `runPrepared` work on the own directory
  as the approach says, and in `scripts/agentrite-runs.mjs` make `isRunDirectory` take an instant alone, remove
  `variantOfRun`, and make `parseRun`, `runFrom`, `faultyRun` and `namedBy` take the own directory's name, with their
  comments saying so (R2, R3)
- [x] In `tests/sandbox-unit-run.test.mjs`, with the stand-in Docker: change `unitRun` and the tests that name
  `--volume ${root}/.reviews:/work/.reviews` or `.orchestrator:/work/.orchestrator` so that a run of `task-0026-doc`
  mounts `${root}/.reviews/0026-doc:/work/.reviews/0026-doc` and
  `${root}/.orchestrator/0026-doc:/work/.orchestrator/0026-doc`
  alone. Test that a run of the branch `task-0026-doc--opus` mounts the two directories `0026-doc--opus` alone; that a
  run on a local branch named `topic` mounts neither, makes neither in the root or the clone, and says so on standard
  error before the stand-in is called; that with `.reviews/security-accepted.md` on the host the run also mounts it
  `:ro` at its path, and without it does not; that the four directories and the mount point of the list are made as
  the developer; that the clone is removed after the run, the empty mount point of the list taken out, and that a list
  the branch commits is left as it is; that a link at `$root/.reviews`, `$root/.reviews/<own>`,
  `$root/.orchestrator/<own>`, `$root/.orchestrator/.gitignore`, `$root/.reviews/security-accepted.md` and, in a
  resumed clone, `$clone/.reviews` refuses the start with 1 naming the path and starts no container (R4, R5)
- [x] In `tests/sandbox-unit-run.test.mjs`, test that the host's `.orchestrator/.gitignore` holds `*` alone after a
  unit run when the host had no `.orchestrator`, and when it held another line; and that a clone in which the agent
  wrote `.orchestrator/.gitignore` holding `*` and a run directory below `.orchestrator/0026-doc` mount point is still
  removed after the run (R11). Check that the existing tests of `--in-place`, `--workdir`, `--connect` and a
  sandbox-only project pass unchanged (R6)
- [x] In `tests/contracts.test.mjs`, add a test of C12: `process.md` names `.reviews/<unit-directory>--<name>/`,
  `own_directory_of_branch` of `container/unit-clone.sh`, run by bash, prints `0012-export-to-csv--opus` for
  `feature-0012-export-to-csv--opus` and `0012-export-to-csv` for the branch of each kind, and `ownDirectoryName` gives
  the same names (R1, R4)
- [x] In `tests/sandbox-variant.test.mjs`, add the end-to-end test of R8 with real containers: the host's `.reviews`
  and `.orchestrator` hold a file in the directories of the unit's branch, of each of the two variants and of another
  unit, `0099-other`, and `.reviews/security-accepted.md`. The run on `task-0026-doc` and on each variant, all three
  under way at once, each writes into the gate the recursive listing of `/work/.reviews` and of `/work/.orchestrator`
  and the content of every file it finds there, then writes a file in its own two directories, and waits for its
  release. While all three wait, the test checks that each run's file is on the host in its own directory, and that
  each listing holds its own directories with their files and the list of accepted risks, the clone's own
  `.reviews/.gitignore` where the branch has it, and nothing of the other runs or the other unit. Change
  `tests/sandbox-orchestrator-mount.test.mjs` to write in `/work/.orchestrator/0026-doc/` and read it at
  `.orchestrator/0026-doc/` on the host (R4, R8)
- [x] Add `own_directory_of_branch` to `container/unit-clone.sh`, with a comment that it reads the branch as
  `process.md` names it (R5)
- [x] In `container/sandbox.sh`, give `make_mount_point` its third argument and the refusal its wording, and make the
  block of a unit run do steps 1 to 5 of the approach. Rewrite the comment at the head, where it says what a unit run
  mounts, and the one above the block, and the comment in `container/compose.yml` (R4, R5, R6, R11)
- [x] In `process.md`, state the directory of a review of each kind of branch and drop `--<name>` from the file's name,
  in the paragraph of the frontmatter and the paragraph of the variants, as the approach says (R1, R7)
- [x] In `roles/reviewer.md`, `roles/review-merger.md`, `roles/implementer.md` and `extra-roles/security-reviewer.md`,
  say where the run's review is saved and read by the directory `process.md` gives for the branch, in place of
  `.reviews/<unit-directory>/`. Keep the examples of entries as they are, since they are on the unit's branch, and leave
  `roles/spec-reviewer.md` as it is (R7)
- [x] For each text of `process.md` and the role files that the unit rewords, find the commits that wrote it with
  `git log -S`, check the change against the requirements of their units, or the text of a commit with no unit, and log
  in `record.md` the units and commits checked (R7)
- [x] In `ORCHESTRATOR.md`, rewrite "What .orchestrator holds" for `.orchestrator/<unit-directory>/<run>/` and
  `.orchestrator/<unit-directory>--<name>/<run>/`, with `<run>` the instant alone, and the line of the end report on
  the reviewer's findings; in "On the host and in the sandbox", say that a unit run mounts only the run's own directory
  of `.orchestrator`, and that the wrapper makes the host's `.orchestrator/.gitignore` hold `*` (R7, R11)
- [x] In `COMMANDS.md`, change the refusals of `orchestrate` on `.orchestrator/<unit-directory>` to the run's own
  directory, what `runs` lists and the form of a run's directory, and in the section of `sandbox.sh` say what a unit
  run mounts of `.reviews` and `.orchestrator`, the message of R5 on a branch of another form, and the refusal of a
  link, with its status, 1 (R5, R7)
- [x] In `CONTRACTS.md`, change C12 to the directory of each kind of branch, with the wrapper as a reader that relies on
  the directory's name and the test of C12 as its guard; add the wrapper's `own_directory_of_branch` and
  `ownDirectoryName` to the readers and the code of C20; in C24 say that the wrapper mounts the list read-only and reads
  nothing of it; and correct every "Stated at" line that the unit moved (R7)
- [x] In `SANDBOX.md`, in "Running a unit", replace the bullets on the mounts of `.reviews` and `.orchestrator` by what
  a unit run mounts of each, the list of accepted risks read-only, the `.gitignore` of the host's `.orchestrator`, and
  what a run on a branch of another form gets. In "Two implementations of one unit", say that each run keeps its
  reviews and orchestrator runs in a directory of its own and sees no other's, in place of the two paragraphs on names.
  In the table of "What the sandbox defends against", give the rows of the run's own directories and the row of the
  list of accepted risks, read-only, and in its list what reaches the host. Rewrite the entry of `.reviews/.gitignore`
  in "When something goes wrong" to what is seen now: the clone's `.reviews` is the branch's own, so a branch that
  lacks `.reviews/.gitignore` shows the run's review files as untracked, and the recovery is to commit nothing of them
  and merge a branch that holds the file into the unit's branch. Log in `record.md` that the cases of the host's file
  seen over the clone's are taken out of the entry since they no longer occur (R7)

Review round 1, the merged review of a9428058:

- [x] Write the tests of what C2, C6 and C7 change: a resume of a directory that is not named as a unit's and has no
  run, the `.gitignore` of the clone's `.orchestrator` in a unit run, a link there, and the list's empty mount point
  that an earlier run left
- [x] Name the test context of the resume test in full, and speak of the old form in no test's data or title (C3, C8)
- [x] Move the shape of a variant's name into `container/unit-clone.sh` as `is_variant_name`, which the wrapper and
  `own_directory_of_branch` both use (C1), and wrap the two long lines of `scripts/agentrite.mjs` (C5)
- [x] Give `parseRun`, `runFrom` and `faultyRun` the unit and the variant as the boundary read them, in place of the own
  directory's name that they parsed again (C2)
- [x] Make the clone's `.orchestrator/.gitignore` hold `*` in a unit run (C6), and take the list's empty mount point out
  of the clone whenever the branch commits no list, whichever run made it, testing for a link before anything else
  (C4, C7)
- [x] Correct the documents: what the mounts separate (S1), which paths the wrapper and the command check and write
  (S2), the security reviewer's sentence on the mounted list (S3), the lines `CONTRACTS.md` cites (P1) and the list of
  files of this plan (P2)

Review round 2, the merged review of 62386f7a:

- [x] Write the test of what C9 changes: an empty file at the list's path that the command of a run with no list
  mounted left stays, and keeps the clone
- [x] Take the list's empty mount point out only after a run that mounted the list (C9)
- [x] Expect the clone's `.orchestrator/.gitignore` among what a run lists and reads in the test of R8 (S5)
- [x] Say in `ORCHESTRATOR.md` and `SANDBOX.md` which directories a unit run mounts, and claim nothing of what stands
  in them (S1)

## Verification

- [x] `npm test` passes in the sandbox, with the tests that need Docker skipped
- [ ] `npm test` passes on a host with Docker, among them the tests of `tests/sandbox-variant.test.mjs`,
  `tests/sandbox-orchestrator-mount.test.mjs` and `tests/sandbox-unit-run.test.mjs`. Where the implementer has no such
  host, its log entry says so, and the run on such a host is left for the human
- [x] `npm run check-changes` passes
- [x] `grep -rnE -- '--<name>\.md|Z--opus|<instant>--<name>' process.md roles extra-roles CONTRACTS.md SANDBOX.md
  ORCHESTRATOR.md COMMANDS.md` finds nothing, so no document names a review file or a run directory with the variant in
  it

## Commit Points

Before each commit, `npx agentrite wrap` is run on the Markdown files it holds.

- [x] `feature-0180 Rename statusTitle to ownDirectoryName`, the rename alone, with `npm test` passing
- [x] `feature-0180 Test where the orchestrator keeps a variant's runs`, the tests of
  `tests/agentrite-orchestrate.test.mjs`
  and `tests/agentrite-runs.test.mjs`, of which those of the new behavior fail
- [x] `feature-0180 Keep a variant's runs in a directory of its own`, the orchestrator and `runs`, with `npm test`
  passing
- [x] `feature-0180 Test that a unit run mounts only its own directories`, the tests of the wrapper, of C12 and of R8,
  of
  which those of the new behavior fail
- [x] `feature-0180 Mount only a run's own directories of .reviews and .orchestrator`, the wrapper and
  `process.md`, which the test of C12 reads, with `npm test` passing
- [x] `feature-0180 Document where a run's reviews and runs are`, the documents and their record entries
