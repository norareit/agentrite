---
kind: feature
status: implemented
timestamp: 2026-12-16T15:12:34Z
---

# 0187 The full suites run before a commit, not after every edit

## Log

- 2026-12-16T15:12:40Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master`, wrote `spec.md` on the
  human's request to keep the testing rule of the standards from making every edit wait for the full suite, after the
  implementers of 0180 and 0181 ran `npm test` about 30 times between them. Made it a feature. Read the instruction
  files under `roles/` and `extra-roles/`, `process.md`, `templates/changes/plan.md`, `templates/project/AGENTS.md` and
  the plan of 0180, of which none asks for a run after each edit, and checked the rule against 03112fb7 and b2b30b85 of
  feature-0052 by `git log -S`. The specifier's choices, which the human has not decided: the wording of R1, the gate at
  each commit that touches a file outside `changes/` in place of the plan's commit points alone, "the full suites" in
  place of "the end-to-end tests", and "run" in place of "pass". The status is `draft`
- 2026-12-16T15:54:52Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` fully
  at `3651aa633f173c4543835b9967a579861e4b91bc`. Findings F1 to F3 are in
  `.reviews/0187-the-full-suites-run-at-a-commit/spec-review-2026-12-16T155430Z-openai-gpt-6.3-astra.md`. Could not
  independently verify the reported run counts, edits between runs, waiting time or context use in the sessions for 0180
  and 0181.
- 2026-12-16T17:02:03Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, settled the findings of the spec
  review of `3651aa63` as the human decided, following the specifier's recommendation on each. F1: fixed, the context
  gives about 3,300 tests in about 90 seconds, the count on `master`, and the rejected gate before each commit its 90
  seconds to match. F2: fixed, "the full suites" rests on a run of the end-to-end tests alone not showing a failing unit
  test before a commit, and that R1 does not forbid a commit after a failing run is recorded as a limitation. F3: fixed,
  the decisions name as failing at their commit point only the tests a plan adds or changes for new or changed behavior.
  R1 and R2 are unchanged. The spec grows from 907 to 952 words. The status stays `draft`
- 2026-12-16T17:03:36Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `167614b49e8ded90ca93bf6d54b71c12b4accfbf` as a delta from `3651aa633f173c4543835b9967a579861e4b91bc`, with no
  findings. Saved the review in
  `.reviews/0187-the-full-suites-run-at-a-commit/spec-review-2026-12-16T170322Z-openai-gpt-6.3-astra.md`.
- 2026-12-16T17:03:52Z [human] approved the spec. The status is `approved`
- 2026-12-16T18:25:26Z [Claude Code, anthropic/claude-opus-5-5] as the planner, wrote `plan.md`: one replacement of the
  last bullet of "Testing" in `standards.md` by the rule of R1, checked by `npx agentrite wrap` to change nothing, with
  one commit point gated by `npm test`, and no test added, since the change adds no logic and no test pins the text of
  the section. The status stays `approved`
- 2026-12-16T18:25:45Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work. The status is
  `in-progress`
- 2026-12-16T18:27:37Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, replaced the rule in
  `standards.md` by that of R1 and committed it as `ee50cbfb`. `npx agentrite wrap standards.md` changed nothing. On the
  tree of `ee50cbfb`, `npm test` reported 3382 tests, 3342 passed, 40 skipped and 0 failed. Against the merge base
  `77748edd`, the diff touches `standards.md`, one line removed and the two of R1 added, and the unit's directory alone
- 2026-12-16T18:30:56Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `ca0143c5b2a929b6055638bfc2b6ce6ab995426c` for merging as a full review. Returned no findings. The findings are in
  `.reviews/0187-the-full-suites-run-at-a-commit/review-2026-12-16T183056Z-openai-gpt-6.2-sol.md`. The full suite passed
  with 3342 passed, 40 skipped and 0 failed. The change check passed.
- 2026-12-16T18:30:56Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at
  `ca0143c5b2a929b6055638bfc2b6ce6ab995426c` for merging in full. Returned `C1`. The review is in
  `.reviews/0187-the-full-suites-run-at-a-commit/review-2026-12-16T182959Z-openai-gpt-6.3-astra.md`. `npm test` passed
  3342 tests with 40 skipped and none failed. Did not verify the skipped cases or the timing of the implementer’s suite
  run.
- 2026-12-16T18:31:41Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at
  `ca0143c5b2a929b6055638bfc2b6ce6ab995426c` for merging as a full review. Returned `S1` and `P1`. The findings are in
  `.reviews/0187-the-full-suites-run-at-a-commit/review-2026-12-16T183133Z-anthropic-claude-fable-5-2.md`. The full
  suite reported 3382 tests, 3342 passed, 40 skipped and 0 failed, and the change check passed. Could not verify that
  the implementer ran `npm test` on the tree of `ee50cbfb` before committing it
- 2026-12-16T18:32:18Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `ca0143c5b2a929b6055638bfc2b6ce6ab995426c` into one. Returned `C1` and `P1`. Blocking findings: `C1`. The merged
  review is `.reviews/0187-the-full-suites-run-at-a-commit/merged-2026-12-16T183218Z-anthropic-claude-sonnet-5-5.md`, of
  the source reviews `review-2026-12-16T183056Z-openai-gpt-6.2-sol.md`,
  `review-2026-12-16T182959Z-openai-gpt-6.3-astra.md` and `review-2026-12-16T183133Z-anthropic-claude-fable-5-2.md`.
  None was left out
- 2026-12-16T18:34:17Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted `C1` and `P1` of the
  merged review of `ca0143c5`, as the definition of the orchestrator accepts, and not as a decision of the human. `C1`:
  fixed in `23660f58`, the second line of the rule is indented by two spaces, and `diff` finds lines 88 and 89 of
  `standards.md` equal to the block of R1 without the indentation of its list item. `P1`: fixed, `plan.md` gives two
  spaces, and has a task for the fix
- 2026-12-16T18:34:17Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, `npm test`, run on the tree
  committed as `23660f58` for `standards.md`, reported 3382 tests, 3342 passed, 40 skipped and 0 failed.
  `npx agentrite wrap standards.md` changed nothing
- 2026-12-16T18:37:19Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at
  `0b2d39a2acd5ef9e14c3c181f5defba41502f278` for merging as a delta review from
  `ca0143c5b2a929b6055638bfc2b6ce6ab995426c`. Returned no findings, and saw `C1` and `P1` of the merged review
  corrected. The findings are in
  `.reviews/0187-the-full-suites-run-at-a-commit/review-2026-12-16T183719Z-anthropic-claude-fable-5-2.md`. The full
  suite reported 3382 tests, 3342 passed, 40 skipped and 0 failed, and the change check passed. Could not verify that
  the implementer ran `npm test` on the tree of `23660f58` before committing it
- 2026-12-16T18:37:28Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `0b2d39a2acd5ef9e14c3c181f5defba41502f278` for merging as a delta review from
  `ca0143c5b2a929b6055638bfc2b6ce6ab995426c`. Verified `C1` and `P1` corrected. Returned no findings. The findings are
  in `.reviews/0187-the-full-suites-run-at-a-commit/review-2026-12-16T183728Z-openai-gpt-6.2-sol.md`. The full suite
  reported 3342 passed, 40 skipped and 0 failed. The change check passed.
- 2026-12-16T18:37:33Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at
  `0b2d39a2acd5ef9e14c3c181f5defba41502f278` for merging as a delta review from
  `ca0143c5b2a929b6055638bfc2b6ce6ab995426c`. Returned no findings. The review is in
  `.reviews/0187-the-full-suites-run-at-a-commit/review-2026-12-16T183715Z-openai-gpt-6.3-astra.md`. The full suite
  reported 3342 passed, 40 skipped and 0 failed. Did not verify the skipped cases or when the implementer ran the suite.
- 2026-12-16T18:37:50Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `0b2d39a2acd5ef9e14c3c181f5defba41502f278` into one. Returned no findings, with `C1` and `P1` corrected. Blocking
  findings: none. The merged review is
  `.reviews/0187-the-full-suites-run-at-a-commit/merged-2026-12-16T183750Z-anthropic-claude-sonnet-5-5.md`, of the
  source reviews `review-2026-12-16T183715Z-openai-gpt-6.3-astra.md`,
  `review-2026-12-16T183719Z-anthropic-claude-fable-5-2.md` and `review-2026-12-16T183728Z-openai-gpt-6.2-sol.md`. None
  was left out
- 2026-12-16T18:47:47Z [human] set the unit to implemented, on the review at `0b2d39a2acd5ef9e14c3c181f5defba41502f278`.
  The status is `implemented`

## Amendments
