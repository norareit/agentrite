# A review reads the diff file by file

## Approach

One passage, the text of R1 to R3, goes word for word into two role files, and one bullet goes into `HARNESSES.md`. No
code changes.

**The passage is not written here.** The spec has it be the text the evaluation `reviewer-diff-cut` is of, which stands
as the candidate text at commit `29f12cb` of `agentrite-evals`. The sandbox does not hold that repository, and a text
written anew would be another one than the human and the spec review settled. So the first task takes it from
`record.md`, where the human has it logged, and stops without it.

**The evaluation comes before the review of this unit.** R8 to R11 are requirements, so a review made without the entry
of R8 has a blocking finding that no implementer can fix. The last task looks for the entry, and in a step of the
orchestrator the implementer ends there with `needs-human` when it is missing. The implementer never writes a figure of
its own into it.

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

- [ ] Find in `## Log` of `record.md` the entry that gives the passage in full, with the commit of `agentrite-evals` it
  is taken from. Without one, stop and ask the human for it, and write no text in its place (R9)
- [ ] Check the passage against the spec before using it: it names `git diff --name-status` and a command for each
  file's diff (R1), says all that R2 has it say, asks for the statement of R3 in both cases, holds for every diff the
  reviewer reads (R4), fits a unit review of the security reviewer as it stands (R12), and is at most 90 words by
  `wc -w` (R5). Where it fails one, stop and name which to the human, and do not reword it (R1, R2, R3, R4, R5, R12)
- [ ] In `tests/repository-own-files.test.mjs`, add a test that takes the one paragraph of "What you read" of
  `roles/reviewer.md` that holds `git diff --name-status`, and asserts, with whitespace normalised, that the paragraph
  stands once in that file, that it stands once in `extra-roles/security-reviewer.md`, and that there it stands between
  `* **A unit review**` and `* **An audit**`. Read the sections with `sections` of `tests/markdown.mjs`. See it fail
  because no paragraph is found (R4, R12)
- [ ] Add the passage to `roles/reviewer.md` at the place "Approach" gives, changing no other line (R1, R2, R3, R4, R5)
- [ ] Add the same passage to `extra-roles/security-reviewer.md` at the place "Approach" gives, changing no other line,
  and see the test pass (R12)
- [ ] In `CONTRACTS.md`, move every line number under "Stated at" of `roles/reviewer.md` and of
  `extra-roles/security-reviewer.md` that stands below the passage by the lines it added, and check each against the
  text it cites. Log in one line of `record.md` that this follows from the added lines (R1, R12)
- [ ] In `HARNESSES.md`, under "What is particular to it" of "Antigravity CLI", add a bullet before the one on a
  headless run without a login: `Its command tool keeps about 10,000 characters of a command's output and replaces the
  rest by a notice that names a file with the whole output, as seen in December 2026` (R13)
- [ ] Find in `## Log` the entry with the result of the evaluation `reviewer-diff-cut`. Without one, stop and ask the
  human to have it run on the passage as it stands in `roles/reviewer.md` at the commit of this work, and its result
  logged. With one, check that it holds each of the following, and stop for the human where it lacks one or shows it
  failed (R8, R9, R10, R11):
    - the commit of `agentrite-evals` that holds the write-up, and the two measures over the three repetitions for each
      of the two configurations and each of the three cases, named by their place in the table of cases (R8)
    - that the text evaluated is word for word the passage of `roles/reviewer.md` (R9)
    - the three results of R10: a cut diff in at least one trial of each case without the text, no changed file cut,
      never read whole and unnamed in the nine trials with it, and a larger share read whole with it in each case (R10)
    - whether more, as many or fewer keyed findings are reported with the text, and the count of findings graded not
      real of each configuration. When the outcome is worse by more than the one that the spec reads as no difference,
      also an entry of `[human]` that decides to keep the text (R11)
    - counts and shares alone, with no name of the other project, its unit or a variant, and no text of a finding (R8)

## Verification

- [ ] `npx agentrite wrap` was run on the Markdown files of each commit before it
- [ ] `git diff --numstat` against the merge base shows no removed line in `roles/reviewer.md` and
  `extra-roles/security-reviewer.md`, and `wc -w` of each file grew by at most 90 (R5, R12)
- [ ] `git diff --name-only` against the merge base lists only the files of "Files" and this unit's documents, so that
  no other instruction file, template or script changed (R6, R7)
- [ ] `npm test` passes on the final tree
- [ ] `npm run check-changes` passes once the work is committed

## Commit Points

- [ ] The test of the passage, which fails there and alone may fail
- [ ] The passage in both role files, with the line numbers of `CONTRACTS.md`
- [ ] The bullet of `HARNESSES.md`
