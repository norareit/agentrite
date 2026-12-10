---
kind: feature
status: draft
timestamp: 2026-12-10T12:43:33Z
---

# 0150 The context the kit takes at start-up

## Log

- 2026-12-10T12:44:57Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on the human's request to see at every
  release how much context the kit takes at start-up, per role, without blocking a developer who has no
  harness-telemetry, as decided with the human: the start-up per role and harness counted from the files, the observed
  first-call input and reads from harness-telemetry where it is installed, each read counted once, and a JSON command of
  harness-telemetry as the contract. Made it a feature, since the work needs decisions. Read how the harness modules
  describe the files a harness loads, the role wrappers, step 3 of `RELEASING.md` and the measurement logged in 0121.
  Wrote `spec.md`. The counterpart is harness-telemetry's unit 0012. The status is `draft`
- 2026-12-10T13:16:41Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on the human's decision on
  harness-telemetry's unit 0012, revised `spec.md`: the contract holds the runs of every harness and `reads_recorded`,
  the observed data shows runs and first calls of every harness and reads only where they are recorded. The status stays
  `draft`
- 2026-12-10T13:30:04Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, Reviewed `spec.md` and `record.md` at
  `ccc02f2f` as a full review. Returned `F1`, `F2`, `F3`, `F4`, `F5`, `F6` and `F7`. The findings are in
  `.reviews/0150-the-context-the-kit-takes-at-start-up/spec-review-2026-12-10T132911Z-openai-gpt-6.2-sol.md`. Could not
  verify live telemetry JSON, first-call payloads in the harnesses or the original discussion beyond the record.
