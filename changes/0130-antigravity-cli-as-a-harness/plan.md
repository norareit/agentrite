# 0130 Antigravity CLI as a harness

## Approach

The work is in three parts, as unit 0129 did it. First, with no command behaving otherwise for the four harnesses
there are, the contract and the sandbox learn what `agy` needs that no harness had: a harness whose vendor publishes
only its latest release, a start that reads whether a file is in the project's log directory, and a mount whose target
lies inside a log directory. Then the `agy` module, its install script, its bell file and its tests are added. Then the
documents describe it. This repository's own files at its root are not touched (R16).

`antigravity.google` could not be reached from the planner's environment, whose network refuses it, so the shapes of
the vendor's manifest, its installer and its hooks file below are those the spec records, and the tasks have the
implementer read what the spec does not give from the vendor at the time of the work. Where what is read contradicts
the approach, as a manifest that names no SHA-512 or a binary that is not one file, the implementer stops, logs what
was seen in `record.md`, and the unit comes back to the planner.

### The opening words of a run in a role, written once (R4)

`agy` starts a run in a role as Codex does, by the opening words of its prompt, and the words are the same decision.
The function `role` of Codex's module moves into `scripts/agentrite-roles.mjs` as
`openingWords(role, file)`, returning the text Codex gives today, and Codex's `start.role` calls it. The move is a
commit of its own that changes no behavior.

### A harness of the latest release only (R8)

`Install` gains a third form:

```js
/**
 * @typedef {...
 *   | {
 *       from: 'latest',
 *       shape: string,
 *       latest: {
 *         url: (architecture: string) => string | undefined,
 *         read: (text: string) => string | undefined,
 *       },
 *     }} Install
 */
```

* `from: 'latest'` is a harness whose vendor publishes only its latest release with a checksum. Its script is
  `container/harnesses/<name>/install.sh`, given the version as its one argument, as for `installer`. `shape` is the
  shape of its version. `latest.url` is the address of the vendor's manifest for the image's architecture, given as
  Node names the host's, `x64` or `arm64`, and none for an architecture the vendor publishes nothing for. `latest.read`
  is the version in the manifest's text, or none
* The test of the contract's kinds learns it: a record whose `from` is `latest`, with exactly a string `shape` and a
  `latest` of a function `url` and a function `read`. For a harness of `latest`, as of `installer`,
  `tests/agentrite-harness.test.mjs` checks that `container/harnesses/<name>/install.sh` exists

`scripts/agentrite-sandbox.mjs` prints the line of such a harness as
`harness <name> <title> <command> <versionArgument> latest <shape> <url>`, with `url` the address for `process.arch`.
`startLines` takes the architecture as an argument, so that the tests give it. A harness of `latest` whose `url` gives
none for the architecture throws `<title> publishes no release for the architecture <architecture>, so the sandbox
cannot hold it`, which ends the start as every refusal of the helper does. The form `latest <harness>` reads the text
for a harness of `latest` as for one of `installer`.

`container/sandbox.sh` reads `latest` as it reads `installer` for the shape and the address, and for a harness of
`latest`:

* the project's compose file is refused when it gives the harness's build argument: `sandbox.sh:
  sandbox/compose.project.yml gives <argument>, and <title> is installed at its latest release when the image is built,
  so no version of it can be held.` then `Remove <argument> from sandbox/compose.project.yml.` A project's version
  chooses nothing, and a refusal says so where ignoring it would not. The refusal names why and what to do, so
  `SANDBOX.md` does not describe it
* the host's version is not a wanted version: its wanted version and its origin are empty, so the image keeps the
  version it holds, and is built when it records none, as for a harness of npm that neither the project nor the host
  gives a version of today. A newer release therefore builds nothing, and `--rebuild` or any other build reads the
  manifest again
* `latest_listed` reads the version when a build is due, as for `installer`. Its failure says `sandbox.sh: could not
  find the latest release of <title>: '<url>' gave none.` then `The image holds the release the vendor's manifest
  names when it is built. Check that the host reaches that address, and start again.`, since no project version or
  host install would help. The line a build prints says `the image is built with the latest release of <title>,
  <version>, which its vendor's manifest names.`
* the word `<name>@<version>` is among `SANDBOX_HARNESS_INSTALLS`, which the Dockerfile runs the script of, and among
  the label's words, as for `installer`. The Dockerfile and `container/compose.yml` do not change
* after the build is decided, and whether or not it is made, a start whose host reports a version of the harness that
  is not the image's prints `sandbox.sh: the host has <title> <host version> and the image <image version>. The image
  holds the latest release when it was built, whatever the host has, and --rebuild builds it with the latest.` A host
  without the command prints nothing

`container/sandbox.sh` names no harness, and its code lines hold no word that holds `agy` either, as "strategy" does,
which `tests/sandbox-harness-names.test.mjs` would take for the name.

### A file of the project's log directory, read at a start (R20)

`Start`, what a start tells a harness's `host`, gains `inLogs(path)`: whether a regular file is at the path, relative
to the project's log directory, found with no symbolic link followed, since the agent writes that directory. Every
component of the path is read with `lstat`, and a link, a missing component or anything but a regular file at the end
is `false`. `container/sandbox.sh` computes the path of the project's log directory before it runs the helper, from the
same expression as today, and gives it as the third argument, `start <project root> <home> <log directory>`. The
directory is made where it is made today, so a refused start makes none. Claude Code, OpenCode, Codex and Junie do not
read it.

### A mount inside a log directory (R13)

`agy` reads its hooks from `~/.gemini/config/hooks.json`, inside its log directory, which is mounted from the host. A
mount of a file there would have Docker make the mount point on the host, as root, in the developer's log directory.
`container/sandbox.sh` therefore makes, after it makes the log directories and before the run, the mount point of each
mount whose target is under `/home/agent/<log directory>/` of one of the log directories: the directories above it, as
the developer, and the file, empty, when it is missing. It follows no symbolic link: where a component from the log
directory down to the file is a link, or the file's place holds anything but a regular file, the start refuses with
`sandbox.sh: <path> is a symbolic link or not a file, and the sandbox mounts a file of the kit's there.` then `Remove
it and start again.`, before the run. A file there is left as it is, and the mount stands over it read-only.

The empty file is left when the bell is turned off afterwards, so `agy` reads an empty `hooks.json` in that case. A
task checks that `agy` runs with one.

### The `agy` module

`scripts/harnesses/agy.mjs`, `name: 'agy'`, `title: 'Antigravity CLI'`, last in `HARNESSES` after `junie` (R1).

| Member                              | `agy`                                                                                 |
|-------------------------------------|---------------------------------------------------------------------------------------|
| `wrappers.directory`                | `.agents/agents`                                                                      |
| `wrappers.render`                   | `---\nname: <name>\n<descriptionBlock>mainAgent: false\ntools:\n  - read_file\n  - write_file\n  - edit_file\n  - run_command\n---\n\n<wrapperBody(path)>` |
| `wrappers.ownAgents`                | `research`, `browser`, `self`, with the date and the source, as the others write theirs |
| `wrappers.extension`                | `.md`                                                                                 |
| `wrappers.isKit`, `.refreshed`      | `isKitWrapper` and `refreshedWrapper` of `scripts/agentrite-roles.mjs`, which skip the front matter and keep a `model:` line |
| `start.command`                     | `agy`                                                                                 |
| `start.skipPermissions.interactive` | `['--dangerously-skip-permissions']`                                                  |
| `start.skipPermissions.headless`    | `['--dangerously-skip-permissions']`                                                  |
| `start.interactive`                 | `[...options, `--prompt-interactive=${prompt}`]`                                      |
| `start.headless`                    | `[...options, `--print=${prompt}`]`                                                   |
| `start.role`                        | `{ options: [], opening: openingWords(role, file) }`                                  |
| `start.effort`                      | `[`--effort=${level}`]`                                                               |
| `headless.arguments`                | `['--output-format', 'stream-json']`, then `'--conversation', session` with a session, which it gives back |
| `headless.refused`                  | always `[]`                                                                           |

The prompt is joined to its option, so no `--` stands before it (R4). Where `agy --help` shows that `--print` or
`--prompt-interactive` takes no value, the prompt is given after `--` instead, as `[...options, '--print', '--',
prompt]`, the module's comment says why, and the record says what the help showed. `harnessesWithAgent` goes over every
harness of `HARNESSES` whatever a project names, so `research`, `browser` and `self` are refused in every project with
no other change (R2, R15).

The lines of a headless run, which the tests take as fixtures, are as the spec gives them:

```text
{"event":"init","conversation_id":"<id>","init":{}}
{"event":"step_update","step_update":{"step_type":"tool","state":"ACTIVE","tool_info":{"name":"run_command"}}}
{"event":"step_update","step_update":{"step_type":"tool","state":"DONE","tool_info":{"name":"run_command"}}}
{"event":"step_update","step_update":{"step_type":"agent_response","state":"DONE"}}
{"event":"result","result":{"status":"SUCCESS","response":"<the final response>"}}
```

with, before the `result` line, a `tool` step that is `DONE` with `tool_info` of the name `read_file` and an `error`
of `type` `NOT_FOUND` and a `message`, and a step that is `DONE` with `subagent_info` whose `subagents` hold one of
`type_name` `research`. They are given apart here for the width of the line.

and of a run that is not logged in, with no `init` line:

```text
{"event":"result","result":{"status":"ERROR","response":"","error":"authentication failed or timed out"}}
```

The `step_type` of a step that starts subagents is not given by the spec, which knows it by its `subagent_info`, so
the module reads that alone. Where a run of the sandbox shows the `error` of a `result` as an object with `type` and
`message`, as a tool's is, its `message` is the error's text, and the module reads both forms.

* `headless.read`: the conversation is the `conversation_id` of the first line when its `event` is `init`, and none
  otherwise; the response is the `response` under `result` of the last `result` line, and none when it is empty (R5)
* `headless.errors`: of the last `result` line, the `error` under `result`, its text as above, written
  `<status>: <error>` when the `status` is not `SUCCESS` and as the error alone when it is, or the `status` alone for a
  status that is not `SUCCESS` with no error. A text that holds `authentication failed or timed out` is replaced by
  `NOT_LOGGED_IN`, below. No `result` line gives none. The `error` of a step is never read (R5, R6)
* `headless.follow`: a `tool` step whose `state` is `DONE` gives a call whose tool is the `name` of its `tool_info`,
  with no label and no time; a step with `subagent_info` whose `state` is `DONE` gives a call for each of its
  `subagents`, whose tool is its `type_name`; a `result` line gives a text of its `response`; every other line gives
  nothing (R7). A step is printed `ACTIVE` and then `DONE`, and a line is followed alone, so the `DONE` line is the one
  shown, once. Where a run of the sandbox shows a subagent step that is never printed `DONE`, it is shown on its
  `ACTIVE` line instead, and the record says so

`NOT_LOGGED_IN` is one constant of the module, used by the error and by the note of R20: `Antigravity CLI is not logged
in. Log it in from a session of agy, in the sandbox with ./sandbox.sh --in-place agy: open the address it prints on the
host, and paste the code the page shows.`

### `agy`'s instruction file (R3)

`instructions.file` is `.agents/AGENTS.md`. Where it is missing, `init` writes:

```markdown
# The kit's instructions

@[process.md](../node_modules/agentrite/process.md)
@[standards.md](../node_modules/agentrite/standards.md)
```

with a line for each path of `instructionPaths(standards)`, its label the file's name and its path relative to
`.agents/`, and prints `wrote .agents/AGENTS.md` and no notice. A file is judged by its text with `pathsLacked`,
`fileProblem` and `namesKitStandards` of `scripts/agentrite-instructions.mjs`, whose `written` gives a path as
`](../<path>)`. `init` of an existing file prints `skipped .agents/AGENTS.md, which loads <paths joined by and>` or
`skipped .agents/AGENTS.md, which does not name the kit's instructions` with the init notice. `refresh` writes no
missing file and prints the refresh notice for a file that is missing, cannot be read or lacks a path. Both print the
notice of the kit's standards where the standards are the project's own and the file imports the kit's. The notices
are Junie's, with "Antigravity CLI" and "imports" for "names", and list the lines to add or to remove as the file holds
them, `@[<name>](../<path>)`, each ending with `INSTRUCTIONS_SECTION`.

### `agy` in the image (R8, R9, R10)

`container/harnesses/agy/install.sh`, run as root in the build with `set -eu`, as Junie's is:

1. checks its argument against the shape `^[0-9]+\.[0-9]+\.[0-9]+$`
2. takes the image's platform from `uname -m`, `x86_64` or `aarch64`, as the vendor's manifest names it, and fails for
   another
3. downloads the manifest of that platform to a file, failing on an error of the download, and reads with `jq` its
   version, the address of the binary and its SHA-512, failing when one is missing
4. fails when the manifest's version is not the argument: `install.sh: the vendor's manifest names Antigravity CLI
   <version> and <argument> was given, so a release was published since the start read it. Start the sandbox again.`
5. downloads the binary to a file, checks it against the SHA-512 with `sha512sum`, in the encoding the manifest gives
   it, and fails when they differ, naming both
6. installs it as `/usr/local/bin/agy`, owned by root, mode 755, outside the agent's home and every mount
7. runs, as the image's root with `HOME=/tmp` and `AGY_CLI_DISABLE_AUTO_UPDATE=true`, `agy --version`, and fails
   when it does not print the argument

The manifest's address, the binary's destination and the platform are read from variables the tests alone set, as
Junie's script does, `AGY_MANIFEST_URL`, `AGY_INSTALL_PATH` and `AGY_PLATFORM`. The address and the names of the
platforms are the module's too, for the host, and a test checks that the script's default address for each platform
is the module's `latest.url` for its architecture, so the two cannot drift.

| Member                        | `agy`                                                                                       |
|-------------------------------|---------------------------------------------------------------------------------------------|
| `sandbox.install`             | `latest`, shape `^[0-9]+\.[0-9]+\.[0-9]+$`, the manifest's address by architecture and its reader |
| `sandbox.versionArgument`     | `AGY_VERSION`, which a project's compose file is refused for                                |
| `sandbox.readVersion`         | the first line, trimmed, when it has the shape, as `1.5.23`, and otherwise none             |
| `sandbox.updates.environment` | `AGY_CLI_DISABLE_AUTO_UPDATE=true`                                                          |
| `sandbox.updates.mounts`      | none                                                                                        |
| `sandbox.logDirectories`      | `.gemini`                                                                                   |
| `sandbox.hosts`               | `daily-cloudcode-pa.googleapis.com`, `aicode.googleapis.com`, `www.googleapis.com`, `oauth2.googleapis.com`, each with its reason (R12) |
| `sandbox.bell`                | the mount of `bell-hooks.json` at `/home/agent/.gemini/config/hooks.json`, and no environment |
| `sandbox.host`                | the note of R20, below                                                                      |

The reasons of the hosts:

* `daily-cloudcode-pa.googleapis.com`: "Antigravity CLI's service, which every run sends its prompts and the code it
  reads to"
* `aicode.googleapis.com`: "Antigravity CLI contacts it in every run"
* `www.googleapis.com`: "Antigravity CLI reads the account it is logged in with from it"
* `oauth2.googleapis.com`: "Antigravity CLI's login, the exchange of the pasted code and every refresh of its token"

The implementer corrects a reason that a run in the sandbox shows to be wrong, and records it.

`container/harnesses/agy/bell-hooks.json` holds a `Stop` hook that runs `sh /etc/agentrite/bell/ring-bell.sh`, in the
form `agy`'s documentation of hooks gives, read at the time of the work (R13).

`agy`'s `host` gives nothing but a note when `start.inLogs('.gemini/antigravity-cli/antigravity-oauth-token')` is
false: `NOT_LOGGED_IN`, opened with `There is no login of Antigravity CLI in this project's log directory. ` (R20).

### Trailers (R14)

`container/check-commit-message.mjs` and `standards.md` do not change. "Adding a harness" names `agy` beside Junie as a
harness that added no check.

### The scratch project

As in unit 0129, the root of this repository is a project of the installed release, which knows no `agy`. The checks
of the sandbox are made in a scratch project outside the repository, into which the working tree's kit is installed
from the tarball of `npm pack`, set up with `npx agentrite init` naming `claude` and `agy`, with the sandbox and
`"bell": true`. The tarball is made again after any change to the kit.

## Files

- `scripts/agentrite-roles.mjs`: `openingWords`
- `scripts/agentrite-harness.mjs`: `Install`, `Start`, `HARNESS_CONTRACT`'s purpose of `sandbox.install`, `HARNESSES`
  with `agy` last
- `scripts/agentrite-sandbox.mjs`: the line of a harness of `latest`, the architecture, `latest`, `inLogs` and the
  third argument
- `scripts/agentrite-run.mjs`: the usage of `run`
- `scripts/harnesses/codex.mjs`: `start.role` through `openingWords`
- `scripts/harnesses/agy.mjs`: new
- `container/harnesses/agy/install.sh`, `container/harnesses/agy/bell-hooks.json`: new
- `container/sandbox.sh`
- `package.json`: `scripts/harnesses/agy.mjs` in `files`, `antigravity` in `keywords`
- `tests/agentrite-roles.test.mjs`, `tests/agentrite-harness.test.mjs`, `tests/agentrite-run.test.mjs`,
  `tests/agentrite-outcome.test.mjs`, `tests/agentrite-orchestrate.test.mjs`, `tests/agentrite-init.test.mjs`,
  `tests/agentrite-refresh.test.mjs`, `tests/agentrite-settings.test.mjs`, `tests/agentrite-sandbox.test.mjs`,
  `tests/harness-versions.test.mjs`, `tests/sandbox-wrapper.test.mjs`, `tests/wrapper-fixture.mjs`,
  `tests/sandbox-harness-names.test.mjs`, `tests/package-documents.test.mjs`, `tests/pointers.test.mjs`,
  `tests/agy-install.test.mjs` new, and those that go over `HARNESSES` where a fifth harness
  shows a gap. `tests/repository-own-files.test.mjs` is not changed
- `README.md`, `COMMANDS.md`, `ORCHESTRATOR.md`, `SETUP.md`, `SANDBOX.md`, `CONTRIBUTING.md`
- `pointers/agentrite-roles/README.md`, `pointers/agentrite-roles/pointer.mjs`
- `diagrams/components.mmd` and its SVG
- `changes/0130-antigravity-cli-as-a-harness/record.md`: the log

## Tasks

### The opening words, written once

- [x] In `tests/agentrite-roles.test.mjs`, add a case of `openingWords('planner', 'roles/planner.md')` giving the
  text Codex's `start.role` gives today, and keep Codex's case of `start.role` as it is (R4)
- [x] Move the text into `openingWords` of `scripts/agentrite-roles.mjs`, with Codex calling it, and run `npm test`
  with no expected output of Codex's changed (R4)

### The contract and the sandbox, for the four harnesses there are

- [x] In `tests/agentrite-harness.test.mjs`, teach the kind `install` the form `latest`, and add faults for a `latest`
  without `shape`, with a `url` that is a string, and without `latest.read` (R8)
- [x] In `tests/agentrite-sandbox.test.mjs`, add: a fake module of `latest` gives its line with its shape and the
  address its `url` gives for the architecture `startLines` is given; one whose `url` gives none is refused with the
  message above; `latest <harness>` of it prints what its reader gives and nothing for a text it cannot read;
  `inLogs` of a regular file, a missing file, a directory, a link to a file, and a file under a directory that is a
  link, the last two `false`; the third argument reaches `inLogs`. Give every `Start` of the tests an `inLogs` (R8, R20)
- [x] Change `Install`, the kinds' check, `Start`, `startLines`, the helper's forms and its usage as the approach says
  (R8, R20)
- [x] In `tests/harness-versions.test.mjs`, `tests/wrapper-fixture.mjs` and `tests/sandbox-wrapper.test.mjs`, with a
  fake module of `latest` added to the list the fixture goes over for the test alone: a start with no image builds with
  the version a fake `curl` gives for the manifest, gives `<name>@<version>` in `HARNESS_INSTALLS` and the label, and
  prints the line of the latest release; a start with an image that holds a version builds nothing when the fake
  manifest names a newer one; `--rebuild` then builds with the newer one, in the label and the installs; a project's
  compose file that gives its argument is refused with the message above, before anything is built; a host whose
  command reports another version than the image's prints the line above, and one that reports the same prints none;
  a manifest that gives no version ends the start with the message above (R8)
- [x] In `tests/sandbox-wrapper.test.mjs`: a fake module whose bell mounts a file at a target under a log directory has
  the mount point made in the project's log directory as the developer, empty, before the run, and an existing file
  there kept; a link at a component of the path, or a directory at the file's place, refuses the start before the run,
  and nothing is written through the link; a start of the four harnesses makes no such file and gives
  `docker compose run` the arguments of today (R13, R15)
- [x] Change `container/sandbox.sh` as the approach says, updating the comments of the lines the helper prints, of the
  versions chosen and of the log directories, and with no word in its code lines that holds `agy` (R8, R13, R20)
- [x] Run `npm test`, and check that no expected command line of `docker compose`, no expected output of a start, and
  no expected output of `agentrite run`, `init` or `refresh` for the four harnesses changed in this commit (R15)

### The `agy` module

- [x] Write `agy`'s own cases in `tests/agentrite-harness.test.mjs`: `readVersion` of `1.5.23`, of the same with a
  second line, of `agy 1.5.23` and of an empty output; the shape accepting `1.5.23` and refusing `1.5`, `-1.5.23` and
  `1.5.23 x`; `latest.read` of a manifest of the form the installer reads, of one whose version has another shape, and
  of a text that is no JSON; `latest.url` of `x64`, `arm64` and `ia32`; `start.role` of `planner` giving no option and
  `openingWords`; the command lines of a session and of a headless run, with the prompt joined to its option, with
  `--dangerously-skip-permissions` for `--skip-permissions` in both; `--effort=high`; the wrapper of `planner` as
  written, with its `mainAgent` and its four tools, recognized, and refreshed with a `model:` line kept; the
  instruction file in `init` and `refresh`, missing, importing both paths, lacking one, unreadable, and importing the
  kit's standards beside the project's own, every notice ending with `INSTRUCTIONS_SECTION`; `host` with and without
  the login file, the note naming how to log in; the hosts, exactly the four, and neither `play.googleapis.com` nor
  `lh3.googleusercontent.com`; the update's environment; `.gemini` as its log directory; the bell's mount (R2, R3, R4,
  R8, R9, R10, R12, R13, R19, R20)
- [x] Write `agy`'s headless cases in `tests/agentrite-outcome.test.mjs`, from the fixture lines above: the arguments
  without and with a conversation; the conversation and the response of the first fixture, with no error though a
  tool step holds one; no conversation, no response and the error `NOT_LOGGED_IN` for the run that is not logged in;
  an error of `status` `ERROR` with an object `error`; a `result` of a status other than `SUCCESS` with no error; no
  conversation for a stream whose first line is not `init`; nothing for an output with no `result` line, for an empty
  output and for lines that are no JSON; `follow` of each line, the `ACTIVE` tool step giving nothing; `refused` empty
  for every fixture (R5, R6, R7, R19)
- [x] Read, with the network to Google, the vendor's installer at `https://antigravity.google/cli/install.sh`: the
  address of the manifest for each Linux platform and the names it gives them, the manifest's fields of the version,
  the binary's address and the SHA-512 and its encoding, and whether the download is the binary itself. Read the
  documentation of hooks for the form of a `Stop` hook in `~/.gemini/config/hooks.json`. Record what was read and its
  date in the module's comments and in `record.md`. Where it contradicts the approach, stop, and the unit goes back to
  the planner (R8, R13)
- [x] Write `scripts/harnesses/agy.mjs` as above, add it to `HARNESSES` after `junie`, to `files` of `package.json` and
  the list of `tests/package-documents.test.mjs`, and `antigravity` to `keywords` (R1 to R13, R17, R20)
- [x] Write `container/harnesses/agy/bell-hooks.json` as read above (R13)
- [x] Test `install.sh` in `tests/agy-install.test.mjs` with a fake `curl`, a fake `agy` binary and a fake `uname`, in
  directories of its own: the binary installed at its place with its mode when the manifest names the version given;
  a version of another shape, an unknown platform, a failed download of the manifest or of the binary, a manifest
  that lacks a field, a manifest that names another version, a binary whose SHA-512 is not the manifest's, and an
  `agy --version` that prints another version each failing with its message and nothing installed; and the script's
  default address of each platform being the module's `latest.url` of its architecture (R8, R19)
- [x] Write `container/harnesses/agy/install.sh` as the approach says, until its test passes (R8)
- [x] In `tests/agentrite-init.test.mjs` and `tests/agentrite-refresh.test.mjs`, add a project that names `agy`:
  `init` writes the wrappers into `.agents/agents/` and `.agents/AGENTS.md` and prints their lines; `init` leaves an
  existing `.agents/AGENTS.md` and prints its notice; `refresh` of a project with `.agents/AGENTS.md` removed writes
  none and prints its notice; `refresh` keeps a `model:` line of an `agy` wrapper and removes an `agy` wrapper of a
  role the project no longer has. Keep a case of a project of the four other harnesses whose files and lines are
  today's (R2, R3, R15, R19)
- [x] In `tests/agentrite-settings.test.mjs`, add that a role named `research`, `Browser` or `self` is refused with the
  message that names Antigravity CLI, in a project that names `claude` alone (R15, R19)
- [x] In `tests/agentrite-run.test.mjs`, add `agentrite run` on a fake `agy`, for a session and a headless run, with
  and without `--skip-permissions`, with `--model` and `--effort` and with arguments after `--`: the arguments it was
  given, the prompt opening with the role's words, and no output option in a headless run (R4, R5, R19)
- [x] In `tests/agentrite-orchestrate.test.mjs`, add a step of `agy` with its fake harness printing the first fixture,
  one that resumes its conversation, one that resumes and prints no `init` line, keeping the conversation resumed, one
  printing the run that is not logged in, and one that exits `2` with nothing on stdout: the arguments of each, with
  `--output-format stream-json` after `--`, the response and conversation read, the error `NOT_LOGGED_IN` and the step
  failed, the step that printed nothing judged by its exit status, and what `--follow` shows (R5, R6, R7, R19)
- [x] Change the usage of `run`: the model ids name one of `agy`'s, `gemini-4-hydrogen`; `--effort` gives
  `--effort=<level>` for claude, junie and agy; `--skip-permissions` gives `--dangerously-skip-permissions` for agy in
  a session and in a headless run. Update its expected text in `tests/agentrite-run.test.mjs`, every line at most 120
  characters (R17)
- [x] Make the texts that list the harnesses read right for five within 120 characters, as the message of a
  `harnesses` at fault and the usage of `init`, and give the fake harness of `tests/wrapper-fixture.mjs` `agy`'s form
  of `--version` where none of its forms is read as `1.5.23` (R1, R19)
- [x] Leave `container/check-commit-message.mjs`, `tests/check-commit-message.test.mjs` and `standards.md` as they are:
  `git diff master` of the three shows nothing (R14)
- [x] Run `npm test` and correct until it passes, the tests that go over `HARNESSES` now covering `agy`, the sandbox's
  label among them. Where one of them assumed a harness of npm or of `installer`, make it go over the install's `from`
  (R19)

### This repository's own files

- [x] Leave the root's own files as they are: `git diff master -- agentrite.json .claude .opencode .codex CLAUDE.md
  opencode.json sandbox` shows nothing, the root holds no `.agents/`, `tests/repository-own-files.test.mjs` passes
  unchanged, and `npm run kit -- refresh` at the root prints `up to date` for every file (R16)

### The documents

- [x] `README.md`: Antigravity CLI, `agy`, in "The harnesses" and wherever the harnesses are listed;
  `diagrams/components.mmd` with Antigravity CLI and `.agents/agents`, and its SVG by `npm run diagrams` (R17)
- [x] `COMMANDS.md`: the harnesses `run`, `init` and the orchestrator take, what `--effort` and `--skip-permissions`
  give agy, that a headless run of agy is given its prompt with `--print`, and every other sentence that lists the
  harnesses (R17)
- [x] `ORCHESTRATOR.md`: a step of agy is followed by the names of its tools, the subagents it starts and its final
  response, a step that is not logged in fails with the message that says how to log in, and a step never stops for a
  refused permission, which agy prints on stderr alone (R17)
- [x] `SETUP.md`: `agy` among the harnesses; in "How the kit's instructions reach an agent", `.agents/AGENTS.md`, which
  `init` writes where it is missing and which imports the process and the standards, and `.agents/agents/`; that
  Google's terms allow agy run headless, also as a subagent of another harness, and forbid using its credentials in
  other software and sharing one subscription between users; that Google uses the interactions unless telemetry is
  turned off in the account, which `/config` of an interactive agy reaches and the kit does not set (R17)
- [x] `SANDBOX.md`, each in the section of what the reader is doing: "Logging in" says agy is logged in once per log
  directory by running `agy` in the sandbox, opening the address it prints on the host and pasting the code the page
  shows, with no callback into the container, and that a start says when there is no login; the hosts admitted for
  agy in the allowlist's table; "Holding a harness version" says that agy is always the latest release when the image
  is built, read from the vendor's manifest and checked against its SHA-512, that neither a project nor the host
  chooses it, that a start says when the host's differs and that `--rebuild` brings a newer one; "The bell" says agy
  rings it when its loop ends; "Where things are kept on the host" gives `.gemini` in the project's log directory, its
  login in `antigravity-cli/antigravity-oauth-token` and the bell's `config/hooks.json`; "When something goes wrong"
  holds a headless run of agy that waits about a minute and ends with `authentication failed or timed out`, whose
  message does not say what to do, with what is seen, why and what to do (R11, R17)
- [x] `pointers/agentrite-roles/README.md` and `pointer.mjs`: name agy where they name the harnesses, and update
  `tests/pointers.test.mjs` if it holds the text (R17)
- [x] "Adding a harness" of `CONTRIBUTING.md`: `scripts/harnesses/agy.mjs` among the modules to follow; the form
  `{ from: 'latest', shape, latest }` of `install`, for a vendor that publishes only its latest release with a
  checksum, installed at the latest when the image is built, without a version a project holds or the host's, whose
  `latest.url` gives the manifest's address by architecture, whose script checks the manifest's version and checksum,
  and whose host's version a start only compares; that a run in a role may open with `openingWords`, as Codex and agy
  do; `inLogs` of the start; that a file mounted under a log directory has its mount point made by the wrapper; under
  the trailers, agy beside Junie. Read the rest of the section and change what is no longer true (R18)
- [x] Check every changed line against the limit of 120 characters (R17, R18)

## Verification

- [x] `npm test` passes
- [ ] `npm run check-changes` passes after the commits
- [ ] For a project of `claude`, `opencode`, `codex` and `junie`, a scratch project initialized with the working tree's
  kit before and after this unit gets the same files, `agentrite run` prints the same command line for each harness,
  and a start of its sandbox prints the same lines and gives `docker compose run` the same arguments (R15)
- [ ] In the scratch project of `claude` and `agy`, `./sandbox.sh --in-place --rebuild true` builds the image with the
  version the manifest names, prints its line, and, where the host has another `agy`, the line of the host's version.
  In it, as the agent, `agy --version` prints the version of the label, `command -v agy` is `/usr/local/bin/agy`, and
  the agent cannot write it. A second start builds nothing (R8)
- [ ] With no login, a start prints the note of R20. Log `agy` in by its pasted code in the sandbox, and see the token
  file in the project's log directory; a new container is logged in, and a start prints no note (R10, R11, R20)
- [ ] In the sandbox, a run of agy with `--skip-permissions` reads and writes `/work` and runs a command there without
  a question, and `agy` does not update itself, which the egress proxy's log shows as no refused host of an update
  (R9)
- [ ] With `"bell": true`, the bell rings when agy's loop ends; with the bell turned off afterwards, agy runs with the
  empty `hooks.json` the start left. Where it refuses one, stop, and the unit goes back to the planner (R13)
- [ ] Watch the egress proxy's refusals in a completed turn: admit a host the turn needs with its reason and none it
  does not need, and record in `record.md` what was run and what it showed (R12)
- [ ] Run one step of the orchestrator on agy in the sandbox, with `--follow`, and one that resumes it in a new
  container: the step starts in its role, `--follow` shows its tools and response, the conversation is of the form
  `isSession` accepts, and the resumed run continues it. Record whether `--model=<id>` was taken, whether the
  `result`'s `error` is a string or an object, and the `step_type` and states of a step that starts a subagent. Where
  the conversation is of another form, or the resume does not find it, stop and log what was seen in `record.md`, and
  the unit goes back to the specifier (R5, R7)
- [ ] Have agy make a commit in the sandbox, and record in `record.md` whether its message held a trailer and whether
  the hook refused it (R14)

## Commit Points

- [x] `feature-0130 Plan Antigravity CLI as a harness`: `plan.md` and the planner's entry in `record.md`
- [x] `feature-0130 Write the opening words of a run in a role once`: the move out of Codex's module and its test. No
  command's behavior changes
- [x] `feature-0130 Widen the harness contract for a harness of its latest release`: the form `latest`, `inLogs`, the
  mount points under a log directory, the helper, the wrapper and their tests. No command's behavior changes for a
  project of the four harnesses, and the tree passes `npm test`
- [x] `feature-0130 Add Antigravity CLI as a harness`: the module, its install script, its bell file, the usage of
  `run`, `package.json` and the tests. The tree passes `npm test`
- [x] `feature-0130 Describe Antigravity CLI as a harness`: the documents, the pointer package and the diagram
- [ ] `feature-0130 Record the implementation and the verification`: the implementer's entries in `record.md`
