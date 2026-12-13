# 0171 A test that writes to the developer's trace

## Context

Since 0165, `npx agentrite log` appends a line to the trace of the home it runs in, naming the session, the unit and the
role, from which harness-telemetry is to label the usage of sessions. A session that works on harness-telemetry found
lines in the developer's own trace for a unit that does not exist, from sessions that ran this repository's tests. It
reported that they take a part of the usage of those sessions when it is divided by the times of the lines, which was
not checked for this unit.

## Observed behavior

* A run of `npm test` inside a session of a harness appends a line to the trace of the home it runs in, for the unit
  `0010-a-task` and the role `epic-writer`, with a project in the temporary directory and the id of the session that ran
  the tests
* On 2026-12-13 the developer's trace held 27 lines, of which 12 were such lines, from sessions of Claude Code and
  OpenCode

## Expected behavior

A run of the tests leaves the trace of the home it runs in as it was.

## Steps to reproduce

1. Make an empty directory, `<home>`
2. Outside any session of a harness, run `HOME=<home> CLAUDE_CODE_SESSION_ID=marker npm test`. Inside one, run
   `HOME=<home> npm test`, since `log` writes no line when it finds the sessions of two harnesses
3. `<home>/.local/state/agentrite/.session-trace/trace.jsonl` holds one line, for `0010-a-task` and `epic-writer`

## Root cause

The test `a role file of an extension that roles names is a role of the project`, among the tests of the extensions of
the kit, runs `log` with the environment the tests run in, and so with the developer's home and session id. `log` does
what 0165 asks of it. The test came with 0166, after 0165 had added the trace.

Reproduced on `6525f5fa` on 2026-12-13, with the steps above. The test run alone writes the line, and the whole suite,
3218 tests passed and 4 skipped, writes that one line and no other. The other tests in its file that run `log` do so in
a repository with a home of its own.

## Fix

The test runs the kit's command with a home of its own.

## Requirements

- R1: A run of `npm test` with the session of one harness in its environment leaves the trace of the home it runs in as
  it was, and makes none where there was none
- R2: A regression test fails when a test in the file of the test of the root cause writes to the trace of the home that
  file's tests are run in, with the session of a harness in their environment. It reads and writes nothing in the home
  of the developer who runs it, and fails on the tests as they were before the fix
- R3: The test of the root cause still checks that `log` takes the role of an extension

## Decisions

- The supported usage: a developer or an agent runs the whole suite, or a file of it, on the host or in the sandbox,
  from a terminal or inside a session of a harness
- R1 is on the whole suite and is checked by the steps to reproduce. Their empty home settles it for a home that holds a
  trace too, since `log` reads nothing of the trace and appends the same line whether there is one or not
- R2 guards the one file that broke R1, since that file's tests take about two seconds and the whole suite a minute and
  a half, which a test of the suite cannot run again
- The fix is in the test and not in `log`. Rejected: a `log` that writes no line for a project in the temporary
  directory, which would be a rule in the kit for the sake of its own tests, and would drop the line of a real project
  there
- The fix gives the test a home and does not take the session variables out of its environment, which would have to name
  those of every harness and follow each one added

## Non-goals

- Removing the lines already in a trace. The kit changes nothing in it, by R6 of 0165, and the developer may delete them
  by hand
- How harness-telemetry reads a line whose project is not that of the session, which is its own to decide, by the
  decisions of 0165
- What else a run of the tests leaves in the home, such as the state of Docker's own client

## Beyond the request

1. A guard for every test file and not the one of R2, such as `npm test` giving the whole suite a home of its own. It
   costs a wrapper around the suite, and a file run alone with `node --test` goes around it. Without it, a later test
   that runs `log` with the developer's home adds such lines again, which are seen in the trace by their project in the
   temporary directory and are fixed as here
