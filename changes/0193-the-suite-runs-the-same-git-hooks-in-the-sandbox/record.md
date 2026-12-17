---
kind: bug
status: implemented
timestamp: 2026-12-17T00:34:22Z
---

# The suite runs the same git hooks in the sandbox as on the host

## Log

- 2026-12-17T00:35:03Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master`, wrote `spec.md` on the
  human's request for a bug unit on two tests that fail on the host and pass in the sandbox, and on the difference that
  let every unit run since 0186 miss them. Reproduced the failure on the host and its passing with `core.hooksPath`
  given by the environment, as the sandbox gives it, and read the hook, `container/compose.yml` and
  `container/sandbox.sh`. Did not run the suite in the sandbox: that the tests pass there is taken from the records of
  0186, 0189 and 0190. The specifier's choices, which the human has not decided: R2 and R3 beside the two tests, the fix
  on the side of the tests and not of the hook, and the readings left to the plan. The status is `draft`
- 2026-12-17T00:39:21Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` in full
  at `4c50a3f4a24eace08e1e5a4644f6b4c367da5403`. Findings F1 to F5 are in
  `.reviews/0193-the-suite-runs-the-same-git-hooks-in-the-sandbox/spec-review-2026-12-17T003831Z-openai-gpt-6.3-astra.md`.
  Could not verify every historical sandbox run individually
- 2026-12-17T00:41:12Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, revised `spec.md` after the spec
  review at `4c50a3f4`, having checked each finding against the code and the installed kit. `F1` fixed: the usage names
  the host's git and the git of the sandbox's image, 2.47.3, in place of 2.53.0 alone. `F2`, `F3` and `F4` fixed in the
  root cause: the test project holds a `node_modules/agentrite` without the checker, `refresh` runs with an environment
  of its own and only the test's `git commit` inherits the sandbox's, and the image built from 9.5.1 holds only a
  `commit-msg` hook, which `--no-verify` skips. `F5` settled by the existing helper of the suite: R2 leaves out
  `safe.directory` as well, for the repositories a test made, a decision with its reason. The spec grew from 885 to 1023
  words. The status stays `draft`
- 2026-12-17T00:44:38Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` as a
  delta from `4c50a3f4a24eace08e1e5a4644f6b4c367da5403` at `416568ea6e58812ca31a918acb8f3cc0ae54d3cb`. Findings F6 and
  F7 are in
  `.reviews/0193-the-suite-runs-the-same-git-hooks-in-the-sandbox/spec-review-2026-12-17T004407Z-openai-gpt-6.3-astra.md`
- 2026-12-17T00:45:25Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, revised `spec.md` after the delta spec
  review at `416568ea`. `F6` fixed: the root cause, the fix description and the decision on `safe.directory` say that
  some tests of the suite start git without git's environment configuration, by the suite's helper, and not that all the
  others do. `F7` fixed: by `wordCount` of `spec-review-stats.mjs` the spec had 885 words and the revision 1030, not the
  1023 of the entry above, which counted with `wc`; it now has 1038. The status stays `draft`
- 2026-12-17T00:46:26Z [human] approved the spec. The status is `approved`
- 2026-12-17T10:57:25Z [Claude Code, anthropic/claude-opus-5-5] as the planner, wrote `plan.md`. Git's environment
  configuration is taken out of the environment of the test process once, by the module that makes every temporary
  directory, and the two tests of R1 commit without the project's hooks. Reproduced the failure of the two tests in the
  sandbox with `GIT_CONFIG_COUNT` unset, and tried the approach in a copy of the repository. R2 is read as not applying
  to the git that the tests of `tests/sandbox-commit-msg.test.mjs` run in a container of their own, which test the hooks
  of the sandbox: the process those tests start is `docker`. The `git ls-files` that a test runs in this repository,
  which no test made, is given `safe.directory` by the test. The status stays `approved`
- 2026-12-17T11:02:03Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, built the unit. Before any change,
  `env -u GIT_CONFIG_COUNT node --test tests/agentrite-orchestrate-group.test.mjs` gave 46 pass and 2 fail. At
  `621f5f1c` the two new tests of `tests/git-environment.test.mjs` fail in the sandbox, and the new test of
  `tests/sandbox-git-environment.test.mjs` fails there and with `env -u GIT_CONFIG_COUNT`. At `ce4a67c9`: `npm test`
  3420 pass, 0 fail, 41 skipped; `env -u GIT_CONFIG_COUNT npm test` 3420 pass, 0 fail;
  `GIT_TEST_ASSUME_DIFFERENT_OWNER=1 node --test tests/repository-own-files.test.mjs` 10 pass, 0 fail;
  `git rev-parse --git-path hooks` prints `/usr/local/lib/agentrite/hooks`; nothing under `container`, `scripts` or
  `templates` changed. The two tests of R1 failed on the host before the fix and are not run on the host by this run.
  The status is `in-progress`
- 2026-12-17T11:05:44Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `1058727724e37e961f8820746b91c9845336e11f` for merging, in full. Returned no findings. The review is in
  `.reviews/0193-the-suite-runs-the-same-git-hooks-in-the-sandbox/review-2026-12-17T110544Z-openai-gpt-6.2-sol.md`. Both
  sandbox suite runs passed. Did not verify host Git 2.53.0 or tests that need Docker.
- 2026-12-17T11:05:50Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at
  `1058727724e37e961f8820746b91c9845336e11f` for merging as a full review. Returned no findings. The review is in
  `.reviews/0193-the-suite-runs-the-same-git-hooks-in-the-sandbox/review-2026-12-17T110530Z-openai-gpt-6.3-astra.md`.
  Could not verify the host run on git 2.53.0 or the Docker tests.
- 2026-12-17T11:06:11Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `1058727724e37e961f8820746b91c9845336e11f` into one. Returned no findings. Blocking findings: none. The merged
  review is
  `.reviews/0193-the-suite-runs-the-same-git-hooks-in-the-sandbox/merged-2026-12-17T110611Z-anthropic-claude-sonnet-5-5.md`,
  of the source reviews `review-2026-12-17T110530Z-openai-gpt-6.3-astra.md` and
  `review-2026-12-17T110544Z-openai-gpt-6.2-sol.md`
- 2026-12-17T12:52:34Z [human] set the unit to implemented, on the review at `1058727724e37e961f8820746b91c9845336e11f`.
  The status is `implemented`

## Amendments
