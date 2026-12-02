# 0127 Reviewers of a round at the same time

## Context

Unit 0125 lets a round of a definition hold several reviewer steps whose source reviews a review-merger step merges
into one review. The orchestrator runs the steps of a definition one at a time, so a round with two reviewers takes
about as long as both reviews together. The human wants the reviewers of a round to run at the same time. This was
item 1 of "Beyond the request" of 0125, taken as a unit of its own.

Two things keep the reviewers of a round from running at the same time today:

* The orchestrator has no way to run steps at the same time. It runs the items of a list in order, and its lines,
  its end report, `state.json` and a resume all assume one step running at a time
* Each reviewer appends one entry to the unit's `record.md` and commits it alone. Two sessions doing so at the same
  time in one working tree edit the same section of one file and take the same lock of git's index

This unit builds on 0125, and is built after it.

## Requirements

### The definition

1. A definition may hold a group, an item `{ "parallel": { "steps": [...] } }` whose `steps` is a list of two or more
   steps. A group stands in `steps` of the definition or in `steps` of a repeat, and holds no repeat and no group.
2. Every step of a group has the role `reviewer`, and a group is directly followed, in its list, by a step of the
   review-merger. A definition that breaks this is refused before anything runs, in the form of the refusals of a
   definition that `ORCHESTRATOR.md` gives, as is a group of fewer than two steps.
3. Every step of a group is told, in its prompt, that the review-merger merges its review, as 0125's R13 tells a
   reviewer step followed by one.

### Running a group

4. The steps of a group start at the same time, in the working tree of the run, and each is a step of the run as
   any step is: it has its own number, in the order of the group, its own lines before and after it, its own files in
   the run's directory, its own `timeoutMinutes` and its own outcome. The item after the group starts only once
   every step of the group has ended.
5. A step of a group runs in two turns. In the review turn it reviews and saves its review under `.reviews`, and
   changes no file of the working tree and commits nothing. Once every step of the group has ended its review turn,
   the command continues the session of each in turn, in the order of the group, with the record turn: a prompt that
   asks it to append its entry to `record.md` and commit it alone, as the reviewer's role file says, and to give its
   outcome again. The step ends when its record turn ends, and the outcome of the record turn stands for the step's.
   The step's `timeoutMinutes` limits each of its two turns, and not the time it waits between them.
6. A step of a group whose review turn gave no outcome, and whose session is known, is not asked again by itself: its
   record turn asks for the outcome too. A step of a group whose review turn stops the run by the cases of "How a run
   ends", other than by giving no outcome, gets no record turn. The other steps of the group are left to end their
   review turns and get their record turns, and the run stops once they have.
7. A step of a group continues, in a later round of the repeat or in a resume, the session of the same step of the
   group, by its place in the group, and never the session of another step of the run.
8. After every step of a group has ended, the steps are judged in the order of the group, each by the cases of "How a
   run ends", its `stopWhen` among them. The first that stops the run is the step that stopped it.

### What a run shows and keeps

9. While a group runs, every line the command prints of a step of the group names its step's number, and with
   `--follow` so does every message and tool call it prints of one, so that the steps can be told apart. A step's
   lines before and after it, and the lines of its record turn, are printed when they happen.
10. `state.json` holds, while a group runs, which steps of it are running, and the end report lists every step of
    the group, in the order of its numbers.
11. A resume of a run that a step of a group stopped reruns the group, every step of it whose record turn has not
    ended, with the same requirements as a first run of the group. A step of the group whose record turn ended is not
    rerun, and its source review stands.

### The documents

12. `ORCHESTRATOR.md` says what R1 to R11 say, in its sections on the definition, the outcome of a step, how a run
    ends and what `.orchestrator` holds, and gives a definition that runs two reviewers in a group followed by the
    review-merger.

## Decisions

* **One working tree, with the record turns in sequence.** The steps of a group review the same commit in the run's
  working tree. What two sessions cannot do at once is edit `record.md` and commit, so that part alone runs one step
  after another, each continuing its own session. The alternative was a working tree of its own for each step. That
  needs the project's dependencies installed in each, `.reviews` of the project reachable from each, a stable path
  per step for a harness that keeps its sessions by directory, and the record entries of several trees brought
  together on the unit's branch, which git cannot merge without a conflict, since each appends to the end of the
  same section
* **Each reviewer still writes its own entry.** The command could write the entries of a group itself, but a run
  neither commits nor writes `record.md` today, and an entry written by the command would not be the reviewer's
  record of its own review. A record turn costs a short continuation of each session
* **Only reviewers, and only before a review-merger.** A reviewer changes nothing under review but its record entry,
  so reviewers can share a tree. An implementer or a planner writes files and commits, and two of them at once would
  conflict. Two reviews at once that are not merged would leave the run with two last reviews, which 0125 resolves
  only by merging
* **A failed step lets the others finish their review turn.** Stopping them at once would throw away reviews that are
  nearly done, which the resume would have to make again. Their review turns end, and the resume reruns only the
  steps without a recorded review
* **Sessions by place in the group.** The orchestrator keeps a session by role and harness, so two reviewers of a
  group on the same harness would continue one session, in which each would read the other's review. Keeping a
  group's sessions by the step's place in it keeps each reviewer's review its own

## Non-goals

* Running steps of any role but the reviewer at the same time
* A group that is not followed by the review-merger
* A working tree of its own for each step of a group
* A limit on how many steps of a group run at once, beyond the length of the group
* Making the project's suites safe to run twice at once in one working tree

## Beyond the request

1. A working tree of its own for each step of a group, so that suites that cannot run twice at once in one tree can
   still run in a group. It would cost installing the dependencies in each tree, making `.reviews` of the project
   reachable from each, keeping a path per step for the harnesses' sessions, and bringing the record entries of the
   trees together. Without it, a project whose suites interfere when two run at once keeps its reviewers in sequence,
   as 0125 runs them, and sees the interference as failing suites in a review
