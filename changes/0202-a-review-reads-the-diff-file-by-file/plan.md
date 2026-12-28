# A review reads the diff file by file

## Approach

One passage, the text of R1 to R3, goes word for word into two role files, and one bullet goes into `HARNESSES.md`. No
code changes.

**The branch holds the first text, and the work left replaces it.** The spec was corrected to a narrower text after the
first one was built and reviewed. The two role files, the test and the line numbers of `CONTRACTS.md` are brought to it,
and the bullet of `HARNESSES.md` stays as it is. An open box below is work left, and a ticked one is work that the
correction does not touch.

**The passage is taken from `record.md`.** It stands whole in the first of the two entries of `2026-12-28T14:40:25Z`,
the one that corrected the spec, between the double quotes after "word for word", which are not part of it. It opens
with `A harness may cut` and has 70 words. The evaluation was made of that text, so it is copied and not reworded, and
only its line breaks may change. The text in the entry of `2026-12-27T12:56:25Z` is the first one and is used no more.

**The evaluation is done.** Its result for this text is the second entry of `2026-12-28T14:40:25Z`, which delivers R8 to
R11, and the implementer runs no trial and changes no figure. It showed that the diffs are read whole with the passage,
and no effect on the findings, so nothing the unit writes claims one.

These points of the tree shape the work:

- In `roles/reviewer.md` the passage is a paragraph of its own in "What you read", where the first text stands now,
  directly after the paragraph that opens `Run what you need in order to judge the work`, which names `git diff` against
  the merge base. There it holds for a full, a delta and a source review, and "Re-reviewing a unit" gets no sentence
  (R4)
- In `extra-roles/security-reviewer.md` it goes where the first text stands now, at the end of the bullet "A unit
  review" of "The two modes", as a paragraph of that bullet, indented by two spaces. The bullet "An audit" and the
  paragraphs
  after the list, which are on both modes, do not get it (R12)
- One copy is indented and the other is not, so the test compares them with each run of whitespace as one space
- `CONTRACTS.md` cites lines of both role files under "Stated at", and the passage moves those below it. At 120
  characters the passage takes 3 lines in each file where the first text takes 4, so each of these numbers falls by 1,
  and stands 4 above that of the merge base, `3793aa7a`. Only these numbers change there, and no form does. The spec
  says that of the reference documents only `HARNESSES.md` changes, and this is read as being on what the documents say
- The roles of this repository's own runs come from `node_modules/agentrite`, so its reviewers follow the passage only
  once a release holds it. The security reviewer's file is the working tree's and holds at once
- A change of the passage after the evaluation takes the trials again (R9). A review finding that asks for one is not
  applied by the implementer alone: it is put to the human, with that cost

## Files

- `tests/repository-own-files.test.mjs`: a test that both role files hold the same passage, once and in its place
- `roles/reviewer.md`: the passage, in "What you read"
- `extra-roles/security-reviewer.md`: the passage, in the bullet of a unit review
- `CONTRACTS.md`: the line numbers under "Stated at" that the passage moves
- `HARNESSES.md`: a bullet under "What is particular to it" of Antigravity CLI
- `changes/0202-a-review-reads-the-diff-file-by-file/record.md`: the entries

## Tasks

- [x] In `tests/repository-own-files.test.mjs`, change the test of the passage to the new text. It takes the one
  paragraph of "What you read" of `roles/reviewer.md` that opens with `A harness may cut a command's output`, in place
  of the one that holds `git diff --name-status`. That it opens so matters: the first text holds the same words further
  in, and a test that only looked for them would pass on it. The message of that assertion and the name of the test,
  which speaks of reading file by file, follow the new text. The other assertions stay: with whitespace normalised, the
  paragraph stands once in that file and once in `extra-roles/security-reviewer.md`, and there between
  `* **A unit review**` and `* **An audit**`. See it fail because no paragraph is found (R4, R12)
- [ ] In `roles/reviewer.md`, replace the paragraph that opens with `Read the diff file by file` by the passage,
  changing no other line (R1, R2, R3, R4, R5)
- [ ] In `extra-roles/security-reviewer.md`, replace the same paragraph by the passage, indented by two spaces, changing
  no other line, and see the test pass (R12)
- [ ] In `CONTRACTS.md`, lower by 1 every line number under "Stated at" of `roles/reviewer.md` and of
  `extra-roles/security-reviewer.md` that stands below the passage, the range that breaks over two lines in the entry on
  the files of `.reviews` among them, and check that each range cites the text it cited before. The ranges `20 to 27`
  and `24 to 27` of `roles/reviewer.md` stand above the passage and stay. Log in one line of `record.md` that this
  follows from the changed lines (R1, R12)
- [x] In `HARNESSES.md`, under "What is particular to it" of "Antigravity CLI", add a bullet before the one on a
  headless run without a login: `Its command tool keeps about 10,000 characters of a command's output and replaces the
  rest by a notice that names a file with the whole output, as seen in December 2026` (R13)
- [ ] Compare the passage in both role files with the one in the first entry of `2026-12-28T14:40:25Z`, with whitespace
  normalised, and log that the text evaluated is the text both files hold, so that the second entry of that time stands
  for it. Where they differ, correct the role files and not the entry (R8, R9, R10, R11)

## Verification

- [ ] `npx agentrite wrap` was run on the Markdown files of each commit of the implementation before it, but for
  `5c4cf2c1`, the commit that began the work, which the human recorded as an exception in `record.md`
- [ ] `git diff --numstat` against the merge base shows no removed line and 4 added lines in each of `roles/reviewer.md`
  and `extra-roles/security-reviewer.md`, and `wc -w` of each file grew by 70, within the bound of 90 (R5, R12)
- [ ] `git grep -n 'name-status' -- roles extra-roles tests/repository-own-files.test.mjs` finds nothing, so that
  nothing of the first text is left (R1, R12)
- [ ] `git diff --name-only` against the merge base lists only the files of "Files" and this unit's documents, so that
  no other instruction file, template or script changed (R6, R7)
- [ ] `npm test` passes on the final tree
- [ ] `npm run check-changes` passes once the work is committed

## Commit Points

- [x] The test of the passage, changed to the new text, which fails there and alone may fail
- [ ] The passage in both role files, with the line numbers of `CONTRACTS.md`
- [x] The bullet of `HARNESSES.md`
