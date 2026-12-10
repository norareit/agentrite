---
kind: feature
status: implemented
timestamp: 2026-12-09T23:39:59Z
---

# 0147 Write down the implicit contracts

## Log

- 2026-12-09T23:40:03Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, wrote the spec from the human's
  request and their decisions of this session, the kind promoted from a task to a feature since the work carries
  decisions and adds tests. The status is `draft`
- 2026-12-09T23:44:51Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, Reviewed the spec and record in full at
  `b56702ab52a9fb255d59b5c1fa86092831b023e3`. Returned `F1`, `F2`, `F3` and `F4` in
  `.reviews/0147-write-down-the-implicit-contracts/spec-review-2026-12-09T234351Z-openai-gpt-6.2-sol.md`. Could not
  check the original request or the epic design against the tracked material.
- 2026-12-09T23:50:26Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, revised the spec for `F1` to `F4` of
  the spec review, as the human accepted: a contract is an entry whether stated or not, the human and the roles are
  readers and a test needs code on one side, an example that contradicts its rule is corrected, and the rules of the
  removed paragraph of `SETUP.md` move to entries. Added the two searches that make the inventory complete, at the
  human's question, and left configuration out of it
- 2026-12-09T23:53:17Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, Reviewed the spec and record at
  `064fe6a79e63ca85ebf997176bcc851fe77186e8` as a delta from `b56702ab52a9fb255d59b5c1fa86092831b023e3`. Returned `F5`,
  `F6` and `F7` in
  `.reviews/0147-write-down-the-implicit-contracts/spec-review-2026-12-09T235244Z-openai-gpt-6.2-sol.md`. Could not
  check the original request or the epic design against the tracked material.
- 2026-12-09T23:58:36Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, revised the spec for `F5`, `F6` and
  `F7` of the delta spec review, as the human accepted: the code search covers all the kit's code and traces each form
  to its readers, the two searches define completeness, the correction of the example adds no test where no code reads
  the form, and an entry names the roles it binds, which a project's own role file follows
- 2026-12-10T00:01:27Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, Reviewed the spec and record at
  `7a42f171fc105dae65181dc63580e75e8ce441d9` as a delta from `064fe6a79e63ca85ebf997176bcc851fe77186e8`. Returned `F7`
  and `F8` in `.reviews/0147-write-down-the-implicit-contracts/spec-review-2026-12-10T000102Z-openai-gpt-6.2-sol.md`.
  Could not check the original request or the epic design against the tracked material.
- 2026-12-10T00:04:12Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, revised the spec for `F7` and `F8` of
  the second delta spec review, as the human accepted: an entry binds named roles of the kit or every role that writes
  or relies on its form, which is how an added role finds its entries, and a command's output to the person who runs it
  is a non-goal
- 2026-12-10T00:05:41Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, Reviewed the spec and record at
  `a10f8807d9dbc709f99917e5aaf0d3295b0eb132` as a delta from `7a42f171fc105dae65181dc63580e75e8ce441d9`. Returned `F9`
  in `.reviews/0147-write-down-the-implicit-contracts/spec-review-2026-12-10T000519Z-openai-gpt-6.2-sol.md`. Could not
  check the original request or the epic design against the tracked material.
- 2026-12-10T00:07:56Z [human] approved the spec. The status is `approved`
- 2026-12-10T00:13:04Z [Claude Code, anthropic/claude-opus-5-5] as the planner, wrote the plan. Read the non-goal on a
  command's output to the person who runs it as covering only output no role relies on, by the reason it gives, so the
  listing of `npx agentrite units`, which `process.md` tells an agent to read, is an entry: `F9` of the last spec
  review, left open at the approval
- 2026-12-10T00:13:27Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work. The status is
  `in-progress`
- 2026-12-10T00:15:55Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, ran the code search of R5:
  `grep -rnE` over `scripts container templates/project` for the alternatives, joined by `|`, `record\.md`, `spec\.md`,
  `plan\.md`, `\.reviews`, `readOutcome`, `parseRoleFrontMatter`, `logEntries`, `%s`, `%B` and `readFileSync`, then
  followed each hit to the function that reads the text. Readers found: `recordFields`, `fieldFrom`, `statusFrom`,
  `unitFrom` and the loop of `container/unit-clone.sh` (C1); `logEntries`, `entriesOf` and `findSplitEntries` (C2);
  `reviewForm`, `isSourceReview`, `lastReview`, `reviewOpening` and `reviewAddingCommit` (C3 to C5, C21);
  `proposedDecline`, `declineDecision` and `decisionsRefusal` (C6 to C9); `readOutcome` and `readOutcomeText` in the
  orchestrator and `runs` (C10); `parseRoleFrontMatter` (C14); `commitPrefix`, `logMessage` and `runOfBranch` (C15,
  C20); `offendingLines` (C16); `parseUnitsArgs` and `unitsListing` (C17); `untickedTaskCount` and `planRefusal` (C18,
  C22); `isUnitDirectory` and `approvableRecord` (C22); the requests of `agentrite-outcome.mjs` (C25). Falling under the
  non-goals: the run records read by `runs`, the harness stream readers under `scripts/harnesses`, `agentrite.json` and
  the definition, the files `.agentrite/instructions.md` and the wrappers that `refresh` writes, the commit subjects
  `tree-check` shows, the report lines that name `.reviews`, and the mounts of `.reviews` in `container/sandbox.sh`,
  which read no file in it
- 2026-12-10T00:15:55Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, ran the text search of R5 over
  `process.md`, `standards.md`, `roles/*.md`, `extra-roles/*.md`, `templates/changes/*.md` and
  `templates/project/AGENTS.md` and `CLAUDE.md`. Forms found that the seed lacks: the branch of a unit and a variant
  (C20), the review entry committed alone with no file outside the unit (C21), the unit directory and its documents
  (C22), the entry an extra role writes as `as the <name>` (C23), `.reviews/security-accepted.md` (C24) and what the
  orchestrator adds to a prompt (C25). Each was traced to its readers: C20 to `runOfBranch` and `unit-clone.sh`, C21 to
  `filesOutside`, C22 to `isUnitDirectory` and `planRefusal`, C25 to `MERGED_REVIEW_REQUEST` and `GROUP_REQUEST`, and
  C23 and C24 to no code. The reviewer's `reviewForm` and the other patterns are in `agentrite-log-forms.mjs`, not in
  `agentrite.mjs` as the plan's seed has it
- 2026-12-10T00:15:55Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, tests/contracts.test.mjs written,
  with one test for each entry that has code on one side, C1 to C11, C14 to C18, C20 to C22 and C25, and `CONTRACTS.md`
  added to the loop of `tests/package-documents.test.mjs`. The file passes alone, 19 tests, so no contract is broken
  today
- 2026-12-10T00:23:45Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, wrote `CONTRACTS.md` with C1 to
  C25: the seed C1 to C19 and the six forms the searches added, C20 to C25. C12, C13, C19, C23 and C24 have no test, as
  no code reads or writes them, and the entry says so. The entries of C3, C6, C8 and C9 bind a project's own reviewer
  and implementer and hold what the removed paragraph of `SETUP.md` required
- 2026-12-10T00:23:45Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, corrected the file name in the
  example entry of `roles/reviewer.md` to hold the model.
  `git log -S'review-2026-11-22T140100Z.md' -- roles/reviewer.md` finds `3c005c41` of unit 0117, whose requirements say
  that `complete` reads nothing under `.reviews/` and give no form for the name, so the correction contradicts none. No
  test added
- 2026-12-10T00:23:45Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, checked that every requirement has
  a task done and that each entry with code on one side has a test of `tests/contracts.test.mjs` whose messages name its
  id: C1 to C11, C14 to C18, C20 to C22 and C25. Verified by altering line 173 of `roles/reviewer.md` to
  `Blocking findings` without the colon: `node --test tests/contracts.test.mjs` failed C3 with the message
  `C3 of CONTRACTS.md: reviewForm reads the commit and the blocking labels of the example`, and the file was restored.
  Also added `CONTRACTS.md` to the exact list of `files` that `tests/package-documents.test.mjs` pins
- 2026-12-10T00:25:22Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, ran `npm test` on `c3a93d63`: 2745
  tests, 2708 passed and none failed, `tests/contracts.test.mjs` among them with 19 tests. `npm run check-changes`
  passed on it and `npx agentrite wrap --check` left the changed Markdown files as they are. The unit is handed over at
  `in-progress` for review. Not verified: the line numbers of `CONTRACTS.md` were checked by grep for each cited place,
  and no test pins them
- 2026-12-10T00:30:37Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `310ac1e213cedd56b46e096d3582be9f5aeace5d` for merging as a full review. Returned `S1`, `S2`, `S3`, `S4`, `S5`, `S6`,
  `S7`, `P1` and `C1` in
  `.reviews/0147-write-down-the-implicit-contracts/review-2026-12-10T003025Z-openai-gpt-6.2-sol.md`. Ran the full suite
  and the change check on the reviewed tree. Did not verify whether the full suite ran at the tests-only commit.
- 2026-12-10T00:34:53Z [Junie, google/gemini-4-neon] as the reviewer, reviewed the unit at `310ac1e2` for merging as a
  full review. Returned `S1`, `S2`, `S3`, `P1`, `P2`, `C1` and `C2`. The findings are in
  `.reviews/0147-write-down-the-implicit-contracts/review-2026-12-10T003359Z-google-gemini-4-neon.md`. Did not verify
  the 37 skipped Docker-dependent tests in the sandbox
- 2026-12-10T00:36:27Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `310ac1e2` into one. Returned `S1`, `S2`, `S3`, `S4`, `S5`, `S6`, `S7`, `P1`, `P2`, `C1` and `C2`. Blocking
  findings: `S1`, `S2`, `S3`, `S4`, `S5`, `S6`, `S7`, `P1`, `C2`. The merged review is
  `.reviews/0147-write-down-the-implicit-contracts/merged-2026-12-10T003556Z-anthropic-claude-sonnet-5-5.md`, of the
  source reviews `review-2026-12-10T003025Z-openai-gpt-6.2-sol.md` and
  `review-2026-12-10T003359Z-google-gemini-4-neon.md`. None left out
- 2026-12-10T00:40:21Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted `S1` to `S7`, `P1`, `P2`,
  `C1` and `C2` of the merged review, as accepted by the definition of the orchestrator and not as a decision of the
  human, and proposed no decline. `S1`: added C26 (the list `.agentrite/instructions.md`), C27 (the spec-reviewer's
  labels and entry), C28 (the security reviewer's labels, fields and entry), C29 (the entry that a bug needs no plan)
  and C30 (the wrapped Markdown that the pre-commit hook checks), and the `# <title>` heading to C1. `S2`: C12 gives the
  instant and model rules, the `security-audit` prefix and the table of a merged review. `S3`: C25 holds
  `MERGER_FINDINGS_REQUEST`. `S4`: corrected C1, C4, C10 and C20 to what the code does, and the places C10, C12, C19,
  C20, C22 and C24 cite. `S5` and `S6`: the tests of C8, C9, C10, C14, C21, C22 and C25 now read the instruction text
  and the keys, values and restrictions, the lookup of an example names its entry, and C26 and C30 are tested. Seen to
  fail: renaming `finding` in the request of the declines failed C10. `S7`: C8 binds the implementer. `P1`: the
  verification boxes are ticked after the run below. `P2`: the plan holds C20 to C30 and the test edit. `C1`:
  reformatted at two spaces as the neighbouring suites. `C2`: `CONTRACTS.md` is wrapped by `npx agentrite wrap` from
  unwrapped text
- 2026-12-10T00:40:21Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, ran `npm test` after the fixes:
  2747 tests, 2710 passed and none failed, with 21 tests in `tests/contracts.test.mjs`. `npx agentrite wrap --check`
  left `CONTRACTS.md` and the plan as they are. The unit is handed over at `in-progress`
- 2026-12-10T00:42:50Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `bc02352dfea1393e6294e65c2a9cfd05a30c1ea3` for merging as a delta review from
  `310ac1e213cedd56b46e096d3582be9f5aeace5d`. Returned `S3`, `S4`, `S5`, `S6` and `C3` in
  `.reviews/0147-write-down-the-implicit-contracts/review-2026-12-10T004242Z-openai-gpt-6.2-sol.md`. Ran the full suite
  and the change check on the reviewed tree. Did not verify the 37 tests skipped in the sandbox.
- 2026-12-10T00:45:58Z [Junie, google/gemini-4-neon] as the reviewer, reviewed the unit at `bc02352d` for merging as a
  delta review from `310ac1e2`. Returned no findings. The findings are in
  `.reviews/0147-write-down-the-implicit-contracts/review-2026-12-10T004530Z-google-gemini-4-neon.md`. Did not verify
  the 37 skipped Docker-dependent tests in the sandbox
- 2026-12-10T00:46:38Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `bc02352d` into one. Returned `S3`, `S4`, `S5`, `S6` and `C3`. Blocking findings: `S3`, `S4`, `S5`, `S6`. The
  merged review is
  `.reviews/0147-write-down-the-implicit-contracts/merged-2026-12-10T004627Z-anthropic-claude-sonnet-5-5.md`, of the
  source reviews `review-2026-12-10T004242Z-openai-gpt-6.2-sol.md` and
  `review-2026-12-10T004530Z-google-gemini-4-neon.md`. None left out
- 2026-12-10T00:48:38Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted `S3`, `S4`, `S5`, `S6`
  and `C3` of the merged review of `bc02352d`, as accepted by the definition of the orchestrator and not as a decision
  of the human, and proposed no decline. `S3`: the test of C25 reads that `runStep` gives a review-merger step the
  request of its findings and that it names the labels of the merged review. `S4`: C1 says which reader refuses which
  field. `S5`: the test of C10 gives a non-empty `questions` and `afterwards`, that of C14 checks the descriptions of
  the examples, and that of C26 checks the destinations of the links. `S6`: the entries of C3, C5, C6 and C7 are read
  through one helper that names the entry when the example holds none. `C3`: the last blank line of `CONTRACTS.md` is
  removed. Seen to fail: removing the request from `runStep` failed C25. `npm test` on `8ab44787` before this entry: see
  the next line of the log
- 2026-12-10T00:48:43Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, ran `npm test` on `8ab44787`: 2747
  tests, 2710 passed and none failed, with 21 in `tests/contracts.test.mjs`. `npx agentrite wrap --check` left
  `CONTRACTS.md` as it is. The unit is handed over at `in-progress`
- 2026-12-10T00:50:57Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `c0d2b485e79fbbf895e9f3284f86b4d3c6b24db8` for merging as a delta review from
  `bc02352dfea1393e6294e65c2a9cfd05a30c1ea3`. Returned `S3`, `S4` and `S5` in
  `.reviews/0147-write-down-the-implicit-contracts/review-2026-12-10T005050Z-openai-gpt-6.2-sol.md`. Ran the full suite
  and the change check on the reviewed tree. Did not verify the 37 tests skipped in the sandbox.
- 2026-12-10T00:53:09Z [Junie, google/gemini-4-neon] as the reviewer, reviewed the unit at `c0d2b485` for merging as a
  delta review from `bc02352d`. Returned `S4`. The findings are in
  `.reviews/0147-write-down-the-implicit-contracts/review-2026-12-10T005244Z-google-gemini-4-neon.md`. Did not verify
  the 37 skipped Docker-dependent tests in the sandbox
- 2026-12-10T00:53:38Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `c0d2b485` into one. Returned `S3`, `S4` and `S5`. Blocking findings: `S3`, `S4`, `S5`. The merged review is
  `.reviews/0147-write-down-the-implicit-contracts/merged-2026-12-10T005330Z-anthropic-claude-sonnet-5-5.md`, of the
  source reviews `review-2026-12-10T005050Z-openai-gpt-6.2-sol.md` and
  `review-2026-12-10T005244Z-google-gemini-4-neon.md`. None left out
- 2026-12-10T01:08:41Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted `S3`, `S4` and `S5` of
  the merged review of `c0d2b485`, as accepted by the definition of the orchestrator and not as a decision of the human,
  and proposed no decline. `S3`: the end-to-end assertion that the merger prompt holds the request of its findings is
  labelled C25 and the test of C25 requires the label. `S4`: C1 says which reader refuses which field. `S5`: the test of
  C26 asserts the target of the Process link. Ran `npm test` on `eec93f7e`: 2747 tests, 2710 passed, none failed, 37
  skipped. `npx agentrite wrap --check` left `CONTRACTS.md` as it is. Did not show S3 and S5 failing against a broken
  tree. The unit is handed over at `in-progress`
- 2026-12-10T01:17:21Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `9cab74a14db7315ddaf797356935a5a3bae38217` as a delta review from `c0d2b485e79fbbf895e9f3284f86b4d3c6b24db8`. Returned
  `S3`, `S8` and `P3`. Blocking findings: `S3`, `S8`. The findings are in
  `.reviews/0147-write-down-the-implicit-contracts/review-2026-12-10T011653Z-openai-gpt-6.2-sol.md`. Ran the full suite
  and the change check. Did not verify the 37 skipped tests.
- 2026-12-10T01:22:32Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted `S3` and `S8` of the
  review of `9cab74a1` and `P3`, as accepted by the definition of the orchestrator and not as a decision of the human,
  and proposed no decline. `S3`: every assertion of the end-to-end test of the prompts of a merged round opens with
  `C25 of CONTRACTS.md`. `S8`: the C25 entry names that test in its Guarded by field. `P3`: the plan names the file and
  the assertions. Broke each side of the C25 guards in a scratch copy of the tree at `16321fd8` and ran the two C25
  tests. The first failing assertion named C25 for: all notices dropped from the prompt, the findings request not
  delivered to the merger, the source review request not delivered, the source review request given to the merger, the
  group request given to every step, the request text changed in `agentrite-outcome.mjs`, the section of
  `roles/reviewer.md` renamed, the parallelizable text of `SETUP.md` changed, and the group request text changed. The
  copy with nothing broken passed. `npm test` on `16321fd8`: 2747 tests, 2710 passed, none failed, 37 skipped.
  `npx agentrite wrap --check` left the changed Markdown as it is. The unit is handed over at `in-progress`
- 2026-12-10T01:27:48Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `72547658c455f79320c27d467a7c1c9019696b43` as a delta review from `9cab74a14db7315ddaf797356935a5a3bae38217`. Returned
  `S9`. Blocking findings: `S9`. The findings are in
  `.reviews/0147-write-down-the-implicit-contracts/review-2026-12-10T012728Z-openai-gpt-6.2-sol.md`. Did not verify the
  37 skipped tests.
- 2026-12-10T01:40:13Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted `S9` of the review of
  `72547658`, as accepted by the definition of the orchestrator and not as a decision of the human, and proposed no
  decline. A test of `tests/agentrite-orchestrate-group.test.mjs` that opens with `C25 of CONTRACTS.md` asserts that the
  prompt of each step of a group holds the request of a group and that the prompt of the step after the group does not,
  and the Guarded by field of C25 and the Files of `plan.md` name it. Removing the request of a group from the prompt
  assembly of `scripts/agentrite.mjs` fails it with the label.
- 2026-12-10T01:40:23Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, broke each thing that the guarded
  entries cover, one at a time, in a scratch copy of the tree, and ran the test of the entry (for C25 also the two
  end-to-end tests that name it). 165 runs over C1 to C11, C14 to C18, C20 to C22, C25, C26 and C30, of 164 distinct
  breaks, each a change of one side of the entry: the code that reads or writes the form, the text of a role file,
  process.md, SETUP.md, a template or a request of the orchestrator. Against the tests of fab5522e, 111 failed first at
  an assertion that names the entry. 4 failed without naming it, because an error thrown by the code under test, or the
  crash of the file at import, carried no label: C1 with the template without kind, without the Log heading, without the
  title and with another list of kinds. 50 passed, and I counted the 3 C25 runs that failed at an end-to-end assertion
  whose message names C25 as named: C1 recordFields without the Log heading check, without the kind check, fieldFrom
  without its refusal, statusFrom taking two words, unitFrom without the heading check and keeping the number, the
  template without the Amendments heading, container/unit-clone.sh reading kind and status otherwise; C2 logEntries
  without continuation lines, an Amendments section not read, a blank line already at the base judged; C3 the comma
  after the role, the sentence for none, two labels, two sentences, reviewOpening, a wrapped opening, a review not of
  the form; C4 a source review taken as the last review, a source review left unmerged; C5 a review-merger entry not
  taken as a review; C6 a proposed decline not seen; C7 a decision to fix after the last review, a decision of another
  label; C10 the outcome values, the only block, several blocks, an extra key; C11 the line exactly one of, the sentence
  of every item, nothing after the list, a numbered list; C14 the first line not the description, the front matter not
  closed; C15 log accepting its prefix, refusing another, adding it, refusing it twice; C17 the title, a line for each
  unit; C18 complete without the count of tasks not ticked, the change check without it; C20 a variant after one hyphen;
  C25 the repeat not reading the blocking flag of the findings of a review-merger; C26 the order of the roles. I fixed
  each in tests/contracts.test.mjs: assertions for each, every test body wrapped so that an error thrown from the code
  under test is rethrown with the id in front, and the import of the end-to-end helpers removed so that a broken role
  file fails a test and not the file. On the final tree, 165 of 165 runs fail first at an assertion that names the
  entry, among them the C25 breaks: all notices dropped, the request of a group not delivered and given to every step,
  the request of a merged review not delivered, given to every step and given to the merger, the request of the findings
  not delivered, given to every step and given to the reviewers, the requests placed before the outcome request, the
  three texts of the request of a group, the text of the request of a merged review and the three of the request of the
  findings, the section of roles/reviewer.md and the three sentences of SETUP.md. The runs with nothing broken passed.
  npm test on 5c11d984, but for plan.md: 2748 tests, 2711 passed, none failed, 37 skipped. npx agentrite wrap --check
  and npm run check-changes passed. The unit is handed over at in-progress
- 2026-12-10T01:40:39Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, corrected the counts of the
  previous entry, whose text of the runs against fab5522e is wrong where it says 111, 4 and 50. Of the 165 runs, 114
  failed first at an assertion that names the entry, among them the 3 runs of C25 that failed at an end-to-end assertion
  whose message names C25, 4 failed without naming it and 47 passed. One of the 47, the first line of the front matter
  of a role file not the description, was run twice, so the passes are 46 distinct breaks and the runs 164 distinct
  breaks. The runs of C11 that pass against fab5522e were first run after their assertions were written and were then
  run against the tests of fab5522e as well, which is how they are counted here
- 2026-12-10T01:46:37Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `b3bb108e4239e148a759b85ed3df2014e2984a14` as a delta review from `72547658c455f79320c27d467a7c1c9019696b43`. Returned
  `S10`, `S11`, `S12` and `P4`. Blocking findings: `S10`, `S11`, `S12`. The findings are in
  `.reviews/0147-write-down-the-implicit-contracts/review-2026-12-10T014609Z-openai-gpt-6.2-sol.md`. Did not verify the
  37 skipped tests or rerun the full mutation matrix.
- 2026-12-10T10:16:05Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, corrected R6 of the spec, as the human
  decided: a contract's test checks the form and that it reaches its reader once, and a change to how the reading code
  acts on a form it has read is left to that code's own tests. Added the decision and its reason, five rounds of review
  that each found one more such change
- 2026-12-10T10:16:05Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, proposed to decline `S10`: under R6
  as corrected, the change to the sandbox's reading of the status is a change to how the reading code acts on a form it
  read, and `tests/sandbox-unit-run.test.mjs` catches it, since it cuts a branch for a record whose status is `approved`
- 2026-12-10T10:16:06Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, proposed to decline `S11`: under R6
  as corrected, accepting only `true` for `blocking` is a change to the reading code that its own tests catch. Narrowed
  in a scratch copy at `20239f03`, `tests/agentrite-outcome.test.mjs` failed on the finding whose `blocking` is `false`
- 2026-12-10T10:16:06Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, proposed to decline `S12`: under R6
  as corrected, a repeat that goes on at any finding is a change to how the orchestrator acts on an outcome it read, and
  the review found sixteen tests of the contract and orchestrator suites failing on it
- 2026-12-10T10:32:24Z [human] decided the proposed decline of `S10`: declined
- 2026-12-10T10:32:25Z [human] decided the proposed decline of `S11`: declined
- 2026-12-10T10:32:25Z [human] decided the proposed decline of `S12`: declined
- 2026-12-10T10:35:39Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `cbdc9cc82fdcc63c1c92a1822292aea41fc386e1` as a delta review from `b3bb108e4239e148a759b85ed3df2014e2984a14`. Returned
  `P4`. Blocking findings: none. The findings are in
  `.reviews/0147-write-down-the-implicit-contracts/review-2026-12-10T103519Z-openai-gpt-6.2-sol.md`. Did not verify the
  37 skipped tests or rerun the previous mutation matrix.
- 2026-12-10T10:36:20Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, accepted `P4` of the review of
  `cbdc9cc8`: the ticked task of the plan on breaking each guarded entry now asks for a break of the form or its
  delivery, and leaves a change to how the reading code acts on a form to that code's own tests, as R6 says since its
  correction
- 2026-12-10T10:36:32Z [human] set the unit to implemented, on the review at `cbdc9cc82fdcc63c1c92a1822292aea41fc386e1`.
  The status is `implemented`

## Amendments
