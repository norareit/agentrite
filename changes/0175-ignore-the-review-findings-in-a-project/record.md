---
kind: feature
status: implemented
timestamp: 2026-12-14T11:19:32Z
---

# 0175 Ignore the review findings in a project

## Log

- 2026-12-14T11:19:32Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on the human's request, wrote the
  spec. The human chose a line in the project's `.gitignore`, written by `init` and `refresh`, over a file inside
  `.reviews`. The status is `draft`
- 2026-12-14T11:29:04Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, rewrote the spec after the human
  reconsidered the approach. The human now chose a committed `.gitignore` inside `.reviews/`, written by `init` and
  `refresh` as a file of the kit, over the line in the project's `.gitignore` they had chosen first. The spec records
  that line, `npx agentrite log` writing the file and the role writing it as rejected. The status stays `draft`
- 2026-12-14T11:54:36Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, Reviewed the spec and record fully at
  `8a4dada535f66eb027bfb636785cfe5bccc3e241`. Findings F1 to F3 are in
  `.reviews/0175-ignore-the-review-findings-in-a-project/spec-review-2026-12-14T115349Z-openai-gpt-6-2-sol.md`. Did not
  independently verify the report against the project where it was observed.
- 2026-12-14T12:03:34Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, revised the spec after the spec review
  at `8a4dada5`, as the human decided on its findings. F1 is recorded as a limitation, on branches cut before the file
  was committed. F2 is recorded as outside the supported usage, a `.gitignore` in `.reviews/` that the project wrote
  itself. F3 is fixed in R1 and R7. The status stays `draft`
- 2026-12-14T12:05:13Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, reviewed the spec and record at
  `a03d50ead0281901246f1e2c3e70d5d083b19b5e` as a delta from `8a4dada535f66eb027bfb636785cfe5bccc3e241`. Findings F4 and
  F5 are in `.reviews/0175-ignore-the-review-findings-in-a-project/spec-review-2026-12-14T120454Z-openai-gpt-6-2-sol.md`
- 2026-12-14T12:12:28Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, corrected the spec after the delta
  spec review at `a03d50ea`, on the human's request. F4 is fixed in R7, which now speaks only of a project that does not
  track the file yet. F5 is fixed in the limitation on older branches, which now holds only where no other rule ignores
  `.reviews/`. The status stays `draft`
- 2026-12-14T12:23:41Z [human] approved the spec. The status is `approved`
- 2026-12-14T12:30:16Z [Claude Code, anthropic/claude-opus-5-5] as the planner, wrote the plan. It found a consequence
  for the sandbox that the limitation of the spec does not name: the unit run that commits `.reviews/.gitignore` leaves
  it untracked on the host, where git refuses to overwrite it, and its clone is kept. No requirement is false by it and
  nothing is lost, so the plan leaves `container/` as it is and gives the recovery as an entry in `SANDBOX.md`, which
  `AGENTS.md` asks for. Whether the wrapper handles it instead is left to the human, as a unit of its own
- 2026-12-14T12:30:41Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work. The status is
  `in-progress`
- 2026-12-14T12:38:09Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, added to the plan two tests of
  `tests/agentrite-refresh.test.mjs` that write out the lines of `refresh`, which failed once the file was added to them
- 2026-12-14T12:42:10Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, finished the plan. On `d77a923c`,
  `npm test` reports 3229 tests, 3191 passed, 0 failed and 38 skipped, `npm run check-changes` exits 0, and `git diff`
  from `5124a546` names no instruction file. Before the code, the new and changed tests failed at `7a71bd1a` with 17
  failures, and at `348d75cd` with `scripts/agentrite.mjs` as before it `tests/agentrite-refresh.test.mjs` failed 10
  tests. In a new repository, `init claude` wrote the file, `refresh` found it up to date, and git showed no saved
  review. The three recoveries of the new entry of `SANDBOX.md` follow the plan and were not run
- 2026-12-14T12:46:47Z [Codex, openai/gpt-6] as the reviewer, reviewed the unit at `0c1f4439` for merging in full.
  Returned `S1`, `P1`, `C1` and `C2`. The findings are in
  `.reviews/0175-ignore-the-review-findings-in-a-project/review-2026-12-14T124638Z-openai-gpt-6.md`. Docker was
  unavailable for a live unit run.
- 2026-12-14T12:46:48Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `0c1f443912cfaf0ed05b5c29a58589ff50e37890` for merging as a full review. Returned `P1`, `C1`, `C2` and `C3`. The
  findings are in
  `.reviews/0175-ignore-the-review-findings-in-a-project/review-2026-12-14T124617Z-openai-gpt-6-2-sol.md`. Did not
  verify the actual Docker run.
- 2026-12-14T12:47:08Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at `0c1f4439` for merging as
  a full review. Returned `S1`, `P1`, `C1`, `C2` and `C3`. The findings are in
  `.reviews/0175-ignore-the-review-findings-in-a-project/review-2026-12-14T124630Z-openai-gpt-6.3-astra.md`. Did not run
  the sandbox recoveries in Docker or verify the 38 skipped tests.
- 2026-12-14T12:47:39Z [Junie, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `0c1f4439` for merging as a
  full review. Returned `P1` and `P2`. The findings are in
  `.reviews/0175-ignore-the-review-findings-in-a-project/review-2026-12-14T124714Z-openai-gpt-6.2-sol.md`. The suite and
  change check passed. Did not verify the documented sandbox recoveries end to end because Docker was unavailable.
- 2026-12-14T12:48:13Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `0c1f4439` into one. Returned `S1`, `P1`, `C1`, `C2`, `C3`, `C4` and `C5`. Blocking findings: `S1`, `C1`. The
  merged review is
  `.reviews/0175-ignore-the-review-findings-in-a-project/merged-2026-12-14T124813Z-anthropic-claude-sonnet-5-5.md`, of
  the source reviews `review-2026-12-14T124638Z-openai-gpt-6.md`, `review-2026-12-14T124617Z-openai-gpt-6-2-sol.md`,
  `review-2026-12-14T124630Z-openai-gpt-6.3-astra.md` and `review-2026-12-14T124714Z-openai-gpt-6.2-sol.md`. No source
  review was left out
- 2026-12-14T12:52:47Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted by the definition of the
  orchestrator, and applied, the findings of the merged review of `0c1f4439`. `S1`: the section of `refresh` in
  `COMMANDS.md` gives the line it prints for each file. `P1`: the test of a refused path asserts that the directory is
  still one and the link keeps its target. `C1`: `run` of `tests/agentrite-init.test.mjs` delegates to `runIn`. `C2`:
  the rows of `init` and `refresh` in the table of commands say that reviews are ignored, within the 60 characters a
  test allows. `C3`: the entry of `SANDBOX.md` and the plan give the untracked and the deleted file a recovery each, and
  say to give a refused checkout or merge again. `C4`: the git test runs without the developer's excludes, and passed
  with them set to this repository's `.gitignore`. `C5`: the two descriptions give no count. On `dd0337a1`, `npm test`
  reports 3229 tests, 3191 passed, 0 failed and 38 skipped, and `npm run check-changes` exits 0. The recoveries of
  `SANDBOX.md` were not run
- 2026-12-14T12:56:48Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at `25f0d1a0` for merging as
  a delta review from `0c1f4439`. Returned no findings. The review is in
  `.reviews/0175-ignore-the-review-findings-in-a-project/review-2026-12-14T125625Z-openai-gpt-6.3-astra.md`. Did not run
  the sandbox recoveries in Docker or verify the 38 skipped tests.
- 2026-12-14T12:57:01Z [Codex, openai/gpt-6] as the reviewer, reviewed the unit at `25f0d1a0` for merging as a delta
  review from `0c1f4439`. Returned `C2`. The findings are in
  `.reviews/0175-ignore-the-review-findings-in-a-project/review-2026-12-14T125656Z-openai-gpt-6.md`. Docker was
  unavailable for a live unit run.
- 2026-12-14T12:57:04Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `25f0d1a097d2631c7b4c877378f61175df2f46ff` for merging as a delta review from `0c1f4439`. Returned `C4` and `C6`. The
  findings are in
  `.reviews/0175-ignore-the-review-findings-in-a-project/review-2026-12-14T125630Z-openai-gpt-6-2-sol.md`. Did not
  verify the actual Docker run.
- 2026-12-14T12:57:23Z [Junie, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `25f0d1a0` for merging as a
  delta review from `0c1f4439`. Returned `C2`. The findings are in
  `.reviews/0175-ignore-the-review-findings-in-a-project/review-2026-12-14T125708Z-openai-gpt-6.2-sol.md`. The suite and
  change check passed. Did not verify the documented sandbox recoveries end to end because Docker was unavailable.
- 2026-12-14T12:57:52Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `25f0d1a0` into one. Returned `C2`, `C4` and `C6`. Blocking findings: `C6`. The merged review is
  `.reviews/0175-ignore-the-review-findings-in-a-project/merged-2026-12-14T125752Z-anthropic-claude-sonnet-5-5.md`, of
  the source reviews `review-2026-12-14T125625Z-openai-gpt-6.3-astra.md`, `review-2026-12-14T125656Z-openai-gpt-6.md`,
  `review-2026-12-14T125630Z-openai-gpt-6-2-sol.md` and `review-2026-12-14T125708Z-openai-gpt-6.2-sol.md`. No source
  review was left out
- 2026-12-14T13:00:03Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted by the definition of the
  orchestrator, and applied, `C4` and `C6` of the merged review of `25f0d1a0`. `C6`: the row of the argument form of
  `init` in the table of commands says again that it writes `agentrite.json` from its arguments, and the three rows that
  `C2` of the review before had changed are as at `5124a546`, without the claim on ignored reviews. `C4`: the git test
  makes its repositories with `git init --template=`. With a git template that excludes `.reviews/` it passes, and it
  failed with the change stashed. On `e3d1b419`, `npm test` reports 3229 tests, 3191 passed, 0 failed and 38 skipped,
  and `npm run check-changes` exits 0
- 2026-12-14T13:00:03Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, proposed to decline `C2`: the rows
  of the table of commands stay true without naming the ignore file, since it is one of the kit's files and they say
  that `init` sets a project up and `refresh` brings the kit's files up to date. A summary may hold 60 characters, and
  the row of the argument form of `init` takes all of them to say that it writes `agentrite.json` from its arguments,
  which `C6` asks for. A claim on ignored reviews would also have to leave out `--sandbox-only`. The sections of `init`
  and `refresh` describe the file
- 2026-12-14T13:11:57Z [human] decided the proposed decline of `C2`: declined
- 2026-12-14T13:16:00Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `994b7081fe77369e1c3fc22af76c4d11c9bb523d` for merging as a delta review from `25f0d1a0`. Returned no findings. The
  review is in `.reviews/0175-ignore-the-review-findings-in-a-project/review-2026-12-14T131542Z-openai-gpt-6-2-sol.md`.
  Did not verify a live Docker run.
- 2026-12-14T13:16:01Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at `994b7081` for merging as
  a delta review from `25f0d1a0`. Returned no findings. The review is in
  `.reviews/0175-ignore-the-review-findings-in-a-project/review-2026-12-14T131541Z-openai-gpt-6.3-astra.md`. Did not
  verify the 38 skipped tests.
- 2026-12-14T13:16:06Z [Codex, openai/gpt-6] as the reviewer, reviewed the unit at `994b7081` for merging as a delta
  review from `25f0d1a0`. Returned no findings. The review is in
  `.reviews/0175-ignore-the-review-findings-in-a-project/review-2026-12-14T131601Z-openai-gpt-6.md`. Docker was
  unavailable for a live unit run.
- 2026-12-14T13:16:26Z [Junie, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `994b7081` for merging as a
  delta review from `25f0d1a0`. Returned no findings. The review is in
  `.reviews/0175-ignore-the-review-findings-in-a-project/review-2026-12-14T131611Z-openai-gpt-6.2-sol.md`. The suite and
  change check passed. Did not verify the documented sandbox recoveries end to end because Docker was unavailable.
- 2026-12-14T13:16:46Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `994b7081` into one. Returned no findings. Blocking findings: none. The merged review is
  `.reviews/0175-ignore-the-review-findings-in-a-project/merged-2026-12-14T131646Z-anthropic-claude-sonnet-5-5.md`, of
  the source reviews `review-2026-12-14T131542Z-openai-gpt-6-2-sol.md`,
  `review-2026-12-14T131541Z-openai-gpt-6.3-astra.md`, `review-2026-12-14T131601Z-openai-gpt-6.md` and
  `review-2026-12-14T131611Z-openai-gpt-6.2-sol.md`. No source review was left out
- 2026-12-14T13:20:18Z [human] set the unit to implemented, on the review at `994b7081`. The status is `implemented`

## Amendments
