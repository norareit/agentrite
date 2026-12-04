# 0127 Reviewers of a round at the same time: plan

## Approach

The work comes in six parts, each with a commit point where the tree is coherent: the command that writes an entry
(R1 to R7), the role's front matter (R8 to R10), the group in a definition (R11, R12), running a group and what a run
shows (R13 to R17, R22, R23), the check of the working tree and its warning (R18 to R21), and the resume of a group
(R24). The documents of each part are written in the part that changes what they describe, and R25 to R28 are closed
in the last part.

The command `log` is built first, since every later part, and every role of this unit's own run, writes its entries
with it once it exists. Until it does, the entries of this unit are written by hand.

Pure logic goes into modules that take data and return data, and the reading and writing of files and the running of
git stay in `scripts/agentrite.mjs`, as the standards ask and as the modules of `approve`, `cancel` and `complete` do
now:

* `scripts/agentrite-log.mjs`, new: the arguments of `log`, the entry it writes and its refusals
* `scripts/agentrite-record-lock.mjs`, new: the lock that `log`, `approve`, `cancel` and `complete` share
* `scripts/agentrite-tree-check.mjs`, new: the comparison of the working tree before and after a group, and the text
  and frame of a warning
* `scripts/agentrite-record.mjs`: the entry appended without a change of the status
* `scripts/agentrite-roles.mjs`: the front matter with `parallelizable`
* `scripts/agentrite-definition.mjs`: the group, its refusals, and the look-back of a merger over a group
* `scripts/agentrite-orchestrate.mjs`: the running of a group, its numbering, `until` over it, the end report and the
  resume position of a group
* `scripts/agentrite-outcome.mjs`: the words a step of a group is told, and the reading of a kept outcome
* `scripts/agentrite-runs.mjs`: the keys `state.json` gains, and `at` naming a step of a group
* `scripts/agentrite.mjs`: the `log` command, the lock in `approve`, `cancel` and `complete`, the effects of a group,
  the snapshot of the tree, the warnings, `state.json` and the preparation of a resume

### How `log` commits one entry alone (R3)

`git commit -- <record.md>` commits the working tree's `record.md`, other changes of it included, so `log` builds its
commit from a temporary index instead, as `git commit --only` does inside git:

1. Read the three versions of `record.md`: the commit's with `git cat-file blob HEAD:<path>`, the index's with
   `git cat-file blob :<path>` (stage 0), and the working tree's from the file. Each must exist and hold a `## Log`
   heading (R5), else refuse naming the version
2. Write a temporary index at `git rev-parse --git-path agentrite-log.index`, made with `GIT_INDEX_FILE` set to it and
   `git read-tree HEAD`, put into it the blob of the commit's version with the entry, by `git hash-object -w --stdin`
   and `git update-index --cacheinfo <mode>,<blob>,<path>`, and run `git commit --quiet --message <message>` with
   `GIT_INDEX_FILE` set to it, so that the repository's hooks and its signing settings hold as for `approve`
3. When the commit fails, remove the temporary index and refuse: nothing of the real index or the working tree was
   touched (R5). When it succeeds, put the index's version with the entry into the real index with
   `git update-index --cacheinfo`, keeping the mode the index held, then write the working tree's version with the
   entry, and remove the temporary index

Each version gets the entry by the same function, after the last entry of its own `## Log`, so a version that held
other entries or a staged change keeps them (R3). With `--no-commit` only the working tree's version is read and
written. Every path is passed after `--` or joined to its option, and the unit's path is that of a directory
`resolveUnit` found.

### The lock (R4)

The lock is a file at `git rev-parse --git-path agentrite-record.lock`, which is in the git directory of the working
tree, so that each working tree of a repository has its own, and which git ignores. It is taken by creating the file
with `O_CREAT | O_EXCL | O_WRONLY | O_NOFOLLOW`, holding the process id, and given back by removing it in a `finally`.
A call that finds it waits, trying again every 100 milliseconds with `Atomics.wait` on a `SharedArrayBuffer`, since the
four commands are synchronous, and after 60 seconds refuses with:
`waited 60 seconds for the lock <path>, which another call of log, approve, cancel or complete holds while it writes
record.md. When none of them runs, remove <path> and run the command again`. Each command takes the lock after its
refusals of the arguments and the branch, and reads `record.md` only once it holds the lock.

### The uncommitted change of a path (R18)

At the start of a group, and again when every step of it has ended, the command reads `HEAD` and the paths that
`git status --porcelain=v1 -z --untracked-files=all --no-renames` lists, which leaves out what git ignores. The
uncommitted change of a path is:

* for the unit's `record.md`, the lines `git diff --no-ext-diff --no-textconv --unified=0 HEAD -- <path>` gives,
  without its header and without the line numbers of its hunk headers, so that an entry that `log` added to both the
  commit and the working tree leaves the change of an earlier hand edit as it was
* for any other path, the blob `git hash-object --no-filters -- <path>` gives of the working tree's file with whether
  the file is executable for its owner, as git reads the mode, or `deleted`, and no status column, so that the
  staging of an edit that was there is no change of the tree. Its commit's version changes only by a commit, which is
  a difference of its own

The tree differs when `git rev-list <start>..HEAD` holds a commit whose `git diff-tree` names a file other than the
unit's `record.md`, a merge among them, or when a path's change at the end is not its change at the start, a path
listed once and not the other time among them. Outside a git repository there is no commit and no status to read, so
the check finds no difference and the group's `commit` in `state.json` is `null`.

### What `state.json` gains

* `running`: a list, with one item per step of the group that runs, each of the form of `at`, while a group runs,
  and empty otherwise. `at` names the step that started last, as now, so that `agentrite runs` goes on reading it
* `place` in `at` and in each item of `running`: the place of the step in its group, or `null` for a step outside
  one. A run from before it has none, which is read as `null`
* `warnings`: a list, with one item per warning, each `{ "steps": [<number>...], "commits": [...], "paths": [...] }`,
  `commits` as `<short hash> <subject>` and `paths` as the paths from the project root, at most 20 of the two together,
  and `more`, the count of those left out. Missing in a run from before it, and read as empty
* `group`: `null`, or for the last group the run ran, `{ "item", "round", "index", "commit", "steps" }`, where
  `commit` is the full hash of `HEAD` when the group started, or `null`, and `steps` holds one item per place of the
  group: `{ "number", "ran", "stop", "until", "outcome" }`, its number, whether this run ran it or kept it, the case
  that stopped the run or `null`, whether `until` held for it or `null` when it was not judged, and the text of its
  outcome block or `null`. A resume copies the item of each step it keeps, so that the numbers and kept outcomes of a
  group last through every resume (R24)

The record of the run vouches for `state.json` as it does now, so a kept outcome is read only from bytes the kit
wrote. A commit read from `state.json` is passed to git only when it matches `^[0-9a-f]{40}$|^[0-9a-f]{64}$`, by the
rule of `AGENTS.md` on what a unit run brings back.

## Tasks

### Part 1: writing an entry (R1 to R7)

- [x] Refactor: split `loggedRecord` of `scripts/agentrite-record.mjs` into `appendedEntry(record, entryLines)`, which
      puts the entry after the last entry of `## Log`, or after the heading when it holds none, and changes nothing
      else, and `loggedRecord`, which sets the status and calls it. The tests of `approve`, `cancel` and `complete`
      pass unchanged. Commit it alone, as a refactoring (R1)
- [x] Write the unit tests of `appendedEntry` in `tests/agentrite-record.test.mjs`: after the last entry, after the
      heading of an empty `## Log`, a blank line kept before `## Amendments`, CRLF kept, the front matter and
      `## Amendments` unchanged (R1)
- [x] Write `tests/agentrite-record-lock.test.mjs` for `scripts/agentrite-record-lock.mjs`, with the clock and the
      sleep given as arguments: the lock is taken when free and its file holds the process id; a held lock is waited
      for and taken once it is gone; a lock held 60 seconds gives the refusal that names the path and what to do, and
      leaves the file; a symbolic link at the path is not followed; the release removes the file (R4)
- [x] Write `scripts/agentrite-record-lock.mjs`: `takeLock(path, { waitMilliseconds, now, sleep })` returning the
      release, and the default of 60 000 milliseconds (R4)
- [x] Write the unit tests of `scripts/agentrite-log.mjs` in `tests/agentrite-log.test.mjs`: `parseLogArgs` takes the
      unit, `--author`, `--role`, `--text` and one of `--message` and `--no-commit`, each also as `--name=value`, and
      refuses with the form, for exit 2, a missing unit, a word after it, `--`, an option it does not take, one given
      twice, a missing `--author` or `--text`, both or neither of `--message` and `--no-commit`, and a value that is
      empty or holds a line break, and an `--author` that holds `]`; `logEntry` gives
      `- <instant> [<author>] as the <role>, on the variant `<name>`, <text>`, leaving out each part not given, wrapped
      by `wrappedEntry`; `logRefusal` gives the refusal of a frozen unit, naming the status and saying that an entry
      of a frozen unit is an amendment, written by hand under `## Amendments`; the message of the commit is the
      prefix of the unit's commits, a space and the subject (R1, R2, R5)
- [x] Write `scripts/agentrite-log.mjs` with `LOG_FORM`, `parseLogArgs`, `logEntry`, `logRefusal` and `logMessage`
      (R1, R2, R5)
- [x] Write the tests of the command, in `tests/agentrite-log.test.mjs`, on a git repository made as
      `tests/record-command.mjs` makes them: the entry and its commit with `--message`, the commit holding
      `record.md` alone; the entry with no role, with a role, on a variant's branch and on the unit's branch; the first
      entry of an empty `## Log`; `--no-commit` writing the working tree alone and committing nothing; with
      `--message`, a staged change of `record.md` stays staged and out of the commit, an unstaged one stays unstaged
      and out of the commit, another staged file stays staged and out of the commit, and each version gains the
      entry; each refusal of R5, writing nothing and committing nothing, a version without `## Log` or without
      `record.md` named; a commit refused by a `commit-msg` hook leaves `record.md` and the index as they were; a
      `--role` the project does not name; five calls started at once each commit their entry, and `record.md` holds
      all five in the order of their commits (R1 to R5)
- [x] Add the command `log` to `scripts/agentrite.mjs` and to `COMMANDS`: the settings, the branch and its variant by
      `variantOf`, the unit by `resolveUnit`, the lock, the three versions, the commit as "How `log` commits one entry
      alone" gives, and the line it prints, `changes/<directory>/record.md: logged on <branch>, in <hash> <message>`
      with `--message` and `changes/<directory>/record.md: logged on <branch>, not committed` with `--no-commit`
      (R1 to R5)
- [x] Write the tests that `approve`, `cancel` and `complete` wait for a held lock and go on once it is removed, and
      read `record.md` as the call before them left it, in `tests/agentrite-approve.test.mjs`,
      `tests/agentrite-cancel.test.mjs` and `tests/agentrite-complete.test.mjs` (R4)
- [x] Have `approve`, `cancel` and `complete` take the lock before they read `record.md`, and give it back however they
      end (R4)
- [x] Commit: `feature-0127 Write an entry of the log with a command`
- [x] Find with `git log -S` the commits that wrote each text this part rewords in `process.md`, the role files and
      the template, and check the change against the requirements of their units, as "The length of the kit's
      instructions" of `AGENTS.md` asks. Log the units and commits checked in `record.md` (R6, R7)
- [x] In `process.md`, under the form of an entry: every entry of `## Log` is written with
      `npx agentrite log <unit> --author <author> [--role <role>] --text <text>`, with `--message <subject>` to commit
      it alone or `--no-commit` to commit it with other changes, by an agent and by the human alike, but for those
      `approve`, `cancel` and `complete` write; the command adds the instant, who made it, the role and the
      variant's phrase. What it says of an entry of `## Amendments` stays, and they are written by hand (R6)
- [x] In `roles/reviewer.md`, `roles/review-merger.md`, `extra-roles/security-reviewer.md` and
      `extra-roles/spec-reviewer.md`: remove the instruction to append the entry by hand, the check of
      `git status --porcelain` before it, `git commit --only`, and the instruction to write the variant's phrase,
      and keep the form of the text, the subject of the commit and what each says of an entry of `## Amendments`. In
      `roles/implementer.md`, remove "by hand" from the entry of a proposed decline, and "After the variant's phrase on
      a variant's branch" from both forms, keeping their text. In the examples of entries, keep the variant's phrase
      where an example shows a variant's entry, since that is what the command writes. Check `roles/specifier.md` and
      `roles/planner.md` for the same and change what holds (R7)
- [x] Remove the two entries of `## Log` from `templates/changes/record.md`, leaving the heading and a blank line before
      `## Amendments`, and run the tests that read the templates (R7)
- [x] Write the tests in `tests/process-rules.test.mjs`: `process.md` names `npx agentrite log`; no file of `roles/`
      or `extra-roles/` holds `git commit --only`, `git status --porcelain` or "by hand" about an entry of `## Log`;
      `## Log` of `templates/changes/record.md` holds no entry (R6, R7)
- [x] `COMMANDS.md`: the row of `log` in the table at the top and its section, with every argument, its refusals, the
      lock, what it prints and its exit statuses by "Exit statuses"; the sections and rows of `approve`, `cancel` and
      `complete` say that they wait for the lock and refuse after 60 seconds (R25)
- [x] Commit: `feature-0127 Have every entry of the log written with the command`

### Part 2: the role's front matter (R8 to R10)

- [x] Write the tests in `tests/agentrite-roles.test.mjs`: the front matter takes, after the description of either
      form, a line `parallelizable: true` or `parallelizable: false`; a role without it is not parallelizable;
      `readRoles` refuses another value, naming the file and the two values it takes; a line before the description,
      or any other line, is refused as now (R8)
- [x] Replace `parseRoleDescription` with `parseRoleFrontMatter`, which gives the description and whether the role is
      parallelizable, or the fault; give `Role` the key `parallelizable`; update the callers in `scripts/agentrite.mjs`
      and `scripts/agentrite-harness.mjs`. The wrappers are written from the description alone and do not change (R8)
- [x] Add `parallelizable: true` to `roles/reviewer.md` and `parallelizable: false` to `roles/specifier.md`,
      `roles/planner.md`, `roles/implementer.md` and `roles/review-merger.md`, each after its description, and none to
      `extra-roles/spec-reviewer.md` and `extra-roles/security-reviewer.md`, by the decision in `spec.md` on the
      extra roles, which task 0131 reverses; write the test that each holds the value R10 gives, and that the extra
      roles hold none; run `npx agentrite refresh` and check that no wrapper of `.claude/`, `.opencode/` or
      `.codex/` changed
      (R9, R10)
- [x] "Replacing a role or the standards" of `SETUP.md`: the line, what a role says by `parallelizable: true`, that a
      role without it is not run in a group, and the refusal of another value (R27)
- [x] Commit: `feature-0127 Let a role say that it runs beside other steps`

### Part 3: the group in a definition (R11, R12)

- [x] Write the tests in `tests/agentrite-definition.test.mjs`: a group of two or more steps is taken in `steps` of
      the definition and of a repeat, its steps of different roles; refused, before anything runs and naming the path
      of the fault, are a group of fewer than two steps, a group holding a repeat or a group, a key other than
      `parallel` beside it or other than `steps` in it, a step whose role is not parallelizable (naming the step's
      `role` and the role file and saying that its front matter holds no `parallelizable: true`), two steps of the
      same role, harness and model (naming both and saying that they would share one session), a group of two or
      more reviewer steps not directly followed by a step of the review-merger (naming the group and saying that its
      reviewers need a review-merger directly after it), and a merged reviewer step of a group or before it that
      holds `stopWhen`; a merger directly after a group with a reviewer is taken; `mergedReviewerSteps` counts a
      group as its reviewer steps and goes on past it to a reviewer step before it, and stops at a group with no
      reviewer and at a step of another role; a group with one reviewer beside steps of other roles needs no merger;
      a group read without the project's roles, as `agentrite runs` reads a kept definition, is not judged by its
      roles' front matter (R11, R12)
- [x] Extend `scripts/agentrite-definition.mjs`: the types `Group` and `Item`, `PLACES` for `parallel` and its object,
      `parseGroup`, the checks above, and a `Names` member `roleOf(role)` that gives the path of the role's file and
      whether it is parallelizable, called only for the steps of a group, so that a run without a group reads no
      role file it did not read before. `mergedReviewerSteps` gives the steps it finds, of the list and of its groups
      (R11, R12)
- [x] Give `roleOf` in `readDefinition` and in `prepareResume` of `scripts/agentrite.mjs`, from `roles` of
      `agentrite.json` and the role file's front matter, and have `stepNamedBy` of `scripts/agentrite-runs.mjs` find
      a step of a group by the `place` of `at` (R12)
- [x] Write the test that a run refuses a definition with a group of a role that is not parallelizable, exits 1 and
      makes no `.orchestrator`, in `tests/agentrite-orchestrate.test.mjs` (R12)
- [x] "The definition" of `ORCHESTRATOR.md`: the group, its rules and refusals, the look-back of the merger over a
      group, and the definition that runs two reviewers in a group followed by the review-merger (R26)
- [x] Commit: `feature-0127 Take a group of steps in a definition`

### Part 4: running a group (R13 to R17, R22, R23)

- [x] Refactor: move the project helper of the end-to-end tests of the orchestrator, its fake harness among it, out
      of `tests/agentrite-orchestrate.test.mjs` into `tests/orchestrate-project.mjs`, unchanged, so that the tests of
      groups go into `tests/agentrite-orchestrate-group.test.mjs`. Commit it alone, as a refactoring
- [x] Make the call count of the fake harness safe when two harnesses start at once, by taking each number with
      `mkdir "$FAKE_DIR/slot-$count"`, which only one process can make, and run the suites
- [x] Write the unit tests of `orchestrate` with a group in `tests/agentrite-orchestrate-group.test.mjs`, with
      effects whose `run` settles when the test says: the steps of a group start before any of them ends, each
      numbered in the order of the group; the item after the group starts once all have ended; an ask again of a
      step of the group runs once every step has ended, in the order of the group, numbered after the group; a step
      that stops the run lets the others end and their asks again run, and nothing after the group runs; the steps
      are judged in the order of the group and the first that stops the run is the one that stopped it;
      `stopWhen` of a step of a group whose review is not merged stops the run; `until` after a group as the last
      item of a round holds only when it holds for every step of it, and a repeat that runs out after a group names
      every step whose outcome kept it from holding; a reviewer of a group that a merger merges is marked merged; a
      step of a group is marked as in a group (R13 to R17)
- [x] Change `orchestrate` in `scripts/agentrite-orchestrate.mjs`: numbers taken from a counter when a step starts
      rather than from the count of steps that ran; `runGroup`, which starts the steps of the group together, waits
      for all, calls `groupEnded` of the effects with them before any ask again, runs the asks again in order and
      judges the steps in order; `runRepeat` taking an item that is a group; `Planned` gaining `grouped` and `place`;
      `End` of a stop gaining `stoppers`, every step of the group that stops the run, and that of a repeat that ran
      out `unheld`, every step whose outcome kept `until` from holding; `unfixed` holding each step of a group whose
      findings are left open; `numberWidth` counting every step of a group and an ask again of each (R13 to R17)
- [x] Add to `scripts/agentrite-outcome.mjs` the words every step of a group is told after its own prompt: that other
      steps run at the same time in the same working tree, and that it changes no file that git tracks and commits
      nothing, except for the commits of entries of `record.md` that `npx agentrite log` makes; and give them in
      `runStep` of `scripts/agentrite.mjs` to a step with `grouped`, before the words of a merged review (R14)
- [x] Write the unit tests of the output in `tests/agentrite-orchestrate-group.test.mjs`: while a group runs, the
      lines of its steps name their numbers as now, and with `--follow` every message and call of a step of the group
      is printed after `step <number> ` and its time, and that of a step outside a group as now; the end report lists
      every step of the group in the order of the numbers; a stop by a step of a group gives, in place of those of
      the step that ran last, the summary, the questions, the proposed declines and the blocking findings still open
      of every step that stops the run, each after a line `Step <number>:`; a repeat that ran out after a group gives
      the blocking findings still open of every step whose outcome kept `until` from holding, each after the same
      line; the end line names the first step that stopped the run (R22, R23)
- [x] Change `followedText`, `followPrinter`, `framedOutput`, `ranTable`, `endLine` and `endReport` as the tests say,
      the framing of a step's lines unchanged, each started and ended line of a step of a group in a frame of its own
      with `--follow` (R22, R23)
- [x] Change `runPrepared` in `scripts/agentrite.mjs`: a set of the running steps in place of the one `running`, so
      that a signal and a failure of the run's directory reach every step that runs; `running` and `place` written in
      `state.json` as each step starts and ends; the response and error paths of each step kept by its number for the
      end report; and accept `running` and `place` in `scripts/agentrite-runs.mjs`, missing in an older run (R13,
      R22, R23)
- [x] Write the end-to-end tests in `tests/agentrite-orchestrate-group.test.mjs`, with the fake harness and `wait-`
      files that make the first step of a group outlast the second: both steps start before either ends, and the
      followed files of both are written; `state.json` holds both in `running` while they run and none after; the end
      report lists both; a signal sent to the command ends both steps; a step that runs past its time limit is ended
      while the other ends on its own (R13, R22, R23)
- [x] Commit: `feature-0127 Run the steps of a group at the same time`

### Part 5: the check of the working tree (R18 to R21)

- [x] Write the unit tests of `scripts/agentrite-tree-check.mjs` in `tests/agentrite-tree-check.test.mjs`: no
      difference for the same snapshots, for a commit that changes the unit's `record.md` alone, and for a path
      changed before the group and left as it was; a difference for a commit that changes another file, for a merge,
      for a path changed, added, removed or made untracked since, and for the record's own change changed by hand;
      the record's change read without line numbers, so that an entry committed by `log` beside an earlier hand
      edit is no difference; the warning names the steps by number and role, says that their roles are
      parallelizable and the working tree changed while they ran, and gives at most 20 commits and paths together
      with how many more there are; the frame is an opening rule `!!!! agentrite warning ` followed by `!` up to 80
      characters, the warning, and a closing rule of 80 `!`, all in bold yellow, `\x1b[1;33m` to `\x1b[0m`, for a
      terminal and plain for a pipe (R18 to R20)
- [x] Write `scripts/agentrite-tree-check.mjs`: `treeDifference(start, end, recordPath)`, `warningText` and
      `warningFrame` (R18 to R20)
- [x] In `scripts/agentrite.mjs`, read the snapshot as "The uncommitted change of a path" gives when a group starts
      and when every step of it has ended, by `groupStarted` and `groupEnded` of the effects, print a warning when
      the check finds one, on standard output with `--follow` and without, in its frame and with the color when
      standard output is a terminal, add it to `warnings` of `state.json`, and print every warning again after the
      end report, in the order found. A warning changes no exit status, no outcome and no stop (R18 to R21)
- [x] Accept `warnings` in `scripts/agentrite-runs.mjs`, read as empty in a run from before it; a resume starts with an
      empty list (R21)
- [x] Write the end-to-end tests in `tests/agentrite-orchestrate-group.test.mjs`, on a git repository, with `before-`
      files of the fake harness that change the tree: a step that commits an entry with `log` gives no warning; a step
      that edits a tracked file gives the warning while the run goes on and exits as it would, again after the end
      report, and in `state.json`; a step that commits a file other than `record.md` gives it naming the commit; a
      file written under `.reviews`, which is ignored, gives none; a path changed before the run and left as it was
      gives none; on a pipe the frame is plain (R18 to R21)
- [x] Commit: `feature-0127 Warn when a group changed the working tree`

### Part 6: the resume of a group (R24)

- [x] Write the unit tests of the resume position of a group in `tests/agentrite-orchestrate-group.test.mjs`: after a
      stop by a step of a group, the steps that stopped the run are rerun under their numbers and the others kept;
      after a repeat that ran out after a group, the steps whose outcome kept `until` from holding are rerun; when the
      tree outside the unit's directory under `changes/` changed since the group's commit, or the commit is `null`,
      not of the form, or not found, every step is rerun; a kept step runs nothing, stands with its kept outcome in
      the judging of the group and in `until`, and is listed by its number as kept; the asks again of the rerun steps
      and the steps after the group are numbered after the highest number of the group; every rerun step is marked a
      rerun and given the words of `--prompt`; a resume of a resume keeps the numbers of the group (R24)
- [x] Extend `resumePosition` and `orchestrate` in `scripts/agentrite-orchestrate.mjs` with the group of a position:
      its numbers by place, its kept outcomes and the places to rerun; give a kept step a `Ran` with `kept` set and
      its outcome read from its kept text; `ranTable` shows a kept step with `kept` in place of its duration (R24)
- [x] Add to `scripts/agentrite-outcome.mjs` the reading of the text of an outcome block alone, which `readOutcome`
      uses, so that a kept outcome is judged as a new one is (R24)
- [x] Write `group` in `state.json` from `runPrepared`, and accept it in `scripts/agentrite-runs.mjs`; in
      `prepareResume`, read it, check the form of its commit, compare the tree of that commit with that of `HEAD`
      outside `changes/<unit>/` by `git diff-tree` with `filesOutside`, and choose the steps to rerun; the opening
      line names every step the resume reruns, by its head, apart by `; ` (R24)
- [x] Write the end-to-end tests in `tests/agentrite-orchestrate-group.test.mjs`: a run stopped by one step of a group
      of two is resumed, the stopping step rerun under its number with the words of `--prompt` and the other kept,
      and the merger after the group runs; a commit outside the unit's directory before the resume reruns both; a
      resume that stops again at the group is resumed in turn with the same numbers; a repeat that ran out after a
      group reruns the steps whose outcome kept `until` from holding (R24)
- [x] "How a run ends" and "What .orchestrator holds" of `ORCHESTRATOR.md`: what R13 to R24 say, the warning and its
      frame, `running`, `place`, `warnings` and `group` of `state.json`, and the numbering and the kept steps of a
      resume of a group (R26)
- [x] `COMMANDS.md`: the row of `--prompt` of `orchestrate` and its section say that the words go to every step a
      resume reruns; the row of `orchestrate` in the table at the top is true of a group (R25)
- [x] Commit: `feature-0127 Resume a run stopped at a group`

### Closing

- [x] "With several reviewers" of `WORKFLOWS.md`: the reviewers of a round in a group followed by the review-merger,
      and that they run at the same time; run `tests/workflows-document.test.mjs` (R28)
- [x] Read the parts of `README.md` that the map of the documents and the diagrams cover, and `diagrams/`; change a
      diagram, and generate its SVG with `npm run diagrams`, only when it shows steps running one at a time (R26)
- [x] Check that every requirement R1 to R28 holds against the tree, each by its tests or its document
- [x] Run `npm test` on the final tree, check that every changed line is at most 120 characters, commit, run
      `npm run check-changes`, and log in `record.md` what each reported
- [x] Commit: `feature-0127 Record the final suites`
