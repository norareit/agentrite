---
kind: feature
status: implemented
timestamp: 2026-12-15T20:03:55Z
---

# 0183 Lint the shell scripts with ShellCheck

## Log

- 2026-12-15T20:03:55Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, wrote `spec.md` on the human's
  request, after 0179 could not run ShellCheck, as 0034, 0045 and 0097 could not. Counted 14 tracked `.sh` files and 3
  git hooks in `sh`, about 2900 lines. ShellCheck is installed neither on the host nor in the sandbox, so the findings
  of a first run are not counted. Left at `draft` for the human
- 2026-12-26T22:13:47Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, revised `spec.md` on the human's
  decision that the test fails when ShellCheck is not installed, where it was skipped: R3, R6 and the decision on a
  host without ShellCheck. The status stays `draft`
- 2026-12-26T22:16:25Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, fully reviewed `spec.md` and `record.md`
  at `7cf0d60a83592691d2ed9887c840cfe7dfa79a15`. The findings are F1, F2, F3 and F4 in
  `.reviews/0183-lint-the-shell-scripts-with-shellcheck/spec-review-2026-12-26T221608Z-openai-gpt-6.3-astra.md`. Could
  not run the initial lint because neither the host nor the sandbox image has ShellCheck.
- 2026-12-26T22:20:13Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, corrected `spec.md` after the spec
  review of `7cf0d60a`. F2: the rejection of an npm package now names `shellcheck-binaries`, which holds the programs in
  the package, and why it is rejected all the same. F3: the suite is run by the roles that build and review, not by
  every role. F4: only the plan of 0179 scheduled a ShellCheck run. Corrected the count of the context to about 3200
  lines, in 14 `.sh` files and 4 hooks, a hook having been added since the first count. Added the limitation that a
  sandbox started from a checkout without the `sandbox/Dockerfile` has no ShellCheck. F1 waits for the human's decision.
  The status stays `draft`
- 2026-12-26T22:22:28Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` as a
  delta from `7cf0d60a83592691d2ed9887c840cfe7dfa79a15` at `b8bcc8ff1e26d07445188cf0c5cb99d8b77ab812`. Finding: F5, in
  `.reviews/0183-lint-the-shell-scripts-with-shellcheck/spec-review-2026-12-26T222202Z-openai-gpt-6.3-astra.md`.
- 2026-12-26T22:23:09Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, corrected `spec.md` after the delta
  spec review of `b8bcc8ff`. F5: `shellcheck-binaries` holds the programs as the ShellCheck project released them, so
  the decision no longer calls them a third party's build, and rejects the package for its age, ShellCheck 0.8.0 last
  published in 2022, and its size. F1 still waits for the human's decision. The status stays `draft`
- 2026-12-26T22:24:24Z [human] approved the spec. The status is `approved`
- 2026-12-26T22:32:05Z [Claude Code, anthropic/claude-opus-5-6] as the planner, wrote `plan.md`. Counted the findings of
  a first run from outside the repository with ShellCheck 0.8.0 and 0.12.0, since the sandbox has none: both report on 6
  of the 18 scripts, and the plan names the fix of each. Tried the fixes on a copy of the tree, where both versions then
  report nothing and the suite as it is today passes. Debian's version was not run. The plan skips one test of `refresh`
  in a sandbox whose image holds another `reference-transaction` hook than the working tree, as any change to that hook
  makes it fail there. The status stays `approved`
- 2026-12-26T22:32:14Z [Claude Code, anthropic/claude-opus-5-6] as the planner, corrected the count in `plan.md` and in
  the entry above: 5 of the 18 scripts have findings, not 6. The output of 0.12.0 on the shim's template was not looked
  at before its fix. The status stays `approved`
- 2026-12-26T22:32:38Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, began the work. The status is
  `in-progress`
- 2026-12-26T22:36:40Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, built the plan in `5ede25b1`,
  `004baaf3` and `41248f90`. On `41248f90` with ShellCheck 0.8.0 of the npm package `shellcheck-binaries@0.8.0`,
  unpacked outside the repository and first on the `PATH`, `npm test` passed: 3570 tests passed, 42 were skipped and
  none failed. Without ShellCheck on the `PATH`, the 3 tests of `tests/shell-scripts.test.mjs` that start it failed with
  the message of R3, and no other test failed. No other version of ShellCheck was run
- 2026-12-26T22:36:41Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, the test that `refresh` writes no
  pre-commit hook in the hooks directory of the image is among the skipped ones in this sandbox, whose image holds the
  hook of the installed release, as the plan says
- 2026-12-26T22:36:41Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, the build of `sandbox/Dockerfile`
  and the run with the ShellCheck of Debian are left to the human, on the host: `./sandbox.sh --in-place npm test`, from
  a checkout that holds the file
- 2026-12-26T22:39:43Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at `9382e248` for merging as
  a full review. Returned `S1`, `S2`, `C1`, `C2`, `C3` and `C4`. The findings are in
  `.reviews/0183-lint-the-shell-scripts-with-shellcheck/review-2026-12-26T223901Z-openai-gpt-6.3-astra.md`. With
  ShellCheck 0.8.0, `npm test` passed 3570 tests and skipped 42. The change check passed. Could not verify the Docker
  build, Debian’s ShellCheck or the skipped tests.
- 2026-12-26T22:40:58Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `9382e248c6f08f53c54fcf07db1af574a79db489` for merging as a full review. Returned `S1`, `S2`, `C1` and `C2`. The
  findings are in
  `.reviews/0183-lint-the-shell-scripts-with-shellcheck/review-2026-12-26T224041Z-openai-gpt-6.2-sol.md`. Did not verify
  the Docker image build or the suite with Debian’s ShellCheck package.
- 2026-12-26T22:41:32Z [Claude Code, anthropic/claude-sonnet-5-6] as the review-merger, merged the reviews of the unit
  at `9382e248` into one. Returned `S1`, `S2`, `C1`, `C2`, `C3` and `C4`. Blocking findings: `S1`, `S2`, `C1`, `C2`,
  `C3`. The merged review is
  `.reviews/0183-lint-the-shell-scripts-with-shellcheck/merged-2026-12-26T224132Z-anthropic-claude-sonnet-5-6.md`, of
  the source reviews `review-2026-12-26T223901Z-openai-gpt-6.3-astra.md` and
  `review-2026-12-26T224041Z-openai-gpt-6.2-sol.md`. None was left out
- 2026-12-26T22:45:16Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, accepted `S1`, `S2`, `C1`, `C2`,
  `C3` and `C4` of the merged review of `9382e248` by the definition of the orchestrator, which accepts from round 2 the
  findings the implementer agrees with, and fixed them: `S1`, `S2` and `C4` in `d88ac23e`, `C1` in `8b47f812`, `C2` in
  `72df5bec` and `C3` in `f3d27f39`
- 2026-12-26T22:45:16Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, regression run of `S1`, `S2` and
  `C4`: at `ec4c38d2`, without the fix, `tests/shell-scripts.test.mjs` failed in 3 tests with ShellCheck 0.8.0
- 2026-12-26T22:45:16Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, regression run of `C1`: none, the
  finding is on the names of variables, which change nothing a test can observe
- 2026-12-26T22:45:16Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, regression run of `C2`: none, the
  finding is on the length of a comment line, which no test of the suite reads
- 2026-12-26T22:45:17Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, regression run of `C3`: none, the
  finding is on a repeated listing, and sharing it changes no behavior
- 2026-12-26T22:45:17Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, corrected `plan.md`: for `C1` the
  unused values keep a full name under a `SC2034` directive, where the plan had `_`; added the test of `S1`, `S2` and
  `C4` and `tests/tracked-files.mjs`. The loop of the egress proxy needs no directive: ShellCheck 0.8.0 and 0.12.0
  report `attempt` only at the loop of `reachable`
- 2026-12-26T22:45:17Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, on `f3d27f39` with ShellCheck
  0.8.0, `npm test` passed: 3573 tests passed, 42 were skipped and none failed. Without ShellCheck on the `PATH`, the 4
  tests of `tests/shell-scripts.test.mjs` that start it failed, and no other. ShellCheck 0.12.0, as WebAssembly,
  reported nothing on `container/entrypoint.sh`, `container/sandbox.sh` and the `reference-transaction` hook at
  `8b47f812`. The ShellCheck of Debian was not run
- 2026-12-26T22:47:32Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at `a0bf3325` for merging as
  a delta review from `9382e248`. Returned `S1`. The findings are in
  `.reviews/0183-lint-the-shell-scripts-with-shellcheck/review-2026-12-26T224707Z-openai-gpt-6.3-astra.md`. With
  ShellCheck 0.8.0, `npm test` passed 3573 tests and skipped 42. The change check passed. Could not verify the Docker
  build, the ShellCheck of Debian or the skipped tests.
- 2026-12-26T22:47:35Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `a0bf3325be36fd7f06dddd128ccb5880910a7348` for merging as a delta review from
  `9382e248c6f08f53c54fcf07db1af574a79db489`. Returned `S1` and `C5`. The findings are in
  `.reviews/0183-lint-the-shell-scripts-with-shellcheck/review-2026-12-26T224728Z-openai-gpt-6.2-sol.md`. Did not verify
  the Docker image build or the suite with the Debian package of ShellCheck.
- 2026-12-26T22:47:59Z [Claude Code, anthropic/claude-sonnet-5-6] as the review-merger, merged the reviews of the unit
  at `a0bf3325` into one. Returned `S1` and `C5`. Blocking findings: `S1`, `C5`. The merged review is
  `.reviews/0183-lint-the-shell-scripts-with-shellcheck/merged-2026-12-26T224759Z-anthropic-claude-sonnet-5-6.md`, of
  the source reviews `review-2026-12-26T224707Z-openai-gpt-6.3-astra.md` and
  `review-2026-12-26T224728Z-openai-gpt-6.2-sol.md`. None was left out
- 2026-12-26T22:50:23Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, accepted `S1` and `C5` of the
  merged review of `a0bf3325` by the definition of the orchestrator, which accepts from round 2 the findings the
  implementer agrees with, and fixed them: `C5` in `12d0d5a8` and `S1` in `69716558`. For `S1` the tests cover `-S` with
  an assignment, with `-u` and its operand before `bash` and before `node`, and `--split-string=`. Other forms of the
  command line of `env`, such as options written together as `-iu NAME`, are not tested. `plan.md` is corrected to match
- 2026-12-26T22:50:23Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, regression run of `S1`: at
  `0da0787e`, without the fix, `tests/shell-scripts.test.mjs` failed in 1 test with ShellCheck 0.8.0
- 2026-12-26T22:50:23Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, regression run of `C5`: none, the
  finding is on a setup repeated in the tests, and sharing it changes no behavior
- 2026-12-26T22:50:23Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, on `69716558` with ShellCheck
  0.8.0, `npm test` passed: 3573 tests passed, 42 were skipped and none failed. Without ShellCheck on the `PATH`, the 4
  tests of `tests/shell-scripts.test.mjs` that start it failed, and no other. The ShellCheck of Debian was not run, and
  `sandbox/Dockerfile` was not built
- 2026-12-26T22:52:30Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at `2e176eb9` for merging as
  a delta review from `a0bf3325`. Returned `S1`. The findings are in
  `.reviews/0183-lint-the-shell-scripts-with-shellcheck/review-2026-12-26T225205Z-openai-gpt-6.3-astra.md`. With
  ShellCheck 0.8.0, `npm test` passed 3573 tests and skipped 42. The change check passed. Could not verify the Docker
  build, the ShellCheck of Debian or the skipped tests.
- 2026-12-26T22:52:31Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `2e176eb93d3aed9ecee891c674edc564d66bc1f3` for merging as a delta review from
  `a0bf3325be36fd7f06dddd128ccb5880910a7348`. Returned `S1`. The findings are in
  `.reviews/0183-lint-the-shell-scripts-with-shellcheck/review-2026-12-26T225231Z-openai-gpt-6.2-sol.md`. Did not verify
  the Docker image build or the suite with the Debian package of ShellCheck.
- 2026-12-26T22:52:58Z [Claude Code, anthropic/claude-sonnet-5-6] as the review-merger, merged the reviews of the unit
  at `2e176eb9` into one. Returned `S1`. Blocking findings: `S1`. The merged review is
  `.reviews/0183-lint-the-shell-scripts-with-shellcheck/merged-2026-12-26T225258Z-anthropic-claude-sonnet-5-6.md`, of
  the source reviews `review-2026-12-26T225205Z-openai-gpt-6.3-astra.md` and
  `review-2026-12-26T225231Z-openai-gpt-6.2-sol.md`. None was left out
- 2026-12-26T23:18:18Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, corrected `spec.md` on the human's
  decision on `S1` of the merged review of `2e176eb9`, after the run ended with it open: R1 names the two forms of a
  first line it reads, a program named `sh` or `bash`, or `env` with one of them as its next word, and a file without an
  extension with any other first line is not linted. A decision records a first line that gives `env` an option or an
  assignment as outside the supported usage. The reading of the options, operands and assignments of `env` that
  `d88ac23e` and `69716558` built is thereby more than R1 asks, and its removal is left to the implementer. The spec is
  1230 words, where the approved one was 1077
- 2026-12-26T23:46:57Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, on the prompt of the step, removed
  the reading of the options, operands and assignments of `env`, its test and its lines of `plan.md` in `01c4ca48`, so
  that `S1` of the merged review of `2e176eb9` is settled by `spec.md` as `e86c103c` corrected it. `CONTRIBUTING.md`
  says which first lines are read
- 2026-12-26T23:46:57Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, regression run of `S1`: at
  `d025693e`, without the change, `tests/shell-scripts.test.mjs` failed in 1 test with ShellCheck 0.8.0, which linted a
  file that opens with `#!/usr/bin/env -S bash -eu`
- 2026-12-26T23:46:57Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, reads R1 as telling the form of a
  first line by its program, and for `env` by the next word, and not by what follows them, so that a file that opens
  with `#!/bin/sh -e` is linted, as before. No tracked file has such a line
- 2026-12-26T23:46:57Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, on `01c4ca48` with ShellCheck
  0.8.0, `npm test` passed: 3572 tests passed, 42 were skipped and none failed. Without ShellCheck on the `PATH`, the 4
  tests of `tests/shell-scripts.test.mjs` that start it failed, and no other. The ShellCheck of Debian was not run, and
  `sandbox/Dockerfile` was not built
- 2026-12-26T23:49:00Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `b39d99e95a261d6cb9cc1cea714f6ba106aadf53` for merging as a delta review from
  `2e176eb93d3aed9ecee891c674edc564d66bc1f3`. Returned `C6`. The findings are in
  `.reviews/0183-lint-the-shell-scripts-with-shellcheck/review-2026-12-26T234900Z-openai-gpt-6.2-sol.md`. Did not verify
  the Docker image build or the suite with the Debian package of ShellCheck.
- 2026-12-26T23:49:02Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at `b39d99e9` for merging as
  a delta review from `2e176eb9`. Returned `C6`. The findings are in
  `.reviews/0183-lint-the-shell-scripts-with-shellcheck/review-2026-12-26T234839Z-openai-gpt-6.3-astra.md`. With
  ShellCheck 0.8.0, `npm test` passed 3572 tests and skipped 42. The change check passed. Could not verify the Docker
  build, the ShellCheck of Debian or the skipped tests.
- 2026-12-26T23:49:26Z [Claude Code, anthropic/claude-sonnet-5-6] as the review-merger, merged the reviews of the unit
  at `b39d99e9` into one. Returned `C6`. Blocking findings: none. The merged review is
  `.reviews/0183-lint-the-shell-scripts-with-shellcheck/merged-2026-12-26T234926Z-anthropic-claude-sonnet-5-6.md`, of
  the source reviews `review-2026-12-26T234900Z-openai-gpt-6.2-sol.md` and
  `review-2026-12-26T234839Z-openai-gpt-6.3-astra.md`. None was left out
- 2026-12-26T23:50:35Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, accepted `C6` of the merged review
  of `b39d99e9` by the definition of the orchestrator, which accepts from round 2 the findings the implementer agrees
  with, and fixed it in `65254cc4`: `CONTRIBUTING.md` limits the first-line exclusion to files without an extension. The
  fix is in documentation only, so it has no regression run
- 2026-12-26T23:50:35Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, on `65254cc4` with ShellCheck
  0.8.0, `npm test` passed: 3572 tests passed, 42 were skipped and none failed. The ShellCheck of Debian was not run,
  and `sandbox/Dockerfile` was not built
- 2026-12-26T23:52:27Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at `e7c3c4e4` for merging as
  a delta review from `b39d99e9`. Returned no findings. The review is in
  `.reviews/0183-lint-the-shell-scripts-with-shellcheck/review-2026-12-26T235209Z-openai-gpt-6.3-astra.md`. With
  ShellCheck 0.8.0, `npm test` passed 3572 tests and skipped 42. The change check passed. Could not verify the Docker
  build, the ShellCheck of Debian or the skipped tests.
- 2026-12-26T23:52:32Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `e7c3c4e44a67e2a214f5973eb0f134f5fe3cc959` for merging as a delta review from
  `b39d99e95a261d6cb9cc1cea714f6ba106aadf53`. Returned no findings. The review is in
  `.reviews/0183-lint-the-shell-scripts-with-shellcheck/review-2026-12-26T235219Z-openai-gpt-6.2-sol.md`. Did not verify
  the Docker image build or the suite with the Debian package of ShellCheck.
- 2026-12-26T23:52:47Z [Claude Code, anthropic/claude-sonnet-5-6] as the review-merger, merged the reviews of the unit
  at `e7c3c4e4` into one. Returned no findings. Blocking findings: none. The merged review is
  `.reviews/0183-lint-the-shell-scripts-with-shellcheck/merged-2026-12-26T235247Z-anthropic-claude-sonnet-5-6.md`, of
  the source reviews `review-2026-12-26T235209Z-openai-gpt-6.3-astra.md` and
  `review-2026-12-26T235219Z-openai-gpt-6.2-sol.md`. None was left out
- 2026-12-27T00:44:09Z [human] ran `./sandbox.sh --in-place npm test` from a checkout of the unit's branch, which built
  `sandbox/Dockerfile` and ran the suite with the ShellCheck of Debian: 3572 tests passed, 42 were skipped and none
  failed
- 2026-12-27T00:44:57Z [human] set the unit to implemented, on the review at `e7c3c4e4`. The status is `implemented`

## Amendments
