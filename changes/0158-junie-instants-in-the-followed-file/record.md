---
kind: bug
status: implemented
timestamp: 2026-12-11T15:31:14Z
---

# 0158 Junie's instants in the followed file

## Log

- 2026-12-11T15:31:42Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on the human's request, wrote the spec
  of a bug: the follower of Junie gives no event the instant Junie prints for it, and a step that continues a session
  takes the session's earlier tasks as its own events. The status is `draft`
- 2026-12-11T21:08:26Z [human] approved the spec. The status is `approved`
- 2026-12-11T21:16:33Z [Claude Code, anthropic/claude-opus-5-5] as the planner, wrote the plan. A resumed run of Junie
  26.12.1, build 4289.3, showed that it reprints the session's earlier tasks with the instant of the reprint, each
  ending in a TASK RESULT step or a line that the task was interrupted, so the follower of a step that continues a
  session skips as many tasks as Junie's tasks.json of the session lists
- 2026-12-11T21:17:01Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work. The status is
  `in-progress`
- 2026-12-11T21:25:51Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, built the fix. At the commit of
  the tests, `npm test` failed in the new tests and in every existing test that follows a line, since the tests call the
  new member `headless.follower` the plan renames, and not in the new tests alone as the plan expected. The followed
  file writes each instant as a UTC time to the second, so the end-to-end test uses instants of whole seconds.
  `npm test` reports 2921 tests, 2884 pass, 0 fail on the final tree, and `grep -rn 'headless\.follow\b' scripts tests`
  finds nothing. The end-to-end test and the unit tests were run against a faked Junie and a fake `tasks.json`, not a
  real Junie
- 2026-12-11T21:30:12Z [Codex, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `2a449ca4` for merging in full.
  Returned `P1`, `C1` and `C2`. The findings are in
  `.reviews/0158-junie-instants-in-the-followed-file/review-2026-12-11T213012Z-openai-gpt-6.2-sol.md`. The suite and the
  change check passed. The Junie stream was verified with a fixture.
- 2026-12-11T21:30:31Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `2a449ca4` for merging in
  full. Returned `P1` and `C1`. The findings are in
  `.reviews/0158-junie-instants-in-the-followed-file/review-2026-12-11T212956Z-openai-gpt-6.2-sol.md`. Did not verify
  the protocol with live Junie or rerun the full suite at earlier commit points
- 2026-12-11T21:31:21Z [Antigravity CLI, google/gemini-4-neon-high] as the reviewer, reviewed the unit at `2a449ca4` for
  merging as a full review. Returned `P1`, `P2`, `C1` and `C2`. The findings are in
  `.reviews/0158-junie-instants-in-the-followed-file/review-2026-12-11T213047Z-google-gemini-4-neon-high.md`. Did not
  verify live Junie sessions (tests run against a faked junie and fake tasks.json) or the 37 Docker-dependent tests of
  `npm test`, which the sandbox skips for lack of Docker
- 2026-12-11T21:34:31Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at `2a449ca4` for
  merging as a full review. Returned `P1`, `P2`, `C1` and `C2`, and a note on a test changed with the fix. The findings
  are in `.reviews/0158-junie-instants-in-the-followed-file/review-2026-12-11T213423Z-anthropic-claude-fable-5-2.md`.
  Did not verify Junie on the host outside the sandbox, nor a resumed session whose earlier task ended in another way
  than finished or interrupted
- 2026-12-11T21:37:31Z [Junie, google/gemini-4-neon] as the reviewer, reviewed the unit at `2a449ca4` for merging as a
  full review. Returned `P1`, `P2`, `C1` and `C2`. The findings are in
  `.reviews/0158-junie-instants-in-the-followed-file/review-2026-12-11T213658Z-google-gemini-4-neon.md`. Did not verify
  against a real Junie CLI and a real `tasks.json`, or run the 37 Docker-dependent tests skipped in the sandbox
- 2026-12-11T21:38:44Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `2a449ca4` into one. Returned `P1`, `P2`, `P3`, `C1`, `C2`, `C3` and `C4`. Blocking findings: `C1`, `C2`. The
  merged review is
  `.reviews/0158-junie-instants-in-the-followed-file/merged-2026-12-11T213827Z-anthropic-claude-sonnet-5-5.md`, of the
  source reviews `review-2026-12-11T212956Z-openai-gpt-6.2-sol.md`, `review-2026-12-11T213012Z-openai-gpt-6.2-sol.md`,
  `review-2026-12-11T213047Z-google-gemini-4-neon-high.md`, `review-2026-12-11T213423Z-anthropic-claude-fable-5-2.md`
  and `review-2026-12-11T213658Z-google-gemini-4-neon.md`. No source review was left out
- 2026-12-11T21:42:17Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted by the definition of the
  orchestrator the findings `P1`, `P2`, `P3`, `C1`, `C2` and `C3` of the merged review of `2a449ca4`, and applied them.
  `P1`: at the tests-only commit `03e18348` the existing follow tests failed too, as they call the renamed member, so
  the plan's expectation that only the new tests fail did not hold, and the correct statement is this one. `P2`: the own
  `TASK RESULT` line of the fixture has no `output`, as Junie prints it, and the test expects four events. `P3`: the
  orchestrate tests use a local `followed` helper. `C1`: no line of the changed files is over 120 characters. `C2`: the
  test of a count too high uses four entries, and removing the `result` fallback of `junieFollower` now fails it. `C3`:
  `ORCHESTRATOR.md` says the own-steps-alone rule holds when Junie's list of the session's tasks can be read. `npm test`
  reports 2921 tests, 2884 pass, 0 fail
- 2026-12-11T21:42:17Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, proposed to decline `C4`: a
  `timestamp` beyond the range of a date is outside the usage the spec states, since Junie prints milliseconds since the
  epoch, and guarding it would add a check past the boundary for a case that has not come
- 2026-12-11T21:45:28Z [human] decided the proposed decline of `C4`: declined
- 2026-12-11T21:49:18Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `bbb6672f` for merging as a
  delta review from `2a449ca4`. Returned `P1`, `P3` and `P4`. The findings are in
  `.reviews/0158-junie-instants-in-the-followed-file/review-2026-12-11T214727Z-openai-gpt-6.2-sol.md`. The suite and
  change check passed. Did not verify against live Junie or rerun the full suite at earlier commit points
- 2026-12-11T21:49:30Z [Antigravity CLI, google/gemini-4-neon-high] as the reviewer, reviewed the unit at `bbb6672f` for
  merging as a delta review from `2a449ca4`. Returned `P3`. The findings are in
  `.reviews/0158-junie-instants-in-the-followed-file/review-2026-12-11T214915Z-google-gemini-4-neon-high.md`. Did not
  verify live Junie sessions (tests run against a faked junie and fake tasks.json) or the 37 Docker-dependent tests of
  `npm test`, which the sandbox skips for lack of Docker
- 2026-12-11T21:49:31Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at `bbb6672f` for
  merging as a delta review from `2a449ca4`. Returned `P1` again. The findings are in
  `.reviews/0158-junie-instants-in-the-followed-file/review-2026-12-11T214931Z-anthropic-claude-fable-5-2.md`. Did not
  verify whether the entry of the decision on `C4` was given by the human
- 2026-12-11T21:49:36Z [Codex, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `bbb6672f` for merging as a
  delta review from `2a449ca4`. Returned `P1`, `P3` and `P4`. The findings are in
  `.reviews/0158-junie-instants-in-the-followed-file/review-2026-12-11T214936Z-openai-gpt-6.2-sol.md`. The suite and the
  change check passed. The Junie stream was verified with fixtures.
- 2026-12-11T21:51:16Z [Junie, google/gemini-4-neon] as the reviewer, reviewed the unit at `bbb6672f` for merging as a
  delta review from `2a449ca4`. Returned `P1` and `P3`. The findings are in
  `.reviews/0158-junie-instants-in-the-followed-file/review-2026-12-11T215035Z-google-gemini-4-neon.md`. Did not verify
  against a real Junie CLI and a real `tasks.json`, or run the 37 Docker-dependent tests skipped in the sandbox
- 2026-12-11T21:51:59Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `bbb6672f` into one. Returned `P1`, `P3` and `P4`. Blocking findings: none. The merged review is
  `.reviews/0158-junie-instants-in-the-followed-file/merged-2026-12-11T215155Z-anthropic-claude-sonnet-5-5.md`, of the
  source reviews `review-2026-12-11T214727Z-openai-gpt-6.2-sol.md`,
  `review-2026-12-11T214915Z-google-gemini-4-neon-high.md`, `review-2026-12-11T214931Z-anthropic-claude-fable-5-2.md`,
  `review-2026-12-11T214936Z-openai-gpt-6.2-sol.md` and `review-2026-12-11T215035Z-google-gemini-4-neon.md`. No source
  review was left out
- 2026-12-11T21:53:48Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted by the definition of the
  orchestrator the findings `P1`, `P3` and `P4` of the merged review of round 2, and applied them. `P1`: the checked
  task and verification line of `plan.md` now say that the existing tests that call the renamed member fail at the
  tests-only commit too. `P3`: the `followed` helper stands above the printer test, which uses it. `P4`: the plan
  describes the four-entry history of the fallback test and the stream of the fixture as it is. `npm test` reports 2921
  tests, 2884 pass, 0 fail
- 2026-12-11T21:57:43Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `4b37a926` for merging as a
  delta review from `bbb6672f`. Returned no findings. The review is in
  `.reviews/0158-junie-instants-in-the-followed-file/review-2026-12-11T215438Z-openai-gpt-6.2-sol.md`. The suite and
  change check passed. Did not verify against live Junie or rerun the full suite at earlier commit points
- 2026-12-11T21:57:49Z [Antigravity CLI, google/gemini-4-neon-high] as the reviewer, reviewed the unit at `4b37a926` for
  merging as a delta review from `bbb6672f`. Returned no findings. The findings are in
  `.reviews/0158-junie-instants-in-the-followed-file/review-2026-12-11T215737Z-google-gemini-4-neon-high.md`. Did not
  verify live Junie sessions (tests run against a faked junie and fake tasks.json) or the 37 Docker-dependent tests of
  `npm test`, which the sandbox skips for lack of Docker
- 2026-12-11T21:57:49Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at `4b37a926` for
  merging as a delta review from `bbb6672f`. Returned no finding. The findings are in
  `.reviews/0158-junie-instants-in-the-followed-file/review-2026-12-11T215749Z-anthropic-claude-fable-5-2.md`. Did not
  verify Junie on the host outside the sandbox
- 2026-12-11T21:57:53Z [Codex, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `4b37a926` for merging as a
  delta review from `bbb6672f`. Returned no findings. The review is in
  `.reviews/0158-junie-instants-in-the-followed-file/review-2026-12-11T215753Z-openai-gpt-6.2-sol.md`. The suite and the
  change check passed. The Junie stream was verified with fixtures.
- 2026-12-11T21:58:19Z [Junie, google/gemini-4-neon] as the reviewer, reviewed the unit at `4b37a926` for merging as a
  delta review from `bbb6672f`. Returned no findings (`P1`, `P3` and `P4` are corrected). The review is in
  `.reviews/0158-junie-instants-in-the-followed-file/review-2026-12-11T215755Z-google-gemini-4-neon.md`. Did not verify
  against a real Junie CLI and a real `tasks.json`, or run the 37 Docker-dependent tests skipped in the sandbox
- 2026-12-11T21:58:43Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `4b37a926` into one. Returned no findings. Blocking findings: none. The merged review is
  `.reviews/0158-junie-instants-in-the-followed-file/merged-2026-12-11T215843Z-anthropic-claude-sonnet-5-5.md`, of the
  source reviews `review-2026-12-11T215438Z-openai-gpt-6.2-sol.md`,
  `review-2026-12-11T215737Z-google-gemini-4-neon-high.md`, `review-2026-12-11T215749Z-anthropic-claude-fable-5-2.md`,
  `review-2026-12-11T215753Z-openai-gpt-6.2-sol.md` and `review-2026-12-11T215755Z-google-gemini-4-neon.md`. No source
  review was left out
- 2026-12-11T22:02:59Z [human] set the unit to implemented, on the review at `4b37a926`. The status is `implemented`

## Amendments
