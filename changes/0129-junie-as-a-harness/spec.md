# 0129 Junie as a harness

## Context

The kit knows three harnesses: Claude Code, OpenCode and Codex. Each is a module implementing `HARNESS_CONTRACT`, as
units `0091-one-contract-per-harness`, `0097-the-sandbox-takes-its-harnesses-from-their-modules` and
`0100-codex-as-a-third-harness` set up. The human wants JetBrains' Junie CLI added, so that a step of the orchestrator
can run on it, in the first place as a second reviewer on Gemini models. Junie bills its model calls to the JetBrains AI
credits of the developer's JetBrains subscription, which the human already pays for and has barely used. A second unit,
`0130-antigravity-cli-as-a-harness`, adds Google's Antigravity CLI and builds on what this unit adds to the contract.

The human's session checked Junie on the host and in throwaway containers of `node:26-trixie`, with a DNS resolver
that logged every name looked up, as a user who is not root, with a token of the human's and a few paid runs:

* **Installing.** The npm package `@jetbrains/junie` is a shim whose `postinstall` downloads the build from GitHub
  into the installing user's home, and it lags behind: on 2026-12-03 npm held build 3110.7 (version 26.9.7) and the
  vendor's installer build 4231.3 (version 26.11.4). Only the later build offered the Gemini 4 models. The installer,
  `https://junie.jetbrains.com/install.sh`, takes a build to install from the environment variable `JUNIE_VERSION`,
  as `JUNIE_VERSION=4231.3`, learns the latest from a JSONL file on `raw.githubusercontent.com` and downloads from
  GitHub releases of `jetbrains-junie/junie`. It installs a shell shim at `~/.local/bin/junie` and the build, a JVM
  application of about 160 MB, under `~/.local/share/junie`. `junie --version` prints `Junie version: 26.11.4
  (4231.3)`, the build in brackets being what the installer takes
* **Updates.** The shim applies a pending update at start and the program checks for one. `JUNIE_SKIP_UPDATE_CHECK=1`
  or `--skip-update-check` turns the check off
* **Login.** A token made at `https://junie.jetbrains.com/cli`, given as `--auth` or in `JUNIE_API_KEY`. A run given the
  token does not keep it: a later run without it failed with `Cannot find authorization`. A run without a login exits
  `0` and prints `{"errors":["Cannot find authorization. Please authenticate before running Junie."]}`
* **Billing.** A run on the token reported its cost in its JSON, and Junie's usage log gave it in credits: 0.064
  credits for a short review on `gemini-4-neon`. Besides the model chosen, Junie made calls to a helper model of
  another provider, `gpt-6-luna`, so the code a run reads also reaches that provider
* **Hosts.** A run contacted `ingrazzio-cloud-prod.labs.jb.gg` and `resources.jetbrains.com`, and worked with the
  second one blocked
* **Trust.** In a project directory Junie does not trust it skips the project's configuration, `AGENTS.md` and
  `.junie/` among it, and says so on stderr. `--trust-project` or `JUNIE_TRUST_PROJECT=true` trusts it for the run
* **Instructions.** In a trusted project Junie read both `AGENTS.md` and `.junie/AGENTS.md`. It does not inline a file
  that a line `@path` names: the agent opened it itself in one run and not in another. The human decided that the
  kit's instructions reach Junie through `.junie/AGENTS.md` pointing at the process and the standards in use, as
  they reach Codex through `developer_instructions`
* **Agents.** A file `.junie/agents/<name>.md` with `name` and `description` in its front matter is a custom agent,
  and `--agent <name>` starts the main session as it, with all of Junie's tools. An unknown name exits `1` with
  `Unknown custom agent '<name>'. Available custom agents: junie-cli-docs`, so Junie has an agent of its own,
  `junie-cli-docs`
* **Sessions and headless runs.** `junie` alone starts a session, and `--prompt=<text>` starts one with the prompt
  already sent. A session asks before it runs a tool, and `--brave`, which Junie's help gives for a session, ends the
  questions. A task as the positional argument, or as `--task=<text>`, runs headless. `--output-format json` prints one
  object with `sessionId`, `result`, `changes`, `llmUsage` and, on failure, `errors`. `--output-format json-stream`
  prints one object per line: `{"type":"session","sessionId":...}` first, then `step` objects with `name`, `details`
  and, for a command, `output`, an `error` object with `message` on failure, and a `result` object with `status`,
  `result` and `errors`. A run without a login prints an `error` line and a failed `result` line and no `session` line.
  `--session-id <id> --resume` continues a session. Junie ran a shell command headless without asking
* **Options.** `--model <name>`, `--effort <level>` (its help lists `low`, `medium` and `high`), `--project <dir>`,
  `--agent <name>`, `--system-prompt`, `--allowed-tools` and `--share-anonymous-statistics`. `list-models` prints the
  models as JSON. An unknown model exits `1` and lists the models the account can use
* **No hook.** No hook or notification that runs a command when a turn ends was found in its help

The human decided that Junie's token is one for all projects, kept in a file of the developer's on the host and not in
a project's log directory, where the other harnesses keep their logins.

## Requirements

1. A module of its own implements `HARNESS_CONTRACT` for Junie, named `junie` and titled `Junie`, and stands in
   `HARNESSES` after `codex`. A project can name `junie` in `harnesses`, and every command that goes over the harnesses
   takes it as it takes the other three
2. The contract can describe a harness that the image installs with its vendor's installer rather than from npm: what
   installs it at a version, how the latest version is learned when the host has none, and how a version is read from
   what the host's command prints. Claude Code, OpenCode and Codex are installed from npm as before, at the versions
   chosen as before
3. A Junie wrapper is `.junie/agents/<role>.md`, Markdown with front matter that Junie reads, with `name` the role's
   name and `description` the role file's description, and the body every wrapper holds. `refresh` keeps a `model:`
   line a project pinned in its front matter, as for the other Markdown wrappers. `junie-cli-docs` is Junie's own
   agent, which a role of a project cannot take
4. `.junie/AGENTS.md` is Junie's instruction file. `init` writes it where it is missing, telling Junie to read the
   process and the standards in use before any work, by the paths the kit gives Codex, and prints that it wrote it,
   with no notice. `refresh` does not write a missing file and prints a notice that it is missing. Both print a notice
   where an existing file does not name those paths, and where it names the kit's standards while the project uses
   standards of its own, as for Codex's `.codex/config.toml`
5. `start.command` is `junie`. A run starts in a role with `--agent <role>`. The effort is given as `--effort=<level>`.
   A session starts with the prompt as `--prompt=<text>`, and a headless run with it as `--task=<text>`. The contract
   gives a harness's option for `--skip-permissions` for a session and for a headless run apart: for Junie it is
   `--brave` in a session and nothing in a headless run, which asks no question. Claude Code, OpenCode and Codex give
   the one option they give now for both. Every run of Junie the kit starts, on the host and in the sandbox, headless
   and in a session, passes `--share-anonymous-statistics=false`, before the arguments the developer gives after
   `--` (was BTR1)
6. A headless run of Junie prints JSON lines with `--output-format json-stream`. The session is read from the first
   line's `sessionId`, and a later run of the same session continues it with `--session-id <id> --resume`. The final
   response is the `result` of the `result` line. A run that prints no `session` line has no session to record, and
   its errors are read as requirement 7 says
7. The errors of a headless run are the `message` of each `error` line and each entry of the `errors` of the `result`
   line, in the order printed, so that a run that exits `0` without a login, or with an unknown agent or model, is
   read as failed with Junie's message
8. `--follow` shows each `step` line of a Junie run by its `name`, with the `output` of a command, and the final
   response. `refused` of a Junie run is always empty
9. The image of a project that names `junie` holds the Junie build chosen as for the other harnesses in "Holding a
   harness version" of `SANDBOX.md`: the build its `sandbox/compose.project.yml` gives as `JUNIE_VERSION`, else the
   build that `junie --version` prints on the host, else the latest the vendor publishes when the image is built. The
   image's label names the build as `junie@<build>`, and a start builds the image again when the build it wants
   differs from the label's, as for the others. The agent of a run starts it as `junie`, and the build is not under a
   directory mounted from the host
10. In the sandbox, Junie neither updates itself nor checks for an update, and trusts `/work` in every run, without a
    question, so that it reads the project's `AGENTS.md`, `.junie/AGENTS.md` and `.junie/agents/`
11. `.junie` in the agent's home is Junie's log directory, mounted from the project's log directory on the host as the
    other harnesses' are
12. The token is read from one file of the developer's on the host, `agentrite/junie-token` under `$XDG_CONFIG_HOME`,
    or under `~/.config` when that is not set, and is given to Junie in every sandbox run of a project that names
    `junie` as `JUNIE_API_KEY`. The token is the file's text with the white space at its start and end removed. The
    kit puts it in no command line, in no file of the project, its clone or its log directory, and in no image. Junie
    itself writes its environment, the token among it, into the files of its sessions in its log directory, and
    `SANDBOX.md` says so where it says what the log directory holds
13. A start of the sandbox in a project that names `junie` refuses a token file that a user other than the developer
    can read, naming the file and the command that makes it the developer's alone, and refuses a token file that the
    developer cannot read, naming the file and why it cannot be read. A start without the file, or with
    one that holds nothing but white space, goes on, and prints a line that Junie will not be logged in and where the
    file belongs. A token Junie does not accept is not checked at the start, and the first run fails with Junie's
    message, as requirement 7 reads it
14. The allowlist admits `ingrazzio-cloud-prod.labs.jb.gg` for Junie, with its reason, in a project that names `junie`
15. The sandbox's check of a commit message's trailers is as before this unit. It refuses `Co-Authored-By` in any
    case already, and no other trailer that Junie adds is known
16. In a project that does not name `junie`, nothing changes: the files `init` and `refresh` write, the image, the
    allowlist, the mounts and what a start prints. The one exception is the name `junie-cli-docs`, which a role is
    refused in every project, whatever harnesses it names, as the own agents of the other harnesses are
17. This repository's own files at its root are as before this unit: its `agentrite.json` does not name `junie`, and
    the root holds no `.junie/`
18. The places of "Adding a harness" outside the module name Junie where they name each harness: the usage of
    `agentrite run`, `README.md`, `COMMANDS.md`, `ORCHESTRATOR.md`, `SETUP.md`, `SANDBOX.md`, the `keywords` of
    `package.json`, the pointer package and the components diagram. `SETUP.md` says how to make the token and where
    to put it, and `SANDBOX.md` names the token file in "Where things are kept on the host", Junie's log directory,
    its host, and that Junie sends what it reads to a helper model of another provider besides the model chosen.
    `SETUP.md` says that the kit's runs of Junie share no anonymous statistics unless the developer passes the option
    after `--` themselves, and that a session the developer starts without the kit follows `shareAnonymousStatistics`
    in Junie's own settings. `SETUP.md` says what the token file holds
19. "Adding a harness" of `CONTRIBUTING.md` says what a new harness is asked of what this unit met:
    * what the contract asks of a harness the image installs with its vendor's installer, and that the version of one
      whose installer takes an exact version is chosen in the order and rebuilt by the label as for a harness of npm
    * `start.interactive` and `start.headless`, the command lines of a session and of a headless run with the prompt,
      which also carry an option the kit gives every run, as Junie's anonymous statistics, and the option for
      `--skip-permissions` given for a session and for a headless run apart
    * `wrappers.ownAgents`, the harness's own agents, whose names a role is refused in every project, whatever
      harnesses it names
    * that the instruction file names the process and the standards in use, with the notices `init` and `refresh`
      print for it
    * under its login, a login that the harness does not keep, given at every run from a file of the developer's on
      the host
    * under its trailers, that where none of its own is known, the check stays as it is and the unit says so
20. The tests cover Junie as the existing tests cover the other three harnesses: its module's own readings, its command
    lines, its wrapper as written, recognized and refreshed, its instruction file in `init` and `refresh`, its headless
    readings of the lines printed above, its version read from `Junie version: 26.11.4 (4231.3)`, the token file's
    refusals of a file others can read and of one the developer cannot, its absence and a file of white space only, the
    stream of a run without a login, with no `session` line, the option of `--skip-permissions` in a session and in a
    headless run, the option of the anonymous statistics before the developer's arguments, the refusal of
    `junie-cli-docs` as a role's name in a project that does not name `junie`, and the sandbox's cases that go over
    `HARNESSES`, the version chosen and the label among them

## Decisions

* **Installed by the vendor's installer, not from npm.** The npm package installs the same build through a download in
  `postinstall`, into the home of the user who installs it, and it lagged two months behind the installer, without
  the models the human wants. Installing from npm would keep the contract as it is but give the image an old build,
  or a build that the agent cannot reach when the image installs it as root. The contract is widened rather than
  bent, so that the agy unit, whose CLI is not on npm at all, uses the same member
* **The version followed is the build.** The installer pins by the build, as `4231.3`, and `junie --version` prints it
  in brackets, so the build is what is read and what is passed, and the version before it is not
* **The instructions arrive through a pointer in `.junie/AGENTS.md`.** The human chose it over passing the text of the
  instructions with `--ide-guidelines` on every run. A pointer works in a developer's own session of Junie on the
  host as in the sandbox, and needs no file built per run. `.junie/AGENTS.md` rather than the project's `AGENTS.md`,
  because the root `AGENTS.md` is the project's own and every harness reads it. The cost is that Junie reads the
  files when told to, as Codex does, and not as part of its context
* **One token for all projects, in a file of the developer's.** The human chose one token for every project over one
  per project in its log directory, and a file over an environment variable of the developer's shell, so that the
  token is not in the environment of every program the developer starts. Junie keeps no login of its own, so the
  token must be given on every run. Every project that names `junie` gets the same token, so the agent of any such
  project can read it, as the agent of a run can read the login of any harness of its project
* **The token in Junie's sessions, as a limit.** Junie records its environment in the files of a session, so the token
  given as `JUNIE_API_KEY` is in the session files under the project's log directory on the host, for as long as they
  are kept. Junie takes the token only from its environment or from `--auth` on its command line, which every user of
  the host can read, so the kit cannot keep it out. The files are the developer's, under `<data>`, and the agent of
  the project can read the token in its environment anyway. Revoking the token at JetBrains makes every copy useless,
  and removing the log directory removes them
* **`--trust-project` only in the sandbox.** `/work` cannot be trusted from the host, and the project's `.junie/` is a
  file the agent can write anyway, so trusting it there gives the agent nothing. On the host, trusting a project is
  the developer's, as for Codex
* **Anonymous statistics off in every run the kit starts.** The human wants them off on the host and in the sandbox
  alike. The option is given on the command line rather than written into Junie's settings, because the settings in
  the sandbox live in the log directory, which the agent can write, and on the host they are the developer's own. A
  session the developer starts without the kit is outside it, and Junie's own setting decides there
* **The developer's own option wins.** The arguments after `--` reach Junie unchanged after the kit's option, and the
  kit does not look for `--share-anonymous-statistics` among them. A developer who passes it has chosen. The tests
  check that the kit passes the option, and cannot check what Junie sends
* **`junie-cli-docs` is refused everywhere.** The kit refuses the name of any harness's own agent as a role's in
  every project, so that a project can name a harness later without renaming a role. Junie's agent follows that
  rule, which is the exception to requirement 16
* **No bell for Junie.** Junie has no hook that runs a command when a turn ends. With `"bell": true` a Junie run rings
  no bell, as a limit
* **`--brave` only in a session.** Junie's help gives `--brave` for a session, and a headless run asks no question,
  so the kit gives it only in a session. Junie does not refuse it on a headless command line, so a developer may pass
  it after `--`. The option of `--skip-permissions` differs by the mode, and the contract carries the two apart
* **`refused` is empty.** A headless run of Junie asks no question and refuses no tool for lack of a permission, so
  there is nothing to read
* **The adversary is the agent in the container, as for the sandbox as a whole.** This unit does not defend against a
  compromised installer or build of Junie, against what Junie does in `/work`, which the sandbox is for, nor against
  the agent of a project reading the token, which every project that names `junie` is given
* **The spec names files a reader meets, and leaves the kit's own code to the plan**, as unit 0100 did: the files a
  project holds or Junie reads, the token file and the documents by their names

## Non-goals

* Junie's own modes: `--review`, `--demo`, `--goal`, its gateway, ACP, and its bring-your-own-key providers
* Choosing or limiting the helper model Junie calls besides the model chosen
* Checking on the host that Junie trusts the project, or writing the developer's own configuration of Junie
* A model of Junie in the default orchestrator, or in `templates/project/agentrite.json`
* A bell for Junie, until Junie has a hook for it
* A token per project

## Beyond the request

1. BTR1: taken, now R5
2. **`agentrite run` warns when Junie does not trust the project on the host.** It reads Junie's notice on stderr and
   says that the kit's instructions and wrappers were not read. It costs reading a message Junie does not document
   and a test. Without it, a headless run on the host in an untrusted project works without the kit's instructions,
   and the developer finds out from what the agent does
3. **`list-models` behind the usage of `agentrite run`.** The usage names `junie list-models` as the way to see the
   models of an account. It costs a line. Without it, a developer finds the models from Junie's own error on an
   unknown model, which lists them
