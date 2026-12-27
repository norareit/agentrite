# A review reads the diff file by file

## Approach

One passage, the text of R1 to R3, goes word for word into two role files, and one bullet goes into `HARNESSES.md`. No
code changes.

**The passage is taken from `record.md`.** It stands whole in the entry of `2026-12-27T12:56:25Z`, between the marks
`>>>` and `<<<`, which are not part of it. The evaluation was made of that text, so it is copied and not reworded, and
only its line breaks may change.

**The evaluation is done.** Its result is the entry of `2026-12-27T18:22:16Z`, which delivers R8 to R11, and the
implementer runs no trial and changes no figure. It showed that the diffs are read whole with the passage, and no effect
on the findings, so nothing the unit writes claims one.

These points of the tree shape the work:

- In `roles/reviewer.md` the passage is a paragraph of its own in "What you read", directly after the paragraph that
  opens `Run what you need in order to judge the work`, which names `git diff` against the merge base. There it holds
  for a full, a delta and a source review, and "Re-reviewing a unit" gets no sentence (R4)
- In `extra-roles/security-reviewer.md` it goes at the end of the bullet "A unit review" of "The two modes", as a
  paragraph of that bullet, indented by two spaces. The bullet "An audit" and the paragraphs after the list, which are
  on both modes, do not get it (R12)
- The two copies break their lines at other words, since one is indented, so the test compares them with each run of
  whitespace as one space
- `CONTRACTS.md` cites lines of both role files under "Stated at", and the passage moves those below it. Only these
  numbers change there, and no form does. The spec says that of the reference documents only `HARNESSES.md` changes, and
  this is read as being on what the documents say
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

- [x] In `tests/repository-own-files.test.mjs`, add a test that takes the one paragraph of "What you read" of
  `roles/reviewer.md` that holds `git diff --name-status`, and asserts, with whitespace normalised, that the paragraph
  stands once in that file, that it stands once in `extra-roles/security-reviewer.md`, and that there it stands between
  `* **A unit review**` and `* **An audit**`. Read the sections with `sections` of `tests/markdown.mjs`. See it fail
  because no paragraph is found (R4, R12)
- [x] Add the passage to `roles/reviewer.md` at the place "Approach" gives, changing no other line (R1, R2, R3, R4, R5)
- [x] Add the same passage to `extra-roles/security-reviewer.md` at the place "Approach" gives, changing no other line,
  and see the test pass (R12)
- [x] In `CONTRACTS.md`, move every line number under "Stated at" of `roles/reviewer.md` and of
  `extra-roles/security-reviewer.md` that stands below the passage by the lines it added, and check each against the
  text it cites. Log in one line of `record.md` that this follows from the added lines (R1, R12)
- [x] In `HARNESSES.md`, under "What is particular to it" of "Antigravity CLI", add a bullet before the one on a
  headless run without a login: `Its command tool keeps about 10,000 characters of a command's output and replaces the
  rest by a notice that names a file with the whole output, as seen in December 2026` (R13)
- [x] Compare the passage in both role files with the one in the entry of `2026-12-27T12:56:25Z`, with whitespace
  normalised, and log that the text evaluated is the text both files hold, so that the entry of `2026-12-27T18:22:16Z`
  stands for it. Where they differ, correct the role files and not the entry (R8, R9, R10, R11)

## Verification

- [x] `npx agentrite wrap` was run on the Markdown files of each commit of the implementation before it, but for
  `5c4cf2c1`, the commit that began the work, as `record.md` says
- [x] `git diff --numstat` against the merge base shows no removed line in `roles/reviewer.md` and
  `extra-roles/security-reviewer.md`, and `wc -w` of each file grew by at most 90 (R5, R12)
- [x] `git diff --name-only` against the merge base lists only the files of "Files" and this unit's documents, so that
  no other instruction file, template or script changed (R6, R7)
- [x] `npm test` passes on the final tree
- [x] `npm run check-changes` passes once the work is committed

## Commit Points

- [x] The test of the passage, which fails there and alone may fail
- [x] The passage in both role files, with the line numbers of `CONTRACTS.md`
- [x] The bullet of `HARNESSES.md`
