---
kind: bug
status: implemented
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
- 2026-12-13T21:22:34Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master`, on the human's request to
  settle the findings of the spec review, accepted all four and reworded `spec.md`. `F1`: the steps to reproduce say how
  to run them outside a session of a harness and inside one. `F2`: the decision on R1 says why an empty home settles it
  for a home that holds a trace. `F3`: the Context gives the share of the usage as reported and not checked. `F4`: the
  spec names the test and no longer its file's path. No requirement changed in what it asks. The human has not decided
  BTR1. The spec went from 758 to 857 words. The status stays `draft`
- 2026-12-13T21:23:35Z [human] approved the spec. The status is `approved`
- 2026-12-13T21:24:49Z [Claude Code, anthropic/claude-opus-5-5] as the planner, found that the fix needs no plan: it is
  a regression test of its own file under `tests/`, committed first and failing, and then a home for the one test in
  `tests/agentrite-extensions.test.mjs`. It changes no document, snapshot or contract. Checked against the tree at
  `02bfb9f9`, where that file run alone with an empty home wrote the one line of the root cause. The regression test
  starts `node --test` on that file, so it removes `NODE_TEST_CONTEXT` from the environment, as
  `tests/sandbox-git-environment.test.mjs` does, and it gives the run the session of exactly one harness, also when it
  is itself run inside a session, since `log` writes no line with two and the test would then pass without checking
  anything. The status stays `approved`
- 2026-12-13T21:25:21Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work. The status is
  `in-progress`
- 2026-12-13T21:28:54Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, gave the test of the root cause a
  home of its own in `d78eca21`, after its regression test `tests/session-trace-isolation.test.mjs` in `9cca8514`. On
  the tree of `9cca8514` that test failed, reporting that a test wrote to the trace, also with `JUNIE_TMPDIR` and
  `OPENCODE_SESSION_ID` set beside the session of Claude Code. With the fix, it and the tests of the extensions pass, 47
  of 47. On `d78eca21` in the sandbox, `npm test` with an empty home and the session of Claude Code reported 3185
  passed, 0 failed and 38 skipped, 36 of them for want of Docker, and left that home empty, and `npm run check-changes`
  reported nothing. The tests that need Docker were not run. The status stays `in-progress`
- 2026-12-13T21:33:07Z [Junie, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `488f447d` for merging, as a
  full review. Returned `S1`. The findings are in
  `.reviews/0171-a-test-that-writes-to-the-developers-trace/review-2026-12-13T213255Z-openai-gpt-6.2-sol.md`. The full
  suite passed with 38 skips; the Docker-dependent tests did not run.
- 2026-12-13T21:33:38Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at `488f447d` for merging in
  full. Returned `S1`. The findings are in
  `.reviews/0171-a-test-that-writes-to-the-developers-trace/review-2026-12-13T213306Z-openai-gpt-6.3-astra.md`. Could
  not run the Docker tests or verify the historical trace counts or reported usage allocation.
- 2026-12-13T21:33:51Z [Antigravity CLI, google/gemini-4-neon-high] as the reviewer, reviewed the unit at `488f447d` for
  merging as a full review. Returned no findings. The findings are in
  `.reviews/0171-a-test-that-writes-to-the-developers-trace/review-2026-12-13T213334Z-google-gemini-4-neon-high.md`. Did
  not verify the 36 Docker-dependent tests of `npm test`, which the sandbox skips for lack of Docker
- 2026-12-13T21:34:06Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at `488f447d` for
  merging as a full review. Returned `C1`. The findings are in
  `.reviews/0171-a-test-that-writes-to-the-developers-trace/review-2026-12-13T213342Z-anthropic-claude-fable-5-2.md`.
  Did not verify the tests that need Docker, which this host skips, and judged by reading the code, not by watching the
  files opened, that the regression test reads nothing in the home of the developer who runs it
- 2026-12-13T21:34:41Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `488f447d` into one. Returned `S1` and `C1`. Blocking findings: `S1`, `C1`. The merged review is
  `.reviews/0171-a-test-that-writes-to-the-developers-trace/merged-2026-12-13T213441Z-anthropic-claude-sonnet-5-5.md`,
  of the source reviews `review-2026-12-13T213255Z-openai-gpt-6.2-sol.md`,
  `review-2026-12-13T213306Z-openai-gpt-6.3-astra.md`, `review-2026-12-13T213334Z-google-gemini-4-neon-high.md` and
  `review-2026-12-13T213342Z-anthropic-claude-fable-5-2.md`. None was left out
- 2026-12-13T21:38:49Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted `S1`, as the definition
  of the orchestrator accepts from round 2, and fixed it in `da728156`: the regression test runs the tests of the
  extensions with `PATH`, `HOME`, `GIT_CONFIG_NOSYSTEM` and the marker session alone. With `GIT_CONFIG_SYSTEM` naming a
  file in a stand-in home, which sends the trace of git beside it, the run on `3111c0e4` wrote 42 events there and the
  run of the fix wrote none. The regression test on a copy of `da728156`, with the tests of the extensions as in
  `9cca8514`, still failed, reporting that a test wrote to the trace
- 2026-12-13T21:38:49Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted `C1`, as the definition
  of the orchestrator accepts from round 2, and fixed it in `3111c0e4`: both tests run test files through
  `assertTestFilesPass` of `tests/nested-test-run.mjs`
- 2026-12-13T21:38:49Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, ran the suites on `c80ac9eb`, in
  the sandbox: `npm test` with an empty home and the session of Claude Code reported 3185 passed, 0 failed and 38
  skipped, 36 of them for want of Docker, and left that home empty, and `npm run check-changes` reported nothing. The
  tests that need Docker were not run. The status stays `in-progress`
- 2026-12-13T21:43:01Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at `5325c50d` for merging as
  a delta review from `488f447d`. Returned no findings. The review is in
  `.reviews/0171-a-test-that-writes-to-the-developers-trace/review-2026-12-13T214147Z-openai-gpt-6.3-astra.md`. Could
  not verify the 36 tests that need Docker in the sandbox.
- 2026-12-13T21:43:06Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at `5325c50d` for
  merging as a delta review from `488f447d`. Returned `C2`. The findings are in
  `.reviews/0171-a-test-that-writes-to-the-developers-trace/review-2026-12-13T214247Z-anthropic-claude-fable-5-2.md`.
  Did not verify the tests that need Docker, which this host skips
- 2026-12-13T21:43:11Z [Antigravity CLI, google/gemini-4-neon-high] as the reviewer, reviewed the unit at `5325c50d` for
  merging as a delta review from `488f447d`. Verified `S1` and `C1` fixed; returned no findings. The findings are in
  `.reviews/0171-a-test-that-writes-to-the-developers-trace/review-2026-12-13T214251Z-google-gemini-4-neon-high.md`. Did
  not verify the 36 Docker-dependent tests of `npm test`, which the sandbox skips for lack of Docker
- 2026-12-13T21:43:39Z [Junie, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `5325c50d` for merging, as a
  delta review from `488f447d`. Verified the fixes for `S1` and `C1`. Returned no findings. The findings are in
  `.reviews/0171-a-test-that-writes-to-the-developers-trace/review-2026-12-13T214326Z-openai-gpt-6.2-sol.md`. The full
  suite passed with 38 skips; the Docker-dependent tests did not run.
- 2026-12-13T21:44:01Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `5325c50d` into one. Returned `C2`, with `S1` and `C1` corrected. Blocking findings: none. The merged review is
  `.reviews/0171-a-test-that-writes-to-the-developers-trace/merged-2026-12-13T214401Z-anthropic-claude-sonnet-5-5.md`,
  of the source reviews `review-2026-12-13T214147Z-openai-gpt-6.3-astra.md`,
  `review-2026-12-13T214247Z-anthropic-claude-fable-5-2.md`, `review-2026-12-13T214251Z-google-gemini-4-neon-high.md`
  and `review-2026-12-13T214326Z-openai-gpt-6.2-sol.md`. None was left out
- 2026-12-13T21:45:56Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted `C2`, as the definition
  of the orchestrator accepts from round 2, and fixed it in `c30d96f8`: the regression test makes the home of the nested
  run before it. On a copy of `c30d96f8`, with the tests of the extensions as in `9cca8514`, it still failed, reporting
  that a test wrote to the trace. On `c30d96f8` in the sandbox, `npm test` with an empty home and the session of Claude
  Code reported 3185 passed, 0 failed and 38 skipped, 36 of them for want of Docker, and left that home empty, and
  `npm run check-changes` reported nothing. The tests that need Docker were not run. The status stays `in-progress`
- 2026-12-13T21:50:00Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at `6d2be807` for
  merging as a delta review from `5325c50d`. Returned no findings. The review is in
  `.reviews/0171-a-test-that-writes-to-the-developers-trace/review-2026-12-13T214951Z-anthropic-claude-fable-5-2.md`.
  Did not verify the tests that need Docker, which this host skips
- 2026-12-13T21:50:16Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at `6d2be807` for merging as
  a delta review from `5325c50d`. Verified the fix for `C2`. Returned no findings. The review is in
  `.reviews/0171-a-test-that-writes-to-the-developers-trace/review-2026-12-13T214957Z-openai-gpt-6.3-astra.md`. Could
  not verify the 36 tests that need Docker in the sandbox.
- 2026-12-13T21:50:33Z [Antigravity CLI, google/gemini-4-neon-high] as the reviewer, reviewed the unit at `6d2be807` for
  merging as a delta review from `5325c50d`. Verified `C2` fixed; returned no findings. The findings are in
  `.reviews/0171-a-test-that-writes-to-the-developers-trace/review-2026-12-13T215015Z-google-gemini-4-neon-high.md`. Did
  not verify the 36 Docker-dependent tests of `npm test`, which the sandbox skips for lack of Docker
- 2026-12-13T21:51:43Z [Junie, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `6d2be807` for merging, as a
  delta review from `5325c50d`. Verified the fix for `C2`. Returned no findings. The findings are in
  `.reviews/0171-a-test-that-writes-to-the-developers-trace/review-2026-12-13T215133Z-openai-gpt-6.2-sol.md`. The full
  suite passed with 38 skips; the Docker-dependent tests did not run.
- 2026-12-13T21:52:04Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `6d2be807` into one. Returned no findings, with `C2` corrected. Blocking findings: none. The merged review is
  `.reviews/0171-a-test-that-writes-to-the-developers-trace/merged-2026-12-13T215204Z-anthropic-claude-sonnet-5-5.md`,
  of the source reviews `review-2026-12-13T214951Z-anthropic-claude-fable-5-2.md`,
  `review-2026-12-13T214957Z-openai-gpt-6.3-astra.md`, `review-2026-12-13T215015Z-google-gemini-4-neon-high.md` and
  `review-2026-12-13T215133Z-openai-gpt-6.2-sol.md`. None was left out
- 2026-12-13T22:00:04Z [human] set the unit to implemented, on the review at `6d2be807`. The status is `implemented`

## Amendments
