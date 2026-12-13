# 0169 What only a rewrite of a commit could settle is a note

## Approach

The unit rewords the opening of one paragraph of `roles/reviewer.md` and one bullet of `roles/review-merger.md`, and
changes nothing else in the kit. The tree is that of `20d0803a`, the head of `master`, which the branch is cut from. The
role files under `node_modules/agentrite/` are the installed release's and are not edited.

The wording below is the plan's. It is put in as written and wrapped by `npx agentrite wrap`.

**`roles/reviewer.md`, "The three axes".** The paragraph that opens "A test the plan scheduled that the history shows"
is replaced by this one:

```markdown
What no change to the tree or to the unit's documents could settle, since it is on what a commit that exists holds or on
when something was done, is a note and not a finding, unless it is a blocking case of `process.md`. A test the plan
scheduled that the history shows written with or after the code it covers is such a note. Report a note when it shows in
the diff this review covers, in your response and in the findings file, apart from the findings and with no label of an
axis. It is not one of the `findings` of a step's outcome, never blocks, and asks nothing of the implementer, neither a
fix nor a proposed decline. A test found to be needed during the work, added to `plan.md` where there is one and logged
in `record.md`, is never a note, whenever it was written.
```

* The first sentence is the rule (R1). Its "unless" is all the file says of a broken rule on commits, which stays a
  finding (R5)
* The second sentence gives the late planned test as a case of the rule. It is the only case named: the spec rejects a
  list of cases, and the other cases of R2 fall under the first sentence (R2)
* From "Report a note" on, the words are those of 0118, with "a note" for "it" and "it" for "the late test" (R3). The
  last sentence is unchanged (R4)

The paragraph after it, which opens "A planned test that was not written", and the sentence of "Plan fidelity" on when a
box was ticked stay word for word (R4).

**`roles/review-merger.md`, "How you merge".** The last bullet, "A note of a late planned test in a source review is
carried into the merged review as a note", becomes:

```markdown
* Every note of a source review is carried into the merged review as a note
```

**Length.** The paragraph goes from 110 to 150 words, as the spec's decision of some 40 words expects, and the bullet
from 20 to 15. `wc -w` on `20d0803a` prints 2245 for `roles/reviewer.md` and 926 for `roles/review-merger.md`.

**Where the replaced text comes from**, by `git log -S`, as "The length of the kit's instructions" of `AGENTS.md` asks:
the reviewer's paragraph from `898c769c` of 0118, its R5 and R6, and the merger's bullet from `70fbcb37` of 0125, the
last sentence of its R5. The sentence on a ticked box, which is not touched, is from `89975cfb`
of 0154.

**What else stays as it is.** A search of the repository for what it says of notes found no other statement on a late
planned test. The implementer's and the planner's role files, `process.md`, the standards, the templates and the
orchestrator hold nothing on notes. No form of `CONTRACTS.md` changes, and its line numbers are those of the commit it
was last written on, so it is not edited for lines that move. The frontmatter of both role files is unchanged, and so
are the wrappers generated from it. `CHANGELOG.md` is written at the release.

**No planned tests in this unit.** It adds no logic, and no test matches the text it changes: those of
`tests/contracts.test.mjs` and `tests/package-documents.test.mjs` read other parts of the two files. It therefore has no
commit point of planned tests. What must be true of the text is checked under "Verification".

## Files

- `roles/reviewer.md`: the paragraph of "The three axes" on notes (R1, R2, R3, R4, R5)
- `roles/review-merger.md`: the last bullet of "How you merge" (R6)
- `changes/0169-what-only-a-rewrite-settles-is-a-note/record.md`: the word counts, the units and commits the rewording
  was checked against, and the checks (R7)

## Tasks

- [x] Log in `record.md` the counts of `wc -w roles/reviewer.md roles/review-merger.md` on `20d0803a` (R7)
- [x] In `roles/reviewer.md`, replace the paragraph as "Approach" gives it, changing no other paragraph of the file (R1,
  R2, R3, R4, R5)
- [x] In `roles/review-merger.md`, replace the last bullet of "How you merge" as "Approach" gives it, changing no other
  line (R6)
- [x] Run `npx agentrite wrap roles/reviewer.md roles/review-merger.md`, and confirm by `git diff` that it changed no
  other paragraph (R1, R6)
- [x] Check the two replaced texts against R5 and R6 of 0118 and R5 of 0125, and log in
  `record.md` the units and commits checked against and that their meaning, conditions and strength are kept, but for
  what R1 and R6 widen (R3, R4, R6)
- [x] Log in `record.md` the counts of `wc -w` of the two files on the finished work, and what the added words are for
  (R7)
- [x] Run the checks under "Verification" on the committed work, and log in `record.md` the commit and what each
  reported, naming any test skipped and its reason (R1 to R7)

## Verification

- [x] `git diff --name-only 20d0803a` lists `roles/reviewer.md`, `roles/review-merger.md` and files of the unit's
  directory, and nothing else (R7)
- [x] `git diff -U0 20d0803a -- roles` shows one hunk in each role file, the paragraph and the bullet of "Approach" (R4,
  R6)
- [x] `tr '\n' ' ' < roles/reviewer.md | grep -cF "is a note and not a finding, unless it is a blocking case of"` prints
  1 (R1, R5)
- [x] This command prints 1 (R2, R3):

  ```sh
  tr '\n' ' ' < roles/reviewer.md | grep -cF "written with or after the code it covers is such a note. \
  Report a note when it shows in the diff this review covers"
  ```
- [x] `grep -c 'Every note of a source review is carried into the merged review as a note' roles/review-merger.md`
  prints 1, and `grep -c 'late planned test' roles/review-merger.md` prints 0 (R6)
- [x] `npx agentrite wrap --check` on the two role files and on `plan.md` and `record.md` of the unit exits 0 (R1, R6)
- [x] `git diff 20d0803a | grep '^+' | LC_ALL=C grep -c $'\xe2\x80\x94'` prints 0, the count of em dashes added (R1, R6)
- [x] `npm test` passes (R1, R6)
- [x] `npm run check-changes` exits 0 on the committed work (R7)

## Commit Points

The unit schedules no planned tests, as "Approach" says, so it has no commit point of them. The plan itself is committed
by the planner, before these.

- [x] `feature-0169 Make what only a rewrite could settle a note`, with the two role files, `plan.md`, and the entries
  of `record.md` on the word counts and on the units and commits checked against
- [x] `feature-0169 Record the checks of the finished work`, with `plan.md` and `record.md`
