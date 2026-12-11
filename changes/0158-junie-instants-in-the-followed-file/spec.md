# 0158 Junie's instants in the followed file

## Context

A study of why Junie finishes last among the parallel reviewers read the followed files of its steps for their
timing, and found them wrong in two ways. The step's own timing, measured from Junie's logs in its home, is in that
study and not in this unit.

## Observed behavior

* Every event in the followed file of a step of Junie has the instant the orchestrator read it, not the instant Junie
  gives for it
* The followed file of a step of Junie that continues the session of an earlier step of the run opens with the events
  of the earlier steps of the session, all with the instant the step started. In the run
  `2026-12-11T12:13:21Z` of unit 0150, the followed file of step 24, round 4, opens with 181 events at
  `12:15:35Z`, among them the `npx agentrite log` commands of rounds 1 to 3

## Expected behavior

* An event of Junie has the instant Junie gives for it, in the followed file and as `--follow` prints it
* The followed file of a step holds the events of that step alone, also when the step continues a session

## Steps to reproduce

1. Run a definition with a repeat of two or more rounds whose reviewer is Junie, with `npx agentrite orchestrate`
2. Read the followed file of the Junie step of round 2 in the run's directory under `.orchestrator`
3. Its first events are those of round 1, all with one instant, and no event carries an instant of Junie's

## Root cause

* Junie 26.11.4, build 4231.3, prints `timestamp`, the instant in milliseconds since the epoch, on every line of
  `--output-format json-stream`: on the `session` line, on each `step` line and on the `result` line. This was seen
  on all 428 lines of seven headless runs of the reviewer on 2026-12-11. `followJunie` in
  `scripts/harnesses/junie.mjs` reads none of it, and its comment says that Junie prints no instant for a line, so
  the orchestrator gives each event the instant it reads the line, as it does for a harness that gives none
* A resumed session of Junie prints the steps of the session's earlier tasks again before those of the new task, and
  the follower takes them as events of the step. It has not been checked whether the `timestamp` of such a line is
  the instant of the earlier step or that of the reprint

## Fix

The follower of Junie gives each event the instant of its line, and leaves out of a step the lines Junie prints of the
session's earlier tasks.

## Requirements

- R1: Each event that the follower of Junie makes of a line of Junie's stream that holds a `timestamp` has that
  instant, in the followed file and as `--follow` prints it
- R2: The followed file of a step of Junie that continues a session holds no event of a task of the session that came
  before the step
- R3: `ORCHESTRATOR.md` says that Junie gives an instant for its messages and its calls, and no longer names Junie
  among the harnesses that give none
- R4: A regression test feeds the follower of Junie lines with a `timestamp` and checks the instants of R1, and one
  feeds it the stream of a resumed session and checks R2

## Decisions

- The usage is that of the orchestrator's followed files and `--follow`: a developer and the scoring of review rounds
  read when a step's events happened. A line without a `timestamp`, as an older build of Junie may print, keeps the
  instant the command learns of it, as for the harnesses that give none
- How a line of an earlier task is told from one of the step's own is left to the plan, since the instants of the
  reprinted lines were not checked. The plan settles it from a resumed run of Junie

## Non-goals

- Correcting the followed files of runs already recorded
- The timing of Antigravity CLI, which gives no instant either
- Any change to how a step of Junie runs or how long it takes

## Beyond the request

None
