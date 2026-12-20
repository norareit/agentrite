---
kind: feature
status: implemented
timestamp: 2026-12-20T17:24:21Z
---

# A shadow judge of blocking findings

## Log

- 2026-12-20T17:25:18Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, wrote `spec.md` on the human's
  request, from the experiment `judge-blocking-findings` of `agentrite-evals`. Chose the kind, a feature. Checked
  against kit 9.7.0 as installed in the three projects: the orchestrator runs any role of `roles` as a step and judges a
  repeat's `until` on the last step of a round, so the judge needs no change to the kit's code, but a step in a run
  cannot be a perfect shadow, and the spec names the effects it accepts and the alternative of running the judge by
  hand. Departs from `SETUP.md` and C23 in writing no entry in `record.md`, so that neither the implementer nor the
  reviewer reads the judge's verdicts or criteria. Put four items under "Beyond the request". Ran no spec review, as
  asked. Left at `draft` for the human
- 2026-12-20T17:51:59Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, revised `spec.md` on the human's
  decisions: took BTR3, now R13, so that a round ending in a single review with no review-merger is judged too and the
  case is not forgotten if the role ships later, carried into the supported usage, the source of the copied findings,
  R10 on the contracts and what installing takes; recorded the human's choice of a step directly after the
  review-merger, or after the reviewer of a round without one, with running by hand as rejected; kept the effort
  `medium`, as a repeat of the experiment at `high` did no better. Renamed the frontmatter key of the judge's file from
  `merged` to `review`, since it may name a review that is not merged. Left BTR1, BTR2 and BTR4 out. The spec grew from
  2297 to 2442 words, within the growth rule. The status stays `draft`
- 2026-12-20T17:55:58Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` in full
  at `6abdcd4df056f8e912a73698ee613bf64cf6d690`. Findings F1, F2, F3, F4 and F5 are in
  `.reviews/0203-a-shadow-judge-of-blocking-findings/spec-review-2026-12-20T175521Z-openai-gpt-6.3-astra.md`. Checked
  scope from the recorded request and decisions only. Used simulated steps on 9.7.0 and could not check how a live judge
  would resolve the instructions or how long it would take
- 2026-12-20T18:05:21Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, revised `spec.md` on the spec review
  at `6abdcd4d` and the human's decisions on it. F1: R4 judges a task without `spec.md` against its `record.md` at the
  reviewed commit, and the supported usage names units of every kind. F2: the judge stays a step; R8 says the copy of
  the earlier findings wins over the prompt's empty `findings`, and the remaining risk of a run ending as successful
  with a blocker open is recorded as a limitation, with the advice to resume a run that ran out with `--rounds`. F3: R9
  also lists earlier files of the judge with a ruling left empty. F4: the effects on a run name the one ask again of
  9.7.0. F5: the costs are the ones checked in the saved results, $0.054 and $0.070 a call over all cases at `medium`
  and `high`, $0.073 and $0.076 over the fresh ones. On the human's wish for small roles, R6 asks the role file to meet
  the rule of the standards on instruction files and to hold nothing the judge can do without, and the file it must
  describe was made smaller: two frontmatter keys, no line on a saved round, no file for a review without a blocking
  finding, and only the last review judged, which replaces the catching up of the old R6 and R2 to R13 on merged
  reviews. No limit on what the judge reads. The spec grew from 2442 to 2770 words, 21% over the first version, within
  the growth rule. The status stays `draft`
- 2026-12-20T18:07:46Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `8b9187f0c351fa2f6a61ac4c1e89c2f118bbed5c` as a delta review from `6abdcd4df056f8e912a73698ee613bf64cf6d690`. Findings
  F6 and F7 and the verification of F1 to F5 are in
  `.reviews/0203-a-shadow-judge-of-blocking-findings/spec-review-2026-12-20T180713Z-openai-gpt-6.3-astra.md`. Checked
  scope from the recorded decisions only. Could not verify live model behavior
- 2026-12-20T18:08:51Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, revised `spec.md` on the delta spec
  review at `8b9187f0`, findings that needed no decision of the human. F6: R5 has the judge save a file for every review
  it judges, one without a blocking finding too, and a saved round is now a file with at least one verdict line, each a
  `DEMOTE`, so that an empty file counts in the denominator of the second pass mark and not as saved. F7: R6 bans
  restating only what the files of kit 9.7.0 say, so that the role file keeps the form of the judge's file and its
  writing no entry, which the three projects' installed `CONTRACTS.md` lacks. The spec grew to 2834 words, 23% over the
  first version, within the growth rule. The status stays `draft`
- 2026-12-20T18:09:49Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `0091536f47f8187d1ff7adf82f40838f75e90098` as a delta review from `8b9187f0c351fa2f6a61ac4c1e89c2f118bbed5c`. No
  findings. The review and the verification of F6 and F7 are in
  `.reviews/0203-a-shadow-judge-of-blocking-findings/spec-review-2026-12-20T180932Z-openai-gpt-6.3-astra.md`
- 2026-12-20T18:10:31Z [human] approved the spec. The status is `approved`
- 2026-12-20T18:12:46Z [Claude Code, anthropic/claude-opus-5-5] as the planner, wrote `plan.md`, with every requirement
  traced to a task. Read R12 as leaving room for the two tests that list the files of `extra-roles/`, since the new file
  fails them otherwise. The experiment's prompt is not in this repository, so the plan takes the criteria from R3. The
  status stays `approved`
- 2026-12-20T18:13:14Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work. The status is
  `in-progress`
- 2026-12-20T18:16:03Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, built the plan: added
  `extra-roles/blocking-judge.md`, the entries C10, C12 and C23 of `CONTRACTS.md`, the row of `CONTRIBUTING.md` and the
  two tests. The tests failed for the missing role file before it was added. In C12 the judge is named as a reader of
  its own files besides the human, since R2 and R9 have it read them, where the plan names the human as the one reader.
  On `4a666373`, `npm test` passed 3530 tests with 41 skipped and none failed, and `npm run check-changes` passed. The
  judge was not run on a live model, so how a model follows the role file is not verified
- 2026-12-20T18:19:42Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `0655c709` for merging as a
  full review. Returned `S1` and `P1`. The findings are in
  `.reviews/0203-a-shadow-judge-of-blocking-findings/review-2026-12-20T181913Z-openai-gpt-6.2-sol.md`. Did not verify
  how a live model follows the role.
- 2026-12-20T18:19:59Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at `0655c709` for merging as
  a full review. Returned `S1`, `S2`, `P1`, `P2`, `P3` and `C1`. The findings are in
  `.reviews/0203-a-shadow-judge-of-blocking-findings/review-2026-12-20T181916Z-openai-gpt-6.3-astra.md`. Checked the
  criteria against R3, not the external experiment prompt. Did not verify live model behavior, installation in the three
  projects or past runs of `wrap`.
- 2026-12-20T18:20:35Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `0655c709` into one. Returned `S1`, `S2`, `S3`, `P1`, `P2`, `P3` and `C1`. Blocking findings: `S1`, `S2`, `S3`,
  `C1`. The merged review is
  `.reviews/0203-a-shadow-judge-of-blocking-findings/merged-2026-12-20T182035Z-anthropic-claude-sonnet-5-5.md`, of the
  source reviews `review-2026-12-20T181913Z-openai-gpt-6.2-sol.md` and
  `review-2026-12-20T181916Z-openai-gpt-6.3-astra.md`. Left out none
- 2026-12-20T18:22:20Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted by the definition of the
  orchestrator the findings `S1`, `S2`, `S3`, `P1`, `P2`, `P3` and `C1` of the review of `0655c709`, and applied them in
  `e8b449a2`. `S1` and `S3`: the role file no longer restates the form of a review entry, the description or the rule on
  entries of extra roles. `S2`: the judge finds the reviewed step through `steps` of `state.json` and ends `failed`
  without its outcome file. `P1` and `P2`: the C12 task of `plan.md` names both readers, and C10 cites the lines of the
  readers. `P3`: took the restriction on naming files out of the task, since writing no entry and no tracked file is
  what R7 asks. `C1`: shortened the test title. The plan follows the changes
- 2026-12-20T18:22:20Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, regression run of `C1`: none, no
  test checks the line limit
- 2026-12-20T18:22:20Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, on `e8b449a2`, `npm test` passed
  3530 tests with 41 skipped and none failed, and `npm run check-changes` passed. `S1`, `S2` and `S3` change the role
  file alone and have no test. The new lookup of `S2` was not run on a live model
- 2026-12-20T18:24:11Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at `2f336eac` for merging as
  a delta review from `0655c709`. Returned no findings. The review and verification of `S1`, `S2`, `S3`, `P1`, `P2`,
  `P3` and `C1` are in
  `.reviews/0203-a-shadow-judge-of-blocking-findings/review-2026-12-20T182342Z-openai-gpt-6.3-astra.md`. Simulated the
  revised lookup on kit 9.7.0 but did not verify live model behavior.
- 2026-12-20T18:24:16Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `2f336eac` for merging as a
  delta review from `0655c709`. Returned no findings. The review is in
  `.reviews/0203-a-shadow-judge-of-blocking-findings/review-2026-12-20T182357Z-openai-gpt-6.2-sol.md`. Did not verify
  how a live model follows the role.
- 2026-12-20T18:24:31Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `2f336eac` into one. Returned no findings, both source reviews saying that `S1`, `S2`, `S3`, `P1`, `P2`, `P3` and
  `C1` are corrected. Blocking findings: none. The merged review is
  `.reviews/0203-a-shadow-judge-of-blocking-findings/merged-2026-12-20T182431Z-anthropic-claude-sonnet-5-5.md`, of the
  source reviews `review-2026-12-20T182342Z-openai-gpt-6.3-astra.md` and
  `review-2026-12-20T182357Z-openai-gpt-6.2-sol.md`. Left out none
- 2026-12-20T18:32:59Z [human] set the unit to implemented, on the review at `2f336eac`. The status is `implemented`

## Amendments
