---
kind: task
status: implemented
timestamp: 2026-12-17T18:48:21Z
---

# 0195 The implementer weighs the smallest fix

Use the wording of the `impact` trial in `agentrite-evals` at `c8a3ba9`, `evals/growth-ar0192/README.md`. The ten
repetitions recorded at `08d0b54` used the same wording. A correction can put work on every run for a failure few users
encounter.

In `roles/implementer.md`, immediately before the instruction to keep the scope of the unit, insert the `plain-scope`
paragraph:

> Reassess a correction when you know what it takes. Compare who encounters the failure and what they lose with what the
> fix makes us responsible for on every run. A local fix can be worth making even for an unusual case. If a marginal
> benefit requires new machinery on the ordinary path, stop before taking it on. Put a cheaper limitation and its
> consequences to the human and specifier. Only the human can change the promise.

In "Review findings", immediately before the instruction to apply an agreed finding, insert the decision part of
`impact`:

> For each finding first describe the smallest fix. What would we take responsibility for that we currently leave to
> something else? Who would notice if we omitted the fix, and what would change even for everyone else? Then decide what
> to do next, why, and when any decision is needed.

Use those words exactly. The exercise's ban on tools and its JSON answer format belong to the trial alone. Adjust the
line references in `CONTRACTS.md`.

## Log

- 2026-12-17T18:48:36Z [OpenCode, openai/gpt-6.3-astra] as the specifier, drafted the task with the two passages from
  the impact trial the human selected. The status is `draft`
- 2026-12-17T18:49:06Z [human] approved the record. The status is `approved`
- 2026-12-17T18:49:25Z [OpenCode, openai/gpt-6.3-astra] as the implementer, began the work. The status is `in-progress`
- 2026-12-17T18:51:58Z [OpenCode, openai/gpt-6.3-astra] as the implementer, in `15a5e6a6`, added the two passages to
  `roles/implementer.md` and updated the three line references in `CONTRACTS.md`. Compared the role with `master` plus
  the two passages from `agentrite-evals` at `c8a3ba9`: the text matched after normalising whitespace. `wc -w` rose from
  1354 to 1482, including two bullet markers. At `15a5e6a6`, `npm test` passed 3457, failed 0 and skipped 4.
  `npm run check-changes` passed. The status stays `in-progress`
- 2026-12-17T19:00:27Z [Claude Code, anthropic/claude-opus-5-5] as the reviewer, reviewed the unit at `2337a71f` as a
  full review. Returned `S1`. Blocking findings: none. The findings are in
  `.reviews/0195-the-implementer-weighs-the-smallest-fix/review-2026-12-17T190026Z-anthropic-claude-opus-5-5.md`. Did
  not verify whether the new text changes what an implementer does in a run
- 2026-12-17T19:00:46Z [OpenCode, openai/gpt-6.3-astra] as the implementer, accepted `S1` of the review of `2337a71f`.
  The human chose the wording after seeing these results. In `agentrite-evals` at `08d0b54`, the first two pairs of
  `impact` answers and ten repeats gave 33 of 48 intended decisions. Nine pairs got three of four right, three got two
  and none got all four. On 0165, none chose the shared lock, 11 of 12 asked the human about the short-write limitation
  and all 12 chose to fix writing to a write-only file. On 0179, 10 of 12 chose to correct the alias assertion, but all
  12 chose to replace `git clone` rather than ask first. The trial therefore failed its joint test. The one `plain` pair
  also got three of four right, missing only the clone case. Without comparable repetitions of `plain`, the trial
  establishes no improvement over it. It measured decisions without tools, not work or review rounds saved
- 2026-12-17T19:11:02Z [human] set the unit to implemented, on the review at `2337a71f`. The status is `implemented`

## Amendments
