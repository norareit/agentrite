# 0162 Spec reviews that know when to stop

## Approach

The unit changes the text of two role files and the entry C27, and adds one test. No code changes, so
`spec-review-stats.mjs` and its tests stay as they are.

The room of R6 is tight: the two role files hold exactly the 2,477 words allowed, 1,514 and 963, with the wording below
and the removals the spec names. The planner applied both to copies of the files outside the repository, counted them
with `wc -w`, and ran `npx agentrite wrap`'s wrapping and the check of the new test on them. Put the wording in as it
stands. A change of it that adds a word takes one away elsewhere in the new text, and never from a text the spec does
not name for removal.

### The text of `roles/spec-reviewer.md`

"Reporting" holds this and nothing else:

````markdown
Number the findings `F1`, `F2` and on, serious first, each with a heading of this form:

```markdown
### F1. Serious. Contradiction. [What is wrong, and where: file, and requirement, decision or section]
```

* **Grade**: `Serious` when the unit, built as a planner would most likely read the documents, would do the wrong thing
  or lose something for those who use it, and nobody would see and correct it cheaply, or it could not be built or
  checked. Otherwise `Minor`
* **Kind**: one listed above, or `No kind`

A minor finding is its heading alone. Under a serious one, explain it and what the planner, the implementer or the
reviewer would meet if the unit were approved as it is.

State plainly when you have no findings. When none is serious, in a delta review too, say the documents need no further
review.

Save your complete findings also in `.reviews/<unit-directory>/`, with the prefix `spec-review` and the name and the
frontmatter that `process.md` gives.
````

The spec names these removals for the file, and the rest of it stays as it is:

* "What you judge against": the sentence that opens "A statement about what exists is what costs most", so that the
  bullet ends at "running the commands that show it"
* "Where the findings go": the sentence "You change neither the spec nor the decision."
* "You change nothing under review": the sentence that opens "Tool restrictions"
* "Reporting": the reason after "State plainly when you have no findings", and the reasons and the sentence on the
  directory after the rule on where the findings are saved. The text above has them out already

The heading of the form stands in a fenced block, so that wrapping cannot break it and the test reads it from there.
Where a finding is stands in that heading, as R2 has it, and no longer in a bullet of its own.

### The text of `roles/specifier.md`

The bullet on the numbers of "Beyond the request" loses its example and its last sentence. It ends:

```markdown
  requirement ending with `(was BTR<n>)`, and leaves in its place the one line `BTR<n>: taken, now R<m>`. An item left
  out stays as it was written
```

The section "Revising the spec on a finding" becomes "Revising the spec", since the alarm on the length holds for every
revision. Its two paragraphs of today stay word for word between the two new ones:

````markdown
## Revising the spec

For each finding of a spec review, recommend that the human fix it, record it as a limitation or decline it, and say
what that adds to the spec. Fixing is no default.

Where the human's decision on a finding leaves to the specifier how it is settled, settle a case the request does not
need by recording it as outside the supported usage, as a limitation among the decisions, and not by a requirement for
it.

A revision states what will be true and not how the work is done, and leaves to the plan a case whose readings differ
only in how.

Stop before a revision that is over 50% longer, in words, than the length the human last accepted, or else than the
first version. Name the decision or requirements behind the growth, and offer a cheaper alternative with what it gives
up. The human decides. Log the length they accept.
````

### The entry C27 of `CONTRACTS.md`

* **Form**: the labels `F1`, `F2` and on, and the heading of a finding,
  `### F<n>. <grade>. <kind>. <what is wrong, and where>`, the grade `Serious` or `Minor` and the kind one of "What you
  look for" or `No kind`. What it says of the entry `as the spec-reviewer` stays
* **Written by, relied on by**: what it says stays, with `npm run spec-review-stats` as a reader added. It takes the
  path of the findings file from the entry, and the label and the kind of each finding from its heading there. Where the
  file is not there, it takes the labels from the entry
* **Stated at**: the lines of `roles/spec-reviewer.md` for the heading, the delta and the entry, and those of
  `spec-review-stats.mjs` for `SPEC_REVIEW_KINDS`, `findingsFilePath`, `kindOf`, `findingsOfFile` and `labelsOfEntry`.
  "No code reads them" goes
* **Breaks**: what it says stays, with what a heading of another form does: the statistics miss the finding, or count it
  under another kind or as `unlabelled`. A finding of `No kind` whose text names a kind is counted under that kind,
  which the human accepted on F4
* **Guarded by**: `C27` of `tests/contracts.test.mjs`

With the wording above, the lines of the two role files that `CONTRACTS.md` names become those below. Check each against
the files as committed, by opening the lines:

| Entry | File                     | Today                      | Then                             |
|-------|--------------------------|----------------------------|----------------------------------|
| C12   | `roles/spec-reviewer.md` | 90                         | 97 to 98                         |
| C13   | `roles/specifier.md`     | 55 to 58                   | 55 to 58                         |
| C13   | `roles/spec-reviewer.md` | 69 to 71                   | 68 to 70                         |
| C19   | `roles/specifier.md`     | 73                         | 72                               |
| C27   | `roles/spec-reviewer.md` | 81, 111 to 127, 129 to 143 | 80 to 92, 114 to 130, 132 to 146 |

## Files

- `tests/contracts.test.mjs`: the test of C27, and the import of what it reads the heading with
- `roles/spec-reviewer.md`: "Reporting", and the removals
- `roles/specifier.md`: the bullet on "Beyond the request", and the section on revising
- `CONTRACTS.md`: the entry C27, and the lines of the two role files in the entries of the table above
- `changes/0162-spec-reviews-that-know-when-to-stop/record.md`: the log

`README.md`, `WORKFLOWS.md`, `SETUP.md`, `COMMANDS.md` and `CONTRIBUTING.md` do not change: none states the form of a
finding, and what each says of the spec-reviewer and the statistics stays true. The wrappers of the roles do not change,
since neither `description` does. `CHANGELOG.md` is written at the release.

## Tasks

- [x] In `tests/contracts.test.mjs`, after the test of C26, add `contract('C27', ...)`: take the heading from the fenced
  block of "Reporting" of `roles/spec-reviewer.md` with `exampleEntry`, given the start `### F1. `, and import
  `findingsOfFile` and `SPEC_REVIEW_KINDS` from `../spec-review-stats.mjs`. Assert that the heading holds `Serious` and
  `Contradiction`, so that the replacements below replace something. For both grades, each kind of
  `SPEC_REVIEW_KINDS` and the labels 1 and 12, put in place of those of the heading, assert that `findingsOfFile` gives
  that label and that kind, also when the text under the heading names other kinds. Assert that the role names
  `No kind`, and that a heading with it and nothing below that names a kind is read with its label, as `unlabelled`.
  Each message is made with `because('C27', ...)` (R7)
- [x] In `roles/spec-reviewer.md`, replace the text of "Reporting" with the text above (R1, R2, R3, R6)
- [x] In `roles/spec-reviewer.md`, make the three removals outside "Reporting" (R6)
- [x] In `roles/specifier.md`, shorten the bullet on the numbers of "Beyond the request" as above (R6)
- [x] In `roles/specifier.md`, rename the section on revising and add its first and its last paragraph as above, the two
  between them unchanged (R4, R5)
- [x] In `CONTRACTS.md`, rewrite C27 as above (R7)
- [x] In `CONTRACTS.md`, correct the lines of the two role files in C12, C13, C19 and C27 (R7)
- [x] Log in `record.md` the units and commits the changed text was checked against, as `AGENTS.md` asks, with what each
  asked for that still holds. `git log -S` gives 0067 (`1d3187fb`) for the text of "Reporting", the reason for checking
  statements and the sentence on neither the spec nor the decision, 0121 (`eb120221`) for the sentence on tool
  restrictions, 0125 (`5d824eae`) for the prefix and the directory, 0119 (`1a0bf8e2`) for the numbers of "Beyond the
  request", and 0148 (`77cce3fc`) for the section on revising. Requirement 11 of 0067 asks for the location, what is
  wrong, why it matters and the kind of each finding, which R2 changes for a minor one. Log the two counts of `wc -w` in
  the same entry (R6)

- [ ] In the test of C27, nest no deeper than two levels, say in each message which text was read, and make the
  `No kind` heading from the one of the role (review findings `C1` and `C4`)
- [ ] In `CONTRACTS.md`, have C12 name the statistics as a reader of a spec review file, and C27 say which headings
  break the statistics and that the path stands in backticks (review findings `C2`, `C3` and `C6`)

## Verification

- [x] `npm test` at the commit point of the test: the test of C27 fails, since the role holds no fenced heading, and
  every other test passes
- [x] `npm test` on the final tree, which runs the end-to-end tests as well: every test passes
- [x] `wc -w roles/spec-reviewer.md roles/specifier.md` prints at most 1571 for the first and at most 2477 in total (R6)
- [x] `git diff d14c92ef -- roles/`, from the commit the branch is cut from, removes nothing but what the spec names,
  the bullets that "Reporting" restates and the words of the renamed heading (R2, R4, R6)
- [x] `grep -n "spec-reviewer.md\|specifier.md" CONTRACTS.md` finds no line number that does not hold the text its entry
  means (R7)
- [x] `git diff d14c92ef --stat` names the files of "Files" and those of this unit's directory alone
- [x] `npx agentrite wrap` has run on the Markdown files of each commit before it, and `npm run check-changes` passes
  after the last commit

## Commit Points

- [x] `feature-0162 Test the heading of a finding of the spec-reviewer`: `tests/contracts.test.mjs`
- [x] `feature-0162 Grade the findings of a spec review and watch the length of a spec`: the two role files,
  `CONTRACTS.md`, and the entry of `record.md` on the text checked
