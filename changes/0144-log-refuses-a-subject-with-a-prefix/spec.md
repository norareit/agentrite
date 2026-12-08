# 0144 `agentrite log` takes a subject that opens with the unit's own prefix

## Context

With `--message <subject>`, `npx agentrite log` commits the entry with the prefix of the unit's commits, as
`feature-0140`, a space and the subject as its message. `COMMANDS.md` says so, and the agents that use it still give a
subject that opens with the prefix, from the habit of writing every commit of a unit with it. The commit then reads
`feature-0140 feature-0140 Record the decision on C4`. On unit 0140 this happened twice, by agents of two harnesses,
and a commit that holds it is corrected only by rewriting it, which needs the human.

More words in the instructions would not stop it. The sentence that says the command adds the prefix is there
already, and a rule in `process.md` is paid for at every reading, for a mistake that does no more than make a
commit's subject read oddly.

In almost every case the prefix given is the one the command would add, the unit's own. Then what the caller meant
is plain, and the command can commit it with the prefix once rather than make the caller call it again.

## Requirements

A subject opens with a unit's prefix when it opens with `feature-`, `bugfix-` or `task-`, then four digits, then a
space or the end of the subject. The unit's own prefix is the one the command adds: that of the unit's kind and its
four digits.

- R1: When a `--message` subject opens with the unit's own prefix, `npx agentrite log` removes that prefix and the
  spaces after it, and commits the entry with the message it would have made from the rest, so that the prefix is in
  the message once. Its line of success gives that message, as it does for any subject
- R2: When a `--message` subject opens with a unit's prefix that is not the unit's own, as `feature-0139` on unit
  0140 or `bugfix-0140` on a feature 0140, the command refuses it, with exit status 2, and writes no entry and commits
  nothing. The message names the prefix given and the unit's own, and says that the command adds the unit's own
  prefix itself, so the subject is given without one
- R3: When what is left after R1 removes the prefix is empty, or opens with a unit's prefix, the own or another, the
  command refuses it as R2 says, with exit status 2, and writes no entry and commits nothing. The message says what is
  wrong with what is left
- R4: A subject that names a unit's prefix after its start, as `Record the merge of feature-0140`, one that opens
  with a prefix followed by anything but a space, as `feature-0140:`, and one that opens with another word, are taken
  as before, unchanged
- R5: The section "agentrite log" of `COMMANDS.md` says that a subject opening with the unit's own prefix is committed
  with the prefix once, and gives the refusals of R2 and R3 among the wrong arguments. Its row of `--message` in the
  table of options says that the subject is given without the prefix, and that the unit's own is removed
- R6: Unit tests cover a subject that opens with the unit's own prefix, with one space and with several after it,
  one that opens with the prefix of another unit's number, one with the unit's digits under another kind, one that is
  the own prefix alone, one that opens with the own prefix twice, one that names a prefix after its start, one that
  opens with a prefix followed by a colon, and one with no prefix. End-to-end tests run `log`:
    - with a subject that opens with the unit's own prefix, and find exit status 0 and a commit whose message holds
      the prefix once
    - with a subject that opens with another unit's prefix, and find exit status 2, both prefixes in the message, and
      `record.md`, the index and `HEAD` as they were

## Decisions

- **A check in the command, not a sentence in the instructions.** The command checks every call at no cost to a
  reader, where a sentence is read at every session and has not stopped the mistake. Rejected: a sentence in
  `process.md` or in the role files, for that reason
- **The unit's own prefix is removed, not refused (R1).** A subject that opens with the prefix the command would add
  can mean one thing only: the caller wrote the prefix from habit, and wants the commit the command makes with it
  once. Nothing the caller asked for is lost, and the line of success shows the message committed. Refusing it would
  cost the caller a second call in the common case, to say what the command can already tell. Rejected: refusing it,
  which the first version of this spec did, and removing it with a warning, which an agent reads no more than the
  sentence in `COMMANDS.md` and which the line of success makes needless
- **Another unit's prefix is refused, not removed (R2).** A prefix that differs from the unit's own leaves it unclear
  whether the caller wrote to the wrong unit or wrote the wrong prefix, and removing it would commit to a guess. The
  digits and the kind both count, since a wrong kind under the right digits is as much a mistake about the unit.
  Rejected: removing any unit's prefix, which would hide an entry logged to the wrong unit
- **What is left is checked again (R3).** A subject that is the prefix alone would leave an empty subject, which the
  command refuses already for a value given empty. One that opens with the prefix twice would still commit a doubled
  prefix. Removing only once and refusing what is left keeps the rule to one removal, rather than a loop that strips
  any number of prefixes for a mistake nobody has made
- **Exit status 2.** A subject that names another unit, or nothing beyond the prefix, is a value not of the form the
  option takes, and "Exit statuses" of `COMMANDS.md` gives 2 to that. The check needs the unit's kind, which is in its
  `record.md`, so it is made once the record is read, and a refusal of that reading, as of a missing record, comes
  first with its own status
- **The prefix only at the start, followed by a space (R4).** A subject that refers to a unit, as a merge of another
  unit's branch, names it after its start, and taking it as a prefix would refuse a subject the command means to
  allow. A prefix followed by another character, as a colon, is not the form the habit writes, and is left to the
  caller

## Non-goals

- No check of the subject of a commit that `log` does not make, as one made with `git commit` after `--no-commit`
- No change to the commits that hold a doubled prefix already
- No change to the subjects that `approve`, `cancel` and `complete` write, which the command makes itself
- No change to `process.md` or a role file
- No prefix written in another letter case, as `Feature-0140`, is taken as a prefix

## Beyond the request

1. A check in the kit's `commit-msg` hook that refuses any commit whose subject opens with a unit's prefix twice, which
   would also catch a commit made with `git commit`. Cost: a rule in the hook, its documentation in `SETUP.md` and
   tests. Without it a doubled prefix in a commit made by hand is seen in `git log` and corrected by the human, as now
