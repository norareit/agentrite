# 0125 Several reviewers, merged into one review

## Approach

The work falls in four parts, each with its tests before its code.

1. **`complete` reads the last review that is not a source review.** `agentrite-log-forms.mjs` learns two more forms
   of an entry: the opening of a source review, ``reviewed the unit at `<commit>` for merging``, and the opening of
   the review-merger's entry, ``merged the reviews of the unit at `<commit>` ``, with the one `Blocking findings:`
   sentence the reviewer's entry has. `agentrite-complete.mjs` takes as the last review the last entry of the run of
   the reviewer or the review-merger that is not a source review, checks the opening of that entry by its own role,
   and refuses a run whose source reviews stand after the last review, or that holds source reviews and no last
   review (R16, R17).
2. **The orchestrator.** `agentrite-definition.mjs` gains one exported function that gives, for a list of steps, the
   indexes of the reviewer steps of the unbroken run directly before each step of the review-merger. The parse uses
   it to refuse a definition by R14, after each list of steps has parsed, and the orchestrator uses it to mark a
   planned step as merged. `agentrite.mjs` adds to the prompt of a merged reviewer step one sentence that says the
   review-merger merges its review, and to the prompt of a review-merger step one sentence on what its `findings`
   hold (R13). Sessions are kept by role, harness and model, in memory and in `state.json`, where a session gains
   `model` and one without it, from a run before this unit, is read and continued by no step (R20).
3. **`init`.** The template `templates/project/agentrite.json` gains `review-merger` after the four roles, with the
   path of the kit's `roles/review-merger.md`, which `init` copies into `roles`. Nothing makes it a role `roles` must
   hold (R19). The repository's own `agentrite.json` is judged against the installed release, as "The kit's own copy
   of the kit" of `CONTRIBUTING.md` says, and is not changed: it takes the role when a release with it is installed.
4. **The documents.** The new role file, the reviewer's, the implementer's, the spec-reviewer's and the security
   reviewer's role files, `process.md`, `ORCHESTRATOR.md`, `COMMANDS.md` and `SETUP.md`, by R18, and the row of
   `roles/` in "What is here" of `README.md`, which would otherwise name four role files where the directory holds
   five.

The role file of the review-merger is written first, in part 3, since the template names it and the tests of `init`
read the role files of the kit's checkout.

The texts the command adds to a prompt are decided here, so that the tests can pin them:

* To a merged reviewer step, after the step's own `prompt`: `The review-merger merges your review of this round, so
  make it a source review, a review made for merging, as your role file says.`
* To a step of the review-merger, after the step's own `prompt`: `Give as "findings" the open findings of the merged
  review, each by its label in the merged review, with whether it blocks.`

The two refusals of R14 are written with `jsonFault` of `agentrite-json.mjs`, as the other faults of a definition:

* At the path of the merger step's `role`, as `steps[1].repeat.steps[2].role`, with the must `a role other than
  review-merger here, since a step of the review-merger directly follows a reviewer step in the same list of steps`
* At the path of a merged reviewer step's `stopWhen`, with the must `nothing here, since the review-merger merges the
  review of this reviewer step, and a reviewer step whose review is merged holds no stopWhen`

The refusals of R17 in `complete`, where `<run>` is the run as the command names it today:

* A source review after the last review: `the reviews of <run> since the last review, at <timestamp>, have not been
  merged, and a run of the review-merger lets the command go on`
* Source reviews and no last review: `the reviews of <run> have not been merged, and a run of the review-merger lets
  the command go on`

## Files

- `scripts/agentrite-log-forms.mjs`: the forms of a source review and of the review-merger's entry
- `scripts/agentrite-complete.mjs`: the last review by R16, its opening by its role, the refusals of R17
- `scripts/agentrite.mjs`: `complete` passes the role's opening on; the prompt texts of R13; sessions by model in
  `ended` and in the message of `withSessionOfForm`
- `scripts/agentrite-definition.mjs`: the merged reviewer steps of a list, and the refusals of R14
- `scripts/agentrite-orchestrate.mjs`: `Planned` gains `merged`; `sessionKey` and `resumePosition` take the model
- `scripts/agentrite-outcome.mjs`: the two prompt texts, as exported constants beside `RESUMED`
- `scripts/agentrite-runs.mjs`: a session of `state.json` may hold `model`
- `templates/project/agentrite.json`: `review-merger` after the four roles
- `roles/review-merger.md`: new, R1 to R6, R11 and R12 by pointer to `process.md`
- `roles/reviewer.md`: R7 to R10, and R12
- `roles/implementer.md`: R15
- `extra-roles/spec-reviewer.md`, `extra-roles/security-reviewer.md`: R12
- `process.md`: R11, R12 and the last review of the rule for `implemented`
- `ORCHESTRATOR.md`, `COMMANDS.md`, `SETUP.md`, `README.md`: R18, and the row of `roles/`
- `tests/agentrite-log-forms.test.mjs`, `tests/agentrite-complete.test.mjs`, `tests/agentrite-definition.test.mjs`,
  `tests/agentrite-orchestrate.test.mjs`, `tests/agentrite-runs.test.mjs`, `tests/agentrite-init.test.mjs`,
  `tests/process-rules.test.mjs`: the tests below, and the expectations of existing tests that the changes move, as
  the lines `init` prints for the wrappers of the new role and the sessions of `state.json` with `model`

## Tasks

### Part 1: `complete`

- [x] In `tests/agentrite-log-forms.test.mjs`, test a function that tells a source review: true for a reviewer's text
  that opens ``reviewed the unit at `1a2b3c4` for merging`` with no `Blocking findings:` sentence, false for a
  review's text without `for merging`. Test that `reviewForm` reads the review-merger's text, ``merged the reviews of
  the unit at `<commit>` `` with its `Blocking findings:` sentence, given the role `review-merger`, and refuses that
  text given the role `reviewer` and a reviewer's text given the role `review-merger` (R7, R16)
- [x] In `tests/agentrite-complete.test.mjs`, unit tests of `lastReview`: it takes an entry of the review-merger
  after the reviewer's; it passes over a source review of the reviewer to the review before it; it refuses, with the
  first message of R17, a run whose source review stands after the last review; it refuses, with the second, a run
  of source reviews alone; it keeps the message of a run with no review at all. `reviewOpening` gives
  `as the review-merger` for an entry of the review-merger (R16, R17)
- [x] In `tests/agentrite-complete.test.mjs`, end-to-end tests of the command, in the form of those already there: a
  run of two source reviews and a merge entry, then nothing outside the unit, is set to implemented on the merge
  entry, whose commit the completion entry names; a code commit after the merge entry is refused by the check of the
  commits, read by the opening `as the review-merger`; a source review committed after the merge entry is refused by
  R17 (R16, R17)
- [x] Commit the tests of part 1, and see them fail
- [x] In `scripts/agentrite-log-forms.mjs`, add the source review's opening and the merger's opening, export the
  function that tells a source review, and give `reviewForm` the role whose opening it reads (R7, R16)
- [x] In `scripts/agentrite-complete.mjs`, make `lastReview` take the entries of the reviewer and the review-merger,
  the source reviews apart, refuse by R17, and give the role of the entry; make `reviewOpening` use the entry's role;
  in `scripts/agentrite.mjs`, keep `complete` reading the entry through them (R16, R17)
- [x] Run `npm test`, and commit part 1

### Part 2: the orchestrator

- [ ] In `tests/agentrite-definition.test.mjs`: the reviewer steps directly before a step of the review-merger, in a
  repeat and in the top-level list, are given as merged, every one of an unbroken run of them, and a reviewer step
  before another step, or in another list, is not; a definition whose review-merger step stands first in its list, or
  after a step of another role, is refused at its `role` with the must above; a merged reviewer step with `stopWhen`
  is refused at its `stopWhen`; a reviewer step with `stopWhen` that is not merged is taken (R13, R14)
- [ ] In `tests/agentrite-orchestrate.test.mjs`: a definition of two reviewers and the review-merger in a repeat runs
  with the merged sentence in the prompt of each reviewer step and the findings sentence in the prompt of the merger
  step, and in neither prompt of a step of another role; the rerun of a resume at a merged reviewer step gets the
  sentence too; `until` is judged on the merger step's outcome as the last step of its round (R13)
- [ ] In `tests/agentrite-orchestrate.test.mjs`: two reviewer steps of one role and harness on two models start two
  sessions, and each continues its own in the next round; `state.json` holds each session with `role`, `harness`,
  `model` and `session`, in that order; a resume continues the session of the step's role, harness and model; a
  resume of a `state.json` whose session has no `model` starts a new session for the step (R20)
- [ ] In `tests/agentrite-runs.test.mjs`: a session of `state.json` with `model` is taken, one without it is taken,
  and a `model` that is not a string that is not empty is refused at its place (R20)
- [ ] Commit the tests of part 2, and see them fail
- [ ] In `scripts/agentrite-definition.mjs`, export the name `review-merger`, the function that gives the merged
  reviewer steps of a list, and refuse by R14 after each list of steps has parsed, at the top level and in a repeat
  (R13, R14)
- [ ] In `scripts/agentrite-orchestrate.mjs`, give `Planned` a `merged` flag from that function, for the step's list
  (R13)
- [ ] In `scripts/agentrite-outcome.mjs`, add the two prompt texts; in `runStep` of `scripts/agentrite.mjs`, add the
  merged text to the prompt of a merged step and the findings text to the prompt of a step of the review-merger,
  after the step's own `prompt` and before the words of a resume (R13)
- [ ] In `scripts/agentrite-orchestrate.mjs`, key a session by role, harness and model, in `sessionKey` and in
  `resumePosition`, where a session with no model is keyed so that no step finds it; in `scripts/agentrite.mjs`, keep
  and replace a session in `ended` by role, harness and model, write `model` into `state.json`, and name the model in
  the message of `withSessionOfForm`; in `scripts/agentrite-runs.mjs`, take an optional `model` in a session (R20)
- [ ] Run `npm test`, and commit part 2

### Part 3: `init`

- [ ] Write `roles/review-merger.md`, with front matter whose description says that it merges the source reviews of
  a round into one review, changes nothing else under review, and is used directly after the reviewers whose reviews
  it merges. Its body says what R2 to R6 say: which source reviews it merges and which it leaves out, and that it
  reads only files of its own run; that every source finding is in exactly one merged finding, naming its sources;
  the rules on duplicates, on two findings of the review before and on contradicting findings; the table after the
  frontmatter, with its rows, columns and cells; when a merged finding blocks, and that it drops none and softens
  none; the labels, and settled, corrected and open; the note of a late planned test; the saving of the merged
  review with the prefix `merged`, pointing to `process.md` for the name and the frontmatter; the record entry, its
  opening, its `Blocking findings:` sentence, what it names, and its commit alone as the reviewer commits its entry;
  the refusals with `needs-human` for a file outside the unit that differs, and for a decision of the human of its
  run made after the oldest source review; and the outcome `failed` when there is no source review to merge (R1 to
  R6, R12)
- [ ] In `tests/agentrite-init.test.mjs`, test that `init` with no `agentrite.json` writes `roles` with the four
  roles and then `review-merger`, with the path `node_modules/agentrite/roles/review-merger.md`, and its wrappers; and
  that a project whose `agentrite.json` has no `review-merger` is still taken by `init` and `refresh` (R19)
- [ ] Commit the test, and see it fail
- [ ] Add `review-merger` to `roles` of `templates/project/agentrite.json`, after `reviewer`, and move the
  expectations of existing tests that the new role changes, such as the files `init` lists (R19)
- [ ] Run `npm test`, and commit part 3

### Part 4: the documents

- [ ] In `process.md`, say what R11 and R12 say: the frontmatter of every file of a review and its keys, and the name
  `<prefix>-<instant>-<model>.md`, with `--<name>` before `.md` on a variant's branch, `<prefix>` from the role file,
  `<instant>` from `date -u +%Y-%m-%dT%H%M%SZ`, and `<model>` with `/` and runs of `-` written as one `-`; and in the
  rule for `implemented`, that the last review of the run is the last review entry of the run that is not a source
  review. Merge this into the existing paragraphs on `.reviews` and on a variant's file rather than adding a section
  (R11, R12, R18)
- [ ] In `tests/process-rules.test.mjs`, test that `process.md` names the keys `harness`, `model`, `variant`,
  `commit`, `kind`, `from`, `merging` and `sources`, and the form `<prefix>-<instant>-<model>.md` (R11, R12)
- [ ] In `roles/reviewer.md`: a source review and its record entry, with no `Blocking findings:` sentence; when a
  reviewer makes one; that it reads no other source review, is full when the run holds no last review and otherwise a
  delta of the last review, verifying every finding of it; its labels; that any other review is made as today; and
  the prefix `review`, pointing to `process.md` for the name and the frontmatter, in place of its own rule on the name
  (R7 to R10, R12)
- [ ] In `roles/implementer.md`: findings come from the last review as `process.md` defines it, never from a source
  review, and the labels of declines and decisions are that review's (R15)
- [ ] In `extra-roles/spec-reviewer.md`, the prefix `spec-review` in place of its name with the instant; in
  `extra-roles/security-reviewer.md`, the prefixes `security-review` and `security-audit` in place of the names that
  held the commit, the audit still saved in `.reviews/security-audits/`, and the record entry taking `<commit>` from
  the `commit` of the frontmatter. Both point to `process.md` for the rest (R12)
- [ ] In `ORCHESTRATOR.md`, under "The definition": a definition that runs two reviewers and the review-merger in a
  repeat; what the merged reviewers and the merger step are told (R13); the two refusals (R14); and that a session is
  continued by role, harness and model, also in what a resume continues and in what `state.json` holds of a session
  (R20). In `COMMANDS.md`: the refusals of R14 in "agentrite orchestrate"; the role `init` writes in "agentrite
  init"; the last review by R16, the two openings of a source review and of the merger's entry, and the refusals of
  R17 in "agentrite complete"; and a row of the table at the top where its words change. In `SETUP.md`: the default
  file with `review-merger`, and under "Updating a project to a newer kit" the line a project adds to `roles` to have
  it. In `README.md`, the row of `roles/` in "What is here" names the review-merger (R18)
- [ ] For every passage of a file in scope of "The length of the kit's instructions" that this part shortens or
  rewords, among them the reviewer's and the spec-reviewer's and the security reviewer's rules on the name of a file
  and the rule for `implemented` in `process.md`, find the commits that wrote it by `git log -S`, check the change
  against the requirements of their units, and name the units and commits in `record.md`
- [ ] Check every changed file for the line limit of 120 characters, and that no document holds HTML
- [ ] Run `npm test`, and commit part 4

## Verification

- [ ] `npm test` passes on the final tree, and its result is logged in `record.md`
- [ ] `npm run check-changes` passes on the final tree
- [ ] Every requirement R1 to R20 is traced to a ticked task above, and the trace is logged in `record.md`

## Commit Points

- [x] The tests of part 1, before its code
- [x] The code of part 1
- [ ] The tests of part 2, before its code
- [ ] The code of part 2
- [ ] The role file of the review-merger and the test of `init`, before the template
- [ ] The template and the moved expectations of part 3
- [ ] The documents of part 4, with the test of `process.md`
