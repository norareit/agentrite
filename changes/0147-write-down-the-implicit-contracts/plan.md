# 0147 Write down the implicit contracts

## Approach

The unit writes `CONTRACTS.md` at the root, one entry per contract, and a test file `tests/contracts.test.mjs` with
one test or more per entry that has code on one side. Every assertion of that file has a message that opens with the
entry's id and `of CONTRACTS.md`, as `C3 of CONTRACTS.md: ...`, so that a failure leads to the entry (R6). Where one
side is the text of an instruction file, the test reads the form from that text, as the fenced example entry of
`roles/reviewer.md`, and gives it to the code that reads it, as `logEntries` and `reviewForm` of
`scripts/agentrite-log-forms.mjs`. Where both sides are code, the test drives the code that writes the form into the
code that reads it. A fenced example is read out of its role file by the heading of the section that holds it, so
that a change of the example, and not only of the code, fails the test.

The inventory is made by the two searches of R5 before the document is written, and the record names each search by
its command and its paths, so that the reviewer can run it again. The seed below is what the planning found; the
searches add to it and do not drop from it unless they show a seed is a non-goal, which the record then says.

The reading of one point of the spec, logged in `record.md` with this plan: the non-goal on a command's output to the
person who runs it gives as its reason that no role reads that output, so it covers only output that no role relies
on. The listing of `npx agentrite units`, which `process.md` tells an agent to run rather than read the records, is
relied on by a role and is an entry (C17). This is `F9` of the last spec review, left open at the approval.

### The entries known before the searches

Each line is an entry, by the id it takes. The ids are given in this order and never change once the document is
committed (R3). An entry the searches add takes the next free id.

| Id  | The form                                                                                                         | Writer, and who relies on it                                                    | Code that reads or writes it                                                                                       | Test |
|-----|------------------------------------------------------------------------------------------------------------------|---------------------------------------------------------------------------------|--------------------------------------------------------------------------------------------------------------------|------|
| C1  | The frontmatter of `record.md`: `kind`, `status`, `timestamp`, `supersedes`                                      | `templates/changes/record.md`, every role, `approve`, `cancel`, `complete`, `log` | `recordFields` of `agentrite-record.mjs`, `fieldFrom` and `statusFrom` of `check-changes.mjs`, `unitFrom` of `agentrite-units.mjs`, the loop over the record in `container/unit-clone.sh` | yes  |
| C2  | An entry of `## Log` and `## Amendments`: the bare timestamp, `[<author>]`, `as the <role>`, the variant's phrase | every role and the human, through `npx agentrite log`; read by `complete`, `check-changes.mjs` | `logEntry` of `agentrite-log.mjs`, `logEntries` of `agentrite-log-forms.mjs`, `entriesOf` of `check-changes.mjs` | yes  |
| C3  | The reviewer's entry: the opening ``reviewed the unit at `<commit>` `` and one `Blocking findings:` sentence    | the reviewer; read by `complete`                                                | `reviewForm`, `REVIEW_OPENING`, `BLOCKING_SENTENCE`, `reviewAddingCommit` of `agentrite.mjs`                       | yes  |
| C4  | A source review's entry: the opening with `for merging`, and no `Blocking findings:` sentence                   | the reviewer making a source review; read by `complete`                         | `isSourceReview`                                                                                                   | yes  |
| C5  | The review-merger's entry: ``merged the reviews of the unit at `<commit>` `` and the sentence of C3             | the review-merger; read by `complete`                                           | `reviewForm(text, 'review-merger')`                                                                                | yes  |
| C6  | The implementer's proposed decline: ``proposed to decline `<label>`: ``                                          | the implementer; read by `complete` and the human                               | `proposedDecline`                                                                                                  | yes  |
| C7  | The human's decision on a proposed decline: `[human]`, ``decided the proposed decline of `<label>`: ``          | the human, or an agent for the human; read by `complete`, the implementer, the reviewer | `declineDecision`                                                                                           | yes  |
| C8  | Every review after the first in a run accounts for every finding still open of the review before it, and its `Blocking findings:` sentence lists all still open | the reviewer and the review-merger; relied on by `complete`, which reads the last review alone | `agentrite-complete.mjs` | yes |
| C9  | A label is never used for two findings within a run                                                              | the reviewer and the review-merger; relied on by `complete`, which pairs declines and decisions by label, and by the implementer and the human | `agentrite-complete.mjs` | yes |
| C10 | The block a role ends its work with: one fenced block marked `json` with the keys of the outcome               | every role run by the orchestrator, told by the prompt; read by the orchestrator and `runs` | `outcomeRequest`, `readOutcome`, `readOutcomeText` of `agentrite-outcome.mjs`                          | yes  |
| C11 | The `**Needed from you**` list, last in a message, and its items matching `questions` and `afterwards`          | every role; read by the human                                                   | `outcomeRequest` states it to the agent, no code reads it                                                          | yes, of the two statements |
| C12 | The names and the frontmatter of the files of `.reviews`, and the `security-` prefix                            | the reviewer, the review-merger, the spec-reviewer, the security reviewer; read by the implementer, the reviewer, the review-merger and the human | none reads them                                         | no   |
| C13 | The numbering of "Beyond the request" and `BTR<n>`, with the line `BTR<n>: taken, now R<m>`                     | the specifier, from `templates/changes/spec.md`; read by the human              | none                                                                                                               | no   |
| C14 | The front matter of a role file: `description`, on one line or folded, and `parallelizable`                    | `roles/`, `extra-roles/` and a project's role file; read by `roles`, `refresh` and the orchestrator | `parseRoleFrontMatter` of `agentrite-roles.mjs`                                    | yes  |
| C15 | The commit prefix of a unit, `feature-<number>`, `bugfix-<number>`, `task-<number>`                             | every role; read by `log`                                                        | `commitPrefix` of `agentrite-record.mjs`, `UNIT_PREFIX` and `logMessage` of `agentrite-log.mjs`                    | yes  |
| C16 | No `Co-Authored-By` and no `Claude-Session` trailer in a commit message                                         | every role; refused by the commit-msg hooks                                     | `offendingLines` of `container/check-commit-message.mjs`                                                           | yes  |
| C17 | The listing of `npx agentrite units --open` and `npx agentrite units <number>`, its status column               | the command; read by a role, as `process.md` tells it                           | `parseUnitsArgs` and `unitsListing` of `agentrite-units.mjs`                                                       | yes  |
| C18 | A task of `plan.md` as a checkbox `- [ ]`, ticked as `- [x]`                                                     | the planner, from `templates/changes/plan.md`, and the implementer; read by `complete` and `check-changes.mjs` | `untickedTaskCount` of `check-changes.mjs`                                          | yes  |
| C19 | The requirement numbers `R<n>` and the finding labels by axis, `S<n>`, `P<n>`, `C<n>`, that the plan, the review and the record name | the specifier and the reviewer; read by the planner, the implementer, the reviewer and the human | none                                                  | no   |
| C20 | The branch of a unit: its kind's prefix, a hyphen, its directory name, and `--<variant>` | the sandbox or the session; read by `complete`, `variantOf` and `unit-clone.sh` | `runOfBranch`, `variantOf` | yes |
| C21 | The commit of a review entry, and every commit after it, touches no file outside the unit's directory | the reviewer and the review-merger; read by `complete` | `filesOutside`, `reviewAddingCommit` | yes |
| C22 | The unit directory `<number>-<name>` and its documents | the specifier and the planner; read by `units`, `approve`, `complete`, `check-changes.mjs` | `isUnitDirectory`, `planRefusal` | yes |
| C23 | The entry an extra role writes, as `as the <name>` | the extra role; read by the reviewer | none | no |
| C24 | `.reviews/security-accepted.md` | the human; read by the security reviewer | none | no |
| C25 | What the orchestrator adds to a prompt: the source review, the group and the merger's findings | the orchestrator; relied on by the reviewer, the review-merger and the roles of a group | `MERGED_REVIEW_REQUEST`, `GROUP_REQUEST`, `MERGER_FINDINGS_REQUEST` | yes |
| C26 | The list `.agentrite/instructions.md` | the kit; read by every role | `instructionsList`, `agentsNamesList` | yes |
| C27 | The spec-reviewer's `F<n>` labels and entry | the spec-reviewer; read by the specifier, the human and the next spec-reviewer | none | no |
| C28 | The security reviewer's `SEC<n>` labels, advisory fields and entry | the security reviewer; read by the human | none | no |
| C29 | The log entry that a bug needs no plan | the planner; read by the implementer | none | no |
| C30 | Markdown as `npx agentrite wrap` leaves it | every role; refused by the `pre-commit` hook | `wrapMarkdown` | yes |

The binding of each entry (R2) is written in the document: C3, C4 and C8 bind the reviewer, C5 the review-merger, C6
the implementer, C8 and C9 the reviewer and the review-merger, and C1, C2, C10, C11, C14, C15 and C16 bind every role
that writes or relies on the form. The rest bind the roles they name.

## Files

- `CONTRACTS.md`: new, the inventory, one section per entry
- `tests/contracts.test.mjs`: new, the tests of the entries with code on one side
- `tests/agentrite-orchestrate.test.mjs`: the assertions of the end-to-end test of the prompts of a merged round open
  with `C25 of CONTRACTS.md`, so that the delivery of the notices to the prompts is guarded and named
- `tests/agentrite-orchestrate-group.test.mjs`: a test that opens with `C25 of CONTRACTS.md` and asserts that the
  prompt of a step of a group holds the request of a group and the prompt of the step after the group does not
- `tests/package-documents.test.mjs`: `CONTRACTS.md` joins the loop of documents the package ships and the exact list
  of the `files` that the package holds
- `package.json`: `CONTRACTS.md` in `files`
- `roles/reviewer.md`: the file name of the example entry gets the model, as
  `review-2026-11-22T140100Z-openai-gpt-6.2-sol.md`
- `README.md`: a row of "What is here" and a line of "The documents"
- `AGENTS.md`: a row of the table of "The documents"
- `SETUP.md`: "Replacing a role or the standards" and "Adding a role"
- `changes/0147-write-down-the-implicit-contracts/record.md`: the searches, the reading of the spec, the `git log -S`
  check of the correction and the suites' results

## Tasks

- [x] Run the code search of R5: every place under `scripts/`, `container/` and `templates/project/` that reads a
  document of a unit, a file of `.reviews`, a role file, a commit message or the response of an agent. Start from
  `grep -rnE "record\.md|spec\.md|plan\.md|\.reviews|readOutcome|parseRoleFrontMatter|logEntries|%s|%B|readFileSync"`
  over those paths and follow each hit to the function that interprets the text. Log in `record.md` the commands and
  the paths searched, and the readers found, each with the entry it belongs to or the non-goal it falls under (R5)
- [x] Run the text search of R5: read `process.md`, `standards.md`, every file under `roles/` and `extra-roles/` and
  the templates under `templates/` for each passage that tells a piece to write something in a fixed form or to rely
  on what another piece wrote, and trace each form found to every place in the code that reads it. Log in
  `record.md` the files read and the forms found that the seed above lacks (R5)
- [x] Add to the seed of the Approach each contract the two searches found that it lacks, with the next free id, and
  decide for each new one with code on one side what its test checks (R4, R5)
- [x] Write `tests/contracts.test.mjs`, every assertion message opening with `<id> of CONTRACTS.md:`, holding at
  least these (R6):
    - C1: the frontmatter of `templates/changes/record.md`, its placeholders replaced by `feature` and `draft`, gives
      `kind` and `status` to `recordFields`, `statusFrom` and `unitFrom`, and the field names that `process.md` lists
      for the frontmatter are those the readers take
    - C2: each example entry of `## Log` that `process.md` gives in its fenced block parses by `logEntries` to its
      timestamp, author and role, and an entry that `logEntry` writes with a role and a variant parses back to the
      same author, role and variant by `logEntries` and is one entry to the entry reader of `check-changes.mjs`
    - C3: the example entry of the fenced block of "Record that you reviewed" of `roles/reviewer.md` parses by
      `logEntries` with the role `reviewer`, and `reviewForm` gives its commit and its blocking labels
    - C4: an entry opened as `roles/reviewer.md` gives the opening of a source review, with no `Blocking findings:`
      sentence, is a source review to `isSourceReview`, the opening read from the text of the role file
    - C5: the form of the entry `roles/review-merger.md` gives parses by `reviewForm` with the role `review-merger`
    - C6 and C7: the two example entries of `roles/implementer.md` parse by `proposedDecline` and `declineDecision` to
      the label `C2` and the decision `to be fixed`
    - C8: `roles/reviewer.md` still requires the `Blocking findings:` sentence to list every blocking finding still
      open after the review, and `complete` on a record whose earlier review blocks `S1` and whose last review says
      `Blocking findings: none.` is not refused for `S1`, through the same entry point
      `tests/agentrite-complete.test.mjs`
      drives
    - C9: `complete` pairs a proposed decline with the human's decision by its label, so that a decision on a label
      settles the proposed decline of that label and no other, driven as for C8
    - C10: the keys `outcomeRequest` names are those `readOutcomeText` requires, and an outcome built of those keys
      in one block marked `json` is read as an outcome
    - C11: `outcomeRequest` and `process.md` both name the line `**Needed from you**`
    - C14: every role file under `roles/` and `extra-roles/` parses by `parseRoleFrontMatter`, and so do the three
      examples of front matter that "Replacing a role or the standards" of `SETUP.md` gives
    - C15: `commitPrefix` of each kind is the prefix `process.md` names, and `logMessage` takes a subject that opens
      with it
    - C16: each trailer named by the commits section of `standards.md` is refused by `offendingLines`
    - C17: `parseUnitsArgs` takes the two command lines `process.md` gives, and `unitsListing` shows the status of a
      unit
    - C18: `untickedTaskCount` counts the tasks of `templates/changes/plan.md`
    - a test for each entry the searches added that has code on one side
- [x] Add `CONTRACTS.md` to the documents of the loop in `tests/package-documents.test.mjs` that the package ships
  as a file at the root (R8)
- [x] Run `npm test` and check that the only failures are the test of `tests/package-documents.test.mjs` for
  `CONTRACTS.md` and none of `tests/contracts.test.mjs`, which pin forms that hold today. A test of
  `tests/contracts.test.mjs` that fails shows a contract broken today: log it in `record.md` and stop, since fixing
  it changes a form, which is a non-goal (R6)
- [x] Write `CONTRACTS.md`: a short opening that says what an entry is, that an id never changes and is never given
  again, how a project replacing or adding a role finds the entries that bind it, and then one section per entry,
  headed by its id and a name, as `## C3 The reviewer's entry`, with the six fields of R2 in this order: the form,
  who writes and who relies on it, where each side is stated by file and line or where it is implied, what breaks,
  the roles it binds, the test by its file and name or that none does and why (R1 to R4, R6). Name the lines as they
  are at the commit the document is written on, and say for C12, C13 and C19 that no code reads or writes them
- [x] In the C8 and C9 entries, state everything the paragraph of `SETUP.md` that R10 removes requires: the reviewer's
  entry and the implementer's proposed decline are written in their forms because `complete` reads them, every
  review after the first in a run accounts for every finding still open of the review before it, and a label is
  never used for two findings within a run, binding a project's own reviewer and implementer (R10)
- [x] Correct the name of the review file in the example entry of `roles/reviewer.md` to
  `review-2026-11-22T140100Z-openai-gpt-6.2-sol.md`, the model of the example's author by `process.md`. Check the
  change by `git log -S'review-2026-11-22T140100Z.md' -- roles/reviewer.md`, which finds `3c005c41` of unit 0117,
  against the requirements of 0117, and log the check in `record.md`. Add no test (R7)
- [x] Add `CONTRACTS.md` to `files` of `package.json` (R8)
- [x] Add a row for `CONTRACTS.md` to "What is here" of `README.md`, and a line to "The documents" of `README.md`
  with the question it answers: which forms does one piece of the kit write and another rely on, and what binds a
  role of a project (R8)
- [x] Add a row for `CONTRACTS.md` to the table of "The documents" of `AGENTS.md`, its question and what goes in it,
  and no other text on when to read it (R9)
- [x] In "Replacing a role or the standards" of `SETUP.md`, remove the paragraph that opens "A project's own reviewer
  and implementer files", and say instead that a project's own role file follows the entries of `CONTRACTS.md` that
  name the role it replaces and the entries that bind every role that writes or relies on a form, for each form it
  writes or relies on, and that it may point to an entry rather than restate it. In "Adding a role", say that an
  added role's file follows the entries that bind every role that writes or relies on a form, for each form it writes
  or relies on (R10)
- [x] Check that every requirement of the spec has a task done and every entry of `CONTRACTS.md` with code on one
  side has a test that names its id, and log the check in `record.md` (R4, R6)

## Verification

- [x] `npm test` passes on the final tree, and its result is logged in `record.md`
- [x] Changing a form on one side fails its test with a message that names the entry: for C3, alter the example entry
  of `roles/reviewer.md` in the working tree, as `Blocking findings` without the colon, run
  `node --test tests/contracts.test.mjs`, see the failure name `C3 of CONTRACTS.md`, and restore the file. Log it
- [x] `npx agentrite wrap` on the changed Markdown files leaves them as they are, and no line outside a table exceeds
  120 characters
- [x] For every entry of `CONTRACTS.md` whose Guarded by field names a test, and for each separate thing it covers,
  break the form or its delivery to its reader alone in a scratch copy of the tree, run its test, and see that the
  first failing assertion names the entry. Fix each case that passes or fails unlabelled, and log what was broken and
  what failed. A change to how the reading code acts on a form it has read is left to that code's own tests, as R6
  says
- [x] `npm run check-changes` passes after the last commit

## Commit Points

- [x] The tests: `tests/contracts.test.mjs` and the change of `tests/package-documents.test.mjs`, with the searches
  logged in `record.md`
- [x] `CONTRACTS.md`, `package.json`, the corrected example of `roles/reviewer.md`, and the changes of `README.md`,
  `AGENTS.md` and `SETUP.md`
