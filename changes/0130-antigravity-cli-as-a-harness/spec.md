# 0130 Antigravity CLI as a harness

## Context

The kit knows four harnesses: Claude Code, OpenCode, Codex and Junie. Unit `0129-junie-as-a-harness`, implemented, added
Junie and widened the contract for a harness that the image installs with its vendor's installer rather than from npm,
with the exact version the wrapper gives the build and the label made from it. The human wants Google's Antigravity CLI,
`agy`, added as well, so that a step of the orchestrator can run on Gemini models billed to a Google AI subscription
rather than per token.

Google's terms allow this use. The Antigravity FAQ and section 6 of its Additional Terms, as rewritten on 2026-12-01,
permit running the unmodified CLI headless with `agy -p`, also as a tool or a subagent of another harness. They forbid
using its credentials in other software, modifying or bypassing the CLI, using it as a raw model proxy for another
agent loop, and sharing one subscription across users. The orchestrator gives `agy` a task and takes its result, and
`agy` runs its own loop with its own tools, which is the use the FAQ names as allowed. Section 5 says Google uses the
interactions to improve its products unless telemetry is turned off, which is a setting of the account and has no key
in the CLI's settings file.

The human's session checked `agy` 1.5.23 on the host and in throwaway containers of `node:26-trixie`, with a DNS
resolver that logged every name looked up, as a user who is not root, logged in to a free Google account of the
human's, which offers the model `gemini-4-hydrogen`:

* **Installing.** `agy` is not on npm. The installer, `https://antigravity.google/cli/install.sh`, reads a manifest of
  the latest release for the platform from a Cloud Run service, with its version, its URL on `storage.googleapis.com`
  and its SHA-512, checks the download against the SHA-512, and places one binary of about 270 MB at
  `~/.local/bin/agy`, or in the directory `--dir` names. It takes no version: the manifest names only the latest. An
  undocumented list of releases on the same service names every version, and no checksum of an older one was found.
  `agy --version` prints the version alone, as `1.5.23`
* **Updates.** The binary updates itself in the background. `AGY_CLI_DISABLE_AUTO_UPDATE=true` turns that off
* **Login.** Without a login, a run prints a Google OAuth URL whose callback is
  `https://antigravity.google/oauth-callback`, which shows a code in the browser, and waits for the code to be pasted.
  It does so with no terminal and with stdin from `/dev/null` too, contrary to its documentation, and failed after 60
  seconds. The spec review found that `--print-timeout=2s` does not end that wait, and that a headless run that gives up
  prints no `init` line and a `result` of `status` `ERROR` with the error `authentication failed or timed out`. With no
  keyring in the container, it keeps the login in `~/.gemini/antigravity-cli/antigravity-oauth-token`, JSON of mode 600
  with a refresh token, refreshes the token itself through `oauth2.googleapis.com` and writes it back to the file. Its
  log names the account and holds no token
* **Hosts.** Runs contacted `daily-cloudcode-pa.googleapis.com`, `aicode.googleapis.com`, `www.googleapis.com`,
  `oauth2.googleapis.com` for the refresh, `play.googleapis.com` and `lh3.googleusercontent.com`, and worked with the
  last two blocked
* **Instructions.** In a directory it does not trust, `agy` read both `AGENTS.md` and `.agents/AGENTS.md`, and inlined
  a file named by a line `@[label](path)`, relative to the file that names it. Its documentation caps a rules file at
  24,000 bytes and all rules at 20,000 tokens. `process.md` and the kit's standards are 17,706 bytes together
* **Agents.** A file `.agents/agents/<name>.md` with `name` and `description` in its front matter is a custom agent, and
  `--agent <name>` starts the main session as it. Its documentation says a custom agent has the tools its `tools` lists,
  none by default, and that an unknown tool name may make it hang. A custom agent without `tools` could not run a
  command. Its documentation of custom agents names `read_file`, `write_file`, `edit_file` and `run_command` as tools,
  and its documentation of hooks calls `view_file`, `write_to_file` and `replace_file_content` retired legacy names,
  which the stream of 1.5.23 still showed. It documents no tool for searching files, which `run_command` does. Its own
  agents are `research`, `browser` and `self`. An unknown agent exits `1` with `unknown agent "<name>" (available: ...)`
* **Sessions and headless runs.** `agy` alone starts a session, and `--prompt-interactive`, or `-i`, starts one with a
  prompt already sent. `--print`, or `-p`, runs one prompt headless, and `--prompt` is another name for `--print`, not
  for a session. By its help `--dangerously-skip-permissions` approves every tool, and it was tried in a headless run
  only. `--print-timeout` limits a headless turn. `--output-format json` prints one object with `conversation_id`,
  `status`, `response`, `error` and `usage`. `--output-format stream-json` prints one object per line, whose `event`
  names its kind and whose fields are under a key of the same name, as its documentation shows and the runs of the spec
  review printed. In a run that starts, `{"event":"init","conversation_id":...,"init":{...}}` comes first, with the
  conversation at the top. Then come objects `{"event":"step_update","step_update":{...}}`, with a `step_type` of
  `user_input`, `agent_response`, `tool` or `checkpoint` and a `state` of `ACTIVE` or `DONE`. A `tool` step has
  `tool_info` with its `name`, `parameters` and `output`, and when the tool failed an `error` object with `type` and
  `message`; a step that starts subagents has `subagent_info` instead, with each subagent's `type_name` under
  `subagents`. Last comes `{"event":"result","result":{...}}` with `status`, `response` and, on a failure, `error`.
  Nothing in a step says whether its error ended the run. A run that is not logged in prints a `result` line and no
  `init` line, and one that `agy` refuses for its arguments, as an unknown option, exits `2` with its message on stderr
  and nothing on stdout. `--conversation <id>` continues a conversation
* **Permissions.** Without a mode, `agy -p` ran a command and wrote a file without asking. In `--mode plan` it refused
  a command, and the run exited `0` with `status` `SUCCESS` and an empty response, the refusal named only on stderr.
  `--dangerously-skip-permissions` approves every tool. In one run a command of `agy` failed with
  `fork/exec /home/spike/.local/bin/agy: operation not permitted`, which was not explained
* **Model and effort.** `agy models` lists a model per effort, as `gemini-4-hydrogen-high`, and the base name
  `gemini-4-hydrogen` takes `--effort` with `low`, `medium`, `high`, `xhigh` or `max`. A model with an effort in its
  name and a different `--effort` exits `1` naming the conflict. `agy usage` shows what is left of the quota
* **Hook.** A `Stop` hook in `~/.gemini/config/hooks.json` runs a command when the agent's loop ends

The human decided that the image installs the latest release, checked against the manifest's SHA-512, rather than the
host's version through the undocumented list, and that a run starts in a role through the opening words of its
prompt, as Codex does, rather than through a wrapper that lists tools.

## Requirements

1. A module of its own implements `HARNESS_CONTRACT` for Antigravity CLI, named `agy` and titled `Antigravity CLI`, and
   stands in `HARNESSES` after `junie`. A project can name `agy` in `harnesses`, and every command that goes over the
   harnesses takes it as it takes the others
2. An `agy` wrapper is `.agents/agents/<role>.md`, Markdown with front matter that `agy` reads, with `name` the role's
   name, `description` the role file's description, `mainAgent: false`, and a `tools` list of `read_file`, `write_file`,
   `edit_file` and `run_command`, the names `agy`'s documentation of custom agents gives, and the body every wrapper
   holds. `refresh` keeps a `model:` line a project pinned in its front matter. `research`, `browser` and `self` are
   `agy`'s own agents, which a role of a project cannot take
3. `.agents/AGENTS.md` is `agy`'s instruction file. `init` writes it where it is missing, importing the process and
   the standards in use, by the paths the kit gives the other harnesses, each with a line `@[<label>](<path>)`
   relative to `.agents/`, and prints that it wrote it, with no notice. `refresh` does not write a missing file and
   prints a notice that it is missing. Both print a notice where an existing file does not import those paths, and
   where it imports the kit's standards while the project uses standards of its own, as for the instruction files of
   the other harnesses
4. `start.command` is `agy`, and the effort is given as `--effort=<level>`. A session starts with the prompt through
   `--prompt-interactive`, and a headless run with it through `--print`, in both so that `agy` cannot take the prompt
   for an option. The option for `--skip-permissions` is `--dangerously-skip-permissions` in a session and in a
   headless run alike. A run starts in a role through the opening words of its prompt, which name the role and its
   file, as for Codex
5. A step of the orchestrator runs `agy` headless as `agy --print` with `--output-format stream-json`, which the step
   gives after `--`, as it gives the other harnesses' output options. `agentrite run --headless` adds no output option
   of its own, and passes what the developer gives after `--` unchanged, as for the other harnesses. The conversation is
   read from the `conversation_id` at the top of the `init` line, and a later run of the same conversation continues it
   with `--conversation <id>`. The final response is the `response` under `result` of the `result` line. A run that
   prints no `init` line gives no conversation, so a step that resumed a conversation keeps the one it resumed, as for
   the other harnesses, and its errors are read as requirement 6 says. A run that prints no `result` line gives no final
   response and no error from its output, and the step is judged by its exit status, as for the other harnesses
6. The errors of a step of the orchestrator on `agy` are the `error` under `result` of the `result` line, with its
   `status` when that is not `SUCCESS`. The `error` of a `tool` step is not one of them. A step whose error holds
   `authentication failed or timed out` is read as failed with an error that says `agy` is not logged in and how to log
   it in. The kit reads the output of no other run of `agy`, so a direct `agentrite run --headless` that is not logged
   in shows `agy`'s own message. The kit sets no time limit of its own for a login: `agy` ends its wait for a code
   itself, and a `timeoutMinutes` the developer gave the step ends it as for any harness, also before `agy` does
7. `--follow` shows each `tool` step of an `agy` run that is `DONE` by the `name` of its `tool_info`, a step that
   starts subagents by the `type_name` of each in its `subagent_info`, and the final response. A step with neither is
   not shown. `refused` of an `agy` run is always empty
8. The image of a project that names `agy` holds the latest `agy` release for the image's platform when it is built. The
   wrapper reads its version from the vendor's manifest on the host, as it reads the latest of the other harnesses, and
   gives it to the build as the exact version, so that a newer release is a new input of the build. The build reads the
   manifest again and fails when it names another version, and checks the download against the manifest's SHA-512 and
   fails when the check fails. Neither a project nor the host's version chooses a version of `agy`, and "Holding a
   harness version" of `SANDBOX.md` says so. The image's label names the version given to the build as `agy@<version>`.
   A start does not build the image again for a newer release, which `--rebuild` brings, and prints a line when the host
   holds another version of `agy` than the image. The agent of a run starts it as `agy`, and the binary is not under a
   directory mounted from the host
9. In the sandbox, `agy` does not update itself. A run started with `--skip-permissions` reads and writes `/work` and
   runs commands in it without a question
10. `.gemini` in the agent's home is `agy`'s log directory, mounted from the project's log directory on the host as
    the other harnesses' are, and holds its login, which survives a container and is refreshed in place
11. A developer logs `agy` in inside the sandbox by pasting the code its login prints, with no callback from the
    browser into the container, and `SANDBOX.md` says how
12. The allowlist admits, for `agy`, `daily-cloudcode-pa.googleapis.com`, `aicode.googleapis.com`,
    `www.googleapis.com` and `oauth2.googleapis.com`, each with its reason, in a project that names `agy`, and admits
    neither `play.googleapis.com` nor `lh3.googleusercontent.com` for it
13. With `"bell": true`, `agy` in the sandbox rings the bell through the sandbox's bell script when its loop ends
14. The sandbox's check of a commit message's trailers is as before this unit. It refuses `Co-Authored-By` in any
    case already, and no other trailer that `agy` adds is known
15. In a project that does not name `agy`, nothing changes: the files `init` and `refresh` write, the image, the
    allowlist, the mounts and what a start prints. The one exception is the names `research`, `browser` and `self`,
    which a role is refused in every project, whatever harnesses it names, as the own agents of the other harnesses
    are
16. This repository's own files at its root are as before this unit: its `agentrite.json` does not name `agy`, and the
    root holds no `.agents/`
17. The places of "Adding a harness" outside the module name `agy` where they name each harness, as requirement 18 of
    unit 0129 lists them, and the module is in `files` of `package.json` and in the test of the package's files, so that
    the installed kit holds it. `SETUP.md` says that Google's terms allow `agy` headless as a subagent of another
    harness and forbid its credentials in other software and sharing a subscription, and that telemetry is turned off in
    the account, with `/config` in an interactive `agy`. `SANDBOX.md` names `agy`'s log directory and login, its hosts,
    and that the image holds the latest release and not the host's version
18. "Adding a harness" of `CONTRIBUTING.md` says that a harness whose vendor publishes only its latest release with a
    checksum may be installed at the latest when the image is built, as `agy` is, without a version a project holds
    or the host's, and what the contract asks of such a harness
19. The tests cover `agy` as the existing tests cover the other harnesses: its module's own readings, its command lines,
    its wrapper as written, recognized and refreshed, its instruction file in `init` and `refresh`, its headless
    readings of the lines its documentation and the runs above print, a subagent's step, a step that is not logged in
    and a run that prints no `result` line among them, its version read from `1.5.23`, the check of the download, a
    build that fails when the manifest names another version than the one given, a `--rebuild` after the manifest names
    a newer release that gives an image and a label of it, the warning of requirement 20, the line a start prints for
    another version on the host, the option of `--skip-permissions` in a session and in a headless run, the refusal of
    `research`, `browser` and `self` as a role's name in a project that does not name `agy`, and the sandbox's cases
    that go over `HARNESSES`, the label among them
20. A start of the sandbox in a project that names `agy` prints a line when the project's log directory holds no login
    of `agy`, `antigravity-cli/antigravity-oauth-token` under its `.gemini`, which says how to log `agy` in (was BTR1)

## Decisions

* **The latest release, checked, not the host's version.** The human chose it. The vendor's manifest names only the
  latest release with its SHA-512, so the host's version could only be fetched through an undocumented list and a URL
  pattern, without a checksum, and could break without notice. The cost is that the image's `agy` may differ from the
  host's, which a start says, and that a rebuild may bring a newer `agy` than the one the developer tried. Unit
  `0027-harness-versions-follow-the-host` made the other harnesses follow the host; `agy` is the exception
* **No version a project holds, as a limit.** The human decided that the image holds the latest release, so neither
  a project's build argument nor a newer release rebuilds it: a start that rebuilt the image for every release
  would need the network at each start, which the sandbox does not. "Adding a harness" makes it the rule for any
  harness whose vendor publishes only its latest release with a checksum
* **`research`, `browser` and `self` are refused everywhere.** The kit refuses the name of any harness's own agent as
  a role's in every project, so that a project can name a harness later without renaming a role. A project with a
  role of one of these names is refused once this unit is in the kit, whether it names `agy` or not, and renames the
  role. `research` is a name a project may well have given a role, and the refusal names the harness, so the
  developer sees why
* **A role through the opening words, as for Codex.** The human chose it over starting the main session as a custom
  agent. A custom agent has only the tools its file lists, and a tool name the release does not know may make it hang,
  so a wrapper that a run starts as would tie every run to a list of tool names that changes with the releases. The
  main agent keeps all its tools. The wrappers are still written, for an interactive session that hands work to a
  role as a subagent, and only there does their list of tools matter
* **The instructions are imported in `.agents/AGENTS.md`.** `agy` inlines an import, as Claude Code does, so the kit's
  instructions are in its context rather than read when told to. `.agents/AGENTS.md` rather than the project's
  `AGENTS.md`, because the root `AGENTS.md` is the project's own and every harness reads it. The kit's instructions
  fit `agy`'s limit of 24,000 bytes a file. A project whose own standards file takes the sum past it would have them
  cut, which `agy` documents and the kit does not check
* **A login through the pasted code.** It needs no callback into the container, as "Adding a harness" of
  `CONTRIBUTING.md` asks of a harness's login, and `agy` keeps the login in a file of its log directory, as Codex keeps
  its own, so it is per project
* **A run that is not logged in ends by `agy`'s own wait, as a limit.** `agy` waits for a code even with no terminal,
  and gives up after about a minute with an error that a step of the orchestrator reads and names as a missing login. A
  direct headless run is left to `agy`'s own message, since `agentrite run` passes a run's output through unread for
  every harness. A time limit of the kit's own was rejected: it cannot tell a wait for a code from a slow start, and
  would cut off a logged-in run that is slow, while `--print-timeout` does not end the wait. A check for the login file
  before each run was rejected: on the host `agy` may keep its login in a keyring, so the check would refuse a login
  that works. The warning of a start, requirement 20, says so before the first run in the sandbox, and a step that waits
  loses about a minute
* **A tool's error is not a run's error.** The stream marks a failed tool call but not whether it ended the run, and
  `agy` may go on after it and succeed. Counting it would fail a step that recovered, so the run is judged by its
  `result` alone
* **The release read once and checked in the build.** The wrapper reads the version and the build gets it as its
  input, so that the label and the image cannot name two releases and a newer release cannot reuse the layer of an
  older one. A build that finds another version in the manifest fails, rather than labelling one release and holding
  another, and the next start reads the manifest again
* **The wrappers' tools as documented, as a limit.** The wrappers list the names of `agy`'s documentation of custom
  agents when this unit was written, which the image's release may not know, as an older one knew only the legacy
  names. They are used only when an interactive session hands work to a role as a subagent, where a name the release
  does not know may make the subagent hang. A run in a role is started through the opening words and is not touched.
  A newer release of the kit brings the names its documentation then gives, through `refresh`
* **`refused` is empty.** In the sandbox the kit runs `agy` with `--dangerously-skip-permissions`, and without it a
  refusal is printed on stderr only, which the contract does not read. A run in `plan` mode that is refused a tool
  therefore reads as successful, as a limit
* **Telemetry is the developer's.** It is a setting of the Google account, which the kit cannot set, so the kit says
  where it is and leaves it
* **The adversary is the agent in the container, as for the sandbox as a whole.** This unit does not defend against a
  compromised installer or binary of `agy`, against what `agy` does in `/work` with `--dangerously-skip-permissions`,
  which the sandbox is for, nor against the agent reading the login in its log directory, as for every harness
* **This unit is built after 0129**, whose widened contract it uses for a harness the vendor's installer installs

## Non-goals

* Pinning `agy` to a version, or to the host's version
* `agy` with an API key, Google Cloud's application default credentials or Gemini Enterprise
* Its remote agents, its remote control, its ACP server, its plugins and its browser tools
* Turning off telemetry for the developer, or checking that it is off
* A model of `agy` in the default orchestrator, or in `templates/project/agentrite.json`
* Reading a refusal from `agy`'s stderr
* A time limit of the kit's own on a run of `agy` that waits for a login
* Checking the size of the instructions against `agy`'s limits

## Beyond the request

1. BTR1: taken, now R20
2. **`agy usage` in `SANDBOX.md`.** A line says that `agy usage` shows what is left of the subscription's quota. It
   costs a line. Without it, a developer finds the command in `agy`'s help
