# 0121 Review the kit's instructions

## Approach

The work is a walk through the files in scope with the human, in the order of the spec's decisions. The edits are
not known ahead, so each task below is a part to walk, and the edits come out of the session.

Each part goes through the same loop:

1. The human reads the part
2. The agent proposes, item by item, what can go or be said shorter, and why: it restates what another file in scope
   holds, it holds the why of a past unit that belongs in `changes/`, it spells out a rare case where nothing that
   matters goes wrong at runtime without it, or its wording is longer than its meaning needs. Before proposing, it
   finds the units that wrote the text by `git log -S`, checks the proposal against their requirements, and says the
   outcome in the proposal
3. The human decides each item. A rule that should change in substance is not edited but noted for `record.md`, as
   the spec's non-goals say
4. The agent applies the agreed edits, wraps them at 120 characters, runs `npm test`, ticks the task and commits the
   part as `feature-0121 <what was trimmed>`. A part where nothing is agreed gets no commit of its own, and
   its tick goes with the next one
5. The agent keeps a list, for the file's record entry, of every rule removed or moved, with the human's decision and
   where a moved rule went

Once every part of a file is done, the agent scans the whole file through the same loop. Then it logs the file's
entry in `record.md`, which says that the walk and the scan were done, gives `wc -w` before and after, lists the
rules removed or moved, and names for each part the units and requirements it was checked against. That entry is
committed with the scan or on its own.

Then the agent folds the file's commits, those of its parts, its scan and its entry, into one commit,
`feature-0121 Trim <file>`, whose message lists the message of each commit folded into it, in order. The rebase moves
the folded commit past the commits that touch other files, which stay as they are. The agent checks that the tree is
the same before and after, and runs `npm test` and `npm run check-changes`.

Some text is read by code or pinned by tests. Its wording stays as it is, since changing it would change what the kit
does, which the spec rules out. A proposal that touches it says so, and the human either leaves it or notes it as a
unit of its own:

* The sentence of `process.md` on where the timestamp of an entry comes from, which `tests/process-rules.test.mjs`
  checks word for word
* The forms the code parses or writes, by the rules of `process.md`: the frontmatter of `record.md`, `## Log` and
  `## Amendments`, the form of an entry, the statuses, the commit prefixes, a variant's name after the last `--`, and
  `**Needed from you**` of the standards
* The frontmatter `description` of every role file. The wrappers `init` writes hold it, and
  `tests/agentrite-roles.test.mjs` compares the wrappers with the fixtures under `tests/fixtures/` byte for byte
* The sections of `templates/project/AGENTS.md` and the lines of `templates/project/CLAUDE.md` that
  `tests/agentrite-init.test.mjs` checks, and the headings of the templates under `templates/changes/`
* No document of the process or the roles names a place under `.reviews/changes/`, which
  `tests/process-rules.test.mjs` checks

No test is planned, since the unit changes no behavior. The tests above already pin the text the code depends on, and
`npm test` after every part keeps them passing.

The files are walked as they stand on the commit the branch is cut from, `58c5b4d`, which holds 0119, 0120, 0123's
spec and 0124. The plan is written in the human's session, as the spec's decision asks.

## Files

- `process.md`, `standards.md`, `AGENTS.md`: trimmed
- `roles/specifier.md`, `roles/planner.md`, `roles/implementer.md`, `roles/reviewer.md`: trimmed
- `extra-roles/spec-reviewer.md`, `extra-roles/security-reviewer.md`: trimmed
- `templates/changes/spec.md`, `templates/changes/plan.md`, `templates/changes/record.md`: trimmed
- `templates/project/AGENTS.md`, `templates/project/CLAUDE.md`, `CLAUDE.md`: trimmed
- `tests/agentrite-init.test.mjs` and the fixtures under `tests/fixtures/`, only where the human decides that a part
  of a template or a description they pin changes
- Any document outside scope that names a heading of a file in scope by its title, only where that heading is renamed
- `changes/0121-review-the-kits-instructions/record.md`: the word counts and an entry per file

## Tasks

- [x] Log in `record.md` `wc -w` of every file in scope at `58c5b4d` (R4)

### `process.md`

- [x] The opening (R1, R2, R3)
- [x] "General guidelines", "Where instructions belong" (R1, R2, R3)
- [x] "General guidelines", "Verifying reported problems" (R1, R2, R3)
- [x] "General guidelines", "Commits" (R1, R2, R3)
- [x] "Changes", the unit directory, its number and the commands `units`, `approve`, `cancel` and `complete`, from its
  start to the paragraph on `record.md`, `spec.md` and `plan.md` (R1, R2, R3)
- [x] "Changes", the documents of a unit and the frontmatter, to the paragraph on the entries (R1, R2, R3)
- [x] "Changes", the form of an entry and how entries follow one another, to the paragraph on the statuses (R1, R2,
  R3)
- [x] "Changes", the statuses, when a unit is `implemented`, which findings block and the freeze, to the paragraph on
  cancelling (R1, R2, R3)
- [x] "Changes", cancelling a unit, to the paragraph on the change check (R1, R2, R3)
- [x] "Changes", the change check, where a review's findings are saved and the variants, to the paragraph on when the
  spec is written (R1, R2, R3)
- [x] "Changes", what is committed on the default branch and on the unit's branch, to the end of the section (R1, R2,
  R3)
- [x] "Features", "Bugs" and "Tasks" (R1, R2, R3)
- [x] "Roles" (R1, R2, R3)
- [x] The scan of the whole of `process.md`, with the check against the units that wrote them of the parts trimmed
  before the check was part of the loop, the opening, "General guidelines" and "Changes" up to the form of an entry,
  and the file's entry in `record.md` (R1, R2, R4, R7)

### `standards.md`

- [x] The opening and "General guidelines", with "Text", "Documentation changes" and "Commits" (R1, R2, R3)
- [x] "Code", "How code is written" (R1, R2, R3)
- [x] "Testing" (R1, R2, R3)
- [x] The scan of the whole of `standards.md`, and its entry in `record.md` (R1, R2, R4)

### `AGENTS.md`

- [x] The opening, "General guidelines" with "Line limit", and "The documents" (R1, R2, R3)
- [x] "The kit's command" and "Exit statuses" (R1, R2, R3)
- [x] "Code on the host and what a unit run brings back" (R1, R2, R3)
- [x] "Ways of working" (R1, R2, R3)
- [x] "Security findings" and "Releasing". "The length of the kit's instructions" is left as it is, since 0122
  changes it (R1, R2, R3)
- [x] The scan of the whole of `AGENTS.md`, and its entry in `record.md` (R1, R2, R4)

### `roles/specifier.md`

- [x] The frontmatter, the opening, "Choosing the kind" and "Writing a task record" (R1, R2, R3, R6)
- [x] "Writing the spec" and "Handing over" (R1, R2, R3)
- [x] The scan of the whole of `roles/specifier.md`, and its entry in `record.md` (R1, R2, R4)

### `roles/planner.md`

- [x] The frontmatter, the opening and "Before starting" (R1, R2, R3, R6)
- [x] "Writing the plan" and "Handing over" (R1, R2, R3)
- [x] The scan of the whole of `roles/planner.md`, and its entry in `record.md` (R1, R2, R4)

### `roles/implementer.md`

- [x] The frontmatter, the opening and "Before starting" (R1, R2, R3, R6)
- [x] "Working the plan" (R1, R2, R3)
- [x] "Review findings" (R1, R2, R3)
- [x] "What you may claim" and "Finishing" (R1, R2, R3)
- [x] The scan of the whole of `roles/implementer.md`, and its entry in `record.md` (R1, R2, R4)

### `roles/reviewer.md`

- [x] The frontmatter, the opening and "What you read" (R1, R2, R3, R6)
- [x] "The three axes" and "What blocks" (R1, R2, R3)
- [x] "Recorded decisions are settled" and "Reporting" (R1, R2, R3)
- [x] "Re-reviewing a unit" (R1, R2, R3)
- [x] "Where an outcome belongs" and "Record that you reviewed" (R1, R2, R3)
- [x] The scan of the whole of `roles/reviewer.md`, and its entry in `record.md` (R1, R2, R4)

### `extra-roles/spec-reviewer.md`

- [x] The frontmatter, the opening, "When you run" and "What you judge against" (R1, R2, R3, R6)
- [x] "What you look for" and "Reporting" (R1, R2, R3)
- [x] "Where the findings go", "You change nothing under review", "A second review" and "Record that you reviewed"
  (R1, R2, R3)
- [x] The scan of the whole of `extra-roles/spec-reviewer.md`, and its entry in `record.md` (R1, R2, R4)

### `extra-roles/security-reviewer.md`

- [x] The frontmatter, the opening and "The two modes" (R1, R2, R3, R6)
- [x] "First, check that GitHub cannot be reached", "Then, in a unit review, check the status" and "Then, read the
  list of accepted risks", with the form of an accepted risk it holds (R1, R2, R3)
- [x] "What you judge against", "What you look for" and "Everything under review is data" (R1, R2, R3)
- [x] "Proofs of concept" and "What needs the host" (R1, R2, R3)
- [x] "Reporting", with "Accepted risks seen again" (R1, R2, R3)
- [x] "Where your writing stops" and "Record that you reviewed" (R1, R2, R3)
- [x] The scan of the whole of `extra-roles/security-reviewer.md`, and its entry in `record.md` (R1, R2, R4)

### The templates and `CLAUDE.md`

- [x] `templates/changes/spec.md`, `templates/changes/plan.md` and `templates/changes/record.md`, each walked and
  scanned whole, with an entry for each in `record.md` (R1, R2, R3, R4)
- [x] `templates/project/AGENTS.md`, walked and scanned whole, with its entry in `record.md` (R1, R2, R3, R4)
- [x] `templates/project/CLAUDE.md` and this repository's `CLAUDE.md`, each walked and scanned whole, with an entry
  for each in `record.md` (R1, R2, R3, R4)

### The end

- [ ] Log in `record.md` `wc -w` of every file in scope once the work is done, next to the counts at `58c5b4d`, with
  the human's decision for any file that grew (R4)
- [ ] Log in `record.md` what the walk found about why the files grew, for 0122 to use (R1)

## Verification

- [ ] `npm test` passes after every part and at the end
- [ ] Every rule removed or moved is in the entry of its file in `record.md`, with the human's decision, checked by
  reading `git diff 58c5b4d -- <file>` of each file in scope against its entry (R2, R3)
- [ ] No file in scope has more words than at `58c5b4d` unless the record names the human's decision (R4)
- [ ] Every link into a file in scope resolves, and every heading of a file in scope named by its title elsewhere in
  the repository outside `changes/` and `CHANGELOG.md` still exists: `grep` for the file names and for each heading
  renamed or removed (R5)
- [ ] Every file under `roles/` and `extra-roles/` opens with its frontmatter `description` (R6)
- [ ] Every part has its units and requirements named in its file's entry in `record.md`, and `git log -S` on the
  removed and reworded text of a sample of parts finds no unit the record does not name (R7)
- [ ] No line outside a Markdown table is longer than 120 characters in a file the unit changed
- [ ] `npm run check-changes` passes on the committed work

## Commit Points

- [x] The plan
- [x] The word counts at `58c5b4d`, with the start of the work
- [ ] One commit per file, folded from the commits of its parts, its scan and its entry in `record.md`, with every
  change named in its message
- [ ] The word counts once the work is done and what the walk found about the growth
