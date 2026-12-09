---
kind: bug
status: implemented
timestamp: 2026-12-09T12:08:48Z
---

# 0146 `units --json` is cut off at 65536 bytes through a pipe

## Log

- 2026-12-09T12:09:09Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, wrote the spec of a bug a review of
  the Herdr mod found: units --json through a pipe stops at 65536 bytes. Reproduced with release 9.1.0 in a project of
  600 draft units, and seen whole with the branch of unit 0145 at 5f2f81b9. A unit of its own, as the developer asked,
  that adds a regression test for units to the fix of 0145. Status left at draft for the human's approval
- 2026-12-09T12:13:37Z [human] approved the spec. The status is `approved`
- 2026-12-09T12:14:25Z [Claude Code, anthropic/claude-opus-5-5] as the planner, judged the work against the tree: the
  fix of unit 0145 is in it, and what is left is one regression test of units --limit 0 --json through a slow pipe in
  tests/agentrite-units.test.mjs, beside the test of 0145 for runs, with no change to code or documents. The fix needs
  no plan
- 2026-12-09T12:16:14Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work. The status is
  `in-progress`
- 2026-12-09T12:16:17Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, added the regression test of units
  --limit 0 --json through a slow pipe to tests/agentrite-units.test.mjs, with 600 draft units and a document over
  131072 bytes, checking the size equals the file's, that it parses, lists every unit and exits 0. It failed on
  efca6577, the commit of unit 0145 before its fix, run with the test copied there, and passes on 9ea2f13c. No code or
  document changed, and the fix needs no plan
- 2026-12-09T12:16:17Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, ran npm test on 9ea2f13c: 2725
  tests, 2688 passed, 0 failed, the rest skipped
- 2026-12-09T12:19:46Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `3a44bdaf` for merging as a
  full review. Returned `S1`, `S2` and `C1` in
  `.reviews/0146-units-cut-off-through-a-pipe/review-2026-12-09T121918Z-openai-gpt-6.2-sol.md`. Independently ran the
  suite and saw the regression test fail before the fix. Verified full-pipe behavior on Linux; did not verify it on
  other platforms.
- 2026-12-09T12:22:16Z [Junie, google/gemini-4-neon] as the reviewer, reviewed the unit at `3a44bdaf` for merging as a
  full review. Returned no findings. The findings are in
  `.reviews/0146-units-cut-off-through-a-pipe/review-2026-12-09T122135Z-google-gemini-4-neon.md`. Did not verify the 37
  skipped environment-dependent tests or behavior on another operating system
- 2026-12-09T12:22:55Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `3a44bdaf` into one. Returned `S1`, `S2` and `C1`. Blocking findings: `S1`, `S2`, `C1`. The merged review is
  `.reviews/0146-units-cut-off-through-a-pipe/merged-2026-12-09T122247Z-anthropic-claude-sonnet-5-5.md`, of the source
  reviews `review-2026-12-09T121918Z-openai-gpt-6.2-sol.md` and `review-2026-12-09T122135Z-google-gemini-4-neon.md`
- 2026-12-09T12:24:52Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted `S2` by the definition of
  the orchestrator: the test now compares the numbers of the units that arrived with the 600 of the fixture, and the
  piped output with the file's byte for byte. Fixed in 0eab524e
- 2026-12-09T12:24:52Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted `C1` by the definition of
  the orchestrator: the run of a command to a file and through a slow pipe is in tests/slow-pipe.mjs, used by this test
  and by the test of runs, in a commit of its own that changes no behavior. The runs test passed on it, 102 of 102
- 2026-12-09T12:24:52Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, proposed to decline `S1`: the one
  second of the reader is the delay the test of unit 0145 for runs uses. The fixture is over 131072 bytes, so the pipe
  fills at 65536 whenever the reader starts after the first write, and a reader that starts early only drains it, which
  the fix also needs. The test failed on efca6577, before the fix of 0145, with the shared mechanism, so a delay that is
  too short is not what the test passes on. A signal of the writer would need a wrapper whose own timing is as uncertain
- 2026-12-09T12:24:52Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, ran npm test on 0eab524e: 2725
  tests, 2688 passed, 0 failed, the rest skipped. The units test failed again on efca6577 with the shared mechanism and
  the number check
- 2026-12-09T12:44:52Z [human] decided the proposed decline of `S1`: declined
- 2026-12-09T12:49:59Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `6480d0f1` for merging as a
  delta review from `3a44bdaf`. Returned no open findings. The findings are in
  `.reviews/0146-units-cut-off-through-a-pipe/review-2026-12-09T124938Z-openai-gpt-6.2-sol.md`. Independently ran the
  suite and saw the revised regression test fail before the fix. Did not verify the skipped tests or other operating
  systems.
- 2026-12-09T12:53:14Z [Junie, google/gemini-4-neon] as the reviewer, reviewed the unit at `6480d0f1` for merging as a
  delta review from `3a44bdaf`. Returned no findings. The findings are in
  `.reviews/0146-units-cut-off-through-a-pipe/review-2026-12-09T125219Z-google-gemini-4-neon.md`. Did not verify the 37
  skipped environment-dependent tests or behavior on another operating system
- 2026-12-09T12:53:46Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `6480d0f1` into one. Returned no open findings. Blocking findings: none. The merged review is
  `.reviews/0146-units-cut-off-through-a-pipe/merged-2026-12-09T125341Z-anthropic-claude-sonnet-5-5.md`, of the source
  reviews `review-2026-12-09T124938Z-openai-gpt-6.2-sol.md` and `review-2026-12-09T125219Z-google-gemini-4-neon.md`
- 2026-12-09T13:14:35Z [human] set the unit to implemented, on the review at `6480d0f1`. The status is `implemented`

## Amendments
