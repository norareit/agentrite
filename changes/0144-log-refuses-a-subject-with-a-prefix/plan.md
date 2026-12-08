# 0144 `agentrite log` takes a subject that opens with the unit's own prefix

## Approach

The check is pure and lives with the other pure parts of `log` in `scripts/agentrite-log.mjs`. `logMessage(kind,
directory, subject)` stops returning a string and returns either `{ message }`, the message to commit, or
`{ refusal }`, the line that says what is wrong with the subject. The entry point in `scripts/agentrite.mjs` calls it
once the record is read, since the kind comes from the record, and before the entry is made. On a refusal it prints the
line and `LOG_FORM` on standard error, as a refusal of `parseLogArgs` is printed, writes nothing, commits nothing and
returns 2, which `isMain` passes to `process.exit`.

A subject opens with a unit's prefix when it matches `^(?:feature|bugfix|task)-[0-9]{4}(?= |$)`, case-sensitive, so
that `Feature-0140` and `feature-0140:` are not prefixes (R4, the non-goal on letter case). The unit's own prefix is
`${commitPrefix(kind)}-${directory.slice(0, 4)}`, as now.

Each refusal is one line: a sentence of what is wrong, a space, and the closing sentence
`The command adds <own> itself, so give the subject without a prefix`, which is written once in the module. So each
names the prefix given and the unit's own, and says that the command adds the own one itself (R2, R3).

`logMessage` decides as follows, in this order:

1. The subject does not open with a prefix: the message is `<own> <subject>`, unchanged (R4)
2. It opens with a prefix that is not `<own>`: refuse, opening with
   `--message opens with <given>, which is not <own>, the prefix of this unit.` (R2)
3. It opens with `<own>`: remove it and every space after it, which leaves the rest (R1). Then:
    - the rest is empty: refuse, opening with `--message holds nothing after <own>.` (R3)
    - the rest opens with a prefix, `<second>`, the own or another: refuse, opening with
      `--message opens with <own> and then <second>.` (R3)
    - otherwise the message is `<own> <rest>` (R1)

## Files

- `scripts/agentrite-log.mjs`: the prefix pattern, the closing sentence of the refusals, and `logMessage` returning
  `{ message } | { refusal }`
- `scripts/agentrite-record.mjs`: exports `COMMIT_PREFIXES`, which the prefix pattern is built from
- `scripts/agentrite.mjs`: `log` calls `logMessage` before `logEntry`, and returns 2 on a refusal
- `tests/agentrite-log.test.mjs`: the unit tests of `logMessage` and two end-to-end tests of `log`
- `COMMANDS.md`: the section "agentrite log", its paragraph on `--message`, its list of wrong arguments and its row of
  `--message`

## Tasks

- [x] In `tests/agentrite-log.test.mjs`, rewrite the test `logMessage is the prefix of the unit commits, a space and the
  subject` to expect `{ message: ... }` for its three cases, and add unit tests of `logMessage` on the feature `0140-x`
  for each case of R6, asserting the whole value returned (R1, R2, R3, R4, R6):
    - `feature-0140 Record the decision` and `feature-0140   Record the decision` give
      `{ message: 'feature-0140 Record the decision' }`
    - `feature-0139 Record` gives the refusal of step 2 with `feature-0139` and `feature-0140`
    - on the bug `0140-x`, `feature-0140 Record` gives the refusal of step 2 with `feature-0140` and `bugfix-0140`, and
      on the feature, `bugfix-0140 Record` gives it with `bugfix-0140` and `feature-0140`
    - `feature-0140` and `feature-0140   ` give the refusal of an empty rest
    - `feature-0140 feature-0140 Record` gives the refusal of step 3 with `feature-0140` twice, and
      `feature-0140 task-0139 Record` with `feature-0140` and `task-0139`
    - `Record the merge of feature-0140`, `feature-0140: Record`, `Feature-0140 Record` and `Record the decision` give
      `{ message: 'feature-0140 <the subject as given>' }`
- [x] In the same file, add an end-to-end test that runs `log` on the fixture's feature `0010` with
  `--message 'feature-0010 Log the work'`, and asserts exit status 0, the line of success naming
  `feature-0010 Log the work`, and `feature-0010 Log the work` as the message of `HEAD` (R1, R6)
- [x] Add an end-to-end test that runs `log` with `--message 'feature-0009 Log the work'`, and asserts exit status 2, a
  standard error that holds `feature-0009`, `feature-0010` and `LOG_FORM`, and `HEAD`, `git status --porcelain`, the
  index's `record.md` by `git show :<record>` and the working `record.md` as they were before the call (R2, R6)
- [x] Commit the tests, of which the new and rewritten tests of `logMessage` and the first end-to-end test fail
- [x] In `scripts/agentrite-log.mjs`, make `logMessage` decide as the approach says, returning
  `{ message: string } | { refusal: string }`, with the pattern as a module constant, the closing sentence written once
  in a helper inside `logMessage`, since it names the unit's own prefix, and its JSDoc saying what it returns (R1, R2,
  R3, R4)
- [x] In `log` of `scripts/agentrite.mjs`, call `logMessage` directly after `logRefusal`, and only when `message` is
  given. On a refusal print `${refusal}\n${LOG_FORM}` with `console.error` and return 2 from the work under the lock,
  before `logEntry`; return what `underRecordLock` returns, 0 on the paths that log. Commit with the `message` of the
  value returned (R1, R2, R3)
- [x] Run `npm test` and see every test pass
- [x] Commit the code
- [x] In `COMMANDS.md`, section "agentrite log" (R5):
    - in the paragraph that begins `With --message`, after the sentence that gives the message, add that a subject
      that opens with the unit's own prefix, followed by a space, is committed with the prefix once, unless what is left
      is refused: the
      command removes it and the spaces after it, and the line of success shows the message committed
    - in the paragraph of wrong arguments that exit 2, add a `--message` subject that opens with the prefix of another
      unit, or the unit's digits under another kind, and one that holds nothing after the unit's own prefix or opens
      with a prefix again after it, and that each is refused once the record is read, after the refusals that exit 1
      for the record
    - in the table of options, the row of `--message` says that the subject is given without the prefix, which the
      command adds, and that the unit's own prefix at its start is removed. Keep `Not with --no-commit`
- [x] Run `npx agentrite wrap` on `COMMANDS.md` and on the unit's documents, and commit them
- [x] In `scripts/agentrite-record.mjs`, export the prefixes of `PREFIXES` as `COMMIT_PREFIXES`, and build the prefix
  pattern of `scripts/agentrite-log.mjs` from them, so that the names are written once (finding `C1`)
- [x] In `COMMANDS.md`, make the sentence on the unit's own prefix say nothing against the refusal of a subject that
  holds nothing after it (R5, finding `S1`)

## Verification

- [x] `npm test` passes
- [x] `npm run check-changes` passes
- [x] `npx agentrite wrap --check COMMANDS.md changes/0144-log-refuses-a-subject-with-a-prefix/*.md` passes
- [x] On the unit's branch, in a scratch clone, `npx agentrite log <unit> ... --message '<own prefix> Log'` commits
  `<own prefix> Log`, and with another unit's prefix it exits 2 and leaves `git status` empty

## Commit Points

- [x] `feature-0144 Test the prefix of a subject given to log`: the unit and end-to-end tests, before the code
- [x] `feature-0144 Remove the unit's own prefix from a subject given to log`: `scripts/agentrite-log.mjs` and
  `scripts/agentrite.mjs`
- [x] `feature-0144 Describe the prefix of a subject in COMMANDS.md`: `COMMANDS.md`
