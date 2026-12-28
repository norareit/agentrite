---
kind: feature
status: implemented
timestamp: 2026-12-28T00:18:59Z
---

# CONTRACTS.md cites headings and not line numbers

## Log

- 2026-12-28T00:18:59Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, wrote the spec, at the human's
  request to correct the citation of `C19` in a later unit that also moves the citations from line numbers to headings.
  The status is `draft`
- 2026-12-28T14:15:50Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` in full
  at `9501be2cd0d141fb50230132372256281308f9d6`. Returned `F1` and `F2`. The findings are in
  `.reviews/0213-contracts-cite-headings-and-not-line-numbers/spec-review-2026-12-28T141539Z-openai-gpt-6.3-astra.md`.
- 2026-12-28T14:20:53Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, revised the spec after the spec
  review, by the human's decision to fix both findings. `F1`: R5 says a code file is cited by its name, with line
  numbers where the citation gives them, so that it holds for the entries that cite code without any. `F2`: BTR2 names
  no file path. The spec is 955 words, against the 944 of the first version
- 2026-12-28T14:21:52Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `9e70b23a69e3c7765e659238588a95a0f5b0c3aa` as a delta from `9501be2cd0d141fb50230132372256281308f9d6`. Returned no
  findings. The review is in
  `.reviews/0213-contracts-cite-headings-and-not-line-numbers/spec-review-2026-12-28T142139Z-openai-gpt-6.3-astra.md`.
- 2026-12-28T14:22:14Z [human] approved the spec. The status is `approved`
- 2026-12-28T15:05:07Z [Claude Code, anthropic/claude-opus-5-6] as the planner, wrote `plan.md`. It gives the heading
  for each citation, looked up on this branch, and found no wrong citation beside that of `C19`. It has `AGENTS.md` in
  `C12`, cited today without lines, name its section too, since R1 is on each citation of a Markdown file
- 2026-12-28T15:06:14Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, began the work. The status is
  `in-progress`
- 2026-12-28T15:06:14Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, corrected the citation of
  `roles/reviewer.md` in `C19`, which was wrong: its lines held the section on recorded decisions, and it now names
  "Reporting", where a finding is labelled
- 2026-12-28T15:07:06Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, verified the implementation at
  `4742ea975551`. `npm test` reported 3573 tests passed, 0 failed and 42 skipped, and `npm run check-changes` and
  `npx agentrite wrap --check CONTRACTS.md` passed. The command of "Verification" in `plan.md` printed its two expected
  lines of `C10` and no other. A comparison of the citations of code files before and after found their 73 line numbers
  and ranges the same
- 2026-12-28T15:10:31Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `0ebddf251814b538b9b9efb62d75de0b356c1b12` for merging as a full review. Returned no findings. The review is in
  `.reviews/0213-contracts-cite-headings-and-not-line-numbers/review-2026-12-28T151026Z-openai-gpt-6.2-sol.md`. Did not
  verify the counting method behind the recorded 73 code line numbers and ranges; an independent comparison found all 82
  occurrences unchanged.
- 2026-12-28T15:10:35Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at
  `0ebddf251814b538b9b9efb62d75de0b356c1b12` for merging as a full review. Returned `C1`. The findings are in
  `.reviews/0213-contracts-cite-headings-and-not-line-numbers/review-2026-12-28T151013Z-openai-gpt-6.3-astra.md`. The
  suite skipped 42 tests.
- 2026-12-28T15:10:59Z [Claude Code, anthropic/claude-sonnet-5-6] as the review-merger, merged the reviews of the unit
  at `0ebddf251814b538b9b9efb62d75de0b356c1b12` into one. Returned `C1`. Blocking findings: none. The merged review is
  `.reviews/0213-contracts-cite-headings-and-not-line-numbers/merged-2026-12-28T151059Z-anthropic-claude-sonnet-5-6.md`,
  of the source reviews `review-2026-12-28T151026Z-openai-gpt-6.2-sol.md` and
  `review-2026-12-28T151013Z-openai-gpt-6.3-astra.md`. None was left out
- 2026-12-28T15:11:33Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, fixed `C1` of the merged review of
  `0ebddf251814`, as accepted by the definition of the orchestrator, which accepts from round 2 the findings the
  implementer agrees with. The count of 73 in the entry on the verification was wrong. Under "Stated at", the citations
  of code files hold 82 line numbers and ranges, 67 numbers and 15 ranges, all distinct by entry, file and location, and
  the same in the same order at `3ec41e69` and `4742ea97`. The fix is in the record only, so it has no regression run
- 2026-12-28T15:12:21Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, ran the suites at `5d0e9e455bf9`:
  `npm test` reported 3573 tests passed, 0 failed and 42 skipped, and `npm run check-changes` passed
- 2026-12-28T15:14:03Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at
  `f724693d1b1812e542eb677853e5c57aa9e43843` for merging as a delta review from
  `0ebddf251814b538b9b9efb62d75de0b356c1b12`. Returned no findings. The review is in
  `.reviews/0213-contracts-cite-headings-and-not-line-numbers/review-2026-12-28T151311Z-openai-gpt-6.3-astra.md`. The
  suite skipped 42 tests.
- 2026-12-28T15:14:06Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `f724693d1b1812e542eb677853e5c57aa9e43843` for merging as a delta review from
  `0ebddf251814b538b9b9efb62d75de0b356c1b12`. Verified the correction of `C1` and returned no findings. The review is in
  `.reviews/0213-contracts-cite-headings-and-not-line-numbers/review-2026-12-28T151334Z-openai-gpt-6.2-sol.md`. The
  suite skipped 42 tests.
- 2026-12-28T15:14:18Z [Claude Code, anthropic/claude-sonnet-5-6] as the review-merger, merged the reviews of the unit
  at `f724693d1b1812e542eb677853e5c57aa9e43843` into one. Returned no findings, and marked `C1` as corrected. Blocking
  findings: none. The merged review is
  `.reviews/0213-contracts-cite-headings-and-not-line-numbers/merged-2026-12-28T151418Z-anthropic-claude-sonnet-5-6.md`,
  of the source reviews `review-2026-12-28T151311Z-openai-gpt-6.3-astra.md` and
  `review-2026-12-28T151334Z-openai-gpt-6.2-sol.md`. None was left out
- 2026-12-28T15:19:54Z [human] set the unit to implemented, on the review at `f724693d1b1812e542eb677853e5c57aa9e43843`.
  The status is `implemented`

## Amendments
