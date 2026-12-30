# 0223 `agentrite log` takes the unit's own prefix in the spellings a caller gives it

## Approach

The fix is in `scripts/agentrite-log.mjs`: the pattern `UNIT_PREFIX` and `logMessage`, which reads both the subject
and what is left after the own prefix with it. The entry point in `scripts/agentrite.mjs` already prints a refusal with
the usage and returns 2 before anything is written. It changes only in its line of success, which gives the subject as
git committed it, read from the commit, since git's cleanup of a message is the project's to set.

The pattern matches the prefix and what goes with it, and captures the prefix alone:

```js
const PREFIX_WORDS = COMMIT_PREFIXES.join('|').replace(/[a-z]/g, (letter) => `[${letter}${letter.toUpperCase()}]`);
const UNIT_PREFIX = new RegExp(`^((?:${PREFIX_WORDS})-[0-9]{4})(?:[^\\p{L}\\p{Nd} ]*(?= |$)|:)`, 'u');
```

The letters are spelled in their two ASCII cases, since the `i` flag with `u` also takes a letter that only folds to
one of them.

- The first alternative takes no mark, one or several, all of them before a space or the end of the subject (R7)
- The second takes one colon with text directly after it, and nothing more, so `feature-0001:Record` leaves `Record`
  and `feature-0001::Record` leaves `:Record` (R1). It comes second, so that `feature-0001:: Record` loses both colons
- `feature-0001-greet-by-name`, `feature-0001's` and `feature-00012` match neither, and are taken as given (R4)

`logMessage` keeps its steps and their order, and its three refusals keep their words:

1. No match: the message is `<own> <subject>`
2. The captured prefix in lower case is not `<own>`: refuse, naming the captured prefix as the caller wrote it, without
   its marks, and `<own>`
3. Otherwise the rest is the subject after the whole match and the spaces after that. It is refused when it holds
   nothing but spaces and tabs or when the pattern matches it, naming the second prefix as the caller wrote it, without
   its marks. If not, the message is `<own> <rest>`, and `<own>` is in lower case

## Files

- `tests/agentrite-log.test.mjs`: the tests through the command and the unit tests of `logMessage` and `commitSubject`
- `scripts/agentrite-log.mjs`: `UNIT_PREFIX`, `logMessage`, their comments and `commitSubject`
- `scripts/agentrite.mjs`: the line of success of `log`, which reads the subject of the commit
- `COMMANDS.md`: the section "agentrite log" and the row of `log` in the table of commands at the top

`CONTRACTS.md` does not change: the form of C15 is that of the commit, which stays, and its line numbers may lag by its
own opening. `C15` of `tests/contracts.test.mjs` passes unchanged.

## Tasks

- [x] In `tests/agentrite-log.test.mjs`, after the end-to-end test of a subject that opens with the own prefix, add one
  that runs `log` on the fixture's feature `0010` with `--message 'feature-0010: Log the work'`. It asserts exit status
  0, the whole line of success with `feature-0010 Log the work`, and that text as the message of `HEAD` (R1, R6)
- [x] In the same file, extend the unit tests of `logMessage` on the feature `0140-x`, asserting the whole value
  returned:
    - own prefix removed, each giving `feature-0140 Record the decision`: `feature-0140: Record the decision`, the same
      with no space and with three spaces after the colon, and the subjects that open with `Feature-0140`,
      `FEATURE-0140:`, `feature-0140-`, `feature-0140,` and `feature-0140::`, each followed by a space (R1, R6, R7)
    - `feature-0140::Record` gives `feature-0140 :Record`, as the colon alone is removed before text (R1, R6)
    - another prefix refused, naming it as it was written, without its marks: `feature-0139: Record`,
      `feature-0139:Record`, `Feature-0139 Record`, `feature-0139, Record` and `bugfix-0140: Record`, and on the bug
      `0140-x`, `feature-0140: Record` (R2, R6, R7)
    - refused as empty: `feature-0140:`, `feature-0140:` with spaces after it, `feature-0140::`, `feature-0140-` and
      `Feature-0140` (R3, R6, R7)
    - refused for a second prefix, naming it as it was written, without its marks: `feature-0140 feature-0140: Record`,
      `feature-0140: feature-0140 Record`, `feature-0140:feature-0140:Record`, `feature-0140: task-0139`,
      `feature-0140 Feature-0140 Record` and `feature-0140: task-0139, Record` (R3, R6, R7)
- [x] In the test `logMessage takes a subject as given when it does not open with a prefix`, remove
  `feature-0140: Record` and `Feature-0140 Record`, and add `feature-0140-greet-by-name is merged`,
  `feature-0140's spec is corrected` and `[feature-0140] Record` (R4, R6)
- [x] Run `node --test tests/agentrite-log.test.mjs` and see the new end-to-end test fail on the doubled prefix, and the
  extended unit tests of the removal and of the three refusals fail, while the test of the subjects taken as given and
  every other test pass. Commit the tests (R6)
- [x] In `scripts/agentrite-log.mjs`, replace `UNIT_PREFIX` with the pattern of the approach. Its comment says what may
  follow a prefix, that a mark is any character but a letter, a digit or a space, and why only a colon counts before
  text: other marks join the prefix to a longer word, as in the name of a branch (R1, R4, R7)
- [x] In `logMessage`, compare the captured prefix in lower case with the own one, cut the subject after the whole match
  and the spaces after it, and name the captured prefixes in the refusals, as the approach says. Its JSDoc says that the
  marks after the own prefix go with it (R1, R2, R3, R7)
- [x] Run `npm test`, see every test pass, and commit the code (R6)
- [x] In `COMMANDS.md`, section "agentrite log" (R5):
    - in the paragraph that begins `With --message`, replace the sentence on a subject that opens with the unit's own
      prefix and a space. It says that the own prefix is removed, in any letter case, when followed by a space, by a
      colon, or by one or more punctuation marks before a space or the end, that the marks and the spaces go with it,
      and that the line of success shows the message committed. Its examples are `feature-0127: Record`,
      `feature-0127:Record` and `Feature-0127, Record`, which all give `feature-0127 Record`. It says that a prefix
      joined to text by a mark other than a colon, as `feature-0127-x`, is taken as given
    - in the paragraph on the refusals of a `--message` subject that exit 2, add that they hold for a prefix in the same
      spellings
    - leave the row of `--message` in the table as it is, since it stays true
- [x] Run `npx rumdl fmt` on `COMMANDS.md` and the unit's documents, and commit them (R5)
- [x] Give the two command tests of an own prefix one body over a table of their subjects (R6, `C2`), and commit it
- [x] Add tests of a subject that ends in spaces and tabs after the own prefix, through `logMessage` and the command
  (R1, R3, `S1`), and of `taſk-0001` with a long s on a task (R4, R7, `S2`), see them fail, and commit them
- [x] In `scripts/agentrite-log.mjs`, cut the spaces and tabs at the end of what is left after the own prefix, as git
  does (R1, R3, `S1`), and match the letters of a prefix in their two ASCII cases alone (R4, R7, `S2`). Commit the code
- [x] In `COMMANDS.md`, say what a mark is in "agentrite log" (R5, `S3`) and name the commit in its row of the table at
  the top (R5, `C1`), and commit it
- [x] Compare the stored message of the command tests of an own prefix untrimmed (R6, `C4`), wrap the line over the
  limit (`C3`), and commit them
- [x] Add a command test of a subject that ends in blanks under `commit.cleanup=verbatim`, and change the unit test of
  blanks to expect them kept in the message and blanks alone refused, see them fail, and commit them (R3, R4, `S4`)
- [x] Leave the blanks in the message of `logMessage`, and give in the line of success the subject of the commit (R1,
  R4, `S4`). Commit the code
- [x] Say in the row of the table at the top of `COMMANDS.md` that the commit is not always made (R5, `C5`), and
  commit it
- [ ] Add a unit test of `commitSubject` on a raw commit whose subject ends in blanks and that has a body (R1, `C7`),
  and a command test in which another commit is made right after the hash of the entry's is read (R1, `C6`), see them
  fail, and commit them
- [ ] Take the subject out of a raw commit with `commitSubject` in `scripts/agentrite-log.mjs`, and in
  `scripts/agentrite.mjs` read the commit by the hash already taken (R1, `C6`, `C7`). Commit the code

## Verification

- [x] `npm test` passes
- [x] `npm run check-changes` passes
- [x] `npx rumdl check COMMANDS.md changes/0223-log-takes-a-prefix-with-a-colon/*.md` passes
- [x] In a scratch repository, the steps to reproduce of the spec, run with the working tree's `scripts/agentrite.mjs`,
  give `feature-0001 Record the decision`, and `--message 'feature-0002: Record'` exits 2 and leaves `git status` empty

## Commit Points

- [x] `bugfix-0223 Test the spellings of a prefix given to log`: the tests, before the code they cover
- [x] `bugfix-0223 Take a prefix with a colon or another mark as a prefix in log`: `scripts/agentrite-log.mjs`
- [x] `bugfix-0223 Describe the spellings of a prefix in COMMANDS.md`: `COMMANDS.md`
