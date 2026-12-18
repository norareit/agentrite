# 0196 Split the longest test files

## Approach

The record holds no numbered requirements. This plan numbers the items of its "What will be true" in their order, R1
to R6, and the items of its "How it is checked" C1 to C3:

* R1: each of the five files is divided by subject, along its sections, into files named
  `<old name>-<subject>.test.mjs`
* R2: the same tests by name and number, with the same assertions, none removed, skipped or shortened
* R3: what several new files need is in a module they share
* R4: the heartbeat test, the SIGKILL test and the pair of SIGTERM tests in a replaced run directory are in three files
* R5: the images of the tests of a project's `sandbox/Dockerfile` carry a label valued with the test process's own id,
  and a test prunes only the unnamed images of that value
* R6: the six places outside `changes/` name the files that now hold what they refer to
* C1, C2, C3: the comparison of the test names, the full suite and its times, the Docker checks on a host

The work moves tests and changes no assertion. Each original file is split in a commit of its own, so that every commit
leaves `npm test` whole. The one change of behavior, the label of R5, is a commit of its own before the split of
`tests/sandbox-project-dockerfile.test.mjs`, as the standards keep refactoring and behavior apart.

The rule for every helper, constant and import of an original file: one that a single new file uses moves into that
file, and one that two or more use moves into the shared module of the split, exported from there (R3). A helper is
never copied. A section's opening comment moves with its tests.

R2 forbids adding a test, so the label of R5 gets no test of its own: it is held by the ten runs of C3. This is the only
reading that works with R2, and the implementer logs it in one line of `record.md`.

The line numbers below are those of the files at `f6e3b353`, the head of the unit's branch when this plan was written.
They are where each section starts and ends, and the implementer checks them against the tree before cutting.

Measured here, with no Docker, by `node --test --test-reporter=tap`: `tests/agentrite-orchestrate.test.mjs` takes 85
seconds alone, of which its four slow tests take 44: the heartbeat 12, the SIGKILL 11, and the pair 10 each. Its
sections then take about 10 (2183 to 3372), 16 (3374 to 3542), 8 (3543 to 3956), 12 (3957 to 4340), 7 (4341 to 5084)
and 23 (5495 to 5956) seconds, and the others under 4.

### The split of `tests/agentrite-orchestrate.test.mjs`

Shared module: `tests/orchestrate-helpers.mjs`, beside the existing `tests/orchestrate-project.mjs`, which stays as it
is.

| New file | Lines at `f6e3b353` | Subject |
|---|---|---|
| `tests/agentrite-orchestrate-run.test.mjs` | 159 to 1471 | `orchestrate` with fake effects: definitions, repeats, ask again, sessions, positions, the end report, a step out of time |
| `tests/agentrite-orchestrate-output.test.mjs` | 1472 to 2182 | what is printed of a step, refused calls, harness errors, lines of a resume, the usage and the parsing of the arguments |
| `tests/agentrite-orchestrate-prompts.test.mjs` | 2183 to 3029 | the command: the prompts of the steps, the lines of requirement 14, the review-merger, the ask again, the refused calls in the end report |
| `tests/agentrite-orchestrate-checkout.test.mjs` | 3030 to 3373 | the refusals of a unit and a project, a draft unit, the branch and the variant of a run, R22 to R24 |
| `tests/agentrite-orchestrate-signals.test.mjs` | 3374 to 3542 | the process group of a step, the signals passed on, the time limit, with the SIGKILL test |
| `tests/agentrite-orchestrate-follow.test.mjs` | 3543 to 3956 | `--follow`, and the standard error of a step (unit 0141) |
| `tests/agentrite-orchestrate-files.test.mjs` | 3957 to 4340 | the files under `.orchestrator`: `createFile`, `writeWhole`, the heartbeat test, followed files |
| `tests/agentrite-orchestrate-resume.test.mjs` | 4341 to 5084 | `--resume` and its refusals |
| `tests/agentrite-orchestrate-harnesses.test.mjs` | 5085 to 5494, 6752 to the end | Codex, the relayed stream, Junie, Antigravity CLI, Copilot CLI, the sessions of other harnesses |
| `tests/agentrite-orchestrate-directory.test.mjs` | 5495 to 5956 | where `.orchestrator` is written, the SIGTERM pair, the records of runs, the form of a session, a harness's error by the command |
| `tests/agentrite-orchestrate-terminal.test.mjs` | 5957 to 6341 | the status of a run by OSC 7501 |
| `tests/agentrite-orchestrate-rounds.test.mjs` | 6342 to 6751 | `--rounds`, and a run kept from before repeats had names |

The three slow tests of R4 land in `-signals`, `-files` and `-directory`.

### The split of `tests/sandbox-wrapper.test.mjs`

Shared module: `tests/wrapper-project.mjs`, which takes `setUp`, `composeCalls`, `runCommand` and the other helpers of
lines 1 to 197 and 268 to 288 and 324 to 340 that two or more of the new files use. `tests/wrapper-fixture.mjs` stays
as it is but for R5.

| New file | Lines at `f6e3b353` | Subject |
|---|---|---|
| `tests/sandbox-wrapper-start.test.mjs` | 198 to 288, 868 to 981, 1866 to 1927 | the project root, Compose run from it, the old service `agent`, what is mounted at `/work`, the options, the mode, the whole run of 0097 R16 |
| `tests/sandbox-wrapper-versions.test.mjs` | 289 to 825 | the harness versions and when an image is built for them |
| `tests/sandbox-wrapper-mounts.test.mjs` | 826 to 867, 982 to 1111 | the status line, the harnesses' logs, a volume's source, the host's terminal |
| `tests/sandbox-wrapper-settings.test.mjs` | 1112 to 1300, 1554 to 1593 | the bell, `modelServer`, `cleanupPeriodDays` |
| `tests/sandbox-wrapper-host-files.test.mjs` | 1301 to 1553, 1594 to 1798 | the host's OpenCode configuration, the token files, the file of the number |
| `tests/sandbox-wrapper-image.test.mjs` | 1799 to 1865, 1928 to the end | the kit's version, the harnesses of the image and the allowlist, the build arguments, the harnesses with only a latest release |

### The split of `tests/sandbox-unit-run.test.mjs`

Shared module: `tests/unit-run-project.mjs`, which takes `setUp` and the helpers of lines 1 to 217 and those of later
sections that two or more new files use.

| New file | Lines at `f6e3b353` | Subject |
|---|---|---|
| `tests/sandbox-unit-run-branch.test.mjs` | 218 to 660 | the cutting of the unit's branch, the shim, what cuts nothing, a default branch that is not `master` |
| `tests/sandbox-unit-run-settings.test.mjs` | 661 to 798, 2715 to 2801 | what a run and `--connect` read of `agentrite.json` and the host's settings |
| `tests/sandbox-unit-run-clone.test.mjs` | 799 to 1260, 2536 to 2714 | the clone: the change check in it, the logs, a kept clone, a run's own directories, the mount point, `.gitignore`, the dependencies, the trace, the branches of a new clone |
| `tests/sandbox-unit-run-bring-back.test.mjs` | 1261 to 1484, 1710 to 1830, 2944 to the end | what is brought back after the container, and its refusals and its hook |
| `tests/sandbox-unit-run-signals.test.mjs` | 1485 to 1709 | the signals that end a run |
| `tests/sandbox-unit-run-connect.test.mjs` | 1831 to 2160 | `--connect`, the terminal, and its refusals |
| `tests/sandbox-unit-run-variants.test.mjs` | 2161 to 2535, 2802 to 2943 | `--variant`, and a variant's home |

### The split of `tests/sandbox-project-dockerfile.test.mjs`

Shared module: `tests/project-dockerfile-project.mjs`, which takes `setUp`, `docker`, `label`, `exists`, `holds`,
`digest`, `opening`, `adding`, `newVersionOf`, the two label names and `skip`, as two or more new files use them.

| New file | Lines at `f6e3b353` | Subject |
|---|---|---|
| `tests/sandbox-project-dockerfile-builds.test.mjs` | 149 to 298, 418 to the end | when the project's file is built, and the dev shim |
| `tests/sandbox-project-dockerfile-start.test.mjs` | 299 to 378 | the refusal of a project's file that changes how a container starts |
| `tests/sandbox-project-dockerfile-labels.test.mjs` | 379 to 417 | the labels a project's file sets, and a harness of the latest release |

### The split of `tests/sandbox-variant.test.mjs`

Shared module: `tests/variant-project.mjs`, which takes `waitForRun`, the project of lines 68 to 108 and the helpers of
lines 1 to 67 that two or more new files use.

| New file | Lines at `f6e3b353` | Subject |
|---|---|---|
| `tests/sandbox-variant-runs.test.mjs` | 109 to 245 | the runs of a unit side by side, and `--connect --variant` |
| `tests/sandbox-variant-directories.test.mjs` | 246 to 308 | each run's own `.reviews` and `.orchestrator` |
| `tests/sandbox-variant-homes.test.mjs` | 309 to 492 | where each run keeps its sessions, below the home |
| `tests/sandbox-variant-wait.test.mjs` | 493 to the end | `waitForRun` |

## Files

- `tests/wrapper-fixture.mjs`: the stand-in's label is valued with `process.pid`, and the filter of its unnamed images
  is exported
- `tests/sandbox-project-dockerfile.test.mjs`: prunes by that filter, then is split and removed
- `tests/agentrite-orchestrate.test.mjs`, `tests/sandbox-wrapper.test.mjs`, `tests/sandbox-unit-run.test.mjs`,
  `tests/sandbox-variant.test.mjs`: split and removed
- The new test files and the five shared modules named in the tables above
- `CONTRACTS.md`, line 381: names `tests/agentrite-orchestrate-prompts.test.mjs`
- `CONTRIBUTING.md`, line 576: names `tests/sandbox-wrapper-versions.test.mjs` and
  `tests/sandbox-project-dockerfile-labels.test.mjs`; line 585: names `tests/agentrite-orchestrate-harnesses.test.mjs`
- `tests/contracts.test.mjs`, line 833: reads `tests/agentrite-orchestrate-prompts.test.mjs`
- `container/sandbox.sh`, lines 161 and 940, and `tests/known-terminal.test.mjs`, line 100: name
  `tests/sandbox-unit-run-connect.test.mjs`
- The comment at line 869 of `tests/sandbox-wrapper.test.mjs`, which moves to `tests/sandbox-wrapper-start.test.mjs`:
  names `tests/sandbox-unit-run-clone.test.mjs`
- `changes/0196-split-the-longest-test-files/record.md`: the log, the times of C2 and the reading of R2

## Tasks

- [x] Before any change, run `node --test --test-reporter=tap` on the five files and write the sorted names of the
  tests it reports, with `# SKIP` stripped, to a file outside the repository, as the list of C1. Keep the count. (C1,
  R2)
- [x] Run `npm test` on the tree as it is and note its time, the number of CPUs and whether Docker was there. (C2)
- [x] In `tests/wrapper-fixture.mjs`, write the stand-in's `LABEL ${standInLabel}` with the value `process.pid` in
  place of `true`, export `standInFilter`, the string `label=<name>=<pid>`, and say in the comment above it that the
  value keeps the prune of one test process off the images of another. In
  `tests/sandbox-project-dockerfile.test.mjs`, prune by `--filter ${standInFilter}`. Log in `record.md` that the label
  gets no test of its own, since R2 allows none, and is held by the runs of C3. (R5)
- [x] Split `tests/sandbox-project-dockerfile.test.mjs` into its three files and `tests/project-dockerfile-project.mjs`,
  as its table says, and remove the original. (R1, R2, R3)
- [x] Split `tests/sandbox-variant.test.mjs` into its four files and `tests/variant-project.mjs`, as its table says,
  and remove the original. (R1, R2, R3)
- [x] Split `tests/sandbox-wrapper.test.mjs` into its six files and `tests/wrapper-project.mjs`, as its table says,
  and remove the original. Point the comment of what is mounted at `/work` at
  `tests/sandbox-unit-run-clone.test.mjs`, or, if after its split the tests of a unit run's mount of `/work` are in
  another `sandbox-unit-run-` file, at that one. (R1, R2, R3, R6)
- [x] Split `tests/sandbox-unit-run.test.mjs` into its seven files and `tests/unit-run-project.mjs`, as its table
  says, and remove the original. Point the comments of `container/sandbox.sh` and `tests/known-terminal.test.mjs` at
  `tests/sandbox-unit-run-connect.test.mjs`, which holds the test at line 1848 that reads the CMD and the call of a
  connect. (R1, R2, R3, R6)
- [x] Split `tests/agentrite-orchestrate.test.mjs` into its twelve files and `tests/orchestrate-helpers.mjs`, as its
  table says, and remove the original. Check that the heartbeat test, the SIGKILL test and the SIGTERM pair are in
  three files. Point `tests/contracts.test.mjs` and `CONTRACTS.md` at the file that holds the test of C25, and
  `CONTRIBUTING.md` at the files that hold the harness cases. (R1, R2, R3, R4, R6)
- [x] After each split, run each new file alone and note its time. Where a new file takes longer than 25 seconds,
  divide it further at the start of one of its sections, name each part for its subject, and log the change from the
  plan in `record.md`. (R1)
- [x] `grep -rn` the five old names outside `changes/`, `.git` and `node_modules`, and find none. (R6)
- [x] Wrap and check every changed line of Markdown and code at 120 characters, and run `npx agentrite wrap` on
  `CONTRACTS.md`, `CONTRIBUTING.md` and `record.md`. (R6)

## Verification

- [x] Run the names of C1 again over the new files, and compare the sorted list and its count with the one taken
  before: they are the same. Compare the sorted lines that hold `assert` in the five old files, at `f6e3b353`, with
  those of the new files and shared modules: they are the same. (C1, R2)
- [x] `npm test` passes, and its time here, the number of CPUs and the absence of Docker are recorded in `record.md`
  beside the time before. (C2)
- [x] `npm run check-changes` passes. (C2)
- [x] Where Docker is there, run the three `tests/sandbox-project-dockerfile-*.test.mjs` together ten times with no
  failure, and `npm test` with its tests of Docker, and record both. Where it is not, as in the sandbox, log in
  `record.md` that these checks are left to the host, and hand them over. (C3, R5)

## Commit Points

- [x] `task-0196 Value the stand-in's label with the test process`: the change of `tests/wrapper-fixture.mjs` and the
  prune, after the baseline of C1 and C2 is taken
- [x] `task-0196 Split the tests of a project's sandbox/Dockerfile`
- [x] `task-0196 Split the tests of variants`
- [x] `task-0196 Split the tests of the wrapper`
- [x] `task-0196 Split the tests of a unit run`, with the comments of `container/sandbox.sh` and
  `tests/known-terminal.test.mjs`
- [x] `task-0196 Split the tests of the orchestrator`, with `tests/contracts.test.mjs`, `CONTRACTS.md` and
  `CONTRIBUTING.md`
- [x] `task-0196 Record the times of the suite`, the record's entries of the checks
