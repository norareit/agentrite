# 0185 A regression run names its finding

## Approach

The unit changes the text of one role file and adds one contract. No code of the kit reads or writes the new entry, so
no code changes and no test guards the form (R4). One test changes, so that it keeps guarding C6 and C7 once the role
file holds a third example entry.

The new rule is one bullet of "Working the plan" in `roles/implementer.md`, directly after the bullet that opens with
"Show a regression test failing without the fix on a commit", which it extends, as the spec's decisions place it. The
bullet holds, in this order:

1. R1: a review finding settled by a change to code, one the implementer agreed with or one the human decided to be
   fixed, has a test that fails without the fix and passes with it, seen to fail on a commit as the bullet before says.
   A finding settled only by a change to documentation, to `plan.md` or to the record needs none
2. R2: the entry of the run opens with ``regression run of `<label>`: ``, then names the commit the run used without
   the fix and what failed, followed by the example entry of R2 of the spec, word for word, as a fenced block marked
   `markdown`. Then: one entry may name several labels when one run shows the tests of all of them failing, each label
   in backticks of its own and never as a range such as `` `S6` to `S8` ``, and the labels are those of the last
   review of the run, as for a proposed decline
3. R3: where no test can show the fix failing, as for a finding the suite cannot reproduce, the entry opens with
   ``regression run of `<label>`: none, `` and then gives the reason

A draft of the bullet, which the implementer may tighten as the rule of `AGENTS.md` on the length of the kit's
instructions asks, but which keeps every condition above:

```markdown
* Give a review finding you settle by a change to code, one you agree with or one the human decided to be fixed, such
  a test and such a run. A finding settled only in documentation, `plan.md` or the record needs none. The run's entry
  opens with ``regression run of `<label>`: ``, then names the commit the run used without the fix and what failed, as
  in this one:

  (the example entry of R2 of the spec, in a fenced block marked markdown)

  One entry names several labels, each in backticks of its own and never as a range such as `` `S6` to `S8` ``, when
  one run shows the tests of all of them failing. The labels are those of the last review of the run, as for a
  proposed decline. Where no test can show the fix failing, as when the suite cannot reproduce the finding, the entry
  opens with ``regression run of `<label>`: none, `` and then gives the reason
```

The test `C6 and C7` of `tests/contracts.test.mjs` takes the first and the second block marked `markdown` of
`roles/implementer.md` as the examples of the proposed decline and of the human's decision. The new example stands
before both, so the test is changed first to find each example by how its entry's text opens rather than by its
position. With the role file as it is, the changed test passes, since it pins existing behavior.

The new bullet moves the lines below it in `roles/implementer.md`, so the line numbers that `CONTRACTS.md` gives of
that file in C6, C7 and C12 are brought to the lines of the commit that adds the bullet, as the rule at the head of
`CONTRACTS.md` asks. C29 names lines 24 to 26, above the bullet, which do not move.

## Files

- `tests/contracts.test.mjs`: the test `C6 and C7` finds the example of the proposed decline and that of the human's
  decision among the blocks marked `markdown` of `roles/implementer.md` by the opening of their entries' text
- `roles/implementer.md`: the new bullet of "Working the plan", with its example entry
- `CONTRACTS.md`: the entry C34, and the line numbers of `roles/implementer.md` in C6, C7 and C12

## Tasks

- [x] In `tests/contracts.test.mjs`, in the test `C6 and C7`, replace `blocks[0]` and `blocks[1]` by a lookup among the
  blocks marked `markdown` of `roles/implementer.md`: the example of C6 is the block whose first entry's text
  `proposedDecline` reads a label of, and the example of C7 the block whose first entry `declineDecision` reads. Keep
  the failure messages opening with `C6 of CONTRACTS.md` and `C7 of CONTRACTS.md`, and fail with such a message where
  no block is found. Run `node --test tests/contracts.test.mjs` and see it pass on the role file as it is (R2)
- [x] In `roles/implementer.md`, add the bullet the Approach describes, directly after the bullet that opens with "Show
  a regression test failing without the fix on a commit", with the example entry of R2 of the spec word for word in a
  fenced block marked `markdown`. Leave the existing bullets' text as it is (R1, R2, R3)
- [x] Count the words the bullet adds with `wc -w` and log the count in one line of `record.md`, so that the reviewer
  can judge the added text by the rule of `AGENTS.md` on the length of the kit's instructions (R1, R2, R3)
- [x] In `CONTRACTS.md`, add after C33 the entry `## C34 The implementer's regression run`, under the headings of the
  other entries (R4):
    - **Form**: an entry whose text opens with ``regression run of `<label>`: ``, with one or more labels each in
      backticks of its own, and then the commit the run used without the fix and what failed, or `none, ` and the
      reason when no test can show the fix failing
    - **Written by, relied on by**: written by the implementer, one for each review finding it settles by a change to
      code, or one for several whose tests one run shows failing. Read by the human, or a script of theirs, who counts
      the findings a test proves
    - **Stated at**: `roles/implementer.md` with the lines of the new bullet. No code reads it
    - **Breaks**: a run logged in another form is not found by its opening words, so that its finding counts as one no
      test proves, and a missing run cannot be told from one that cannot be made
    - **Binds**: the implementer
    - **Guarded by**: no test: no code reads or writes the entry
- [x] In `CONTRACTS.md`, bring the line numbers of `roles/implementer.md` in C6 (66 to 73), C7 (77 to 90) and C12 (59
  to 60) to the lines those texts have after the new bullet, found by searching for their text (R4)
- [x] `S1`: in `CONTRACTS.md`, have the form of C34 say that the labels are those of the last review of the run and are
  never written as a range (R4)
- [x] `C1`: in `tests/contracts.test.mjs`, type the predicate of the example lookup as returning `boolean` (R2)
- [x] `S2` and `S3`: in `roles/implementer.md`, have the bullet hold with or without a `plan.md`, and have the text of
  the entry, not the entry, open with the fixed words; then bring the line numbers of `CONTRACTS.md` along (R1, R2, R3)

## Verification

- [x] `node --test tests/contracts.test.mjs` passes at the commit of the changed test, before the role file changes
- [x] The example entry in `roles/implementer.md` is that of R2 of the spec, word for word, checked by `grep -F` of
  its two lines
- [x] Each line number of `roles/implementer.md` that `CONTRACTS.md` gives in C6, C7, C12 and C34 is checked against
  `cat -n roles/implementer.md`
- [x] `npx agentrite wrap` leaves the Markdown of each commit unchanged
- [x] `npm test` and `npm run check-changes` pass on the final tree

## Commit Points

- [x] `feature-0185` commit of the changed test of C6 and C7, which passes on the role file as it is
- [x] `feature-0185` commit of the bullet of `roles/implementer.md` and of the changes to `CONTRACTS.md`, with the log
  entry of the word count
