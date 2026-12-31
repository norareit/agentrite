# Contracts

A contract is a form that one piece of the kit writes in the course of the process and that another piece relies on. The
pieces are the roles, the human, the commands and the templates, and the orchestrator is one of those that relies on a
form. A contract is an entry here whether the files of its sides state it or not. Each entry answers what is written and
by whom, who relies on it, where each side is stated, what breaks when one side changes and the other does not, which
roles it binds, and which test guards it.

* An id never changes and is never given to another entry, also when an entry is removed. A removed entry stays as a
  heading with the line `Removed`
* A Markdown file is cited by the innermost heading its text stands under, and text above the first heading by words, as
  "the frontmatter" or "the opening". A code file is cited by its name, with line numbers where the citation gives them.
  A line number is the one of the commit this document was last written on. Search for the text where a line has moved
* A side that is `implied` is not stated in the file named, where it would be. The test of the entry, where it has one,
  is what keeps the two sides together
* A test is in `tests/contracts.test.mjs`, whose failure message opens with the id of its entry and `of CONTRACTS.md`. A
  contract that no code reads or writes has no test, and the entry says so
* A project that replaces a role of the kit reads the entries whose `Binds` names that role. A project that adds a role,
  or replaces one, reads also the entries whose `Binds` is every role that writes or relies on the form, for each form
  its role file writes or relies on
* These contracts exist today. A change to a form changes its entry in the same unit

## C1 The frontmatter of `record.md`

* **Form**: a frontmatter of `kind`, `status`, `timestamp` and, for a unit that replaces another, `supersedes`, each a
  line `<field>: <value>`, then a `# <title>` heading, which `unitFrom` takes the title of and strips the number from,
  and the headings `## Log` and `## Amendments`. The `kind` is `feature`, `bug` or `task`, and the `status` one word of
  `draft`, `approved`, `in-progress`, `implemented` or `cancelled`
* **Written by, relied on by**: written from `templates/changes/record.md` by the specifier, and its `status` by
  `approve`, `cancel`, `complete` and the implementer. Read by `recordFields`, `fieldFrom` and `statusFrom` for every
  command that reads a record, by `unitFrom` for `units`, by `check-changes.mjs` for the frozen statuses, and by the
  loop of `container/unit-clone.sh` that finds `kind` and `status` on the default branch
* **Stated at**: `process.md` "Changes", `templates/changes/record.md` the frontmatter and "[Change title]" for the
  writer;
  `scripts/agentrite-record.mjs` 27, `scripts/check-changes.mjs` 198 and 211 and `scripts/agentrite-units.mjs` 174 to
  188 for the readers, and `container/unit-clone.sh` 59 to 68. No code reads `timestamp` or `supersedes`: they are
  implied
* **Breaks**: `recordFields` refuses a record without `kind` or `status`, without a `## Log` heading, or with a kind
  outside the three, and so do the commands that use it. `statusFrom` of `check-changes.mjs` reads `status` alone and
  refuses it missing or of two words, where `recordFields` and `unitFrom` read two words whole, and it reads no `kind`.
  The loop of `container/unit-clone.sh` refuses a missing or unknown `kind` and reads no `## Log`, and a record without
  `status` is not refused by it. `unitFrom` lists a kind as it stands and refuses a record with no `# ` heading
* **Binds**: every role that writes or relies on a record
* **Guarded by**: `C1` of `tests/contracts.test.mjs`

## C2 An entry of `## Log` and of `## Amendments`

* **Form**: a list item `- <timestamp> [<author>] ` where the timestamp is bare, then `as the <role>, ` for an agent in
  a role, then ``on the variant `<name>`, `` on a variant's branch, then the text. The `[human]` entry that `approve`
  writes holds the sentence ``The status is `approved` ``. With `--role` and `--author`, `approve` and `complete` write
  an entry of an agent in a role instead, whose text is
  ``approved the <spec or record> by the delegation of `<extension>`. The status is `approved` `` or
  ``set the unit to implemented by the delegation of `<extension>`, on the review at `<commit>`.`` followed by
  ``The status is `implemented` ``.
  `decide` writes one of the form of C7. The entry may continue on lines that are indented, and no blank line stands
  between two entries of a section
* **Written by, relied on by**: written by every role and the human with `npx agentrite log`, and by hand under
  `## Amendments`. `approve`, `cancel`, `complete` and `decide` write entries of `## Log` too. Read by `logEntries` for
  `complete` and for `spec-review-stats.mjs`, which finds the approval of a unit by that sentence, as the first such
  entry after the first spec review, or as a delegated approval, which `delegatedAction` reads and `complete` takes for
  no review, and by `findSplitEntries` of `check-changes.mjs`, which refuses an entry after a blank line that the branch
  adds
* **Stated at**: `process.md` "Changes", and `scripts/agentrite-log-forms.mjs` 17 to 19 and 44,
  `scripts/agentrite-log.mjs` 99, `scripts/agentrite-approve.mjs` 55 to 57, `scripts/agentrite-cancel.mjs` 72 to 75,
  `scripts/agentrite-complete.mjs` 384 to 401, `scripts/agentrite-delegation.mjs` 144, 156 and 170,
  `scripts/agentrite-log-forms.mjs` 29 and 127, `spec-review-stats.mjs` 179 to 186 and 399, and
  `scripts/check-changes.mjs` 95 and 144 in the code
* **Breaks**: an entry that `logEntries` cannot read is missing to `complete`, which then finds no review, no proposed
  decline of either kind and no decision. An entry after a blank line fails the change check. With another sentence in
  the entry of `approve`, the statistics find no approval, and give no words at the approval and no growth
* **Binds**: every role that writes an entry
* **Guarded by**: `C2` of `tests/contracts.test.mjs`. The sentence of the approval has tests of its own on each side,
  and none ties the two

## C3 The reviewer's entry

* **Form**: an entry as the `reviewer` whose text opens with ``reviewed the unit at `<commit>` ``, the commit by 7 to 40
  lowercase hexadecimal characters in backticks, and holds one sentence that is `Blocking findings: none.` or
  `Blocking findings: ` and the labels of the blocking findings still open, each in backticks, separated by a comma and
  a space, and a full stop. Its first line holds `- <timestamp> [<author>] as the reviewer`
* **Written by, relied on by**: written by the reviewer with `npx agentrite log`. Read by `complete`, which takes the
  commit reviewed, the blocking labels, and the commit of the history that added the entry, which it finds by the
  opening on one line, and by the blocking judge, which judges the findings the `Blocking findings:` sentence of the
  last review's entry lists and no other
* **Stated at**: `roles/reviewer.md` "Record that you reviewed" for the writer and `extra-roles/blocking-judge.md` "What
  you judge" for the blocking judge; `scripts/agentrite-log-forms.mjs` 20, 23 and 114,
  `scripts/agentrite-complete.mjs` 177 and 207, `scripts/agentrite.mjs` 2026 in the code
* **Breaks**: an entry that is not of the form is refused by `complete` as not of the form it reads, and a wrapped
  opening is refused for the commit search. A blocking finding that the sentence does not list is not judged by the
  blocking judge
* **Binds**: the reviewer, the blocking judge
* **Guarded by**: `C3` of `tests/contracts.test.mjs`

## C4 A source review's entry

* **Form**: an entry as the `reviewer` whose text opens with ``reviewed the unit at `<commit>` for merging``, names the
  findings file of the review and holds no `Blocking findings:` sentence
* **Written by, relied on by**: written by the reviewer when told that the review-merger merges its review. Read by
  `complete`, which does not count it as a review and refuses to go on while one stands after the last review that is
  not merged, and by the review-merger, which finds by the entries of the source reviews the reviews it merges, the
  commit each reviewed and the files that hold them
* **Stated at**: `roles/reviewer.md` "Reviewing for merging" and "Record that you reviewed" for the writer and
  `roles/review-merger.md` "Review-merger"
  and "What you merge" for the review-merger; `scripts/agentrite-log-forms.mjs` 21 and 104 in the code.
  The
  orchestrator asks for it in `MERGED_REVIEW_REQUEST` (C25)
* **Breaks**: a source review that holds a blocking sentence is read as a review that ends the run's reviewing, and an
  entry of the reviewer whose opening changes is refused by `lastReview` as not of the form of a review. The
  review-merger does not find a source review, its commit or its file in an entry of another form
* **Binds**: the reviewer, the review-merger
* **Guarded by**: `C4` of `tests/contracts.test.mjs`

## C5 The review-merger's entry

* **Form**: an entry as the `review-merger` whose text opens with ``merged the reviews of the unit at `<commit>` `` and
  holds the `Blocking findings:` sentence of C3, listing every blocking merged finding
* **Written by, relied on by**: written by the review-merger with `npx agentrite log`. Read by `complete` as a review,
  and by the blocking judge, which judges the findings the `Blocking findings:` sentence of the last review's entry
  lists and no other
* **Stated at**: `roles/review-merger.md` "Record that you merged" for the writer and `extra-roles/blocking-judge.md`
  "What you judge" for the blocking judge; `scripts/agentrite-log-forms.mjs` 22 and 114 in the
  code
* **Breaks**: a merged entry that is not of the form is refused by `complete`, and a blocking finding that its sentence
  does not list is not judged by the blocking judge
* **Binds**: the review-merger, the blocking judge
* **Guarded by**: `C5` of `tests/contracts.test.mjs`

## C6 The implementer's proposed decline

* **Form**: an entry whose text opens with ``proposed to decline `<label>`: `` and then the reason
* **Written by, relied on by**: written by the implementer, one for each finding it disagrees with and does not decline
  without the human (C36), but for one the human has decided. Read by `complete`, which refuses while a proposed decline
  has no decision, by `decide`, which decides only a proposed one, and by the human or a delegated role, who decides it
* **Stated at**: `roles/implementer.md` "Review findings"; `scripts/agentrite-log-forms.mjs` 24 and 137 and
  `scripts/agentrite-complete.mjs` 342 in the code
* **Breaks**: a proposal in another form is not seen by `complete`, so that the unit is set to implemented with a
  finding that nobody has decided
* **Binds**: the implementer
* **Guarded by**: `C6` of `tests/contracts.test.mjs`

## C7 The decision on a proposed decline

* **Form**: an entry of `[human]`, with no role, whose text opens with ``decided the proposed decline of `<label>`: ``
  and then `declined` or `to be fixed`. A role that the project delegates `decide` to writes, by `npx agentrite decide`,
  an entry of an agent in a role instead, whose text is ``decided the proposed decline of `<label>` by the delegation of
  `<extension>`: `` and then the same two words. Of the decisions on a label in a run the last holds
* **Written by, relied on by**: written by the human, or by an agent for the human's decision, and by `decide`. Read by
  `decide`, which refuses a label already decided, by `complete`, which
  takes a proposed decline as decided by it and, for `to be fixed`, requires a review after it, by the implementer, who
  acts on it, by the reviewer, who treats a declined finding as settled, and by the review-merger, which marks a finding
  of the review before its own as settled when it was declined, and merges nothing when a decision was made after
  the oldest source review it would merge, both for the decisions of its own run alone
* **Stated at**: `process.md` "Changes", `roles/implementer.md` "Review findings", `roles/review-merger.md` "What you
  merge" and "How you merge"; `scripts/agentrite-log-forms.mjs` 25, 27 and 164,
  `scripts/agentrite-delegation.mjs` 170 and `scripts/agentrite-complete.mjs` 342 and 365 in the code
* **Breaks**: a decision in another form leaves the proposed decline open to `complete`, and an agent entry that is not
  `[human]` and names no delegation is no decision. A decision that the review-merger does not find leaves a declined
  finding open in its merged review, or lets it merge source reviews made before the decision
* **Binds**: the implementer, the reviewer, the review-merger
* **Guarded by**: `C7` of `tests/contracts.test.mjs`

## C8 A review accounts for every finding still open

* **Form**: every review after the first in a run accounts for every finding still open of the review before it, by
  seeing it corrected, settled by the decision of the human or of a delegated role (C7) or by a decline without the
  human (C36), or reporting it again by
  its label, and its `Blocking findings:` sentence lists every blocking finding still open after it, those it found and
  those it reported again
* **Written by, relied on by**: written by the reviewer and the review-merger. Relied on by `complete`, which reads the
  blocking findings still open from the last review of the run alone and so treats one that its sentence omits as
  closed. Whether a decline without the human needs a decision, it reads from the review before the decline (C36)
* **Stated at**: `roles/reviewer.md` "Re-reviewing a unit" and `roles/review-merger.md` "How you merge";
  `scripts/agentrite-complete.mjs`
  177 and 342 in the code, which reads the open blocking findings of the last review only. The rule itself is not stated
  in the code
* **Breaks**: a review that leaves out a blocking finding of the one before lets the unit be set to implemented with
  that finding open
* **Binds**: the reviewer, the review-merger, the implementer, which reads the findings of the last review
* **Guarded by**: `C8` of `tests/contracts.test.mjs`, which pins that the last review alone decides what blocks, and
  that the role files of the reviewer and the review-merger require the sentence to list all the blocking findings

## C9 A label is never used for two findings within a run

* **Form**: the label of a finding, its axis letter and a number, is never given to two findings of one run, and a
  finding reported again keeps its label
* **Written by, relied on by**: written by the reviewer and the review-merger, which continue the numbering of the
  reviews of the run that are not source reviews. Relied on by `complete`, which pairs a decline, proposed or not, with
  the decision of the human or of a delegated role by the label, a decision on a label settling the proposals of that
  label that stand before it in the run and not one made after it, which needs a decision of its own, and for a decline
  without the human reads whether the label blocked in the review before it, by the implementer and by the human
* **Stated at**: `roles/reviewer.md` "Reporting" and "Reviewing for merging", `roles/review-merger.md` "How you merge";
  `scripts/agentrite-complete.mjs` 342 in the code
* **Breaks**: where two findings share a label, one decision settles the proposals of both that stand before it
* **Binds**: the reviewer, the review-merger, the implementer
* **Guarded by**: `C9` of `tests/contracts.test.mjs`

## C10 The block a role ends its work with

* **Form**: one fenced block marked `json`, the only one in the final response, holding an object of `outcome`, one of
  `done`, `needs-human` and `failed`, and `summary`, `questions`, `afterwards`, `findings` and `declines`, with no other
  key. `summary` is a string, `questions` and `afterwards` are lists of strings, a finding is an object of `id` and
  `summary`, strings, and `blocking`, true or false, and a decline of `finding` and `reason`, strings. The form includes
  the name of the file the orchestrator keeps an outcome in, `<number>-<role>.outcome.json` in the directory of the run
* **Written by, relied on by**: the block is written by every role that the orchestrator runs, told by the request that
  the orchestrator adds to its prompt, and the outcome file by the orchestrator. Read by the orchestrator, by
  `readOutcome`, and by `runs` for the outcome files. The
  blocking judge reads the outcome file of the step whose review it judges and copies its `findings`, finding the step
  by `steps` of `state.json` and, on a resume, `resumes`, and the outcome file by its name
* **Stated at**: `scripts/agentrite-outcome.mjs` 31 to 76 for the writer, and 247, 261 and 392 for the readers. No role
  file states the form of the block: they are told it at run time. `extra-roles/blocking-judge.md` "What you report" and
  "What
  .orchestrator
  holds" of `ORCHESTRATOR.md` for the blocking judge's copy, and `scripts/agentrite-orchestrate.mjs` 890 to 892 for
  `stepFileName`, which names the outcome file
* **Breaks**: a second block marked `json` stops the step, and a missing block, or a block not of the form, is asked
  for again once, with the fault in the second case, when the step finished and has a session.
  `scripts/agentrite-orchestrate.mjs` 115 to 127 and 393 to 412 do both. A blocking judge that does not find the outcome
  file ends `failed`, and one that copies its `findings` wrongly can end a repeat with a finding open
* **Binds**: every role that the orchestrator runs, and the blocking judge also as a reader
* **Guarded by**: `C10` of `tests/contracts.test.mjs`, which covers the block. The guard of the name is partial: tests
  of the orchestrator such as those of `stepFileName` in `tests/agentrite-orchestrate-run.test.mjs` pin the name the
  code gives, and no test ties it to `extra-roles/blocking-judge.md`

## C11 The `**Needed from you**` list

* **Form**: a message of a role that needs something of the human ends with a numbered list under the line
  `**Needed from you**`, and nothing after it. Its items are those of `questions` and `afterwards` of C10, each in
  exactly one
* **Written by, relied on by**: written by every role in a message. Read by the human. No code reads it
* **Stated at**: `process.md` "Messages to the human" and `scripts/agentrite-outcome.mjs` 37 and 63, which tells the
  role. No code
  reads the list, so the side of the reader is only implied
* **Breaks**: an item that the list leaves out, or an item that is in neither of `questions` and `afterwards`, is not
  seen by the human or the orchestrator
* **Binds**: every role that writes a message to the human
* **Guarded by**: `C11` of `tests/contracts.test.mjs`, which pins that the request and `process.md` name the same line

## C12 The files of `.reviews`

* **Form**: a file under `.reviews/<unit-directory>/` for a review of the unit's branch and under
  `.reviews/<unit-directory>--<name>/` for one of the variant `<name>`, named `<prefix>-<instant>-<model>.md`.
  `<instant>` is the UTC instant by `date -u +%Y-%m-%dT%H%M%SZ` and `<model>` the model id with each `/` and each run of
  `-` written as one `-`. The prefix is `review`, `spec-review`, `merged`, `security-review`, `judge` or, for an audit,
  `security-audit` in `.reviews/security-audits/`. A file of a review opens with YAML frontmatter of `harness`, `model`,
  `variant`, `commit` and `kind`, and `from`, `merging` or `sources` where `process.md` says. A merged review opens,
  after its frontmatter, with a table of a row for each merged finding and a column for each source review, whose cell
  gives the labels the finding has there, whether a delta source reports it again or says it is corrected, and `-` for
  none. A file whose name opens with `security-` is read by the security reviewer alone. The file of the blocking judge,
  `judge-`, is no review: its frontmatter is `commit` and `review`, the name of the review's file, alone, and after it
  stands a line `- <label>: KEEP. <reason>` or `- <label>: DEMOTE. <reason>` for each open blocking finding, with the
  line `  Ruling:` under each `DEMOTE`, completed with `upheld` or `overruled`. After the verdict lines, or alone where
  there is none, stands one line `- Circle: none.`, or for each thread the judge calls a line
  `- Circle: <labels>. <reason>` with the line `  Ruling:` under it, completed as the one under a `DEMOTE`
* **Written by, relied on by**: written by the reviewer, the review-merger, the spec-reviewer, the security reviewer and
  the blocking judge, and the `Ruling:` lines of the judge's file by the human.
  Read by the implementer, the reviewer, the review-merger and the human, who take findings only from the files of their
  run. The wrapper relies on the directory's name, which it takes from the branch to mount the run's own directory and
  no other, and the orchestrator names it in its end report. The record entries of the reviewers name the files.
  `npm run spec-review-stats` reads the file of a spec review that such an entry names, and relies on neither its name
  nor its frontmatter. The judge's file is read by the human, and by the blocking judge for the reviews it judged and
  the rulings left empty. `finish-security-audit.sh`, a script of this repository alone, reads the names and the kinds
  of the files of `.reviews/security-audits/` in the clone of an audit, moves the regular files named
  `security-audit-*.md` into the project's `.reviews/security-audits/`, and then removes the clone
* **Stated at**: `process.md` "Changes", `roles/reviewer.md` "Reporting", `roles/review-merger.md` "The merged review",
  `roles/spec-reviewer.md` "Reporting", `extra-roles/security-reviewer.md` "Reporting" and
  `extra-roles/blocking-judge.md` "Your file" for the writers, and `roles/implementer.md` "Review findings",
  `roles/reviewer.md` "Re-reviewing a unit", `roles/review-merger.md` "Review-merger" and `AGENTS.md` "Security
  findings" for
  the readers, and `spec-review-stats.mjs` 385 to 391 for `reviewOf`, `container/unit-clone.sh` 192 for
  `own_directory_of_branch` and `scripts/agentrite-orchestrate.mjs` 757 for `ownDirectoryName` and
  `finish-security-audit.sh` 49 to 60 in the code
* **Breaks**: a file named otherwise is not found, and one of another variant is taken for the run's. A judge's file
  without `review` has its review judged again. A findings file of an audit under another name is not moved and is lost
  with the clone
* **Binds**: the reviewer, the review-merger, the implementer, the spec-reviewer, the security reviewer, the blocking
  judge
* **Guarded by**: `C12` of `tests/contracts.test.mjs`, which compares the directory `process.md` names with the one the
  wrapper and the orchestrator take from a branch. The tests of `finish-security-audit.sh` in
  `tests/security-audit-scripts.test.mjs` guard the part `security-audit-*.md` of the name of an audit's findings file
  on the side of the script. No test guards the rest of a name or the frontmatter: no code writes the files, and none
  reads the frontmatter. What the statistics read of a spec review file is C27's

## C13 The numbering of "Beyond the request"

* **Form**: the items of "Beyond the request" are numbered, a number never changes, and an item the human takes leaves
  the line `BTR<n>: taken, now R<m>`, the requirement ending with `(was BTR<n>)`. The human refers to an item as
  `BTR<n>`
* **Written by, relied on by**: written by the specifier, from `templates/changes/spec.md`. Read by the human, and by
  the spec-reviewer, which does not report a taken item
* **Stated at**: `process.md` "Changes", `roles/specifier.md` "Writing the spec", `templates/changes/spec.md` "Beyond
  the request" and
  `roles/spec-reviewer.md` "What you look for"
* **Breaks**: a renumbered item names another item to the human's `BTR<n>`
* **Binds**: the specifier, the spec-reviewer
* **Guarded by**: no test: no code reads or writes the numbering

## C14 The front matter of a role file

* **Form**: a line `---`, the line `description: <text>` or `description: >-` and the text on lines indented by two
  spaces, then optionally `parallelizable: true` or `parallelizable: false`, then a line `---`, and nothing else
* **Written by, relied on by**: written in each file of `roles/` and `extra-roles/` and in a project's own role file.
  Read by `init` and `refresh`, which write the wrappers of the harnesses from it, by `roles`, which lists the roles and
  writes nothing, by `run` before it starts a harness, by the orchestrator, which runs in a group only a role that says
  `parallelizable: true`, and by `startup-context.mjs`, a script of this repository alone, to count what a session takes
  in
* **Stated at**: `SETUP.md` "Replacing a role or the standards" for a project and `scripts/agentrite-roles.mjs` 26,
  `scripts/agentrite.mjs` 1147, 1271, 1397 to 1399, 2365 and 2460 and `startup-context.mjs` 202 to 211 in the code; the
  kit's own
  role files hold the form in their first lines
* **Breaks**: a role file with another front matter is refused by `init`, `refresh`, `roles` and `run`, and by the
  orchestrator where it reads it. `startup-context.mjs` refuses none: it counts such a file as having an empty
  description, and says so
* **Binds**: every role
* **Guarded by**: `C14` of `tests/contracts.test.mjs`, which parses every role file of the kit and every example of
  `SETUP.md`

## C15 The commit prefix of a unit

* **Form**: the subject of a commit of a unit opens with `feature-<number>`, `bugfix-<number>` or `task-<number>`, by
  its kind, and the number is that of its directory
* **Written by, relied on by**: written by every role in its commits. Read by `log`, which adds the prefix to a subject
  and refuses another prefix, and by `complete`, which finds the branch of the unit by it
* **Stated at**: `process.md` "Commits"; `scripts/agentrite-record.mjs` 15 and `scripts/agentrite-log.mjs` 127 in the
  code
* **Breaks**: a prefix that differs from the kind's is refused by `log`, and the branch of C20 is not found
* **Binds**: every role that commits
* **Guarded by**: `C15` of `tests/contracts.test.mjs`

## C16 No forbidden trailer in a commit message

* **Form**: a commit message holds no line that opens with `Co-Authored-By:` or `Claude-Session:`, the name directly
  followed by a colon, in any letter case. A line with the name and no colon after it is not refused
* **Written by, relied on by**: written by every role in its commits, whatever the harness injects. Refused by the
  `commit-msg` hooks of the project and of the sandbox, and by their `reference-transaction` hooks, which refuse to
  move a branch to such a commit
* **Stated at**: `standards.md` "Commits", `container/check-commit-message.mjs` 32 and
  `container/check-branch-commits.mjs`
  in `branchRefusal`
* **Breaks**: a commit with such a trailer is refused, and a harness that adds it fails the commit, or past
  `commit-msg` the move of the branch
* **Binds**: every role that commits
* **Guarded by**: `C16` of `tests/contracts.test.mjs`

## C17 The listing of `npx agentrite units`

* **Form**: the command lines `npx agentrite units --open` and `npx agentrite units <number>`, and a listing of a line
  for each unit, its number, its status, its kind and its title
* **Written by, relied on by**: written by the command. Read by a role, which `process.md` tells to run it in place of
  reading the records
* **Stated at**: `process.md` "Changes"; `scripts/agentrite-units.mjs` 134 and 232 in the code
* **Breaks**: a listing without the status column leaves a role without the status of a unit
* **Binds**: every role that asks for the open units or a unit's status
* **Guarded by**: `C17` of `tests/contracts.test.mjs`

## C18 A task of `plan.md`

* **Form**: a task is a list item `- [ ] <task>`, and `- [x] <task>` once done
* **Written by, relied on by**: written by the planner, from `templates/changes/plan.md`, and ticked by the implementer.
  Read by `complete` and by `check-changes.mjs`, which refuse an implemented unit with a task not ticked
* **Stated at**: `templates/changes/plan.md` "Tasks", "Verification" and "Commit Points"; `scripts/check-changes.mjs` 51
  in the code
* **Breaks**: a task written otherwise is not counted, so a plan can be implemented with it open
* **Binds**: the planner, the implementer
* **Guarded by**: `C18` of `tests/contracts.test.mjs`

## C19 The labels of requirements and findings

* **Form**: a requirement is numbered `R<n>` in the spec, a finding is labelled by its axis, `S<n>`, `P<n>` or `C<n>`,
  and the plan, the review and the record name them. The plan traces a task to the requirement it covers as `(R<n>)`
* **Written by, relied on by**: written by the specifier, the reviewer, the review-merger, which numbers the merged
  findings, and the planner, which ends a task with the numbers of the requirements it delivers. Read by the planner,
  the implementer, the
  reviewer and the human
* **Stated at**: `roles/reviewer.md` "Reporting", `roles/review-merger.md` "How you merge", `roles/planner.md` "Writing
  the plan" and `roles/specifier.md`
  "Writing the spec";
  `templates/changes/spec.md` "Requirements" leaves the numbering to the specifier. No code reads them
* **Breaks**: a requirement without a number cannot be named by a finding or a plan task, a task without the numbers of
  its requirements cannot be traced to them, and a merged finding without a label cannot be named by a decline or
  tracked by its label in the next review
* **Binds**: the specifier, the planner, the reviewer, the review-merger
* **Guarded by**: no test: no code reads or writes the labels. The label of a finding that `complete` reads is C9

## C20 The branch of a unit

* **Form**: the branch of a unit is the prefix of its kind, `feature`, `bugfix` or `task`, a hyphen and the name of its
  directory, which opens with the number, as `feature-0012-export-to-csv`, and the branch of a variant is that name,
  `--` and the variant's name
* **Written by, relied on by**: written by the sandbox or the session, which cuts it. Read by `complete`, which refuses
  another branch and takes the run from it, both without `--force`, by `variantOf`, which `log` and `orchestrate` take
  the variant with, by the wrapper's `own_directory_of_branch` and the orchestrator's `ownDirectoryName`, which name the
  run's own directory of `.reviews` and `.orchestrator` after it, and by each role, which takes its variant from its
  branch
* **Stated at**: `process.md` "Changes"; `scripts/agentrite-complete.mjs` 58,
  `scripts/agentrite-orchestrate.mjs` 738 and 757 and `container/unit-clone.sh` 98, 176 and 192 in the code
* **Breaks**: a branch of another form is refused by `complete` without `--force`, and a variant's findings are taken
  from the wrong run
* **Binds**: every role
* **Guarded by**: `C20` of `tests/contracts.test.mjs`

## C21 The commit of a review changes only the unit

* **Form**: the entry of a review is committed alone, and neither its commit nor any after it up to the commit checked
  out touches a file outside the unit's directory under `changes/`
* **Written by, relied on by**: written by the reviewer and the review-merger, in a commit that holds the entry alone.
  Read by `complete`, which refuses without `--force` a unit whose last review is not of the work as it stands
* **Stated at**: `process.md` "Changes" and `roles/reviewer.md` "Record that you reviewed";
  `scripts/agentrite-complete.mjs` 144 and
  `scripts/agentrite.mjs` 2072 in the code
* **Breaks**: a review whose commit holds other work is refused by `complete` without `--force`, and the reviewer
  reviews again
* **Binds**: the reviewer, the review-merger
* **Guarded by**: `C21` of `tests/contracts.test.mjs`

## C22 The unit directory and its documents

* **Form**: a unit is a directory `changes/<four digits>-<name>/` holding `record.md`, and `spec.md` and `plan.md` where
  its kind needs them. A feature is built by its `plan.md`
* **Written by, relied on by**: written by the specifier and the planner. Read by `units`, `approve`, `complete` and
  `check-changes.mjs`, and by the sandbox, which finds the unit by its number. What a directory that does not open with
  four digits is depends on the reader: `units` does not list it and the sandbox does not find it by a unit's number,
  which has four digits, though given fewer digits it finds a directory that opens with them and a hyphen. `approve` and
  `complete`, by contrast, take any directory of `changes/` that is given by its whole name, and the change check judges
  every
  directory there that holds a `record.md` and whose name does not open with `_`
* **Stated at**: `process.md` "Changes"; `scripts/agentrite-units.mjs` 162, `scripts/agentrite-complete.mjs` 113,
  `scripts/agentrite.mjs` 1420 to 1438, `scripts/agentrite-run.mjs` 220, `scripts/check-changes.mjs` 222 and
  `container/unit-clone.sh` 40 in the code
* **Breaks**: a directory that does not open with four digits is not listed by `units` and not found by the sandbox by a
  unit's number, and
  a feature without `plan.md` is not
  completed
* **Binds**: the specifier, the planner, the implementer
* **Guarded by**: `C22` of `tests/contracts.test.mjs`

## C23 The entry of an extra role

* **Form**: an extra role writes at least one entry in the unit's `record.md`, as `as the <name>` with its name as
  `roles` of `agentrite.json` gives it, each time it works on the unit. The blocking judge is the one extra role that
  writes none, so that the reviewer does not read its file
* **Written by, relied on by**: written by the project's extra role, with `npx agentrite log`. Read by the reviewer,
  which reads the file of each extra role that has such an entry and judges the work against it
* **Stated at**: `SETUP.md` "Adding a role", `roles/reviewer.md` "Reviewer" and, for the blocking judge,
  `extra-roles/blocking-judge.md` "Blocking judge". No code reads it, so no side of code is stated
* **Breaks**: an extra role with no entry is taken to have done no work on the unit, and its file is not read. A
  blocking judge that writes an entry has its criteria read by the reviewer, which may then judge by them
* **Binds**: every extra role, the blocking judge in writing none, and the reviewer
* **Guarded by**: no test: no code reads or writes the entry

## C24 The list of accepted security risks

* **Form**: the file `.reviews/security-accepted.md`, a section for each weakness that the human accepted, headed
  `## <name>` and holding the subsections `### What`, `### Where`, `### Accepted because?` and, where there is one,
  `### Recorded elsewhere`
* **Written by, relied on by**: written by the human. Read by the security reviewer, which does not report them again.
  The wrapper mounts the file into a unit run read-only by its path, and reads nothing of it. `setup-security-audit.sh`,
  a script of this repository alone, copies `.reviews/security-accepted.md` by its path into the clone of an audit,
  where the security reviewer reads it, and says so when there is none
* **Stated at**: `extra-roles/security-reviewer.md` "Accepted risks" and "Accepted risks seen again", and
  `setup-security-audit.sh` 37 to 42 for the path. No code reads what the file holds
* **Breaks**: an accepted risk that is not in the file is reported again. Under another path an audit runs without the
  list
* **Binds**: the security reviewer
* **Guarded by**: the tests of the scripts guard the path, as in `tests/security-audit-scripts.test.mjs`. No test guards
  the form of the sections: no code reads what the file holds, and only the human writes an entry of it

## C25 What the orchestrator adds to a prompt

* **Form**: the orchestrator ends the prompt of a step with the request of C10. It adds to a reviewer step whose review
  is merged the words that ask for a source review, as its role file says, to every step of a group the words that ask
  it to change no tracked file and commit nothing but the entries of `npx agentrite log`, and to a review-merger step
  the words that ask it to give as `findings` the open findings of the merged review, each by its label and with whether
  it blocks. The repeat of the orchestrator reads those flags to decide whether to go on
* **Written by, relied on by**: written by the orchestrator. Relied on by the reviewer, which makes a source review as
  C4 gives it, by the review-merger, which gives its findings as above, and by a role that says `parallelizable: true`,
  which does what `SETUP.md` says of it
* **Stated at**: `scripts/agentrite-outcome.mjs` 136, 141 and 146 to 148, appended at `scripts/agentrite.mjs` 3098 to
  3114, and read at `scripts/agentrite-orchestrate.mjs` 99 to 101; `roles/reviewer.md` "Reviewing for merging" and
  `SETUP.md` "Replacing a role or the standards"
* **Breaks**: a reviewer that is not asked for a source review makes a review that the merger does not take, and a role
  in a group that commits breaks the working tree of the group, and a review-merger whose `findings` omit a blocking
  finding ends a repeat with it open
* **Binds**: the reviewer, the review-merger, every role that says `parallelizable: true`
* **Guarded by**: `C25` of `tests/contracts.test.mjs`, which pins the requests and the labelled assertion of the
  end-to-end tests, and those tests: "the reviewers whose review is merged and the review-merger are told so in their
  prompts, no other step" of `tests/agentrite-orchestrate-prompts.test.mjs`, which pins that the prompts of the
  reviewers and the review-merger carry their requests, and the one of `tests/agentrite-orchestrate-group.test.mjs` that
  opens with `C25 of CONTRACTS.md`, which pins that the prompt of a step of a group carries the request of a group

## C26 The list of the instruction files

* **Form**: the file `.agentrite/instructions.md`, a list item `* Process: [`<path>`](<link>)`, one `* Standards: ...`
  for each file of `standards`, in the order of the list, then the heading `## Roles` and an item `* <name>: ...` for
  each role of `roles`, in its order
* **Written by, relied on by**: written by the kit, from `agentrite.json`, with `init` and `refresh`. Read by every
  role, which finds the standards and the role files by it, and by `process.md` and the `AGENTS.md` of a project, which
  name it
* **Stated at**: `scripts/agentrite-instructions.mjs` 176, 185 and 233 for the writer, and `process.md` "Process",
  `roles/reviewer.md` "Reviewer" and `templates/project/AGENTS.md` "Development Guidelines" for the readers
* **Breaks**: a list without the items or the heading leaves a role without the files it is judged under, and an
  `AGENTS.md` that does not name it is warned of by `init` and `refresh`
* **Binds**: every role
* **Guarded by**: `C26` of `tests/contracts.test.mjs`

## C27 The spec-reviewer's labels and entry

* **Form**: the findings are labelled `F1`, `F2` and on, each with the heading
  `### F<n>. <grade>. <kind>. <what is wrong, and where>`, the grade `Serious` or `Minor` and the kind one of "What you
  look for" or `No kind`. The entry `as the spec-reviewer` says that the spec was reviewed, fully or as a delta, the
  commit of a delta, the documents and the commit reviewed, the labels of the findings and the path of the findings
  file, in backticks
* **Written by, relied on by**: written by the spec-reviewer. Read by the specifier and the human for the labels, and by
  the next spec-reviewer, which takes the commit of the last entry as the base of a delta review and reads from it
  whether it reviewed fully or as a delta, to choose the kinds of finding the review makes. Read by
  `npm run spec-review-stats`, which takes the path of the findings file from the entry, and the label and the kind of
  each finding from its heading there. Where the file is not there, it takes the labels from the entry
* **Stated at**: `roles/spec-reviewer.md` "Reporting" for the heading, "A second review" for the delta and "Record that
  you reviewed" for the entry, where the backticks around the path of the findings file are `implied`, and
  `spec-review-stats.mjs` 13 to 22 for `SPEC_REVIEW_KINDS`, 91 to 94 for
  `findingsFilePath`, 100 to 107 for
  `kindOf`, 113 to 131 for `findingsOfFile` and 137 to 148 for `labelsOfEntry`
* **Breaks**: an entry without the commit leaves the next review without a base, an entry that does not say whether it
  reviewed fully or as a delta leaves it without the kinds it reviews for, and a relabelled finding is not found again
  by the human's decision. The statistics miss a finding whose heading does not open with `F<n>`, count one as
  `unlabelled` when neither its heading nor its text names a kind, and under another kind when that one is named first.
  With the path outside backticks, they count the labels of the entry, with no kind. A finding of `No kind` whose text
  names a kind is counted under that kind
* **Binds**: the spec-reviewer, the specifier
* **Guarded by**: `C27` of `tests/contracts.test.mjs`, which covers the heading of a finding, with its label, its grade
  and its kind, and nothing of the entry. The path and the labels of the entry, which the statistics read, are tested on
  the side of the code alone, by the tests of `findingsFilePath` and `labelsOfEntry` in
  `tests/spec-review-stats.test.mjs`. No test ties them to the role file, and none guards what the next spec-reviewer
  reads of the entry: the commit, and whether the review was full or a delta

## C28 The security reviewer's forms

* **Form**: the findings are labelled `SEC1`, `SEC2` and on and open with the fields `Summary`, `Details`,
  `Proof of concept`, `Impact`, `Severity`, `CWE` and `Affected versions`, and the entry `as the security-reviewer` has
  the text `made a security review of the unit at <commit>` and nothing of what was found
* **Written by, relied on by**: written by the security reviewer. Read by the human, who copies the fields into the
  advisory of a fix at its release
* **Stated at**: `extra-roles/security-reviewer.md` "Reporting" and "Record that you reviewed". No code reads them
* **Breaks**: a finding without the fields cannot be copied as it stands, and an entry that says more shows a reader of
  the public record whether the unit has a weakness
* **Binds**: the security reviewer
* **Guarded by**: no test: no code reads or writes the findings or the entry

## C29 The entry that a bug needs no plan

* **Form**: a log entry in the record of a bug, in the words that the fix needs no plan
* **Written by, relied on by**: written by the planner, for a bug whose fix needs no plan. Read by the implementer,
  which builds an approved bug without a `plan.md` only where it is there, and by `process.md`'s rule of when an
  approved bug may be built
* **Stated at**: `roles/planner.md` "Before starting", `roles/implementer.md` "Before starting" and `process.md`
  "Changes". No code reads
  it
* **Breaks**: a bug without a plan and without the entry is not built, or is built by a guess
* **Binds**: the planner, the implementer
* **Guarded by**: no test: no code reads or writes the entry

## C30 Markdown wrapped by the command

Removed

## C31 The output of harness-usage

* **Form**: one JSON document on standard output of `harness-usage reads --since <time>`, with `version` 1, `since` and
  a list `runs`, each run holding `harness`, `project`, `role` or null, `started`, `first_call_input_tokens`,
  `reads_recorded` and `reads` of `path`, `whole` and `tokens`, where `harness` is `claude-code`, `opencode`, `codex`,
  `junie` or `antigravity`
* **Written by, relied on by**: written by harness-telemetry's `harness-usage`. Read by `startup-context.mjs`
* **Stated at**: `changes/0150-the-context-the-kit-takes-at-start-up/spec.md` "The contract with harness-telemetry",
  `KIT_HARNESS_NAMES` of
  `startup-context.mjs` 50 and `runFault` and `observedRuns` of it 388 to 449
* **Breaks**: the observed data turns into a line that names the failure, with the counts from the files still
  printed. A `version` the command does not know is refused the same way
* **Binds**: no role
* **Guarded by**: `C31` of `tests/contracts.test.mjs`

## C32 The line of the session trace and its path

* **Form**: one line of JSON ended by a line feed, with `version` 1, `time`, `project`, `unit`, `variant` or null,
  `role`
  or null, `author`, `harness` and `session`, in this order, appended to
  `.local/state/agentrite/.session-trace/trace.jsonl`
  in the home. `harness` is `claude`, `opencode`, `codex`, `agy` or `junie`. A changed field raises `version`, and an
  added one does not
* **Written by, relied on by**: written by `agentrite log`. Read by harness-telemetry, which labels the usage of a
  session with its unit and role
* **Stated at**: `COMMANDS.md` "The session trace", and `scripts/agentrite-session-trace.mjs` in the code
* **Breaks**: harness-telemetry finds no trace, or skips its lines, and the usage of the sessions has no unit and role
* **Binds**: no role
* **Guarded by**: `C32` of `tests/contracts.test.mjs`

## C33 The manifest of an extension and the start of its command

* **Form**: the file `agentrite-extension.json` at the root of an extension's package, a JSON object that may hold
  `commands`, an object from the name of a command, words of lowercase letters joined by single hyphens, to the path of
  a file of the package, relative to its root and not leading outside it, and `delegations`, an object with the keys
  `approve`, `complete` and `decide`, or some of them, each the path of a role file of the package. A key that is not
  known is ignored. The package's `package.json` names `agentrite` under `peerDependencies`. The file of a command is
  run with the Node.js the kit runs on, with the arguments after the command's name, in the directory, the environment
  and on the standard streams of the kit's command, which exits with its status, and with 1 after one line for one that
  a signal ended
* **Written by, relied on by**: written by whoever writes an extension and by the kit. Relied on by the kit and by the
  extension
* **Stated at**: `EXTENSIONS.md` "The manifest" and "How a command is started", and `scripts/agentrite-extensions.mjs`
  in the code
* **Breaks**: the kit refuses the extension or starts its command otherwise than the extension expects
* **Binds**: no role
* **Guarded by**: `C33` of `tests/contracts.test.mjs`

## C34 The implementer's regression run

* **Form**: an entry whose text opens with ``regression run of `<label>`: ``, with one or more labels of the last review
  of the run, each in backticks of its own and never as a
  range, and then the commit the run used without the fix and what failed, or `none, ` and the reason when no test can
  show the fix failing
* **Written by, relied on by**: written by the implementer, one for each review finding it settles by a change to code,
  or one for several whose tests one run shows failing. Read by the human, or a script of theirs, who counts the
  findings a test proves
* **Stated at**: `roles/implementer.md` "Working the plan". No code reads it
* **Breaks**: a run logged in another form is not found by its opening words, so that its finding counts as one no test
  proves, and a missing run cannot be told from one that cannot be made
* **Binds**: the implementer
* **Guarded by**: no test: no code reads or writes the entry

## C35 The refusal of the `reference-transaction` hook that the wrapper reads

* **Form**: a refusal of a forbidden trailer holds a line that opens with
  `<branch> was not moved. Make these commits again`, and a refusal of the hook that could not run its check holds a
  line that opens with `reference-transaction:`. The checker prints `check-branch-commits: refused` on standard
  output with a refusal of a trailer, and the hook takes that line alone for one, whatever status `node` ends with
* **Written by, relied on by**: written by `container/check-branch-commits.mjs` and by
  `container/hooks/reference-transaction`. Read by the sandbox's wrapper, which chooses by them what to say of a
  bring-back the hook refused
* **Stated at**: `container/check-branch-commits.mjs`, `container/hooks/reference-transaction` and `say_not_forwarded`
  of `container/unit-clone.sh`
* **Breaks**: the wrapper advises the merge of commits that the hook refuses again
* **Binds**: no role, since the wrapper and the hook are the kit's
* **Guarded by**: `C35` of `tests/contracts.test.mjs`

## C36 The implementer's decline without the human

* **Form**: an entry whose text opens with ``declined `<label>`, which does not block: `` and then the reason
* **Written by, relied on by**: written by the implementer, one for each finding that does not block and that it
  declines without the human. Read by `complete`, which asks the human's decision when the last review of the run before
  the entry does not show that the label did not block, by the reviewer, which treats the finding as settled unless the
  human decided it `to be fixed`, or has not decided it and the reviewer has evidence that the reason does not answer,
  which has it report the finding again, by the review-merger, which marks it settled when the human decided it
  `declined`, or when no source review reports it again and the human has not decided it `to be fixed`, and by the
  human, who may decide it
* **Stated at**: `roles/implementer.md` "Review findings", `roles/reviewer.md` "Re-reviewing a unit" and
  `roles/review-merger.md` "How you merge";
  `scripts/agentrite-log-forms.mjs` 26 and 145 and `scripts/agentrite-complete.mjs` 293 and 304 in the code
* **Breaks**: a decline in another form is not seen by `complete`, so that a decline of a blocking finding leaves the
  unit free to be set to implemented once a review settles it, and a reviewer or review-merger that settles it without
  these exceptions drops a finding that is open
* **Binds**: the implementer, the reviewer, the review-merger
* **Guarded by**: `C36` of `tests/contracts.test.mjs`

## C37 The human's decision on a decline without the human

* **Form**: an entry of `[human]`, with no role, whose text opens with ``decided the decline of `<label>`: `` and then
  `declined` or `to be fixed`
* **Written by, relied on by**: written by the human, or by an agent for the human's decision. Read by `complete`, which
  takes the decline as decided by it and, for `to be fixed`, requires a review after it, by the implementer, who acts on
  it, and by the reviewer and the review-merger, which treat the finding as settled or open by it
* **Stated at**: `roles/implementer.md` "Review findings"; `scripts/agentrite-log-forms.mjs` 34 and 154 and
  `scripts/agentrite-complete.mjs` 342 in the code
* **Breaks**: a decision in another form leaves a finding to be fixed unreviewed to `complete`, or a refused decline
  undecided
* **Binds**: the implementer, the reviewer, the review-merger
* **Guarded by**: `C37` of `tests/contracts.test.mjs`

## C38 The decision on the findings of a spec review

* **Form**: an entry of `## Log` after the spec-reviewer's, which names each finding by its label and says what was
  decided of it, so that it can be read which were accepted. It has no fixed words
* **Written by, relied on by**: written by the specifier, which revises the spec on the human's decision. Relied on by
  the next spec-reviewer, which verifies in a delta review the findings of the last spec review that such an entry says
  were accepted. No code reads it
* **Stated at**: `roles/spec-reviewer.md` "A second review" for the reader. `process.md` "Changes" says that a record
  holds the outcome of each finding, and no file says that the specifier writes it for a spec review or that it names
  the labels: that side is `implied`
* **Breaks**: an accepted finding that no entry names as accepted is not verified by the delta review, so that one not
  corrected can go unseen
* **Binds**: the specifier, the spec-reviewer
* **Guarded by**: no test: no code reads or writes the entry

## C39 A record that a project's formatter rewraps

* **Form**: the front matter of C1 as written; the headings `## Log` and `## Amendments` of that form; each entry
  opening at the start of a line with `- `; each continuation line of an entry indented and not blank; no blank line
  within an entry or between the entries of a section; the text of each entry changed in nothing but where its lines
  break and a run of spaces between two words made one space, with no character escaped, no backtick dropped and no
  list marker changed; and the opening of an entry of the reviewer and the review-merger, through its role, on its
  first line
* **Written by, relied on by**: written by a formatter that a project runs on its records. Relied on by `logEntries`,
  through which `complete` reads the entries, by `findSplitEntries`, through which the change check reads them, by
  `complete` where it searches for the commit that added a review, and by the readers of the front matter of C1
* **Stated at**: `SETUP.md` "Using Prettier or another formatter"; `scripts/agentrite-log-forms.mjs` 44,
  `scripts/check-changes.mjs` 95 and 144, `scripts/agentrite.mjs` 2036, `scripts/agentrite-record.mjs` 27 and
  `scripts/check-changes.mjs` 198 and 211 in the code
* **Breaks**: an entry is missing to `complete`; a review, a decline or a decision is not read; a review is refused
  for its opening; the change check fails
* **Binds**: no role. It binds a project's formatter
* **Guarded by**: `C39` of `tests/contracts.test.mjs`

## C40 The grant of a delegation and the delegated command lines

* **Form**: the object beside an extension's name in `extensions` of `agentrite.json` may hold `delegations`, an object
  with the keys `approve`, `complete` and `decide`, or some of them, each the name of a role of `roles`. The command
  lines are `agentrite approve <unit> --role <role> --author <author>` and
  `agentrite complete <unit> --role <role> --author <author>`, both options or neither, and
  `agentrite decide <unit> <label> (--declined | --to-be-fixed) --role <role> --author <author>`, all of it required,
  the author never `human`. The grant is read from the file at the head of the local default branch, and holds when the
  manifest of the extension asks for the action and `roles` gives for the role the file the manifest names. The role's
  entry of `## Log`, by that author, is the last one, for `complete` and `decide` of the run
* **Written by, relied on by**: the grant is written by the human of a project, and the command lines by the command or
  the role of an extension. Relied on by `approve`, `complete`, `decide`, `refresh` and the command of an extension
* **Stated at**: `EXTENSIONS.md` "Taking a delegation"; `scripts/agentrite-settings.mjs` 355,
  `scripts/agentrite-extensions.mjs` 327, `scripts/agentrite-delegation.mjs` 26 and 105,
  `scripts/agentrite-decide.mjs` 30 and `scripts/agentrite.mjs` 1573 and
  1607 in the code
* **Breaks**: a grant or a command line of another form is refused, and an extension that relies on it cannot approve a
  unit, set one `implemented` or decide a proposed decline
* **Binds**: every role that writes or relies on the form: a role of an extension that takes a delegation
* **Guarded by**: `C40` of `tests/contracts.test.mjs`
