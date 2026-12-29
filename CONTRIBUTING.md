# Working on AgentRite

For whoever changes the kit. What the kit is and how a project uses it is in [`README.md`](README.md), and what the
sandbox does is in [`SANDBOX.md`](SANDBOX.md). This document is not in the package.

* [What the repository holds besides the package](#what-the-repository-holds-besides-the-package)
* [Commands](#commands)
* [The kit's own tests](#the-kits-own-tests)
* [The kit's own copy of the kit](#the-kits-own-copy-of-the-kit)
* [Trying the working copy's sandbox](#trying-the-working-copys-sandbox)
* [Adding a harness](#adding-a-harness)
* [Research into the kit in use](#research-into-the-kit-in-use)
* [Releasing](#releasing)

## What the repository holds besides the package

What the package holds is in "What is here" of `README.md`. The repository holds besides:

| Path                          | What it holds                                                                                      |
|-------------------------------|----------------------------------------------------------------------------------------------------|
| `tests/`                      | The kit's own unit tests, run by node's built-in test runner                                       |
| `RELEASING.md`                | How a release of the kit is made, which the `/release` skill follows                               |
| `publish-check.mjs`           | What `npm publish` checks before it publishes                                                      |
| `CONTRIBUTING.md`             | This document                                                                                      |
| `changes/`                    | The kit's own change units                                                                         |
| `pointers/`                   | The packages that hold the names `agentrite-roles` and `agrt`                                      |
| `ANOMALIES.md`                | The anomalies of harnesses and models that were seen, counted by kind                              |
| `AGENTS.md`                   | This repository's own instructions for agents                                                      |
| `standards.project.md`        | This repository's own standards, beside the kit's                                                  |
| `CLAUDE.md`                   | The bridge that imports the instruction files, `standards.project.md` and `AGENTS.md`              |
| `opencode.json`               | The configuration that loads the kit's files and `standards.project.md` into OpenCode              |
| `.agentrite/`                 | The list of the instruction files in use, which `refresh` writes                                   |
| `.claude/`                    | The role wrappers for Claude Code, the `/release` skill and the project's settings of Claude Code  |
| `.opencode/`                  | The role wrappers for OpenCode                                                                     |
| `.codex/`                     | The role wrappers for Codex, and the configuration that loads the standards and the process        |
| `.junie/`                     | The role wrappers for Junie, and the file that loads the standards and process into Junie          |
| `.agents/`                    | The role wrappers for Antigravity CLI, and the file that loads the instructions into it            |
| `.github/`                    | The role wrappers for Copilot CLI                                                                  |
| `extra-roles/`                | The security reviewer and the blocking judge, roles of this repository that are not in the package |
| `agentrite.json`              | This repository's own settings, which the kit's commands read                                      |
| `orchestrator.project.json`   | The orchestrator's definition for this repository's own units, which `agentrite.json` names        |
| `sandbox.sh`                  | The shim that runs the sandbox of the installed release                                            |
| `sandbox/`                    | This repository's `compose.project.yml`, and `Dockerfile`, which adds ShellCheck to the sandbox    |
| `sandbox-dev.sh`              | Runs the sandbox of the working copy                                                               |
| `.rumdl.toml`                 | The configuration of rumdl, by which this repository wraps its Markdown                            |
| `pre-commit.sh`               | This repository's own `pre-commit` hook, which checks the staged Markdown with rumdl               |
| `generate-diagrams.sh`        | Generates the SVGs of `diagrams/`, which `npm run diagrams` runs                                   |
| `spec-review-stats.mjs`       | Prints the statistics of the spec reviews of `changes/`, which `npm run spec-review-stats` runs    |
| `startup-context.mjs`         | Prints the context the kit takes at start-up, which `npm run startup-context` runs                 |
| `setup-security-audit.sh`     | Makes the clone that an audit of the security reviewer runs in                                     |
| `finish-security-audit.sh`    | Moves an audit's findings files into the project and removes its clone                             |
| `package-lock.json`           | The lockfile, which pins the installed release of the kit                                          |
| `.dockerignore`, `.gitignore` | What the image build and git leave out                                                             |
| `.editorconfig`               | The formatting that editors apply                                                                  |
| `diagrams/`                   | The diagrams the README shows: each a Mermaid source and the SVG generated from it                 |
| `research/`                   | The code of research into the kit in use, a subfolder per piece of research                        |
| `logo.svg`                    | The logo that `README.md` opens with                                                               |

## Commands

The commands that only this repository has. Those a project has too, `./sandbox.sh` and `npm run check-changes` among
them, are in "Commands" of `COMMANDS.md`.

### npm test

```sh
npm test
```

Runs node's built-in test runner over `tests/`. It takes no argument.

See "The kit's own tests".

### npm run kit

```sh
npm run kit -- COMMAND [ARGUMENT...]
```

Runs the `agentrite` command of the installed release, `node_modules/agentrite/scripts/agentrite.mjs`, with what
follows `--`. That is a command and its arguments as "Commands" of `COMMANDS.md` gives them for `npx agentrite`, for
example `npm run kit -- refresh` or `npm run kit -- roles --json`. The script adds no argument, option or environment
variable of its own.

In this repository `npx agentrite` runs the working tree's command, `scripts/agentrite.mjs`, and not the installed
release's: the package is itself named `agentrite`, and npm runs the root package's own command for that name. A
project that installs the kit is not affected. `npm run kit --` runs the installed release's command, which is there
after `npm ci`, as for `npm run check-changes`.

See "The kit's own copy of the kit".

### pre-commit.sh

This repository's own `pre-commit` hook. git runs it through a symbolic link in its hooks directory, which this command,
run at the root of the repository, makes:

```sh
ln -sf "$(git rev-parse --show-toplevel)/pre-commit.sh" "$(git rev-parse --git-path hooks)/pre-commit"
```

It replaces the `pre-commit` hook of the earlier kit there. Run it on the host: the sandbox runs the image's hooks and
no hook of the repository. The link makes the committed script the hook, so a change of the script needs no new link. It
holds the script's absolute path, so make it in the main work tree, and again after the repository moves.

The hook judges the Markdown files that a commit adds, copies, changes or renames, as the index holds them and not the
work tree, and refuses the commit when rumdl, at `.rumdl.toml`, reports one of them. Run `npx rumdl fmt` on the files it
names, stage them and commit again. It writes no file and stages nothing. It runs the rumdl of the work tree's
dependencies, so run `npm ci` first: without it, or without `node` on the `PATH` git gives the hook, a commit that holds
Markdown is refused. A commit that holds none goes through.

### npm run diagrams

```sh
npm run diagrams
```

Generates the SVG of every diagram in `diagrams/` from its Mermaid source, `<name>.svg` beside `<name>.mmd`, with a
white background, and stops at the first that fails, by running `generate-diagrams.sh`. It takes no argument. It runs a
pinned version of Mermaid's command line, `@mermaid-js/mermaid-cli`, through `npx`, which is no dependency of the
repository, so `npm ci` installs nothing for it. On its first run it downloads the command line and a headless Chrome
that the command line renders in. Run it on the host: the sandbox cannot reach the host the browser is downloaded from.

It exits with `0` when it generated every SVG, and with `1` when the Mermaid command line failed for one, by "Exit
statuses" of [`COMMANDS.md`](COMMANDS.md#exit-statuses).

### npm run spec-review-stats

```sh
npm run spec-review-stats -- [--split <instant>]...
```

Prints the statistics of the spec reviews of `changes/`, to compare the reviews before a change to the spec-reviewer or
the specifier with those after it. It runs on the host, at the root of the repository, reads `changes/`, `.reviews/`
and git, and writes nothing. It is no command of the package.

| Option              | What it is                                                                                    |
|---------------------|-----------------------------------------------------------------------------------------------|
| `--split <instant>` | An instant in the form of an entry of `## Log`, as `2026-12-10T11:11:09Z`. Any number of them |

For each unit whose `record.md` holds an entry as the spec-reviewer, in the order of the units' numbers, it prints a
line: the unit's directory, the number of its spec reviews, the new findings of each review in their order, the
findings reported again, the words of `spec.md` at the first review and at the approval with the growth between them,
and the unit's status. A finding is new unless an earlier review of the unit has its label, except that a later review
whose lowest label is
`F1` numbered its findings afresh and has all of them new. The words are those of
`spec.md` in the commit before the one that added the first review's entry and in the one that added the approval,
and where the unit has no approval after its first review, or git cannot show the file, the count is `?` and there is
no growth.

The instants divide the units into periods by the instant of each unit's first spec review, a unit whose first review
is at an instant being in the period that starts there. Without `--split` there is one period. After the lines of the
units, a block for each period that holds a unit gives the instants it runs from and to, the number of units, the means
per unit of the spec reviews, of the new findings, of the new findings of the first review, the mean of the new findings
of a second review and that of a later review,
each with the number of those reviews, the mean, the least and the greatest growth of
the spec with the number of units that have one, and the count and share of each kind of finding of the spec-reviewer
among the new findings that have a kind, the row `unlabelled` for those that name none, and the number of new findings
without a kind.

The findings are read from the headings `F<n>` of the findings file the entry names, in `.reviews/` of the repository,
which git ignores, and a findings file is read only where no link stands in the way of its path. A review whose
findings file is not there has its labels read from the entry, those of the sentence that says which findings were
checked left out, and no kind, so the
kinds count only the reviews whose file is there.

It exits with `0` once it printed, with `2` and its usage for an option it does not take, `--split` without a value and
a value that is not an instant, and with `1` when it is not run at the root of a git repository that holds `changes/`,
by "Exit statuses" of [`COMMANDS.md`](COMMANDS.md#exit-statuses).

For example, the periods before the change of the spec-reviewer, between it and release 9.2.0, and after it:

```sh
npm run spec-review-stats -- --split 2026-12-10T11:11:09Z --split 2026-12-10T21:09:25Z
```

### npm run startup-context

```sh
npm run startup-context -- [<revision>] [--since <time>]
```

Prints how much context a session of each role and of no role is expected to take in before its work, for each harness
of the kit, and what harness-telemetry observed of the sessions since a time. It runs on the host, at the root of the
repository, reads git and `agentrite.json`, and writes nothing. It is no command of the package.

| Argument or option | What it is                                                                                                     |
|--------------------|----------------------------------------------------------------------------------------------------------------|
| `<revision>`       | The revision whose files are counted, `HEAD` when none is given                                                |
| `--since <time>`   | An ISO 8601 time, `YYYY-MM-DD` or `YYYY-MM-DDTHH:MM:SS` with `Z` or `±HH:MM`, to print what was observed since |

The output opens with a statement that the counts from the files and the tokens of the reads are estimates of the
characters divided by 4, rounded up, that the tokens of a first call are as the harness reported them, and that every
figure follows one harness over time and does not compare harnesses. Then, for each harness in the order of the kit and
within it for each role of `agentrite.json` and then for no role, come the tokens of each file or text that a session
takes in before its work, in the order of the instruction file of the harness, `process.md`, each file of the standards,
`AGENTS.md` as a fresh project gets it from `init`, for a role the wrapper or the opening words that `agentrite run`
starts it with, and the role file, and the total. A harness whose start gives opening words has the total of a start as
a subagent, with the wrapper, beside it. The files are read as they stand at the revision, while the roles listed, the
harnesses and how a harness loads them are those of the working tree. A role's file is the one the revision's
`agentrite.json` names, or the one checked out names at a revision whose `agentrite.json` has no `roles` or that has no
`agentrite.json`. A role that the `roles` of the revision's `agentrite.json` do not name, or whose file is not there, is
shown as not in the kit there, and another file that is not there as not there, with 0 tokens.

With `--since`, the command runs `harness-usage reads --since <time>`, which it finds on the `PATH` and which takes no
setting. A run of `claude-code` is shown under `claude` and one of `antigravity` under `agy`, and a run of another name
under that name, with no mark. It prints for each harness and role, with no role as one of them, the number of runs and
the median of the
input tokens of the first call, and for a harness whose reads are recorded, a line for each file of the kit and for
`AGENTS.md` with its whole and partial reads and their estimated tokens, and one line for every other file. A harness
whose reads are not recorded is marked so, and a harness whose main sessions started in a role count under no role is
marked. Where `harness-usage` is not on the `PATH`, the output says that harness-telemetry is not installed, and where
it fails or prints what is not of `C31` of [`CONTRACTS.md`](CONTRACTS.md), the output names the failure. In both the
counts from the files are printed. Without `--since` the output says that the observed data is printed with it, or
that harness-telemetry is not installed where `harness-usage` is not on the `PATH`.

It exits with `0` once it printed, with `2` and its usage for a second revision, an option it does not take,
`--since` without a value or given twice and a time that is not ISO 8601, and with `1` for a revision that names no
commit, for an `agentrite.json` or a `package.json` that is not of the form it reads, and when it is not run at the root
of a git repository that holds `agentrite.json`, by "Exit statuses" of
[`COMMANDS.md`](COMMANDS.md#exit-statuses).

For example, the counts at the last release and the observed data since its date:

```sh
npm run startup-context -- v9.2.0 --since 2026-12-10
```

### sandbox-dev.sh

```sh
./sandbox-dev.sh [--rebuild] [--mount HOST[:ro]]... UNIT [--variant NAME] [COMMAND...]
./sandbox-dev.sh [--rebuild] [--mount HOST[:ro]]... --in-place [COMMAND...]
./sandbox-dev.sh [--rebuild] [--mount HOST[:ro]]... --workdir DIR [COMMAND...]
./sandbox-dev.sh --connect UNIT [--variant NAME] [COMMAND...]
```

Runs the sandbox from the working copy, in place of the installed release's. It runs on the host.

| Argument or option          | What it is                                                                      |
|-----------------------------|---------------------------------------------------------------------------------|
| Every one of `./sandbox.sh` | As "Commands" of `COMMANDS.md` gives them, its environment variables among them |
| `--rebuild`                 | Changes nothing: the image is built on every start of a run without it          |

| Environment variable   | What it is                                                                                 |
|------------------------|--------------------------------------------------------------------------------------------|
| `SANDBOX_PROJECT_NAME` | Names the Compose project and the image. The command sets it, whatever the environment has |

It exits as the working copy's `./sandbox.sh` does, by "Exit statuses" of [`COMMANDS.md`](COMMANDS.md#exit-statuses).

See "Trying the working copy's sandbox".

### setup-security-audit.sh

```sh
./setup-security-audit.sh CLONE
```

Makes the clone that an audit of the security reviewer, `extra-roles/security-reviewer.md`, runs in. It runs on the
host, from any directory, and starts no sandbox.

| Argument | What it is                                                                                                                   |
|----------|------------------------------------------------------------------------------------------------------------------------------|
| `CLONE`  | The directory to make the clone in, which must not exist. A relative one is taken from the directory the command is run from |

It clones the branch that `defaultBranch` of the repository's `agentrite.json` names, from this repository, into
`CLONE`, and records the clone's absolute path as a line of the repository's `.reviews/security-audits/clones`. It
makes `CLONE/.reviews/` and copies `.reviews/security-accepted.md`, the list of the accepted risks, into it when the
repository has one, and says whether it did. It ends by printing the steps that follow: starting the sandbox with
`./sandbox.sh --workdir CLONE <harness>`, dispatching the security reviewer in the session with no unit, and running
`./finish-security-audit.sh CLONE` after the run.

It refuses, and makes nothing, when `CLONE` exists, as a file, a directory or a link, empty or not, and when
`agentrite.json` cannot be read.

It exits with `0` when it made the clone, with `1` when it refused or the clone failed, saying why, and with `2` for
wrong arguments, printing its usage, by "Exit statuses" of [`COMMANDS.md`](COMMANDS.md#exit-statuses).

### finish-security-audit.sh

```sh
./finish-security-audit.sh CLONE
```

Ends an audit of the security reviewer: moves its findings files from its clone into the repository and removes the
clone. It runs on the host, from any directory.

| Argument | What it is                                                                                                          |
|----------|---------------------------------------------------------------------------------------------------------------------|
| `CLONE`  | The clone that `./setup-security-audit.sh` made. A relative one is taken from the directory the command is run from |

It takes everything in the clone to be written by the agent of the audit: it runs no git command in the clone and no
program from it, and reads nothing of it but the names and kinds of the files of `.reviews/security-audits/`. It
moves each regular file directly in `CLONE/.reviews/security-audits/` whose name begins with `security-audit-` and
ends in `.md` into the repository's `.reviews/security-audits/`, naming each. It names, and leaves, a file of such a
name that is a link or not a regular file, and moves nothing else of the clone, `.reviews/security-accepted.md` among
it. It then removes `CLONE`, following no link in it, and its line of `clones`. A clone with no findings file, as a
run that was stopped leaves it, is removed too, and the command says that there was none.

It refuses, and moves and removes nothing, when:

* The absolute path of `CLONE` is not a line of the repository's `.reviews/security-audits/clones`, so that only a
  clone the setup command made is removed
* `CLONE/.reviews` or `CLONE/.reviews/security-audits` is a link or is not a directory
* A file it would move has the name of a file in the repository's `.reviews/security-audits/`

It exits with `0` when it removed the clone, having moved its findings files or found none, with `1` when it refused
or failed, saying why, and with `2` for wrong arguments, printing its usage, by "Exit statuses" of
[`COMMANDS.md`](COMMANDS.md#exit-statuses).

### npm publish

```sh
npm publish
```

Publishes the package, at the version in `package.json`, on the npm registry. Before anything is sent it refuses a
version with no section in `CHANGELOG.md` and a working tree with a change to a tracked file that is not committed,
and runs `npm test`, publishing nothing when a test fails. The kit adds no argument, option or environment variable
of its own to it. It runs on the host, with the npm login that owns the package. An agent does not run it.

See "Releasing".

### /release

```
/release
```

The skill that makes a release, in a Claude Code session on the host, on `master`. It takes no argument.

See "Releasing".

## The kit's own tests

```sh
npm test
```

* It runs node's built-in test runner over `tests/`
* It needs `npm ci` first: the tests that run the installed release to judge this repository's own files against it, as
  "The kit's own copy of the kit" says, fail, naming `npm ci`, when `node_modules/agentrite` is missing. The test of the
  repository's `pre-commit` hook, `tests/repository-pre-commit.test.mjs`, runs rumdl, a devDependency that the package
  does not ship, so it needs `npm ci` too. The test of the shell scripts needs ShellCheck, as below. The other tests
  need no install
* It runs ShellCheck, by `tests/shell-scripts.test.mjs`, on every shell script git tracks: each file whose name ends in
  `.sh`, and each file without an extension whose `#!` line gives the path of `sh` or `bash`, or the path of `env` with
  `sh` or `bash` as the next word, as the git hooks. A file without an extension with any other first line, as `env -S
  bash`, is not checked. A finding of the severity `info` or above fails it. Fix the finding, or, where the script is
  right as it is, silence it with a `# shellcheck disable=SC<number>` directive on the line before it, and a comment
  that says why
* Without `shellcheck` on the `PATH` that test fails, and is not skipped. Install it on the host with
  `sudo apt-get install shellcheck` on Debian and Ubuntu, or `brew install shellcheck` on macOS. The sandbox of this
  repository has it from `sandbox/Dockerfile`
* The git processes that the tests start take none of the git configuration that the sandbox sets in the environment, so
  a
  test's repository runs its own hooks in the sandbox as on the host. A test that commits after `init` or `refresh`
  gives the project what its hooks need, or commits without them

The test of what `refresh` writes and says where git's hooks directory is the image's is skipped in a sandbox whose
image holds another `reference-transaction` hook than the working tree. It runs in the sandbox of `./sandbox-dev.sh`,
and in that of `./sandbox.sh` once the release that holds the hook is installed.

A host other than Linux skips some of the tests. Each is skipped for what it needs and the host lacks:

* The reading of the allowlists by the entrypoint needs bash 4 or newer, and macOS has bash 3.2
* The check of who owns the agent's home needs GNU `stat`, and macOS has BSD's
* The terminal that `--connect` gives the command needs `script` of util-linux, and macOS has BSD's
* The tests of the script that rings the bell need `setsid`, and those of them that give it a terminal need `script`
  of util-linux besides. macOS has neither
* The real probe of the local model server by the entrypoint needs GNU `timeout`, which macOS lacks

A host without Docker skips the tests that need it, such as that a signal to the sandbox leaves it running, and that
a bell the agent writes to the sandbox's terminal comes out on the host's side. Each says so in the reason it prints.
The sandbox is such a host: its image holds no Docker, so those tests run with `npm test` on a host that has Docker,
and the command below does not run them.

The reason that each other skipped test prints names the command that runs the whole suite in the sandbox, which is
Linux:

```sh
./sandbox.sh --in-place npm test
```

The kit's own `changes/` go through the change check like any project's, wired the same way:

```sh
npm run check-changes
```

It runs the check from the released kit in `node_modules`, not from this repository's `scripts/`, so it needs
`npm ci` first.

## The kit's own copy of the kit

The kit is also a devDependency of itself, installed from the npm registry at one pinned version, so
`node_modules/agentrite/` exists here too.

* `AGENTS.md` sends agents to the process and roles there, so work on the kit follows the released instructions
  rather than the working copy it may be changing
* Changes are made at the repository root, never under `node_modules`
* The repository's own standards are in `standards.project.md`. `CLAUDE.md`, `opencode.json`, `.codex/config.toml` and
  `.junie/AGENTS.md` load it, and `.agents/AGENTS.md` tells Antigravity CLI to read it. `standards` of the root's
  `agentrite.json` names it once the repository moves to the release that takes `standards` as a list
* The installed copy moves to a newer release only by a deliberate update, as "Updating a project to a newer kit"
  of `SETUP.md` has it. A release makes that update as one of its own steps, which [`RELEASING.md`](RELEASING.md)
  gives
* The repository also runs the kit's sandbox, from the installed release, with `./sandbox.sh`, as any project does.
  Work on the sandbox itself is therefore done inside the sandbox the last release built, not the working copy's: a
  change to `container/` does not alter the sandbox the agent making it runs in. Trying such a change is done from
  the host. See "Trying the working copy's sandbox"
* `npm publish` stays on the host: releasing needs the npm login that owns the package, which never enters the
  sandbox
* The root is a project of the installed release, and its own files are judged against that release, not against the
  working tree. The root's `agentrite.json` is the installed release's default file,
  `node_modules/agentrite/templates/project/agentrite.json`, with `codex`, `junie`, `agy` and `copilot` added to
  `harnesses` after the two, with `orchestrator` naming this repository's own `orchestrator.project.json`, with
  `modelServer` as `true`, where the default holds `false`, with the spec-reviewer in `roles`, which the default holds
  too, at the path of the working tree's `roles/spec-reviewer.md`, with the roles of this repository's own added to
  `roles` after those the default holds, and with each required key that a unit added after that release, which the
  installed release ignores. A unit that adds a required key to `agentrite.json` adds it to the root's file in the same
  unit, with the value this repository uses, because the working tree's `npx agentrite` reads the whole file and refuses
  it without the key. The installed release's `refresh`, run at the root with no argument as `npm run kit -- refresh`,
  prints `up to date` for every file it writes and changes none, and the suite checks it. Apart from such a key, a unit
  that changes what a project holds changes the root's files only when the repository moves to the release that holds
  it. The one exception is the spec-reviewer, whose path names the working tree's `roles/spec-reviewer.md`, so that a
  change to it holds from its next review, before any release

## Trying the working copy's sandbox

`./sandbox-dev.sh` runs the sandbox from the working copy: `container/sandbox.sh`, `container/compose.yml`, the
Dockerfile, the entrypoint and the proxy as they are in the working tree, with the repository's
`sandbox/compose.project.yml`. It takes what `./sandbox.sh` takes, for example `./sandbox-dev.sh --in-place npm test`.

* It is this repository's own file. It is not in the package, and `init` and `refresh` do not write it
* It builds the image on every start of a run, so a change is in the sandbox that starts. With `--connect` it
  builds nothing, as `./sandbox.sh --connect` builds nothing: the command runs in the container that the run it
  connects to started, with the image that run built
* It takes the harness versions as `./sandbox.sh` does. It builds on every start of a run, so on a host without a
  harness it asks the registry at every such start and gets the latest published version of that harness
* It has its own Compose project and image, `ritenoar-agentrite-sandbox-dev`, and its own home volume,
  `ritenoar-agentrite-sandbox-dev_agent-home`, through `SANDBOX_PROJECT_NAME` in `sandbox/compose.project.yml`.
  Unset, as it is for `./sandbox.sh`, the name is `ritenoar-agentrite-sandbox`. The image and the home volume of
  `./sandbox.sh`, with Claude Code's login in it, are not touched, and both sandboxes can run at once
* It shares its log directory with `./sandbox.sh`, because both run from one project root:
  `~/.local/share/agentrite/agentrite`. So the two sandboxes list and continue each other's sessions, share every login
  that is in the log directory, the logins of OpenCode and Codex, Antigravity CLI's
  `.gemini/antigravity-cli/antigravity-oauth-token` and what Junie keeps in `.junie/secure_credentials.json`, and share
  the home of a variant
* A unit run of it has clones of its own, under its own Compose project name:
  `~/.local/state/agentrite/ritenoar-agentrite-sandbox-dev/<branch>`
* It runs on the host. A sandbox has no Docker, so an agent working inside one cannot run it
* The home volume starts as the image fills it and lasts. To start it anew:
  `docker volume rm ritenoar-agentrite-sandbox-dev_agent-home`. That leaves the log directory as it is
* To remove what it alone created: that volume, `docker network rm ritenoar-agentrite-sandbox-dev_default` and
  `docker image rm ritenoar-agentrite-sandbox-dev`. The log directory is `./sandbox.sh`'s too, and stays

## Adding a harness

What the kit's code knows of a harness, the sandbox's part among it, is in one module of its own, which implements
the harness contract. Add:

* A module `scripts/harnesses/<name>.mjs` that exports an object implementing `HARNESS_CONTRACT` of
  `scripts/agentrite-harness.mjs`: its name and title, its role wrappers, its start, its headless run, how the kit's
  instructions reach it, and what the sandbox knows of it. The JSDoc type `Harness` beside the contract says what each
  member takes and returns, and `scripts/harnesses/claude.mjs`, `scripts/harnesses/opencode.mjs`,
  `scripts/harnesses/codex.mjs`, `scripts/harnesses/junie.mjs`, `scripts/harnesses/agy.mjs` and
  `scripts/harnesses/copilot.mjs` are the six to follow
* Its place in `HARNESSES` of `scripts/agentrite-harness.mjs`, the kit's only list of its harnesses. Every command
  that goes over the harnesses takes them from it, in its order, and so does the sandbox, through
  `scripts/agentrite-sandbox.mjs`, which the wrapper runs at each start
* Its file in `files` of `package.json`, and in the list of the test of the package's files in
  `tests/package-documents.test.mjs`
* Its line in "The harnesses" of `README.md`, with its title and the name `init` takes for it
* Its entry in `INSTRUCTION_FILES` of `startup-context.mjs`, which says whether its instruction file reaches the
  model and where its text comes from. A test ties the table to `HARNESSES`

The module also says how a process finds that it is inside a session of the harness, for the session trace of
`npx agentrite log`. `session.variables` names the environment variables it does so by, which `agentrite run` removes
from the start of every other harness, and `session.read` gives the session's id from an environment, or none when the
variable is not set, is empty or is not of the form it has in a session. A harness whose variable is not known gives an
empty list and no id.

`sandbox.shared` lists what of the harness's home a variant of a unit shares with the project's other runs: the files of
its login, the files and directories of its settings, the tables of a login it keeps in a SQLite database beside its
sessions, and in `loginState` the keys of a JSON file that go back with a login file a variant made, each path relative
to the home. What it does not list is a variant's own, so list no path that holds anything
of one session.

How a run starts in a role, and the format of the role wrappers, are the module's too. Of a new harness they ask:

* `start.role`: how a run starts in a role, given the role's name and the path of its file. It gives either options,
  as `--agent <role>` for Claude Code, and for OpenCode in a headless run, whose terminal client takes none and gets
  its role in its configuration by `start.interactiveConfiguration`, or words that the prompt opens with, before an
  empty line, as Codex and Antigravity CLI, which have no option that starts a session as an agent, are told their
  role and the file to read, by `openingWords` of `scripts/agentrite-roles.mjs`. The command that starts the harness
  names no option of its own for the role
* `start.interactive` and `start.headless`: the command line of a session and of a headless run, from the options and
  the prompt. They also carry an option the kit gives every run, as Junie's `--share-anonymous-statistics=false`, and
  where the prompt is joined to an option of the harness, as Junie's `--prompt=` and `--task=`, no `--` stands before it
* `start.skipPermissions`: the options for `--skip-permissions`, given for a session as `interactive` and for a headless
  run as `headless`, since a harness may take one in a session and none headless, as Junie's `--brave`
* `start.effort`: the model as the harness is to be given it and the options that give it an effort, from the model and
  the level as they were given. The level is joined to its option or its key in one argument, so that a level that
  opens with a dash is not taken for an option of the harness: `--effort=<level>` for Claude Code, `-c` with
  `model_reasoning_effort=<level>` for Codex, which has no option for it, and for OpenCode the model joined to the
  level, `<model>#<level>`, with no option. The command that starts the harness names no option of its own for the
  effort
* `start.effortRefusal`: why an effort cannot be given with a model, or none. OpenCode refuses a model that names a
  variant after a `#`, and `agentrite run` ends with a usage error for it
* `start.interactiveConfiguration`: for a harness whose session takes its role and model in its configuration and not
  as options, the entries of the environment that give them, computed from the environment of the start, and none for
  a harness that takes them as options. OpenCode's terminal client takes no `--agent` or `--model`, so it gets them in
  `OPENCODE_CONFIG_CONTENT`
* `start.typedPrompt`: whether a session is given no prompt, `true` for OpenCode. For such a harness
  `start.interactive` leaves the prompt out, and `agentrite run` prints it, to be given as the first message, and waits
  for Enter before it starts the harness
* `start.ownVariables`: the names of the variables that a start of another harness is not given, as
  `CLAUDE_CODE_OAUTH_TOKEN` of Claude Code, and none for the other harnesses
* `wrappers.ownAgents`: the names of the agents the harness has of its own, which a role is refused in every project,
  whatever harnesses it names, since a wrapper of that name and the harness's agent would take each other's place
* `wrappers.extension`: what the name of a wrapper ends with after the role's name, as `.md`, or `.toml` for Codex
* `wrappers.render`: the wrapper of a role, in the harness's format, holding the role file's description and the body
  that every wrapper holds, `wrapperBody` of `scripts/agentrite-roles.mjs`, which says to read the role's file
* `wrappers.isKit`: whether a file is a wrapper the kit wrote, whatever role, path or pinned model it holds, by which
  `refresh` removes the wrapper of a role the project no longer has and leaves an agent of the project's own.
  `isWrapperBody` of `scripts/agentrite-roles.mjs` recognizes the body between a fixed opening and a fixed closing,
  in either format
* `wrappers.refreshed`: what `refresh` writes over an existing wrapper, the rendered one with the model a project
  pinned in it kept, as written. The Markdown wrappers keep a `model:` line of the front matter, and Codex's a line
  before its instructions that opens with the key `model`. `agentrite run` refuses a wrapper that is not what this
  would leave

The member group `sandbox` asks of a new harness:

* `install`: how the image gets it, and where the latest version is learned. `{ from: 'npm', package }` is a package
  of the npm registry, which the registry is asked the latest version of. `{ from: 'installer', shape, latest }` is a
  harness that its vendor's installer installs: `shape` is the form of its version, as `4231.3`, and `latest` the
  address of the vendor's list, which the wrapper reads with `curl` on the host, with the function that reads the latest
  version from it. Its script is `container/harnesses/<name>/install.sh`, which the Dockerfile runs with the version.
  The version of a harness the installer takes exactly is chosen in the order of "Holding a harness version" in
  `SANDBOX.md` and rebuilt by the label as that of an npm one. `{ from: 'latest', shape, latest }` is a harness whose
  vendor publishes the latest release and no other, as Antigravity CLI: `latest` holds `url`, the address of the
  vendor's manifest for an architecture, or none for one it has no release for, and `read`, which reads the version
  from the manifest. The image holds the latest release when it is built, and no project or host version holds it. The
  wrapper builds only when the image records no version, and refuses a project's version argument
* `start.inLogs`: whether a regular file is at a path in the project's log directory, found without following a link,
  which the harness's login file needs. The wrapper makes the mount point of a file under a log directory and refuses
  a link or a directory there
* `versionArgument`: the build argument by which a project's compose file gives the version the image holds, as
  `CLAUDE_CODE_VERSION`
* `readVersion`: the version read from what its command on the host printed for `--version`, or none. The wrapper
  takes it only when it has the shape of a version
* `versionRefusal`: why the sandbox cannot hold a version of the harness, from the version and its origin as the
  message names it, or none. OpenCode refuses a version below 2, and the wrapper ends a start with it before anything
  is built
* `updates`: the environment entries and the files that turn off its own updates in the sandbox, so that the version
  the image holds is the one chosen
* `logDirectories`: the directories of its logs and its own state, relative to the agent's home, which are made in
  the image as the agent's, checked at the entrypoint, and mounted from the project's log directory on the host
* `hosts`: the hosts the egress allowlist admits for it, each with the reason it is needed, which becomes the
  comment above the host in `KIT_ALLOWLIST`
* `bell`: the environment entries and the files that make it run `container/bell/ring-bell.sh` when it waits for the
  developer or stops, given with `"bell": true`
* `host`: what a run gives it besides from the host's home, as Claude Code's status line and how long it keeps its
  sessions, or nothing. It may give secrets: an environment variable whose value is in no command line, since the
  wrapper passes it to the run by its name alone, as Claude Code's and Junie's tokens from files of the developer's,
  which `scripts/agentrite-token-file.mjs` reads for a harness whose credential is in such a file

A file it needs in the sandbox that is not code of the kit's commands, such as a hook or a configuration, is in its
own directory `container/harnesses/<name>/`, and a mount of `kit` names it by its path in that directory. The image,
`container/compose.yml`, `container/sandbox.sh`, `container/entrypoint.sh` and
`templates/project/sandbox/compose.project.yml` name no harness and need no change.

`tests/agentrite-harness.test.mjs` is the check of that part. It fails, naming the harness and the member, for a
member of the contract the module lacks or has of another kind, and fails for a module of `scripts/harnesses/` that
`HARNESSES` lacks and for an entry of `HARNESSES` without its module. A member added to the contract fails it for
every harness that does not implement the member. It checks, for every harness of the list, the shape of its log
directories, hosts, environment entries and mounts, and that `container/harnesses/` holds the files its mounts name
and nothing else.

The rest of what the kit knows of a harness is outside its module, in the places below, which no test ties to the
list. Each says what a new harness takes there.

* **A program the harness needs in the sandbox**: a package of the image, in the Dockerfile, which names no harness,
  as `ripgrep`, which OpenCode's `grep` tool would download from `github.com` otherwise, and the firewall refuses that
  host
* **Its login**: where the harness keeps it, which must survive a container in the home volume or in a directory of
  its logs and be listed in `sandbox.shared`, and a way to log in that needs no callback from a browser on the host into
  the sandbox. A harness that keeps
  none is given its credential at every run, from a file of the developer's on the host, as an environment variable
* **The trailers it adds to a commit message**, which `container/check-commit-message.mjs` refuses, and the rule on them
  in `standards.md`. Where none of its own is known the check stays as it is, and the unit that adds the harness says
  so, as unit 0129 does for Junie. Copilot CLI's `Co-authored-by` is refused already
* **The terminal variables** that `container/sandbox.sh` passes on into the container, which were added for
  OpenCode's colours: a new harness may need others
* **This repository's own files**: the default `harnesses` of `templates/project/agentrite.json`, this repository's
  `agentrite.json`, its wrappers and instruction files (`CLAUDE.md`, `opencode.json`, `.claude/`, `.opencode/`,
  `.codex/`), its `sandbox/compose.project.yml`, and the table "What the repository holds besides the
  package" above, which lists them. The root is a project of the installed release, so it names a new harness, and holds
  its files, only once the repository moves to the release that holds the harness, as "The kit's own copy of the kit"
  says
* **The `CLAUDE.md` that `init` writes into every project**, from `templates/project/CLAUDE.md` in `processFiles` of
  `scripts/agentrite.mjs`, whatever the harnesses. A new harness's instruction file is written only by its module's
  `instructions.init`, which names the process and the standards in use, with the notices `init` and `refresh` print for
  a file that lacks them. A harness may read another's instruction file, as Copilot CLI reads `CLAUDE.md`: its module
  gives that module's `instructions`, it is named in the `readers` the notices are given, and the file is judged once
  and gets one notice with both
* **The default orchestrator**, `orchestrator.json`, whose steps each name a harness, a model of it and an effort
* **The help texts that name harnesses**, in the usage of `agentrite run` in `scripts/agentrite-run.mjs`: a model id
  of each harness, and what `--effort` and `--skip-permissions` give each
* **Its section in `HARNESSES.md`**: its row in the table that opens the document, and its section, with the headings
  "The files in the project", "Logging in", "Hosts", "Its version in the sandbox", "Running it" and "What is
  particular to it", in that order, and "Nothing" where the harness has none
* **The documents**: the sections of `README.md`, `COMMANDS.md`, `ORCHESTRATOR.md`, `SETUP.md`, `SANDBOX.md` and
  `HARNESSES.md` that name each harness, the `keywords` of `package.json`, and the text of the `agentrite-roles`
  pointer package in `pointers/agentrite-roles/`
* **The components diagram**, `diagrams/components.mmd`, which names each harness and the directory of its role
  wrappers. Generate its SVG with `npm run diagrams` and commit both
* **The tests**. Those of the sandbox that hold a case for each harness go over `HARNESSES`, and a harness added to
  the list has their cases without an edit: `tests/agentrite-sandbox.test.mjs` for the helper,
  `tests/sandbox-harness-names.test.mjs` for the files that name no harness, `tests/harness-versions.test.mjs`,
  `tests/sandbox-wrapper-versions-harnesses.test.mjs` and
  `tests/sandbox-wrapper-versions-harnesses-refused.test.mjs` with `tests/wrapper-fixture.mjs` and
  `tests/sandbox-project-dockerfile-labels.test.mjs` for the versions, `tests/dockerfile-log-directories.test.mjs` and
  `tests/entrypoint-home-owner.test.mjs` for the log directories, and `tests/compose-allowlist.test.mjs` for the
  allowlist. A harness gets cases of its own in:
    * `tests/agentrite-harness.test.mjs`, for what its module reads of its own, as its `readVersion` and its `host`,
      its start in a role and its command lines, its wrapper as written, recognized and refreshed, and its
      instruction file in `init` and `refresh`. Every harness of the list is checked there, without an edit, for a
      wrapper it renders being one it recognizes and one that refreshing over itself leaves as it is
    * `tests/wrapper-fixture.mjs`, whose fake harness prints a version in the forms the modules read. A harness whose
      `readVersion` reads none of them fails the sandbox's tests, naming it, until a form of its own is added
    * the commands: `tests/agentrite-run.test.mjs`, `tests/agentrite-orchestrate-harnesses.test.mjs` with its fake
      harnesses, `tests/agentrite-outcome.test.mjs` for the headless readings, `tests/agentrite-roles.test.mjs` for the
      wrappers and the harnesses' own agents, `tests/agentrite-settings.test.mjs`, `tests/agentrite-definition.test.mjs`
      and `tests/agentrite-config.test.mjs` for the harnesses the settings name
    * `init` and `refresh`: `tests/agentrite-init.test.mjs`, `tests/agentrite-refresh.test.mjs` and
      `tests/agentrite-instructions.test.mjs`
    * the files of its own in the sandbox: `tests/bell.test.mjs` for the hooks, the plugin and the notify command of
      the bell, and
      `tests/claude-managed-settings.test.mjs` for Claude Code's status line
    * the trailers: `tests/check-commit-message.test.mjs`, `tests/commit-msg-hook.test.mjs`,
      `tests/check-branch-commits.test.mjs`, `tests/reference-transaction-hook.test.mjs` and
      `tests/sandbox-commit-msg.test.mjs`
    * the pointer package: `tests/pointers.test.mjs`

  A test that names a harness only as an example of one, as in the settings it writes, needs nothing

## Research into the kit in use

The code of research into how the kit behaves in real use is in `research/`, a subfolder per piece of research, named
by the date the piece started and a kebab-case name. The subfolder's `README.md` says what the piece asks and how its
scripts are run. The package does not ship `research/`.

The raw data of a piece is in the private research repository, which is cloned from
`git@ssh.bitbucket.org:ritenoar/agentrite-research.git`, in a directory of the same name. What may be committed here
from the research is in "Research material" of [`AGENTS.md`](AGENTS.md#research-material).

## Releasing

A release is a version of the package `agentrite` on the npm registry, which a project installs by its name.

A release is made with the `/release` skill, in a Claude Code session on the host, on `master`. The skill is
`.claude/skills/release/SKILL.md`, which holds one line that sends the agent to [`RELEASING.md`](RELEASING.md). That
file holds every step, and a human, or an agent in another harness, follows it directly.

Releasing runs on the host only. It needs the npm login that owns the package, and that never enters the sandbox.
