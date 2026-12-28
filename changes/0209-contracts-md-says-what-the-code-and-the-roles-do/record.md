---
kind: task
status: implemented
timestamp: 2026-12-22T12:43:34Z
---

# 0209 CONTRACTS.md says what the code and the roles do

Correct `CONTRACTS.md` in fourteen places where it says something else than the code or a role file does, or leaves out
a side of a contract. An audit of the repository against its own rules found the places, and each was checked against
the tree at `76aff13b`. In each the code or the role file does what is intended, so only the document changes.

## What will be true

Each item names the entry of `CONTRACTS.md` it is about, and says what that entry states once the task is done. A side
an item adds is in each field of the entry it belongs in: who relies on the form, where that is stated, what breaks for
it and, for a role, `Binds`.

1. **C12, the name of an audit's findings file**. `finish-security-audit.sh`, a script of this repository alone, reads
   the names and the kinds of the files of `.reviews/security-audits/` in the clone of an audit. It moves the regular
   files named `security-audit-*.md` into the project's `.reviews/security-audits/`, and then removes the clone. A
   findings file under another name is not moved and is lost with the clone. The tests of the script in
   `tests/security-audit-scripts.test.mjs` guard that part of the name on the side of the script. The entry no longer
   says that no code reads a file's name. It still says that no code reads the frontmatter, that no code writes the
   files, and that no test guards the rest of a name or the frontmatter
2. **C27, the backticks around the path**. The statistics find the path of the findings file only in backticks.
   `roles/spec-reviewer.md` asks for the path and says nothing of backticks, so on the side of the writer they are
   marked `implied`
3. **C27, what its guard covers**. The contract test covers the heading of a finding, with its label, its grade and its
   kind, and nothing of the entry. Two parts of the entry that the statistics read, the path and the labels, are tested
   on the side of the code alone, by the tests of `findingsFilePath` and `labelsOfEntry` in
   `tests/spec-review-stats.test.mjs`. No test ties them to the role file, and none guards what the next spec-reviewer
   reads of the entry: the commit, and whether the review was full or a delta
4. **C10, the name of the outcome file**. The form includes the file the orchestrator keeps an outcome in,
   `<number>-<role>.outcome.json` in the directory of the run, which `stepFileName` of
   `scripts/agentrite-orchestrate.mjs` names and on which the blocking judge relies to find the outcome it copies. The
   guard is partial: the contract test covers the block, tests of the orchestrator such as those of `stepFileName` in
   `tests/agentrite-orchestrate-run.test.mjs` pin the name the code gives, and no test ties it to
   `extra-roles/blocking-judge.md`
5. **C3, C4, C5 and C7, the roles that rely on them**
   * C3 and C5: the blocking judge relies on the `Blocking findings:` sentence of the last review's entry, since it
     judges the findings that sentence lists and no other. `Binds` of both names it
   * C4: the review-merger relies on the entries of the source reviews. It finds by them the reviews it merges, the
     commit each reviewed and the files that hold them. `Binds` names it already
   * C7: the review-merger relies on the human's decisions. It marks a finding of the review before its own as settled
     when the human declined it, and merges nothing when a decision was made after the oldest source review it would
     merge. `Binds` names it
6. **C2, its writers and a reader**
   * `approve`, `cancel` and `complete` write entries of `## Log` too, beside `npx agentrite log`
   * `spec-review-stats.mjs` reads the entries of `## Log`, by `logEntries`
   * The form includes the sentence ``The status is `approved` `` in the `[human]` entry that `approve` writes. The
     statistics find the approval of a unit by it, as the first such entry after the first spec review. With another
     sentence they find no approval, and give no words at the approval and no growth. Each side has tests
     of its own, and none ties the two
7. **C19, its writers**. The review-merger writes labels too, since it numbers the merged findings, and so does the
   planner, which ends a task with the numbers of the requirements it delivers. `Binds`, which names the planner
   already, names the review-merger
8. **C9, what a decision settles**. To `complete`, a decision on a label settles the proposals of that label that stand
   before it in the run, and not one made after it, which needs a decision of its own. What breaks is said by that:
   where two findings share a label, one decision settles the proposals of both that stand before it
9. **C22, a directory that does not open with four digits**. What it is depends on the reader. `units` does not list it,
   and the sandbox, which finds a unit by its number, does not find it. `approve` and `complete` take any directory of
   `changes/` that is given by its whole name, and the change check judges every directory there that holds a
   `record.md` and whose name does not open with `_`. The form, by which a unit's directory opens with four digits,
   stays
10. **Every entry, its line numbers**. Every line number of `CONTRACTS.md` is where the cited text stands in the tree of
    the last commit of the unit that writes the document, as its introduction says of a line number. That holds for all
    the entries, those no other item names among them. At `76aff13b` the numbers of six entries point at other text. C4,
    C8, C9, C19 and C21 do in what they cite of `roles/reviewer.md`: the opening of a source review's entry, the rules
    of a delta review and of its `Blocking findings:` sentence, the labelling and the numbering of findings, in a review
    and in a source review, and the commit of the entry. C25 does in what it cites of `roles/reviewer.md`, the section
    "Reviewing for merging", and of `scripts/agentrite-outcome.mjs`, the constants `MERGED_REVIEW_REQUEST`,
    `GROUP_REQUEST` and `MERGER_FINDINGS_REQUEST`
11. **C24, the scripts that handle the list**. `setup-security-audit.sh`, a script of this repository alone, copies
    `.reviews/security-accepted.md` by its path into the clone of an audit, where the security reviewer reads it, and
    says so when there is none. The wrapper mounts it by the same path, as the entry says. Under another path an audit
    runs without the list. No code reads what the file holds, and only the human writes an entry of it. The tests of the
    scripts guard the path, as in `tests/security-audit-scripts.test.mjs`, and no test guards the form of the sections.
    The entry no longer says that no code reads or writes the file
12. **C16, the colon**. What is refused is a line that opens with `Co-Authored-By:` or `Claude-Session:`, the name
    directly followed by a colon, in any letter case. A line with the name and no colon after it is not refused
13. **C14, who reads the front matter**. `init` and `refresh` read it and write the wrappers of the harnesses from it.
    `roles` reads it and lists the roles, and writes nothing. `run` reads it before it starts a harness. The
    orchestrator reads it as the entry says. `startup-context.mjs`, a script of this repository alone, reads it to count
    what a session takes in. It refuses no role file: it counts one with another front matter as having an empty
    description, and says so. So "What breaks" no longer says that every command that reads such a file refuses it
14. **A new entry, the decision on the findings of a spec review**. It takes the next id that no entry has had, `C36` at
    `76aff13b`, stands last, has the same fields as the others, and says what the next section gives

### The new entry

* **Form**: an entry of `## Log` after the spec-reviewer's, which names each finding by its label and says what was
  decided of it, so that it can be read which were accepted. It has no fixed words
* **Written by, relied on by**: written by the specifier, which revises the spec on the human's decision. Relied on by
  the next spec-reviewer, which verifies in a delta review the findings of the last spec review that such an entry says
  were accepted. No code reads it
* **Stated at**: `roles/spec-reviewer.md`, "A second review", for the reader, cited as the opening of `CONTRACTS.md`
  says a Markdown file is cited on the tree the task is built on: with its line numbers, or by the heading alone once
  unit 0213 is built. `process.md` says
  that a record holds the outcome of each finding, and no file says that the specifier writes it for a spec review or
  that it names the labels: that side is `implied`
* **Breaks**: an accepted finding that no entry names as accepted is not verified by the delta review, so that one not
  corrected can go unseen
* **Binds**: the specifier, the spec-reviewer
* **Guarded by**: no test: no code reads or writes the entry

## How it is checked

* Besides this unit's directory, the unit changes `CONTRACTS.md` alone
* Each item is compared with the code or the role file it is about, and every line number with the text it cites
* No id changes, and no statement of `CONTRACTS.md` that is true today is removed or changed in meaning
* `npm test` and `npm run check-changes` pass. No test is added, since no logic is

## Decisions

* The code, the tests and the role files stay as they are in each of the fourteen
* Item 2 marks the side `implied` and adds no words to `roles/spec-reviewer.md`. Every spec review would pay for them at
  each reading, and what goes wrong without them is small: the statistics of this repository then count the labels of
  the entry, with no kind of finding
* Items 3 and 4 say that a guard is partial, as C8 and C12 do of theirs, and add no test. A name changed on one side
  alone shows soon and loses no work: the statistics give findings with no kind, and the blocking judge ends `failed`
* Item 14 states in `CONTRACTS.md` what the specifiers do today, and gives no role a new rule. In the committed records
  the entry that follows a spec review with findings is nearly always the specifier's and names the labels
* Item 10 covers every line number and not only those of the six entries, since the introduction speaks of them all, and
  since the task itself and a unit merged before it, such as 0207, may move others
* The statement of C35 on what a refusal of the hook prints is not changed here. It is left to a unit of its own
* The wording is the implementer's, but for the id and the place of the new entry

## Beyond the request

Found while the fourteen were checked, and left out unless the human takes them. Each changes `CONTRACTS.md` alone.

1. C3 and C5 name `complete` as the one that reads the entry of a review. The reviewer and the review-merger rely on it
   as well, since the last review, which they start from, is defined in `process.md` by its entry. It costs a few words
   in each entry. Without it, who replaces one of the two roles is still sent to C8 and C9, which bind both
2. C22 names `units`, `approve`, `complete`, the change check and the sandbox as readers. `cancel`, `log`, `run` and
   `orchestrate` find the unit's directory the way `approve` does, and are not named. It costs a few words. Without it,
   a change to the form of the directory is still caught by the tests of these commands

## Log

- 2026-12-22T12:43:34Z [Claude Code, anthropic/claude-opus-5-6] as the specifier, drafted the task after an audit of the
  repository against its own rules, with the fourteen places each confirmed in the tree at `76aff13b`, and every line
  number that `CONTRACTS.md` cites compared with its text. The status is `draft`
- 2026-12-28T14:25:18Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `record.md` in full at
  `b5b2a8d8e398e53b0a6201bb19708a002bb6fe57`. Returned `F1`. The findings are in
  `.reviews/0209-contracts-md-says-what-the-code-and-the-roles-do/spec-review-2026-12-28T142506Z-openai-gpt-6.3-astra.md`.
- 2026-12-28T14:30:37Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, revised the record on the spec
  review. `F1` was accepted by the human and fixed: the new entry of item 14 cites `roles/spec-reviewer.md` as the
  opening of `CONTRACTS.md` says a Markdown file is cited on the tree the task is built on, so with line numbers, or by
  the heading alone once unit 0213 is built. The status stays `draft`
- 2026-12-28T14:30:55Z [human] approved the record. The status is `approved`
- 2026-12-28T15:32:56Z [Claude Code, anthropic/claude-opus-5-6] as the planner, found that the task needs no plan: it is
  fourteen corrections of `CONTRACTS.md` alone, and the record gives the entry and the content of each, with the checks.
  All fourteen fit the tree at `a6dd9b3e`, compared with the code and the role files. Three things differ from
  `76aff13b`, and the record settles each. Unit 0213 is built, so `roles/reviewer.md` is cited by headings and item 10
  is left with the line numbers of code, and the new entry of item 14 cites `roles/spec-reviewer.md` by its heading
  alone. `C36` and `C37` are taken by then, so the next id that no entry has had, which item 14 asks for, is `C38`. The
  numbers that now point at other text are those of `scripts/agentrite.mjs` in C3, C21, C22 and C25, of
  `container/unit-clone.sh` in C1, C12, C20 and C22, and of the three constants of `scripts/agentrite-outcome.mjs` in
  C25, now at 136, 141 and 146. The implementer compares every number again on the final tree. The status is `approved`
- 2026-12-28T15:34:36Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, began the work. The status is
  `in-progress`
- 2026-12-28T15:36:07Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, made the fourteen corrections of
  `CONTRACTS.md` in `a5eb57c7`, the new entry being `C38`. Line numbers: those cited in C1, C3, C12, C20, C21, C22 and
  C25 had moved and point at their text again, and the other ones the document cites were compared with the tree and
  left. On `a5eb57c7`, `npm test` reported 3615 tests, 3573 passed, 0 failed and 42 skipped, and `npm run check-changes`
  exited 0. No test was added, since no logic is
- 2026-12-28T15:38:31Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at
  `0658867b182afc3c3d3abd304816cfd94c166911` for merging as a full review. Returned `S1` and `C1`. The findings are in
  `.reviews/0209-contracts-md-says-what-the-code-and-the-roles-do/review-2026-12-28T153808Z-openai-gpt-6.3-astra.md`.
  The suite skipped 42 tests.
- 2026-12-28T15:39:41Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `0658867b182afc3c3d3abd304816cfd94c166911` for merging as a full review. Returned `S1`, `S2` and `S3`. The findings
  are in
  `.reviews/0209-contracts-md-says-what-the-code-and-the-roles-do/review-2026-12-28T153916Z-openai-gpt-6.2-sol.md`.
- 2026-12-28T15:40:17Z [Claude Code, anthropic/claude-sonnet-5-6] as the review-merger, merged the reviews of the unit
  at `0658867b182afc3c3d3abd304816cfd94c166911` into one. Returned `S1`, `S2`, `S3`, `S4` and `C1`. Blocking findings:
  `S1`, `S2`, `S3`, `S4`. The merged review is
  `.reviews/0209-contracts-md-says-what-the-code-and-the-roles-do/merged-2026-12-28T154017Z-anthropic-claude-sonnet-5-6.md`,
  of the source reviews `review-2026-12-28T153808Z-openai-gpt-6.3-astra.md` and
  `review-2026-12-28T153916Z-openai-gpt-6.2-sol.md`. No source review was left out
- 2026-12-28T15:42:15Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, `S1`, `S2`, `S3`, `S4` and `C1`
  are accepted by the definition of the orchestrator and fixed in `CONTRACTS.md` in `ff1ab53e`. All five are settled in
  documentation alone, so no regression run is owed. On `ff1ab53e`, `npm test` reported 3615 tests, 3573 passed, 0
  failed and 42 skipped, and `npm run check-changes` exited 0
- 2026-12-28T15:42:15Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, read item 9 as speaking of a
  unit's number of four digits, as `process.md` defines it: by such a number the sandbox does not find a directory that
  does not open with four digits, and C22 also says that given fewer digits it finds one that opens with them and a
  hyphen, as `container/unit-clone.sh` does
- 2026-12-28T15:43:55Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `36a94e4b056cc7e73c4dfd39415242a2728dd725` for merging as a delta review from
  `0658867b182afc3c3d3abd304816cfd94c166911`. Returned no findings. The findings are in
  `.reviews/0209-contracts-md-says-what-the-code-and-the-roles-do/review-2026-12-28T154331Z-openai-gpt-6.2-sol.md`. The
  suite skipped 42 tests.
- 2026-12-28T15:44:10Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at
  `36a94e4b056cc7e73c4dfd39415242a2728dd725` for merging as a delta review from
  `0658867b182afc3c3d3abd304816cfd94c166911`. Returned no findings. The review is in
  `.reviews/0209-contracts-md-says-what-the-code-and-the-roles-do/review-2026-12-28T154347Z-openai-gpt-6.3-astra.md`.
  The suite skipped 42 tests.
- 2026-12-28T15:44:27Z [Claude Code, anthropic/claude-sonnet-5-6] as the review-merger, merged the reviews of the unit
  at `36a94e4b056cc7e73c4dfd39415242a2728dd725` into one. Returned no findings, with `S1`, `S2`, `S3`, `S4` and `C1`
  corrected. Blocking findings: none. The merged review is
  `.reviews/0209-contracts-md-says-what-the-code-and-the-roles-do/merged-2026-12-28T154427Z-anthropic-claude-sonnet-5-6.md`,
  of the source reviews `review-2026-12-28T154331Z-openai-gpt-6.2-sol.md` and
  `review-2026-12-28T154347Z-openai-gpt-6.3-astra.md`. No source review was left out
- 2026-12-28T15:45:04Z [human] set the unit to implemented, on the review at `36a94e4b056cc7e73c4dfd39415242a2728dd725`.
  The status is `implemented`
