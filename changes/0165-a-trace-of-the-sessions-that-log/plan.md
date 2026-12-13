# 0165 A trace of the sessions that log

## Approach

### What each harness says of its session

The variables of R2 are knowledge of a harness, so they go into its module of `scripts/harnesses/`, as a new group
`session` of the harness contract, with two members of kinds the contract has already:

* `session.variables`, of the kind `strings`: the names of the variables by which a process finds itself inside a
  session of the harness. One name each for Claude Code, OpenCode, Codex, Antigravity CLI and Junie, and an empty list
  for Copilot CLI, which was not checked
* `session.read`, of the kind `function`: `(environment) => string | undefined`, the id of the session, or `undefined`
  when the variable is not set, is empty or, for Junie, is not of the form of R3. Copilot CLI's gives `undefined`

Junie's takes the last segment with `posix.basename`, requires it to open with `junie-session-` and removes the
`junie-`. The `harness` of a line is the `name` the module has already, which is the word of R2 for all five. No code
outside the modules names a variable of R2 or a harness.

### The trace

A new module, `scripts/agentrite-session-trace.mjs`, holds what is computed, and touches no file:

* `SESSION_TRACE_DIRECTORY`, `.local/state/agentrite/.session-trace`, relative to a home, the one place the path is
  stated in code, and `sessionTraceFile(home)`, which adds `trace.jsonl`. Neither reads `XDG_STATE_HOME`
* `sessionOf(environment)`: the `{ harness, session }` of the one harness of `HARNESSES` whose `session.read` gives an
  id, and `undefined` for none and for two or more
* `sessionTraceLine(fields)`: the line of R5 as `JSON.stringify` of an object built in the order of R5, with a line
  feed. A role that is `undefined` is written as `null`

The write is in `scripts/agentrite.mjs`, beside `log`, in a function `appendToSessionTrace`. It finds the session first
and returns when there is none. Then it makes the directory with `mkdirSync` and `recursive`, takes the lock
`trace.jsonl.lock` beside the trace with `takeLock`, opens the file to append alone, without waiting, leaves alone what
is no regular file, and writes the line with one `writeSync` of one buffer. A write that was cut short is truncated
away, which the lock makes safe: no other run has appended since (R6). The line starts with a line feed where the file
may be read and does not end with one, as after a run that was killed. The lock is waited for 2 seconds, and one at
least that old is taken to be left by a killed run and removed. `log`'s own lock does not serve here: it is one per
working tree, and a home has one trace for all of them. All of it, `homedir()` among it, is in one `try` whose `catch`
is empty but for the comment that says why (R7). A home that is not an absolute path, as `homedir()` gives for an empty
`HOME`, is a line that cannot be written, and not a path relative to the project.

`log` calls it at both of its ends, with `--no-commit` after `writeFileSync` and with `--message` after
`commitEntryAlone` returned, each before its `console.log` and inside the lock. The instant is computed once, before
`logEntry`, and given to both, so that `time` is the entry's. No refusal and no failed commit reaches either call (R1).

### The sandbox

`startLines` of `scripts/agentrite-sandbox.mjs` prints one more `directory` line, for `SESSION_TRACE_DIRECTORY`, after
those of the harnesses. `container/sandbox.sh` already makes each such directory in the project's log directory as the
developer, mounts it in the home, and hands the list to the build, the Dockerfile already makes each as the agent's, and
`container/entrypoint.sh` already checks the directories above each. So R9 changes no shell code, only the comments and
the one message that say every such directory is of a harness's logs.

What this means for a home volume that exists already: the entrypoint now also checks `.local/state` and
`.local/state/agentrite`. Where the volume lacks them, Docker makes them as root, and the start is refused with the
recovery the entrypoint prints, which removes the volume and with it Claude Code's login and the records of the
orchestrator's runs. A volume in which the orchestrator has run has both and starts as before. This is what R9 asks, as
it is what a project meets that adds a harness, and the directory cannot be left out of the list: the agent could then
not write `.orchestrator-runs` beside the mount. The refusal names its cause and its recovery, so `SANDBOX.md` does not
describe it. The release notes are written at the release and not here.

### Starting a harness without another's session

`environmentOfStart(harness, environment)` in `scripts/agentrite-run.mjs` returns a copy of the environment without the
`session.variables` of every harness of `HARNESSES` but the one named. `run` of `scripts/agentrite.mjs` gives its
`spawnSync` that of `{ ...process.env, ...environment }`. Each step of the orchestrator is a process of `agentrite run`
(`args` of `runGrouped`), so it needs no change of its own.

## Files

- `scripts/agentrite-harness.mjs`: `session` in the type `Harness`, and its two members in `HARNESS_CONTRACT`
- `scripts/harnesses/claude.mjs`, `opencode.mjs`, `codex.mjs`, `agy.mjs`, `junie.mjs`, `copilot.mjs`: `session`
- `scripts/agentrite-session-trace.mjs`: new, as above
- `scripts/agentrite.mjs`: `appendToSessionTrace`, its calls in `log`, and the environment in `run`
- `scripts/agentrite-run.mjs`: `environmentOfStart`
- `scripts/agentrite-sandbox.mjs`: the line of the trace's directory, and the JSDoc of `startLines`
- `package.json`: the new script in `files`
- `container/sandbox.sh`, `container/entrypoint.sh`, `container/Dockerfile`, `container/compose.yml`: the comments on
  the directories mounted from the log directory, and the words of one refusal of the entrypoint
- `tests/agentrite-session-trace.test.mjs`: new
- `tests/sandbox-dev.test.mjs`, `tests/sandbox-project-dockerfile.test.mjs`: the new script among those they copy, as
  `tests/sandbox-wrapper.test.mjs` does too
- `tests/agentrite-harness.test.mjs`, `tests/agentrite-log.test.mjs`, `tests/agentrite-run.test.mjs`,
  `tests/agentrite-orchestrate.test.mjs`, `tests/agentrite-sandbox.test.mjs`, `tests/wrapper-fixture.mjs`,
  `tests/sandbox-wrapper.test.mjs`, `tests/sandbox-unit-run.test.mjs`, `tests/entrypoint-home-owner.test.mjs`,
  `tests/package-documents.test.mjs`, `tests/contracts.test.mjs`: as the tasks say
- `COMMANDS.md`, `SANDBOX.md`, `CONTRACTS.md`, `CONTRIBUTING.md`: as the tasks say

## Tasks

The tests, before the code:

- [x] In `tests/agentrite-harness.test.mjs`, add `session.variables` and `session.read` to the list of the contract's
  members and correct the count in that test's title. Test for each harness the variable of R2 and the id it gives,
  `undefined` for one not set and for an empty one, the example of R3 for Junie, `undefined` for a `JUNIE_TMPDIR` whose
  last segment does not open with `junie-session-`, and no variable and no id for Copilot CLI (R2, R3)
- [x] In the new `tests/agentrite-session-trace.test.mjs`, test `sessionOf` for each harness alone, for none, and for
  two harnesses at once, which gives none. Test `sessionTraceLine` against the line of R5 as a literal string, with
  `variant` and `role` as `null` and as names, and an `author` with a quotation mark and a letter outside ASCII, which
  reads back unchanged. Test `sessionTraceFile` for the path of R8 (R2, R4, R5, R8, R11)
- [x] In `tests/agentrite-log.test.mjs`, let `logIn` take variables to add to `environment(base)`, whose `HOME` is
  the fixture's own, and test that `log` with `--message` and with `--no-commit` each append one line, whose `time` is
  the timestamp in the entry, `project` the project root, `unit` the directory's name and `author` what `--author` gave,
  and that the file and its directory are made when they are missing (R1, R5, R8, R11)
- [x] In the same file, test the line on a variant's branch with a role and on the unit's branch without one, and that
  with `XDG_STATE_HOME` set the line is in the home all the same and nothing is made at `XDG_STATE_HOME` (R5, R8)
- [x] In the same file, test that no trace is made for a run with no session and one with two, for a refused run, as of
  an `implemented` unit, and for a commit a hook refuses (R1, R4)
- [x] In the same file, test that a line already in the trace stays as it was, also one that is no JSON, and that five
  runs of `log` started at once, each in a project of its own with one `HOME` for them all, leave five lines that each
  parse. One project would not do, since its lock lets the runs append one after another (R6)
- [x] In the same file, test that a trace that cannot be written, once with a file where `.session-trace` should be and
  once with an empty `HOME`, leaves the exit status, standard output apart from the commit's hash, standard error and
  the entry as in a run that writes it, and makes nothing in the project. Give git the identity by `GIT_AUTHOR_NAME`
  and its three companions where `HOME` is empty (R7)
- [x] In `tests/agentrite-run.test.mjs`, test `environmentOfStart` for each harness: it keeps the harness's own variable
  and every variable that is of no session, lacks those of the other harnesses, and leaves the object it was given as
  it was. Test by a fake harness that prints the variables of R2 that a start of each harness, interactive and
  headless, with all five set, has its own alone, and a start of Copilot CLI none (R12)
- [x] In `tests/agentrite-orchestrate.test.mjs`, test that a step of a run started with the variables of two harnesses
  set gets that of its own harness and not the other's (R12)
- [x] In `tests/agentrite-sandbox.test.mjs`, expect the `directory` line of the trace once, after those of the
  harnesses, for every subset of the harnesses. In `tests/wrapper-fixture.mjs`, add the directory at the end of what
  `logDirectoriesOf` gives, which carries it into the expected mounts, build arguments and made directories of the
  sandbox's tests, and correct what those state as literals: `logDirectoryHolds`, the call written out for Claude Code
  and OpenCode, and the listing of the log directory of a project of one harness, in `tests/sandbox-wrapper.test.mjs`
  (R9)
- [x] In `tests/sandbox-unit-run.test.mjs`, test that with a trace in the host's own home no `--volume` of the run names
  that directory or one above it as its source, and that the run mounts the log directory's at
  `/home/agent/.local/state/agentrite/.session-trace` (R9)
- [x] In `tests/entrypoint-home-owner.test.mjs`, build `PARENTS` and the list given to `log_directory_parents` from the
  directories the image writes, the trace's among them, and test that a home whose `.local/state/agentrite` another uid
  owns is refused, naming it (R9)
- [x] In `tests/package-documents.test.mjs`, add `scripts/agentrite-session-trace.mjs` to the files of the package,
  after `scripts/agentrite-record-lock.mjs` (R1)
- [x] In `tests/contracts.test.mjs`, add the test of `C32`: a line of `sessionTraceLine` parses to the fields of R5 in
  their order with `version` 1, `sessionTraceFile` gives the path of R8, and the section "agentrite log" of
  `COMMANDS.md` holds that path and every name in `session.variables` of the harnesses (R10)

The code:

- [x] Add `session` to the type `Harness`, its members to `HARNESS_CONTRACT`, and the group to the six modules (R2, R3)
- [x] Write `scripts/agentrite-session-trace.mjs` and add it to `files` of `package.json`, after
  `scripts/agentrite-record-lock.mjs` (R2, R4, R5, R8, R11)
- [x] Write `appendToSessionTrace` in `scripts/agentrite.mjs` and call it at both ends of `log`, with the one instant
  (R1, R6, R7)
- [x] Write `environmentOfStart` in `scripts/agentrite-run.mjs` and use it in `run` of `scripts/agentrite.mjs` (R12)
- [x] Print the `directory` line of the trace from `startLines` (R9)
- [x] Correct the comments of `container/sandbox.sh`, `container/entrypoint.sh`, `container/Dockerfile` and
  `container/compose.yml` that say the directories mounted from the log directory are those of the harnesses' logs
  alone, and in the refusal of `check_log_directory_owners` say that Docker made the directory as root when it mounted a
  directory of the host inside the volume. Name no harness in code, as `tests/sandbox-harness-names.test.mjs` checks
  (R9)

After the review of `c974dd8a`:

- [x] In `tests/agentrite-log.test.mjs`, test that a line after the fragment of a short write stands on a line of its
  own, and that `log` ends and releases its lock with a named pipe where the trace should be (R6, R7)
- [x] In `appendToSessionTrace`, open the trace without waiting, skip what is no regular file, and start a line of its
  own after a fragment (R6, R7)

After the review of `18fb6153`:

- [x] In `tests/agentrite-log.test.mjs`, test that a line written in part leaves no part of it, that `log` waits for the
  lock of the trace and removes one a killed run left, that it appends to a trace it may not read, and that a line after
  a fragment stands on its own, the fragment prepared by the test (R1, R6, R7)
- [x] In `scripts/agentrite.mjs`, append under the lock of the trace, truncate a write cut short and open the trace to
  append alone. Say the lock in the section of `log` of `COMMANDS.md` (R1, R6, R10)
- [x] Give the column "What it does" of the index of `COMMANDS.md` its width back

The documents:

- [x] In the section "agentrite log" of `COMMANDS.md`, describe the trace: when a line is written and when none, the
  table of R2 with its variables and the form Junie's needs, the line with its fields, the path and that it does not
  follow `XDG_STATE_HOME`, that a line that cannot be written is not reported, and that nothing trims the file. Correct
  the sentences there that say what the command reads and writes (R10)
- [x] In the section "agentrite run" of `COMMANDS.md`, say that the harness is started without the session variables of
  the other harnesses, linking to the table, that its own is passed on as it is, and that this holds for every step of
  the orchestrator (R12)
- [x] In "Where things are kept on the host" of `SANDBOX.md`, add the trace's directory to what `<logs>` holds, with
  where it is mounted and that every project has it whatever harnesses it names. Correct there what is said to be
  mounted in every run, what `rm -rf` of the log directory removes, and, under "The home volume", which directories of
  the home are not of the volume while the orchestrator's records are (R9, R10)
- [x] In `CONTRACTS.md`, add `C32`, the line of the session trace and its path, with every field of an entry: written
  by `log`, relied on by harness-telemetry, a `version` that a changed field raises and an added one does not, what
  breaks, that it binds no role, and its test. Correct the line numbers other entries cite in the files this unit
  changed (R10)
- [x] In "Adding a harness" of `CONTRIBUTING.md`, say what `session.variables` and `session.read` ask of a new harness,
  and that one whose variable is not known gives an empty list and no id (R2)

## Verification

- [x] `npm test` passes whole, also when run with `CLAUDE_CODE_SESSION_ID` and `CODEX_THREAD_ID` set, and the runs add
  no line to the trace of the home they run in
- [x] `npm run check-changes` passes, and `npx agentrite wrap --check` on the changed Markdown files
- [x] In a session of a harness of R2, the role's own `npx agentrite log` appends a line with that session's id to
  `~/.local/state/agentrite/.session-trace/trace.jsonl`. In a container started before this unit that file is in the
  home volume, where the mount later covers it
- [x] Logged in `record.md` as left to the human, since the sandbox has no Docker: on a host with Docker,
  `./sandbox-dev.sh` starts with a new home volume, and a `log` in it adds a line to the file under the project's log
  directory. With a home volume that lacks `.local/state/agentrite`, the start is refused with the recovery

## Commit Points

- [x] The change documents, `plan.md` and the entry of `record.md`
- [x] The tests of the tasks above, where only those they add or change for this unit may fail
- [x] In one commit, the code, the files of `container/` and the section "agentrite log" of `COMMANDS.md`, which the
  test of `C32` reads. The commit of the tests covers them all, and every test passes from here
- [x] The other documents
