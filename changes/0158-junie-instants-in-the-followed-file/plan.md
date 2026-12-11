# 0158 Junie's instants in the followed file

## Approach

The regression tests come first and fail. The fix follows them. It changes the harness member `headless.follow`, which
reads one line and keeps no state, into `headless.follower`, which makes the reader of one step's lines. A step that
continues a session needs to know the session before its first line arrives, and has to count lines as they come. The
change of the contract is part of the fix, since it exists only to carry the session to Junie's follower. The other
harnesses take it with no change of what they follow. `ORCHESTRATOR.md` is brought in line last.

### What a resumed run of Junie prints

The spec leaves the plan to settle, from a resumed run of Junie, how a line of an earlier task is told apart from one of
the step's own. On 2026-12-11 the planner ran Junie 26.12.1, build 4289.3, the build in the sandbox, headless in a
scratch project. It ran one session four times: a new task, a resumed task, a resumed task killed after 25 seconds
during a `sleep 120`, and a last resumed task. What it saw:

* Every line has `timestamp`, a number of milliseconds since the epoch. This holds for `session`, `step`, `result` and
  `system` lines alike
* A resumed run prints its `session` line, then the lines of each earlier task of the session in order, then the lines
  of its own task. A reprinted line has the instant of the reprint, a few milliseconds after the `session` line, and not
  the instant of the earlier step. Nothing in a reprinted line marks it as reprinted: its keys and values are those of
  the original, all but `timestamp`
* An earlier task that ended prints its steps and ends with a `step` line whose `name` is `TASK RESULT`. An earlier task
  that was interrupted ends with `{"type":"system","timestamp":…,"message":"Task was interrupted"}`, and the steps it
  had not finished are not printed. No `result` line is reprinted
* A task of the run's own also ends with a `TASK RESULT` step, and then comes the `result` line
* Junie keeps one entry per task of the session, interrupted tasks included, in the JSON array of
  `~/.junie/sessions/<session>/tasks.json`. Before the fourth run that array held three entries, and that run reprinted
  three tasks. The run directory of the 0150 run the spec names agrees with this: step 24 shows 4 `TASK RESULT` calls,
  for 3 earlier tasks and its own, and step 31 shows 5

The stream alone cannot tell where the reprint ends while lines are still arriving, and `--follow` prints events as they
come. So the follower of a step that continues a session reads the number of earlier tasks from `tasks.json` before the
step starts. It then drops every line until it has seen that many ends of a task, a `TASK RESULT` step or a
`Task was interrupted` system line, and follows every line after that. A `result` line is always followed and ends the
dropping, so a count that is too high never costs the step its final response. When `tasks.json` is missing, cannot be
read, holds no JSON or holds no array, the count is 0 and nothing is dropped, which is how the follower behaves today.
The session id that names the directory has already been checked against `SESSION_FORM` by the orchestrator, whether it
came from a step's result or from `state.json` on a resume, so it holds no `/` and no `..`.

Junie and the orchestrator share a home directory, both on the host and in the sandbox, since the orchestrator starts
Junie through `agentrite run` as a child process. So the command's `homedir()` is Junie's home. This is also why
`.junie` is Junie's entry in `sandbox.logDirectories`.

### The member `headless.follower`

```js
follower: (session: string | undefined, readHome: (path: string) => string | undefined) => (line: string) => Followed[]
```

`session` is the session the step continues, and is `undefined` for a step that starts one. `readHome` gives the text of
a file at a path relative to the home directory, or `undefined` when it cannot be read. Claude Code, OpenCode, Codex and
Antigravity CLI give `follower: () => followX`, with the per-line function they have today. `runStep` of
`scripts/agentrite.mjs` makes the step's follower once, before `runGrouped`, from the planned `session` and a `readHome`
that reads `join(homedir(), path)` with `readFileSync` and gives `undefined` on any error. Then it hands each line to
that follower, where it hands each line to `headless.follow` today. The pure computation stays in the harness modules,
and the file is read at the edge, in `scripts/agentrite.mjs`.

### Junie's follower (R1, R2)

In `scripts/harnesses/junie.mjs`:

* `followJunie(line)` reads the instant from the line, as `followOpencode` does: `typeof printed.timestamp === 'number'`
  gives `printed.timestamp`, and anything else gives `undefined`. The step's call, its output text and the `result` text
  all carry that instant. The JSDoc no longer says that Junie prints no instant
* `tasksFile(session)`, which gives the path `.junie/sessions/<session>/tasks.json`, with a comment that records the
  observation above, the build it was made on and its date
* `earlierTasks(text)`: the number of entries of the JSON array in `text`, and 0 for `undefined`, for text that is not
  JSON and for JSON that is not an array. It is pure
* `isTaskEnd(printed)`: true for a `step` line whose `name` is `TASK RESULT`, and for a `system` line whose `message` is
  `Task was interrupted`
* `junieFollower(session, readHome)`: the earlier count is 0 when `session` is `undefined`, and is
  `earlierTasks(readHome(tasksFile(session)))` otherwise. It returns a function that keeps the number of task ends it
  has seen. While that number is below the count, a `result` line raises it to the count and is followed, a task end
  raises it by one and gives nothing, and any other line gives nothing. Once the count is reached, every line goes to
  `followJunie`

## Files

- `scripts/agentrite-harness.mjs`: the `Harness` JSDoc and the `HARNESS_CONTRACT` entry go from `headless.follow` to
  `headless.follower`, whose purpose reads "the reader of what --follow shows of each line a headless run of one step
  printed, from the session the step continues and the files of the home directory"
- `scripts/harnesses/claude.mjs`, `opencode.mjs`, `codex.mjs`, `agy.mjs`: `follower: () => followX`
- `scripts/harnesses/junie.mjs`: the instants and the follower, as above
- `scripts/agentrite.mjs`: `runStep` makes the follower, and a `readHome` that reads below `homedir()`
- `tests/agentrite-outcome.test.mjs`: the follow tests call the new member, and the Junie regression tests
- `tests/agentrite-orchestrate.test.mjs`: the two printer tests call the new member, the printer test covers Junie, and
  the end-to-end test of a resumed Junie session is added
- `tests/agentrite-harness.test.mjs`: the member list names `headless.follower`
- `tests/orchestrate-project.mjs`: `project` gives the commands a `HOME` of a temporary directory of the test and
  returns it as `home`
- `ORCHESTRATOR.md`: the paragraphs on what `--follow` prints of Junie and on the instants

## Tasks

### The regression tests

- [x] In `project` of `tests/orchestrate-project.mjs`, make a temporary directory of the test with
  `temporaryDirectory(testContext, 'agentrite-home-')`, add it as `HOME` to `options.env`, and return it as `home`, so
  that no command a test runs reads the home of the developer who runs the suite. Nothing in the orchestrator's code
  reads the home directory but `recordDirectory`, which takes `XDG_STATE_HOME` first, and the tests already set that
  (R4)
- [x] In `tests/agentrite-outcome.test.mjs`, add a helper `junieFollowed(lines, session, readHome)` that makes
  `junieHarness.headless.follower(session, readHome)` once and gives the events of all `lines` in order. Add a test of
  R1 through it, with no session. A `step` line with `timestamp` 1797023403020 and an `output` gives a call and a text
  that both have `time: 1797023403020`. A `result` line with `timestamp` 1797023414914 gives a text with that time. A
  `step` line with no `timestamp`, and one whose `timestamp` is the string `"1797023403020"`, give `time: undefined`
  (R1, R4)
- [x] In the same file, add a test of R2 with the stream of a resumed session, in the shape the planner recorded:
  `session`. Then two reprinted tasks: `step` `cat a.txt` with output `hello`, `step` `TASK RESULT`, then `system`
  `Task was interrupted` for an interrupted task with no finished step. Then the step's own `step` `wc -c a.txt` with
  output `6 a.txt`, `step` `TASK RESULT` with details `two`, and `result` with result `two`. Each line has a
  `timestamp`. With the session `SESSION` and a `readHome` that gives a two-entry array for
  `.junie/sessions/<SESSION>/tasks.json` and `undefined` for any other path, the lines give exactly the call
  `wc -c a.txt`, the text `6 a.txt`, the call `TASK RESULT`, at their instants, and then the text `two` of the `result`
  line. Also assert that
  `readHome` was asked for that one path (R2, R4)
- [x] In the same test, or one beside it, assert these cases. With no session, the follower follows every line of that
  stream, the reprinted ones among them, and does not call `readHome`. With `tasks.json` missing, holding `not json` or
  holding `{}`, it follows every line. With a four-entry array, which is one more than the three task ends the stream
  holds, it follows nothing until the `result` line and then follows its text (R2, R4)
- [x] In the printer test at line 1495 of `tests/agentrite-orchestrate.test.mjs`, add that a Junie `step` line named
  `Read file`, with `timestamp: Date.UTC(2026, 9, 22, 14, 3, 27)`, followed through
  `junieHarness.headless.follower(undefined, () => undefined)`, prints as `dim('14:03:27 → Read file')` followed by a
  line break. A Junie call has no label, so it gets its own assertion beside the loop (R1, R4)
- [x] In `tests/agentrite-orchestrate.test.mjs`, beside the Junie tests of unit 0129, add the end-to-end test of R1 and
  R2. Use `junieProject`. Write `<home>/.junie/sessions/<JUNIE_SESSION>/tasks.json` holding a one-entry array. Answer
  call 1 with the session line, a step `Read` with output `I read the unit.`, a `TASK RESULT` step and the result
  `No block.`. Answer call 2, the ask again in that session, with the session line, the reprint of call 1's `Read` step
  and its `TASK RESULT`, then a step `Check` with output `I checked the outcome.`, a `TASK RESULT` step and the result
  with the outcome block. Give every line a `timestamp` of the test's choosing, with call 2's own lines at instants
  other than its reprinted ones. Run `orchestrate 0029 --definition junie.json --follow`. Assert that the ask again's
  followed file holds no event of `Read` or `I read the unit.`, and holds `Check` and `I checked the outcome.` with the
  instants of their lines as `time`. Assert that the first step's followed file holds `Read` with its line's instant,
  and that standard output shows `I read the unit.` once (R1, R2, R4)
- [x] Run `npm test`: the new tests of R1 and R2 fail, and so do the existing tests that call the renamed member
  `headless.follower`, since the tests moved to it before the fix

### The fix

- [x] In `scripts/agentrite-harness.mjs`, replace `headless.follow` with `headless.follower` in the `Harness` JSDoc,
  typed as in "The member `headless.follower`", and in `HARNESS_CONTRACT`, with the purpose given under "Files" (R2)
- [x] In `scripts/harnesses/claude.mjs`, `opencode.mjs`, `codex.mjs` and `agy.mjs`, replace `follow: followX` with
  `follower: () => followX` (R2)
- [x] In `runStep` of `scripts/agentrite.mjs`, make `const followLine = headless.follower(session, readHome)` before
  `runGrouped`, and have `line` call `followLine(text)`. Add `readHome(path)` beside it, which returns
  `readFileSync(join(homedir(), path), 'utf-8')` and returns `undefined` when that throws (R2)
- [x] In `scripts/harnesses/junie.mjs`, give `followJunie` the instant of its line, and change its JSDoc to say that
  every event has the line's `timestamp` when the line has one (R1)
- [x] In the same module, add `tasksFile`, `earlierTasks`, `isTaskEnd` and `junieFollower` as in "Junie's follower",
  each with a JSDoc that says what it takes and gives, and give `follower: junieFollower` in the place of
  `follow: followJunie` (R2)
- [x] In the tests, call `harness.headless.follower(undefined, () => undefined)(line)` where they call
  `harness.headless.follow(line)`. In `tests/agentrite-outcome.test.mjs`, do this through a local helper
  `followed(harness, line)` so that each call site stays one call. Do the same at lines 1507 and 1522 of
  `tests/agentrite-orchestrate.test.mjs`. In the member list of `tests/agentrite-harness.test.mjs`, write
  `'headless.follower'` (R2)
- [x] Run `npm test`: every test passes

### The document

- [x] In `ORCHESTRATOR.md`, in the paragraph on what each harness makes known with `--follow`, say that Junie makes
  known each of its steps and its final response at the instant it gives for each. Add that a step of Junie that
  continues a session is followed by its own steps alone, without those Junie prints again of the session's earlier
  tasks, in the terminal and in the followed file alike. In the paragraph on the time, replace "Codex, Junie and
  Antigravity CLI give no instant for a message or a call" with a sentence that names Codex and Antigravity CLI alone
  (R3)
- [x] Run `npx agentrite wrap` on `ORCHESTRATOR.md` and on this unit's Markdown files, and check that `ORCHESTRATOR.md`
  holds no line longer than 120 characters outside a table
- [x] Run `npm test`: every test passes

## Verification

- [x] `npm test` passes at each commit point but the first, where the new tests of R1 and R2 fail and so do the
  existing tests that call the renamed member
- [x] `grep -rn "headless\.follow\b" scripts tests` finds nothing
- [x] `npm run check-changes` passes after the last commit
- [x] Each requirement has a task: R1 and R2 under "The fix" and the regression tests, R3 under "The document", and R4
  under "The regression tests"

## Commit Points

- [x] `bugfix-0158` The regression tests of Junie's instants and of a resumed session's followed events, with a home of
  the tests' own
- [x] `bugfix-0158` Junie's events carry its instants, and a step that continues a session follows its own task alone,
  through the harness member `headless.follower`
- [x] `bugfix-0158` `ORCHESTRATOR.md` says that Junie gives an instant and that a resumed step follows its own task
