---
kind: bug
status: draft
timestamp: 2026-12-13T21:14:52Z
---

# 0171 A test that writes to the developer's trace

## Log

- 2026-12-13T21:14:52Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master`, on the human's request,
  with what a session of harness-telemetry had noticed, wrote `spec.md`. Verified the cause by running the suspected
  test alone and then `npm test`, each with an empty home and a marker session id: each wrote one line, from that test,
  and no other test wrote one. The developer's trace held 12 such lines of 27, where the notice said 14. The share of a
  session's usage that the lines took was not checked. The specifier's choice, which the human has not decided: the
  regression test covers the one test file and not the whole suite, with BTR1 for the rest. The fix is a single step and
  needs no `plan.md`. The spec holds 758 words. The status is `draft`
- 2026-12-13T21:21:34Z [Codex, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` in full at
  `d671ffc2`. Returned `F1`, `F2`, `F3` and `F4`. The findings are in
  `.reviews/0171-a-test-that-writes-to-the-developers-trace/spec-review-2026-12-13T212120Z-openai-gpt-6.3-astra.md`.
  Could not verify the original request, the notice or the allocation of usage. Ran the tests on the host only

## Amendments
