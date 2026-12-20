# A shadow judge of blocking findings

## Approach

The unit is one new role file, the entries of `CONTRACTS.md` that it touches, one table row and the two tests that list
the files of `extra-roles/`. No code, setting or wrapper changes, so `agentrite.json` does not name the judge and
`npx agentrite refresh` is not run (R12).

The role file is written from R2 to R9 and R13 of the spec. `prompts/reach-and-harm.txt` is in `agentrite-evals` and not
in this repository, so the criteria are taken from R3, which gives them in meaning. These points of kit 9.7.0 shape the
file:

- The last review of the run is found by its entry in `record.md`, the review-merger's or that of a reviewer whose
  review is not merged. The entry names the commit, the review's file and, in its `Blocking findings:` sentence, the
  labels that are open and block
- The outcome to copy is `<number>-<role>.outcome.json` in `.orchestrator/<unit-directory>/<run>/`, or
  `.orchestrator/<unit-directory>--<name>/<run>/` on a variant, where the judge's own run is the newest directory. It is
  the one with the highest number among those of the review-merger and the reviewer. A resume that reruns the judge has
  a directory of its own without that file, so the judge then looks in the run that `resumes` of `state.json` names, and
  so on back
- The prompt of a step already gives the keys of the outcome, the **Needed from you** list and what `afterwards` is, and
  `process.md` the directory, `<instant>` and `<model>` of a file of `.reviews` and what the last review is. The role
  file repeats none of these (R6)
- `parallelizable` is `false`: the judge runs after the review it judges and never in a group, and the test of the role
  files holds `true` for the reviewer alone

## Files

- `extra-roles/blocking-judge.md`: new, the role file
- `tests/repository-own-files.test.mjs`: the test of unit 0153, R1, which pins the content of `extra-roles/`
- `tests/agentrite-roles.test.mjs`: the test of unit 0127, R10, which lists the role files that say `parallelizable`
- `CONTRACTS.md`: C10, C12 and C23
- `CONTRIBUTING.md`: the row of `extra-roles/` in "What the repository holds besides the package"

## Tasks

- [ ] In `tests/repository-own-files.test.mjs`, expect `extra-roles` to hold `blocking-judge.md` and
  `security-reviewer.md` and nothing else, and change the test's title, which says the security reviewer alone, to
  match. In `tests/agentrite-roles.test.mjs`, add `extra-roles/blocking-judge.md` to the files that must say
  `parallelizable: false`. See both tests fail for the missing file (R1)
- [ ] Create `extra-roles/blocking-judge.md` with the front matter of a role file, `description` and
  `parallelizable: false`. The description says that the role judges the open blocking findings of the last review as a
  shadow that changes nothing, when to dispatch it and with what, and names no criterion. The text opens with the
  instruction to read `process.md`, linked as `../node_modules/agentrite/process.md` as in
  `extra-roles/security-reviewer.md`, and the project's standards (R1)
- [ ] State in it what the judge is given, the unit directory, when it runs, directly after the review-merger or after
  the reviewer of a round without one, and that its verdicts are advice to the human that change nothing that blocks,
  and that it sets no status (R2, R13)
- [ ] State which review it judges, the last review of the run, and only when the `review` of no file of its own names
  it, and that it gives each open blocking finding, and no other, `KEEP` or `DEMOTE` with a reason of one sentence (R2,
  R13)
- [ ] State what it judges against: `git show <commit>:changes/<unit>/spec.md` at the commit the review names, or
  `record.md` at that commit for a task without `spec.md` (R4)
- [ ] State the criteria, each bullet of R3 with its conditions and strength: both conditions of a `DEMOTE`, with a
  broad requirement read under the supported usage; that accepted input and a failure shown possible are no evidence
  that supported use meets it; what is never minor; and that everything else, a broken rule and real doubt are kept (R3)
- [ ] Give the form of the judge's file, as one example: the prefix `judge`, the frontmatter `commit` and `review`
  alone, a verdict line for each finding, and the line `  Ruling:` under each `DEMOTE`, left for the human to complete
  with `upheld` or `overruled`. Say that the file is saved also for a review without a blocking finding, with the
  frontmatter alone, and holds nothing else (R5)
- [ ] State that the judge changes no file git tracks, commits nothing and writes no entry in `record.md`, against what
  is asked of an extra role, and that nothing it writes but its own file and its final response names its files (R7)
- [ ] State its outcome in a step of the orchestrator: `done`, with `questions` and `declines` empty, and `findings`
  copied with `id`, `blocking` and `summary` unchanged from the outcome file that "Approach" describes, with how it is
  found, the way back through `resumes` among it. Say that the copy holds also when the step judged nothing, that it
  wins over the prompt's sentence that `findings` is empty for a step that reviewed nothing, and that the outcome is
  `failed` when the file is not found (R8, R13)
- [ ] State the items of `afterwards`: one for a review the step judged that has a blocking finding, with the path of
  the file and the labels it would demote, or none, out of how many, and one for each earlier file of its own in the run
  that has an empty `Ruling:` line, with the path and the labels of those demotions. Say that outside the orchestrator
  the final response gives the same (R9)
- [ ] Read the finished role file against "Instruction files" of `standards.md` and take out every sentence that
  `process.md`, the standards, `CONTRACTS.md` or `outcomeRequest` of
  `node_modules/agentrite/scripts/agentrite-outcome.mjs` already says, and every one the judge can do without. Keep the
  form of its file and its writing no entry (R6)
- [ ] In C12 of `CONTRACTS.md`, add the prefix `judge` and the form of the judge's file, which is no review and has a
  frontmatter of `commit` and `review` alone, the judge as its writer, the human as its one reader, its place in
  `extra-roles/blocking-judge.md` under "Stated at", and the judge under "Binds". Limit to the files of reviews what the
  entry says of the frontmatter of every file (R10)
- [ ] In C23, name the blocking judge as the one extra role that writes no entry, so that the reviewer does not read its
  file, under "Form", "Stated at", "Breaks" and "Binds" as each applies (R10)
- [ ] In C10, add that the blocking judge reads the outcome file of the step whose review it judges and copies its
  `findings`, finding it on a resume through `resumes` of `state.json`, with where this is stated, what breaks, that the
  judge ends `failed` or a repeat ends with a finding open, and the judge under "Binds" (R8, R10)
- [ ] In `CONTRIBUTING.md`, change the row of `extra-roles/` to name the security reviewer and the blocking judge as
  roles that are not in the package (R11)
- [ ] Bring the line numbers under "Stated at" of C10, C12 and C23 up to date where they moved (R10)

## Verification

- [ ] `npx agentrite wrap` was run on the Markdown files of each commit before it, and no line but a table row is longer
  than 120 characters
- [ ] Each of R1 to R9 and R13 is found in `extra-roles/blocking-judge.md`, read beside the spec, and its description
  names no criterion
- [ ] The names and places of the outcome files and of `resumes` in the role file agree with "What .orchestrator holds"
  of `node_modules/agentrite/ORCHESTRATOR.md`, and the files of this unit's own run in `.orchestrator/` show the names
- [ ] `git diff --name-only` against the default branch lists, besides the unit's documents, the five files of "Files"
  and nothing else (R12)
- [ ] `npm test` and `npm run check-changes` pass on the final tree

## Commit Points

- [ ] `feature-0203 Expect the blocking judge among the extra roles`: the two tests, which fail here
- [ ] `feature-0203 Add the blocking judge`: the role file, `CONTRACTS.md` and `CONTRIBUTING.md`
