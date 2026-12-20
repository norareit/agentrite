---
kind: feature
status: draft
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

## Amendments
