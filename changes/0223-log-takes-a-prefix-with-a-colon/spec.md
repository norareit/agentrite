# `agentrite log` takes the unit's own prefix with a colon

## Context

`npx agentrite log --message <subject>` adds the prefix of the unit's commits to the subject. Since unit 0144 it
removes the unit's own prefix when the subject already opens with it, so that the commit holds it once. That holds only
for a prefix followed by a space. 0144 left a prefix followed by a colon to the caller, in its R4, since it was "not the
form the habit writes".

It is a form agents write. It was seen three times: in a run of agentrite-epic on 2026-12-30, by a model in OpenCode,
and in two commits of this repository, `a93d5cad` of 2026-12-13 by GitHub Copilot CLI and `4b517df9` of 2026-12-29 by
Claude Code. A commit that holds the prefix twice is corrected only by rewriting it.

## Observed behavior

On a feature 0001, a subject `feature-0001: Record the landing decision` is committed, with exit status 0, as:

```text
feature-0001 feature-0001: Record the landing decision
```

## Expected behavior

The subject is committed as it is when a space follows the prefix:

```text
feature-0001 Record the landing decision
```

## Steps to reproduce

1. In a project with the kit 9.9.0, check out the branch of a feature 0001 whose status is `in-progress`
2. Run `npx agentrite log 0001 --author Ada --text 'did the work' --message 'feature-0001: Record the decision'`
3. The line of success and `git log -1 --format=%s` give `feature-0001 feature-0001: Record the decision`

## Root cause

Reproduced by the steps above, with the installed 9.9.0 in a scratch repository that has the kit's `commit-msg` check as
its hook. The code of `log` in the working tree is the same.

`UNIT_PREFIX` in `scripts/agentrite-log.mjs` matches a prefix only when a space or the end of the subject follows it. On
any other character `logMessage` takes the subject to have no prefix, and adds the unit's own before it. A test of
`tests/agentrite-log.test.mjs` holds the colon to that, as R4 of 0144 asked.

What else was tried, in the same way:

- **The prefix of another unit with a colon** passes through the same gap. `feature-0002: Record` and
  `bugfix-0001: Record` are committed on the feature 0001, where the same subjects with a space are refused
- **Other spellings** slip through as well: another character after the prefix, as `feature-0001- Record` or
  `feature-0001, Record`, another letter case, as `Feature-0001 Record`, and the prefix in brackets. None of them
  doubles a prefix in the history of this repository, where the colon does twice
- **`approve`, `cancel` and `complete`** do not share the gap. They take no subject, and write a fixed one after the
  prefix
- **The `commit-msg` hook** did not fail. It reads a message only for the trailers the standards forbid, and accepts a
  doubled prefix in any spelling, also with a space

## Fix description

A colon after a prefix counts as a space does, in every rule `log` has on a subject that opens with a prefix. The colon
is removed with the unit's own prefix.

## Requirements

A subject opens with a unit's prefix when it opens with `feature-`, `bugfix-` or `task-`, then four digits, then a
space, a colon or the end of the subject. The unit's own prefix is that of its kind and its four digits.

- R1: When a `--message` subject opens with the unit's own prefix and a colon, `log` removes the prefix, the colon and
  the spaces after it, and commits the entry with the unit's prefix, a space and the rest. The line of success gives
  that message. `feature-0001: Record` and `feature-0001:Record` both give `feature-0001 Record`
- R2: When a subject opens with a unit's prefix that is not the unit's own and a colon, `log` refuses it as it refuses
  one with a space: it exits 2, its message names both prefixes, and it writes no entry and commits nothing
- R3: When what is left after R1 is empty, or opens with a unit's prefix, with a space, a colon or the end after it,
  `log` refuses it with exit status 2, writing and committing nothing. The same holds for what is left after a prefix
  followed by a space, so `feature-0001 feature-0001: Record` is refused
- R4: Every other subject is taken or refused as today, among them `Record the merge of feature-0001`,
  `Feature-0001 Record` and `feature-0001- Record`
- R5: "agentrite log" of `COMMANDS.md` says that the own prefix followed by a space or a colon is committed once, and
  that its refusals of a prefix hold for both
- R6: Regression tests: one through the command, seen failing without the fix, that finds exit status 0 and the prefix
  once in the commit and in the line of success, for the subject of the observed behavior. Unit tests cover each case of
  R1, R2 and R3, and the subjects of R4. The test that holds the colon to being taken as given no longer does

## Decisions

- **The usage this unit supports**: an agent or a human who gives `log` a one-line subject and writes the prefix before
  it from habit, with a space or a colon after it
- **The own prefix with a colon is removed, not refused.** 0144 decided this for the space, and its reason holds here:
  the subject can mean one thing only, nothing the caller asked for is lost, and the line of success shows what was
  committed. Rejected: refusing it, which costs a second call to say what the command can tell already, and would treat
  two spellings of one habit differently
- **The colon goes with the prefix.** The commits of `log` have a space after the prefix, and keeping the colon would
  give them two forms
- **Another unit's prefix with a colon is refused (R2).** The request names only the own prefix. One definition of what
  opens a subject is less than two, and with two an entry logged to the wrong unit would be refused with a space and
  committed with a colon
- **This departs from R4 of 0144, and from its decision on the character after the prefix, for the colon alone.** That
  decision rested on the colon not being written, which the three commits disprove. The rest of 0144 stands, so it is
  not named in `supersedes`

## Non-goals

- The other spellings of the root cause, which stay with the caller as 0144 left them. Nobody has been seen to write
  them
- The `commit-msg` hook. A check of the subject there is a new rule for every commit of a project and not a part of this
  bug. 0144 left it out as well
- The commits that hold a doubled prefix already

## Beyond the request

1. The own prefix in another letter case, or followed by another punctuation mark, handled as with a colon. It costs a
   wider pattern, a decision on which marks count, and tests. Without it such a subject is committed with the prefix
   twice, which the line of success shows and which only reads oddly
2. A check in the `commit-msg` hook that refuses a subject that opens with a unit's prefix twice. It costs a rule in the
   hook, its documentation and tests. It would also catch a commit made by `git commit`. Without it such a commit is
   seen in `git log`
