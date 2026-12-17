---
kind: task
status: in-progress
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

## Amendments
