# 0159 The reviewer runs the suites in the background

## Approach

The unit adds one paragraph to the kit's reviewer role file, `roles/reviewer.md`, and changes nothing else in it. The
tree is that of `5b2d7fa1`, the head of `master`, which the branch is cut from.

The paragraph goes in "What you read", directly after the paragraph that opens "Run what you need in order to judge
the work", and before the paragraph that opens "**You change nothing under review.**". That paragraph and the section
"You change nothing under review" stay word for word as they are, so that what they say stays true (R3): the reviewer
still runs the suites on the tree under review whether or not the record claims they passed, and still changes nothing
under review. The output file is outside the working tree, which keeps it out of what is under review, as the spec's
decisions give it.

The wording below is the plan's, so that the role file grows by no more than the change needs. It is put in as written
and wrapped by `npx agentrite wrap`:

```markdown
Before you read the code, start the full suites on the tree under review, in the background where your harness can
run a command so, with their output written to a file outside the working tree, and go on with the review while they
run. Take their result from that file, and run them again only when the tree under review changes.
```

The first sentence delivers R1: the full suites, on the tree under review, started before the code is read, in the
background where the harness can, output to a file outside the working tree, and the review going on meanwhile. Where
the harness cannot run a command in the background, the condition leaves the suites run in the foreground, as the
spec's decisions give it, with no sentence of its own. The second sentence delivers R2.

The paragraph adds text and rewords none, so the rule of `AGENTS.md` on shortening or rewording text in a file in
scope, which asks for a search by `git log -S`, does not apply.

**What else stays as it is.** The frontmatter `description` of the role file, which says the reviewer runs the suites
itself, stays true and is not changed, so the agents' wrappers generated from it and their fixtures under
`tests/fixtures/` do not change. `process.md`, the standards, the other role files, `orchestrator.project.json` and the
start-up options of the harnesses are not changed, as the spec's non-goals and decisions give them. No document of the
repository describes how the reviewer runs the suites, so none changes: the one mention of a reviewer running the
suites outside the role files, the example summary of a step in `ORCHESTRATOR.md`, stays true. `CHANGELOG.md` is
written at the release, as `AGENTS.md` says.

**No planned tests in this unit.** It adds no logic, so the standards ask for no unit test, and the spec asks for no
test of the wording. It therefore has no commit point of planned tests. No test of `tests/contracts.test.mjs` matches
text of the paragraph the unit adds to, so none changes. What the unit must make true of the text is checked by the
commands under "Verification".

## Files

- `roles/reviewer.md`: the paragraph of "Approach", added in "What you read" (R1, R2, R3)
- `changes/0159-reviewer-runs-the-suites-in-the-background/record.md`: the log entries of the work and of the checks

## Tasks

- [x] In `roles/reviewer.md`, add the paragraph of "Approach" after the paragraph that opens "Run what you need in
  order to judge the work" and before the paragraph that opens "**You change nothing under review.**", changing no
  other line of the file (R1, R2)
- [x] Run `npx agentrite wrap roles/reviewer.md`, and confirm that the paragraph is wrapped at 120 characters and that
  the wrapping changed no other paragraph of the file (R1, R2)
- [x] Confirm by the checks under "Verification" that the change to `roles/reviewer.md` adds lines and removes none,
  and that the sentence "and the suites on the tree under review, whether or not the record claims they passed" and
  the section "You change nothing under review" are in the file as on `5b2d7fa1` (R3)
- [x] Run the checks under "Verification" on the final commit, and log in `record.md` what each reported, naming any
  test skipped for want of Docker (R1, R2, R3)

## Verification

- [x] `git diff --numstat 5b2d7fa1 -- roles/reviewer.md` prints `0` as the count of removed lines, the second field
  (R3)
- [x] `git diff --exit-code 5b2d7fa1 -- process.md standards.md roles/implementer.md roles/planner.md
  roles/specifier.md roles/review-merger.md extra-roles tests/fixtures`, run as one line, exits 0 (R3)
- [x] `grep -c 'whether or not the record claims they passed' roles/reviewer.md` prints `1`, and
  `grep -c 'You change nothing under review' roles/reviewer.md` prints the same count as on `5b2d7fa1` (R3)
- [x] `grep -n 'in the background' roles/reviewer.md` shows the added paragraph in "What you read", before the
  paragraph that opens "**You change nothing under review.**" (R1, R2)
- [x] `npx agentrite wrap --check roles/reviewer.md changes/0159-reviewer-runs-the-suites-in-the-background/plan.md
  changes/0159-reviewer-runs-the-suites-in-the-background/record.md`, run as one line, exits 0 (R1, R2)
- [x] `git diff 5b2d7fa1 -- roles changes/0159-reviewer-runs-the-suites-in-the-background | grep '^+' |
  LC_ALL=C grep -c $'\xe2\x80\x94'`, run as one line, prints 0, which is the count of em dashes added (R1, R2)
- [x] `npm test` passes (R3)
- [x] `npm run check-changes` exits 0, on the committed work (R1, R2, R3)

## Commit Points

The unit schedules no planned tests, as "Approach" says, so it has no commit point of them.

- [x] `feature-0159 Plan the paragraph of the reviewer on the suites`, with `plan.md` and the entry of `record.md`
  that the plan is written
- [x] `feature-0159 Have the reviewer run the suites in the background`, with `roles/reviewer.md` and the entry of
  `record.md` on the work
- [x] `feature-0159 Record the checks of the finished work`, with `plan.md` and `record.md`
