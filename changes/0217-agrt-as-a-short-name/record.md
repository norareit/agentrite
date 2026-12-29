---
kind: feature
status: implemented
timestamp: 2026-12-29T11:46:57Z
---

# The command agrt, short for agentrite

## Log

- 2026-12-29T11:46:57Z [Claude Code, anthropic/claude-opus-5-6] as the specifier, wrote the spec, on the human's request
  for a short name of the command and their choice to hold the name on the registry by a pointer package. Tried two
  names for one file with npm 11.19.1 in a scratch package: both ran where it was installed and in its own directory.
  The status is `draft`
- 2026-12-29T12:03:19Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` in full
  at `5fb1d12d`. Findings F1, F2 and F3 are in
  `.reviews/0217-agrt-as-a-short-name/spec-review-2026-12-29T120255Z-openai-gpt-6.3-astra.md`. Could not verify whether
  npm will accept the name `agrt` at publication
- 2026-12-29T12:04:15Z [Claude Code, anthropic/claude-opus-5-6] as the specifier, settled the findings of the spec
  review of `5fb1d12d` by rewording, with no requirement changed: F1, the first decision names the pointer and R8 among
  the places of `agrt`; F2, the supported usage says that npx runs a global `agrt` before it looks on the registry; F3,
  the non-goal is on a short name for a single command. The status stays `draft`
- 2026-12-29T12:05:05Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `b3586849` as a delta from `5fb1d12d`. No findings. The review is in
  `.reviews/0217-agrt-as-a-short-name/spec-review-2026-12-29T120452Z-openai-gpt-6.3-astra.md`
- 2026-12-29T12:05:34Z [human] approved the spec. The status is `approved`
- 2026-12-29T13:27:30Z [Claude Code, anthropic/claude-opus-5-6] as the planner, wrote `plan.md`. Tried the second name
  in `bin` in a scratch copy with npm 11.21.3: `npx agrt` and `npx agentrite` gave the same output and status in a
  project with the packed kit, and `package-lock.json` changes by the one line. Did not try `npx agentrite` in a
  directory without the kit, which needs a published package
- 2026-12-29T13:28:18Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, began the work. The status is
  `in-progress`
- 2026-12-29T13:30:34Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, added to the plan
  `tests/agentrite-roles.test.mjs`, whose two tests took the package to have one command and failed once `bin` had two.
  Also gave the project of the test of the two links an `agentrite.json`, without which `roles --json` is refused: at
  `7062cd27` that test failed before it got there, for want of `agrt` in `bin`. At `7062cd27` the new tests of `agrt` in
  `tests/pointers.test.mjs`, the test of the two links and the changed assertion on `bin` failed, 9 tests in all, and
  every other test of the three files run there passed
- 2026-12-29T13:31:46Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, built the plan. At `f43673d9`,
  `npm test` passes with 3693 tests passed and 41 skipped, and `npm run check-changes` exits 0. With the output of
  `npm pack` of that work installed into a new project outside the repository, `npx --offline agrt` and
  `npx --offline agentrite` gave the same status, stdout and stderr with no argument, `roles --json` and `units --nope`,
  and the packed pointer `agrt`, installed into a project without the kit, answered `units --open` with its message on
  stderr and status 1. `npx agentrite` in a directory without the kit, and the publishing of the pointer, were not tried
- 2026-12-29T13:34:43Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at `fc91f45d` for merging as
  a full review. Returned `C1`, `C2` and `C3`. The findings are in
  `.reviews/0217-agrt-as-a-short-name/review-2026-12-29T133415Z-openai-gpt-6.3-astra.md`. Could not verify the
  pre-commit runs of `rumdl fmt` or acceptance of the name on npm. Tested fetching both packages with a local registry.
- 2026-12-29T13:34:50Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `fc91f45d` for merging as a
  full review. Returned `C1`, `C2` and `C3`. The findings are in
  `.reviews/0217-agrt-as-a-short-name/review-2026-12-29T133440Z-openai-gpt-6.2-sol.md`. Did not verify registry dispatch
  by name for the unreleased kit or whether npm will accept publication of `agrt`
- 2026-12-29T13:35:25Z [Claude Code, anthropic/claude-sonnet-5-6] as the review-merger, merged the reviews of the unit
  at `fc91f45` into one. Returned `C1`, `C2`, `C3` and `C4`. Blocking findings: `C1`, `C2`, `C3`, `C4`. The merged
  review is `.reviews/0217-agrt-as-a-short-name/merged-2026-12-29T133525Z-anthropic-claude-sonnet-5-6.md`, of the source
  reviews `review-2026-12-29T133415Z-openai-gpt-6.3-astra.md` and `review-2026-12-29T133440Z-openai-gpt-6.2-sol.md`
- 2026-12-29T13:40:42Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, regression run of `C4`: at
  `7062cd27`, without `agrt` in `bin` and without `pointers/agrt`, with `tests/package-install.test.mjs` taken from the
  fix, its 2 tests failed
- 2026-12-29T13:40:42Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, regression run of `C1`, `C2` and
  `C3`: none, since each is on how the tests are written, which no test can show failing: a line over the limit, and two
  checks stated twice
- 2026-12-29T13:40:42Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, fixed `C1`, `C2`, `C3` and `C4` in
  `e878c326`, each accepted by the definition of the orchestrator. For `C1` and `C4`, the test of the two links in
  `tests/agentrite-init.test.mjs`, which held the long line, gave way to `tests/package-install.test.mjs`, which runs
  the same comparison through npm and npx, and the plan says so. At `e878c326`, `npm test` passes with 3691 tests passed
  and 41 skipped
- 2026-12-29T13:42:46Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `ed0bda11` for merging as a
  delta review from `fc91f45d`. Returned `C5`. The findings are in
  `.reviews/0217-agrt-as-a-short-name/review-2026-12-29T134242Z-openai-gpt-6.2-sol.md`
- 2026-12-29T13:43:00Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at `ed0bda11` for merging as
  a delta review from `fc91f45d`. Verified `C1`, `C2`, `C3` and `C4`. Returned `C5` and `C6`. The findings are in
  `.reviews/0217-agrt-as-a-short-name/review-2026-12-29T134236Z-openai-gpt-6.3-astra.md`.
- 2026-12-29T13:43:25Z [Claude Code, anthropic/claude-sonnet-5-6] as the review-merger, merged the reviews of the unit
  at `ed0bda11` into one. Returned `C5`, `C6` and `C7`. Blocking findings: `C5`. The merged review is
  `.reviews/0217-agrt-as-a-short-name/merged-2026-12-29T134325Z-anthropic-claude-sonnet-5-6.md`, of the source reviews
  `review-2026-12-29T134242Z-openai-gpt-6.2-sol.md` and `review-2026-12-29T134236Z-openai-gpt-6.3-astra.md`
- 2026-12-29T13:46:13Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, regression run of `C5`: at
  `bb4cd6fa`, without the fix, `tests/package-install.test.mjs` failed in 2 tests, the line `]` of the JSON output taken
  for the tarball
- 2026-12-29T13:46:13Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, regression run of `C6`: at
  `884e8858`, without the fix, `tests/package-install.test.mjs` failed in 2 tests on the file npm leaves as it asks for
  a newer npm. Where `CI` is set npm asks for none, so there the test cannot fail
- 2026-12-29T13:46:13Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, regression run of `C7`: at
  `7062cd27`, with `tests/package-install.test.mjs` taken from the work, the case of the missing `pointers/agrt` failed
  with `ERR_INVALID_ARG_TYPE` without the fix, and with it says that npm did not start, the directory and `ENOENT`
- 2026-12-29T13:46:14Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, fixed `C5`, `C6` and `C7`, each
  accepted by the definition of the orchestrator, in `b7deb5ee`, `3ebb2b89` and `c7276f66`. `C6` suggests offline mode,
  which does not stop the request: with npm 11.21.3 and a local listener as the registry, `npm pack` with
  `npm_config_offline=true` made 2 requests, and with `npm_config_update_notifier=false` none, so the latter is set. The
  JSON output that the user settings of the test ask for is turned off for `npx` in `1057b545`, since npx added its
  error report to the output of the pointer. At `1057b545`, `npm test` passes with 3691 tests passed and 41 skipped, and
  the two package tests pass with a `.npmrc` of `json=true` in `HOME`
- 2026-12-29T13:48:13Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `85d6696a` for merging as a
  delta review from `ed0bda11`. Verified the corrections of `C5`, `C6` and `C7` and returned no findings. The review is
  in `.reviews/0217-agrt-as-a-short-name/review-2026-12-29T134809Z-openai-gpt-6.2-sol.md`
- 2026-12-29T13:48:24Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at `85d6696a` for merging as
  a delta review from `ed0bda11`. Verified `C5`, `C6` and `C7`. Returned `P1`. The review is in
  `.reviews/0217-agrt-as-a-short-name/review-2026-12-29T134801Z-openai-gpt-6.3-astra.md`.
- 2026-12-29T13:48:42Z [Claude Code, anthropic/claude-sonnet-5-6] as the review-merger, merged the reviews of the unit
  at `85d6696a` into one. Returned `P1`. Blocking findings: none. The merged review is
  `.reviews/0217-agrt-as-a-short-name/merged-2026-12-29T134842Z-anthropic-claude-sonnet-5-6.md`, of the source reviews
  `review-2026-12-29T134809Z-openai-gpt-6.2-sol.md` and `review-2026-12-29T134801Z-openai-gpt-6.3-astra.md`
- 2026-12-29T13:50:50Z [human] set the unit to implemented, on the review at `85d6696a`. The status is `implemented`

## Amendments
