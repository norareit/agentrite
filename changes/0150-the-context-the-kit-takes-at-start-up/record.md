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
