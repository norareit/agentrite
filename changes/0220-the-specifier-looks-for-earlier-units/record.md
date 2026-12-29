---
kind: feature
status: implemented
timestamp: 2026-12-29T15:16:30Z
---

# The specifier looks for earlier units

## Log

- 2026-12-29T15:17:13Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, wrote the spec and record of the
  feature, on the human's request to put the tried section on earlier units into the specifier's role file. Compared the
  text of R1 with the candidate `c2` of `agentrite-evals` at `35c15dd`, which differs from `roles/specifier.md` by that
  section alone, and took the counts of the context from the README of the experiment. Looked for earlier units that
  bear on the request: 0201 for where a rule of one role goes, 0122 and 0215 for the rules that are now in
  `standards.project.md`. The status is `draft`
- 2026-12-29T21:27:37Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, revised the spec on the human's
  decisions: the decision on the planner now says that its text was tried in a pilot and that the human stopped the
  trial there, the wording of R1 stays as tried and the variant that first reads the list of
  `npx agentrite units --json` is not taken, and BTR1 is left out. The spec is 4 lines longer than the first version.
  The status is `draft`
- 2026-12-29T21:31:02Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` in full
  at `79743688`. Findings F1, F2 and F3 are in
  `.reviews/0220-the-specifier-looks-for-earlier-units/spec-review-2026-12-29T213049Z-openai-gpt-6.3-astra.md`
- 2026-12-29T21:34:04Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, revised the spec on the findings of
  the spec review at `79743688`, each fixed on the human's decision. F1: the decision on what goes wrong without the
  text now says that the trial measured the earlier units the specifier did not name, 8 of 22 under the role file of
  today and 3 under the text, and not the specs that follow. F2: the context now gives the 22 requests, 19 with units to
  find and three controls. F3: the entry of 2026-12-29T21:27:37Z gave the growth of that revision wrongly, which was
  from 110 lines and 1,498 words to 112 lines and 1,547 words. The spec is now 114 lines and 1,564 words, which the
  human accepted. The status is `draft`
- 2026-12-29T21:35:48Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `a06a67ff` as a delta from `79743688`. No findings. The review is in
  `.reviews/0220-the-specifier-looks-for-earlier-units/spec-review-2026-12-29T213536Z-openai-gpt-6.3-astra.md`
- 2026-12-29T21:41:50Z [human] approved the spec. The status is `approved`
- 2026-12-29T21:43:28Z [Claude Code, anthropic/claude-opus-5-6] as the planner, wrote `plan.md`: the section of R1 in
  `roles/specifier.md` and a paragraph under "What it is given and what it produces" of the specifier in `ROLES.md`, in
  one commit. `roles/specifier.md` is still as it was at `4b517df9`, so the tried text fits the tree. The plan has no
  commit point of tests, since the spec asks for none
- 2026-12-29T21:43:40Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, began the work. The status is
  `in-progress`
- 2026-12-29T21:44:44Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, built the plan in `7097b0f1`: the
  section "Earlier units" in `roles/specifier.md` and a paragraph in the specifier's section of `ROLES.md`. On
  `7097b0f1`, the plan's comparison of the role file with R1 printed `true`, the diff from `6bf06d06` showed added lines
  alone in those two files, beside the unit's documents, `rumdl check` found nothing, `npm test` passed 3691 tests with
  0 failed and 41 skipped, and `npm run check-changes` passed. No test was added, as the spec decides. The status stays
  `in-progress`, for the review
- 2026-12-29T21:45:41Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, on `cab952c6`, the final tree but
  for this entry, `npm test` passed 3691 tests with 0 failed and 41 skipped, and `npm run check-changes` passed
- 2026-12-29T21:48:12Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at `6442fdb0` for merging in
  full. No findings. The review is in
  `.reviews/0220-the-specifier-looks-for-earlier-units/review-2026-12-29T214755Z-openai-gpt-6.3-astra.md`. Verified the
  text against R1, not the unavailable trial in `agentrite-evals`. The suite skipped 41 tests.
- 2026-12-29T21:48:19Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `6442fdb0` for merging as a
  full review. No findings. The review is in
  `.reviews/0220-the-specifier-looks-for-earlier-units/review-2026-12-29T214802Z-openai-gpt-6.2-sol.md`. Did not
  independently verify the trial or candidate `c2` in `agentrite-evals`, or when the working-tree status first changed.
- 2026-12-29T21:49:23Z [Antigravity CLI, google/gemini-4-neon] as the reviewer, reviewed the unit at `6442fdb0` for
  merging as a full review. Returned `C1`. The findings are in
  `.reviews/0220-the-specifier-looks-for-earlier-units/review-2026-12-29T214856Z-google-gemini-4-neon.md`. Did not
  verify the 41 skipped tests that require Docker in the sandbox, nor live specifier behavior in a harness
- 2026-12-29T21:49:56Z [Claude Code, anthropic/claude-sonnet-5-6] as the review-merger, merged the reviews of the unit
  at `6442fdb0` into one. Returned `C1`. Blocking findings: `C1`. The merged review is
  `.reviews/0220-the-specifier-looks-for-earlier-units/merged-2026-12-29T214956Z-anthropic-claude-sonnet-5-6.md`, of the
  source reviews `review-2026-12-29T214755Z-openai-gpt-6.3-astra.md`, `review-2026-12-29T214802Z-openai-gpt-6.2-sol.md`
  and `review-2026-12-29T214856Z-google-gemini-4-neon.md`
- 2026-12-29T21:50:54Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, proposed to decline `C1`: the
  entry of 2026-12-29T21:43:40Z was not inserted by hand. It was written by `npx agentrite log` with `--no-commit` at
  that instant, before the commit `7097b0f1`, as directly after the last entry of `## Log` at the time, and stayed
  uncommitted. The entry of 2026-12-29T21:44:44Z was then written with `--message`, which commits its own entry alone on
  top of the committed `record.md` and leaves what else the file holds where it was, as "agentrite log" of `COMMANDS.md`
  says, so `b60d9635` holds the later entry without the earlier one. `cab952c6` committed the earlier one, in its place.
  No rule of `process.md` that the finding names is broken
- 2026-12-29T21:52:56Z [human] decided the proposed decline of `C1`: declined
- 2026-12-29T21:55:12Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at `56c4cdd0` for merging as
  a delta review from `6442fdb0`. No findings. The review is in
  `.reviews/0220-the-specifier-looks-for-earlier-units/review-2026-12-29T215459Z-openai-gpt-6.3-astra.md`. The suite
  skipped 41 tests.
- 2026-12-29T21:55:18Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `56c4cdd0` for merging as a
  delta review from `6442fdb0`. No findings. The review is in
  `.reviews/0220-the-specifier-looks-for-earlier-units/review-2026-12-29T215504Z-openai-gpt-6.2-sol.md`.
- 2026-12-29T21:55:22Z [Antigravity CLI, google/gemini-4-neon] as the reviewer, reviewed the unit at `56c4cdd0` for
  merging as a delta review from `6442fdb0`. No findings. The review is in
  `.reviews/0220-the-specifier-looks-for-earlier-units/review-2026-12-29T215506Z-google-gemini-4-neon.md`. Did not
  verify the 41 skipped tests that require Docker in the sandbox
- 2026-12-29T21:55:41Z [Claude Code, anthropic/claude-sonnet-5-6] as the review-merger, merged the reviews of the unit
  at `56c4cdd0` into one. Returned no findings. Blocking findings: none. The merged review is
  `.reviews/0220-the-specifier-looks-for-earlier-units/merged-2026-12-29T215541Z-anthropic-claude-sonnet-5-6.md`, of the
  source reviews `review-2026-12-29T215459Z-openai-gpt-6.3-astra.md`, `review-2026-12-29T215504Z-openai-gpt-6.2-sol.md`
  and `review-2026-12-29T215506Z-google-gemini-4-neon.md`
- 2026-12-29T21:58:55Z [human] set the unit to implemented, on the review at `56c4cdd0`. The status is `implemented`

## Amendments
