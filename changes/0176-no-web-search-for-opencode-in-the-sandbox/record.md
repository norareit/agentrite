---
kind: bug
status: implemented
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
- 2026-12-14T14:00:12Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, settled the findings of the spec
  review, on the human's request to process them. F1: confirmed, and settled as a limitation. The setting holds against
  a provider that the home's or the project's configuration chooses from OpenCode 2.0.29 on and not with 2.0.28, so R1
  and R4 name that release. Raising the lowest version the sandbox takes is rejected in the spec. The human decides on
  this with the approval. F2: fixed, the steps to reproduce now say that no provider is chosen. Tried with the stand-in
  for the model on 2.0.28 to 2.0.32, 2.1.4, 2.2.7, 2.3.2, 2.4.0, 2.4.2 and 2.5.1. Below 2.0.28 the stand-in did not
  load, so 2.0.0 rests on the review. The spec holds 1090 words. The status stays `draft`
- 2026-12-14T14:02:19Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `d91103035c6b4dc2094100152e248e26fad0e860` as a delta from `732420c55d892a877fd5412916756936bffcd4f7`. Findings F1 and
  F3 are in
  `.reviews/0176-no-web-search-for-opencode-in-the-sandbox/spec-review-2026-12-14T140203Z-openai-gpt-6-2-sol.md`. Did
  not verify interactive session behavior
- 2026-12-14T14:06:08Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, settled the findings of the delta spec
  review, on the human's request. F1: fixed, the expected behavior and R4 now say what holds below OpenCode 2.0.29. F3:
  not taken as written, since a provider in the home's configuration alone did bring web search back with 2.0.28 in 19
  further runs, with other homes, projects and users. The spec now gives both observations, and the limitation says that
  such a provider can bring it back. What is to be built does not depend on it. The spec holds 1153 words. The status
  stays `draft`
- 2026-12-14T14:06:23Z [human] approved the spec. The status is `approved`
- 2026-12-14T14:13:52Z [Claude Code, anthropic/claude-opus-5-5] as the planner, wrote `plan.md`. The specifier had taken
  the fix for a single step that needs no plan. With the regression test, the assertions that change, the two documents
  and the check with a stand-in for the model it is several, so it has one. Tried on the branch with OpenCode 2.4.5 in
  the sandbox, with a stand-in for the model: without the setting a headless run ends with 1 and the error of the spec,
  and with it ends with 0, and `websearch` is offered neither in the headless run nor in a session. The status stays
  `approved`
- 2026-12-14T14:19:09Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work. The status is
  `in-progress`
- 2026-12-14T14:19:09Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, tests first, at `360aac02`: the
  new `tests/opencode-configuration.test.mjs` and the three cases with `websearch: false` in the expected configuration
  failed on the configuration as it was, in those five tests and nowhere else of
  `tests/opencode-configuration.test.mjs`, `tests/sandbox-wrapper.test.mjs` and `tests/agentrite-sandbox.test.mjs`
  (OpenCode-named tests). The key and the comment are in `a399bb1b`, the documents in `a01266f1`. `npm test` on the tree
  with the key and before the documents: 3193 passed, 0 failed, 38 skipped
- 2026-12-14T14:19:09Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, checked in this sandbox with
  OpenCode 2.4.5 and a stand-in for the model, `OPENCODE_CONFIG` giving the kit's file with the local-provider shape of
  `opencodeConfiguration`. Headless: with the key taken out, `websearch` is offered, the run prints the answer and ends
  with 1 and `Cancelled a request for input this run cannot answer: Web Search`. With the key, no request offers
  `websearch`, the model is told there is no such tool, the answer is printed and the run ends with 0. Session under
  `script` with the key: no request offers `websearch`. Not verified: the setting above a provider that a project
  chooses, which rests on the runs of the spec, and OpenCode below 2.0.29
- 2026-12-14T14:23:46Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `bba55249151b649dae1e92b0f230a3a88b0bf0b2` as a full review. Returned `C1`. Blocking findings: none. The findings are
  in `.reviews/0176-no-web-search-for-opencode-in-the-sandbox/review-2026-12-14T142316Z-openai-gpt-6-2-sol.md`.
  `npm test` passed with 3193 passed, 0 failed and 38 skipped. Did not verify older OpenCode releases or a fresh Docker
  sandbox.
- 2026-12-14T14:24:08Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted `C1` by the definition of
  the orchestrator, and fixed it: the comment of `tests/opencode-configuration.test.mjs` now says the key keeps web
  search off from OpenCode 2.0.29 on and that the test guards the key alone. The new test file passes, 2 of 2, on the
  commit that fixes it. The full suite was not rerun, since only a comment changed
- 2026-12-14T14:26:13Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `24d781dabe4c3ed9f2ae48d7da5a775eb95ada70` as a delta review from `bba55249151b649dae1e92b0f230a3a88b0bf0b2`. Returned
  no findings. Blocking findings: none. The findings are in
  `.reviews/0176-no-web-search-for-opencode-in-the-sandbox/review-2026-12-14T142556Z-openai-gpt-6-2-sol.md`. `npm test`
  passed with 3193 passed, 0 failed and 38 skipped. Did not rerun the standalone OpenCode checks because no behavior
  changed.
- 2026-12-14T15:35:28Z [human] set the unit to implemented, on the review at `24d781dabe4c3ed9f2ae48d7da5a775eb95ada70`.
  The status is `implemented`

## Amendments
