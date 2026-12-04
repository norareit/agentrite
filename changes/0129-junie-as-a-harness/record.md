---
kind: feature
status: implemented
timestamp: 2026-12-03T17:40:29Z
---

# 0129 Junie as a harness

## Log

- 2026-12-03T17:40:29Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master` at `05d0006`, on the
  human's request to add Junie CLI and Antigravity CLI as harnesses, as two units, with 0130 for Antigravity CLI.
  Read `scripts/agentrite-harness.mjs`, `scripts/harnesses/codex.mjs`, "Adding a harness" of `CONTRIBUTING.md`,
  "Where things are kept on the host" and "Reaching more hosts" of `SANDBOX.md`, and unit 0100. Checked Junie on the
  host and in throwaway containers of `node:26-trixie` as a user who is not root, with a DNS resolver that logged the
  names looked up and with the human's token: the npm package's `postinstall` and shim, the installer pinned at
  build 4231.3, `--help`, runs without a login, with an unknown model and an unknown agent, review runs on
  `gemini-4-neon` in `json` and `json-stream`, a resumed session, a shell command, a run with
  `resources.jetbrains.com` blocked, a run in an untrusted and a trusted project with instructions in `AGENTS.md`,
  `.junie/AGENTS.md`, `.junie/guidelines.md` and an imported file, a custom agent in `.junie/agents/`, and a run
  without the token after one with it. The human decided the pointer in `.junie/AGENTS.md` and one token for all
  projects in a file of the developer's. Wrote `spec.md`. The status is `draft`
- 2026-12-04T12:50:50Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, took in the first item of "Beyond
  the request" on the human's decision, widened to every run of Junie the kit starts on the host and in the sandbox:
  added it to requirement 5, the documents of requirement 18 and the decisions, and renumbered the rest. The status is
  `draft`
- 2026-12-04T13:31:44Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, reviewed `spec.md` and `record.md` in full
  at `55f6d9c`. Findings F1 to F8 are in
  `.reviews/0129-junie-as-a-harness/spec-review-2026-12-04T133101Z-openai-gpt-6.2-sol.md`. Checked Junie's version,
  help and unknown-agent JSON stream. Did not verify the installer or automatic updates, fresh unauthenticated or
  unknown-model behavior, paid or resumed runs, effective telemetry, sandbox network or trust behavior, or trailers
- 2026-12-04T14:08:12Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, settled the spec review's
  findings, each on the human's decision. F1 accepted: requirement 9 chooses the build as for the other harnesses,
  with `JUNIE_VERSION`, and rebuilds by the label. F2 accepted: requirement 5 starts a session with `--prompt=` and a
  headless run with `--task=`, and gives `--skip-permissions` apart by the mode, `--brave` in a session. F3 accepted
  as a decision: the developer's own option after `--` wins and is not checked. F4 accepted: requirements 12 and 13
  trim the token and treat a file of white space as missing. F5 accepted: requirement 16 makes `junie-cli-docs` an
  exception. F6 accepted: requirement 4 points at the process and the standards and prints Codex's notices. F7
  accepted: requirement 15 keeps the trailer check as it is. F8 accepted: "Beyond the request" keeps its numbers
  again, with BTR1 taken as requirement 5. On the human's request, requirement 19 makes "Adding a harness" say what
  these findings ask of any new harness, and requirement 20 tests what they add. The status is `draft`
- 2026-12-04T14:14:36Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `ebb6ae2` as a delta from `55f6d9c`. Findings F1 to F5 are in
  `.reviews/0129-junie-as-a-harness/spec-review-2026-12-04T141436Z-openai-gpt-6.2-sol.md`. Checked Junie's help and
  fresh logged-out stream. Did not verify the effective telemetry setting, authenticated tool permissions or a
  rejected token
- 2026-12-04T14:26:16Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, settled the delta spec review's
  findings, each on the human's decision. F1 accepted: the context and requirement 6 allow a run with no `session` line,
  and requirement 20 tests it. F2 accepted: requirement 13 refuses a token file the developer cannot read. F3 accepted:
  requirement 4 says what `init` and `refresh` each do with a missing file. F4 accepted: the first item of requirement
  19 holds for an installer that takes an exact version. F5 accepted: the context and the decision on `--brave` say that
  Junie's help gives it for a session, not that Junie refuses it headless. The status is `draft`
- 2026-12-04T14:34:23Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `059d948` as a delta from `ebb6ae2`. Finding F1 is in
  `.reviews/0129-junie-as-a-harness/spec-review-2026-12-04T143423Z-openai-gpt-6.2-sol.md`. Checked Junie's logged-out
  stream and argument validation. Did not verify the effective telemetry setting, authenticated tool permissions or
  a rejected token
- 2026-12-04T14:40:46Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, settled the second delta spec review's
  finding on the human's decision. F1 accepted: the context says that a run without a login prints an `error` and a
  failed `result` line, rather than every run that fails before its session starts. The status is `draft`
- 2026-12-04T14:40:46Z [human] approved the spec. The status is `approved`
- 2026-12-04T14:49:04Z [Claude Code, anthropic/claude-opus-5-5] as the planner, wrote `plan.md` against
  `feature-0129-junie-as-a-harness` at `a792844`. Read `scripts/agentrite-harness.mjs`, the three harness modules,
  `scripts/agentrite-run.mjs`, `scripts/agentrite-sandbox.mjs`, `container/sandbox.sh`, `container/Dockerfile`,
  `container/compose.yml`, "Adding a harness" of `CONTRIBUTING.md` and unit 0100's plan. Junie's site could not be
  reached from the planner's environment, so the plan has the implementer read the address and the form of the
  vendor's list of builds, and where the shim finds the build, from the vendor's installer. The status is `approved`
- 2026-12-04T15:05:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work on
  `feature-0129-junie-as-a-harness` at `6d29cae`. Read `spec.md`, `plan.md` and `record.md` in full. Moved the judging
  of an instruction file out of Codex's module into `scripts/agentrite-instructions.mjs` as `pathsLacked`, `fileProblem`
  and `namesKitStandards`, with tests first, in `5f7b6b1`. The unit tests and the end-to-end suite, `npm test`, passed
  on that tree: 2213 passed, 0 failed, 34 skipped. The status is `in-progress`
- 2026-12-04T17:30:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, finished the implementation in
  `97da553`, `60daa05` and `8a48d10`. Added `scripts/harnesses/junie.mjs`, `container/harnesses/junie/install.sh`, the
  `install` kind, the split of `start.skipPermissions` by mode, secrets, the usage of `run`, the documents and the
  pointer package, with the tests of each. `npm test` passes on the tree: 2330 passed, 0 failed. Decisions taken where
  the plan left room. The latest build is read from the `tag_name` of the vendor's releases on GitHub,
  `https://api.github.com/repos/JetBrains/junie/releases/latest`, a guess from what the sandbox could reach, and the
  vendor's own installer and list were not read, so `install.sh` takes the exact build through its documented
  variable. The logged-in note of a start was dropped, and the no-token note is the only one. The suite uses the real
  `junie` module with a fake `junie` command and no fake installer module. The token is validated in the module's
  `host`, at the start. `SANDBOX.md` has no entry for a curl that cannot reach the vendor's list, since the wrapper's
  message names why and what to do. `pointers/agentrite-roles` names Junie and keeps its version, which the registry
  holds once, so a publish needs a new one. The SVG of the components diagram was not regenerated, since the sandbox
  has no Chrome for it. Not verified, for want of Docker, the network to JetBrains and a token: the image build and the
  installer, the paid runs, the session form, the orchestrator in the sandbox, the egress proxy's refusals, and the
  commit trailers of Junie. The status is `in-progress`
- 2026-12-04T18:28:04Z [OpenCode, openai/gpt-6.1-sol] as the reviewer, reviewed unit 0129 in full at
  `31d4d7e708436af4c8c8451517f1a5f02759fe0f`, against merge base `a792844` with `origin/master`. Returned S1, P1
  and C1 in `.reviews/0129-junie-as-a-harness/review-2026-12-04T182711Z-openai-gpt-6.1-sol.md`. Independently ran
  `npm test`: 2330 passed, 0 failed, 37 skipped; `npm run check-changes` and `git diff --check` passed. Could not
  verify the vendor installer or latest endpoint, a real Docker build, authenticated or interactive Junie runs,
  update and trust behavior, proxy refusals, cross-container resume, token persistence or Junie's commit trailers.
  The status stays `in-progress`
- 2026-12-04T19:05:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, took the findings of the review of
  `31d4d7e` in round 2. P1 accepted by the definition of the orchestrator: the plan's tasks for the module and
  `install.sh` now say that the list's address is the tag of the latest release on GitHub and that the install is the
  second way, read from the npm shim, an open task keeps the reading of the vendor's installer and list, and the
  comment of the module says the address is a guess. C1 accepted by the definition of the orchestrator: added
  `tests/junie-install.test.mjs`, which runs `install.sh` with a fake `curl` and a fake vendor installer, in
  directories of its own, for the success, the launcher, the permissions, invalid builds, a failed download, a failed
  installer, a missing shim or build and a mismatched version. For that `install.sh` takes its home, its launcher and
  the installer's address from `JUNIE_INSTALL_HOME`, `JUNIE_INSTALL_LAUNCHER` and `JUNIE_INSTALLER_URL`, with the
  image's as defaults, chowns only as root, and quotes the paths in the launcher. `npm test` passes: 2338 passed, 0
  failed. S1 is proposed for decline: the SVG needs Chrome, which the sandbox lacks, and the human regenerates it. The
  status is `in-progress`
- 2026-12-04T20:10:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, settled S1 of the review of
  `31d4d7e` as fixed by `3f8e596`, in which the human regenerated `diagrams/components.svg`, and so the proposed decline
  of S1 is withdrawn. On the human's decision, `latest.url` is now
  `https://raw.githubusercontent.com/jetbrains-junie/junie/main/update-info.jsonl`, the list the vendor's installer
  reads, and not GitHub's latest-release API, which named 4294.1 on 2026-12-04 while the list names 4231.3. The module
  reads the `version` of the last line of the list that is for Linux, a line being for Linux when a string value of it
  holds `linux`, whatever the key. The list could not be fetched from the sandbox, so its form is assumed: a JSON object
  a line with a `version` and a platform. A list of another form gives no version and the wrapper says so and asks for
  one in `sandbox/compose.project.yml`. The tests, `SANDBOX.md` and `plan.md` follow. This replaces the address the
  earlier entry of the implementer names. The status is `in-progress`
- 2026-12-04T18:41:44Z [OpenCode, openai/gpt-6.1-sol] as the reviewer, reviewed unit 0129 at
  `dddc2efab79a70f7594c905fc9eae0817dc4cccb` as a delta from `31d4d7e708436af4c8c8451517f1a5f02759fe0f`.
  Verified the corrections of S1, P1 and C1; returned no new findings. The review is in
  `.reviews/0129-junie-as-a-harness/review-2026-12-04T184058Z-openai-gpt-6.1-sol.md`. Independently ran `npm test`:
  2338 passed, 0 failed, 37 skipped; `npm run check-changes` and the delta's `git diff --check` passed. Could not
  verify the live vendor installer or list format, a real Docker build, authenticated or interactive Junie runs,
  update and trust behavior, proxy refusals, cross-container resume, token persistence or Junie's commit trailers.
  The status stays `in-progress`
- 2026-12-04T18:57:12Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, on the host, on the human's request.
  Read the vendor's installer at `https://junie.jetbrains.com/install.sh` and its list of builds on 2026-12-04. The
  list's lines are JSON objects with `version`, `marketing`, `platform`, `downloadUrl`, `sha256` and `size`, the
  platforms are `linux-amd64`, `linux-aarch64`, `macos-*` and `windows-*`, and the list is not in the order of its
  versions: 2206.3 stands before 2144.8 in it. The installer takes the greatest version, by its numbers, among the lines
  of its platform, so `latest.read` now does so among the lines whose `platform` is `linux-amd64` or `linux-aarch64`,
  test first; every build of the list has both. It reads 4231.3 of the list. The installer puts the shim at
  `~/.local/bin/junie` and the build under `~/.local/share/junie`, from `HOME`, and the shim finds the build by
  `JUNIE_DATA`, so the second way of `install.sh` holds and nothing goes back to the planner. `npm test` on the host,
  with Docker, failed one test that the sandbox skips, the start after a new version of the host's Junie, whose fixture
  gave every harness `99.5.0`, which is no Junie build: the test now takes the version in the shape of each harness, a
  task added to `plan.md` for it. On `645b41a` `npm test` passes: 2373 passed, 0 failed, 2 skipped; `npm run
  check-changes` passes. In a scratch project of `claude` and `junie` with the kit from `npm pack` of the branch:
  `./sandbox.sh --in-place --rebuild true` built an image labelled `claude@2.1.336 junie@4231.3`, the host's build; as
  the agent `junie --version` printed `Junie version: 26.11.4 (4231.3)`, `command -v junie` is `/usr/local/bin/junie`,
  the build is in `/opt/junie`, root's, and a write to it fails; with `JUNIE_VERSION: "4171.7"` in
  `sandbox/compose.project.yml` the next start said the image holds 4231.3 and 4171.7 is wanted and built again, and
  `junie --version` printed 4171.7 (R9). The run has `JUNIE_SKIP_UPDATE_CHECK=1` and `JUNIE_TRUST_PROJECT=true` (R10),
  and `.junie` is in the project's log directory on the host (R11). With a token file of a dummy token under another
  `XDG_CONFIG_HOME`: a start refused it at 0644 and 0640 naming `chmod 600`, and at 0000 naming why it cannot be read;
  at 0600 the run had a `JUNIE_API_KEY` of the token's length without the line break; a file of white space only, and no
  file, printed the note, and a headless run without a token printed an `error` line and a failed `result` line with
  `Cannot find authorization` and no `session` line. A random token was in no process's arguments on the host during a
  run, in no file of the log directory or the project, and not in `docker image inspect` or `docker history` of the
  image; it is in the environment of the running container that `docker inspect` shows (R12, R13). With fake harnesses,
  `agentrite run` gave Junie `--share-anonymous-statistics=false` first, `--brave` in a session with
  `--skip-permissions` alone, `--prompt=` in a session and `--task=` headless (R5). For R16, scratch projects of
  `claude`, `opencode` and `codex` from the `npm pack` of `master` at `a792844` and of the branch got the same files and
  output of `init`, the same command line of `agentrite run` for each harness in a session and headless, with and
  without `--skip-permissions`, the same lines of a start but the address of the npm registry, and the same arguments of
  `docker compose build` and `docker compose run`. Not checked yet: the runs with the human's token, the proxy's
  refusals in a turn, an orchestrator step and its resume, and Junie's trailers. The status is `in-progress`
- 2026-12-04T19:01:00Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, on the host, made the checks that
  need the human's token, with the token in `~/.config/agentrite/junie-token` at 0600, in the scratch project of
  `claude` and `junie`, whose kit is now a tarball inside it so that a unit run's clone installs it. An `--in-place`
  headless run on `gemini-4-neon` printed a `session` line, a `step` line and a `result` line with `status` `completed`,
  and the proxy refused only `example.com`, the entrypoint's canary, and `resources.jetbrains.com`, which the turn did
  not need, so no host of an update was reached and none is admitted besides `ingrazzio-cloud-prod.labs.jb.gg` (R10,
  R14). In a unit run of an approved task, `npx agentrite orchestrate --skip-permissions --follow` with one step of the
  implementer on Junie showed Junie's steps and response and stopped at the `needs-human` its prompt asked for, with the
  session `session-261204-185846-1n16`, which `isSession` takes. A resume in a new container with `--prompt` continued
  that session, made no other in the log directory, and completed the task: Junie read the kit's instructions with no
  question of trust, set the status with `npx agentrite log`, made three commits with the prefix `task-0001`, and ran
  the change check (R6, R8, R10, R11). Its commit messages held no trailer, so the trailer check stays as it is (R15).
  Not checked: a session of Junie in a terminal, with `--prompt=` and `--brave`, whose command line the fake harness
  showed; and the proxy's log of the turn with tools, whose container was gone, though that turn completed. Every task
  of `plan.md` is ticked. The status is `in-progress`
- 2026-12-04T19:09:52Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on the unit's branch, corrected
  requirement 12 on the human's decision: the runs with the human's token showed that Junie writes its environment,
  `JUNIE_API_KEY` among it, into the files of its sessions in the log directory, which the requirement said the token is
  in no file of. Requirement 12 now says what the kit keeps the token out of and that Junie writes it there, and a
  decision records it as a limit, since Junie takes the token only from its environment or its command line. The status
  is `in-progress`
- 2026-12-04T19:10:17Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, on the host. A session of the
  human's in the scratch project, `./sandbox.sh --in-place npx agentrite run reviewer junie 0001 --skip-permissions`,
  started with the prompt, as the reviewer, with Brave on, and read the kit's files (R5). It showed a question mark for
  every character not of ASCII: the container sets no locale, and Junie's Java then wrote `stdout.encoding`
  `ANSI_X3.4-1968`, so a headless response would lose those characters too. Added `LANG=C.UTF-8` to Junie's environment
  in the sandbox, test first, a task added to `plan.md`; in the sandbox its Java then writes `stdout.encoding` `UTF-8`.
  The session asked once, in a new log directory, whether to import the configuration of Claude Code or Codex; the human
  skipped it, it wrote nothing into the project and was not asked again, and `SANDBOX.md` says to skip it. With the
  human's token, the token was found in `state.json` and a checkpoint of the orchestrator's session under
  `.junie/sessions/` of the log directory, both of mode 600, in Junie's record of its environment;
  `secure_credentials.json` there does not hold it as written. After the specifier's correction of requirement 12,
  `SANDBOX.md` and `SETUP.md` say so, with the revoking and the removal. The status is `in-progress`
- 2026-12-04T19:15:26Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed unit 0129 at
  `4bdf5d5c9fcf679ed0c15aac22dc58151cad5744` as a delta from `dddc2efab79a70f7594c905fc9eae0817dc4cccb`.
  Returned P1 and C1 in `.reviews/0129-junie-as-a-harness/review-2026-12-04T191526Z-openai-gpt-6.2-sol.md`.
  Independently ran the suite: 2373 passed, 0 failed, 2 skipped. The change and whitespace checks passed. Read the
  live vendor installer and list, and ran Junie logged out in an existing image. Did not verify a fresh real image
  build, paid or interactive runs, Java response encoding, trust and updates, live proxy refusals, resumption,
  token persistence or Junie-generated commit trailers.
- 2026-12-04T20:03:26Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, applied both findings of the review
  of `4bdf5d5`, neither of them blocking, in `863046c`. P1, applied: the verification task of the token now says that of
  the log directory only the files of Junie's sessions hold the token, which Junie writes and the kit does not, as the
  corrected requirement 12 says; the entries above stay the account of what was seen. C1, applied, test first: the
  latest build is chosen by the first number of the build, and by the second only where the first is the same, a task
  added to `plan.md`; the case of `4231.1000001` and `4232.0` failed before the change and passes after it. `npm test`
  on `863046c`: 2375 tests, 2373 passed, 0 failed, 2 skipped. The status is `in-progress`
- 2026-12-04T20:07:54Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed unit 0129 at
  `bec5826bca0b0d77b7b82e34db5fe33cb427474f` as a delta from `4bdf5d5c9fcf679ed0c15aac22dc58151cad5744`.
  Verified the corrections of P1 and C1; returned no new findings. The review is in
  `.reviews/0129-junie-as-a-harness/review-2026-12-04T200754Z-openai-gpt-6.2-sol.md`. Independently ran `npm test`:
  2373 passed, 0 failed, 2 skipped. The change and whitespace checks passed, and the vendor's live feed resolved to
  `4231.3` for both Linux architectures. Did not repeat the authenticated run or inspect its session files
- 2026-12-04T20:13:34Z [human] set the unit to implemented, on the review at `bec5826bca0b`. The status is `implemented`

## Amendments
