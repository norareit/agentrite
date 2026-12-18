---
kind: feature
status: implemented
timestamp: 2026-12-18T10:40:54Z
---

# Override a step's harness and model for a run

## Log

- 2026-12-18T10:41:39Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, wrote `spec.md` on the human's
  request, for one definition that serves variants that differ in the model of one role. Chose one option
  `--role <role>=<harness>/<model>[,<effort>]` over an option per role, an override of the harness, the model and the
  effort together that holds for every step of the role, the overrides kept in `state.json` beside a definition that is
  not altered, as unit 0149 did for `--rounds`, and a resume that keeps them and takes no `--role`. Left at `draft` for
  the human
- 2026-12-18T10:57:53Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, revised `spec.md` on the human's
  decisions: the override is of a step by its name, with `--step <name>=<harness>/<model>[,<effort>]` in the place of
  `--role`, a step's `name` is optional, and a step without one is not addressed by its role. Named the steps of the
  kit's two definitions, kept the names of steps and of repeats apart, and renamed the unit's directory from
  `0198-override-a-role-for-a-run`. The spec went from 1829 to 2345 words. The status stays `draft`
- 2026-12-18T11:01:08Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, revised `spec.md` on the human's
  decision that the option is `--role <name>=<harness>/<model>[,<effort>]`, its value still opening with the `name` of a
  step, since `--step` was read as an option that could also name a repeat or a group. R1 now says that only the item
  that holds `role` takes the name, and the refusal of an unknown name says that the option takes a step's `name`. The
  status stays `draft`
- 2026-12-18T11:02:33Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, revised `spec.md` on the human's
  decision that no two names of a definition are the same, those of steps and of repeats taken together, in the place of
  sets apart. The status stays `draft`
- 2026-12-18T11:04:43Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, revised `spec.md` on the human's
  decision that only the kit's default definition gets names for its steps, and this repository's own
  `orchestrator.project.json` none. The status stays `draft`
- 2026-12-18T11:09:16Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, revised `spec.md` so that R6 says in
  as many words that `--role` refuses the name of a repeat, with a test for it in R10, after the human asked whether the
  option takes only a step. The status stays `draft`
- 2026-12-18T11:11:34Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, reworded item 2 of "Beyond the
  request" of `spec.md`, which the human found unclear: it now says what a run prints of an override without the item
  and what the item adds. Its number and what it offers are unchanged. The status stays `draft`
- 2026-12-18T11:13:10Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, recorded the human's decision to take
  neither item of "Beyond the request": item 1, `--role` with `--resume`, and item 2, a run that prints its overrides at
  its start, are left out of the unit. The status stays `draft`
- 2026-12-18T11:16:51Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` in full
  at `acafe881`. Reported `F1` in
  `.reviews/0198-override-a-step-for-a-run/spec-review-2026-12-18T111638Z-openai-gpt-6.3-astra.md`. Checked the
  arguments for all six harnesses but could not verify how each live harness handles an unknown effort level.
- 2026-12-18T11:17:51Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, fixed `F1` of the spec review at
  `acafe881` on the human's request: the decision on an effort given to `--role` said that `agentrite run` refuses an
  effort its harness cannot take, which it does not. It now says that the kit knows the levels of no harness and gives
  the level to the harness as written. No requirement changed. The status stays `draft`
- 2026-12-18T11:18:21Z [human] approved the spec. The status is `approved`
- 2026-12-18T11:22:16Z [Claude Code, anthropic/claude-opus-5-5] as the planner, wrote `plan.md` against the tree at
  `6950bfb7`: part 1 names the steps, with one set of names for steps and repeats, and part 2 adds `--role`, applied to
  a copy of the definition that every step after the refusals runs on, with `overrides` in `state.json` that `parseRun`
  applies for `agentrite runs` and a resume. Each part has its tests committed before its code. The status stays
  `approved`
- 2026-12-18T11:22:31Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work. The status is
  `in-progress`
- 2026-12-18T11:32:46Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, built both parts of `plan.md`,
  with `--role` as the spec gives it. Added to the plan the change of `PARSED` in
  `tests/agentrite-orchestrate-output.test.mjs` and the joining of continued lines in the test of "With variants", both
  committed with the code, as were corrections of errors in `tests/agentrite-orchestrate-roles.test.mjs` itself: how a
  call gives its model, a bad name that opened with `-`, and where the end report names a step's harness
- 2026-12-18T11:32:46Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, ran the suite on the commits of
  tests: at `f8fec649` 13 tests failed, those of step names and of the default definition. At `6518bdbc` 32 failed: the
  new and changed tests of `--role`, and with them the whole of `tests/agentrite-definition.test.mjs`, which imports
  functions not yet written, the tests that read the changed usage, and the test that runs the tests of `init` and
  `refresh` again
- 2026-12-18T11:32:46Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, on the tree of `8207bfab`,
  `npm test` passed 3451 tests with none failing and 41 skipped, and `npm run check-changes` passed. The skipped tests,
  those that need Docker among them, did not run here. No live harness was run with `--role`: the tests use fakes of
  `claude` and `opencode`. The status stays `in-progress`
- 2026-12-18T11:35:23Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `f4bce89f` for merging as a
  full review. Returned `S1`, `P1` and `C1`. The findings are in
  `.reviews/0198-override-a-step-for-a-run/review-2026-12-18T113458Z-openai-gpt-6.2-sol.md`. Did not verify live harness
  behavior or run the checks that need Docker.
- 2026-12-18T11:35:54Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at `f4bce89f` for merging in
  full. Returned `S1`, `S2`, `P1`, `P2` and `C1`. The findings are in
  `.reviews/0198-override-a-step-for-a-run/review-2026-12-18T113509Z-openai-gpt-6.3-astra.md`. Did not verify the 41
  skipped tests, live harnesses or the exact failure counts of the test commits.
- 2026-12-18T11:36:30Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `f4bce89f` into one. Returned `S1`, `S2`, `P1`, `P2` and `C1`. Blocking findings: `S1`, `S2`, `C1`. The merged
  review is `.reviews/0198-override-a-step-for-a-run/merged-2026-12-18T113630Z-anthropic-claude-sonnet-5-5.md`, of the
  source reviews `review-2026-12-18T113458Z-openai-gpt-6.2-sol.md` and
  `review-2026-12-18T113509Z-openai-gpt-6.3-astra.md`, and none was left out
- 2026-12-18T11:37:18Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted `S1`, `S2`, `P1`, `P2`
  and `C1` of the merged review of `f4bce89f`, by the definition of the orchestrator and not by a decision of the human
- 2026-12-18T11:40:45Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, regression run of `S1`: at
  `3ea845d8`, without the fix, with `tests/agentrite-orchestrate-roles.test.mjs` as `25c9696c` holds it, the test of two
  steps of a group that swap their harnesses and models failed
- 2026-12-18T11:40:45Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, regression run of `S2`: at
  `3ea845d8`, without the fix, with the same file, the test of a resume whose project no longer has the harness of an
  override failed, naming `definition.json` alone
- 2026-12-18T11:40:45Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, regression run of `C1`: none, it
  asks for a change of structure that changes no behavior, which the tests of the distinct names cover
- 2026-12-18T11:40:45Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, fixed `S1`, `S2` and `C1`, and
  corrected `plan.md` for `P1` and `P2`. The overrides of a run are now judged against the definition together, so two
  steps of a group may swap. The commit of `C1`, `c48c9d00`, went in with that test of the swap failing now and then: it
  answered the two steps by the order they started in, which `25c9696c` corrects, after which the file passed 15 times
  in a row
- 2026-12-18T11:40:46Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, on the tree of `25c9696c`,
  `npm test` passed 3454 tests with none failing and 41 skipped, and `npm run check-changes` passed. No live harness was
  run. The status stays `in-progress`
- 2026-12-18T11:42:39Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `b643a966` for merging as a
  delta review from `f4bce89f`. Returned `S3` and `C2`. The findings are in
  `.reviews/0198-override-a-step-for-a-run/review-2026-12-18T114214Z-openai-gpt-6.2-sol.md`. Did not verify live harness
  behavior or run the checks that need Docker.
- 2026-12-18T11:42:41Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at `b643a966` for merging as
  a delta review from `f4bce89f`. Returned `S3` and `P1`. The findings are in
  `.reviews/0198-override-a-step-for-a-run/review-2026-12-18T114213Z-openai-gpt-6.3-astra.md`. Did not verify the 41
  skipped tests, live harnesses or the historical count of consecutive passes.
- 2026-12-18T11:43:10Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `b643a966` into one. Returned `S3`, `P1` and `C2`. Blocking findings: `S3`, `C2`. The merged review is
  `.reviews/0198-override-a-step-for-a-run/merged-2026-12-18T114310Z-anthropic-claude-sonnet-5-5.md`, of the source
  reviews `review-2026-12-18T114214Z-openai-gpt-6.2-sol.md` and `review-2026-12-18T114213Z-openai-gpt-6.3-astra.md`, and
  none was left out
- 2026-12-18T11:43:29Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted `S3`, `C2` and `P1` of
  the merged review of `b643a966`, by the definition of the orchestrator and not by a decision of the human
- 2026-12-18T11:46:28Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, regression run of `S3`: at
  `ff11a696`, without the fix, `tests/agentrite-orchestrate-roles.test.mjs` failed in its test of a refusal for a shared
  session never naming an override that leaves its harness and model, which saw `first=claude/opus,high` named
- 2026-12-18T11:46:28Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, regression run of `C2`: none, it
  asks for work not to be done twice, which changes nothing a run prints, writes or refuses
- 2026-12-18T11:46:28Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, fixed `S3` in `7f4f83ae`, a shared
  session now being attributed only to an override that changes the harness or model of a colliding step; `C2` in
  `56f43bf0`, a definition without overrides not being judged again; and `P1` by correcting the wording in `plan.md`
- 2026-12-18T11:46:28Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, on the tree of `56f43bf0`,
  `npm test` passed with 3455 tests, 0 failures and 41 skipped, and `npm run check-changes` passed. The tests use fake
  harnesses, and no live harness was run. The status stays `in-progress`
- 2026-12-18T11:48:09Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `b1bcde4c` for merging as a
  delta review from `b643a966`. Returned no findings. The review is in
  `.reviews/0198-override-a-step-for-a-run/review-2026-12-18T114752Z-openai-gpt-6.2-sol.md`. Did not verify live harness
  behavior or run the checks that need Docker.
- 2026-12-18T11:48:14Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at `b1bcde4c` for merging as
  a delta review from `b643a966`. Returned no findings. The review is in
  `.reviews/0198-override-a-step-for-a-run/review-2026-12-18T114754Z-openai-gpt-6.3-astra.md`. Did not verify the 41
  skipped tests or live harnesses.
- 2026-12-18T11:48:29Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `b1bcde4c` into one. Returned no findings, `S3`, `P1` and `C2` being corrected. Blocking findings: none. The merged
  review is `.reviews/0198-override-a-step-for-a-run/merged-2026-12-18T114829Z-anthropic-claude-sonnet-5-5.md`, of the
  source reviews `review-2026-12-18T114752Z-openai-gpt-6.2-sol.md` and
  `review-2026-12-18T114754Z-openai-gpt-6.3-astra.md`, and none was left out
- 2026-12-18T12:50:58Z [human] set the unit to implemented, on the review at `b1bcde4c`. The status is `implemented`

## Amendments
