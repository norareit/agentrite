# 0129 Junie as a harness

## Approach

The work is in three parts, as unit 0100 did it. First, with no command behaving otherwise, the contract is widened:
the option of `--skip-permissions` is given for a session and for a headless run apart, a harness the image installs
with its vendor's installer can be described beside one of npm, and a harness can be given a secret of the host's.
Claude Code, OpenCode and Codex implement the widened members as the kit behaves today, and the sandbox's helper,
wrapper, Compose file and image go through them. Then the Junie module, its install script and its tests are added.
Then the documents describe it. This repository's own files at its root are not touched (R17).

Junie could not be reached from the planner's environment, whose network refuses `junie.jetbrains.com`, so the
fixture lines below are the shapes the spec records, and three things are read by the implementer from the vendor's
installer, as the tasks say: where its shim finds the build, the address of the list of builds, and its form.

### `--skip-permissions` by the mode (R5)

`start.skipPermissions` becomes two members of kind `strings`:

| Member                              | Purpose                                                                  |
|-------------------------------------|--------------------------------------------------------------------------|
| `start.skipPermissions.interactive` | the options that end the harness's questions about permissions in a session |
| `start.skipPermissions.headless`    | the options that end them in a headless run, none for a harness that asks none |

Claude Code, OpenCode and Codex give their one option in both lists. `harnessCommand` of
`scripts/agentrite-run.mjs` puts `start.skipPermissions.headless` or `.interactive`, by `headless`, where it puts
`start.skipPermissions` today.

### The option every run carries (R5)

`start.interactive` and `start.headless` stay `(options, prompt) => string[]`. `options` already ends with the
developer's arguments after `--` and, for a step, with `headless.arguments`, so an option a harness gives every run
is put by these two before `options`. Junie's are:

```js
interactive: (options, prompt) => [STATISTICS_OFF, ...options, `--prompt=${prompt}`],
headless: (options, prompt) => [STATISTICS_OFF, ...options, `--task=${prompt}`],
```

with `STATISTICS_OFF = '--share-anonymous-statistics=false'`. The prompt is joined to its option, so it needs no
`--` before it. The JSDoc of `Harness` says so beside the rule on `--`.

### The Junie module

`scripts/harnesses/junie.mjs`, `name: 'junie'`, `title: 'Junie'`, last in `HARNESSES` (R1).

| Member                              | Junie                                                                          |
|-------------------------------------|--------------------------------------------------------------------------------|
| `wrappers.directory`                | `.junie/agents`                                                                |
| `wrappers.render`                   | `---\nname: <name>\n<descriptionBlock>---\n\n<wrapperBody(path)>`, written in the module as Claude Code's is in its own |
| `wrappers.ownAgents`                | `junie-cli-docs`, with the date and the source, as the others write theirs     |
| `wrappers.extension`                | `.md`                                                                          |
| `wrappers.isKit`, `.refreshed`      | `isKitWrapper` and `refreshedWrapper` of `scripts/agentrite-roles.mjs`         |
| `start.command`                     | `junie`                                                                        |
| `start.skipPermissions.interactive` | `['--brave']`                                                                  |
| `start.skipPermissions.headless`    | `[]`                                                                           |
| `start.role`                        | `{ options: ['--agent', role], opening: undefined }`                           |
| `start.effort`                      | `[`--effort=${level}`]`                                                        |
| `headless.arguments`                | `['--output-format', 'json-stream']`, then `'--session-id', session, '--resume'` with a session |
| `headless.refused`                  | always `[]`                                                                    |

`harnessesWithAgent` goes over every harness of `HARNESSES` whatever a project names, so `junie-cli-docs` is
refused in every project with no other change (R16).

The JSON lines of a headless run, which the tests take as fixtures, are as the spec gives them:

```text
{"type":"session","sessionId":"<id>"}
{"type":"step","name":"Run command","details":"npm test","output":"ok 1 - passes"}
{"type":"step","name":"Read file","details":"README.md"}
{"type":"result","status":"success","result":"<the final response>","errors":[]}
```

and of a run without a login, with no `session` line:

```text
{"type":"error","message":"Cannot find authorization. Please authenticate before running Junie."}
{"type":"result","status":"failure","result":"","errors":["Cannot find authorization."]}
```

The tests give the `errors` of the last line in full, as the `message` of the line before it; it is cut here for the
width of the line.

* `headless.read`: the session is the `sessionId` of the first JSON line when that line's `type` is `session`, and
  none otherwise; the response is the `result` of the last `result` line (R6)
* `headless.errors`: in the order printed, the `message` of each `error` line and each string of the `errors` of each
  `result` line, empty strings left out (R7). A run with the same text in both gives it twice, as the spec reads it
* `headless.follow`: a `step` line gives a call whose tool is its `name`, with no label and no time, and then, when
  its `output` is a string with more than line breaks, a text of it; a `result` line gives a text of its `result`;
  every other line gives nothing (R8)

### Junie's instruction file (R4)

`instructions.file` is `.junie/AGENTS.md`. Where it is missing, `init` writes:

```markdown
# The kit's instructions

Before anything else, read the files below in the project root and follow them. They hold the project's process and
its standards.

- node_modules/agentrite/process.md
- node_modules/agentrite/standards.md
```

with the paths of `instructionPaths(standards)`, and prints `wrote .junie/AGENTS.md` and no notice. The file is
judged by its text, as Codex's: it names a path when its text holds the path. `init` of an existing file prints
`skipped .junie/AGENTS.md, which loads <paths joined by and>` or `skipped .junie/AGENTS.md, which does not name the
kit's instructions` with the init notice, and writes nothing over it. `refresh` writes no missing file, and prints the
refresh notice for a file that is missing, cannot be read or lacks a path. Both print the notice of the kit's
standards where the standards are the project's own and the text holds `STANDARDS_PATH`. Each notice names the file,
says what Junie needs of it, that `init` or `refresh` does not amend it, the paths it lacks one to a line, and ends with
`INSTRUCTIONS_SECTION`, as Codex's do with "its developer_instructions" read as "the file".

How a file is judged is one decision for Codex and Junie, written once: `codexLacks`, `codexProblem` and the test of
`kitStandardsNotices` of `scripts/harnesses/codex.mjs` move into `scripts/agentrite-instructions.mjs` as
`pathsLacked(read, standards, written)`, `fileProblem(read, lacks)` and `namesKitStandards(read, standards, written)`,
where `written` is how a path stands in the file's text: `tomlEscaped` for Codex and the path as it is for Junie. The
notices' texts stay each module's own. The move is a commit of its own that changes no behavior.

### The installer in the contract (R2, R9)

`sandbox.package` is replaced by `sandbox.install`, of a new kind `install` of the contract:

```js
/**
 * @typedef {{ from: 'npm', package: string }
 *   | {
 *       from: 'installer',
 *       shape: string,
 *       latest: { url: string, read: (text: string) => string | undefined },
 *     }} Install
 */
```

* `from: 'npm'`: the npm package, installed and asked for its latest version as today. Claude Code, OpenCode and
  Codex take it, with their packages of today
* `from: 'installer'`: the kit's script `container/harnesses/<name>/install.sh` installs the harness, given the
  version as its one argument. `shape` is the shape of an exact version, a regular expression that JavaScript and
  bash's `=~` read alike, which every version given to the script is checked against first. `latest.url` is the
  address of the vendor's list, read with `curl` on the host, and `latest.read` the latest version in its text, or
  none

The test of the contract's kinds learns `install`: a record whose `from` is `npm` with exactly a string `package`, or
`installer` with exactly a string `shape` and a `latest` of a string `url` and a function `read`. For a harness of
`installer`, `tests/agentrite-harness.test.mjs` checks that `container/harnesses/<name>/install.sh` exists, and the
test that `container/harnesses/` holds only the files of mounts admits it.

What the helper prints, `scripts/agentrite-sandbox.mjs start`, gains the install on the line of a harness:

```text
harness  <name> <title> <command> <versionArgument> npm <package>
harness  <name> <title> <command> <versionArgument> installer <shape> <url>
```

and a form `latest <harness>`, which reads the vendor's text on its standard input and prints `latest.read` of it,
beside the form `version <harness>`. `container/sandbox.sh` reads the line into arrays by index, as it reads the
others, and:

* checks a version of a harness, of the host, of the project's compose file, of the vendor and of the image's label,
  by `is_version` for one of npm, as today, and by its `shape` for one of an installer. The words of the label are
  read as `<name>@<version>` where the version is not empty and holds only letters, digits, dots and hyphens, so that
  a label that names an installer's harness the project no longer names still makes the harnesses differ and the
  image built again (R16). Whether a version is the one wanted is then judged by the harness's own shape
* learns the latest of a harness of `installer` by `curl -fsSL --max-time 30 -- <url>` and the helper's `latest`,
  and fails as `latest_published` does for npm, naming the address, the build argument and the host's install
* passes `SANDBOX_HARNESS_PACKAGES`, the words `<package>@<version>` of the harnesses of npm, and the new
  `SANDBOX_HARNESS_INSTALLS`, the words `<name>@<version>` of the harnesses of an installer, either of which may be
  empty. `SANDBOX_HARNESS_RECORD` names every harness as today

`container/compose.yml` gives `HARNESS_PACKAGES` and `HARNESS_INSTALLS` with `${...?message}`, which refuses an unset
variable and takes an empty one, and the marker of the merged configuration covers the new variable. The Dockerfile:

* runs `npm install -g` only when `HARNESS_PACKAGES` is not empty, since a project of Junie alone has none
* after it, takes `ARG HARNESS_INSTALLS` and runs, with the kit's `harnesses/` mounted into the step by
  `RUN --mount=type=bind,source=${KIT_CONTAINER}/harnesses,target=/tmp/agentrite-harnesses`, the script of each word
  as `sh /tmp/agentrite-harnesses/<name>/install.sh <version>`, failing the build on the first that fails. The mount
  leaves nothing in the image, and with no word the step adds nothing to it, so the image of a project without
  Junie holds the same files (R16). `KIT_CONTAINER` is declared before the step

The image still names no harness, so "Adding a harness" goes on saying that the image, the Compose file, the wrapper
and the entrypoint need no change for a new one.

### Junie in the image (R9, R10)

`container/harnesses/junie/install.sh`, run as root in the build with `set -eu`, checks its argument against
`^[0-9]+\.[0-9]+$`, downloads `https://junie.jetbrains.com/install.sh` to a file, failing on an error of the
download, and runs it with `JUNIE_VERSION` set to the build, so that the build lands outside the agent's home and
outside every directory mounted from the host, in `/opt/junie`, owned by root and not writable by the agent. A
`junie` on the image's `PATH`, in `/usr/local/bin`, starts it.

Where the shim finds the build is read from the vendor's installer and its shim at the time of the work. The script
installs by the first of these that holds, and its comment says which and why:

1. The installer run with `HOME=/opt/junie`, and `/usr/local/bin/junie` a link to the shim it writes, when the shim
   finds the build by its own place and not by `$HOME`
2. The same install, and `/usr/local/bin/junie` a script of the kit's that runs the shim with the variable by which
   the shim takes the build's directory, when it has one
3. The same install, and `/usr/local/bin/junie` a script that runs the build's own launcher in `/opt/junie`
   directly, when the shim has no such variable

The agent's `HOME` stays `/home/agent` in every case, so that `~/.junie` is its log directory (R11). Where none of
the three gives, as the agent, a `junie --version` that prints the build, the implementer stops, logs what was seen
in `record.md`, and the unit comes back to the planner.

| Member                        | Junie                                                                               |
|-------------------------------|-------------------------------------------------------------------------------------|
| `sandbox.install`             | `installer`, shape `^[0-9]+\.[0-9]+$`, the vendor's list and its reader             |
| `sandbox.versionArgument`     | `JUNIE_VERSION`                                                                     |
| `sandbox.readVersion`         | the build in the brackets of a first line `Junie version: <version> (<build>)`, and otherwise none |
| `sandbox.updates.environment` | `JUNIE_SKIP_UPDATE_CHECK=1`, `JUNIE_TRUST_PROJECT=true` and `LANG=C.UTF-8`          |
| `sandbox.updates.mounts`      | none                                                                                |
| `sandbox.logDirectories`      | `.junie`                                                                            |
| `sandbox.hosts`               | `ingrazzio-cloud-prod.labs.jb.gg`, with its reason (R14)                            |
| `sandbox.bell`                | no environment and no mount                                                         |
| `sandbox.host`                | the token, below                                                                    |

The trust is among the updates' entries because both are given to every run and the bell's only with `"bell":
true`, and the module's comment says so, as Codex's does for its managed configuration. The address of the list and
its form are read from `https://junie.jetbrains.com/install.sh` at the time of the work: `latest.url` is the file of
`raw.githubusercontent.com` the installer learns the latest from, and `latest.read` takes the build the installer
would install for Linux from its text, and none from a text it cannot read. The module's comment gives the date the
two were read and the installer's address.

The reason of the host is: "Junie's service, which every run sends its prompts and the code it reads to, for the
model chosen and for a helper model of another provider".

### The token (R12, R13)

`Start`, what a start tells a harness's `host`, gains `config`, the developer's configuration directory, and
`readPrivate`. `Given` gains `secrets`, a list of `{ name, value }`. Claude Code, OpenCode and Codex give no secret.

* `scripts/agentrite-sandbox.mjs` sets `config` to `$XDG_CONFIG_HOME` when it is set and not empty, and otherwise to
  `<home>/.config`
* `readPrivate(path)` reads an absolute path and gives `{ found: false }`, `{ found: true, error }` with the error's
  message, or `{ found: true, text, shared }`, where `shared` is true when the file's mode lets its group or others
  read it
* Junie's `host` reads `<config>/agentrite/junie-token`. Missing, or a text that is only white space: no secret, and
  the note `Junie will not be logged in: there is no token in <file>. SETUP.md says how to make one and put it
  there`. An error: it throws `<file> cannot be read: <message>. Junie's token is read from it`. Shared: it throws
  `<file> can be read by users other than you, and it holds Junie's token. Make it yours alone with: chmod 600
  '<file>'`. Otherwise the secret `JUNIE_API_KEY` with the trimmed text, and the note `Junie is logged in with the
  token of <file>`
* the helper prints a secret as the line `secret <name> <value>`. A field at fault in such a line is refused with a
  message that names the secret and the file and holds no value, which `linesText` does for a `secret` line alone
* `container/sandbox.sh` reads a `secret` line into its own arrays, and gives each to the two `compose run` commands
  as `--env <name>`, with no value, after `export`ing it, by the shell's builtin and so in no command line, right
  before the run. After the run of a unit, before its clone is landed, the variable is unset again. The helper's
  refusal ends the start as every refusal of it does, before a build, a branch or a log directory is made

A start in a project that does not name `junie` gives no `secret` line and no `--env` of one, so its command line and
what it prints are as before (R16).

### Trailers (R15)

`container/check-commit-message.mjs` and `standards.md` do not change. "Adding a harness" says so.

### The scratch project

As in unit 0100, the root of this repository is a project of the installed release, which knows no `junie`, and
`./sandbox-dev.sh` builds the root's harnesses. The checks of the sandbox are made in a scratch project outside the
repository, into which the working tree's kit is installed from the tarball of `npm pack`, set up with
`npx agentrite init` naming `claude` and `junie` and the sandbox. Its `./sandbox.sh` runs the working tree's
`container/`, and the tarball is made again after any change to the kit.

## Files

- `scripts/agentrite-harness.mjs`: `Harness`, `Install`, `Given`, `Start`, `HARNESS_CONTRACT`, `HARNESSES` with
  `junie` last
- `scripts/agentrite-run.mjs`: `harnessCommand`; the usage of `run`
- `scripts/agentrite-instructions.mjs`: `pathsLacked`, `fileProblem`, `namesKitStandards`
- `scripts/agentrite-sandbox.mjs`: the line of a harness, `secret` lines, `latest`, `config` and `readPrivate`
- `scripts/harnesses/claude.mjs`, `opencode.mjs`, `codex.mjs`: `skipPermissions`, `install`; Codex's judging moved out
- `scripts/harnesses/junie.mjs`: new
- `container/harnesses/junie/install.sh`: new
- `container/sandbox.sh`, `container/compose.yml`, `container/Dockerfile`
- `package.json`: `scripts/harnesses/junie.mjs` in `files`, `junie` in `keywords`
- `tests/agentrite-harness.test.mjs`, `tests/agentrite-run.test.mjs`, `tests/agentrite-instructions.test.mjs`,
  `tests/agentrite-outcome.test.mjs`, `tests/agentrite-orchestrate.test.mjs`, `tests/agentrite-init.test.mjs`,
  `tests/agentrite-refresh.test.mjs`, `tests/agentrite-settings.test.mjs`, `tests/agentrite-sandbox.test.mjs`,
  `tests/harness-versions.test.mjs`, `tests/sandbox-wrapper.test.mjs`, `tests/wrapper-fixture.mjs`,
  `tests/package-documents.test.mjs`, `tests/pointers.test.mjs`, and those that go over `HARNESSES` where a fourth
  harness shows a gap. `tests/repository-own-files.test.mjs` is not changed
- `README.md`, `COMMANDS.md`, `ORCHESTRATOR.md`, `SETUP.md`, `SANDBOX.md`, `CONTRIBUTING.md`
- `pointers/agentrite-roles/README.md`, `pointers/agentrite-roles/pointer.mjs`
- `diagrams/components.mmd` and its SVG
- `changes/0129-junie-as-a-harness/record.md`: the log

## Tasks

### The judging of an instruction file, written once

- [x] In `tests/agentrite-instructions.test.mjs`, add cases of `pathsLacked`, `fileProblem` and `namesKitStandards`:
  a file missing, unreadable, naming both paths, lacking one, and holding a path only as `written` gives it (R4)
- [x] Move them out of `scripts/harnesses/codex.mjs` as the approach says, with Codex calling them with
  `tomlEscaped`, and run `npm test` with no expected output of Codex's cases changed (R4)

### The contract's widened members, for the three harnesses there are

- [x] In `tests/agentrite-harness.test.mjs`, update the list of members to `start.skipPermissions.interactive`,
  `start.skipPermissions.headless` and `sandbox.install` in place of `start.skipPermissions` and `sandbox.package`,
  teach `kindOf` the kind `install`, and add faults for an `install` of an unknown `from`, of `npm` without `package`,
  and of `installer` without `latest.read` (R2)
- [x] In `tests/agentrite-run.test.mjs`, add for each harness that `--skip-permissions` gives
  `skipPermissions.interactive` in a session and `.headless` in a headless run, keeping every expected command line of
  today (R5)
- [x] Change `Harness`, `HARNESS_CONTRACT`, the three modules and `harnessCommand` as the approach says (R2, R5)
- [x] In `tests/agentrite-sandbox.test.mjs`, change the expected line of each harness to the new one with `npm
  <package>`, and add: a fake module of `installer` gives its line with its shape and address; `latest <harness>`
  prints what its reader gives and nothing for a text it cannot read; a `secret` line is printed for a secret given,
  and a secret whose value holds a tab or a line break is refused with a message that holds neither the value nor a
  part of it; `config` is `$XDG_CONFIG_HOME` when set and `<home>/.config` when not or empty; `readPrivate` of a file
  of mode 0600, 0640 and 0604, of a missing file and of a directory (R2, R12)
- [x] Give the line of a harness its install, the `latest` form, `config`, `readPrivate`, `secrets` and the `secret`
  line in `scripts/agentrite-sandbox.mjs`, with `secrets: []` in the three `host` members (R2, R12)
- [x] In `tests/harness-versions.test.mjs`, `tests/wrapper-fixture.mjs` and `tests/sandbox-wrapper.test.mjs`: the
  Compose file gives `HARNESS_PACKAGES` and `HARNESS_INSTALLS` by `?` and not `:?`; the last stage runs
  `npm install -g` only with packages, and the script of each word of `HARNESS_INSTALLS` from a bind mount of the
  kit's `harnesses/`; a fake module of `installer`, added to the list the fixture goes over for the test alone, is
  given its version from the project's compose file, from the host and from a fake `curl`, refused for a version of
  another shape than its own, its label word read, and a start that names no such harness with an image whose label
  names one builds again; the fixture's fake `docker` records the environment of `compose run`, and a secret reaches
  it there with no value on its command line (R2, R9, R12, R16)
- [x] Change `container/sandbox.sh`, `container/compose.yml` and `container/Dockerfile` as the approach says,
  updating the comment of the lines the helper prints (R2, R9, R12)
- [x] Run `npm test`, and check that no expected command line of `docker compose`, no expected output of a start,
  and no expected output of `agentrite run`, `init` or `refresh` for the three harnesses changed in this commit (R16)

### Junie's module

- [x] Write Junie's own cases in `tests/agentrite-harness.test.mjs`: `readVersion` of `Junie version: 26.11.4
  (4231.3)`, of the same with a second line, of another first line, of brackets that hold no build and of an empty
  output; the shape accepting `4231.3` and refusing `4231`, `4231.3.1`, `-1.2` and `4231.3 x`; `latest.read` of a
  text of the form the installer reads and of one it cannot read; `start.role`; the command lines of a session and of
  a headless run, with `--share-anonymous-statistics=false` first and before the developer's arguments, `--brave` in a
  session and nothing in a headless run with `--skip-permissions`; the wrapper of `planner` as written, recognized,
  and refreshed with a `model:` line kept; the instruction file in `init` and `refresh`, missing, naming both paths,
  lacking one, unreadable, and with the kit's standards beside the project's own, every notice ending with
  `INSTRUCTIONS_SECTION` (R3, R4, R5, R9, R20)
- [x] Write Junie's `host` cases there: no file, a file of white space only, a file the group can read, one others
  can read, a directory at its place, a file the developer cannot read (skipped, with its reason, when the suite runs
  as root), and a token with white space around it given trimmed as `JUNIE_API_KEY`, each with its note or the text
  of its refusal (R12, R13, R20)
- [x] Write Junie's headless cases in `tests/agentrite-outcome.test.mjs`, from the fixture lines above: the arguments
  without and with a session; the session and the response of the first fixture; no session, no response and the two
  errors in order for the run without a login; no session for a stream whose first line is not `session`; nothing
  for an empty output and for lines that are no JSON; `follow` of each line; `refused` empty for every fixture (R6, R7,
  R8, R20)
- [x] Write `scripts/harnesses/junie.mjs` as above, with `latest.url` the vendor's list `update-info.jsonl` at
  `https://raw.githubusercontent.com/jetbrains-junie/junie/main/update-info.jsonl` and `latest.read` the greatest
  `version` of its lines for Linux, as the task below settled the form, add it to `HARNESSES` after `codex`, to `files`
  of `package.json` and the list of `tests/package-documents.test.mjs`, and `junie` to `keywords` (R1, R3 to R14)
- [x] Write `container/harnesses/junie/install.sh` as the approach says, as the second of the three ways, read from
  the shim of the npm package `@jetbrains/junie`, since the vendor's installer could not be read (R9, R10)
- [x] Test `install.sh` in `tests/junie-install.test.mjs` with a fake `curl` and a fake vendor installer, in directories
  of its own: the build reaching the installer, the launcher keeping `HOME` and the arguments, the permissions, an
  invalid build, a failed download, a failed installer, a missing shim or build, and a mismatched version (R9, R10)
- [x] Read the vendor's installer at `https://junie.jetbrains.com/install.sh` and its list of builds, with the network
  to JetBrains, and settle which of the three ways holds and the form of the lines of `update-info.jsonl` that
  `latest.read` reads, as its key for the platform. Where the installer or the list differs from what the module and
  `install.sh` assume, the unit goes back to the planner (R9)
- [x] In `tests/agentrite-init.test.mjs` and `tests/agentrite-refresh.test.mjs`, add a project that names `junie`:
  `init` writes the wrappers into `.junie/agents/` and `.junie/AGENTS.md` and prints their lines; `init` leaves an
  existing `.junie/AGENTS.md` and prints its notice; `refresh` of a project with `.junie/AGENTS.md` removed writes
  none and prints its notice; `refresh` keeps a `model:` line of a Junie wrapper and removes a Junie wrapper of a role
  the project no longer has. Keep a case of a project of the three other harnesses whose files and lines are today's
  (R3, R4, R16)
- [x] In `tests/agentrite-settings.test.mjs`, add that a role named `junie-cli-docs` or `Junie-CLI-Docs` is refused
  with the message that names Junie, in a project that names `claude` alone (R16, R20)
- [x] In `tests/agentrite-run.test.mjs`, add `agentrite run` on a fake `junie`, for a session and a headless run, with
  and without `--skip-permissions` and with arguments after `--`: the arguments it was given, and the refusal of a
  missing or changed Junie wrapper as for the others (R5, R20)
- [x] In `tests/agentrite-orchestrate.test.mjs`, add a step of Junie with its fake harness printing the first
  fixture, one that resumes its session, and one printing the run without a login: the arguments of each, the response
  and session read, the errors of the third and the step failed with Junie's message, and what `--follow` shows
  (R6, R7, R8, R20)
- [x] Change the usage of `run`: the model ids name one of Junie's, `gemini-4-neon`; `--effort` gives
  `--effort=<level>` for junie; `--skip-permissions` gives `--brave` for junie in a session and nothing in a headless
  run, which asks no question. Update its expected text in `tests/agentrite-run.test.mjs`, every line at most 120
  characters (R18)
- [x] Make the texts that list the harnesses read right for four within 120 characters, as the message of a
  `harnesses` at fault and the usage of `init`, and give the fake harness of `tests/wrapper-fixture.mjs` Junie's form
  of `--version` (R1)
- [x] Leave `container/check-commit-message.mjs`, `tests/check-commit-message.test.mjs` and `standards.md` as they are:
  `git diff master` of the three shows nothing (R15)
- [x] Run `npm test` and correct until it passes, the tests that go over `HARNESSES` now covering Junie. Where one of
  them assumed a harness of npm, make it go over the install's `from` (R20)

### This repository's own files

- [x] Leave the root's own files as they are: `git diff master -- agentrite.json .claude .opencode CLAUDE.md
  opencode.json sandbox` shows nothing, the root holds no `.junie/`, `tests/repository-own-files.test.mjs` passes
  unchanged, and `npm run kit -- refresh` at the root prints `up to date` for every file (R17)

### The documents

- [x] `README.md`: Junie, `junie`, in "The harnesses" and wherever the harnesses are listed; `diagrams/components.mmd`
  with Junie and `.junie/agents`, and its SVG by `npm run diagrams` (R18)
- [x] `COMMANDS.md`: the harnesses `run`, `init` and the orchestrator take, the row of `run` if it names them, what
  `--effort` and `--skip-permissions` give junie, and every other sentence that lists the harnesses (R18)
- [x] `ORCHESTRATOR.md`: a step of Junie is followed by its steps' names, the output of its commands and its final
  response, and never stops for a refused permission, since a headless run of Junie asks none (R18)
- [x] `SETUP.md`: `junie` among the harnesses; in "How the kit's instructions reach an agent", `.junie/AGENTS.md`,
  which `init` writes where it is missing, and that Junie reads it, `AGENTS.md` and `.junie/agents/` only in a
  project it trusts, which on the host is the developer's to grant; how to make the token at
  `https://junie.jetbrains.com/cli`, that the file `agentrite/junie-token` under `$XDG_CONFIG_HOME` or `~/.config`
  holds the token alone, white space around it allowed, and is to be the developer's alone, as `chmod 600`; that the
  kit's runs of Junie share no anonymous statistics unless the developer passes the option after `--`, and that a
  session started without the kit follows `shareAnonymousStatistics` of Junie's own settings; that a Junie run rings
  no bell (R18)
- [x] `SANDBOX.md`, each in the section of what the reader is doing: "Logging in" says Junie is logged in from the
  token file at every start, with no login of its own; the host admitted for Junie in the allowlist's table, and that
  Junie sends what it reads to a helper model of another provider besides the model chosen; "Holding a harness
  version" gives `JUNIE_VERSION` as a build, as `4231.3`, the build `junie --version` prints in brackets, and the
  vendor's list as where the latest is learned, by `curl` on the host; "The bell" says Junie rings none; "Where
  things are kept on the host" gives the token file, with what it holds, and `.junie` in the project's log directory;
  "When something goes wrong" holds the start that goes on with the note that Junie will not be logged in, whose
  line does not say what to do in the sandbox, and a curl that cannot reach the vendor's list, with what is seen, why
  and what to do (R18)
- [x] `pointers/agentrite-roles/README.md` and `pointer.mjs`: name Junie where they name the harnesses, and update
  `tests/pointers.test.mjs` if it holds the text (R18)
- [x] "Adding a harness" of `CONTRIBUTING.md`: `scripts/harnesses/junie.mjs` among the modules to follow; `install` in
  place of `package`, with what a harness of the vendor's installer asks, its script in
  `container/harnesses/<name>/install.sh`, the shape of its version and the vendor's list, and that one whose
  installer takes an exact version is chosen in the order of "Holding a harness version" and rebuilt by the label as
  one of npm; `start.interactive` and `start.headless` and the option they give every run, as Junie's statistics;
  `start.skipPermissions.interactive` and `.headless`; `wrappers.ownAgents`, refused in every project whatever
  harnesses it names; that the instruction file names the process and the standards in use, with the notices `init`
  and `refresh` print for it; `host` with its secrets; under "Its login", a login the harness does not keep, given at
  every run from a file of the developer's on the host as an environment variable that is in no command line; under
  the trailers, that where none of its own is known the check stays as it is and the unit says so. Read the rest of
  the section and change what is no longer true (R19)
- [x] Check every changed line against the limit of 120 characters (R18, R19)
- [x] In `tests/sandbox-project-dockerfile.test.mjs`, give the version a harness's command on the host reports after a
  build the shape the harness takes, by `shapedVersion`, so that the case of Junie, whose build has two numbers, is
  read as a new version. The sandbox skips the test, which needs Docker, and it failed on the host for Junie alone
- [x] Give Junie `LANG=C.UTF-8` among the entries of `sandbox.updates`, test first: the container sets no locale, and
  Junie's Java then writes its output, a final response among it, in ASCII, with a question mark for every other
  character, which a session of the human's showed (R6, R8)
- [x] Order the builds of Junie's list by their first number, and by their second only where the first is the same,
  as the vendor's installer does, test first with `4231.1000001` and `4232.0`: one number made of the two put the
  first of these after the second (R9)

## Verification

- [x] `npm test` passes
- [x] `npm run check-changes` passes after the commits
- [x] For a project of `claude`, `opencode` and `codex`, a scratch project initialized with the working tree's kit
  before and after this unit gets the same files, `agentrite run` prints the same command line for each harness, and
  a start of its sandbox prints the same lines and gives `docker compose run` the same arguments (R16)
- [x] In the scratch project of `claude` and `junie`, `./sandbox.sh --in-place --rebuild true` builds the image with
  the build the host's `junie --version` prints, or the latest without one, and in it, as the agent, `junie --version`
  prints the build of the label, `command -v junie` is outside `/home/agent`, and the agent cannot write the build's
  directory. With `JUNIE_VERSION` in `sandbox/compose.project.yml` the next start builds again, with that build (R9)
- [x] In the sandbox, a run of Junie neither checks for an update nor applies one, which the egress proxy's log shows
  as no refused host of an update, and reads `/work/.junie/AGENTS.md` and `/work/.junie/agents/` with no question of
  trust, in an `--in-place` run and a unit run (R10)
- [x] With the human's token in the file: a start refuses the file at mode 0644 and at 0640 and names `chmod 600`;
  a start without the file prints the note and Junie's first run fails with `Cannot find authorization`; at 0600 a
  headless run completes, and afterwards neither `ps` on the host during the run, nor the clone, the image's history
  and `docker image inspect`, nor `grep -r` of the project's root hold the token, and of the project's log directory
  only the files of Junie's sessions under `.junie/sessions/` hold it, which Junie writes and the kit does not. Where
  no token is available to the implementer, the paid checks are left to the human and recorded (R12, R13)
- [x] Watch the egress proxy's refusals in a completed turn: admit a host the turn needs with its reason and none it
  does not need, and record in `record.md` what was run and what it showed (R14)
- [x] Run one step of the orchestrator on Junie in the sandbox, with `--follow`, and one that resumes it in a new
  container: the step starts as its role's agent, `--follow` shows its steps and response, the session Junie prints
  is of the form `isSession` accepts, and the resumed run continues it. Where the session is of another form, or the
  resume does not find it, stop and log what was seen in `record.md`, and the unit goes back to the specifier (R6, R8,
  R11)
- [x] Have Junie make a commit in the sandbox, and record in `record.md` whether its message held a trailer and
  whether the hook refused it (R15)

## Commit Points

- [x] `feature-0129 Plan Junie as a harness`: `plan.md` and the planner's entry in `record.md`
- [x] `feature-0129 Judge an instruction file by its paths in one place`: the move out of Codex's module and its tests.
  No command's behavior changes
- [x] `feature-0129 Widen the harness contract for an installer, a secret and the permissions by mode`: the members
  for the three harnesses, the helper, the wrapper, the Compose file, the Dockerfile and their tests. No command's
  behavior changes for a project of the three, and the tree passes `npm test`
- [x] `feature-0129 Add Junie as a harness`: the module, its install script, the usage of `run`, `package.json` and the
  tests. The tree passes `npm test`
- [x] `feature-0129 Describe Junie as a harness`: the documents, the pointer package and the diagram
- [x] `feature-0129 Record the implementation and the verification`: the implementer's entries in `record.md`
