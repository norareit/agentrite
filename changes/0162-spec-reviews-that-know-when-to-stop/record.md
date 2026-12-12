---
kind: feature
status: implemented
timestamp: 2026-12-12T17:46:05Z
---

# 0162 Spec reviews that know when to stop

## Log

- 2026-12-12T17:46:16Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master`, on the human's request to
  keep specs from growing past their problem without the roles growing for it. Read both role files, unit 0148, the spec
  reviews of 0160 and 0161 and of a unit of another project, the entry C27 of `CONTRACTS.md` and how
  `npm run spec-review-stats` reads a finding. Drafted the text of both roles outside the repository to check
  requirement 6: with the removals the spec names, the two hold 2,477 words together. Wrote `spec.md`, with the bounds
  of a serious finding, the 50% and the texts to remove as the specifier's choices, which the human has not decided. The
  status is `draft`
- 2026-12-12T17:55:54Z [Junie, openai/gpt-6.2-sol] as the spec-reviewer, Reviewed `spec.md` and `record.md` in full at
  `0fea8c91480db9ceb6d2988d7be7917762de18cc`. Findings F1 to F8 are in
  `.reviews/0162-spec-reviews-that-know-when-to-stop/spec-review-2026-12-12T175520Z-openai-gpt-6.2-sol.md`. Could not
  independently verify the original request and choices, the other project’s counts and revision history, or the
  off-tree draft of the role text.
- 2026-12-12T17:59:02Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, settled the findings of the spec
  review of `0fea8c91`, as the human decided. F5 and F2: requirement 1 grades by the most likely reading and by whether
  the failure would be seen and put right cheaply, and no longer by the usage the spec supports, with a decision. F4:
  requirement 2 gives the heading one form, which the parser of `npm run spec-review-stats` was run on. F3: requirement
  5 has the accepted length logged. F6: requirement 7 has C27 name the statistics as a reader. F7: softened the sentence
  of the context. F1 and F8 are declined: a finding the human defers is known to them, and 0148 left a file path in a
  spec to a unit of its own. A new draft of both roles holds 2,477 words, the most requirement 6 allows. The human has
  not decided BTR1. The status is `draft`
- 2026-12-12T18:01:41Z [Junie, openai/gpt-6.2-sol] as the spec-reviewer, Reviewed `spec.md` and `record.md` at
  `ef9bf8907bbbda70046a6dc913e5b2bc508e7768` as a delta from `0fea8c91480db9ceb6d2988d7be7917762de18cc`. Findings F4, F9
  and F10 are in
  `.reviews/0162-spec-reviews-that-know-when-to-stop/spec-review-2026-12-12T180117Z-openai-gpt-6.2-sol.md`. Could not
  verify the revised off-tree draft, the original request or human decisions independently of the record, or the other
  project’s counts and revision history.
- 2026-12-12T18:02:59Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, settled the findings of the delta spec
  review of `ef9bf890`, as the human decided. F10: requirement 7 asks for a test of C27, since code reads the form, and
  the decision on tests follows. F4 and F9 are declined: a finding of no kind that names one in its text is still
  counted, under that kind, and the rationale of the grade leaves requirement 1 as it is. The human left BTR1 out, and
  decided that this revision gets no further spec review. The status is `draft`
- 2026-12-12T18:03:06Z [human] approved the spec. The status is `approved`
- 2026-12-12T20:54:32Z [Claude Code, anthropic/claude-opus-5-5] as the planner, wrote `plan.md` against `3014c310`, with
  the wording of both role files, so that the limit of R6 is kept: applied to copies outside the repository it holds
  1,514 and 963 words, 2,477 together. `findingsOfFile` read the heading of that wording with each grade, each kind and
  `No kind`. R5 is read as the decision on the length has it: an accepted length replaces the first version as what a
  revision is measured against. `npm test` passes on the tree as it stands. The status stays `approved`
- 2026-12-12T20:54:44Z [Claude Code, anthropic/claude-opus-5-5] as the planner, corrected the base the plan compares
  against: the branch is cut from `d14c92ef`, the head of `master`, and not from `3014c310`, the commit of the approval
  that the entry above names. The plan was written on the tree of `d14c92ef`. The status stays `approved`
- 2026-12-12T20:55:04Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work. The status is
  `in-progress`
- 2026-12-12T20:58:51Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, checked the changed role text
  against the units and commits that `git log -S` gives, as the plan names them. 0067 (`1d3187fb`): its requirements on
  reporting asked for numbered labels, the location, what is wrong, why it matters and a kind said plainly when there is
  none. Labels, location, what is wrong and `No kind` hold, and why it matters now holds for a serious finding alone, as
  R2 has it. The removed reason for checking statements and the sentence on neither the spec nor the decision leave the
  checking and the rule of changing nothing in place. 0121 (`eb120221`): asked that trimming lose no rule or strength,
  and the removed sentence on tool restrictions is one the spec names, with the ban on any other edit unchanged. 0125
  (`5d824eae`): the prefix `spec-review`, the directory and the name and frontmatter of `process.md` still stand. 0119
  (`1a0bf8e2`): the numbers are still kept on every revision, and the example and second statement removed are those the
  spec names. 0148 (`77cce3fc`): its two paragraphs on settling and on revising stand word for word, the first still on
  a finding by its own opening words. `wc -w` gives 1514 for `roles/spec-reviewer.md` and 2477 for it and
  `roles/specifier.md` together
- 2026-12-12T21:00:30Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, finished the tasks of `plan.md`
  and ticked it. At `5a6607f5`, the test's commit point, the test of C27 failed and it alone, the role holding no fenced
  heading. At `2898d110`, `npm test`, the end-to-end tests among it, reports 3077 passed, 0 failed and 38 skipped,
  `npm run check-changes` passes, and each line of the two role files that `CONTRACTS.md` names was opened and holds
  what its entry means. The status stays `in-progress`
- 2026-12-12T21:05:55Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `6492223e2ae593ee0dae50414c45eef69bb847b3` for merging as a full review. Returned `C1`, `C2` and `C3`. The findings
  are in `.reviews/0162-spec-reviews-that-know-when-to-stop/review-2026-12-12T210457Z-openai-gpt-6.2-sol.md`. `npm test`
  reported 3077 passed and 38 skipped. Verified the written role instructions, not how reliably individual harnesses
  follow them.
- 2026-12-12T21:06:48Z [Antigravity CLI, google/gemini-4-neon-high] as the reviewer, reviewed the unit at `6492223e` for
  merging as a full review. Returned `C1` and `C2`. The findings are in
  `.reviews/0162-spec-reviews-that-know-when-to-stop/review-2026-12-12T210626Z-google-gemini-4-neon-high.md`. Did not
  verify the 38 tests skipped in the sandbox or the future effect on spec length
- 2026-12-12T21:08:11Z [Junie, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `6492223e` for merging as a
  full review. Returned `C1` and `C2`. The findings are in
  `.reviews/0162-spec-reviews-that-know-when-to-stop/review-2026-12-12T210752Z-openai-gpt-6.2-sol.md`. `npm test`
  reported 3077 passed and 38 skipped; `npm run check-changes` passed. Did not verify how consistently the harnesses
  follow the changed instructions.
- 2026-12-12T21:08:46Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at
  `6492223e2ae593ee0dae50414c45eef69bb847b3` for merging, as a full review. Returned `C1`, `C2` and `C3`. The findings
  are in `.reviews/0162-spec-reviews-that-know-when-to-stop/review-2026-12-12T210811Z-anthropic-claude-fable-5-2.md`.
  Did not verify that specs stay smaller, nor how a harness follows the new text of the two roles
- 2026-12-12T21:09:30Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `6492223e2ae593ee0dae50414c45eef69bb847b3` into one. Returned `C1`, `C2`, `C3`, `C4`, `C5` and `C6`. Blocking
  findings: `C1`. The merged review is
  `.reviews/0162-spec-reviews-that-know-when-to-stop/merged-2026-12-12T210930Z-anthropic-claude-sonnet-5-5.md`, of the
  source reviews `review-2026-12-12T210457Z-openai-gpt-6.2-sol.md`,
  `review-2026-12-12T210626Z-google-gemini-4-neon-high.md`, `review-2026-12-12T210752Z-openai-gpt-6.2-sol.md` and
  `review-2026-12-12T210811Z-anthropic-claude-fable-5-2.md`. None was left out
- 2026-12-12T21:10:10Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted `C1`, `C2`, `C3`, `C4`
  and `C6` of the merged review of `6492223e`, as accepted by the definition of the orchestrator, and added their fixes
  to `plan.md`
- 2026-12-12T21:10:10Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, proposed to decline `C5`: the
  heading of a finding holds what is wrong, which for a missing decision is where its readings and what differs between
  them go, so a minor one can name both and still be its heading alone. Words in the role to say so have no room under
  R6, and a decision or a limitation is the spec's to record
- 2026-12-12T21:11:49Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, applied the accepted findings.
  `C1`: the test of C27 nests two loops at most, and its messages say which text was read. `C4`: its `No kind` heading
  is made from the one of the role, and with a kind named in that heading's placeholder, in a run that was then undone,
  the test failed. `C2`: C12 of `CONTRACTS.md` names the statistics as a reader of a spec review file. `C3` and `C6`:
  C27 says which headings break the statistics and that the path stands in backticks. At `371e2b94`, `npm test` reports
  3077 passed, 0 failed and 38 skipped, and `npm run check-changes` passes. The status stays `in-progress`
- 2026-12-12T21:15:25Z [human] decided the proposed decline of `C5`: declined
- 2026-12-12T21:20:41Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `2287bae8a0c4d544c673f5a76e05364eb1d9ba79` for merging as a delta review from
  `6492223e2ae593ee0dae50414c45eef69bb847b3`. Returned no findings. The findings file is
  `.reviews/0162-spec-reviews-that-know-when-to-stop/review-2026-12-12T211832Z-openai-gpt-6.2-sol.md`. `npm test`
  reported 3077 passed and 38 skipped. Did not check how individual harnesses follow the unchanged role instructions.
- 2026-12-12T21:20:58Z [Antigravity CLI, google/gemini-4-neon-high] as the reviewer, reviewed the unit at `2287bae8` for
  merging as a delta review from `6492223e`. Returned no findings. The findings are in
  `.reviews/0162-spec-reviews-that-know-when-to-stop/review-2026-12-12T212037Z-google-gemini-4-neon-high.md`. Did not
  verify the 38 tests skipped in the sandbox or the future effect on spec length
- 2026-12-12T21:23:10Z [Junie, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `2287bae8` for merging as a
  delta review from `6492223e`. Returned no findings. The findings are in
  `.reviews/0162-spec-reviews-that-know-when-to-stop/review-2026-12-12T212256Z-openai-gpt-6.2-sol.md`. `npm test`
  reported 3077 passed and 38 skipped; `npm run check-changes` passed. Did not verify how consistently individual
  harnesses follow the instructions or whether future specs stay smaller.
- 2026-12-12T21:27:42Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at
  `2287bae8a0c4d544c673f5a76e05364eb1d9ba79` for merging, as a delta review from
  `6492223e2ae593ee0dae50414c45eef69bb847b3`. Returned `C7`. The findings are in
  `.reviews/0162-spec-reviews-that-know-when-to-stop/review-2026-12-12T212721Z-anthropic-claude-fable-5-2.md`. Did not
  verify who gave the decision on `C5`, that specs stay smaller, nor how a harness follows the text of the two roles
- 2026-12-12T21:28:10Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `2287bae8a0c4d544c673f5a76e05364eb1d9ba79` into one. Returned `C7`. Blocking findings: `C7`. The merged review is
  `.reviews/0162-spec-reviews-that-know-when-to-stop/merged-2026-12-12T212810Z-anthropic-claude-sonnet-5-5.md`, of the
  source reviews `review-2026-12-12T211832Z-openai-gpt-6.2-sol.md`,
  `review-2026-12-12T212037Z-google-gemini-4-neon-high.md`, `review-2026-12-12T212256Z-openai-gpt-6.2-sol.md` and
  `review-2026-12-12T212721Z-anthropic-claude-fable-5-2.md`. None was left out
- 2026-12-12T21:28:26Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, proposed to decline `C7`:
  `38a90abd` does hold both the restructuring of `C1` and the changed `No kind` input of `C4`, which should have been
  two commits. Both are in one test of one contract, which passes and which the delta reviews found corrected, and only
  a rewrite of the commit would separate them, which no new commit can stand in for. Declining it records the exception
  for that one commit
- 2026-12-12T21:37:30Z [human] decided the proposed decline of `C7`: declined
- 2026-12-12T21:42:43Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `5416ce15cd6d8c457f0e5a1867261bb0a33aec7c` for merging as a delta review from
  `2287bae8a0c4d544c673f5a76e05364eb1d9ba79`. Returned no findings. The findings file is
  `.reviews/0162-spec-reviews-that-know-when-to-stop/review-2026-12-12T213955Z-openai-gpt-6.2-sol.md`. `npm test`
  reported 3077 passed and 38 skipped; the skipped cases were not verified.
- 2026-12-12T21:42:48Z [Antigravity CLI, google/gemini-4-neon-high] as the reviewer, reviewed the unit at `5416ce15` for
  merging as a delta review from `2287bae8`. Returned no findings. The findings are in
  `.reviews/0162-spec-reviews-that-know-when-to-stop/review-2026-12-12T214236Z-google-gemini-4-neon-high.md`. Did not
  verify the 38 tests skipped in the sandbox or the future effect on spec length
- 2026-12-12T21:42:48Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at
  `5416ce15cd6d8c457f0e5a1867261bb0a33aec7c` for merging, as a delta review from
  `2287bae8a0c4d544c673f5a76e05364eb1d9ba79`. Returned no findings. The review is in
  `.reviews/0162-spec-reviews-that-know-when-to-stop/review-2026-12-12T214236Z-anthropic-claude-fable-5-2.md`. Did not
  verify who gave the decision on `C7`, that specs stay smaller, nor how a harness follows the text of the two roles
- 2026-12-12T21:42:51Z [Junie, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `5416ce15` for merging as a
  delta review from `2287bae8`. Returned no findings. The findings are in
  `.reviews/0162-spec-reviews-that-know-when-to-stop/review-2026-12-12T214240Z-openai-gpt-6.2-sol.md`. `npm test`
  reported 3077 passed and 38 skipped; `npm run check-changes` passed. Did not verify how individual harnesses follow
  the role instructions or whether future specs stay smaller.
- 2026-12-12T21:43:12Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `5416ce15cd6d8c457f0e5a1867261bb0a33aec7c` into one. Returned no findings. Blocking findings: none. The merged
  review is
  `.reviews/0162-spec-reviews-that-know-when-to-stop/merged-2026-12-12T214312Z-anthropic-claude-sonnet-5-5.md`, of the
  source reviews `review-2026-12-12T213955Z-openai-gpt-6.2-sol.md`,
  `review-2026-12-12T214236Z-anthropic-claude-fable-5-2.md`, `review-2026-12-12T214236Z-google-gemini-4-neon-high.md`
  and `review-2026-12-12T214240Z-openai-gpt-6.2-sol.md`. None was left out
- 2026-12-12T21:45:59Z [human] set the unit to implemented, on the review at `5416ce15cd6d8c457f0e5a1867261bb0a33aec7c`.
  The status is `implemented`

## Amendments
