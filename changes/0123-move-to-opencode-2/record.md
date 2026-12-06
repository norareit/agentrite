---
kind: feature
status: implemented
timestamp: 2026-11-27T13:24:19Z
---

# 0123 The kit moves to OpenCode 2

## Log

- 2026-11-27T13:24:19Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, wrote the spec, from OpenCode
  2.4.2 run on the host and in a scratch copy of the kit's sandbox, with the interactive checks the human made there.
  The status is `draft`
- 2026-11-27T14:34:54Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, reviewed `spec.md` and `record.md` in full
  at `0b09add5052c`. Returned `F1`, `F2`, `F3`, `F4`, `F5` and `F6` in
  `.reviews/0123-move-to-opencode-2/spec-review-2026-11-27T143412Z.md`. Did not repeat authenticated model calls,
  permission and plugin event checks, terminal colours or bell, cross-container session or login checks, local
  provider and egress checks, legacy data migration, or shared-server timeout checks
- 2026-11-27T14:38:28Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, checked the spec against "Adding a
  harness" of `CONTRIBUTING.md`, and added the help text of `agentrite run`, the label of the harness versions, the
  default orchestrator's OpenCode step, the commit trailers and the host's move with this repository
- 2026-11-27T14:51:14Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, settled findings of the spec review on
  the human's decisions: `F2` taken, the report checks of requirement 14 under `npx agentrite orchestrate`; `F3` taken,
  an effort with a model that names a variant refused; `F4` taken, the login, its place and the direct commands in
  requirement 13; `F5` nothing of OpenCode 1 carries over, and the checks run with a log directory of their own; `F6`
  the new key kept, with its reason corrected. `ripgrep` is a package of the image, and `BTR2` is left out. `F1` is
  open, with what the terminal client of OpenCode 2 takes added to "What was found"
- 2026-11-27T14:54:41Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, settled `F1` on the human's decision:
  the full terminal client, given its role, model and effort in the configuration of the start, in requirements 5 and 14
  and a decision, with the silent fall-back of an unknown effort recorded as a limitation
- 2026-11-27T15:00:47Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `03d0e24e713e` as a delta from `0b09add5052c`. Returned `F7`, `F8`, `F9` and `F10` in
  `.reviews/0123-move-to-opencode-2/spec-review-2026-11-27T150011Z.md`. Did not check role selection on resume, a
  real provider login or successful completion, terminal colours or bell, legacy data migration, or R14's full kit
  integration
- 2026-11-27T15:08:16Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, settled the findings of the delta spec
  review on the human's decisions: `F7` the resumed interactive session keeping its own role, model and effort recorded
  as a limitation and stated in `COMMANDS.md`; `F8` the configuration of the start read as OpenCode reads it, refused
  when it is no object, and the stale sentence of the decision on `--standalone` corrected; `F9` the check on the host
  made with a scratch OpenCode 2 and scratch data; `F10` no promise and no refusal for the data of OpenCode 1, with its
  conversion by OpenCode 2 added to "What was found"
- 2026-11-27T15:11:32Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `058dfd969f03` as a delta from `03d0e24e713e`. Returned `F11` in
  `.reviews/0123-move-to-opencode-2/spec-review-2026-11-27T151108Z.md`. Did not repeat the 373-session migration,
  interactive role selection, credential migration, or R14's full kit integration
- 2026-11-27T15:16:03Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, settled `F11` of the delta spec review
  on the human's decision: the refusal of an `OPENCODE_CONFIG_CONTENT` that is no object holds for an interactive start
  only, and an empty one is taken as not set. Added, on the human's decisions, how `./sandbox-dev.sh` is given OpenCode
  2 for the checks, by a pin in the working copy that is not committed, and that this unit is merged last, after 0121
  and 0122
- 2026-11-27T15:19:42Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `412f265a0b7e` as a delta from `058dfd969f03`. No new findings. The review is in
  `.reviews/0123-move-to-opencode-2/spec-review-2026-11-27T151917Z.md`. Did not run the OpenCode 2 sandbox build or
  the integration checks of requirement 14
- 2026-11-27T15:25:31Z [human] approved the spec. The status is `approved`
- 2026-12-06T16:56:23Z [Claude Code, anthropic/claude-opus-5-5] as the planner, wrote `plan.md` against `ab705c2`. Three
  members are added to the harness contract and `start.effort` takes the model, so that OpenCode's module holds what
  OpenCode 2 needs. Which file of the bell's plugin directory OpenCode 2 loads is left to a task that finds it in the
  sandbox. `opencode --agent` in `WORKFLOWS.md`, which OpenCode 2's terminal client refuses, is read under R13 as
  becoming `npx agentrite run`
- 2026-12-06T17:30:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work on the branch
  `feature-0123-move-to-opencode-2`. The status is `in-progress`
- 2026-12-06T18:30:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, found the plugin's file without
  the sandbox, since Docker is not in this session: with `@opencode/cli` 2.4.2 installed in a scratch directory and its
  home and XDG directories in a scratch directory, `plugins` naming the plugin's directory by its path, as
  `/tmp/oc2/bell/opencode-plugin`, made OpenCode log `loading plugin` with the entrypoint `index.js` of that
  directory, with no `package.json` in it and no failure logged. The directory form is therefore a path and the file
  `index.js`. Not checked: that the bell rings at the three events in a real turn, since the model call of the
  session reached no server, so the check of requirement 14 for the bell stays for the sandbox with a model
- 2026-12-06T18:31:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, ran `npm test` on the tree of
  commit point 4: 2562 tests passed and none failed. The plugin's tests drive its `setup` with a fake `ctx`, and the
  tests of the wrapper hold the mount of the directory, the environment and `"update": "disable"` as the harness
  module gives them. The Dockerfile's `ripgrep` is held by a test of its text, and not built, since Docker is not
  in this session
- 2026-12-06T19:00:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, read `opencode --agent reviewer`
  and `opencode --agent security-reviewer` of `WORKFLOWS.md` under requirement 13 as becoming
  `npx agentrite run reviewer opencode 0007` and `npx agentrite run security-reviewer opencode 0007`, and the sentence
  after the base flow as saying that step 6 uses `agentrite run`, as the plan says. The login command of `SANDBOX.md`
  is `opencode auth login openai --method chatgpt-headless`: `opencode auth login --help` of `@opencode/cli` 2.4.2
  lists `--method`, and running it on the host, in a scratch home, printed an address and a code. Also checked with
  that scratch OpenCode 2.4.2 on the host: a headless run on the model `opencode/no-such-model` printed an `error`
  event with `error.type` `provider.no-route` and `error.message` `Model unavailable: opencode/no-such-model`, exit 1,
  and `headless.errors` of the module reads it as that message
- 2026-12-06T19:05:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, ran `npm test` on the tree of
  commit point 5: 2562 tests passed and none failed, and `npx agentrite wrap --check` reported nothing to wrap. The
  documents were searched for `--variant=`, `opencode-ai`, `autoupdate`, `session.idle`, `bell-plugin.js` and versions
  of OpenCode below 2: what is left names the sandbox's `--variant`, which is a different thing, and the tests that
  hold OpenCode 1's values as what is refused or no longer read. Commits before this unit's own were not rewritten
- 2026-12-06T19:06:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, did not do the checks of
  requirement 14 that need Docker or a model that answers, since this session has neither: the refusal by
  `./sandbox-dev.sh` with a pin of 1.19.6, the runs of `npx agentrite orchestrate` with a step on a model and effort,
  its resume, its refused call and its follow output, the terminal client in the sandbox and on the host with the
  database, the colours, the bell and the login into a new container, and the removal of the pin. The tests for the
  wrapper and for each part stand in for them only as far as their fakes go. The Verification tasks of `plan.md` stay
  unticked
- 2026-12-06T17:33:35Z [OpenCode, openai/gpt-6.1-sol] as the reviewer, reviewed unit 0123 at `edbceab` in full
  against merge base `ab705c2`. Returned `S1`, `P1` and `C1` in
  `.reviews/0123-move-to-opencode-2/review-2026-12-06T173226Z.md`. Ran `npm test`: 2562 passed, none failed,
  37 skipped; the change check, whitespace check and Markdown wrapping check passed. Could not verify R14's live
  sandbox, answering-model and interactive terminal checks, or the transient artifacts of earlier scratch host runs
- 2026-12-06T20:00:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, answered the review in
  `.reviews/0123-move-to-opencode-2/review-2026-12-06T173226Z.md`, as accepted by the definition of the orchestrator:
  `C1` accepted, the refusal text of OpenCode 2 split into two string literals in `scripts/harnesses/opencode.mjs`
  and in the two tests, with the same resulting text; `P1` accepted, the plugin discovery task of `plan.md` is
  unticked again, since its sandbox and bell check was not run, and the finding of the scratch host stays recorded
  above as partial evidence. `S1` is agreed with and not fixable in this session, which has no Docker and no model
  that answers: it stays open, and the checks of requirement 14 remain for the human. `npm test` on this tree:
  2562 passed, none failed
- 2026-12-06T17:37:35Z [OpenCode, openai/gpt-6.1-sol] as the reviewer, reviewed unit 0123 at `e888ad5` as a delta
  from `edbceab`. Returned the outstanding `S1`, with no new findings, in
  `.reviews/0123-move-to-opencode-2/review-2026-12-06T173556Z.md`, which verifies the corrections of `P1` and `C1`.
  Ran `npm test`: 2562 passed, none failed, 37 skipped; the change check, whitespace check and Markdown wrapping
  check passed. Could not verify R14's live sandbox, answering-model and interactive terminal checks
- 2026-12-06T21:00:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, read the delta review in
  `.reviews/0123-move-to-opencode-2/review-2026-12-06T173556Z.md`: it confirms `P1` and `C1` as corrected and holds
  `S1` open, with no new finding. Nothing was changed in this round, since `S1` needs Docker and a model that
  answers, which this session lacks. The status stays `in-progress`
- 2026-12-06T17:38:48Z [OpenCode, openai/gpt-6.1-sol] as the reviewer, reviewed unit 0123 at `8ca803c` as a delta
  from `e888ad5`. Returned the outstanding `S1`, with no new findings, in
  `.reviews/0123-move-to-opencode-2/review-2026-12-06T173825Z.md`. Only the record changed; production and test files
  are identical to the previous review's tested tree, so the suite was not rerun. The change check, whitespace check
  and Markdown wrapping check passed. R14's live checks remain unverified
- 2026-12-06T18:55:25Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, corrected the spec on the human's
  decision, after the check of requirement 14 found that OpenCode 2's terminal client sends a `--prompt` on `build`
  before it has read the agents, OpenCode's open issue 63192: an interactive start of OpenCode gives no `--prompt`, and
  the kit prints the prompt and waits for Enter before it starts the client. Changed "What was found", requirements 5
  and 14, and added a decision. Printing and starting at once, giving `build` the role's instructions, holding the unit
  for OpenCode's fix and `opencode mini` were weighed and declined by the human
- 2026-12-06T18:56:26Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, took the work over in a session on
  the host, to make the checks of requirement 14 that need Docker, a model that answers and the human. Added to
  `plan.md` the section "The prompt of an interactive start of OpenCode" and its commit point, for the corrected
  requirement 5, and changed the check of the terminal client to the prompt given as the first message
- 2026-12-06T19:01:57Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, built "The prompt of an interactive
  start of OpenCode": the contract's member `start.typedPrompt`, `true` for OpenCode alone, whose session is given no
  `--prompt`, and the command `run`, which prints the prompt and reads its standard input up to a line break before it
  starts such a harness, so that what follows is the harness's. A start whose command is not on the PATH prints the
  prompt and waits before it is refused, as the spawn finds that out. `npm test` passed, 2597 tests
- 2026-12-06T19:10:44Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, found for R10, with OpenCode 2.4.5
  in `./sandbox-dev.sh`, that `plugins` naming the plugin's directory by its plain path,
  `/etc/agentrite/bell/opencode-plugin`, loads it: OpenCode's log has 21 lines of `loading plugin` with the entrypoint
  `file:///etc/agentrite/bell/opencode-plugin/index.js` and no failure to load it, so the directory needs no
  `package.json`. The human heard the bell ring at the end of a turn
- 2026-12-06T19:10:44Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, made the checks of R14 with OpenCode
  2.4.5 in `./sandbox-dev.sh`, on Docker 28.4.0, with a log directory of its own under a scratch `XDG_DATA_HOME`, on a
  scratch unit of a scratch clone of this repository, since the orchestrator starts no run of a unit that is
  `in-progress`. A pin of `OPENCODE_VERSION: 1.19.6` was refused with the message of R3 before anything was built, exit
  1. An orchestrated step of the reviewer on `openai/gpt-6.2-sol` with the effort `low`, run with `--follow`, showed the
  call of the shell and the path of the file it read, exit 0. A step that stopped for the human was resumed in the same
  session, which OpenCode's database records as `reviewer`, `gpt-6.2-sol` and `low`, and which still knew a word given
  before the stop. A step without `--skip-permissions` whose call of the shell a rule of the clone's made OpenCode
  refuse ended the run, exit 3, with the calls reported in its stop. A step on `openai/no-such-model` ended the run with
  `Model unavailable: openai/no-such-model`, exit 3
- 2026-12-06T19:10:44Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, checked the refusals of R5 with
  OpenCode 2.4.5 in `./sandbox-dev.sh`: `--model openai/gpt-6.2-sol#high --effort low` exits 2; an interactive start
  with `OPENCODE_CONFIG_CONTENT=[]` exits 1 and starts no OpenCode; a headless start with it starts OpenCode, which a
  stand-in on the PATH showed with the content unchanged
- 2026-12-06T19:10:44Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, checked the terminal client started
  by `npx agentrite run reviewer opencode` with `--model openai/gpt-6.2-sol --effort low --skip-permissions` in
  `./sandbox-dev.sh` with OpenCode 2.4.5, at `209d5e4`: the command printed the prompt and waited for Enter, and the
  prompt the human gave as the first message ran in the session `ses_db33e945cffeZNnuyVOkD3gR5R`, which OpenCode's
  database records as `reviewer`, `gpt-6.2-sol` and `low`. The human checked that the colours are right and that the
  bell rang when a turn ended. A login with ChatGPT held into a new container. Before the correction of the spec, the
  same start with `--prompt` ran its prompt on `build`, with OpenCode 2.4.2 and 2.4.5, in the sandbox and on the host
- 2026-12-06T19:10:44Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, checked the terminal client started
  by `npx agentrite run reviewer opencode` on the host, at `209d5e4`, with OpenCode 2.4.5 installed in a scratch
  directory, the home and the XDG directories pointed at a scratch directory, Node 26.9.0, and `--model
  opencode/deepseek-v4.1-flash-free --effort high --skip-permissions`: the prompt the human gave as the first message
  ran in the session `ses_db33cc4f2ffeRBxgmbneZssylr`, which OpenCode's database records as `reviewer`,
  `deepseek-v4.1-flash-free` and `high`
- 2026-12-06T19:10:44Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, took the pin out of
  `sandbox/compose.project.yml`, which `git status` shows unchanged. `npm test` and `npm run check-changes` passed
- 2026-12-06T19:17:52Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed unit 0123 at `d1f04b7` as a delta
  from `8ca803c`. Returned `S1`, `P2` and `C2` in `.reviews/0123-move-to-opencode-2/review-2026-12-06T191724Z.md`.
  Ran `npm test`: 2597 passed, none failed, four skipped. The change check, whitespace check and Markdown wrapping
  check passed. Did not independently repeat the live OpenCode 2 sandbox, authenticated model, or interactive host
  checks
- 2026-12-06T19:22:12Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, took C2 of
  `review-2026-12-06T191724Z.md` on the human's decision: the command `run` writes what it prints before the wait for
  Enter whole to standard output before it waits, since a write of `process.stdout` to a pipe, with a terminal on
  standard input, was left at 65536 bytes while it waited. An end-to-end test in a pseudo-terminal of `script`, with the
  output piped, gives Enter only once the line that asks for it has arrived; it failed before the change and passes
  after it. `npm test` passed
- 2026-12-06T19:24:43Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, took P2 of
  `review-2026-12-06T191724Z.md` on the human's decision: the checked task of the argument rows of OpenCode now says
  that "The prompt of an interactive start of OpenCode" took the `--prompt` of the interactive row out again, and the
  task that found the plugin's file names OpenCode 2.4.5, with which the check ran
- 2026-12-06T19:24:43Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, took S1 of
  `review-2026-12-06T191724Z.md` on the human's decision and checked the headless start of R5 with the real OpenCode
  2.4.5 in `./sandbox-dev.sh`, pinned again and on Docker 28.4.0, with a log directory of its own, on a scratch clone at
  `b5e735d`: `npx agentrite run reviewer opencode 0123 --headless` with `OPENCODE_CONFIG_CONTENT=[]` and `--model
  opencode/deepseek-v4.1-flash-free` was not refused by the kit and started OpenCode, which opened the session
  `ses_db330ce2fffeoH6O0tlb9OQIYZ`. OpenCode's own log, and not the kit, gave the diagnostic `rejected configuration
  because its root is not an object` for the source `OPENCODE_CONFIG_CONTENT`, and OpenCode ran on. The model did not
  answer, since the sandbox's firewall does not allow the host of that free model and the call ended in a failed TLS
  handshake, which the check does not depend on. The pin was taken out again, and `git status` shows
  `sandbox/compose.project.yml` unchanged
- 2026-12-06T19:37:33Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, corrected the end-to-end test of C2,
  which failed now and then: it ended the input of `script` at once after Enter, and it compared what the harness wrote
  to standard error, which reaches the terminal outside the pipe, in an order that is not fixed. The test now keeps the
  input open until the command ends and leaves standard error out. It passed 40 runs in a row, and failed with
  `process.stdout.write` put back. `npm test` passed three times in a row
- 2026-12-06T19:40:43Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed unit 0123 at `3a2442b` as a delta
  from `d1f04b7`. Returned `C3` in `.reviews/0123-move-to-opencode-2/review-2026-12-06T194024Z.md`. Ran `npm test`:
  2598 passed, none failed, four skipped. The targeted terminal test, change check, whitespace check and Markdown
  wrapping check passed. Did not independently repeat the live OpenCode 2 sandbox run
- 2026-12-06T19:46:46Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, took C3 of
  `review-2026-12-06T194024Z.md` on the human's decision: the end-to-end test of the wait for Enter gives the wait for
  the end of the command a deadline too, as it gives the wait for the line that asks for Enter, and stops `script` when
  either runs out. With the wait for Enter made endless the test failed after 10 seconds with `run did not end after
  Enter`, and with `process.stdout.write` put back it failed with `run did not print the line that asks for Enter while
  it waited`, neither leaving a process behind. The test passed 20 runs in a row, and `npm test` passed twice
- 2026-12-06T19:51:23Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed unit 0123 at `791d4ed` as a delta
  from `3a2442b`. Returned no new findings in `.reviews/0123-move-to-opencode-2/review-2026-12-06T195049Z.md`.
  Ran `npm test`: 2598 passed, none failed, four skipped. The targeted terminal test, post-Enter deadline probe,
  change check, whitespace check and Markdown wrapping check gave the expected results. Did not rerun the live
  OpenCode 2 sandbox checks
- 2026-12-06T19:53:09Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, set the unit to implemented on the
  human's word that nothing new blocks, after the review at `791d4ed`, `review-2026-12-06T195049Z.md`, returned no
  findings. Every blocking finding of the reviews was decided by the human and every task of `plan.md` is ticked. The
  status is `implemented`

## Amendments
