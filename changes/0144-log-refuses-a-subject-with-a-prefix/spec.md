# 0144 `agentrite log` refuses a subject that holds the prefix of a unit

## Context

With `--message <subject>`, `npx agentrite log` commits the entry with the prefix of the unit's commits, as
`feature-0140`, a space and the subject as its message. `COMMANDS.md` says so, and the agents that use it still give a
subject that opens with the prefix, from the habit of writing every commit of a unit with it. The commit then reads
`feature-0140 feature-0140 Record the decision on C4`. On unit 0140 this happened twice, by agents of two harnesses,
and a commit that holds it is corrected only by rewriting it, which needs the human.

More words in the instructions would not stop it. The sentence that says the command adds the prefix is there
already, and a rule in `process.md` is paid for at every reading, for a mistake that does no more than make a
commit's subject read oddly.

## Requirements

- R1: `npx agentrite log` refuses a `--message` subject that opens with the prefix of a unit's commits: `feature-`,
  `bugfix-` or `task-`, followed by four digits, whichever unit those name. It refuses it as a value not of the form
  the option takes, with exit status 2, and writes no entry and commits nothing
- R2: The message of the refusal says that the command adds the unit's prefix to the subject itself, and gives the
  subject to give instead: the one given, without the prefix and the spaces after it
- R3: A subject that names a unit's prefix after its start, as `Record the merge of feature-0140`, and one that opens
  with another word, are taken as before
- R4: The section "agentrite log" of `COMMANDS.md` gives the refusal of R1 among the wrong arguments, and its row of
  `--message` in the table of options says that the subject is given without the prefix
- R5: Unit tests cover a subject that opens with each of the three prefixes, one that opens with a prefix of another
  unit, one that names a prefix after its start and one with no prefix. An end-to-end test runs `log` with a subject
  that opens with the unit's prefix, and finds exit status 2, the subject without the prefix in the message, and
  `record.md`, the index and `HEAD` as they were

## Decisions

- **A refusal in the command, not a sentence in the instructions.** The command checks every call at no cost to a
  reader, where a sentence is read at every session and has not stopped the mistake. Rejected: a sentence in
  `process.md` or in the role files, for that reason
- **Refused, not corrected.** Removing the prefix without a word would hide the mistake from the caller and change
  what was asked for, so that a caller who meant the subject as given could not tell. A refusal whose message gives
  the subject to use costs the caller one retry. Rejected: removing the prefix, and removing it with a warning, which
  an agent reads no more than the sentence in `COMMANDS.md`
- **Any unit's prefix, not only the unit's own.** A subject that opens with the prefix of another unit gives a commit
  with two prefixes all the same, and the habit that makes it is the same
- **Exit status 2.** The subject is checked with the arguments, before the record is read, as a value that is empty or
  holds a line break is, and "Exit statuses" of `COMMANDS.md` gives 2 to a value not of the form its option takes
- **The prefix only at the start (R3).** A subject that refers to a unit, as a merge of another unit's branch, names it
  after its start, and refusing it would take a subject the command means to allow

## Non-goals

- No check of the subject of a commit that `log` does not make, as one made with `git commit` after `--no-commit`
- No change to the commits that hold a doubled prefix already
- No change to the subjects that `approve`, `cancel` and `complete` write, which the command makes itself
- No change to `process.md` or a role file

## Beyond the request

1. A check in the kit's `commit-msg` hook that refuses any commit whose subject opens with a unit's prefix twice, which
   would also catch a commit made with `git commit`. Cost: a rule in the hook, its documentation in `SETUP.md` and
   tests. Without it a doubled prefix in a commit made by hand is seen in `git log` and corrected by the human, as now
