# 0160 Copilot CLI as a harness

## Context

The kit knows five harnesses: Claude Code, OpenCode, Codex, Junie and Antigravity CLI. The human wants GitHub Copilot
CLI, `copilot`, added, so that a developer whose work gives them Claude Code and Copilot CLI can run the kit's roles and
the orchestrator's steps on both.

GitHub documents running `copilot` non-interactively from scripts and in CI, with a token in the environment, so the
orchestrator's use is one the vendor describes. A run is billed in AI credits by the tokens it processes.

The specifier's session checked `copilot` 1.0.125 in a throwaway container of `node:26-trixie`, as a user who is not
root, with no login, since no licence was at hand. It read the CLI's own help, every help topic among it, the schema of
the session events the release holds, and GitHub's documentation of installing, authenticating, programmatic use, custom
agents, custom instructions, hooks and the allowlist.

* **Installing.** `npm install -g @github/copilot` installs a loader and, as an optional dependency, one native binary
  for the platform, of about 250 MB. It needs Node.js 22 or later and the OpenSSL 3 libraries, which the image has. A
  version is pinned as `@github/copilot@<version>`. The vendor's installer, `https://gh.io/copilot-install`, and
  Homebrew install the same release. `copilot --version` prints `GitHub Copilot CLI 1.0.125.` and then a line that names
  `copilot update`. At its first run the binary unpacks its release into `~/.cache/copilot/pkg/`
* **Updates.** It downloads a newer release in the background and runs it at the next start. `COPILOT_AUTO_UPDATE=false`
  turns that off, also for a release already downloaded
* **Login.** `copilot login` on a desktop opens a browser with a callback to the machine, and in a container, over SSH
  and with no display it prints a code to enter at `https://github.com/login/device`. It keeps the token in the system's
  credential store, and where there is none it asks before it writes the token in plain text into
  `~/.copilot/config.json`. A token in `COPILOT_GITHUB_TOKEN`, `GH_TOKEN` or `GITHUB_TOKEN`, in that order, goes before
  a stored login. A fine-grained personal access token of a personal account with the permission "Copilot Requests" is
  taken, a classic one is not. Without a login, a headless run exits `1` with
  `Error: No authentication information found.` on stderr, and with `--output-format json` prints one `result` line on
  stdout
* **Files.** Its settings, its login, its sessions, its hooks and its logs are under `~/.copilot`, which `COPILOT_HOME`
  moves
* **Instructions.** It reads `AGENTS.md`, `CLAUDE.md`, `.claude/CLAUDE.md`, `GEMINI.md`,
  `.github/copilot-instructions.md` and `.github/instructions/**/*.instructions.md` of the repository's root and the
  working directory, and combines them. Its documentation says that a line `@<relative path>` in `AGENTS.md`,
  `CLAUDE.md` or `.github/copilot-instructions.md` includes the file named, also from an included file, when the file is
  inside the repository. `copilot instruction list` named both `AGENTS.md` and `CLAUDE.md` of a test project as sources.
  `init` writes `CLAUDE.md` into every project, whatever its harnesses, and it imports the process, the standards and
  `AGENTS.md` by such lines
* **Agents.** A file `.github/agents/<name>.agent.md` with a `description` in its front matter is a custom agent, and
  `--agent <name>` starts a session or a headless run as it. An agent whose front matter has no `tools` has every tool,
  and `model` chooses its model. It reads `.claude/agents/<name>.md` as well, and files of one name are one agent, the
  one under `.github/agents/` first. Its documentation names the agents `explore`, `task`, `general-purpose`,
  `code-review`, `research`, `rubber-duck` and `security-review` as its own, and release 1.0.125 holds a definition of
  `rem-agent` besides
* **Sessions and headless runs.** `copilot` alone starts a session, and `--interactive`, or `-i`, starts one with a
  prompt already sent. `--prompt`, or `-p`, runs one prompt headless. `--prompt=<text>` with a text that opens with a
  dash was taken as the prompt. An unknown option exits `1` with its message on stderr. `--session-id=<uuid>` gives a
  new session its id, and `--resume=<id>` continues one. `--output-format json` prints one JSON object per line. The
  last is `{"type":"result","sessionId":...,"exitCode":...,"usage":{...}}`. The schema of the release names the other
  events by `type` with their fields under `data`: `session.start` with `sessionId`, `assistant.message` with `content`,
  `tool.execution_start` with `toolName` and `arguments`, `tool.execution_complete` with `success` and `error`,
  `subagent.started` with `agentName`, `permission.requested` and `permission.completed`, and `session.error` with
  `message`
* **Permissions.** A headless run cannot ask, and denies a tool that no rule allows. `--allow-all` allows every tool,
  path and URL. By its help a headless run in a folder that is not trusted skips the folder's MCP servers and hooks, and
  nothing else
* **Model and effort.** `--model=<id>` chooses the model and `--reasoning-effort=<level>` the effort, with `none`,
  `minimal`, `low`, `medium`, `high`, `xhigh` or `max`. A level that is none of them exits `1`
* **Hooks.** A JSON file in `~/.copilot/hooks/` runs a command at `agentStop`, when the main agent finishes a turn, and
  at `notification`, which a permission prompt raises too
* **Commits.** By default it tells the agent to add a `Co-authored-by` trailer to a commit, which its setting
  `includeCoAuthoredBy` turns off

After the human took a licence of a personal account and installed `copilot` 1.0.125 on the host, the specifier's
session made three headless runs there, in a project made for it, through a proxy that logged every host asked for and,
in the second and third, refused all but two:

* **Instructions.** A run read `CLAUDE.md`, the file it imports with `@kit/process.md`, and the file that one imports
  with `@nested.md`, beside it in `kit/`: a path is relative to the file that names it. It read `AGENTS.md` twice, as a
  source of its own and through the import of `CLAUDE.md`, and said so
* **Agents.** `--agent=reviewer` started the run as the agent of `.github/agents/reviewer.agent.md`, with every tool, in
  a folder that was not trusted
* **Sessions.** The run took the id given with `--session-id=<uuid>`, and its `session.start` and `result` lines named
  it. A second run with `--resume=<id>` knew the first one's reply
* **Lines.** A turn that calls a tool prints an `assistant.message` with an empty `content`, and the last
  `assistant.message` holds the reply. A line of a subagent, its `assistant.message` and `tool.execution_start` among
  them, has an `agentId` beside its `type`, and a line of the main agent has none. A subagent's start is a
  `tool.execution_start` of the tool `task` and then a `subagent.started` with its `agentName`. A shell command is a
  `tool.execution_start` of the tool `bash` with the command as `command` of its `arguments`
* **Hosts.** A run with nothing blocked asked for `api.github.com`, `api.individual.githubcopilot.com`,
  `cafe.github.com`, `exp.individual.githubcopilot.com` and `telemetry.individual.githubcopilot.com`. A run with all but
  the first two refused exited `0` with its reply, in 16 seconds where the others took 3 to 5. With
  `COPILOT_TELEMETRY_DISABLED=true` a run asked for the first two and `exp.individual.githubcopilot.com` alone, and
  worked with that one refused. No run was made with a licence of an organization

After the human made the token and put it in the file, two more runs were made in a throwaway container with no other
login, the token given as `COPILOT_GITHUB_TOKEN`:

* **A token of the file.** A fine-grained token of the human's personal account with the permission "Copilot Requests"
  alone answered a prompt and exited `0`
* **A token GitHub does not accept.** A run exited `1` with
  `Error: Authentication token found but could not be validated.` and GitHub's `Bad credentials` on stderr, and printed
  one `result` line with the `exitCode` `1` and no `session.error` line. On the host, with a login `copilot` had kept,
  the same token was passed over without a word and the run answered

The spec-reviewer's session ran `copilot` 1.0.125 in a throwaway container with no network, the token a made-up one
that opens as a classic token does: the run exited `1` with
`Error: Classic Personal Access Tokens (ghp_) are not supported by Copilot.` and printed no `result` line. A session
started with that token showed a warning that `COPILOT_GITHUB_TOKEN` is
ignored, which named `/login` and replacing the token, and did not exit. A headless run with a token of the other form
and no network printed `Error: Authentication token found but could not be validated.` and then
`Your token may still be valid. Check your network connection and try again.`

Not checked, and taken from the documentation and the schema alone:

* whether a `session.error` is printed for an error the run recovers from, which requirement 6 does not depend on
* what `copilot` does with a custom agent of the name of one of its own, which requirement 2 refuses whatever it does
* a run with a licence of an organization

## Requirements

1. A module of its own implements `HARNESS_CONTRACT` for Copilot CLI, named `copilot` and titled `Copilot CLI`, and
   stands in `HARNESSES` after `agy`. A project can name `copilot` in `harnesses`, and every command that goes over the
   harnesses takes it as it takes the others
2. A `copilot` wrapper is `.github/agents/<role>.agent.md`, Markdown with front matter that `copilot` reads, with `name`
   the role's name and `description` the role file's description, no `tools`, and the body every wrapper holds.
   `refresh` keeps a `model:` line a project pinned in its front matter, as for the other Markdown wrappers. `explore`,
   `task`, `general-purpose`, `code-review`, `research`, `rubber-duck`, `security-review` and `rem-agent` are
   `copilot`'s own agents, which a role of a project cannot take
3. `CLAUDE.md` is `copilot`'s instruction file, the file `init` writes into every project. For `copilot`, `init` and
   `refresh` write nothing besides, and print the notices they print for Claude Code where `CLAUDE.md` is missing, does
   not import the process and the standards in use, or imports the kit's standards while the project uses standards of
   its own, each naming Copilot CLI. A project that names both `claude` and `copilot` gets each notice once
4. `start.command` is `copilot`. A run starts in a role with `--agent=<role>`. The model is given as the other
   harnesses' is, and the effort as `--reasoning-effort=<level>`. A session starts with the prompt as
   `--interactive=<text>`, and a headless run with it as `--prompt=<text>`. The option for `--skip-permissions` is
   `--allow-all`, in a session and in a headless run alike
5. A step of the orchestrator runs `copilot` headless with `--output-format json`, which the step gives after `--`, as
   it gives the other harnesses' output options. A new run is given its session as `--session-id=<uuid>`, with an id the
   kit makes, and a later run of the same session continues it with `--resume=<id>`, as for Claude Code. A line of a
   subagent has an `agentId` beside its `type`, and a line of the main agent has none. The final response is the
   `content` of the last `assistant.message` line without an `agentId` whose `content` is not empty. A run that prints
   no such line gives no final response, and the orchestrator judges the step as it judges a step of any harness that
   gave none
6. The errors of a step of the orchestrator on `copilot` are the `message` of each `session.error` line, in the order
   printed, when the `exitCode` of the `result` line is not `0` or the run prints no `result` line. A run whose `result`
   line has the `exitCode` `0` has none
7. `--follow` shows each `tool.execution_start` line of a `copilot` run by its `toolName`, with the command of a shell
   tool, each `subagent.started` line by its `agentName`, and each `assistant.message` line without an `agentId` whose
   `content` is not empty by its `content`, each as its line is printed and in that order, as it shows the messages of
   Claude Code, Codex and OpenCode. The last of those messages is the final response of requirement 5. `refused` of a
   `copilot` run is always empty
8. The image of a project that names `copilot` holds `@github/copilot` of npm, at the version chosen as for the other
   harnesses of npm in "Holding a harness version" of `SANDBOX.md`: the version its `sandbox/compose.project.yml` gives
   as `COPILOT_VERSION`, else the version `copilot --version` prints on the host, else the latest of the registry when
   the image is built. The version is read from a first line of the form `GitHub Copilot CLI 1.0.125.`. The image's
   label names it as `copilot@<version>`, and a start builds the image again when the version it wants differs from the
   label's
9. In the sandbox, `copilot` neither downloads a newer release nor runs one it downloaded before
10. `.copilot` in the agent's home is `copilot`'s log directory, mounted from the project's log directory on the host as
    the other harnesses' are
11. The token is read from one file of the developer's on the host, `agentrite/copilot-token` under `$XDG_CONFIG_HOME`,
    or under `~/.config` when that is not set, and is given to `copilot` in every sandbox run of a project that names
    `copilot` as `COPILOT_GITHUB_TOKEN`. The token is the file's text with the white space at its start and end removed.
    The kit puts it in no command line, in no file of the project, its clone or its log directory, and in no image
12. A start of the sandbox in a project that names `copilot` treats the token file as it treats Junie's, in Junie's
    order. First, a start without the file, or with one that holds nothing but white space, whoever can read it, goes
    on, and prints a line that Copilot CLI will not be logged in and where the file belongs. Then it refuses a file that
    the developer cannot read, then one that a user other than the developer can read, then one whose token holds a tab
    or a line break inside it, each with the message it gives for Junie's, naming this file and never the token. A token
    `copilot` does not accept is not checked at the start, and the kit does not end a run for it: `copilot` is then not
    logged in, a headless run fails with `copilot`'s own message, and a session may stay open with a warning, as
    requirement 21 gives the cases
13. The allowlist admits, for `copilot`, in a project that names it, `api.github.com` and
    `api.individual.githubcopilot.com`, each with its reason, and no other host
14. With `"bell": true`, `copilot` in the sandbox rings the bell through the sandbox's bell script when its main agent
    finishes a turn and when it asks for a permission
15. The sandbox's check of a commit message's trailers is as before this unit. It refuses `Co-Authored-By` in any case
    already, which is the trailer `copilot` adds
16. In a project that does not name `copilot`, nothing changes: the files `init` and `refresh` write, the notices they
    print, the image, the allowlist, the mounts and what a start prints. The one exception is the names of `copilot`'s
    own agents, which a role is refused in every project, whatever harnesses it names, as the own agents of the other
    harnesses are
17. This repository's own files at its root are as before this unit: its `agentrite.json` does not name `copilot`, and
    the root holds no `.github/agents/`
18. The places of "Adding a harness" outside the module name Copilot CLI where they name each harness, as requirement 18
    of unit 0129 lists them, and the module is in `files` of `package.json` and in the test of the package's files.
    `HARNESSES.md` has a section for Copilot CLI, with the headings of the other sections. `SANDBOX.md` names the token
    file and `copilot`'s log directory in "Where things are kept on the host". The section says:
    * how to make the token, a fine-grained personal access token of the developer's own account with the permission
      "Copilot Requests" and no other, what the token file holds and where to put it
    * the two hosts the kit admits, and apart from them the three hosts a run was seen asking for that the kit does not
      admit, `cafe.github.com`, `exp.individual.githubcopilot.com` and `telemetry.individual.githubcopilot.com`, with
      that a turn did not need them
    * that the kit was checked with a licence of a personal account. With a seat of an organization, `copilot` works
      only where the organization's policy allows the CLI and the developer can make that token on their own account, as
      GitHub documents, and no run checked it. Where both hold, such a licence may send its requests to another host,
      which the developer adds to the project's own allowlist
    * that on the host the kit gives `copilot` no token, and that a token the developer exported as
      `COPILOT_GITHUB_TOKEN`, `GH_TOKEN` or `GITHUB_TOKEN` goes before a login `copilot` has kept, so that a developer
      unsets or replaces one that is stale, with a link to GitHub's authentication reference for the rest
    * that `copilot` may send a session's history to the developer's GitHub account, where the plan and the policy of
      the account have it, that the setting `remoteExport` set to `false` turns it off for a run that says nothing else,
      and that `--sync-session=on` and `--sync-session=off` decide it for one run whatever the setting holds, as GitHub
      documents and no run checked
    * that the project's `AGENTS.md` is read twice
19. "Adding a harness" of `CONTRIBUTING.md` says that a harness may read the instruction file of another, as `copilot`
    reads `CLAUDE.md`, and what the contract asks of such a harness
20. The tests cover `copilot` as the existing tests cover the other harnesses: its module's own readings, its command
    lines, its wrapper as written, recognized and refreshed, the notices of `init` and `refresh` in a project that names
    `copilot` alone and in one that names `claude` too, its headless readings of the lines a run with a login printed, a
    subagent's lines, a run without a login and a run that prints no `result` line among them, as the run with a classic
    token is, its version read from
    `GitHub Copilot CLI 1.0.125.`, what `--follow` shows of a run with a message before its last, the token file's
    refusals, the one of a token with a tab or a line break among them, its absence, a file of white space only and one
    of white space only that another user can read, the refusal of each of `copilot`'s own agents as a role's name in a
    project that does not name `copilot`, and the sandbox's cases
    that go over `HARNESSES`, the version chosen and the label among them
21. "When something goes wrong" of `SANDBOX.md` has an entry for `copilot` in the sandbox that is not logged in. It
    says what is seen, why and what to do, by these cases:
    * no token, where the file is missing or holds nothing but white space: a headless run fails with
      `Error: No authentication information found.`
    * a token GitHub does not accept: a headless run fails with
      `Error: Authentication token found but could not be validated.` and GitHub's `Bad credentials`
    * a classic token: a headless run fails with
      `Error: Classic Personal Access Tokens (ghp_) are not supported by Copilot.`, and a session starts with a warning
      that `COPILOT_GITHUB_TOKEN` is ignored
    * a token that could not be checked: a headless run fails with
      `Error: Authentication token found but could not be validated.` and a line that the token may still be valid and
      to check the network connection. The token is left as it is, and the entry says so

    For the first three, the developer puts a fine-grained token in the file as the section of `HARNESSES.md` says and
    starts the sandbox again, and does not sign in as `copilot`'s message suggests, with `/login` among it. The section
    of `HARNESSES.md` points to the entry and does not describe the failure

## Decisions

* **Who uses it, and for what.** A developer with a Copilot licence of a personal account runs the kit's roles in
  sessions of `copilot` on the host and in the sandbox, and the orchestrator's steps on it headless. The
  requirements hold for `copilot` on `github.com`, logged in on the host however the developer chose, and in the sandbox
  through the token file. A seat of an organization is not promised: every run was made with a personal licence, and
  GitHub documents that an organization's policy can turn the CLI off and that the token is one of the developer's own
  account. `HARNESSES.md` says under which conditions it works, so that a developer is not sent to the allowlist for
  what the allowlist cannot mend
* **Built after 0161.** The human decided that unit `0161-a-document-of-the-harnesses` is built first, so that what a
  developer does to use `copilot` is written once, in its section of `HARNESSES.md`
* **Installed from npm.** The package holds the vendor's own binary for the platform at an exact version, so the
  contract's member for npm serves as it is, and the version follows the host as unit
  `0027-harness-versions-follow-the-host` decided. The vendor's installer was rejected: it would need a script of the
  kit's as Junie's does, for the same binary
* **`CLAUDE.md` is the instruction file.** The human chose it. `init` writes `CLAUDE.md` into every project, and a run
  of `copilot` was seen to read it and its imports. A file of `copilot`'s own, as `.github/copilot-instructions.md`, was
  rejected: `copilot` would read the kit's instructions twice, about 4,500 tokens more in every run, and GitHub's cloud
  agent and code review read that file too, on a checkout that holds no `node_modules`. The cost is that the file's
  title and first lines name Claude Code, which `copilot` reads as text
* **The project's `AGENTS.md` is read twice, as a limit.** `copilot` reads `AGENTS.md` itself and again through the
  import of `CLAUDE.md`, and the run seen said so. Taking the import out of `CLAUDE.md` would take the project's
  instructions from Claude Code, and `copilot` has no option that leaves out one source. The cost is the size of the
  project's `AGENTS.md` once more in every run
* **A role through `--agent`.** A custom agent without `tools` has every tool, so a run that starts as a role loses
  nothing, as with Claude Code and Junie, and unlike Antigravity CLI
* **`copilot`'s own agents are refused everywhere**, as the kit refuses the own agents of every harness, so that a
  project can name a harness later without renaming a role. A project with a role named `code-review`, `security-review`
  or `task` is refused once this unit is in the kit, and renames the role. The refusal names the harness
* **The wrappers are also agents on GitHub.** GitHub's cloud agent reads `.github/agents/` of a repository on
  `github.com`, so a project there offers the roles as custom agents on the web, where the role files are in the
  checkout and the kit's package is not. The kit does not prevent it, as a limit
* **One token for all projects, in a file of the developer's, as for Junie.** The human chose it. A login inside the
  sandbox was rejected:
  its code is entered at `github.com`, and `copilot` reaches that page's service from the container, so the allowlist
  would admit `github.com` to the agent of every project that names `copilot`. It would also keep a token of the scope
  of the Copilot CLI app in the project's log directory, where a token that can make Copilot requests and nothing else
  is enough. `copilot` takes the token from its environment, so the agent of a run can read it, as the agent of a run
  can read the login of any harness of its project
* **`api.github.com` is admitted, as a limit.** Every run contacts it, so the agent of a project that names `copilot`
  reaches GitHub's API, with the token of the file, which can make Copilot requests alone, and without a token for what
  GitHub gives anyone
* **Only the hosts that were seen.** The human decided that the allowlist admits no host on a guess. The runs were made
  with a licence of a personal account, whose model requests go to `api.individual.githubcopilot.com`. GitHub's
  documentation names hosts under `business.githubcopilot.com` and `enterprise.githubcopilot.com` for the other
  licences, which nobody saw a run contact, so the kit does not admit them. A developer with such a licence adds the
  host their run asks for to the `ALLOWLIST` of the project's own compose file, as a limit, and `HARNESSES.md` says so
* **The kit trusts no folder.** A headless run in a folder that is not trusted reads the instructions and the agents,
  and skips only the folder's MCP servers and hooks, which the kit does not use. A session asks once and remembers the
  answer in the log directory. On the host, trusting a project is the developer's
* **An error only of a run that failed.** The stream may hold a `session.error` that the run recovered from, so the
  errors are read only where the run's own exit code says it failed, as a tool's error of `agy` is not a run's error
* **`refused` is empty.** The kit passes `--allow-all` only where a run is given `--skip-permissions`. Without it a
  headless run denies what it would ask for and goes on, in the sandbox as on the host, which the kit does not read, as
  a limit
* **`--follow` shows every message of the main agent.** The human decided it. The other harnesses' messages are shown
  as they arrive, between the calls. Showing the final response alone was rejected: it would come at the end of the run,
  after the calls it preceded
* **The token file is Junie's in every case.** The human decided it: the same order of the checks, so that a file of
  white space that another user can read goes on with the line, and the same refusal of a token with a tab or a line
  break inside it
* **A failed login is described in `SANDBOX.md` alone**, as unit 0161 decided for every failure a reader recovers from
* **A classic token is not refused at the start.** The start checks the file and not the token, as for Junie. The
  entry of requirement 21 says what to do
* **The entry of a failed login covers what was seen.** The human decided it. Requirement 21 gives the entry by its
  cases, with the messages the context records. A message of `copilot` on its login that nobody saw, in a session or in
  a headless run, is a limit and no failure of requirement 21
* **What `copilot` does on the host outside the kit is given by its normal case.** The human decided it. Where the
  section of `HARNESSES.md` says what `copilot` does that the kit does not control, as which login it takes on the host
  and whether it sends a session's history, it gives the normal case and links GitHub's reference. An exception GitHub
  documents that the section leaves out, as the token Codespaces gives, is a limit and no failure of requirement 18
* **The trailer is left to the check.** `includeCoAuthoredBy` is a setting in `copilot`'s log directory, which the agent
  can write, so the kit does not set it. The check of the sandbox refuses the trailer, and the standards forbid it
* **The adversary is the agent in the container, as for the sandbox as a whole.** This unit does not defend against a
  compromised package or binary of `copilot`, against what `copilot` does in `/work` with `--allow-all`, which the
  sandbox is for, nor against the agent of a project reading the token, which every project that names `copilot` is
  given
* **The spec names files a reader meets, and leaves the kit's own code to the plan**, as units 0100, 0129 and 0130 did

## Non-goals

* A login of `copilot` inside the sandbox
* GitHub Enterprise Cloud with data residency, `COPILOT_GH_HOST`, and a login through Microsoft Entra
* `copilot`'s own model providers, its offline mode, its MCP servers, plugins, skills, workflows, memories, fleet and
  autopilot modes, its own sandbox of commands, its ACP server and its remote control
* A model of `copilot` in the default orchestrator, or in `templates/project/agentrite.json`
* Reading a denied permission from a run's lines
* A token per project
* Keeping the roles from GitHub's cloud agent

## Beyond the request

1. **No client telemetry in a run the kit starts.** Every run of `copilot` the kit starts, on the host and in the
   sandbox, passes `--disable-client-telemetry`, as every run of Junie shares no anonymous statistics. It costs an
   option and a test. Without it, `copilot` sends its client telemetry as the developer's own settings say, and in the
   sandbox each run asks for `cafe.github.com` and `telemetry.individual.githubcopilot.com`, which the allowlist does
   not admit. The one run seen with them blocked took 16 seconds where the others took 3 to 5, which one run does not
   explain
2. **No history sent to the account from a run the kit starts.** Every run of `copilot` the kit starts passes
   `--sync-session=off`, so that the session's history is not exported to the developer's GitHub account. It costs an
   option and a test. Without it, `HARNESSES.md` names the setting and the option, by requirement 18, and the developer
   turns it off themselves. No run checked that a session is exported
3. **The token kept out of the agent's commands.** A sandbox run passes `--secret-env-vars=COPILOT_GITHUB_TOKEN`, so
   that `copilot` removes the token from the environments of the shells and the MCP servers it starts and masks it in
   some of its output, as its help says. A value that reaches a tool's result another way still goes to the model and
   the session's history. It costs an option, a test and a check with a licence that the run still authenticates. It is
   no boundary, since the agent can
   read the environment of `copilot`'s own process. Without it, a command of the agent sees the token in its
   environment, as with Junie
4. **A denied permission as `refused`.** `refused` reads the `permission.completed` lines of a headless run, so that a
   step without `--skip-permissions` reports what `copilot` denied. It costs a run with a licence to see the
   lines, the reading and its tests. Without it, such a step is judged by its exit status and its response
