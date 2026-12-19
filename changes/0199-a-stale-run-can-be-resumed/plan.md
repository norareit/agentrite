# 0199 A stale run of the orchestrator can be resumed

## Approach

`--stale` is an option of `orchestrate` beside `--resume`. A stale run is resumed by `prepareResume` of
`scripts/agentrite.mjs`, the path of every resume, which gains two branches: which state of the latest run it takes,
and how it finds the group a stale run was at. `orchestrate`, `runPrepared`, `runStep` and the files a run writes stay
as they are.

**Which state it takes.** `prepareResume` keeps its checks in their order: the settings, the options, the unit, the
branch, the paths, the record, the form of the files, the sessions. At the state of the run it asks a new pure function
of `scripts/agentrite-runs.mjs`, `resumeRefusal`, which holds every message on the state of the latest run, for a
resume with and without `--stale`, and gives `undefined` for a run the resume takes. The state is the one `runStateOf`
gives at `Date.now()`, so `agentrite runs` and the command judge by one rule. `checkRunBranch` and `checkRounds` follow
as today. The messages, each after `the latest run, <run>/, is <state>: <detail>` and a line break, with `<detail>` from
`detailOf` and `<unit>` the unit's directory name:

| State of the latest run     | `--resume`                                    | `--resume --stale`                              |
|-----------------------------|-----------------------------------------------|-------------------------------------------------|
| `running`                   | `RESUME_TAKES`, as today                      | `STALE_TAKES`                                   |
| `stale`, at a step          | `RESUME_TAKES`, a line break and `STALE_HINT` | taken                                           |
| `stale`, at no step         | `NO_STEP`                                     | `NO_STEP`                                       |
| `ended` with 3              | taken                                         | `ENDED_TAKES`, a line break and `WITHOUT_STALE` |
| `ended` with another status | `RESUME_TAKES`, as today                      | `ENDED_TAKES`                                   |

* `RESUME_TAKES`: the text it has today, moved from `agentrite.mjs`
* `STALE_TAKES`: `--resume --stale takes a stale run, and a run is stale once it has had no sign of life for 60 seconds`
* `STALE_HINT`: `npx agentrite orchestrate <unit> --resume --stale resumes it, once you have made sure that neither the
  command of that run nor the harness of a step of it still runs`, on one line
* `NO_STEP`: `It was at no step yet, so there is nothing of it to resume. Once its directory is removed, the run before
  it, when there is one, is the latest of the unit <unit> <which>`, on one line, with `<which>` `without a variant` or
  `on the variant <variant>`, the words `latestRunName` uses
* `ENDED_TAKES`: `--resume --stale takes a stale run, and this one has ended`
* `WITHOUT_STALE`: `npx agentrite orchestrate <unit> --resume, without --stale, resumes it`

A run whose `state.json` holds an end and no step stays refused before this, as today.

**A step outside a group.** A stale run at a step outside a group takes the path of today: `isAskAgain`,
`resumePosition` and `limitedRound`. `openedRound` gives `undefined` for it, since its `ended` is `null`, so `--rounds`
raises the limit and the step is rerun.

**A group.** A stale run is at a group when `at.place` is a number. Its `group` is `null`, so the numbers of the
group's steps come from a new pure function of `agentrite-runs.mjs`, `staleGroupNumbers(state, steps, names)`, with the
steps of the group and the names of the files in the run's directory. The steps of a group have consecutive numbers in
every run and every resume, so the number of one place gives them all:

* When `at` is no ask again, the first number is `at.number - at.place`
* When `at` is an ask again, the step it asked is the last entry of `state.steps` before it that is no ask again and
  has the role, harness and model of `steps[at.place]`, which no other step of the group has. The first number is that
  entry's number less `at.place`
* A run of 9.0.0 can be at an ask again in a group and hold no `steps`. Its first number is
  `at.number - steps.length - earlier`, where `earlier` counts the places before `at.place` that were asked again. It is
  the greatest number from 0 to `at.place` for which the group's numbers from that first number on hold no file of
  another role than that of their place, the one at `at.place` has a followed file and no outcome file, at least that
  many of the `at.place` first ones do too, and the first number is at least `at.item`, each item before having taken
  one. A step that failed has no outcome file and was not asked again, so there can be more such places than asks. The
  files of such a group can fit two counts, which no file of the run tells apart

The resume is `{ numbers, kept: new Map() }`, with every step of the group as a rerun for the opening line.
`orchestrate` then starts all of them at the same time under their numbers, each marked `rerun`, with the session
`state.sessions` holds for it, and numbers what follows from the number after the group's highest, as for any resume
at a group.

**The sentences.** `STALE_RESUMED` in `scripts/agentrite-outcome.mjs` holds the two sentences of R4 on one line.
`orchestrateCommand` gives `runPrepared` `parsed.prompt ?? STALE_RESUMED` as the `prompt` with `--stale`. Every step a
resume of a stale run starts with is a rerun, so no step of an opened round gets them.

**The tests** stay in the suite of the orchestrator. A stale run is made in two ways: one test kills the command with
`SIGKILL`, to show that what a crash leaves is taken, and the others turn a run the command wrote into a stale one by a
helper, `turnStale`. A heartbeat that is exactly 60 seconds old is a sign of life and the tests run at a clock of whole
minutes, so a resume of a stale run runs at least 2 minutes after the run it resumes.

## Files

- `scripts/agentrite-orchestrate.mjs`: `--stale` in `ORCHESTRATE_FORM`, `orchestrateUsage`, `ORCHESTRATE_OPTIONS` and
  `parseOrchestrateArgs`
- `scripts/agentrite-outcome.mjs`: `STALE_RESUMED`
- `scripts/agentrite-runs.mjs`: `resumeRefusal` with its texts, and `staleGroupNumbers`
- `scripts/agentrite.mjs`: `groupResumeOf` split, `staleGroupResumeOf`, `prepareResume`, `orchestrateCommand`, and
  `RESUME_TAKES` moved out
- `tests/agentrite-orchestrate-stale.test.mjs`: new, the end-to-end tests of this unit
- `tests/orchestrate-helpers.mjs`: `USAGE_FORM` and `turnStale`
- `tests/agentrite-stale-run.test.mjs`: new, the unit tests of `resumeRefusal`, `staleGroupNumbers` and `STALE_RESUMED`.
  They have a file of their own since an import that is missing until the code fails every test of its file
- `tests/agentrite-orchestrate-output.test.mjs`, `tests/agentrite-orchestrate-resume.test.mjs`,
  `tests/agentrite-init.test.mjs`, `tests/agentrite-run.test.mjs`: the tests below
- `ORCHESTRATOR.md`, `COMMANDS.md`, `SANDBOX.md`: the documents of R12

## Tasks

### The tests

- [x] `tests/orchestrate-helpers.mjs`: `USAGE_FORM` gives `[--resume [--stale] [--prompt <text>]]`. A new
  `turnStale(context, run, changes = {})` writes the `state.json` of `run` again with `ended` and `group` `null` and the
  keys of `changes` replaced, and its record by `writeRecord`, and leaves the `heartbeat` the run wrote. The two
  literal usages in `tests/agentrite-init.test.mjs` and `tests/agentrite-run.test.mjs` change alike (R9, R11)
- [x] `tests/agentrite-orchestrate-output.test.mjs`: `parseOrchestrateArgs` gives `stale` `false` without the option,
  in `PARSED`, and `true` for `--resume --stale`, also with `--prompt` and `--rounds`; `--stale` without `--resume`
  throws `--stale is taken only with --resume` and the usage, and `--stale=yes` throws `--stale takes no value`;
  `orchestrateUsage` describes `--stale` (R1, R9, R11)
- [x] `tests/agentrite-stale-run.test.mjs`: `STALE_RESUMED` is the text of R4, with no line break (R4, R11)
- [x] `tests/agentrite-stale-run.test.mjs`: `resumeRefusal` for each cell of the table, with and without a variant, the
  message in full, and `undefined` for the two runs that are taken (R8, R10, R11)
- [x] `tests/agentrite-stale-run.test.mjs`: `staleGroupNumbers` for a group of three whose first number is 4: `at` the
  first, and the last, of its steps; `at` an ask again of the second when the first was asked too, and when it was not;
  a
  `steps` that holds the same role, harness and model in an earlier round; a resume that kept the first step, so that
  `steps` does not hold it; and, with `steps` missing, an ask again of the third with none, one and both of the places
  before it asked, from the names of the files (R3, R11)
- [x] `tests/agentrite-orchestrate-stale.test.mjs`, a run killed: `started` runs a definition of one step whose harness
  `waits`, the test sends the command `SIGKILL` and ends the harness by its `pidOf`, `agentrite runs` two minutes later
  lists the run as `stale` at the step, and `--resume --stale` reruns the step, exits 0 and leaves the killed run's
  files as they were (R1, R2, R6, R11)
- [x] The same file, steps outside a group, each with the number, the round, the opening line and the `--resume` or
  `--session` of the harness checked (R1, R2, R4, R6, R11):
  - a stale run at the planner, outside a repeat, with no session held: a new session, and `STALE_RESUMED` in the
    prompt where the words of `--prompt` stand
  - a stale run at the implementer in round 2 of 3, its session held: the session is continued, the words of `--prompt`
    stand in the prompt and `STALE_RESUMED` does not, and the steps after it get neither
  - a stale run at an ask again: the step that was asked is rerun under its own number, as a rerun
  - a stale run at a step that had ended with an outcome: the step is rerun in its session
- [x] The same file, a group by `--definition`, of two reviewers and the review-merger (R3, R4, R11):
  - one step ended with an outcome and the other not: both are rerun under their numbers, the opening line names both,
    apart by `; `, both prompts hold `STALE_RESUMED`, the one that ended continues its session, the end report holds no
    `kept`, and the merger takes the number after the group
  - both had ended: both are rerun alike
  - both run at the same time: each `waits`, and both have written their `pidOf` before either ends
  - a stale run at the ask again of the second step: both are rerun under the numbers they had
  - a stale resume that had kept the first step: both are rerun
- [x] The same file, the rounds and the chain of resumes (R5, R6, R7, R11):
  - `--rounds` for the repeat of the step: the step is rerun in its round of the new count, the count is in `rounds` of
    `state.json`, and a later `--resume` keeps it. The same for a step in the last round, which is rerun and followed
    by a further round when its `until` does not hold
  - the new run has a directory of its own, whose `state.json` holds the stale run's name as `resumes`, its definition
    path, `overrides` and sessions, every file of the stale run's directory is as it was, and `agentrite runs` lists the
    stale run as `stale` below the new one
  - a run made with `--resume --stale` that stops with 3 is resumed with `--resume`, whose prompt holds `RESUMED`; and
    one turned stale is refused by `--resume` and resumed with `--resume --stale`
- [x] The same file, the refusals with `--resume --stale`, through `resumeRefused` run by the clock of minute 2, which
  takes the minute as a new last parameter with 1 as its default (R8, R11):
  - no run, a run on another variant alone, a unit that is `implemented`, `cancelled` or `draft`, `--definition`,
    `--role`, `orchestrator` `false`, a run of another branch, no record, a `state.json` changed after its record, a
    file that is not JSON, a session not of the form, and a `--rounds` not above the limit, each with the message a
    resume without `--stale` gives
  - a run with a sign of life 60 seconds old; a run that ended with 0, with 1 and with 3; and a stale run at no step
- [x] `tests/agentrite-orchestrate-resume.test.mjs`: the refusal of `--resume` for a stale run at a step ends with
  `STALE_HINT`, and one for a stale run at no step gives `NO_STEP`. The other messages stay as they are (R10, R11)
- [x] Commit point: the tests

### The code

- [x] `scripts/agentrite.mjs`, with no change of behavior: split out of `groupResumeOf` the function that gives the
  steps of the group at an item and index, and the one that gives the steps a `GroupResume` reruns for the opening
  line, since a stale run's group needs both. Move `RESUME_TAKES` and the message it ends to `resumeRefusal` of
  `scripts/agentrite-runs.mjs`, for a resume without `--stale`, with the texts of today (R3, R8)
- [x] Commit point: the refactoring
- [x] `scripts/agentrite-orchestrate.mjs`: `stale: { type: 'boolean' }` in `ORCHESTRATE_OPTIONS`, `stale` in what
  `parseOrchestrateArgs` gives, the refusal beside that of `--prompt`, the form, and the lines of the usage: that with
  `--resume` it resumes the latest run when that run is stale, rerunning the step it was at or every step of its group,
  and that the human has made sure first that nothing of that run still runs (R1, R9)
- [x] `scripts/agentrite-outcome.mjs`: `STALE_RESUMED`, beside `RESUMED` (R4)
- [x] `scripts/agentrite-runs.mjs`: `resumeRefusal` gives the table above, and `staleGroupNumbers` the numbers (R3, R8,
  R10)
- [x] `scripts/agentrite.mjs`: `prepareResume` takes `stale`, gives it to `resumeRefusal`, and takes the group of a
  stale run from `staleGroupResumeOf`, which calls `staleGroupNumbers`, in the place of `groupResumeOf`;
  `orchestrateCommand` gives the sentences; the comments of `prepareResume`, `orchestrateCommand`, `checkResumable` and
  `Prepared` say that a resume takes a run that stopped for the human or, with `--stale`, a stale one (R1 to R8)
- [x] Run `npm test`, and fix what fails
- [x] Commit point: the code

### The documents

- [x] `ORCHESTRATOR.md`, "How a run ends": the paragraph on the run a resume takes no longer says that a run that has
  not ended is not resumed. After the paragraphs on a resume at a group, a part on a stale run gives the command, the
  step it reruns also when that step had ended, the step that was asked for an ask again, every step of a group with no
  outcome kept, the sentences of R4 as they are sent, `--prompt` and `--rounds`, the directory left as it is, and that
  a run made this way is resumed with `--resume` after a stop and with `--resume --stale` once stale. It says what the
  human makes sure of first, that neither the command nor the harness of a step still runs, and how (R12):
  - on the host, `ps -axww -o pid,command` shows no `agentrite orchestrate` and no `agentrite run` of the unit, and no
    process of a step's harness that they started, which can run on without them. After a restart of the machine
    nothing of the run is left
  - for a unit run, `docker ps` lists no container of the run. One that is listed is stopped with `docker stop <name>`,
    which ends the command and every harness in it
- [x] `ORCHESTRATOR.md`, "What .orchestrator holds": the paragraph on what a stale run can be says that it is resumed
  with `--resume --stale` once the human has made sure of that, with a link to the part above, and that the stale run
  stays listed as `stale`. "On the host and in the sandbox" gives the two commands beside those of `--resume`. Search
  the document for `stale` and `--resume`, and keep every sentence true (R12)
- [x] `COMMANDS.md`: the row of the table at the top, the usage, the sentence on `--resume` and a row for `--stale` in
  "agentrite orchestrate"; the refusals on the state of the latest run, as the table above gives them, for `--resume`
  and for `--resume --stale`; that every other refusal of `--resume` holds with `--stale`; and `--stale` without
  `--resume` beside `--prompt` without it (R12)
- [x] `SANDBOX.md`, "When something goes wrong", the entry on a crash during a unit run: a run of the orchestrator that
  the crash cut off is stale in the kept clone, and
  `./sandbox.sh <unit> npx agentrite orchestrate <unit> --resume --stale --skip-permissions` resumes it, once
  `docker ps` lists no container of the run, with a link to the part of `ORCHESTRATOR.md`. What the entry says of
  `./sandbox.sh <unit> true` stays (R12)
- [x] Run `npx agentrite wrap` on the changed documents, and `npm test`
- [x] Commit point: the documents

### After the review

- [x] `tests/agentrite-stale-run.test.mjs`: the numbers of a group with a step that failed, and after a step of another
  role (R3, R11)
- [x] `scripts/agentrite-runs.mjs`: the count of the asks before, as above (R3, R6)
- [x] The same test file: the table of refusals with and without a variant (R8, R11)
- [x] `tests/agentrite-orchestrate-stale.test.mjs`: a run made with `--resume --stale` that turned stale, resumed with
  `--resume --stale` (R7, R11), and bindings named by harness
- [x] `tests/agentrite-orchestrate-resume.test.mjs`: the command exits 2 for `--stale` without `--resume` (R9, R11)
- [x] `tests/orchestrate-group-project.mjs`: the group's definition and repository, shared by the tests of the group and
  of the stale resume
- [x] The test file and `scripts/agentrite-runs.mjs` again: the step asked has no outcome, and the first number is at
  least the group's item (R3, R6)

## Verification

- [x] At the commit of the tests only the tests it adds or changes fail, at the commit of the refactoring the same
  ones, and `npm test` passes at the commit of the code and after it
- [x] `node scripts/agentrite.mjs orchestrate` prints the usage with `--stale`
- [x] `git grep -n "not resumed" ORCHESTRATOR.md COMMANDS.md SANDBOX.md` finds no sentence that says a stale run is not
  resumed
- [x] Every requirement R1 to R12 has a task above, and each case R11 lists has a test
- [x] `npm run check-changes` passes

## Commit Points

- [x] `feature-0199 Test the resume of a stale run`: the tests
- [x] `feature-0199 Split what a resume shares`: the refactoring, with no change of behavior
- [x] `feature-0199 Resume a stale run`: the code
- [x] `feature-0199 Document the resume of a stale run`: the documents
