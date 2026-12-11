# 0159 The reviewer runs the suites in the background

## Context

The reviewer runs the suites on the tree under review, as its role file asks. Junie runs them in the foreground and
waits: over 67 of its reviews of this repository the full suite, about 90 seconds a run, ran 1.8 times a review on
average and took about 23% of the review's time, and twice it ran past Junie's limit of 120 seconds for a command and
was run again. Claude Code and Antigravity CLI already start the suite in the background and go on reading.

Two reviews of Junie on Gemini at high effort, given an instruction to start the full suite in the background at the
outset, write its output to a file and read it from there, took 7.6 and 9.1 minutes on the commit of a past round,
against 11.3 and 11.8 without it. Each ran the suite once, and both returned every finding of weight that the reviews
without it returned. The human asked for the instruction in the reviewer's role, for every harness.

## Requirements

- R1: The reviewer's role file tells the reviewer to start the full suites on the tree under review before it reads
  the code, in the background where its harness can run a command so, with their output written to a file outside the
  working tree, and to go on with the review while they run
- R2: The role file tells the reviewer to take the result of the suites from that file, and to run them again only
  when the tree under review changes
- R3: What the role file says today stays true: the reviewer runs the suites on the tree under review whether or not
  the record claims they passed, and changes nothing under review

## Decisions

- The instruction is in the reviewer's role file, as the human chose, and not in `process.md` or a harness's options.
  It holds for every harness, since the suites take the same time in each and two of the five already run them so.
  The alternatives were the start-up options of Junie alone, which would leave the same wait in OpenCode and Codex,
  and a `prompt` in a project's orchestrator definition, which reaches only orchestrated steps of that project
- The file of the output is outside the working tree, so that the reviewer still changes nothing under review
- A harness that cannot run a command in the background runs the suites in the foreground, as before. The usage is
  that of a reviewer in any of the kit's harnesses
- The change holds in this repository once it releases the kit with it and moves its own copy of the kit to that
  release, as every change to a role file of the kit does

## Non-goals

- The implementer, the planner and the other roles, which run the suites as they do today
- Making the suites themselves faster
- A change to `orchestrator.project.json` or to how the orchestrator starts a step

## Beyond the request

None
