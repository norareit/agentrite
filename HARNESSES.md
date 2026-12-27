# The harnesses

For a developer of a project that uses the kit, who has chosen a harness or is choosing one. Each section says what
you do to use that harness with the kit and what is particular to it: its files in the project, how it is logged in,
the hosts it opens, where its version in the sandbox comes from, how a run starts and what you meet with it alone. What
holds for every harness is in [`SETUP.md`](SETUP.md), [`SANDBOX.md`](SANDBOX.md) and [`COMMANDS.md`](COMMANDS.md).

| Harness         | Name       | Logging in                                                    |
|-----------------|------------|---------------------------------------------------------------|
| Claude Code     | `claude`   | A token in a file on the host, or from the sandbox's shell    |
| OpenCode        | `opencode` | From the sandbox's shell, once per log directory              |
| Codex           | `codex`    | A device code or an API key, once per log directory           |
| Junie           | `junie`    | A token you make and put in a file on the host                |
| Antigravity CLI | `agy`      | Your Google login, by a pasted code, once per log directory   |
| Copilot CLI     | `copilot`  | A token you make and put in a file on the host                |

The name is the one `npx agentrite init` takes and `harnesses` of `agentrite.json` holds.

## Claude Code

### The files in the project

* The role wrappers are in `.claude/agents`
* Claude Code gets the kit's instructions from `CLAUDE.md`, which imports them and `AGENTS.md`
* `init` writes a missing `CLAUDE.md`. `init` and `refresh` never change one that exists, and print a notice of what it
  lacks. See
  ["How the kit's instructions reach an agent"](SETUP.md#how-the-kits-instructions-reach-an-agent) of `SETUP.md`

### Logging in

* On the host, the kit depends on no login of Claude Code's: a run on the host uses Claude Code's own, and the kit
  gives it no token there
* In the sandbox, Claude Code can be logged in by a token that the kit reads from a file of yours on the host. Every
  start of a sandbox of a project that names `claude` gives it to the run as `CLAUDE_CODE_OAUTH_TOKEN`, which Claude
  Code reads before its saved login: in a session, a unit run, a variant and a resumed run alike
* Make the token on the host with `claude setup-token`. It needs a subscription, and the token is valid for one year
* Put it in the file `agentrite/claude-token` under `$XDG_CONFIG_HOME`, or under `~/.config` when that is not set. The
  file holds the token alone, with white space around it allowed, and is to be yours alone, as
  `chmod 600 ~/.config/agentrite/claude-token`. A start of the sandbox refuses a file that others can read, and says so
* To replace the token, write the new one over the old one in the file. To end its use, remove the file. Each holds
  from the next start
* A token of `claude setup-token` does not work with `--bare`, with Remote Control or with the connectors of claude.ai
* The agent in the sandbox can read the token, as it can read the saved login. The token lasts a year, where the saved
  login's access token lasts 8 hours and is renewed by a refresh token that the agent can read as well
* The wrapper reads the file at each start, and puts the token in no command line, no file and no message
* Without the file, or with one that holds nothing but white space, Claude Code is logged in from the sandbox's shell,
  and the login is kept. It is logged in once per home volume: start `claude` there, run `/login` and follow what it
  asks. That one login serves every run of the project, variants among them
* Where the token and the login are kept is in
  ["Where things are kept on the host"](SANDBOX.md#where-things-are-kept-on-the-host) of `SANDBOX.md`

### Hosts

The hosts the allowlist admits in a project that names `claude`:

| Host                  | What it is for                                                   |
|-----------------------|------------------------------------------------------------------|
| `api.anthropic.com`   | The API Claude Code uses                                         |
| `platform.claude.com` | Claude Code contacts it at start-up when it holds no saved login |

Claude Code was also seen asking for these, which the kit does not admit. It showed its prompt and its status line
without them, as unit 0028 recorded:

* `raw.githubusercontent.com`, at start-up
* `downloads.claude.ai`
* `github.com`
* `http-intake.logs.us5.datadoghq.com`

### Its version in the sandbox

The version of the npm package `@anthropic-ai/claude-code`: the one your project gives in the build argument
`CLAUDE_CODE_VERSION`, else the one installed on the host, else the latest published when the image is built. See
["Holding a harness version"](SANDBOX.md#holding-a-harness-version) of `SANDBOX.md`.

### Running it

* `npx agentrite run <role> claude <unit>` starts it with `--agent <role>`
* `--skip-permissions` gives `--dangerously-skip-permissions`, which bypasses every check
* `--effort <level>` gives `--effort=<level>`
* A model is named like `claude-sonnet-5-5`

See [`agentrite run`](COMMANDS.md#agentrite-run) of `COMMANDS.md`.

### What is particular to it

* A status line of your own is shown in the sandbox when `~/.claude/statusline-command.sh` is a file on the host that
  can be read as the sandbox starts. See ["The status line"](SANDBOX.md#the-status-line) of `SANDBOX.md`
* How long its sessions are kept in the sandbox follows `cleanupPeriodDays` of the host's `~/.claude/settings.json`,
  and of no other file of the host. See
  ["Where things are kept on the host"](SANDBOX.md#where-things-are-kept-on-the-host) of `SANDBOX.md`
* When your organization delivers managed settings from the claude.ai console, Claude Code may ignore the status
  line, the bell and the session period that the kit gives it
* For pasting an image into a session in the sandbox, see "When something goes wrong" of
  [`SANDBOX.md`](SANDBOX.md#when-something-goes-wrong)

## OpenCode

### The files in the project

* The role wrappers are in `.opencode/agents`
* OpenCode gets the kit's instructions from the `instructions` list of `opencode.json` at the project root
* `init` writes a missing `opencode.json` and amends one it can. `init` and `refresh` print a notice for what is
  missing that they do not add, and `refresh` never changes the file. See
  ["How the kit's instructions reach an agent"](SETUP.md#how-the-kits-instructions-reach-an-agent) of `SETUP.md`

### Logging in

* On the host, the kit depends on no login of OpenCode's: a run on the host uses OpenCode's own
* In the sandbox, OpenCode is logged in from the sandbox's shell, and the login is kept. It is logged in once per log
  directory, so a new home volume of the project needs no new login of OpenCode. That one login serves every run of the
  project: a variant takes it at each start, and a new login made in a variant is added to the project's. A login that
  OpenCode renews in a variant stays in that variant
* For OpenAI with a ChatGPT account, run `opencode auth login openai --method chatgpt-headless`, open the address it
  prints in any browser and enter the code there. For a login that needs a callback to `localhost`, see "When
  something goes wrong" of [`SANDBOX.md`](SANDBOX.md#when-something-goes-wrong)
* For OpenAI with an API key, run `opencode auth login openai --method key` and paste the key when it asks. The
  project needs `api.openai.com` in its `ALLOWLIST`, unless it names `codex`, which admits it
* For another provider, run `opencode auth login` and follow what it asks. Add the provider's API host to the project's
  `ALLOWLIST`, unless the kit admits it already
* Where the login is kept is in ["Where things are kept on the host"](SANDBOX.md#where-things-are-kept-on-the-host)
  of `SANDBOX.md`

### Hosts

The hosts the allowlist admits in a project that names `opencode`:

| Host                 | What it is for                                                    |
|----------------------|-------------------------------------------------------------------|
| `models.opencode.ai` | OpenCode fetches its model catalog from it                        |
| `auth.openai.com`    | OpenCode logged in with a ChatGPT account signs in there          |
| `chatgpt.com`        | OpenCode logged in with a ChatGPT account sends its prompts there |

Hosts it was recorded asking for that the kit does not admit: Nothing.

### Its version in the sandbox

The version of the npm package `@opencode/cli`: the one your project gives in the build argument `OPENCODE_VERSION`,
else the one installed on the host, else the latest published when the image is built. See
["Holding a harness version"](SANDBOX.md#holding-a-harness-version) of `SANDBOX.md`.

### Running it

* `npx agentrite run <role> opencode <unit>` starts it with `--standalone`, a server of its own. A headless run gets
  `--agent <role>`, and a session gets the role and the model in `OPENCODE_CONFIG_CONTENT`
* `--skip-permissions` gives `--auto`, which approves what is not explicitly denied
* `--effort <level>` is joined to the model, as `--model=<id>#<level>`, and is refused for a model that already names a
  variant after a `#`
* A model is named like `openai/gpt-6.2-sol`

See [`agentrite run`](COMMANDS.md#agentrite-run) of `COMMANDS.md`.

### What is particular to it

* A session is not given the prompt at its start: the kit prints it, and you give it as the first message
* The kit needs OpenCode 2
* An effort that the model does not have makes a headless run end with OpenCode's error, and a session run at the
  model's default variant without a word
* A session that the kit resumes keeps its own role, model and effort
* The local providers of your OpenCode configuration on the host can be given to OpenCode in the sandbox. See
  "OpenCode and the host's local providers" in
  ["The local model server"](SANDBOX.md#the-local-model-server) of `SANDBOX.md`
* A command of OpenCode that you connect to a run yourself is not given `--standalone`. See
  ["Two agents on one unit"](SANDBOX.md#two-agents-on-one-unit) of `SANDBOX.md`
* It has no status line of yours in the sandbox
* It has no web search in the sandbox, where the kit's configuration of it holds `"websearch": false`. From OpenCode
  2.0.29 on, neither a project nor a developer can turn it on. Below 2.0.29, a provider chosen for it in OpenCode's
  configuration can bring it back. See ["Reaching more hosts"](SANDBOX.md#reaching-more-hosts) of `SANDBOX.md`
* On the host, a headless run can fail over a web search. OpenCode asks for consent at the first one, which nobody can
  answer there, and the run ends with 1, also when the model gave its answer. `"websearch": false` in your own
  configuration of OpenCode, `~/.config/opencode/opencode.json`, prevents it

## Codex

### The files in the project

* The role wrappers are in `.codex/agents`
* Codex gets the kit's instructions from the `developer_instructions` of `.codex/config.toml`
* `init` writes a missing `.codex/config.toml`. `init` and `refresh` never change one that exists, and print a notice
  of what it lacks. See
  ["How the kit's instructions reach an agent"](SETUP.md#how-the-kits-instructions-reach-an-agent) of `SETUP.md`

### Logging in

* On the host, the kit depends on no login of Codex's: a run on the host uses Codex's own. Codex loads
  `.codex/config.toml` and `.codex/agents/` only in a project you marked trusted in your own configuration of Codex, as
  Codex asks at its first interactive start in the project
* In the sandbox, Codex is logged in from the sandbox's shell, and the login is kept. It is logged in once per log
  directory, as OpenCode is, and that one login serves every run of the project, variants among them
    * With a ChatGPT account, log in with a device code, which needs no browser to reach the sandbox: run
      `codex login --device-auth`, open the address it prints on the host and enter the code there
    * With an API key, run `codex login --with-api-key`, which reads the key from its standard input: paste the key,
      press Enter and then Ctrl-D
* Codex loads the project's `.codex/config.toml` and `.codex/agents/` in every run of the sandbox, `--in-place`,
  `--workdir` and a unit run alike, with no need to mark the project trusted: the kit's configuration of Codex in the
  sandbox trusts `/work`. It also turns Codex's check for an update off, and neither the project nor the home can turn
  it back on
* Where the login is kept is in ["Where things are kept on the host"](SANDBOX.md#where-things-are-kept-on-the-host)
  of `SANDBOX.md`

### Hosts

The hosts the allowlist admits in a project that names `codex`:

| Host              | What it is for                                                    |
|-------------------|-------------------------------------------------------------------|
| `api.openai.com`  | Codex logged in with an API key sends its prompts there           |
| `chatgpt.com`     | Codex logged in with a ChatGPT account sends its prompts there    |
| `auth.openai.com` | Codex logs in with a ChatGPT account there, by a device code too  |

Codex was also seen asking for these, which the kit does not admit, as unit 0100 recorded. A turn needed none of them:

* `github.com`, `api.github.com` and `raw.githubusercontent.com`, for its sync of curated plugins and its announcement
  tip, as its log gives them
* `files.openai.com`, which its log does not name
* `ab.chatgpt.com`, for the export of its metrics
* Hosts under `oaiusercontent.com`, such as `sdmntprsouthcentralus.oaiusercontent.com`, for the downloads of the
  bundles of the remote plugins installed in the account

### Its version in the sandbox

The version of the npm package `@openai/codex`: the one your project gives in the build argument `CODEX_VERSION`, else
the one installed on the host, else the latest published when the image is built. See
["Holding a harness version"](SANDBOX.md#holding-a-harness-version) of `SANDBOX.md`.

### Running it

* `npx agentrite run <role> codex <unit>` starts it with a prompt that opens with the role and its file, since Codex has
  no option that starts a session as one of its agents
* `--skip-permissions` gives `--dangerously-bypass-approvals-and-sandbox`, which skips every approval and Codex's own
  sandbox
* `--effort <level>` gives `-c model_reasoning_effort=<level>`
* A model is named like `gpt-6.2-sol`

See [`agentrite run`](COMMANDS.md#agentrite-run) of `COMMANDS.md`.

### What is particular to it

* The project's `developer_instructions` replaces one that your own configuration of Codex sets, rather than adding
  to it
* A model pinned in a role's wrapper holds only for a subagent of that role, not for the run itself
* A step of the orchestrator is followed by Codex's messages alone, with no tool call, and never has a refused call
* A `notify` that the project's `.codex/config.toml` or the home sets stands above the kit's bell
* It has no status line of yours in the sandbox

## Junie

### The files in the project

* The role wrappers are in `.junie/agents`
* Junie gets the kit's instructions from `.junie/AGENTS.md`, which points at the files
* `init` writes a missing `.junie/AGENTS.md`. `init` and `refresh` never change one that exists, which may hold your
  own text, and print a notice of what it lacks. See
  ["How the kit's instructions reach an agent"](SETUP.md#how-the-kits-instructions-reach-an-agent) of `SETUP.md`

### Logging in

* On the host, the kit depends on no login of Junie's: a run on the host uses Junie's own. Junie loads
  `.junie/AGENTS.md`, `AGENTS.md` and `.junie/agents/` only in a project it trusts, which is yours to grant. The kit
  does not check the trust
* In the sandbox, Junie keeps no login of its own. It is logged in by a token, which the kit gives it at every run of
  the sandbox and never writes anywhere. Every run of a project that names `junie` is given the token in your file
  `agentrite/junie-token` as `JUNIE_API_KEY`, so there is nothing to log in to in the sandbox
* Make the token at `https://junie.jetbrains.com/cli`, in the account that Junie is to be used with
* Put it in the file `agentrite/junie-token` under `$XDG_CONFIG_HOME`, or under `~/.config` when that is not set. The
  file holds the token alone, with white space around it allowed, and is to be yours alone, as
  `chmod 600 ~/.config/agentrite/junie-token`. A start of the sandbox refuses a file that others can read, and says so
* The wrapper reads the file at each start, and puts the token in no command line, no file of the project, its clone or
  its log directory, and no image. Junie itself writes it into the files of its sessions, as
  ["Where things are kept on the host"](SANDBOX.md#where-things-are-kept-on-the-host) of `SANDBOX.md` says
* For a start without the file, see "When something goes wrong" of
  [`SANDBOX.md`](SANDBOX.md#when-something-goes-wrong)
* Junie reads the project's `AGENTS.md`, `.junie/AGENTS.md` and `.junie/agents/` in every run of the sandbox, with no
  question of trust, and neither checks for an update nor applies one

### Hosts

The hosts the allowlist admits in a project that names `junie`:

| Host                              | What it is for                                      |
|-----------------------------------|-----------------------------------------------------|
| `ingrazzio-cloud-prod.labs.jb.gg` | Junie sends its prompts and the code it reads there |

Junie was also seen asking for this one, which the kit does not admit, as unit 0129 recorded. A turn did not need it:

* `resources.jetbrains.com`

### Its version in the sandbox

A build from the vendor's list of builds, installed with the vendor's installer: the one your project gives in the
build argument `JUNIE_VERSION`, else the one installed on the host, else the latest of the list when the image is
built. See ["Holding a harness version"](SANDBOX.md#holding-a-harness-version) of `SANDBOX.md`.

### Running it

* `npx agentrite run <role> junie <unit>` starts it with `--agent <role>`
* `--skip-permissions` gives `--brave` in a session, which runs its tools without asking. A headless run asks no
  question, and is given none
* `--effort <level>` gives `--effort=<level>`
* A model is one of the ids of Junie's own list, such as `gemini-4-neon`

See [`agentrite run`](COMMANDS.md#agentrite-run) of `COMMANDS.md`.

### What is particular to it

* In its first session of a project's log directory it asks whether to import the configuration of Claude Code or
  Codex. See ["Logging in"](SANDBOX.md#logging-in) of `SANDBOX.md` for what to choose
* It sends what it reads of the project to its service with each prompt, to the model chosen and to a helper model of
  another provider besides
* The kit's runs of Junie share no anonymous statistics, unless you pass the option after `--`. A session you start
  without the kit follows `shareAnonymousStatistics` of Junie's own settings
* A run of Junie rings no bell, whatever `bell` says
* It has no status line of yours in the sandbox
* Your token is in the files of its sessions, in every project's log directory that a run of Junie has used

## Antigravity CLI

### The files in the project

* The role wrappers are in `.agents/agents`
* Antigravity CLI gets the kit's instructions from `.agents/AGENTS.md`, which imports them
* `init` writes a missing `.agents/AGENTS.md`. `init` and `refresh` never change one that exists, and print a notice of
  what it lacks. See
  ["How the kit's instructions reach an agent"](SETUP.md#how-the-kits-instructions-reach-an-agent) of `SETUP.md`

### Logging in

* On the host, the kit depends on no login of Antigravity CLI's: a run on the host uses its own
* Antigravity CLI, `agy`, is logged in by your own Google login, which the sandbox mounts
* In the sandbox, it is logged in once per log directory, as Codex is, with the code its login prints, which needs no
  browser to reach the sandbox: run `./sandbox.sh --in-place agy`, open the address it prints on the host, and paste
  the code the page shows into the session. That one login serves every run of the project, variants among them
* Its login is kept in the log directory, and is refreshed there. The file is named in
  ["Where things are kept on the host"](SANDBOX.md#where-things-are-kept-on-the-host) of `SANDBOX.md`
* A start of a project that names `agy` says when the log directory holds no login

### Hosts

The hosts the allowlist admits in a project that names `agy`:

| Host                                | What it is for                                                 |
|-------------------------------------|----------------------------------------------------------------|
| `daily-cloudcode-pa.googleapis.com` | Antigravity CLI sends its prompts and the code it reads there  |
| `aicode.googleapis.com`             | Antigravity CLI contacts it in every run                       |
| `www.googleapis.com`                | Antigravity CLI reads the account it is logged in with from it |
| `oauth2.googleapis.com`             | Antigravity CLI's login, and every refresh of its token        |

Antigravity CLI was also seen asking for these, which the kit does not admit, as unit 0130 recorded. A turn did not
need them:

* `play.googleapis.com`
* `lh3.googleusercontent.com`

### Its version in the sandbox

The latest release that the vendor's manifest names when the image is built. No build argument holds a version: a
start refuses a project that gives `AGY_VERSION`. See
["Holding a harness version"](SANDBOX.md#holding-a-harness-version) of `SANDBOX.md`.

### Running it

* `npx agentrite run <role> agy <unit>` starts it with a prompt that opens with the role and its file, so that it keeps
  all its tools
* `--skip-permissions` gives `--dangerously-skip-permissions`, which approves every tool
* `--effort <level>` gives `--effort=<level>`
* A model is named like `gemini-4-hydrogen`

See [`agentrite run`](COMMANDS.md#agentrite-run) of `COMMANDS.md`.

### What is particular to it

* Google's terms allow a headless run of `agy`, also as a subagent of another harness, and forbid using its
  credentials in other software and sharing a subscription between people
* Telemetry is turned off in the account, with `/config` in an interactive `agy`. The kit does not turn it off
* Its command tool keeps about 10,000 characters of a command's output and replaces the rest by a notice that names a
  file with the whole output, as seen in December 2026
* For a headless run without a login, see "When something goes wrong" of
  [`SANDBOX.md`](SANDBOX.md#when-something-goes-wrong)
* The role wrappers list tools by the names of `agy`'s documentation. A release that does not know a name may make a
  subagent hang, when a session hands work to a role
* `agy` documents a limit of 24,000 bytes for an instruction file. The kit's `process.md`, its `standards.md` and the
  `.agents/AGENTS.md` that `init` writes leave 4,800 bytes of it for standards files of your own. Files that take the
  instructions past the limit would have them cut, which the kit does not check. A project past it names the file in
  `.agents/AGENTS.md` in a sentence that says to read it and follow it, with a link and no import
* `agy` documents a limit of 20,000 tokens for all rules together, which the kit does not check either
* It has no status line of yours in the sandbox

## Copilot CLI

### The files in the project

* The role wrappers are in `.github/agents`
* Copilot CLI, `copilot`, gets the kit's instructions from `CLAUDE.md`, which imports them and `AGENTS.md`
* `init` writes a missing `CLAUDE.md`. `init` and `refresh` never change one that exists, and print a notice of what it
  lacks. See
  ["How the kit's instructions reach an agent"](SETUP.md#how-the-kits-instructions-reach-an-agent) of `SETUP.md`
* `copilot` reads the project's `AGENTS.md` twice, as a file of its own and by the import of `CLAUDE.md`

### Logging in

* On the host, the kit gives `copilot` no token: a run on the host uses `copilot`'s own login. A token you exported as
  `COPILOT_GITHUB_TOKEN`, `GH_TOKEN` or `GITHUB_TOKEN` goes before a login `copilot` has kept, so unset or replace one
  that is stale. The rest is in GitHub's
  [authentication
  reference](https://docs.github.com/en/copilot/how-tos/copilot-cli/set-up-copilot-cli/authenticate-copilot-cli)
* In the sandbox, `copilot` is logged in by a token. Every run of a project that names `copilot` is given the token in
  your file `agentrite/copilot-token` as `COPILOT_GITHUB_TOKEN`, so there is nothing to log in to in the sandbox
* Make the token at `https://github.com/settings/personal-access-tokens/new`: a fine-grained personal access token of
  your own account, with the account permission "Copilot Requests" and no other
* Put it in the file `agentrite/copilot-token` under `$XDG_CONFIG_HOME`, or under `~/.config` when that is not set. The
  file holds the token alone, with white space around it allowed, and is to be yours alone, as
  `chmod 600 ~/.config/agentrite/copilot-token`. A start of the sandbox refuses a file that others can read, and says so
* The wrapper reads the file at each start, and puts the token in no command line, no file of the project, its clone or
  its log directory, and no image
* For a `copilot` in the sandbox that is not logged in, see "When something goes wrong" of
  [`SANDBOX.md`](SANDBOX.md#when-something-goes-wrong)

### Hosts

The hosts the allowlist admits in a project that names `copilot`:

| Host                               | What it is for                                                      |
|------------------------------------|---------------------------------------------------------------------|
| `api.github.com`                   | `copilot` logs in with the token and reads its account there        |
| `api.individual.githubcopilot.com` | `copilot` sends its prompts and the code it reads there             |

`copilot` was also seen asking for these, which the kit does not admit, as unit 0160 recorded. A turn did not need
them:

* `cafe.github.com`
* `exp.individual.githubcopilot.com`
* `telemetry.individual.githubcopilot.com`

The kit was checked with a licence of a personal account. With a seat of an organization, `copilot` works only where the
organization's policy allows the CLI and you can make the token above on your own account, as GitHub documents, and no
run checked it. Where both hold, such a licence may send its requests to another host, which you add to the
`ALLOWLIST` of your project's own compose file.

### Its version in the sandbox

The version of the npm package `@github/copilot`: the one your project gives in the build argument `COPILOT_VERSION`,
else the one installed on the host, else the latest published when the image is built. See
["Holding a harness version"](SANDBOX.md#holding-a-harness-version) of `SANDBOX.md`.

### Running it

* `npx agentrite run <role> copilot <unit>` starts it with `--agent=<role>`
* `--skip-permissions` gives `--allow-all`, which allows every tool, path and URL
* `--effort <level>` gives `--reasoning-effort=<level>`
* A model is named by `copilot`'s own id of it

See [`agentrite run`](COMMANDS.md#agentrite-run) of `COMMANDS.md`.

### What is particular to it

* `copilot` may send a session's history to your GitHub account, where the plan and the policy of the account have it.
  The setting `remoteExport` set to `false` turns that off for a run that says nothing else, and `--sync-session=on` and
  `--sync-session=off` decide it for one run whatever the setting holds, as GitHub documents and no run checked. The
  rest is in GitHub's reference of [session
  data](https://docs.github.com/en/copilot/concepts/security-governance-and-network-settings/session-data)
* GitHub's cloud agent offers the role wrappers as custom agents of a repository on `github.com`, where the kit's
  package is not installed
* It has no status line of yours in the sandbox
