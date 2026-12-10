---
kind: feature
status: implemented
timestamp: 2026-12-10T13:30:11Z
---

# 0151 The orchestrator names its unit in the terminal's title

## Log

- 2026-12-10T13:30:19Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on the human's request that the row of
  a run in the agents tab of herdr-app show the unit the run works on, wrote the spec. The app shows a row's terminal
  title and none of the fields of OSC 7501, so the unit sets the title by OSC 2 rather than extending the frozen
  unit 0140. The status is `draft`
- 2026-12-10T13:32:17Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on the human's decision to take BTR1
  and BTR2, moved them into the requirements as R7, the role of the step in the title, and R8, the title restored by the
  title stack of xterm, and revised R2, R4, R5, R6 and the decisions to match. The status is `draft`
- 2026-12-10T14:28:33Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `7b49aa17` as a full spec review. Returned `F1` through `F4` in
  `.reviews/0151-name-the-unit-in-the-terminal-title/spec-review-2026-12-10T142751Z-openai-gpt-6.2-sol.md`. Did not
  check the live Herdr row, the cited OpenCode display example, or title behavior through the sandbox.
- 2026-12-10T14:56:28Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, revised the spec on the human's
  decisions on the spec review at `7b49aa17`. `F1`: added the usage the unit supports in the Agents mod to the context.
  `F2`: dropped R8, the title restored by the title stack of xterm, which the desktop app's terminal ignores, and put
  BTR2 back as left out. `F3`: R3 now escapes every control character of the title, the tab and the line feed among
  them. `F4`: moot, since R8 is dropped. The status is `draft`
- 2026-12-10T14:58:32Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `190cfd6e` as a delta from `7b49aa17`. Returned `F5` and `F6` in
  `.reviews/0151-name-the-unit-in-the-terminal-title/spec-review-2026-12-10T145803Z-openai-gpt-6.2-sol.md`. Did not
  check the live Herdr row, the cited OpenCode display example, or title behavior through the sandbox.
- 2026-12-10T15:01:21Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, revised the spec on the human's
  decisions on the delta spec review at `190cfd6e`. `F5`: the usage the unit supports now says that a named tab hides
  the title only when it holds one agent, and that a tab of several agents shows each one's title. `F6`: R5 now has the
  documentation say that the command writes no title when it exits, so that the terminal keeps the title it has until
  something else changes it. The status is `draft`
- 2026-12-10T15:02:16Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `fc0db513` as a delta from `190cfd6e`. No findings. The review is in
  `.reviews/0151-name-the-unit-in-the-terminal-title/spec-review-2026-12-10T150159Z-openai-gpt-6.2-sol.md`. Did not
  check the live Herdr row, the cited OpenCode display example, or title behavior through the sandbox.
- 2026-12-10T15:04:05Z [human] approved the spec. The status is `approved`
- 2026-12-10T15:06:19Z [Claude Code, anthropic/claude-opus-5-5] as the planner, wrote the plan against the tree at
  `e27a06ea`: a refactoring commit that extracts how a control character is written out, the tests of the title
  sequence, of the title and of the title before each report of `working` under a pseudo-terminal, then the code and the
  documents. The status is `approved`
- 2026-12-10T15:06:39Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work. The status is
  `in-progress`
- 2026-12-10T15:22:03Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, built the unit in four commits,
  `9014d1bf` to `9e8b7100`, and ticked the plan. At `f7a8479e` the tests of the terminal and of the orchestrator fail on
  import, for the missing `titleSequence` and `terminalTitle`, not test by test. On the final tree `npm test` reports
  2753 passed, 37 skipped and 1 failed. The failure, 'the installed release runs the units of this repository with two
  reviewers at once', also fails with the refactoring stashed, so it does not come from this unit. The end-to-end tests
  of the reports ran under a pseudo-terminal and were not skipped (288 passed, none skipped in
  `tests/agentrite-orchestrate.test.mjs`). `npm run check-changes` passes. Not verified: the title in a live Herdr row
- 2026-12-10T15:32:37Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at `8405a567` for
  merging as a full review. Returned `P1` and `C1`. The findings are in
  `.reviews/0151-name-the-unit-in-the-terminal-title/review-2026-12-10T153205Z-anthropic-claude-fable-5-2.md`. Did not
  verify the title in a live row of the Herdr desktop app, nor anything on an operating system other than Linux
- 2026-12-10T15:37:26Z [Junie, google/gemini-4-neon] as the reviewer, reviewed the unit at `8405a567` for merging as a
  full review. Returned `P1`, `P2` and `C1`. The findings are in
  `.reviews/0151-name-the-unit-in-the-terminal-title/review-2026-12-10T153647Z-google-gemini-4-neon.md`. Did not verify
  the title in a live Herdr desktop app row.
- 2026-12-10T15:45:05Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `8405a567` for merging as a
  full review. Returned `P1` and `C1`. The findings are in
  `.reviews/0151-name-the-unit-in-the-terminal-title/review-2026-12-10T154444Z-openai-gpt-6.2-sol.md`. Did not verify
  the display in live Herdr.
- 2026-12-10T15:45:34Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `8405a567` into one. Returned `P1`, `P2`, `C1`, `C2` and `C3`. Blocking findings: none. The merged review is
  `.reviews/0151-name-the-unit-in-the-terminal-title/merged-2026-12-10T154531Z-anthropic-claude-sonnet-5-5.md`, of the
  source reviews `review-2026-12-10T153205Z-anthropic-claude-fable-5-2.md`,
  `review-2026-12-10T153647Z-google-gemini-4-neon.md` and `review-2026-12-10T154444Z-openai-gpt-6.2-sol.md`
- 2026-12-10T15:47:42Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted by the definition of the
  orchestrator, `P1`: reworded the two Verification boxes of `plan.md` to what holds, the one failure of `npm test` that
  also occurs at the merge base and the import failure of the two test files at `f7a8479e`
- 2026-12-10T15:47:42Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted by the definition of the
  orchestrator, `C2`: added a unit test of `titleSequence` with several control characters in one title, so that a
  missing `g` flag of `CONTROL` fails it
- 2026-12-10T15:47:42Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, proposed to decline `P2`: the
  ticks were made in one sweep and cannot be made again as the tasks were done. Every box is true on the final tree, and
  the commits are the record of the order
- 2026-12-10T15:47:43Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, proposed to decline `C1`: only
  `reviewer` is parallelizable, so a group of two steps names one role twice and no end-to-end test can tell the step
  that started last from the other. The behavior follows from `started` writing the title at each step, and the
  reviewer's scratch test showed it
- 2026-12-10T15:47:43Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, proposed to decline `C3`: the
  `orchestrate` row of the table names the command's arguments and what it does, which the title does not change. The
  section of the command says what the unit adds, as R5 requires
- 2026-12-10T15:47:43Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, ran the suites on the final tree:
  `npm test` reports 2754 passed, 37 skipped and 1 failed, the failure being the one that also occurs at the merge base
- 2026-12-10T15:50:58Z [human] decided the proposed decline of `P2`: declined
- 2026-12-10T15:50:58Z [human] decided the proposed decline of `C1`: declined
- 2026-12-10T15:50:58Z [human] decided the proposed decline of `C3`: declined
- 2026-12-10T15:56:05Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at `022b1b86` for
  merging as a delta review from `8405a567`. Returned `P3`. The findings are in
  `.reviews/0151-name-the-unit-in-the-terminal-title/review-2026-12-10T155547Z-anthropic-claude-fable-5-2.md`. Did not
  verify the title in a live row of the Herdr desktop app, nor anything on an operating system other than Linux
- 2026-12-10T15:56:17Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `022b1b86` for merging as a
  delta review from `8405a567`. Returned `P3`. The findings are in
  `.reviews/0151-name-the-unit-in-the-terminal-title/review-2026-12-10T155559Z-openai-gpt-6.2-sol.md`. Did not verify
  the display in live Herdr.
- 2026-12-10T15:59:03Z [Junie, google/gemini-4-neon] as the reviewer, reviewed the unit at `022b1b86` for merging as a
  delta review from `8405a567`. No findings. The review is in
  `.reviews/0151-name-the-unit-in-the-terminal-title/review-2026-12-10T155837Z-google-gemini-4-neon.md`. Did not verify
  the title in a live Herdr desktop app row.
- 2026-12-10T15:59:41Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `022b1b86` into one. Returned `P3`. Blocking findings: none. The merged review is
  `.reviews/0151-name-the-unit-in-the-terminal-title/merged-2026-12-10T155941Z-anthropic-claude-sonnet-5-5.md`, of the
  source reviews `review-2026-12-10T155547Z-anthropic-claude-fable-5-2.md`,
  `review-2026-12-10T155559Z-openai-gpt-6.2-sol.md` and `review-2026-12-10T155837Z-google-gemini-4-neon.md`
- 2026-12-10T15:59:55Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted by the definition of the
  orchestrator, `P3`: added the unit test of `titleSequence` on a title with several control characters, written for
  `C2` in `158b8117`, to `plan.md` as a ticked task
- 2026-12-10T16:02:19Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at `640679ed` for
  merging as a delta review from `022b1b86`. No findings. The review is in
  `.reviews/0151-name-the-unit-in-the-terminal-title/review-2026-12-10T160206Z-anthropic-claude-fable-5-2.md`. Did not
  verify the title in a live row of the Herdr desktop app, nor anything on an operating system other than Linux
- 2026-12-10T16:02:20Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `640679ed` for merging as a
  delta review from `022b1b86`. No findings. The review is in
  `.reviews/0151-name-the-unit-in-the-terminal-title/review-2026-12-10T160205Z-openai-gpt-6.2-sol.md`. Did not verify
  the display in live Herdr.
- 2026-12-10T16:05:01Z [Junie, google/gemini-4-neon] as the reviewer, reviewed the unit at `640679ed` for merging as a
  delta review from `022b1b86`. No findings. The review is in
  `.reviews/0151-name-the-unit-in-the-terminal-title/review-2026-12-10T160436Z-google-gemini-4-neon.md`. Did not verify
  the title in a live Herdr desktop app row.
- 2026-12-10T16:05:35Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `640679ed` into one. Returned no findings. Blocking findings: none. The merged review is
  `.reviews/0151-name-the-unit-in-the-terminal-title/merged-2026-12-10T160535Z-anthropic-claude-sonnet-5-5.md`, of the
  source reviews `review-2026-12-10T160206Z-anthropic-claude-fable-5-2.md`,
  `review-2026-12-10T160205Z-openai-gpt-6.2-sol.md` and `review-2026-12-10T160436Z-google-gemini-4-neon.md`
- 2026-12-10T16:10:15Z [human] set the unit to implemented, on the review at `640679ed`. The status is `implemented`

## Amendments
