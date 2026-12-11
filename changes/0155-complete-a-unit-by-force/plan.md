# 0155 Set a unit to implemented by force

## Approach

`complete` lives in two files. `scripts/agentrite-complete.mjs` holds its pure parts: the form, the parsing of the
arguments, the refusals and the texts it writes. `scripts/agentrite.mjs` holds its entry point, `complete`, and
`completeUnit`, which reads the record and runs the checks in the order `COMMANDS.md` lists them, under the lock of the
records.

The parsing gains one boolean option. `COMPLETE_OPTIONS` becomes `{ force: { type: 'boolean' } }`, so that `optionError`
of `scripts/agentrite-run.mjs` refuses `--force=<value>` with `--force takes no value` and any other option as unknown.
`tokensError` refuses a second `--force` with `--force was given twice`, as `tokensError` of
`scripts/agentrite-cancel.mjs` does for its options. `parseCompleteArgs` returns `{ unit, force }`, with `force` true
when `--force` was given, before or after `<unit>` (R7). `COMPLETE_FORM` becomes
`usage: agentrite complete <unit> [--force]`, which the usage of every command lists too.

The entry of `--force` is written by a new pure function, `forcedCompletionEntry(instant, branch)`, which gives on one
line, given here wrapped as `wrappedEntry` wraps it:

```text
- <instant> [human] set the unit to implemented by force on `<branch>`, without the checks of the review. The status
  is `implemented`
```

It is wrapped at `wrapWidth` by `wrappedEntry`, as the entry without `--force` is (R4).

`complete` passes `force` on. With it, the text that `branchCommittedOn` puts after `no branch is checked out, and`
and after `is in no git repository, and` is `a unit is set to implemented by force on the branch checked out`, and
without it `a unit is set to implemented on its branch`, as today (R10, R6).

`completeUnit` is split into the steps it orchestrates, so that the path of `--force` and the path without it share
every check but those `--force` skips, in the order they run today:

1. It reads the record and its fields, as today
2. Without `--force` only, it reads the run of the branch, refusing with `branchRefusal` a branch that is neither the
   unit's nor a variant's (R1, R6)
3. A new function `checkWorkDone(root, { prefix, directory, kind, status })` refuses by `statusRefusal`, then by
   `planRefusal`, then by `checkCommitted` and then by `checkChangeDocuments`, the four checks `--force` keeps (R2)
4. Without `--force` only, a new function `reviewedCommit(root, { prefix, directory, text, variant })` runs
   `lastReview`, `checkReviewedCommits` and `decisionsRefusal` as `completeUnit` runs them today, and returns the
   commit the last review names (R1, R6)
5. The entry is `forcedCompletionEntry(instant, branch)` with `--force` and `completionEntry(instant, commit)` without
   it, and the record is written and committed by `commitRecordAlone` with `completionMessage`, and the line of
   success printed by `completedLine`, the same calls for both (R3, R5)

The lock of the records, `agentrite.json`, the directory of the unit and the fields of the record are read as today
for both paths, so their refusals hold with `--force` unchanged (R2).

In `tests/agentrite-complete.test.mjs`, the command is run with `--force` by `runIn(given, [UNIT, '--force'])`. A unit
on the default branch is made by the existing `fixture`, then `git checkout master` and
`git merge --ff-only <the unit's branch>`, so that `master` holds the unit `in-progress` with its work and no review.

`CONTRACTS.md` gives line numbers of `scripts/agentrite-complete.mjs` and `scripts/agentrite.mjs` under "Stated at".
The change moves some of them, and the task on `CONTRACTS.md` corrects every one that moved, whichever contract gives
it.

## Files

- `scripts/agentrite-complete.mjs`: `COMPLETE_FORM`, `COMPLETE_OPTIONS`, `parseCompleteArgs` and `tokensError` for
  `--force`, and `forcedCompletionEntry`
- `scripts/agentrite.mjs`: `complete`, `completeUnit` split into `checkWorkDone` and `reviewedCommit`, and their
  documentation comments, which say what `--force` skips
- `tests/agentrite-complete.test.mjs`: the parsing, the entry, and the command with `--force`
- `tests/agentrite-init.test.mjs` and `tests/agentrite-run.test.mjs`: the line of `complete` in the usage of every
  command
- `COMMANDS.md`: the row of `complete` in the table at the top, and the section `agentrite complete`
- `CONTRACTS.md`: C20 and C21, and every line number of the two scripts that moved

## Tasks

- [x] In `tests/agentrite-complete.test.mjs`, test the parsing (R7):
    - `parseCompleteArgs(['0117'])` gives `{ unit: '0117', force: false }`, and the existing case of `changes/0117-x/`
      gives `force: false` too
    - `['0117', '--force']` and `['--force', '0117']` each give `{ unit: '0117', force: true }`
    - in the list of refusals of `parseCompleteArgs`, add `['0117', '--force', '--force']` with
      `--force was given twice`, `['--force', '0117', '--force']` with the same line, and `['0117', '--force=yes']`
      with `--force takes no value`. Keep `['0117', '--json']` with `unknown option: --json`, and add
      `['0117', '--force', '--json']` with `unknown option: --json`
    - in the list of the command's exits with 2, replace `[['0010', '--force'], 'unknown option: --force']` by
      `[['0010', '--json'], 'unknown option: --json']`, and add `[['0010', '--force', '--force'], '--force was given
      twice']`
- [x] In `tests/agentrite-complete.test.mjs`, test `forcedCompletionEntry('2026-12-10T16:07:42Z', 'master')`: it equals
  the line of the example of R4 on one line, ``- 2026-12-10T16:07:42Z [human] set the unit to implemented by force on
  `master`, without the checks of the review. The status is `implemented` `` (R4)
- [x] In `tests/agentrite-complete.test.mjs`, add a helper `assertForcedCompleted(given, before, result, branch)`
  beside `assertCompleted`, which asserts what `assertCompleted` asserts but with the entry of `--force`: exit 0, no
  standard error, the line of success naming `branch` and the commit, the status line alone changed to `implemented`,
  one entry after the last of the log matching `- <instant> [human] set the unit to implemented by force on
  \`<branch>\`, without the checks of the review. The status is \`implemented\``, one commit that changes
  `changes/0010-a-feature/record.md` alone with the message `feature-0010 Set the unit to implemented`, or
  `bugfix-0010` for a bug, and a clean working tree (R3, R4, R5)
- [x] In `tests/agentrite-complete.test.mjs`, add tests of the command with `--force` (R1, R3, R4, R5, R9):
    - a feature with no review in its log, on `master` made as "Approach" says, is set to `implemented` with
      `[UNIT, '--force']`, and the entry names `master`
    - the same with `['--force', UNIT]`
    - a feature on its branch whose last review lists `` `S1` `` as blocking still open is set to `implemented`, and the
      entry names the unit's branch
    - a feature on its branch with a proposed decline that has no decision, and a code commit after its last review,
      is set to `implemented`
    - a bug with no `plan.md` on `master` is set to `implemented`, its commit's message opening with `bugfix-0010`
    - on a branch whose name makes the entry longer than 120 characters, as
      `feature-0010-a-feature-on-a-branch-whose-name-is-long`, the entry is wrapped within 120 characters and passes
      `assertWrapCheckPasses`, as the test
      `complete wraps the entry within 120 characters for a commit of 40 characters` checks its entry
    - when a hook refuses the commit, the record is put back and the command exits 1, as the test
      `complete puts the record back and exits 1 when a hook refuses the commit` checks without `--force`
- [x] In `tests/agentrite-complete.test.mjs`, add the refusals of `--force`, each run with `[unit, '--force']` on
  `master` made as "Approach" says, asserting exit 1, no standard output, one line opening with `agentrite: ` that
  matches the message, and nothing changed, as the loop over `REFUSALS` does (R2, R9, R10):
    - each status of the loop that adds the statuses to `REFUSALS`, `implemented`, `cancelled`, `draft`, `approved`
      and `blocked`, with the message of `statusRefusal`
    - a feature whose `plan.md` has a task not ticked, with `plan.md has 1 task not ticked`
    - a bug whose `plan.md` has a task not ticked, made with `fixture(testContext, { kind: 'bug', plan: '- [x] a\n-
      [ ] b\n' })`, with the same message
    - a feature without a `plan.md`, with `does not exist, and a feature is built by its plan`
    - a changed file in the unit's directory, and a change check that fails, with the messages of `REFUSALS`
    - no `agentrite.json`, and no directory for the unit, with the messages of `REFUSALS`
    - a detached `HEAD`, with the message
      `no branch is checked out, and a unit is set to implemented by force on the branch checked out`, and a standard
      error that does not hold `on its branch`
- [x] In `tests/agentrite-complete.test.mjs`, change the test `complete is listed after cancel in the usage` to look
  for `agentrite complete <unit> [--force]`, and in `tests/agentrite-init.test.mjs` and `tests/agentrite-run.test.mjs`
  change the line `       agentrite complete <unit>` of the usage to `       agentrite complete <unit> [--force]` (R7)
- [x] Run `npm test` and check that the tests added or changed above fail, and only those, and that every test
  without `--force` passes. Commit the tests (R6, R9)
- [x] In `scripts/agentrite-complete.mjs`, give `COMPLETE_FORM`, `COMPLETE_OPTIONS`, `parseCompleteArgs` and
  `tokensError` the option as "Approach" says, and update their documentation comments, which say today that the
  command takes no option (R7)
- [x] In `scripts/agentrite-complete.mjs`, add `forcedCompletionEntry(instant, branch)` after `completionEntry`, with a
  documentation comment in the form of its neighbours (R4)
- [x] In `scripts/agentrite.mjs`, import `forcedCompletionEntry`, pass `force` from `complete` to `completeUnit` and
  choose the text of `branchCommittedOn` by it, and split `completeUnit` into `checkWorkDone` and `reviewedCommit` as
  "Approach" says, so that `completeUnit` orchestrates the steps and nests no deeper than two levels. The
  documentation comment of `complete` says that with `--force` the branch and the review are not checked (R1, R2,
  R3, R5, R6, R10)
- [x] Run `npm test` until it passes. Commit the code (R1 to R7, R10)
- [x] In `COMMANDS.md`, in the table at the top, change the command of the row of `complete` to
  `npx agentrite complete <unit> [--force]`, keeping the columns aligned (R8)
- [x] In `COMMANDS.md`, in the section `agentrite complete` (R8):
    - give the synopsis `npx agentrite complete <unit> [--force]`
    - after the paragraph that ends with the line printed on success, add a paragraph on `--force`: that it sets the
      unit to `implemented` on any branch checked out, without the check of the branch and without the checks of the
      reviews, the proposed declines and the decisions of the run, so that the human sets a unit they judge done;
      that it still refuses as the list of refusals below says for every refusal but those it names as made without
      `--force` alone; and that its entry is an entry of `[human]` naming the branch checked out, as in the example of
      R4 with the branch `master`, which replaces the entry of the review, wrapped the same way, the commit, its
      message, the hooks, the lock and the line printed being those without it
    - in the list of refusals, say in the item of no branch checked out that with `--force` the message says that a
      unit is set to `implemented` by force on the branch checked out; say in the item of the branch checked out that
      it is made without `--force` alone; and say, before the items from the run having no review to the end of the
      list, that these are made without `--force` alone
    - change the sentence on the exit with 2 to say: with no `<unit>`, a second one, a second `--force`, a value given
      to `--force`, or any other option, it prints what is wrong, then its usage, and exits 2
    - add the row `--force` to the table of arguments and options: sets the unit to `implemented` on the branch
      checked out without the checks of the branch and of the review, given before or after `<unit>`. Replace the
      sentence `It takes no option.` by nothing, keeping the sentence on the exit statuses
- [x] In `CONTRACTS.md`, in C20, say in "Written by, relied on by" that `complete` refuses another branch and takes the
  run from it without `--force`, and in "Breaks" that a branch of another form is refused by `complete` without
  `--force`. In C21, say in "Written by, relied on by" and in "Breaks" that `complete` refuses without `--force` (R8)
- [x] In `CONTRACTS.md`, find every line number given for `scripts/agentrite-complete.mjs` and `scripts/agentrite.mjs`
  with `grep -n 'agentrite-complete.mjs\|scripts/agentrite.mjs' CONTRACTS.md`, and correct each that the change moved,
  checking it against the function or text it names
- [x] Run `npx agentrite wrap` on `COMMANDS.md`, `CONTRACTS.md` and the unit's documents, run `npm test` and
  `npm run check-changes`, and commit the documentation (R8)

## Verification

- [x] `npm test` passes
- [x] `npm run check-changes` passes
- [x] `npx agentrite wrap --check COMMANDS.md CONTRACTS.md changes/0155-complete-a-unit-by-force/*.md` passes
- [ ] In a scratch clone of this repository, on `master` with a unit `in-progress`, its plan ticked and no review,
  `node scripts/agentrite.mjs complete <unit> --force` exits 0 and commits `record.md` alone with the entry of R4, and
  run with no branch checked out it exits 1 with the message of R10

## Commit Points

- [x] `feature-0155 Test complete --force`: the tests of the parsing, the entry, the command with `--force` and the
  usage, which fail for `--force` alone
- [x] `feature-0155 Set a unit to implemented by force with complete --force`: `scripts/agentrite-complete.mjs` and
  `scripts/agentrite.mjs`, with every test passing
- [x] `feature-0155 Document complete --force`: `COMMANDS.md` and `CONTRACTS.md`, with the record's entries of the work
