---
kind: feature
status: implemented
timestamp: 2026-12-15T17:28:38Z
---

# 0180 A run sees only its own reviews and runs

## Log

- 2026-12-15T17:29:20Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, wrote `spec.md` on the human's
  request, by the layout the human chose: the variant's name moves from the file and the run directory into a directory
  of the run, and a unit run mounts only its own directory of `.reviews` and of `.orchestrator`. Found while specifying
  that the project's log directory and the home volume are shared by every run too, and hold every harness's sessions,
  raised as BTR2. Left at `draft` for the human
- 2026-12-15T17:40:18Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, the human decided that BTR2, a log
  directory and a home of its own for each run, is specified as unit 0181 and not in this unit. The decision and the
  non-goal on them now name 0181, and BTR2 stays as written, left out
- 2026-12-15T17:55:02Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, the human took BTR1, now R9: `runs`
  and `--resume` also take a variant's run in its directory of before the change. Added R10 as the only reading of it
  that works in the sandbox: a variant's container also mounts, read-only at their own paths, its own review files and
  run directories of before the change, since without them its resume finds a run it cannot reach and its implementer
  cannot read the findings its record names. Replaced the limitation that a series under way must end before the update
  by a decision, and recorded that a run on the unit's branch still sees its variants' files of before the change. The
  spec grew from 1240 to 1403 words
- 2026-12-15T17:58:26Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` in full
  at `79d9304d1a469d6479d6f1de90c9f796b1d94c1e`. Findings F1, F2, F3 and F4 are in
  `.reviews/0180-a-run-sees-only-its-own-reviews-and-runs/spec-review-2026-12-15T175745Z-openai-gpt-6.3-astra.md`. Could
  not independently verify the incident in `agentrite-variants` or the contents of the harness sessions described in
  BTR2
- 2026-12-15T18:01:03Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, processed the spec review of
  2026-12-15T17:57:45Z. F2 fixed: R4 also mounts `.reviews/security-accepted.md` read-only, with a decision on why,
  since the security reviewer reads it in a unit review. F3 fixed by R11: the host's `.orchestrator/.gitignore` holds
  `*` after a unit run, and the clone's copy ignores itself. F4 fixed: R4 names the files of R10 and the list as its
  exceptions. F1, which kit a variant under way runs after the update, is put to the human, since an old kit in the
  clone would write where nothing is mounted
- 2026-12-15T18:07:11Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, the human decided F1 of the spec
  review is recorded as a limitation: a series of variants under way is finished before the kit is updated, and the
  release notes say so. With that, the human dropped R9 and R10, which served only such a series, and BTR1 is left out
  again, as it was first written. R11 keeps its number. The spec is at 1497 words
- 2026-12-15T18:08:18Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `b7c99447f1c5faa39e76aa61440f51fd747d9465` as a delta from `79d9304d1a469d6479d6f1de90c9f796b1d94c1e`. Finding F5 is
  in `.reviews/0180-a-run-sees-only-its-own-reviews-and-runs/spec-review-2026-12-15T180754Z-openai-gpt-6.3-astra.md`.
  Could not independently verify the project count or the timing of the series in the upgrade limitation
- 2026-12-15T18:09:08Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, processed the delta spec review of
  2026-12-15T18:07:54Z. F5 fixed: BTR1 no longer says that moving a run's directory by hand recovers it, since the
  orchestrator keeps the record a resume needs by the path of the run's directory, and names starting the runs again as
  the recovery. BTR1 stays left out, under its number
- 2026-12-15T18:09:41Z [human] approved the spec. The status is `approved`
- 2026-12-15T21:14:31Z [Claude Code, anthropic/claude-opus-5-5] as the planner, wrote `plan.md` against the tree of the
  unit's branch at `5f3e483a`. One name, the unit's directory with `--<name>` for a variant, gives a run its directory
  of `.reviews` and of `.orchestrator`, built by `ownDirectoryName`, the renamed `statusTitle`, in the scripts and by
  `own_directory_of_branch` in the wrapper. Built as the only readings that work: the wrapper follows no link at the
  directories and the list it mounts, as `AGENTS.md` asks of host code on `.reviews` and `.orchestrator`, and removes
  the empty mount point of the list it made, so that the clone is not kept for it; a variant's run of before the change
  is not listed at all rather than as a run of the unit's branch. The entry of `.reviews/.gitignore` in "When something
  goes wrong" of `SANDBOX.md` is to be rewritten, since its cases no longer occur
- 2026-12-15T21:15:02Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work. The status is
  `in-progress`
- 2026-12-15T21:23:58Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, added two things to `plan.md`.
  `selectRuns` ordered the runs of one unit and instant by their directory's path, which would now put the variants
  before the unit's branch, so it orders them by variant, the unit's branch first, as `runs` did before.
  `tests/agentrite-orchestrate-group.test.mjs` builds an end report of its own, and gives it the new `ownDirectory`
- 2026-12-15T21:33:59Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, moved the change of `process.md`
  into the commit of the wrapper, since the test of C12 reads it and that commit is to pass `npm test`. Built the
  wrapper's checks of the host's side, the two directories, the `.gitignore` and a link at the list, before the clone is
  made, so that a refused start leaves no new clone, which the next start would resume without installing its
  dependencies
- 2026-12-15T21:36:26Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, reworded text of `process.md` and
  the role files. Checked against the commits `git log -S` names for it: 31855bdf (unit 0047, whose variant file names
  R1 replaces, and whose rule that a role takes findings only from its own run is kept), 128f725e (unit 0052), 51baad6b
  (bugfix 0108, R1 and R2), e4c9fc03 (unit 0121), 5d824eae and 70fbcb37 (unit 0125, R6 and R11), and 03112fb7, which has
  no unit, for the text of `roles/reviewer.md` as it wrote it. Meaning, conditions and strength are kept, but where this
  spec replaces them
- 2026-12-15T21:37:56Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, rewrote the entry of
  `.reviews/.gitignore` in "When something goes wrong" of `SANDBOX.md`. The cases of the host's file seen over the
  clone's (shown as deleted, the clone kept for it, git on the host refusing to overwrite it) are removed, since a unit
  run no longer mounts the host's `.reviews` as a whole and they no longer occur
- 2026-12-15T21:39:48Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, finished the implementation. On
  the tree of c38f7192, `npm test` passes with 3255 passing, 0 failing and 39 skipped, those that need Docker among the
  skipped, `npm run check-changes` passes, and the plan's `grep` finds nothing. The sandbox has no Docker, so `npm test`
  has not run on a host with Docker: the end-to-end test of R8 and the other Docker tests of
  `tests/sandbox-variant.test.mjs`, `tests/sandbox-orchestrator-mount.test.mjs` and `tests/sandbox-unit-run.test.mjs`
  are unverified, left for the human, and their task in `plan.md` stays unticked. `shellcheck` is not installed here, so
  the changed shell scripts were not run through it
- 2026-12-15T21:45:14Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `a9428058f1acd2b1f3b834d128491db99dd7510e` for merging as a full review. Returned `S1`, `S2`, `C1` and `C2`. The
  findings are in
  `.reviews/0180-a-run-sees-only-its-own-reviews-and-runs/review-2026-12-15T214445Z-openai-gpt-6.2-sol.md`. Did not
  verify the Docker-only tests, including the end-to-end test of R8.
- 2026-12-15T21:45:43Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at `a9428058f1ac` for merging
  as a full review. Returned `S1`, `P1`, `C1`, `C2`, `C3` and `C4`. The findings are in
  `.reviews/0180-a-run-sees-only-its-own-reviews-and-runs/review-2026-12-15T214501Z-openai-gpt-6.3-astra.md`. Could not
  verify the Docker tests, including R8, or run ShellCheck.
- 2026-12-15T21:50:08Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at
  `a9428058f1acd2b1f3b834d128491db99dd7510e` for merging, as a full review. Returned `S1`, `S2`, `P1`, `P2`, `C1`, `C2`,
  `C3`, `C4` and `C5`. The findings are in
  `.reviews/0180-a-run-sees-only-its-own-reviews-and-runs/review-2026-12-15T214957Z-anthropic-claude-fable-5-2.md`. Did
  not verify the tests that need Docker, the end-to-end test of R8 among them, since the sandbox has none, nor the
  changed shell scripts with `shellcheck`, which is not installed here
- 2026-12-15T21:51:28Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `a9428058f1acd2b1f3b834d128491db99dd7510e` into one. Returned `S1`, `S2`, `S3`, `S4`, `P1`, `P2`, `C1`, `C2`, `C3`,
  `C4`, `C5`, `C6`, `C7` and `C8`. Blocking findings: `S1`, `S2`, `S3`, `C1`, `C2`, `C3`, `C5`. The merged review is
  `.reviews/0180-a-run-sees-only-its-own-reviews-and-runs/merged-2026-12-15T215127Z-anthropic-claude-sonnet-5-5.md`, of
  the source reviews `review-2026-12-15T214445Z-openai-gpt-6.2-sol.md`,
  `review-2026-12-15T214501Z-openai-gpt-6.3-astra.md` and `review-2026-12-15T214957Z-anthropic-claude-fable-5-2.md`.
  None was left out
- 2026-12-15T21:53:07Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted `S1`, `S2`, `S3`, `P1`,
  `P2`, `C1`, `C2`, `C3`, `C4`, `C5`, `C6`, `C7` and `C8` of the merged review of a9428058, by the definition of the
  orchestrator, and added tasks for them to `plan.md`
- 2026-12-15T21:53:07Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, proposed to decline `S4`: R5 takes
  a unit's branch as `process.md` names it, whose directory is `<number>-<kebab-name>`, and the wrapper's shape is that
  form. A branch of another form gets neither directory and the wrapper says so before the run starts. What the name is
  made of goes into the arguments of Docker's `--volume`, so admitting every character the kit's commands take for a
  unit's directory would need rules of its own on which of them are safe there, for names no rule of the kit gives
- 2026-12-15T22:03:18Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, fixed the accepted findings. The
  tests of C2, C6 and C7 were committed before their fixes, and the four that were then added failed on that commit: the
  resume test with a `TypeError` for `C2`, and three tests of `tests/sandbox-unit-run.test.mjs` for `C6` and `C7`. `C4`
  is fixed in the lines that `C7` rewrote and replaced. `C7` takes the list's mount point out by what it is, empty and
  not committed by the branch, in place of the run remembering that it made it
- 2026-12-15T22:03:18Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, for `S1`, `S2` and `S3`, corrected
  `SANDBOX.md`, `ORCHESTRATOR.md`, `COMMANDS.md` and `extra-roles/security-reviewer.md`. The reworded sentence of the
  last was checked against fce5e643 (unit 0101), which wrote it: the list is still read from the tree the reviewer runs
  on. For `P1`, checked the lines `CONTRACTS.md` cites of the files the unit changed and corrected those that held
  something else, also beyond the four the finding names. For `P2`, took the section of `SANDBOX.md` that stays as it
  was out of the list of files of `plan.md`
- 2026-12-15T22:06:38Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, finished the fixes of the first
  review. On the tree of dfe42f1c, `npm test` passes with 3260 passing, 0 failing and 39 skipped,
  `npm run check-changes` passes, and the plan's `grep` finds nothing. The tests that need Docker have still not run,
  the end-to-end test of R8 among them, and the changed shell scripts have not been run through `shellcheck`, which is
  not installed here
- 2026-12-15T22:31:11Z [human] decided the proposed decline of `S4`: declined
- 2026-12-15T22:36:55Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at `62386f7a1a68` for merging
  as a delta review from `a9428058f1ac`. Returned `S5` and `C9`. The findings are in
  `.reviews/0180-a-run-sees-only-its-own-reviews-and-runs/review-2026-12-15T223616Z-openai-gpt-6.3-astra.md`. Could not
  run the Docker tests, including R8, or ShellCheck.
- 2026-12-15T22:36:55Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `62386f7a1a688ae663adcc16b9087651ff58bdd3` for merging as a delta review from
  `a9428058f1acd2b1f3b834d128491db99dd7510e`. Returned `S1`, `S5` and `C9`. The findings are in
  `.reviews/0180-a-run-sees-only-its-own-reviews-and-runs/review-2026-12-15T223623Z-openai-gpt-6.2-sol.md`. Did not
  verify the Docker-only tests, including the end-to-end test of R8.
- 2026-12-15T23:03:35Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at
  `62386f7a1a688ae663adcc16b9087651ff58bdd3` for merging, as a delta review from
  `a9428058f1acd2b1f3b834d128491db99dd7510e`. Returned no findings. The review is in
  `.reviews/0180-a-run-sees-only-its-own-reviews-and-runs/review-2026-12-15T230335Z-anthropic-claude-fable-5-2.md`. Did
  not verify the tests that need Docker, the end-to-end test of R8 among them, since the sandbox has none, nor the
  changed shell scripts with `shellcheck`, which is not installed here
- 2026-12-15T23:04:06Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `62386f7a1a688ae663adcc16b9087651ff58bdd3` into one. Returned `S1`, `S5` and `C9`. Blocking findings: `S1`, `S5`.
  The merged review is
  `.reviews/0180-a-run-sees-only-its-own-reviews-and-runs/merged-2026-12-15T230406Z-anthropic-claude-sonnet-5-5.md`, of
  the source reviews `review-2026-12-15T223616Z-openai-gpt-6.3-astra.md`,
  `review-2026-12-15T223623Z-openai-gpt-6.2-sol.md` and `review-2026-12-15T230335Z-anthropic-claude-fable-5-2.md`. None
  was left out
- 2026-12-15T23:06:39Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted `S1`, `S5` and `C9` of
  the merged review of 62386f7a, by the definition of the orchestrator, and added tasks for them to `plan.md`
- 2026-12-15T23:11:22Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, fixed `S1`, `S5` and `C9`. `S1`:
  `ORCHESTRATOR.md` and `SANDBOX.md` say which directories a unit run mounts, and claim no filter on what they hold.
  `C9`: the wrapper takes the accepted-findings list's mount point out of the clone only after a run that mounted the
  list; its new test failed before the change (1 of 242) and passed after it. Still so: a list removed on the host
  between a detached run and its resume leaves the empty mount point, which keeps the clone, and an empty list on the
  host that a run commits leaves the clone kept with the file deleted. `S5`: the test of what a run lists and reads
  expects the clone's `.orchestrator/.gitignore`, which the fix of `C6` added and which I had not checked against that
  test. Its expectations matched the two `find` commands run on a stand-in for the mounts; the test itself needs Docker
  and has not run
- 2026-12-15T23:11:22Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, on the tree of 07617b7f,
  `npm test` reported 3300 tests, 3261 pass, 0 fail, 39 skipped, and `npm run check-changes` passed. The sandbox has no
  Docker, so the tests that need it, those of `tests/sandbox-variant.test.mjs` and
  `tests/sandbox-orchestrator-mount.test.mjs` among them, are unverified. A correction of the earlier entries:
  `tests/sandbox-unit-run.test.mjs` holds no test that needs Docker, so its tests did run here
- 2026-12-15T23:14:47Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `6bb04dc426f45a7a45800493261035ff15a72b3f` for merging as a delta review from
  `62386f7a1a688ae663adcc16b9087651ff58bdd3`. Returned `C9`. The findings are in
  `.reviews/0180-a-run-sees-only-its-own-reviews-and-runs/review-2026-12-15T231253Z-openai-gpt-6.2-sol.md`. Did not
  verify the Docker-only tests, including the end-to-end test of R8.
- 2026-12-15T23:15:51Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at
  `6bb04dc426f45a7a45800493261035ff15a72b3f` for merging as a delta review from
  `62386f7a1a688ae663adcc16b9087651ff58bdd3`. Returned `P3` and `C9`. The findings are in
  `.reviews/0180-a-run-sees-only-its-own-reviews-and-runs/review-2026-12-15T231520Z-openai-gpt-6.3-astra.md`. Could not
  run the Docker tests, including R8, or ShellCheck.
- 2026-12-15T23:30:04Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at
  `eb41cc08302338955554c43a4a3270f3424c0694` as a delta review from `62386f7a1a688ae663adcc16b9087651ff58bdd3`, the
  commit of the last merged review, and not for merging. Returned `C9`. Blocking findings: none. The findings are in
  `.reviews/0180-a-run-sees-only-its-own-reviews-and-runs/review-2026-12-15T232922Z-anthropic-claude-fable-5-2.md`. Did
  not read the two source reviews of `6bb04dc426f45a7a45800493261035ff15a72b3f`, which are not merged. Did not verify
  the tests that need Docker, the end-to-end test of R8 among them, since the sandbox has none, nor the changed shell
  scripts with `shellcheck`, which is not installed here
- 2026-12-16T00:03:39Z [Claude Code, anthropic/claude-opus-5-5] on the human's request, ran `npm test` on the host, with
  Docker 28.4.0, on the tree of `355b8aac`: 3300 tests, 3296 passing, 0 failing and 4 skipped, the skipped ones being of
  pre-release versions of Junie. The tests that need Docker ran, those of `tests/sandbox-variant.test.mjs`,
  `tests/sandbox-orchestrator-mount.test.mjs` and `tests/sandbox-unit-run.test.mjs` among them, with the end-to-end test
  of R8. Ticked the task of `plan.md` for it. `shellcheck` is not installed on the host either, so the changed shell
  scripts have still not been run through it
- 2026-12-16T00:03:39Z [Claude Code, anthropic/claude-opus-5-5] the human decided to leave `C9` and `P3` of the reviews
  of round 3 open. Neither blocks: `C9` needs a run that commits a file at the path of the list of accepted risks while
  the host has none, and `P3` asks only that the record name a commit the reviewer reproduced the failure on, `8fc2d65f`
- 2026-12-16T00:05:25Z [human] set the unit to implemented, on the review at `eb41cc08302338955554c43a4a3270f3424c0694`.
  The status is `implemented`

## Amendments
