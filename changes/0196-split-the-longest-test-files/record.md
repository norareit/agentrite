---
kind: task
status: in-progress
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

