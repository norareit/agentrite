---
kind: bug
status: implemented
timestamp: 2026-12-08T14:08:46Z
---

# 0143 `runs` reads the files of a run through symbolic links

## Log

- 2026-12-08T14:08:52Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, wrote the spec, and left the status at
  `draft` for the human to approve
- 2026-12-08T17:17:21Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, added R5 on the human's decision: a
  name of a file of a run that `runs` makes from the run's own files, as the followed file's from a role in
  `definition.json`, is taken only when it names a file directly in the run's directory. The implementer of unit 0142
  found it, which keeps the other files of a step so. The requirements after it are renumbered
- 2026-12-08T21:08:18Z [human] approved the spec. The status is `approved`
- 2026-12-08T21:10:37Z [Claude Code, anthropic/claude-opus-5-5] as the planner, wrote the plan against the tree at
  0e649bdf. The resume's own readers are left as they are, since the spec asks nothing of the resume
- 2026-12-08T21:11:37Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work. The status is
  `in-progress`
- 2026-12-08T21:11:37Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, added to the plan the handling of
  a socket, whose open fails rather than giving a descriptor, so the planned opener would not have met R2 and R3 for
  one, with its tests. Also added end-to-end cases for a link at `definition.json`, an outcome file, `response.md` and
  `error.txt`, which R7 asks for
- 2026-12-08T21:14:16Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, saw the regression tests fail
  without the fix on e13fbe8d: the whole suite, with the test of a named pipe at `state.json` skipped, reported 2705
  tests, 2653 passed, 37 skipped and 15 failed, the 15 being tests added or changed by this unit. That test, run alone
  under `timeout 20`, did not return and was stopped. The tests of a named pipe and of a socket at `heartbeat` passed
  there, since the old code read neither
- 2026-12-08T21:15:49Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, built the fix in 51029bbe and
  described it in `COMMANDS.md` in ae289fef. `node --test tests/*.test.mjs`, the suite `npm test` runs, end-to-end tests
  among it, reported on the tree of ae289fef 2706 tests, 2669 passed, 37 skipped and none failed. By hand, with the
  working tree's `scripts/agentrite.mjs` run by `node` in a scratch directory, the steps to reproduce of the spec listed
  the run as `faulty` naming `state.json`, also with `secret-token=abc123` in the linked file, whose text the output did
  not hold, and a run with a named pipe at `heartbeat` was listed as `stale` at once. The tests ran on Linux only, not
  on macOS
- 2026-12-08T21:15:49Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, noticed, from the code and without
  reproducing it, that the readers of a resume open a file of a run without `O_NONBLOCK`, so a named pipe at
  `state.json`, `definition.json` or `heartbeat` would make a resume wait for a writer. This unit leaves them as they
  are, since its spec asks nothing of the resume
- 2026-12-08T21:19:15Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `1edf45fa` for merging as a
  full review. Returned `S1`, `C1` and `C2`. The findings are in
  `.reviews/0143-runs-follows-symbolic-links/review-2026-12-08T211849Z-openai-gpt-6.2-sol.md`. Did not rerun the pre-fix
  suite or check macOS
- 2026-12-08T21:24:45Z [Junie, google/gemini-4-neon] as the reviewer, reviewed the unit at `1edf45fa` for merging as a
  full review. Returned no findings. The findings are in
  `.reviews/0143-runs-follows-symbolic-links/review-2026-12-08T212418Z-google-gemini-4-neon.md`. Did not verify the 37
  skipped tests in the sandbox or behavior on macOS
- 2026-12-08T21:25:28Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `1edf45fa` into one. Returned `S1`, `C1` and `C2`. Blocking findings: `S1`. The merged review is
  `.reviews/0143-runs-follows-symbolic-links/merged-2026-12-08T212527Z-anthropic-claude-sonnet-5-5.md`, of the source
  reviews `review-2026-12-08T211849Z-openai-gpt-6.2-sol.md` and `review-2026-12-08T212418Z-google-gemini-4-neon.md`. No
  source review was left out
- 2026-12-08T21:26:05Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, took `S1`, `C1` and `C2` of the
  merged review of `1edf45fa` as accepted by the definition of the orchestrator, agreeing with each, and added their
  tasks to the plan
- 2026-12-08T21:30:09Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, fixed `S1`, accepted by the
  definition of the orchestrator: 064233c1 adds the end-to-end cases of a named pipe at `state.json` and of the role
  `a/../../shared`. Run against the code of eaae764a, which is without the fix, with the test file of 064233c1, those
  two and the case of the role `sub/shared` failed, the one of the pipe by its deadline
- 2026-12-08T21:30:09Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, fixed `C1`, accepted by the
  definition of the orchestrator: in 064233c1 every run of the command in these tests has a deadline of 30 seconds, and
  the two unit tests of a named pipe call `readRuns` in a process of their own with it. On a copy of 064233c1 with
  `O_NONBLOCK` taken out, the four tests with a named pipe in their name failed and the run ended
- 2026-12-08T21:30:09Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, fixed `C2`, accepted by the
  definition of the orchestrator: its test, in 064233c1, failed there on a descriptor left open and passes with the fix
  of c4064d8e. `node --test tests/*.test.mjs` reported on the tree of c4064d8e 2709 tests, 2672 passed, 37 skipped and
  none failed, on Linux only
- 2026-12-08T21:32:31Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `237761e9` for merging as a
  delta review from `1edf45fa`. Returned no findings. The findings are in
  `.reviews/0143-runs-follows-symbolic-links/review-2026-12-08T213211Z-openai-gpt-6.2-sol.md`. Did not check macOS or
  rerun the pre-fix cases other than the failed descriptor check
- 2026-12-08T21:34:33Z [Junie, google/gemini-4-neon] as the reviewer, reviewed the unit at `237761e9` for merging as a
  delta review from `1edf45fa`. Returned no findings. The findings are in
  `.reviews/0143-runs-follows-symbolic-links/review-2026-12-08T213353Z-google-gemini-4-neon.md`. Did not verify the 37
  skipped tests in the sandbox, the four-test `O_NONBLOCK`-removal batch, or behavior on macOS
- 2026-12-08T21:35:08Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `237761e9` into one. Returned no findings, with `S1`, `C1` and `C2` corrected. Blocking findings: none. The merged
  review is `.reviews/0143-runs-follows-symbolic-links/merged-2026-12-08T213508Z-anthropic-claude-sonnet-5-5.md`, of the
  source reviews `review-2026-12-08T213211Z-openai-gpt-6.2-sol.md` and
  `review-2026-12-08T213353Z-google-gemini-4-neon.md`. No source review was left out
- 2026-12-08T22:28:19Z [human] set the unit to implemented, on the review at `237761e9`. The status is `implemented`

## Amendments
