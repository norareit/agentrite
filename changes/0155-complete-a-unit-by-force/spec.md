# 0155 Set a unit to implemented by force

## Context

`npx agentrite complete <unit>` sets a unit to `implemented` only on the unit's branch or a variant's branch of it, and
only when the record shows the rule of `process.md` for `implemented`: a last review of the work as it stands, in the
form the command reads, with no blocking finding open and every proposed decline decided.

The human sometimes reviews a unit themselves, or has its work done on the default branch so as not to collide with
work on other branches. The record then holds no review in the form the command reads, or the branch checked out is
not the unit's, and the command refuses. The human then sets the status by hand: the `status` of the front matter, an
entry of `[human]` in `## Log` and a commit, as was done for unit 0154. That is slow, and the hand-written entry and
commit can differ from what the command writes.

The human wants an option of the command that skips its checks, so that they can set a unit to `implemented` when they
judge it done.

## Requirements

1. `npx agentrite complete <unit> --force` sets the unit to `implemented` without the checks of the branch checked out
   and without the checks of the review: it does not refuse because the branch checked out is not the unit's branch or
   a variant's branch of it, nor for any of the refusals that `complete` makes on the reviews, the proposed declines
   and the decisions of the run
2. With `--force`, the command still refuses, as without it, when `agentrite.json` is missing or not valid, when the
   unit has no directory or more than one, when its `record.md` is missing or lacks what the command needs to write
   it, when the unit's status is not `in-progress`, when the unit is a feature with no `plan.md`, when the unit's
   `plan.md`, of whatever kind, has a task not ticked, when a file of the unit's directory differs from the commit
   checked out, when the change check fails, and when the lock of the records is not free
3. With `--force`, the command writes what it writes without it: the `status` of the front matter becomes
   `implemented`, one entry is added to `## Log`, and `record.md` is committed alone with the message
   `<prefix>-<number> Set the unit to implemented`, where `<prefix>` is that of the unit's kind, `feature`, `bugfix`
   or `task`, under the lock of the records and with the repository's hooks
4. The entry that `--force` writes is an entry of `[human]` that says the unit was set to `implemented` by force,
   names the branch checked out, and says that the checks of the review of `process.md` were not made, as in:

   ```text
   - 2026-12-10T16:07:42Z [human] set the unit to implemented by force on `master`, without the checks of the review.
     The status is `implemented`
   ```

5. With `--force`, the line printed on success is the one printed without it, naming the branch checked out
6. Without `--force`, the command behaves as it does today
7. `--force` may stand before or after `<unit>`. A second `--force`, or any other option, prints what is wrong and the
   usage, and exits 2
8. The documentation of the command gives `--force`: its synopsis, its row of options, what it skips, what it still
   refuses and the entry it writes. The table of every command gives its synopsis with `--force`. The contracts of the
   branch of a unit and of the commit of a review that `complete` reads, C20 and C21 of `CONTRACTS.md`, say that
   `complete` makes their refusals only without `--force`
9. The unit tests cover, with `--force`: a unit with no review set to `implemented` on the default branch, a unit with
   a blocking finding open set to `implemented` on its branch, the entry and the commit written, a refusal of
   requirement 2 for a status that is not `in-progress`, for a feature with a task not ticked and for a bug with a task
   not ticked, and the refusal of requirement 10
10. With `--force`, the command refuses when no branch is checked out, and its message says that no branch is checked
    out and that a unit is set to implemented by force on the branch checked out, and not that it is set to
    implemented on its branch

## Decisions

- The checks kept are those whose failure leaves the repository wrong or the command unable to write: an
  `implemented` feature with no plan or a unit of any kind with a task not ticked leaves a unit whose work is not
  done set to `implemented`, a unit that is not `in-progress` would be moved past a status `process.md` freezes or
  past its work, and a file of the unit's directory not committed would be committed with the status or left out of
  what is set `implemented`. The checks skipped are those the human's own judgement replaces: the branch, and
  everything about the review. Skipping every check was rejected, since a forced change from `cancelled` or
  `implemented` breaks the rule of `process.md` that a frozen unit is never set back
- The usage supported: the human, or an agent on the human's request, sets a unit to `implemented` by force when the
  human judges its work done, on the branch checked out and from what is committed there. The entry of `--force`
  attests to that judgement and records the exception for its own commit alone: that the unit was set to
  `implemented` without the checks of the review, on a branch that may not be the unit's. It says nothing of where
  the earlier work of the unit was done. Work done after the approval on a branch that is neither the unit's branch
  nor a variant's branch of it is an exception the human records in `## Log` on its own, as was done for unit 0154.
  The command cannot see where the earlier work was done, so an entry that claimed to cover it would claim what
  nobody checked. An entry covering all the earlier work on the branch was rejected for that reason
- With no branch checked out, `--force` refuses rather than commit there, since a commit made with no branch checked
  out is reached by no branch and easily lost. Its message does not say that a unit is set to implemented on its
  branch, as the message without `--force` does, since with `--force` any branch will do
- The entry written by `--force` says so and names the branch, so that `record.md` records the exception to the rule
  of `process.md` for `implemented` and the rule of where work after the approval is done. A reviewer then finds the
  exception recorded, which `process.md` asks for before a broken rule stops counting as a blocking finding. No text
  is added to `process.md`, since the record already carries the exception
- An agent passes `--force` only when the human asked for the unit to be set to `implemented` by force. `process.md`
  already lets an agent run `complete` only on the human's decision, and the request to force is that decision, so no
  instruction file changes
- The option is named `--force`, as the human asked, and not `--skip-checks` or `--no-review`

## Non-goals

- `--force` for `approve` or `cancel`
- Setting a unit to `implemented` from `draft` or `approved` by force
- Any change to the rule of `process.md` for `implemented`, or to the change check

## Beyond the request

1. Let `--force` set a unit to `implemented` from `approved` too, for a task done without the implementer moving it to
   `in-progress`. It costs one status more in the check and a test. Without it the human moves the unit to
   `in-progress` first: sets the `status` of the front matter by hand, since `npx agentrite log` writes no front
   matter, logs the move with `npx agentrite log`, commits both and then runs the command again
2. A sentence in `process.md` that an agent passes `--force` only when the human asks for it. It costs words in a file
   every session reads. Without it an agent relies on the rule that it runs `complete` only on the human's decision,
   and a forced completion the human did not ask for shows in the entry of the record, where the human sees it
