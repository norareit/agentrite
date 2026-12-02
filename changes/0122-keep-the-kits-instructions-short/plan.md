# 0122 Keep the kit's instructions short: plan

## Approach

The unit changes three documents of this repository and no code: `standards.md` gains the general rule on writing an
instruction file short without weakening it (R2), `AGENTS.md` rewrites "The length of the kit's instructions" and
narrows "Releasing" (R1, R3, R4, R6), and `RELEASING.md` gains the count at step 3 and loses the way for an agent
asked only for the release notes (R5, R6).

The tree is that of `4f612b3`, the head of `master` the branch was cut from. Nothing in `roles/`, `extra-roles/`,
`process.md`, `ORCHESTRATOR.md` or `scripts/` speaks of growth or of `wc -w`, as `grep -rni "grow\|wc -w"` over them
shows, so R1 is delivered by removing the two bullets of `AGENTS.md` that ask for the log and the question. The
reviewer and the orchestrator take the question only from there.

By R1 this unit logs no `wc -w` of the files it changes, though `AGENTS.md` asks for it on the commit the branch is
cut from: R1 is what the unit makes true, and logging the counts would do what it ends.

No test is added. The unit adds no logic, and the texts it changes are instructions to an agent and to the human that
no code reads. `tests/release.test.mjs` checks only that the skill sends the agent to `RELEASING.md` and that
`AGENTS.md`, `CONTRIBUTING.md` and `publish-check.mjs` name it, which stays true. The checks below are by `grep` and
by reading, and `npm test` is run to show that nothing else moved.

Every line written is wrapped at 120 characters, and no em dash is used. The texts given below are the wording to
use. The implementer may rewrap them, and changes their words only to fix an error, logging why in `record.md`.

## Files

- `standards.md`: a new subsection "Instruction files" of "General guidelines", after "Documentation changes"
- `AGENTS.md`: the section "The length of the kit's instructions", and the last paragraph of "Releasing"
- `RELEASING.md`: the paragraph after the list of steps, item 3 of that list, and section "3. The human reads"
- `changes/0122-keep-the-kits-instructions-short/record.md`: the log entries

`.claude/skills/release/SKILL.md` stays: its description says the skill drafts the release notes as part of a
release, which stays true. `CONTRIBUTING.md`, `README.md` and `COMMANDS.md` stay: no command, file at the root or
component changes.

## Tasks

### 1. The rule in the standards

- [x] In `standards.md`, add after the subsection "Documentation changes" and before "Commits" (R2):

  ```markdown
  ### Instruction files

  * An instruction file, which an agent loads and follows, says each thing once, in the fewest words that keep its
    meaning, its context and its strength
  * Shortening a rule keeps what it applies to, its conditions and its strength: a ban stays a ban whoever it is aimed
    at, a preference stays a preference, a rule that holds always is not made conditional, and an example does not
    become the rule
  ```

- [x] Check that the subsection holds each of the four kinds R2 names, a ban, a preference, a rule that holds always
  and an example, and that its lines are within 120 characters (R2)
- [x] Commit `standards.md` alone as `feature-0122 State in the standards that an instruction file says each thing
  once`

### 2. The practices and the rule on findings in `AGENTS.md`

- [x] Find the commits that wrote the text this task rewords, the paragraph that opens the section and its last
  bullet, by `git log -S` on a phrase of each, as `git log -S"so they grow only where" -- AGENTS.md`. At `4f612b3`
  that gives `37239a4`, which has no unit, so the new text is checked against the text as `37239a4` wrote it. Keep
  its meaning, its conditions and its strength but for what R4 widens, and log the commits checked against in
  `record.md` (R3, R4)
- [x] Replace the whole of the section "The length of the kit's instructions" of `AGENTS.md`, from the paragraph
  under its heading to the last bullet, with the text below. This drops the bullet that asks for `wc -w` and the
  bullet that has the reviewer put a growth to the human (R1), names the files in scope once (decision on the files in
  scope), states the practices (R3) and widens the rule on findings to every file in scope (R4):

  ```markdown
  The files in scope are `process.md`, `standards.md`, this `AGENTS.md`, the files under `roles/` and `extra-roles/`,
  the templates under `templates/changes/`, `templates/project/AGENTS.md`, `templates/project/CLAUDE.md` and this
  repository's `CLAUDE.md`. Their words are paid for at every reading, so they grow only where the words are needed.
  Step 3 of [`RELEASING.md`](RELEASING.md) gives the human their counts at each release.

  * A rule every role follows is stated once: in `process.md` when it is on how work is done, and in the standards
    when it is on how text, documentation, commits, code or tests are written. A role file points to it rather than
    restating it
  * A file does not list what a file every session loads holds. It may describe another file as the trigger to read
    it
  * A rule carries a reason only where the reason guides how it is applied
  * An example is no longer than its form needs
  * A file asks for the parts of a reference document that a change touches to be read, as of `README.md` or
    `COMMANDS.md`, and not the whole document. An instruction file that a role works or is judged under, as
    `process.md`, the standards or a role file, is read whole where it is required reading
  * A unit that shortens or rewords text in a file in scope finds the commits that wrote the text by `git log -S`. It
    checks the change against the requirements of their units, and where a commit has no unit, against the text as
    that commit wrote it, keeping its meaning, its conditions and its strength. Its record names the units and commits
    it checked against
  * Before a finding is settled by text in a file in scope, the specifier says what goes wrong at runtime without it.
    Where nothing that matters goes wrong, as for a rare case the text would only spell out, the finding is settled in
    the unit's `spec.md` as a decision or a recorded limitation, which only the unit's workers read
  ```

- [x] Check with `grep -n "wc -w\|grew\|growth" AGENTS.md` that nothing in `AGENTS.md` asks a unit to log a count or
  the reviewer to put a growth to the human (R1)
- [x] Check that each of the six practices of R3 is a bullet of the section, and that the last bullet keeps the rule
  of R4 with "a file in scope" where it said "one of these files" (R3, R4)
- [x] Commit `AGENTS.md` alone as `feature-0122 Replace the log of word counts with the practices that keep the
  kit's instructions short`

### 3. The count at the release

- [x] Find the commits that wrote the paragraph after the list of steps of `RELEASING.md`, by
  `git log -S"An agent asked only for" -- RELEASING.md`. At `4f612b3` that gives `4f6ecd8` of 0028. Check that the
  paragraph left keeps every other way through a release as 0028 and the units after it wrote it, and log the units
  and commits checked against in `record.md` (R3, R6)
- [x] In the paragraph after the list of steps of `RELEASING.md`, remove the sentence that opens with "An agent asked
  only for the release notes" and ends with "and nothing else.", up to "An agent asked only to move this repository",
  which stays. Rewrap the paragraph (R6)
- [x] In that paragraph, after "An agent runs steps 1 and 2, stops at step 3,", add what ends the release there, so
  that the sentence reads (R5):

  ```markdown
  An agent runs steps 1 and 2, stops at step 3, and on the human's word runs step 4, or ends the release when the
  human decides to trim the instructions first.
  ```

- [x] Change item 3 of the list of steps to `3. The human reads, corrects and picks the version, and decides on the
  growth of the instructions` (R5)
- [x] In "3. The human reads", add as the last bullet of the list under "In your answer:" (R5):

  ```markdown
  * Give the words of the instructions, for each file in scope as "The length of the kit's instructions" of
    `AGENTS.md` names them: `wc -w` of the file at the release, from `git show HEAD:<path> | wc -w`, and at the last
    version tag of step 2, from `git show <tag>:<path> | wc -w`, and the total of each column. A file under a
    directory in scope is taken from `git ls-tree -r --name-only` of `HEAD` and of `<tag>`, and a file not there at
    one of them counts 0 there. When the total at the release is larger than at the tag, ask whether to release or to
    trim the instructions first. Otherwise give the counts and ask nothing about them
  ```

- [x] After the paragraph "The human reads the section, corrects it and picks the version, ...", add (R5):

  ```markdown
  When the human decides to trim the instructions first, the release stops here and nothing of it is committed.
  Discard the section written in step 2 with `git restore CHANGELOG.md`, since the release made after the trim holds
  the trimming unit too, and its notes are written again from step 1.
  ```

- [x] Check with `grep -n "only the release notes\|asked only for the release" RELEASING.md` that nothing is left of
  the way for an agent asked only for the release notes, and that the way for one asked only to move this repository
  to a release already made is still in the paragraph after the list of steps (R6)
- [x] Run the count of the bullet once against `v8.5.0`, the last tag at `4f612b3`, and check that it gives a number
  for every file in scope at both and a total for each. Log the two totals in `record.md` as the check of the
  instruction, and not as a count for the unit's length (R5)
- [x] In the last paragraph of "Releasing" of `AGENTS.md`, replace "Read it when asked to make a release or to write
  the release notes, and follow it. Start neither unasked." with "Read it when asked to make a release, and follow it.
  Start none unasked." The first sentence of the paragraph, which says the release notes are part of how a release is
  made, stays (R6)
- [x] Commit `RELEASING.md` and `AGENTS.md` together as `feature-0122 Give the words of the instructions at step 3 of
  a release, and drop the way through it for the notes alone`

### 4. Finishing

- [x] Check every requirement against the tree: R1 by task 2's grep, R2 by task 1, R3 and R4 by the section of
  `AGENTS.md`, R5 by step 3 of `RELEASING.md` and the paragraph and list above it, R6 by `RELEASING.md` and
  "Releasing" of `AGENTS.md` (R1 to R6)
- [x] Check that no line changed by the unit is longer than 120 characters and that none holds an em dash
- [x] Run `npm test` and `npm run check-changes` after committing, and log in `record.md` how many tests passed and
  that the change check exited 0
- [x] Commit `record.md` with the log entries of the work as `feature-0122 Record the work`

## Trace

| Requirement | Tasks                      |
|-------------|----------------------------|
| R1          | 2, 4                       |
| R2          | 1, 4                       |
| R3          | 2, 3 (the `git log -S`), 4 |
| R4          | 2, 4                       |
| R5          | 3, 4                       |
| R6          | 3, 4                       |
