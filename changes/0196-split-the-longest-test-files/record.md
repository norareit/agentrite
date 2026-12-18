---
kind: task
status: implemented
timestamp: 2026-12-17T21:33:03Z
---

# 0196 Split the longest test files

Split the five test files that take longest, so that `npm test` takes less time. Node runs the files of the suite in
parallel and the tests of a file one after another, so the suite ends no sooner than its longest file. At 9.6.0, on a
host of 16 cores and 32 threads with Docker, it took 90 seconds and kept about four threads busy:

| File | Seconds |
|---|---|
| `tests/agentrite-orchestrate.test.mjs` | 90 |
| `tests/sandbox-wrapper.test.mjs` | 79 |
| `tests/sandbox-unit-run.test.mjs` | 56 |
| `tests/sandbox-project-dockerfile.test.mjs` | 42 |
| `tests/sandbox-variant.test.mjs` | 27 |

In a trial that divided the tests of these files mechanically over 5, 5, 4, 3 and 3 files, the suite took 27 seconds.

## What will be true

* The tests of each of the five files are divided over several files by subject, along the sections the file has. Each
  file is named for its subject and begins with the name of the file it was split from, as
  `tests/agentrite-orchestrate-resume.test.mjs`
* The suite holds the same tests as before, by name and number, with the same assertions. No test is removed, skipped or
  shortened
* What several of the new files need is in a module they share and is not copied into each
* The test of the heartbeat that moves on, the test of the step ended by SIGKILL after 10 seconds, and the pair of tests
  of a step that ignores SIGTERM in a run whose directory is replaced by a link are in three different files. Together
  they wait about 44 seconds
* The images that the tests of a project's `sandbox/Dockerfile` build carry a label whose value is the test process's
  own, and a test prunes only the unnamed images with that value
* The places outside `changes/` that name one of the five files name the file that now holds what they refer to:
  `CONTRACTS.md`, `CONTRIBUTING.md`, `tests/contracts.test.mjs`, and the comments in `container/sandbox.sh`,
  `tests/known-terminal.test.mjs` and `tests/sandbox-wrapper.test.mjs`

## How it is checked

* The names of the tests that run before and after are compared, and are the same
* The full suite passes, and its time before and after is recorded here, on each host it was run on
* On a host with Docker, the files split from `tests/sandbox-project-dockerfile.test.mjs` are run together ten times,
  and no test fails, and the full suite runs with its tests of Docker. The sandbox has no Docker and skips those tests,
  so a unit run in the sandbox leaves this check to the host

What the split gains depends on the cores. In the trial, on the host above, the suite went from 90 to 27 seconds. Under
a limit of 6 CPUs and without Docker, imitated on that host, it went from 102 to 70 seconds, and the CPU limit, not the
longest file, set the time. The split does not lessen the work. 6 was the limit of this repository's sandbox when it was
measured. Task 0197 raised it to 15, and the times under 15 were not measured.

## Decisions

* The label comes with the split because the tests now prune every unnamed image with one label they all share. In the
  trial, one test of a project's `sandbox/Dockerfile` failed once, and passed in three runs of those files alone. That
  one file pruned an image another was using is the likely cause and is not confirmed
* The waits of 10 seconds stay as they are. Making them shorter in a test would take a setting in the kit that only the
  tests use
* The code of the kit does not change
* It is a task and not a feature: the split and the label each have one reading that works, and the other decisions
  above rule work out rather than choose between ways to do it

## Log

- 2026-12-17T21:33:04Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, drafted the task from a measurement of
  the suite and a trial of the split, which the human asked to have written down. The status is `draft`
- 2026-12-17T21:38:10Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, moved the checks that need Docker to
  the host and added the times measured under the limits of the sandbox, after the human asked how the unit fares there.
  The status is `draft`
- 2026-12-17T21:50:43Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `record.md` in full at
  `24744e42`. Findings F1 through F4 are in
  `.reviews/0196-split-the-longest-test-files/spec-review-2026-12-17T215005Z-openai-gpt-6.3-astra.md`. Could not
  independently verify the original per-file timings, thread use, split trial, simulated six-CPU runs or the
  intermittent Docker failure.
- 2026-12-17T21:52:17Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, settled F1 to F4 of the spec review as
  the human decided: recorded why it stays a task, added `container/sandbox.sh` to the places that name the files, dated
  the times under 6 CPUs to the limit of then, which task 0197 raised to 15, and called the longest file a lower bound
  of the suite's time. The status is `draft`
- 2026-12-17T21:53:03Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `record.md` at `5b828697` as a
  delta from `24744e42`. No findings. Saved the review in
  `.reviews/0196-split-the-longest-test-files/spec-review-2026-12-17T215251Z-openai-gpt-6.3-astra.md`. Could not
  independently verify which historical timing runs were made.
- 2026-12-17T22:16:23Z [human] approved the record. The status is `approved`
- 2026-12-17T23:58:04Z [Claude Code, anthropic/claude-opus-5-5] as the planner, wrote the plan against `f6e3b353`: the
  five files split by section into 32 files with a shared module each, the label of the stand-in valued with the test
  process first, and the times of the sections measured here, without Docker. The status is `approved`
- 2026-12-17T23:58:25Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work on the branch
  `task-0196-split-the-longest-test-files`. The status is `in-progress`
- 2026-12-18T00:01:31Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, the label of the stand-in gets no
  test of its own, since the task allows no added test, and is held by the ten runs of the files split from
  `tests/sandbox-project-dockerfile.test.mjs` on a host with Docker
- 2026-12-18T00:23:32Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, split the five files by script
  from their top-level statements, each in a commit of its own. Departures from the plan's line numbers: the first test
  of the wrapper starts at line 197 and the cutting tests of a unit run from line 150, so the ranges of
  `sandbox-wrapper-start` and `sandbox-unit-run-branch` begin there. A helper used by one new file is in it and one used
  by two or more is exported from the shared module, so each shared module holds fewer names than the plan listed. The
  file `tests/agentrite-orchestrate-group.test.mjs` was there before and is not one of the twelve
- 2026-12-18T00:23:32Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer,
  `tests/sandbox-wrapper-versions.test.mjs` took 39 seconds alone, so by the plan's limit of 25 seconds it was divided
  into three: the per-harness cases are in `tests/sandbox-wrapper-versions-harnesses.test.mjs` (23 seconds) and
  `tests/sandbox-wrapper-versions-harnesses-refused.test.mjs` (13 seconds), each with its own copy of the one-line
  header of the loop over `STANDARD`, and the rest, with `tests/wrapper-versions-project.mjs` shared, stays in the
  original name (4 seconds). `CONTRIBUTING.md` names the two files of the loop. No other new file takes more than 23
  seconds alone (`tests/agentrite-orchestrate-directory.test.mjs`)
- 2026-12-18T00:23:32Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, checked at `03587b82` on a host of
  32 CPUs without Docker: the sorted names of the tests of the five files before the split
  (`node --test --test-reporter=tap`, 911 tests, 31 skipped) and of the new files after it are the same, and so are the
  sorted lines holding `assert` of the five files at `f6e3b353` and of the new files and shared modules, but for the
  names of imported and exported helpers. No test of the old files was added, removed or skipped
- 2026-12-18T00:23:32Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, the full suite at `03587b82`, with
  no Docker: `npm test` before the split took 87.5 seconds (3461 tests, 3420 passed, 41 skipped, none failed), and after
  it 39.7 seconds (3461 tests, 3420 passed, 41 skipped, none failed). The five files alone took 85 seconds before.
  `npm run check-changes` passes. The tests of the three files of `tests/sandbox-project-dockerfile-*.test.mjs` were all
  skipped here, as the sandbox has no Docker
- 2026-12-18T00:23:32Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, the checks that need Docker are
  left to the host: running the three files `tests/sandbox-project-dockerfile-*.test.mjs` together ten times with no
  failure, and the full suite with its tests of Docker, which also hold the label of the stand-in. None of the times of
  the five files above was measured under a limit of CPUs
- 2026-12-18T00:27:55Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at `4e559f20` for merging in
  a full review. Returned `P1`, `P2` and `C1`. The findings are in
  `.reviews/0196-split-the-longest-test-files/review-2026-12-18T002718Z-openai-gpt-6.3-astra.md`. The suite and the
  change check passed here. Could not verify the historical and individual file timings or run the Docker checks.
- 2026-12-18T00:28:12Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `4e559f20` for merging as a
  full review. Returned `S1`, `P1`, `P2` and `C1`. The findings are in
  `.reviews/0196-split-the-longest-test-files/review-2026-12-18T002744Z-openai-gpt-6.2-sol.md`. The sandbox suite passed
  with the same 3,461 test names and statuses in 87.6 seconds before and 64.9 seconds after, under a 15-CPU quota. The
  change check passed. Did not verify the Docker runs or repeat the individual file timings.
- 2026-12-18T00:28:47Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `4e559f20` into one. Returned `S1`, `P1`, `P2`, `P3` and `C1`. Blocking findings: `P1`, `C1`. The merged review is
  `.reviews/0196-split-the-longest-test-files/merged-2026-12-18T002846Z-anthropic-claude-sonnet-5-5.md`, of the source
  reviews `review-2026-12-18T002718Z-openai-gpt-6.3-astra.md` and `review-2026-12-18T002744Z-openai-gpt-6.2-sol.md`
- 2026-12-18T00:32:10Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted `S1`, `P1`, `P2`, `P3`
  and `C1` of the merged review of `4e559f20`, as the definition of the orchestrator has it, and fixed them in
  `08344229`. `S1`: the comment of `default_command` in `container/sandbox.sh` names
  `tests/sandbox-unit-run-clone.test.mjs`. `P1`: the section comments the split had dropped, those followed by a blank
  line, are before their sections again. `P2`: the test of the dev shim is in
  `tests/sandbox-project-dockerfile-builds.test.mjs`. `P3`: `roles`, `followed`, `ranOut`, and also `later`, `planner`,
  `roundsOfRepeat`, `BLOCK_PRINTED` and `BUILT_PRINTED`, which had one user each, are in the file that uses them, and
  `asked` is no longer exported. `C1`: the unused imports are removed
- 2026-12-18T00:32:10Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, regression run of `S1`: none, the
  finding is a comment that named the wrong file, and no test reads it
- 2026-12-18T00:32:10Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, regression run of `P1`, `P2`, `P3`
  and `C1`: none, they concern comments, the file a test is in and unused bindings, none of which changes what the suite
  does, and the task allows no added test
- 2026-12-18T00:32:10Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, checked at `08344229` on a host of
  32 CPUs without Docker: `npm test` took 39.6 seconds (3461 tests, 3420 passed, 41 skipped, none failed) and
  `npm run check-changes` passes. The sorted names of the 911 tests of the new files and the sorted lines holding
  `assert` still match those of the five old files, but for imports, names of helpers and comments. A scope-aware pass
  over the new files, by the parser Node holds, reports no unused import and no unused declaration. The checks that need
  Docker are still left to the host
- 2026-12-18T00:34:01Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at `9d7eea8b` for merging as
  a delta review from `4e559f20`. No findings. The review is in
  `.reviews/0196-split-the-longest-test-files/review-2026-12-18T003341Z-openai-gpt-6.3-astra.md`. The suite and change
  check passed here. Could not run the Docker checks.
- 2026-12-18T00:34:18Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `9d7eea8b` for merging as a
  delta review from `4e559f20`. Returned `P1`. The findings are in
  `.reviews/0196-split-the-longest-test-files/review-2026-12-18T003358Z-openai-gpt-6.2-sol.md`. The sandbox suite and
  change check passed. Did not verify the Docker runs.
- 2026-12-18T00:34:35Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `9d7eea8b` into one. Returned `P1`. Blocking findings: none. The merged review is
  `.reviews/0196-split-the-longest-test-files/merged-2026-12-18T003435Z-anthropic-claude-sonnet-5-5.md`, of the source
  reviews `review-2026-12-18T003341Z-openai-gpt-6.3-astra.md` and `review-2026-12-18T003358Z-openai-gpt-6.2-sol.md`
- 2026-12-18T00:36:29Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted `P1` of the merged review
  of `9d7eea8b`, as the definition of the orchestrator has it, and fixed it in `46251789`: the split had put the
  constants and helpers of each new file before its tests, so the statements of the new test files are in their original
  order again, and each section comment opens its section. The commit moves lines alone, as the sorted non-blank lines
  of each file it touches are the same before and after it
- 2026-12-18T00:36:30Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, regression run of `P1`: none, the
  finding is on where comments stand, which changes nothing the suite does
- 2026-12-18T00:36:30Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, checked at `46251789` on a host of
  32 CPUs without Docker: `npm test` took 39.6 seconds (3461 tests, 3420 passed, 41 skipped, none failed), and the
  sorted names of the 911 tests of the new files match those of the five old files. `npm run check-changes` passes. The
  checks that need Docker are still left to the host
- 2026-12-18T00:38:15Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at `e8e0735a` for merging as
  a delta review from `9d7eea8b`. No findings. The review is in
  `.reviews/0196-split-the-longest-test-files/review-2026-12-18T003758Z-openai-gpt-6.3-astra.md`. The suite and change
  check passed here. Could not run the Docker checks.
- 2026-12-18T00:38:22Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `e8e0735a` for merging as a
  delta review from `9d7eea8b`. No findings. The review is in
  `.reviews/0196-split-the-longest-test-files/review-2026-12-18T003805Z-openai-gpt-6.2-sol.md`. The sandbox suite passed
  in 64.1 seconds with the same 3,461 test names and statuses as the baseline, and the change check passed. Did not
  verify the Docker runs.
- 2026-12-18T00:38:37Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `e8e0735a` into one. Returned no findings. Blocking findings: none. The merged review is
  `.reviews/0196-split-the-longest-test-files/merged-2026-12-18T003837Z-anthropic-claude-sonnet-5-5.md`, of the source
  reviews `review-2026-12-18T003758Z-openai-gpt-6.3-astra.md` and `review-2026-12-18T003805Z-openai-gpt-6.2-sol.md`
- 2026-12-18T00:45:01Z [Claude Code, anthropic/claude-opus-5-5] ran the checks of the record that need Docker on the
  host, at `357bff5c`. The three files split from `tests/sandbox-project-dockerfile.test.mjs` ran together ten times,
  each run with 22 tests, none skipped and none failed, in 19 to 21 seconds. The human ran the full suite on the same
  host, with Docker: 3,461 tests, 3,457 passed, 4 skipped and none failed, in 39 seconds, where it took 90 seconds
  before the split
- 2026-12-18T00:47:18Z [human] set the unit to implemented, on the review at `e8e0735a`. The status is `implemented`

