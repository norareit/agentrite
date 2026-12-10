---
kind: feature
status: implemented
timestamp: 2026-12-10T14:02:55Z
---

# 0152 The orchestrator asks again for an outcome not of the form

## Log

- 2026-12-10T14:03:08Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on the human's request that a step
  whose outcome block is not of the form be asked again with the fault the command found, after the run of unit 0149
  stopped at a decline that held `label` for `finding`, wrote the spec. A response with more than one block marked
  `json` is left out as BTR1, and the vocabulary of a finding's label as BTR2. The status is `draft`
- 2026-12-10T15:03:04Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, Reviewed the spec and record in full at
  `fc0db513a04a0c6cf2dfc5550399fcb89a826b11`. Findings F1, F2, F3 and F4 are in
  `.reviews/0152-ask-again-for-an-outcome-not-of-the-form/spec-review-2026-12-10T150222Z-openai-gpt-6.2-sol.md`. Did not
  check the live harnesses or what the implementer would have returned in a corrective turn.
- 2026-12-10T15:42:56Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, revised the spec on the spec review.
  F1 fixed on the human's decision: in the ask again's prompt only, the fault is cut to its first 2000 characters with a
  sentence that says so, and its control characters are written as `\x` and two hexadecimal digits, so that the prompt
  stays well below the size limit of an argument and every block R1 covers is asked again; R2, R9 and a decision say so,
  and the stop line of R5 is unchanged. F2 fixed on the human's decision: R5's stop line holds only for an ask again
  whose harness ended cleanly, and a failure of its harness is reported as before, with a decision. F3 fixed on the
  human's decision: R5 and R7 say that the rules of a group stay, a malformed ask again counting as one more step that
  stopped the run, with a decision. F4 fixed on the human's decision: R8 has `ORCHESTRATOR.md`'s paragraph on the rerun
  after `--resume` say that the rerun is asked again for an outcome not of the form. The status stays `draft`
- 2026-12-10T15:44:12Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, Reviewed the spec and record at
  `79644e52f23c4f152b4ee2c673b1ddf0d56a6b80` as a delta from `fc0db513a04a0c6cf2dfc5550399fcb89a826b11`. Findings F5, F6
  and F7 are in
  `.reviews/0152-ask-again-for-an-outcome-not-of-the-form/spec-review-2026-12-10T154340Z-openai-gpt-6.2-sol.md`. Did not
  check the live harnesses.
- 2026-12-10T15:54:34Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, revised the spec on the delta spec
  review. F5 fixed on the human's decision: R5 keeps a timed-out ask again under the stop reason of its time limit and
  one whose harness otherwise failed under the failure of its harness, both as before this unit, whatever its final
  response holds, and the decision on a failed harness says so. F6 fixed on the human's decision: the rationale of the
  cut no longer claims that it keeps the validator's guidance, and a decision records as a limitation that a very long
  key or value can leave the ask again only the cut fault and the sentence that it was cut; the cut is unchanged. F7
  fixed on the human's decision: R2 gives no figure for the limit on one argument, and the rationale says that on Linux
  it is 32 pages, 128 KiB with 4 KiB pages, which the bound of 8000 bytes keeps well below. The human left out BTR1 and
  BTR2, which stay in "Beyond the request" as written. The status stays `draft`
- 2026-12-10T15:55:04Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, Reviewed the spec and record at
  `69e7e2d8273ea19cba20dcce8ef467a9f2e30fc8` as a delta from `79644e52f23c4f152b4ee2c673b1ddf0d56a6b80`. No new
  findings. The review is in
  `.reviews/0152-ask-again-for-an-outcome-not-of-the-form/spec-review-2026-12-10T155444Z-openai-gpt-6.2-sol.md`. Did not
  check the live harnesses.
- 2026-12-10T15:57:47Z [human] approved the spec. The status is `approved`
- 2026-12-10T18:58:10Z [Claude Code, anthropic/claude-opus-5-5] as the planner, wrote the plan against the tree of the
  unit's branch. The ask again widens to a block not of the form in `execute`, the fault reaches the prompt through
  `fault` of `Planned` and `askAgainRequest`, and the end-to-end row of a block not of the form is removed from the
  table of stops, since a step of Claude Code always has a known session. The status stays `approved`
- 2026-12-10T19:11:16Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work. The status is
  `in-progress`
- 2026-12-10T19:11:16Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, built the unit as the plan says,
  tests at `4406078f` and code at `536157f2`. Without the code of `scripts/`, `npm test` at the tests' commit failed 12
  tests, those the first commit adds or changes. Checked `COMMANDS.md`, `CONTRACTS.md`, "The outcome of a step" and
  "What .orchestrator holds" of `ORCHESTRATOR.md`: none states that a block not of the form is not asked again, and none
  is changed. The row of a block not of the form is removed from the end-to-end table of stops, as the plan says.
  Prettier was not used, since the repository is not formatted by it. `npm test` passes on `536157f2` (2774 tests, 0
  failures). The status stays `in-progress` for the review
- 2026-12-10T19:17:45Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at `91b4bd1c` for
  merging as a full review. Returned `S1`, `P1`, `P2`, `C1`, `C2` and `C3`. The findings are in
  `.reviews/0152-ask-again-for-an-outcome-not-of-the-form/review-2026-12-10T191739Z-anthropic-claude-fable-5-2.md`. Did
  not verify that a live harness corrects its block when told the fault, the tests that need Docker, the limit on the
  size of one argument, or whether the boxes of the plan were ticked as each task was done
- 2026-12-10T19:18:57Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `91b4bd1c` for merging as a
  full review. Returned `S1`, `S2`, `P1` and `C1`. The findings are in
  `.reviews/0152-ask-again-for-an-outcome-not-of-the-form/review-2026-12-10T191815Z-openai-gpt-6.2-sol.md`. Did not
  verify live harnesses or the tests skipped by the suite.
- 2026-12-10T19:23:24Z [Junie, google/gemini-4-neon] as the reviewer, reviewed the unit at `91b4bd1c` for merging as a
  full review. Returned `S1`, `S2` and `P1`. The findings are in
  `.reviews/0152-ask-again-for-an-outcome-not-of-the-form/review-2026-12-10T192245Z-google-gemini-4-neon.md`. Did not
  verify live harness runs or the 37 Docker-dependent tests skipped in this sandbox
- 2026-12-10T19:24:28Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `91b4bd1c` into one. Returned `S1`, `S2`, `S3`, `P1`, `P2`, `P3`, `P4`, `C1`, `C2` and `C3`. Blocking findings:
  `S1`, `S2`, `P4`, `C1`. The merged review is
  `.reviews/0152-ask-again-for-an-outcome-not-of-the-form/merged-2026-12-10T192428Z-anthropic-claude-sonnet-5-5.md`, of
  the source reviews `review-2026-12-10T191739Z-anthropic-claude-fable-5-2.md`,
  `review-2026-12-10T191815Z-openai-gpt-6.2-sol.md` and `review-2026-12-10T192245Z-google-gemini-4-neon.md`. None was
  left out
- 2026-12-10T19:28:32Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted by the definition of the
  orchestrator, and not as a decision of the human, `S1` and applied it at `624ea145`: the fault is given in the prompt
  as the line of a stop gives it, with its full stop, which is the reading built where R2 and R5 meet, and the cut
  counts that text
- 2026-12-10T19:28:32Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted by the definition of the
  orchestrator `S2` and applied it at `624ea145`: an end-to-end test shows the prompt of a block that is not JSON
  holding its parse fault
- 2026-12-10T19:28:32Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted by the definition of the
  orchestrator `S3` and applied it at `624ea145`: `ORCHESTRATOR.md` says the line of a stop is not cut
- 2026-12-10T19:28:32Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted by the definition of the
  orchestrator `P1`: the five rows of a block not of the form are a test of their own, the plan having said to add them
  to the existing test, and that is the reading built since the rows need other cases than the existing test's loop
- 2026-12-10T19:28:32Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted by the definition of the
  orchestrator `P3` and applied it at `624ea145`: the group test retries two members and shows the order of their asks
  again
- 2026-12-10T19:28:32Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted by the definition of the
  orchestrator `P4` and applied it at `624ea145`: entry C10 of `CONTRACTS.md` says a block not of the form is asked
  again, with its lines updated. The earlier entry that none of the documents needed a change was wrong for
  `CONTRACTS.md`
- 2026-12-10T19:28:33Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted by the definition of the
  orchestrator `C1`, `C2` and `C3` and applied them at `624ea145`: one constant for the block and the fault, distinct
  test names, and the assertion that could not fail removed
- 2026-12-10T19:28:33Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, proposed to decline `P2`: the
  status was moved to `in-progress` after the two commits of the work, and only a rewrite of commits could change that,
  which `AGENTS.md` forbids unasked, while the record now says `in-progress`
- 2026-12-10T19:28:33Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, ran `npm test` on `624ea145`: 2775
  tests, 0 failures. The status stays `in-progress`
- 2026-12-10T19:36:08Z [human] decided the proposed decline of `P2`: declined
- 2026-12-10T19:39:18Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `3ee2b8f5` for merging as a
  delta review from `91b4bd1c`. Returned `S2`, `P5` and `C4`. The findings are in
  `.reviews/0152-ask-again-for-an-outcome-not-of-the-form/review-2026-12-10T193849Z-openai-gpt-6.2-sol.md`. Did not
  verify live harnesses or the tests skipped by the suite.
- 2026-12-10T19:40:13Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at `3ee2b8f5` for
  merging as a delta review from `91b4bd1c`. Returned `S4`, `P5` and `P6`. The findings are in
  `.reviews/0152-ask-again-for-an-outcome-not-of-the-form/review-2026-12-10T194003Z-anthropic-claude-fable-5-2.md`. Did
  not verify that a live harness corrects its block when told the fault, the tests that need Docker, or the reason the
  record gives for the outcome of `P1`
- 2026-12-10T19:42:18Z [Junie, google/gemini-4-neon] as the reviewer, reviewed the unit at `3ee2b8f5` for merging as a
  delta review from `91b4bd1c`. Returned `C4`. The findings are in
  `.reviews/0152-ask-again-for-an-outcome-not-of-the-form/review-2026-12-10T194137Z-google-gemini-4-neon.md`. Did not
  verify live harness runs or the 37 Docker-dependent tests skipped in this sandbox
- 2026-12-10T19:43:14Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `3ee2b8f5` into one. Returned `S2`, `S4`, `P5`, `P6`, `C4` and `C5`. Blocking findings: `S2`, `C4`. The merged
  review is
  `.reviews/0152-ask-again-for-an-outcome-not-of-the-form/merged-2026-12-10T194313Z-anthropic-claude-sonnet-5-5.md`, of
  the source reviews `review-2026-12-10T193849Z-openai-gpt-6.2-sol.md`,
  `review-2026-12-10T194003Z-anthropic-claude-fable-5-2.md` and `review-2026-12-10T194137Z-google-gemini-4-neon.md`.
  None was left out
- 2026-12-10T19:45:37Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted by the definition of the
  orchestrator, and not as a decision of the human, `S2` and applied it at `19512dbe`: a unit test renders the prompt
  for a block that is not JSON and checks its parse fault
- 2026-12-10T19:45:37Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted by the definition of the
  orchestrator `S4` and applied it at `19512dbe`: the item of `ORCHESTRATOR.md` ends with no full stop
- 2026-12-10T19:45:37Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted by the definition of the
  orchestrator `P5` and applied it at `19512dbe`: `plan.md` says the fault is given with its full stop, the cut counts
  that text, the end-to-end test of a block that is not JSON, and `CONTRACTS.md` among the files
- 2026-12-10T19:45:37Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted by the definition of the
  orchestrator `P6` and `C5` and applied them at `19512dbe`: the lines of entries C10, C11 and C25 of `CONTRACTS.md` are
  those of the moved text
- 2026-12-10T19:45:37Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted by the definition of the
  orchestrator `C4` and applied it at `19512dbe`: `faultText` of `scripts/agentrite-outcome.mjs` adds the full stop for
  the stop line and the prompt alike
- 2026-12-10T19:45:38Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, ran `npm test` on `19512dbe`: 2776
  tests, 0 failures. The status stays `in-progress`
- 2026-12-10T19:47:36Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at `a4a943a4` for
  merging as a delta review from `3ee2b8f5`. Returned `P6`. The findings are in
  `.reviews/0152-ask-again-for-an-outcome-not-of-the-form/review-2026-12-10T194732Z-anthropic-claude-fable-5-2.md`. Did
  not verify that a live harness corrects its block when told the fault, or the tests that need Docker
- 2026-12-10T19:48:38Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `a4a943a4` for merging as a
  delta review from `3ee2b8f5`. Returned `P5` and `P6`. The findings are in
  `.reviews/0152-ask-again-for-an-outcome-not-of-the-form/review-2026-12-10T194812Z-openai-gpt-6.2-sol.md`. Did not
  verify live harnesses or the tests skipped by the suite.
- 2026-12-10T19:51:10Z [Junie, google/gemini-4-neon] as the reviewer, reviewed the unit at `a4a943a4` for merging as a
  delta review from `3ee2b8f5`. Returned `P6` and `C6`. The findings are in
  `.reviews/0152-ask-again-for-an-outcome-not-of-the-form/review-2026-12-10T195015Z-google-gemini-4-neon.md`. Did not
  verify live harness runs or the 37 Docker-dependent tests skipped in this sandbox
- 2026-12-10T19:52:02Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `a4a943a4` into one. Returned `P5` and `P6`. Blocking findings: none. The merged review is
  `.reviews/0152-ask-again-for-an-outcome-not-of-the-form/merged-2026-12-10T195202Z-anthropic-claude-sonnet-5-5.md`, of
  the source reviews `review-2026-12-10T194732Z-anthropic-claude-fable-5-2.md`,
  `review-2026-12-10T194812Z-openai-gpt-6.2-sol.md` and `review-2026-12-10T195015Z-google-gemini-4-neon.md`. None was
  left out
- 2026-12-10T20:59:13Z [human] set the unit to implemented, on the review at `a4a943a4`. The status is `implemented`

## Amendments
