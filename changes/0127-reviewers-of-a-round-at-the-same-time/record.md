---
kind: feature
status: draft
timestamp: 2026-12-02T12:36:53Z
---

# 0127 Reviewers of a round at the same time

## Log

- 2026-12-02T12:36:53Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master` at `beaa376`, on the
  human's request to take item 1 of "Beyond the request" of 0125 as a unit of its own. Made it a feature, since the
  work needs decisions. Read "The definition", "The outcome of a step", "How a run ends" and "What .orchestrator
  holds" of `ORCHESTRATOR.md`, how `SANDBOX.md` mounts `.reviews` in a unit run, and how the orchestrator keeps a
  session, by role and harness. Wrote `spec.md`. The status is `draft`
- 2026-12-02T12:41:57Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master` at `f468e69`, revised
  `spec.md` on the human's decision that 0125 keeps a session by role, harness and model. Removed the requirement and
  the decision that kept the sessions of a group by the step's place in it, numbered the requirements after it one
  lower, and said in the context that 0125 keeps the sessions apart. The status stays `draft`
- 2026-12-02T16:33:24Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master` at `e3c4811`, revised
  `spec.md` to follow 0125, whose R14 now refuses `stopWhen` on a reviewer step whose review the merger merges, and
  whose R13 now tells the reviewer steps directly before a merger. R2 names the refusal of `stopWhen` in a group, R3
  follows the wording of R13, and R7 no longer judges a step of a group by its `stopWhen`. The status stays `draft`

## Amendments
