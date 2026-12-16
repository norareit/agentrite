# 0187 The full suites run before a commit, not after every edit

## Context

The last rule of "Testing" in `standards.md`, "After every change, run the end-to-end tests", is read by implementers as
running the whole suite after every edit. In this repository `npm test` runs about 3,300 tests in about 90 seconds. The
human reports that the implementer of 0180 ran it about 20 times and the implementer of 0181 about 10 times, mostly
after a one-line edit by `sed` or Python. That added 15 to 30 minutes of waiting to each implementer step, and the test
output entered the context each time.

The rule is there so that no work is committed, or handed over, without the end-to-end tests having run on it. It was
never meant to make every edit wait for the whole suite.

No other instruction file pushes the same behavior. `roles/implementer.md` asks for the suites on the final tree, after
the last edit, and for tests seen to fail before the code they cover. `roles/reviewer.md` has the reviewer run the full
suites itself. `roles/planner.md` gives the planned tests a commit point of their own, the one where tests may fail.
`roles/specifier.md`, `roles/spec-reviewer.md`, `roles/review-merger.md`, `extra-roles/security-reviewer.md`,
`process.md`, `templates/changes/plan.md` and `templates/project/AGENTS.md` ask for no test run. The plan of 0180 gates
`npm test` at its commit points and asks for no run after each task.

## Requirements

- R1: The rule "After every change, run the end-to-end tests" in "Testing" of `standards.md` is replaced by:

  ```markdown
  * Run the tests that cover a change as you make it, and the full suites before each commit that touches a file
    outside `changes/`
  ```

- R2: No other rule of `standards.md` changes, and no file under `roles/`, `extra-roles/` or `templates/` changes. The
  rules on tests seen to fail before the code they cover, the implementer's run of the suites on the final tree, the
  reviewer's run of the full suites, and end-to-end coverage for new features stay as they are

## Decisions

- The usage: an agent in any role, or in no role, in a project that loads the kit's standards, runs the tests while it
  works and before it commits. R1 says when the tests are run. What a run may show at a commit point, as the tests a
  plan adds for new or changed behavior failing at their own commit point, is in `roles/planner.md` and
  `roles/implementer.md`
- The full suites run before each commit that touches a file outside `changes/`, and not only at the commit points of
  the plan, so that a task, a bug without a plan, a fix after a review and work in no role, which have no commit points,
  are gated too. A commit of a unit's documents alone, as a log entry, changes nothing the suites test and waits for no
  run. Rejected: "at each commit point of the plan", which leaves work without a plan with the final-tree run alone, and
  work in no role with none; and "before each commit", which makes every log entry wait about 90 seconds here
- The run on the final tree is not stated again, since `roles/implementer.md` requires it and its log entry. Work in no
  role is covered by R1 at its last commit, since `process.md` asks for work to be committed before it is submitted
- The rule says "the full suites" and not "the end-to-end tests": a run of the end-to-end tests alone before a commit
  would not show a failing unit test, and `roles/implementer.md` and `roles/reviewer.md` speak of the suites. Which
  suites are the full ones is in the project's documentation, as the first line of "Testing" says
- The rule says "run" and not "pass", as the rule it replaces did, because the tests the plan adds or changes for new or
  changed behavior fail at their own commit point, which "pass" would forbid. R1 does not forbid a commit after a
  failing run, as the rule it replaces did not, and what an agent does about a failure is left to its role
- Which tests cover a change is the agent's judgement, as the test files of the module it changed. The rule names no
  command, since the standards hold for any project and its documentation gives its commands
- The check that "The length of the kit's instructions" in `AGENTS.md` asks for: `git log -S` finds the rule written in
  03112fb7, which has no unit, and moved unchanged in b2b30b85, of feature-0052. Against the text as 03112fb7 wrote it,
  R1 keeps that the end-to-end tests run on work before it is committed, widens them to the full suites, and drops the
  run after every change, which the human asked for. R3 and R4 of 0052 kept the rule's meaning through that move and
  bind no later change. The rule grows from 7 to 24 words
- The kind is a feature: the rule does what it says, and the request is to change it

## Non-goals

- A command or a script that runs the tests that cover a change, or a faster `npm test`
- A change to how this repository's `AGENTS.md` or `CONTRIBUTING.md` describe the suites
- A change to the documents of other units, as the plans of 0180 and 0181
- The copy of the kit under `node_modules/agentrite`, which a release updates

## Beyond the request

1. "The suites" of `AGENTS.md` says how to run one test file in this repository, `node --test tests/<file>.test.mjs`.
   Costs one sentence in a file in scope of "The length of the kit's instructions". Without it, an agent reads the
   command from the `test` script of `package.json`, as it does now for any other project
