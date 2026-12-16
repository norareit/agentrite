---
kind: feature
status: cancelled
timestamp: 2026-12-16T12:49:56Z
---

# 0184 An eval of the spec-reviewer

## Log

- 2026-12-16T12:51:46Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master`, wrote `spec.md` on the
  human's request for an eval that measures a spec-reviewer, a harness, a model and an effort under
  `roles/spec-reviewer.md`, on a fixed set of cases, and compares two runs, which never runs unless the human starts it.
  Made it a feature, since where the key lives, the repository checked against, the matching and the limits need
  decisions. Read `spec-review-stats.mjs` and unit 0156, "agentrite run", "sandbox.sh" and "Exit statuses" of
  `COMMANDS.md`, "Commands" of `CONTRIBUTING.md`, the project's log directory in `SANDBOX.md`, and units 0180 and 0181.
  Took the cost of a spec review from `harness-usage units`, its minutes from the start of the session and the instant
  of the findings file, and the ten candidates for history cases from `npm run spec-review-stats`. The specifier's
  choices, which the human has not decided: the directory `spec-review/` that the statistics script moves into, a
  project of the eval's own for the sandbox, the judge and its model, the confirmation on a terminal, the 20 cases and
  the limits. The status is `draft`
- 2026-12-16T19:13:32Z [human] cancelled the unit: The eval of the spec-reviewer moves to the private repository
  agentrite-evals, which keeps its answer keys unpublished and holds the evals of the other roles too. Nothing of it is
  built in this repository, and spec-review-stats.mjs stays where it is. The status is `cancelled`

## Amendments
