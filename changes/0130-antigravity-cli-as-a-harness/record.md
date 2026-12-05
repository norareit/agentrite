---
kind: feature
status: implemented
timestamp: 2026-12-03T17:40:29Z
---

# 0130 Antigravity CLI as a harness

## Log

- 2026-12-03T17:40:29Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master` at `05d0006`, on the
  human's request to add Junie CLI and Antigravity CLI as harnesses, as two units, with 0129 for Junie CLI. Read the
  Antigravity FAQ, its Additional Terms, and its documentation of the CLI's installation, headless mode, rules,
  subagents, hooks and settings. Checked `agy` 1.5.23 on the host and in throwaway containers of `node:26-trixie` as a
  user who is not root, with a DNS resolver that logged the names looked up, logged in to a free Google account of the
  human's through the pasted code: the installer and its manifest, `--help`, runs without a login, a review run, runs
  with `play.googleapis.com` and `lh3.googleusercontent.com` blocked, a forced refresh of the token, a model and an
  effort together, a command and a write in the default mode and in `plan` mode, instructions in `AGENTS.md`,
  `.agents/AGENTS.md` and an imported file in an untrusted directory, a custom agent in `.agents/agents/` as the main
  session, an unknown agent, `stream-json`, and a continued conversation. The human decided the latest release,
  checked, and the role through the opening words. Wrote `spec.md`. The status is `draft`
- 2026-12-04T14:10:17Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on the human's request brought the
  spec in line with how the spec review of 0129 was settled: requirement 3 imports the process and the standards in use
  with the notices of the other harnesses, requirement 4 starts a session with `--prompt-interactive` and a headless run
  with `--print` and gives `--skip-permissions` for both, requirement 8 adds the label and that a project cannot hold a
  version, requirement 14 keeps the trailer check as it is, requirement 15 makes `agy`'s own agents an exception,
  requirement 18 is new for "Adding a harness", and requirement 19 tests what they add. The human decided that a version
  a project holds is a limit. The status is `draft`
- 2026-12-04T14:27:39Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on the human's request brought the
  spec in line with how the delta spec review of 0129 was settled: requirement 3 says what `init` and `refresh` each do
  with a missing file, requirement 5 allows a run with no `init` line and names the headless run `agy --print` as
  requirement 4 does, and the context says that `--dangerously-skip-permissions` was tried in a headless run only. The
  status is `draft`
- 2026-12-04T20:19:02Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, Reviewed `spec.md` and `record.md` in full
  at `7bf97fd`. Findings F1 to F9 are in
  `.reviews/0130-antigravity-cli-as-a-harness/spec-review-2026-12-04T201807Z-openai-gpt-6.2-sol.md`. Checked `agy`
  1.5.23 help, logged-out behavior and unknown-agent output, and read the vendor manifest and documentation. Did not
  verify the date of the terms change, effective telemetry, successful login or token refresh, sandbox egress, live
  rules or hooks, cross-container resume, interactive permissions, update suppression, trailers or an image build with
  the latest release
- 2026-12-04T20:30:18Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, settled the spec review's findings
  with the human. F1: a run that is not logged in ends by `agy`'s own wait, whose error the kit names as a missing
  login, with no time limit of the kit's, as a decision and a non-goal; the human took BTR1, now requirement 20. F2: the
  context and requirements 5 to 7 give the stream's fields under the key of their event, a tool's error object and a
  subagent's step, as `agy`'s documentation of headless runs shows. F3: a tool's error is not a run's error, as a
  decision. F4: a step whose resume prints no `init` line keeps the conversation it resumed. F5: the wrapper reads the
  version from the manifest and gives it to the build, which fails on another version, with a decision and tests. F6:
  the human chose the documented names `read_file`, `write_file`, `edit_file` and `run_command` for the wrappers, as a
  limit. F7: only a step of the orchestrator gives `--output-format stream-json`. F8: requirement 17 names the package's
  `files` and its test. F9: the context names the four harnesses and 0129 as implemented. The human left BTR2 out. Read
  `agy`'s documentation of headless runs, custom agents and hooks for F2 and F6. The status is `draft`
- 2026-12-04T20:36:04Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `4c3b926` as a delta from `7bf97fd`. Findings F1 and F2 are in
  `.reviews/0130-antigravity-cli-as-a-harness/spec-review-2026-12-04T203528Z-openai-gpt-6.2-sol.md`. Checked the natural
  login timeout in text and `stream-json` and an argument failure. Did not verify authenticated behavior, the custom
  subagent tool names or a latest-release sandbox build
- 2026-12-04T20:42:48Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, settled the delta spec review's
  findings with the human. F1: requirement 6 gives the message of a missing login for a step of the orchestrator only,
  the one run whose output the kit reads, a direct headless run showing `agy`'s own message, and a step's
  `timeoutMinutes` ends it as for any harness; the decision on the login says so. F2: the context gives the order of the
  stream for a run that starts, with a run that is not logged in and one refused for its arguments; requirement 5 says
  that a run with no `result` line is judged by its exit status; requirement 19 tests both. The status is `draft`
- 2026-12-04T20:43:34Z [human] approved the spec. The status is `approved`
- 2026-12-04T20:52:09Z [Claude Code, anthropic/claude-opus-5-5] as the planner, wrote `plan.md` against
  `feature-0130-antigravity-cli-as-a-harness` at `f8f0ce5`. Read `scripts/agentrite-harness.mjs`, the four harness
  modules, `scripts/agentrite-run.mjs`, `scripts/agentrite-sandbox.mjs`, `container/sandbox.sh`, `container/Dockerfile`,
  Junie's install script, "Adding a harness" of `CONTRIBUTING.md` and unit 0129's plan. `antigravity.google` could not
  be reached from the planner's environment, so the plan has the implementer read the manifest's address and fields,
  the form of the download and the form of a `Stop` hook from the vendor. The plan refuses a project's compose file that
  gives `AGY_VERSION`, as the way a project cannot hold a version, and shows a subagent's step on its `DONE` line. The
  status is `approved`
- 2026-12-04T21:05:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work on
  `feature-0130-antigravity-cli-as-a-harness`. The status is `in-progress`
- 2026-12-04T21:40:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, did the first two commit points
  of `plan.md` on `feature-0130-antigravity-cli-as-a-harness`: `openingWords` moved out of Codex's module, and the
  harness contract widened with the install form `latest`, `inLogs` and the third argument of the helper, with the
  mount points under a log directory, the refusal of a project's version argument, the line for another host version
  and the `latest` messages in `container/sandbox.sh`. `npm test` reported 2343 passed, 0 failed, 37 skipped (they need
  Docker, which this environment lacks) on the tree of the commit `feature-0130 Widen the harness contract for a harness
  of its latest release`. The tests of the wrapper for a harness of `latest` and of the mount points are not written
  yet: they need a harness of `latest`, so they are written with `agy`'s own module and not with a fake one, which
  differs from the plan's wording. The wrapper's own behavior for `latest` and the mount points is therefore not
  tested yet, only `bash -n` checked. The work stopped at the task that reads the vendor's installer: the network of
  this environment refuses `antigravity.google` (TLS handshake error), and a web search gave only third-party packages,
  not the manifest's address, its field names for the version, the binary's address and the SHA-512, nor the form of a
  `Stop` hook. Writing `install.sh`, the bell file and the module without them would be a guess, which the plan says
  to stop for. The status is `in-progress`
- 2026-12-04T22:00:00Z [human] read the vendor's details on the host on 2026-12-04, as the implementer asked, and gave
  them. Installer `https://antigravity.google/cli/install.sh`: base
  `https://antigravity-cli-auto-updater-974169037036.us-central1.run.app`, manifest `<base>/manifests/<platform>.json`
  with the platform `linux_amd64` for x86_64 and `linux_arm64` for aarch64 (`linux_<arch>_musl` for a musl libc, which
  the image does not need), fields `version`, `url` and `sha512`, the installer failing when `url` or `sha512` is
  missing. The manifest of `linux_amd64` named `1.5.24` with a `url` of a `.tar.gz` under `storage.googleapis.com`.
  The download is a `.tar.gz` whose `sha512` is the lowercase hex SHA-512 of the archive, holding one file,
  `antigravity`, mode 755, about 288 MB, which the installer extracts with `tar -xzf <archive> -C <dir> antigravity`;
  a `url` that does not end in `.tar.gz` is the bare binary. Hooks, `https://antigravity.google/docs/hooks.md`: the CLI
  reads `~/.gemini/config/hooks.json`, a map of a hook's name to its events, whose `Stop` ignores the matcher and
  lists handlers directly as `{ "type": "command", "command": "..." }`; a `Stop` handler gets JSON on stdin, and its
  stdout holding `{"decision": "continue"}` makes the agent go on, so the bell's script prints nothing. The human
  chose that the script checks the archive's SHA-512, extracts `antigravity` alone and installs it as
  `/usr/local/bin/agy`, and decided that a start refuses a project's `sandbox/compose.project.yml` that sets
  `AGY_VERSION`. The status is `in-progress`
- 2026-12-04T22:01:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, logs a limitation: the
  manifest's address is the vendor's Cloud Run service, which its installer names and which may change. A start then
  fails with the message of a manifest that gives no version, and a release of the kit with the new address, read
  from the installer, fixes it. The status is `in-progress`
- 2026-12-04T23:00:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, logs that the vendor's installer,
  manifest and hooks were taken from the details the human read on the host on 2026-12-04, and not read from the network
  here. The module's comments say so. The plan's task of reading the installer is done by those details. The status is
  `in-progress`
- 2026-12-04T23:01:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, logs a departure from the plan's
  wording: the default projects of the wrapper tests hold only the harnesses whose version a project or the host can
  hold, and the harness of the latest release has its own tests in `tests/sandbox-wrapper.test.mjs`, written against the
  real `agy` module and not a fake module of that form. The plan's task is done as the result it names. The status is
  `in-progress`
- 2026-12-04T23:02:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, logs assumptions that could not be
  checked here, with no `agy` and no network: that `--print` and `--prompt-interactive` take their value joined by `=`,
  that `--model=<id>` is accepted, that the `error` of a result is a string or an object (both are read), and the step
  type of a subagent. The module's comments say so. The status is `in-progress`
- 2026-12-04T23:03:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, logs that `npm test` on commit
  `3140c4c` gives 2487 tests, 2449 passing, 0 failing and 38 skipped, the skipped ones being those that need Docker. The
  SVG of `diagrams/components.svg` was not regenerated, because `npm run diagrams` needs a browser and the network that
  are not here, so the source `diagrams/components.mmd` is changed and its SVG is not. The tasks of the verification in
  the sandbox, the scratch project builds, the login, the bell, the egress proxy, a step of the orchestrator on `agy`
  and the commit trailer, are not done, and stay open in `plan.md`. The status is `in-progress`
- 2026-12-05T00:00:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, logs that the human checked `agy`
  1.5.23 on the host: it parses its options with Go's flag package, so the joined forms `--print=<prompt>`,
  `--prompt-interactive=<prompt>` and `--model=<id>` are accepted, and a bad value given as `--print-timeout=bogus` is
  reported as that option's value with exit status 2. This settles the assumption of the entry of
  2026-12-04T23:02:00Z about those forms, and the comment of the module now says they were checked. The status is
  `in-progress`
- 2026-12-04T23:58:00Z [OpenCode, openai/gpt-6.1-sol] as the reviewer, reviewed unit 0130 at `035664c` in full
  against merge base `f8f0ce5` with `origin/master`. Findings S1, S2, C1 and C2 are in
  `.reviews/0130-antigravity-cli-as-a-harness/review-2026-12-04T235800Z-openai-gpt-6.1-sol.md`. Ran `npm test`:
  2,449 passed, 0 failed, 38 skipped; `npm run check-changes` passed. Could not verify the vendor download, image
  build, login and refresh, permissions, updates, bell, egress, live stream, cross-container resume or trailers:
  this environment has neither Docker nor `agy`. The status remains `in-progress`
- 2026-12-05T00:10:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted by the definition of the
  orchestrator the finding S2 of the review of 2026-12-04T235800Z and removed the sentence on the quota command from
  `SANDBOX.md`, which was left out of the spec. The status is `in-progress`
- 2026-12-05T00:11:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted by the definition of the
  orchestrator the finding C1 of that review and wrapped the lines of `ORCHESTRATOR.md`, `README.md` and
  `diagrams/components.mmd` that passed 120 characters. The status is `in-progress`
- 2026-12-05T00:12:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted by the definition of the
  orchestrator the finding C2 of that review: `tests/harness-versions.test.mjs` now resolves the addresses of a harness
  of its latest release for each architecture and searches the image for those, and the blank line at the end of
  `tests/agentrite-sandbox.test.mjs` is removed. The status is `in-progress`
- 2026-12-05T00:13:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted by the definition of the
  orchestrator the finding S1 of that review, which is true: the SVG of the components diagram is not regenerated,
  because this environment cannot run `npm run diagrams`. The tasks of `plan.md` for the README and for the documents
  commit are unticked until the human has generated and committed the SVG. The status is `in-progress`
- 2026-12-05T00:04:07Z [OpenCode, openai/gpt-6.1-sol] as the reviewer, reviewed unit 0130 at `6587993` as a delta
  from `035664c`. Finding S1 and verification of the previous findings are in
  `.reviews/0130-antigravity-cli-as-a-harness/review-2026-12-05T000407Z-openai-gpt-6.1-sol.md`. Ran `npm test`:
  2,449 passed, 0 failed, 38 skipped; `npm run check-changes` and `git diff --check` against the merge base passed.
  Could not verify SVG generation or the open live sandbox checks in the plan: this environment lacks Docker,
  `agy` and the diagram rendering environment. The status remains `in-progress`
- 2026-12-05T00:06:41Z [OpenCode, openai/gpt-6.1-sol] as the reviewer, reviewed unit 0130 at `f94650a` as a delta
  from `6587993`, whose only change is the previous review's record entry. Finding S1 is in
  `.reviews/0130-antigravity-cli-as-a-harness/review-2026-12-05T000641Z-openai-gpt-6.1-sol.md`. The change check and
  diff whitespace check passed; the previous step ran `npm test` on this same HEAD with 2,449 passed, 0 failed and
  38 skipped. SVG generation and the plan's open live sandbox checks remain unverified in this environment.
  The status remains `in-progress`
- 2026-12-05T00:18:45Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, on the host, settled the finding S1
  of the review of 2026-12-04T235800Z: generated `diagrams/components.svg` with `npm run diagrams` and looked at it
  rendered. The wrapped line of the source had both a `<br/>` and a line break, which drew an empty line in the box of
  the role wrappers, so the source keeps the line break alone. `diagrams/workflow.svg`, which the command wrote again
  with its source unchanged, is left as it was. The status is `in-progress`
- 2026-12-05T00:22:18Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, on the host, ran `npm test` with
  Docker, which the sandbox lacked: one of the tests that need it failed, that a label of the harnesses naming the
  host's new version of a harness does not stop a build, for `agy`. It assumed that every harness follows the host's
  version, which a harness of its latest release does not, as the tests of `tests/sandbox-wrapper.test.mjs` for it show.
  The test now goes over the harnesses whose version the host can hold, as the task of `plan.md` that makes such tests
  go over the install's `from` asks. On the commit of that change, `npm test` gives 2486 tests, 2484 passing, 0 failing
  and 2 skipped, Junie's two of a pre-release version, which its versions cannot have. The status is `in-progress`
- 2026-12-05T00:33:39Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, on the host, made the verification
  of `plan.md` with the kit from `npm pack` of `9ad95b3`. R15: scratch projects of `claude`, `opencode`, `codex` and
  `junie` from the `npm pack` of `master` at `e964758` and of the branch got the same output and files of `init`, but
  the name of their directory in `sandbox/compose.project.yml`; the same 16 command lines of `agentrite run`, each
  harness in a session and headless, with and without `--skip-permissions`, with `--model`, `--effort` and an argument
  after `--`; and, with a fake `docker`, the same lines of a start and the same calls of `docker` with the same
  environment of the build. In a scratch project of `claude` and `agy`, `./sandbox.sh --in-place --rebuild true` built
  the image with `1.5.24`, which the manifest named, and printed its line and the line of the host's `1.5.23`; the label
  is `claude@2.1.337 agy@1.5.24`; as the agent, `agy --version` printed `1.5.24`, `command -v agy` is
  `/usr/local/bin/agy`, root's, mode 755, and a write to it fails; a second start built nothing (R8). With no login a
  start printed the note of R20; the human logged `agy` in by the pasted code in the sandbox, the token file
  `.gemini/antigravity-cli/antigravity-oauth-token` was then in the project's log directory at mode 600, and a start
  printed no note (R10, R11, R20). In a new container a headless run with `--dangerously-skip-permissions` read
  `/work/package.json`, wrote `/work/hello.txt` and ran `uname -m` without a question; the egress proxy refused only
  `example.com`, the entrypoint's canary, `lh3.googleusercontent.com` and `play.googleapis.com`, which the turn did not
  need, and no host of an update, so no host is admitted besides the four and their reasons stand (R9, R12). On a
  terminal the bell rang after the response; with `"bell": false` the start left the empty `hooks.json` of the log
  directory, `agy` ran with it and no bell rang (R13). A raw stream showed that `--model=gemini-4-hydrogen-low` was
  taken, as its `init` line names it, and that a step that starts a subagent has the `step_type` `subagent`, printed
  `ACTIVE` and then `DONE`, with `type_name` under `subagent_info.subagents`. No run showed an `error` of a `result`, so
  its form is not checked beyond the string the spec's logged-out runs showed. A unit run of an approved task, `npx
  agentrite orchestrate --skip-permissions --follow` with one step of the implementer on `agy`, started in its role,
  showed `read_file`, `self` and its response, and stopped at the `needs-human` its prompt asked for, with the
  conversation `76773086-f5d4-470f-85a4-4592b30b1ddd`, which `isSession` takes. A resume in a new container with
  `--prompt` continued that conversation and did the task: `agy` logged its entries, made three commits with the prefix
  `task-0001`, none with a trailer, so the hook refused none and the trailer check stays as it is, and ran the change
  check (R5, R7, R14). Every task of `plan.md` is ticked. The status is `in-progress`
- 2026-12-05T00:39:49Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed unit 0130 at `80ff8f7` as a delta
  from `f94650a`. No new findings. The review is in
  `.reviews/0130-antigravity-cli-as-a-harness/review-2026-12-05T003949Z-openai-gpt-6.2-sol.md`. Ran `npm test` with
  Docker: 2,484 passed, 0 failed and 2 skipped. The change check and diff whitespace check passed. Inspected the
  committed SVG; did not rerun its generation or independently repeat the manual host verification.
- 2026-12-05T00:44:29Z [human] set the unit to implemented, on the review at `80ff8f7008fb`. The status is `implemented`

## Amendments
