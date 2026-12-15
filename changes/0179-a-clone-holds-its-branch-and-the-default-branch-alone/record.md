---
kind: bug
status: implemented
timestamp: 2026-12-15T17:17:49Z
---

# 0179 A clone holds its branch and the default branch alone

## Log

- 2026-12-15T17:18:30Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, wrote `spec.md` on the human's
  request, from the evidence of the first series of variants of `agentrite-variants`, where a variant cloned late read
  another variant's branch. Reproduced it with the kit's `prepare_clone` in a throwaway repository, and found that a
  `--single-branch` clone from the host's path, the fix first outlined, still copies every object of the host, so the
  requirement is on objects and the clone is made by the pack protocol. Raised as BTR1 that `.reviews` and
  `.orchestrator` show a variant the others' work too. Left at `draft` for the human
- 2026-12-15T17:29:20Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, the human decided that BTR1, a
  variant's container seeing only its own files of `.reviews` and `.orchestrator`, is specified as unit 0180 and not in
  this unit. The non-goal on them now names 0180, and BTR1 stays as written, left out
- 2026-12-15T17:30:08Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` in full
  at `1c0e96d8fcf14e80e0cda7d1d51a226cc5c87ceb`. Could not independently verify the external `agentrite-variants`
  sessions or the reported read count. Findings F1, F2, F3, F4 and F5 are in
  .reviews/0179-a-clone-holds-its-branch-and-the-default-branch-alone/spec-review-2026-12-15T172953Z-gpt-6.3-astra.md
- 2026-12-15T17:44:24Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, revised `spec.md` on the human's
  decisions on the spec review of 2026-12-15T172953Z. F1 fixed: R4 now says a resume reads no `defaultBranch` to make
  its clone, while cutting a branch reads it as before. F2 recorded as a limitation, a clone left without
  `origin/<default branch>` by a failed fetch. F3 fixed: R5 holds when the host has a local default branch. F4 fixed:
  the limitation on differing default branches names both outcomes of the change check. F5 fixed: the steps to reproduce
  use `./sandbox.sh` and name no file. The human left BTR2 out. The spec grew by about a hundred words
- 2026-12-15T17:46:50Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `41e4014e31fd2d3e120681927322cb375c5909f2` as a delta from `1c0e96d8fcf14e80e0cda7d1d51a226cc5c87ceb`. Findings F6 and
  F7 are in
  .reviews/0179-a-clone-holds-its-branch-and-the-default-branch-alone/spec-review-2026-12-15T174614Z-gpt-6.3-astra.md
- 2026-12-15T17:48:02Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, revised `spec.md` on the human's
  decisions on the spec review of 2026-12-15T174614Z. F6 fixed: R4 says that a run reads `defaultBranch` when it cuts a
  branch from the default branch, since a variant's branch is cut from the unit's. F7 fixed: the limitation on a failed
  fetch says the resumed clone lacks its dependencies too, so its work fails before the change check reaches the base
- 2026-12-15T17:48:36Z [human] approved the spec. The status is `approved`
- 2026-12-15T17:51:43Z [Claude Code, anthropic/claude-opus-5-5] as the planner, wrote `plan.md` against the tree of the
  unit's branch. A new clone is made by `git clone --no-local --single-branch --no-tags` and the default branch is
  fetched into it before any container, checked on git 2.47.3 in a throwaway repository; a single `git clone` with a
  second refspec fails, so the two calls stay apart. The R7 test of units 0058, 0097 and 0104 changes, since a run that
  makes a new clone now reads `defaultBranch`
- 2026-12-15T17:52:06Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work. The status is
  `in-progress`
- 2026-12-15T18:01:57Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, built the fix: `prepare_clone`
  clones with `--no-local --single-branch --no-tags` and fetches the host's local default branch, `sandbox.sh` reads
  `defaultBranch` for a new clone and refuses with the reader's message, and `SANDBOX.md` says what a clone holds. The
  tests and the first commit point share one commit, `1f5b57ae`, since the tests were staged with the record's first
  entry. On that commit, with the wrapper as it was, the new tests of R1, R2, R3 and R8 and the R4 test failed (4
  failures of 250 in `tests/sandbox-unit-run.test.mjs` and `tests/sandbox-only.test.mjs`), and the changed R7 test
  passed, as the plan expected
- 2026-12-15T18:01:57Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, added work the plan lacked: the
  test that the clone shares no file with the host looked for one loose object, which the pack protocol no longer
  writes, so it compares the inodes of every file of the clone's object store with the host's, and
  `tests/sandbox-dev.test.mjs` writes a valid whole `agentrite.json` for the two unit runs of the shim that make a new
  clone. Nothing outside the unit's own tests changed
- 2026-12-15T18:01:57Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, on the final tree, `npm test`
  reported 3231 passed and 0 failed, and `npm run check-changes` passed. `shellcheck` is not installed here, so it was
  not run, and the R3 case of a host with no local default branch is covered by the renamed `main` test alone
- 2026-12-15T18:07:50Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `118941bb27381761c92bc10b61ec1635d8c6667d` for merging as a full review. Returned `S1`, `S2`, `P1`, `C1` and `C2`. The
  findings are in
  `.reviews/0179-a-clone-holds-its-branch-and-the-default-branch-alone/review-2026-12-15T180656Z-openai-gpt-6.2-sol.md`.
  Did not verify the Docker-dependent tests or run ShellCheck; neither is available here.
- 2026-12-15T18:08:36Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at
  `118941bb27381761c92bc10b61ec1635d8c6667d` for merging as a full review. Returned `S1`, `S2`, `P1`, `P2`, `C1`, `C2`,
  `C3` and `C4`. The findings are in
  `.reviews/0179-a-clone-holds-its-branch-and-the-default-branch-alone/review-2026-12-15T180741Z-openai-gpt-6.3-astra.md`.
  Could not verify the Docker cases, run ShellCheck or inspect the external variant sessions.
- 2026-12-15T18:11:20Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at
  `118941bb27381761c92bc10b61ec1635d8c6667d` for merging as a full review. Returned `P1`, `P2`, `C1`, `C2` and `C3`. The
  findings are in
  `.reviews/0179-a-clone-holds-its-branch-and-the-default-branch-alone/review-2026-12-15T181041Z-anthropic-claude-fable-5-2.md`.
  Did not verify the tests that need Docker, ShellCheck, which is not installed here, what the clone tests do on a git
  newer than 2.47.3, or the sessions of `agentrite-variants`
- 2026-12-15T18:12:12Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `118941bb27381761c92bc10b61ec1635d8c6667d` into one. Returned `S1`, `S2`, `P1`, `P2`, `C1`, `C2`, `C3`, `C4` and
  `C5`. Blocking findings: `S1`, `S2`, `C1`, `C2`, `C3`. The merged review is
  `.reviews/0179-a-clone-holds-its-branch-and-the-default-branch-alone/merged-2026-12-15T181149Z-anthropic-claude-sonnet-5-5.md`,
  of the source reviews `review-2026-12-15T180656Z-openai-gpt-6.2-sol.md`,
  `review-2026-12-15T180741Z-openai-gpt-6.3-astra.md` and `review-2026-12-15T181041Z-anthropic-claude-fable-5-2.md`.
  None were left out
- 2026-12-15T18:18:52Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted by the definition of the
  orchestrator, and not as a decision of the human, `S1`, `S2`, `C1`, `C2` and `C3`, and fixed them: `prepare_clone`
  clones with `--origin origin` and deletes `origin/HEAD`, so that a renamed default remote or a default branch under
  `HEAD/` no longer stops the fetch. The tests of the two, of a run on the default branch itself and of a failed fetch,
  which a `uploadpack.hideRefs` on the host brings about, are added, and the two suites share `reportClone` and
  `assertCloneHolds` of `tests/wrapper-fixture.mjs`, which assert exactly the refs, no tag and the reachable objects.
  Without the `origin` and `origin/HEAD` change the renamed-remote and `HEAD/` tests failed
- 2026-12-15T18:18:52Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted by the definition of the
  orchestrator, and not as a decision of the human, `C4` and `C5`: `SETUP.md` and the comment of `container/sandbox.sh`
  now say a start that makes a new clone reads the whole file, and `SANDBOX.md` has an entry of "When something goes
  wrong" for the failed fetch. Accepted `P1` and `P2` by adding to `plan.md` the work it lacked, and the R4 test covers
  a file lacking `defaultBranch` alone, since the start refuses a missing or invalid file with its own message first
- 2026-12-15T18:18:52Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, on the final tree, `npm test`
  reported 3235 passed and 0 failed
- 2026-12-15T18:22:47Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at
  `fb68848e4cd0baf05be570b6ed4a634c73a734e9` for merging as a delta review from
  `118941bb27381761c92bc10b61ec1635d8c6667d`. Returned `S2`, `P1`, `P3`, `C4` and `C6`. The findings are in
  `.reviews/0179-a-clone-holds-its-branch-and-the-default-branch-alone/review-2026-12-15T182148Z-openai-gpt-6.3-astra.md`.
  Could not verify the Docker cases, run ShellCheck or test Git versions other than 2.47.3.
- 2026-12-15T18:22:59Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `fb68848e4cd0baf05be570b6ed4a634c73a734e9` for merging as a delta review from
  `118941bb27381761c92bc10b61ec1635d8c6667d`. Returned `S2`, `P1`, `C2` and `C4`. The findings are in
  `.reviews/0179-a-clone-holds-its-branch-and-the-default-branch-alone/review-2026-12-15T182219Z-openai-gpt-6.2-sol.md`.
  Did not verify newer Git behavior on the default-branch fetch, the Docker-dependent tests or ShellCheck.
- 2026-12-15T18:30:35Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at
  `fb68848e4cd0baf05be570b6ed4a634c73a734e9` for merging as a delta review from
  `118941bb27381761c92bc10b61ec1635d8c6667d`. Returned `P1`, `P3`, `C4` and `C6`. The findings are in
  `.reviews/0179-a-clone-holds-its-branch-and-the-default-branch-alone/review-2026-12-15T183011Z-anthropic-claude-fable-5-2.md`.
  Did not verify the tests that need Docker, ShellCheck, which is not installed here, or what the clone tests do on a
  git newer than 2.47.3
- 2026-12-15T18:31:11Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `fb68848e4cd0baf05be570b6ed4a634c73a734e9` into one. Returned `S2`, `P1`, `P3`, `C2`, `C4` and `C6`. Blocking
  findings: `S2`, `C2`, `C6`. The merged review is
  `.reviews/0179-a-clone-holds-its-branch-and-the-default-branch-alone/merged-2026-12-15T183111Z-anthropic-claude-sonnet-5-5.md`,
  of the source reviews `review-2026-12-15T182219Z-openai-gpt-6.2-sol.md`,
  `review-2026-12-15T182148Z-openai-gpt-6.3-astra.md` and `review-2026-12-15T183011Z-anthropic-claude-fable-5-2.md`.
  None were left out
- 2026-12-15T18:36:25Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted by the definition of the
  orchestrator, and not as a decision of the human, `S2`: `git clone` creates `origin/HEAD` before it can be deleted, so
  `prepare_clone` now makes the clone by `git init`, `remote add --no-tags -t <branch> origin`, a fetch of the branch
  and `checkout --track -b`, and removes the clone when one of these fails. The failed fetch of the default branch
  leaves the clone, as the spec's limitation says. A test of a run on a branch under `HEAD/`, with and without it as the
  default branch, is added
- 2026-12-15T18:36:25Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted by the definition of the
  orchestrator, and not as a decision of the human, `C2`: `assertCloneHolds` allows an `origin/HEAD` whose symref is one
  of the two remote-tracking branches, by `%(symref)`, and rejects any other. Accepted `C4` (`SETUP.md`), `C6` (the
  closing of the test) and `P1` and `P3` by correcting `plan.md` and the comment of `container/unit-clone.sh`
- 2026-12-15T18:36:25Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, on the final tree, `npm test`
  reported 3236 passed and 0 failed. `shellcheck` is not installed here
- 2026-12-15T18:39:50Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `2140836bcb903591a27140ccc96d6b48b0e1b9eb` for merging as a delta review from
  `fb68848e4cd0baf05be570b6ed4a634c73a734e9`. Returned `S3`, `P1`, `P3` and `C7`. The findings are in
  `.reviews/0179-a-clone-holds-its-branch-and-the-default-branch-alone/review-2026-12-15T183908Z-openai-gpt-6.2-sol.md`.
  Did not verify Git versions newer than 2.47.3, the Docker-dependent tests or ShellCheck.
- 2026-12-15T18:40:00Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at
  `2140836bcb903591a27140ccc96d6b48b0e1b9eb` for merging as a delta review from
  `fb68848e4cd0baf05be570b6ed4a634c73a734e9`. Returned `S3`, `S4`, `S5`, `P1`, `P3` and `C7`. The findings are in
  `.reviews/0179-a-clone-holds-its-branch-and-the-default-branch-alone/review-2026-12-15T183903Z-openai-gpt-6.3-astra.md`.
  Could not verify the Docker cases, run ShellCheck or test Git versions other than 2.47.3.
- 2026-12-15T18:40:40Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at
  `2140836bcb903591a27140ccc96d6b48b0e1b9eb` for merging as a delta review from
  `fb68848e4cd0baf05be570b6ed4a634c73a734e9`. Returned `S3`, `P4`, `C7` and `C8`. The findings are in
  `.reviews/0179-a-clone-holds-its-branch-and-the-default-branch-alone/review-2026-12-15T183956Z-anthropic-claude-fable-5-2.md`.
  Did not verify the tests that need Docker or ShellCheck, which is not installed here
- 2026-12-15T18:41:25Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `2140836bcb903591a27140ccc96d6b48b0e1b9eb` into one. Returned `S3`, `S4`, `S5`, `P1`, `P3`, `P4`, `C7` and `C8`.
  Blocking findings: `S3`, `S4`, `S5`, `C7`. The merged review is
  `.reviews/0179-a-clone-holds-its-branch-and-the-default-branch-alone/merged-2026-12-15T184125Z-anthropic-claude-sonnet-5-5.md`,
  of the source reviews `review-2026-12-15T183908Z-openai-gpt-6.2-sol.md`,
  `review-2026-12-15T183903Z-openai-gpt-6.3-astra.md` and `review-2026-12-15T183956Z-anthropic-claude-fable-5-2.md`.
  None were left out
- 2026-12-15T18:44:42Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, corrected `spec.md` on the human's
  decision, after the run of the orchestrator ran out of rounds: a branch named `HEAD` or under `HEAD/` is a limitation
  outside the supported usage. Round 3 had replaced `git clone` by a hand-built clone to get past such a branch, the
  finding S2 of round 2, and that brought in S3, S4, S5 and C7. Checked with git 2.47.3 and 2.53.0: only the older one
  refuses, and only when the run's branch is under `HEAD/` and checked out on the host. The correction lets the work go
  back to `git clone`
- 2026-12-15T18:47:16Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, on the human's instruction, went
  back to the `git clone --no-local --single-branch --no-tags --origin origin` of `fb68848e` in
  `container/unit-clone.sh` and dropped the hand-built clone, since the spec now records a branch named `HEAD` or under
  `HEAD/` as outside the supported usage. `S2` of round 2 no longer blocks, and `S3`, `S4`, `S5`, `C7` and `C8` of round
  3 go with the clone they were about. Removed the test of a run on a branch under `HEAD/`
- 2026-12-15T18:47:16Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted by the definition of the
  orchestrator, and not as a decision of the human, `P1`, `P3` and `P4`: `plan.md` now describes the clone as built,
  says the R4 test covers a file of `bell`, `modelServer` and `harnesses` alone, and leaves the `shellcheck` box open
  since it was not run. `C2` of round 2 stays fixed: `assertCloneHolds` allows an `origin/HEAD` whose symref is one of
  the two branches. On the final tree `npm test` reported 3235 passed and 0 failed
- 2026-12-15T18:50:54Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `1a4b68ab337b3c547c5381274251d6e11e7c7b05` for merging as a delta review from
  `2140836bcb903591a27140ccc96d6b48b0e1b9eb`. Returned `S5`, `P3` and `P5`. The findings are in
  `.reviews/0179-a-clone-holds-its-branch-and-the-default-branch-alone/review-2026-12-15T184929Z-openai-gpt-6.2-sol.md`.
  Did not verify Git versions newer than 2.47.3, the Docker-dependent tests or ShellCheck.
- 2026-12-15T18:51:13Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at
  `1a4b68ab337b3c547c5381274251d6e11e7c7b05` for merging as a delta review from
  `2140836bcb903591a27140ccc96d6b48b0e1b9eb`. Returned `S5`, `P3` and `P5`. The findings are in
  `.reviews/0179-a-clone-holds-its-branch-and-the-default-branch-alone/review-2026-12-15T185010Z-openai-gpt-6.3-astra.md`.
  Could not verify the Docker cases, run ShellCheck or test Git 2.53.0.
- 2026-12-15T18:59:34Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at
  `1a4b68ab337b3c547c5381274251d6e11e7c7b05` for merging as a delta review from
  `2140836bcb903591a27140ccc96d6b48b0e1b9eb`. Returned `S5`, `S6`, `P3` and `P5`. The findings are in
  `.reviews/0179-a-clone-holds-its-branch-and-the-default-branch-alone/review-2026-12-15T185904Z-anthropic-claude-fable-5-2.md`.
  Did not verify the tests that need Docker, ShellCheck, which is not installed here, or what git 2.53.0 does with a
  branch under `HEAD/`
- 2026-12-15T19:00:13Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `1a4b68ab337b3c547c5381274251d6e11e7c7b05` into one. Returned `S5`, `P3`, `S6` and `P5`. Blocking findings: `S5`,
  `P5`. The merged review is
  `.reviews/0179-a-clone-holds-its-branch-and-the-default-branch-alone/merged-2026-12-15T190012Z-anthropic-claude-sonnet-5-5.md`,
  of the source reviews `review-2026-12-15T184929Z-openai-gpt-6.2-sol.md`,
  `review-2026-12-15T185010Z-openai-gpt-6.3-astra.md` and `review-2026-12-15T185904Z-anthropic-claude-fable-5-2.md`.
  None were left out
- 2026-12-15T19:03:38Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted by the definition of the
  orchestrator, and not as a decision of the human, `S5`: the fetch of the default branch takes `--update-shallow`, and
  a test with a host whose `master` is shallow at a tip the run's branch does not reach fails without it and passes with
  it
- 2026-12-15T19:03:38Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted by the definition of the
  orchestrator, and not as a decision of the human, `S6` and `P3`: removed `remote set-head origin --delete` and the
  test of a default branch under `HEAD/`, which the spec leaves out of the supported usage, and corrected the header
  comment of `container/unit-clone.sh` and `plan.md` to say the fetch is the git command run in the clone. Accepted
  `P5`: removed the `shellcheck` task of `plan.md` and its verification box, since `shellcheck` is not installed in the
  sandbox and cannot be run there. The human is to run it on the host. On the final tree `npm test` reported 3236 passed
  and 0 failed
- 2026-12-15T19:03:42Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, corrects the entry before it: on
  the final tree `npm test` reported 3235 passed and 0 failed, not 3236, since one test was removed and one added
- 2026-12-15T19:06:55Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `101518a9dbae6d6aef112406320cac56e6f5b83f` for merging as a delta review from
  `1a4b68ab337b3c547c5381274251d6e11e7c7b05`. Returned `P6`. The findings are in
  `.reviews/0179-a-clone-holds-its-branch-and-the-default-branch-alone/review-2026-12-15T190502Z-openai-gpt-6.2-sol.md`.
  Did not verify Git versions newer than 2.47.3, the Docker-dependent tests or ShellCheck.
- 2026-12-15T19:07:12Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at
  `101518a9dbae6d6aef112406320cac56e6f5b83f` for merging as a delta review from
  `1a4b68ab337b3c547c5381274251d6e11e7c7b05`. Returned `P6` and `C9`. The findings are in
  `.reviews/0179-a-clone-holds-its-branch-and-the-default-branch-alone/review-2026-12-15T190622Z-openai-gpt-6.3-astra.md`.
  Could not verify the Docker cases, run ShellCheck or test Git versions other than 2.47.3.
- 2026-12-15T19:08:09Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at
  `101518a9dbae6d6aef112406320cac56e6f5b83f` for merging as a delta review from
  `1a4b68ab337b3c547c5381274251d6e11e7c7b05`. Returned `C9` and `P6`. Not verified: the 38 tests that need Docker, which
  the sandbox skips, `shellcheck`, which is not installed in the sandbox, and any git but 2.47.3. The findings are in
  `.reviews/0179-a-clone-holds-its-branch-and-the-default-branch-alone/review-2026-12-15T190745Z-anthropic-claude-fable-5-2.md`
- 2026-12-15T19:08:36Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `101518a9dbae6d6aef112406320cac56e6f5b83f` into one. Returned `P6`, `C9` and `C10`. Blocking findings: `C10`. The
  merged review is
  `.reviews/0179-a-clone-holds-its-branch-and-the-default-branch-alone/merged-2026-12-15T190836Z-anthropic-claude-sonnet-5-5.md`,
  of the source reviews `review-2026-12-15T190502Z-openai-gpt-6.2-sol.md`,
  `review-2026-12-15T190622Z-openai-gpt-6.3-astra.md` and `review-2026-12-15T190745Z-anthropic-claude-fable-5-2.md`.
  None were left out
- 2026-12-15T19:14:13Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted by the definition of the
  orchestrator, and not as a decision of the human, `C10`, `C9` and `P6`: wrapped the header comment of
  `container/unit-clone.sh` again as the file wraps its comments, made the shallow test assert by `assertCloneHolds`,
  which does not depend on the sort order of the refs, and corrected `plan.md` to give the fetch with `--update-shallow`
  and the shallow test. On the final tree `npm test` reported 3235 passed and 0 failed
- 2026-12-15T19:17:22Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `a9bd981a493557e0acdaafc909208e268b925c48` for merging as a delta review from
  `101518a9dbae6d6aef112406320cac56e6f5b83f`. Returned `C11`. The findings are in
  `.reviews/0179-a-clone-holds-its-branch-and-the-default-branch-alone/review-2026-12-15T191549Z-openai-gpt-6.2-sol.md`.
  Did not verify Git versions newer than 2.47.3, the Docker-dependent tests or ShellCheck.
- 2026-12-15T19:17:38Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at
  `a9bd981a493557e0acdaafc909208e268b925c48` for merging as a delta review from
  `101518a9dbae6d6aef112406320cac56e6f5b83f`. Returned `C11`. The findings are in
  .reviews/0179-a-clone-holds-its-branch-and-the-default-branch-alone/review-2026-12-15T191624Z-openai-gpt-6.3-astra.md.
  Could not verify the Docker cases, run ShellCheck or test Git versions other than 2.47.3.
- 2026-12-15T19:24:48Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at
  `a9bd981a493557e0acdaafc909208e268b925c48` for merging as a delta review from
  `101518a9dbae6d6aef112406320cac56e6f5b83f`. Returned `P7`. Not verified: the 38 tests that need Docker, which the
  sandbox skips, `shellcheck`, which is not installed in the sandbox, and any git but 2.47.3. The findings are in
  `.reviews/0179-a-clone-holds-its-branch-and-the-default-branch-alone/review-2026-12-15T192432Z-anthropic-claude-fable-5-2.md`
- 2026-12-15T19:25:09Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `a9bd981a493557e0acdaafc909208e268b925c48` into one. Returned `C11`. Blocking findings: none. The merged review is
  `.reviews/0179-a-clone-holds-its-branch-and-the-default-branch-alone/merged-2026-12-15T192509Z-anthropic-claude-sonnet-5-5.md`,
  of the source reviews `review-2026-12-15T191549Z-openai-gpt-6.2-sol.md`,
  `review-2026-12-15T191624Z-openai-gpt-6.3-astra.md` and `review-2026-12-15T192432Z-anthropic-claude-fable-5-2.md`.
  None were left out
- 2026-12-15T19:36:21Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, on the human's decision, on the
  host, fixed what the suite showed when the human's session ran it with Docker on `5c835d01`: of 3273 tests 1 failed,
  the test of a unit run whose project's file sets `ENTRYPOINT`, in `tests/sandbox-project-dockerfile.test.mjs`, since
  its project's `agentrite.json` held no `defaultBranch` and its new clone was refused for that before the image. The
  test now writes a valid whole `agentrite.json` and the kit's instruction files, as `tests/sandbox-dev.test.mjs` does,
  and the task is added to `plan.md`. `C11`: the fetch command in `plan.md` is given with its refspec apart, so that no
  line passes 120 characters
- 2026-12-15T19:36:21Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, on `e2a74692`, on the host with
  Docker and git 2.53.0, `npm test` reported 3273 tests, 3269 passed, 0 failed and 4 skipped: the two tests that need
  the sandbox image's hooks directory and the two of a pre-release version of Junie that are skipped everywhere.
  `npm run check-changes` passed. ShellCheck was not run, as it is not installed on the host either
- 2026-12-15T19:58:27Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at
  `3319d6cc9168f1f83262c96dff633b3e65758fb0` as a delta review from `a9bd981a493557e0acdaafc909208e268b925c48`. Returned
  `P7` and `C12`. Blocking findings: `C12`. The findings are in
  .reviews/0179-a-clone-holds-its-branch-and-the-default-branch-alone/review-2026-12-15T195804Z-openai-gpt-6.3-astra.md.
  Could not verify the Docker cases, Git 2.53.0 or ShellCheck.
- 2026-12-15T20:03:46Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, applied the delta review of
  `3319d6cc`. `C12`: the setup that gives a unit run a valid whole `agentrite.json` and the kit's instruction files is
  one helper, `writeUnitRunSettings` in `tests/wrapper-fixture.mjs`, which `tests/sandbox-dev.test.mjs` and
  `tests/sandbox-project-dockerfile.test.mjs` call. `P7`: the task of the fixture names R4, and says where the helper is
- 2026-12-15T20:03:46Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, on `d4ae177a`, on the host with
  Docker and git 2.53.0, `npm test` reported 3273 tests, 3269 passed, 0 failed and 4 skipped, the same four as before.
  `npm run check-changes` passed. ShellCheck was not run
- 2026-12-15T20:42:14Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, the reviewer's session for the delta
  from `3319d6cc` ended its turn before its suite had run, and so saved no review and logged none. It reported, as the
  human's session read from it, `C12` and `P7` corrected and one new nonblocking finding: the comment of
  `writeUnitRunSettings` in `tests/wrapper-fixture.mjs` had a line of 121 characters. That comment is wrapped again,
  with no line over 120. On the host with Docker, `tests/sandbox-dev.test.mjs` passed 14 of 14 and
  `tests/sandbox-project-dockerfile.test.mjs` 22 of 22; the change is to a comment alone
- 2026-12-15T20:46:16Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at
  `bcca3df87fc9ffdd39445a9d20c9050282813dca` as a delta review from `3319d6cc9168f1f83262c96dff633b3e65758fb0`. Returned
  no findings. Blocking findings: none. The review is in
  .reviews/0179-a-clone-holds-its-branch-and-the-default-branch-alone/review-2026-12-15T204559Z-openai-gpt-6.3-astra.md.
  Could not verify the Docker cases, Git 2.53.0 or ShellCheck.
- 2026-12-15T21:06:34Z [human] set the unit to implemented, on the review at `bcca3df87fc9ffdd39445a9d20c9050282813dca`.
  The status is `implemented`

## Amendments
