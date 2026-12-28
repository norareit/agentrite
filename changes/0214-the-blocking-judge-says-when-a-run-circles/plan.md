# The blocking judge says when a run circles

## Approach

The unit changes the text of two files: the judge's role file and the entry C12 of `CONTRACTS.md`, which gives the form
of the judge's file. The words of R1 to R3 are copied from `spec.md`, without the two spaces its list indents them by,
and no word of them is changed. Only the sentence of R7 is worded here.

No test is added or changed, so the plan has no commit point for tests. The unit adds no logic: no code writes or reads
the judge's file, as the "Guarded by" of C12 says, and a test that pins the words would only repeat them. The words are
compared with the spec by a command under "Verification".

The wrappers of the judge, as `.claude/agents/blocking-judge.md`, hold only the description of the front matter, which
R4 keeps, so `npx agentrite refresh` is not run.

## Files

- `extra-roles/blocking-judge.md`: the new section "A circle", the sentence and the example of "Your file", and one
  sentence in "What you report"
- `CONTRACTS.md`: the form of the judge's file in C12

## Tasks

- [x] In `extra-roles/blocking-judge.md`, add the section "A circle" with the text of R1 between "What you judge" and
  "Your file" (R1)
- [x] In the second sentence of "Your file", replace "the verdict lines where there are findings:" by "the verdict lines
  where there are findings, and for no circle `- Circle: none.`:" (R2)
- [x] In the example of "Your file", add the two lines of R3 after the line `  Ruling:` of the demotion of C2, inside
  the fence (R3)
- [x] In the first paragraph of "What you report", add after "its path and the labels of those demotions." the sentence
  "Each also names every circle its file calls, by its labels." Leave the condition on an empty `Ruling:` as it is,
  since it covers the ruling under a circle already (R7)
- [x] In C12 of `CONTRACTS.md`, extend the sentence of "Form" on the file of the blocking judge: after the verdict lines
  stands one line `- Circle: none.`, or for each thread the judge calls a line `- Circle: <labels>. <reason>` with the
  line `  Ruling:` under it, completed as the one under a `DEMOTE`. The line on a circle stands also in a file without a
  verdict line. Change nothing else of the entry: its writers, readers, "Stated at" and "Guarded by" stay true (R5)
- [x] Log in `record.md` that the reworded sentences of the role file were checked against unit 0203, whose commit
  `4a666373` wrote them, by its R5, R6 and R9: the file still holds nothing but the form given, and the items of the
  report keep the path, the labels and the condition they had (R2, R4, R7)
- [x] Before the commit, see by `git status --short` that no file but the two of "Files" and the unit's documents has
  changed, and take back any other change (R6)

## Verification

- [x] `npx rumdl fmt` was run on the Markdown files of each commit before it, and no line but a table row is longer than
  120 characters
- [x] With whitespace normalised, `extra-roles/blocking-judge.md` holds the section of R1, the words of R2 and the two
  lines of R3 as `spec.md` gives them, each once. In the example the two lines stand unwrapped, the second indented by
  two spaces
- [x] `git diff --word-diff 306dfbb3 -- extra-roles/blocking-judge.md` shows the additions of R1, R2, R3 and R7 and
  no other change of a word, with the front matter, the criteria and the outcome untouched (R4)
- [x] `git diff --name-only 306dfbb3` lists, besides the unit's documents, the two files of "Files" and nothing else
  (R6)
- [x] `npm test` and `npm run check-changes` pass on the final tree

## Commit Points

- [x] `feature-0214 Let the blocking judge say when a run circles`: `extra-roles/blocking-judge.md` and `CONTRACTS.md`,
  which give the same form and so change together
