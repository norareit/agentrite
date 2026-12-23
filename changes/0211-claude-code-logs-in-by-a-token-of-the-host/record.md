---
kind: feature
status: implemented
timestamp: 2026-12-22T21:32:25Z
---

# Claude Code in the sandbox logs in by a token of the host

## Log

- 2026-12-22T21:33:33Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, on the human's request, wrote the
  spec and record of the feature. Checked the request's claims on the kit at `849a1563`, by reading `SANDBOX.md`,
  `container/variant-home.mjs`, `container/sandbox.sh`, `scripts/agentrite-token-file.mjs` and the modules of Claude
  Code, Junie and Copilot CLI: the copying of the saved login and the way a token of the host is read and passed are as
  the request says. Two were corrected in the spec: the sandbox holds the host's version of Claude Code unless the
  project gives one, and the kit has nothing named a scoring. Read Claude Code's page on authentication on 2026-12-22,
  and measured the access token of a saved login at 8 hours on the host with Claude Code 2.1.356, from `expiresAt` and
  the time the file was written, reading no token. Nothing was run in the sandbox and the token's file was not read. The
  spec is 3,172 words. Two decisions are proposed for the human: the token is of the machine, and the copying of the
  saved login stays as it is. The status is `draft`
- 2026-12-22T22:52:15Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, on the human's decision that the
  first version built too much for the trouble it removes, cut the spec down to giving Claude Code its token as Junie's
  is given, from 3,172 words to 1212. Left out and moved to BTR5 to BTR7: the kit's own line for a token that fails, the
  refusal to fall back on the saved login with the refusal of an empty file, and the check in the sandbox before the
  unit is built. The token is of the machine, as Junie's is, and the copying of the saved login stays as it is. BTR2 now
  names Claude Code's own error, since the line it named is left out. The status is `draft`
- 2026-12-23T13:13:57Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` in full
  at `ffda57d6455aeaea0f5c424f37c29d9608fb97d1`. Findings F1 to F3 are in
  `.reviews/0211-claude-code-logs-in-by-a-token-of-the-host/spec-review-2026-12-23T131325Z-openai-gpt-6.3-astra.md`. Had
  the recorded scope but not the original request. Could not independently verify the reported failures, the host runs
  or the eight-hour measurement on 2.1.356. Did not check live sandbox authentication, renewal, fallback, what Junie
  saves of this variable or whether a token can be revoked.
- 2026-12-23T13:15:25Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, revised the spec for the spec review
  of `ffda57d6`, on the human's request to process its findings. F1, confirmed by reading `environmentOfStart` of
  `scripts/agentrite-run.mjs`: recorded as a limitation that R2 is on what the kit writes and not on what a harness
  writes, with a sentence of it in R6 and keeping the variable from the other harnesses as BTR8. This is the specifier's
  recommendation, and the human's decision on it is still to come. F2, confirmed in `scripts/agentrite-token-file.mjs`:
  R2 now asks for Claude Code's name only where Junie's message names Junie. F3: BTR2 and BTR4 now allow for a fall back
  on the saved login, which BTR6 leaves open. The spec grew from 1,212 words to 1,458
- 2026-12-23T13:17:32Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, on the human's decision on F1, which
  takes BTR8 since it is a small change, moved it into the requirements as R7. Every start of a harness by
  `npx agentrite run`, the orchestrator's among them, goes through `environmentOfStart`, which drops the session
  variables of the other harnesses already, so R7 is one more rule there and its test. The limitation that is left is of
  a harness started by hand in the sandbox's shell. The spec is 1457 words
- 2026-12-23T13:18:51Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `341e2e27e7abdb2dfefb8451fd50e6a7aabb312a` as a delta from `ffda57d6455aeaea0f5c424f37c29d9608fb97d1`. Verification of
  F1 to F3 and finding F4 are in
  `.reviews/0211-claude-code-logs-in-by-a-token-of-the-host/spec-review-2026-12-23T131834Z-openai-gpt-6.3-astra.md`.
  Could not verify whether Junie saves this variable in its session files.
- 2026-12-23T13:19:28Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, on the human's request to process the
  delta spec review of `341e2e27`, accepted F4: the limitation on R2 no longer says by which means R7 is built, which is
  the plan's. The spec is 1438 words
- 2026-12-23T13:24:14Z [human] approved the spec. The status is `approved`
- 2026-12-23T13:27:25Z [Claude Code, anthropic/claude-opus-5-6] as the planner, wrote `plan.md` against the tree at
  `fdc726c5`. Every requirement has a task and every task a requirement. The variable of the token goes into a new
  member of the contract of a harness, `start.ownVariables`, and not into `session.variables`, whose names the test of
  C32 asks the section of `agentrite log` to hold. The status stays `approved`
- 2026-12-23T13:27:39Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, began the work from the plan. The
  status is `in-progress`
- 2026-12-23T13:30:16Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, added to the plan
  `tests/sandbox-wrapper-start.test.mjs`, whose run written out in full now holds the token's variable
- 2026-12-23T13:33:17Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, built every task of the plan. On
  `efd501c8`, `npm test` passed with 3,543 tests, none failed and 41 skipped, and `npm run check-changes` passed. The
  tests of the token, of `start.ownVariables` and of the environment of a start were seen to fail before the code. Each
  statement of R5 and R6 was read against `HARNESSES.md` and `SANDBOX.md`. No real token was used and nothing was run in
  a Docker sandbox, so what Claude Code does with the token there is not verified, and neither are the statements of R5
  on `claude setup-token` and its token, which are the spec's. The status stays `in-progress`
- 2026-12-23T13:36:58Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `435505e8` for merging as a
  full review. Returned `C1`. The findings are in
  `.reviews/0211-claude-code-logs-in-by-a-token-of-the-host/review-2026-12-23T133635Z-openai-gpt-6.2-sol.md`. Did not
  verify live Claude Code authentication in Docker.
- 2026-12-23T13:37:13Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at `435505e8` for merging as
  a full review. Returned `S1`, `C1`, `C2` and `C3` in
  `.reviews/0211-claude-code-logs-in-by-a-token-of-the-host/review-2026-12-23T133629Z-openai-gpt-6.3-astra.md`. The
  change check passed. The full suite had 3,542 passes, 41 skips and one missing PID in
  `agentrite-orchestrate-directory.test.mjs`, which passed in isolation. Could not confirm a green full run or verify
  live Docker and Claude Code authentication or the vendor limits of R5.
- 2026-12-23T13:37:44Z [Claude Code, anthropic/claude-sonnet-5-6] as the review-merger, merged the reviews of the unit
  at `435505e8` into one. Returned `S1`, `C1`, `C2` and `C3`. Blocking findings: `S1`, `C2`, `C3`. The merged review is
  `.reviews/0211-claude-code-logs-in-by-a-token-of-the-host/merged-2026-12-23T133744Z-claude-sonnet-5-6.md`, of the
  source reviews `review-2026-12-23T133635Z-openai-gpt-6.2-sol.md` and
  `review-2026-12-23T133629Z-openai-gpt-6.3-astra.md`
- 2026-12-23T13:38:54Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, accepted `S1`, `C1`, `C2` and `C3`
  of the review of `435505e8`, by the definition of the orchestrator, which accepts from round 2 the findings the
  implementer agrees with. `S1`: the wrapper reads the start's lines through a pipe. `C1`: a test compares the value the
  run is given. `C2`: `COMMANDS.md` names the variable in the row of `agentrite run` and `XDG_CONFIG_HOME` among those
  of `sandbox.sh`. `C3`: an entry of `SANDBOX.md` says what to do for a token file that cannot be read, against what the
  plan says of that section
- 2026-12-23T13:43:25Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, regression run of `S1`: at
  `4784bc25`, without the fix, `tests/sandbox-wrapper-host-files.test.mjs` failed in 1 test
- 2026-12-23T13:43:25Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, regression run of `C1`: none, the
  finding is settled by the tests alone, with no change to the code for a commit to lack. With the new test on
  `aa9545f5` and the value the wrapper exports replaced, neither committed, the test of the three runs in
  `tests/sandbox-unit-run-variants.test.mjs` failed
- 2026-12-23T13:43:25Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, fixed `S1`, `C1`, `C2` and `C3`.
  On `16930a8e`, `npm test` passed with 3,544 tests, none failed and 41 skipped, and `npm run check-changes` passed.
  `S1` was run with `BASH_COMPAT=50` on the sandbox's Bash, not on a Bash before 5.1. The row of `agentrite run` says
  that Claude Code's token is kept apart and does not name the variable, unlike what the entry that accepted `C2` says,
  since a row's text is at most 60 characters. The status stays `in-progress`
- 2026-12-23T13:46:27Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `3c0710d7` for merging as a
  delta review from `435505e8`. Returned `P1` and `C2`. The findings are in
  `.reviews/0211-claude-code-logs-in-by-a-token-of-the-host/review-2026-12-23T134606Z-openai-gpt-6.2-sol.md`. Did not
  verify live Claude Code authentication in Docker or run Bash earlier than 5.1.
- 2026-12-23T13:46:38Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at `3c0710d7` for merging as
  a delta review from `435505e8`. Returned `C2`. The review is in
  `.reviews/0211-claude-code-logs-in-by-a-token-of-the-host/review-2026-12-23T134612Z-openai-gpt-6.3-astra.md`. The
  change check passed and the suite had 3,544 passes, 41 skips and no failures. Tested Bash compatibility mode on Linux,
  not a native older Bash or macOS. Did not verify live Docker or Claude Code authentication.
- 2026-12-23T13:46:58Z [Claude Code, anthropic/claude-sonnet-5-6] as the review-merger, merged the reviews of the unit
  at `3c0710d7` into one. Returned `C2` and `P1`; `S1`, `C1` and `C3` are corrected. Blocking findings: `C2`. The merged
  review is
  `.reviews/0211-claude-code-logs-in-by-a-token-of-the-host/merged-2026-12-23T134657Z-anthropic-claude-sonnet-5-6.md`,
  of the source reviews `review-2026-12-23T134606Z-openai-gpt-6.2-sol.md` and
  `review-2026-12-23T134612Z-openai-gpt-6.3-astra.md`
- 2026-12-23T13:47:36Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, accepted `C2` and `P1` of the
  review of `3c0710d7`, by the definition of the orchestrator, and fixed both: the rows of the four forms of
  `sandbox.sh` that start a sandbox say "with tokens", and the plan's approach and files name the change of
  `container/sandbox.sh`. Two of those rows were reworded to stay within 60 characters: "Sandbox" and "starts the" are
  now said by the row's command
- 2026-12-23T13:48:27Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, on `c0a4c187`, `npm test` passed
  with 3,544 tests, none failed and 41 skipped, and `npm run check-changes` passed. The status stays `in-progress`
- 2026-12-23T13:51:12Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `7df7179d` for merging as a
  delta review from `3c0710d7`. Returned no findings. The review is in
  `.reviews/0211-claude-code-logs-in-by-a-token-of-the-host/review-2026-12-23T135032Z-openai-gpt-6.2-sol.md`. Did not
  verify live Claude Code authentication in Docker.
- 2026-12-23T13:51:20Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at `7df7179d` for merging as
  a delta review from `3c0710d7`. Returned no findings. The review is in
  `.reviews/0211-claude-code-logs-in-by-a-token-of-the-host/review-2026-12-23T135008Z-openai-gpt-6.3-astra.md`. The
  change check passed and the suite had 3,544 passes, 41 skips and no failures. Did not verify live authentication in
  Docker or run a native Bash older than 5.1.
- 2026-12-23T13:51:34Z [Claude Code, anthropic/claude-sonnet-5-6] as the review-merger, merged the reviews of the unit
  at `7df7179d` into one. Returned no findings; `C2` and `P1` are corrected. Blocking findings: none. The merged review
  is
  `.reviews/0211-claude-code-logs-in-by-a-token-of-the-host/merged-2026-12-23T135134Z-anthropic-claude-sonnet-5-6.md`,
  of the source reviews `review-2026-12-23T135008Z-openai-gpt-6.3-astra.md` and
  `review-2026-12-23T135032Z-openai-gpt-6.2-sol.md`
- 2026-12-23T14:15:05Z [human] set the unit to implemented, on the review at `7df7179d`. The status is `implemented`

## Amendments
