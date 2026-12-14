---
kind: bug
status: draft
timestamp: 2026-12-14T13:47:35Z
---

# 0176 No web search for OpenCode in the sandbox

## Log

- 2026-12-14T13:47:55Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, wrote `spec.md` on the human's
  request, from what a session of another project had found. Verified the cause and the fix in a container without a
  network, with OpenCode 2.4.5 and 2.5.1 and a stand-in for the model, and the three stopped runs in their
  `.orchestrator` directories. A session of OpenCode was not tried. The request held a second unit, to turn web search
  on again once OpenCode has a fix. The human leaned to turning it off for good instead, so the spec says that and the
  second unit is not written, which the approval of the spec settles. The fix is a single step and needs no `plan.md`.
  The spec holds 982 words. The status is `draft`
- 2026-12-14T13:49:10Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, took BTR1 into the requirements as R5,
  on the human's decision. The spec holds 967 words. The status stays `draft`
- 2026-12-14T13:53:24Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, reviewed `spec.md` and `record.md` fully at
  `732420c55d892a877fd5412916756936bffcd4f7`. Findings F1 and F2 are in
  `.reviews/0176-no-web-search-for-opencode-in-the-sandbox/spec-review-2026-12-14T135249Z-openai-gpt-6-2-sol.md`. Did
  not verify interactive session behavior

## Amendments
