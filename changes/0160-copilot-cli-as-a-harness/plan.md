# 0160 Copilot CLI as a harness

## Approach

The work is in three parts, as units 0129 and 0130 did it. First, with no command behaving otherwise, what Copilot CLI
shares with another harness is prepared: the notices of `CLAUDE.md` take the harnesses that read it, and the reading of
a token file leaves Junie's module. Then the `copilot` module, its bell file, its tests and its section of
`HARNESSES.md` are added. Then the other documents describe it. BTR1 to BTR4 were not taken, so nothing of them is
built. This repository's own files at its root are not touched (R17).

The planner read `copilot` 1.0.125 from npm, with no login, for what the spec leaves to the plan: the schema of the
session events, `copilot help hooks`, the changelog, and a run with no token and one with a made-up classic token, which
printed what the spec records.

### One notice for the harnesses that read one file (R3, R16, R19)

`instructions.init` and `instructions.refresh` of the contract take a third argument, `readers`: the titles of the
project's harnesses whose `instructions.file` is the same file, in the order of `HARNESSES`. The contract keeps its
thirty-seven members, and the JSDoc type and the two purposes say what `readers` is. Codex, OpenCode, Junie and
Antigravity CLI leave it unread.

`scripts/agentrite.mjs` gets one function that gives, for the harnesses of a project, each distinct `instructions.file`
once, as the `instructions` of the first harness that reads it and the `readers`. `writeInstructionFiles` and
`instructionNotices` go over it in place of going over the harnesses, so a project of `claude` and `copilot` reads and
judges `CLAUDE.md` once. Neither names a harness.

In `scripts/harnesses/claude.mjs`, `claudeInitNotice`, `claudeRefreshNotice` and `claudeKitStandardsNotice` take
`readers` as a required last parameter, and write the names joined by "and" with the verb that agrees: "Claude Code does
not read", "Copilot CLI does not read", "Claude Code and Copilot CLI do not read", and likewise "then loads" and "then
load". For `['Claude Code']` each text is today's, byte for byte. Every line stays within 120 characters for each of the
three lists of readers. `copilot`'s module gives `instructions: claude.instructions`, since the file and its judgement
are the same decision.

### The token file (R11, R12)

`scripts/agentrite-token-file.mjs` is new and exports
`tokenFileGiven({ title, file, variable }, { config, readPrivate })`, which returns a `Given`. It is `junieHost` with
Junie's name, `agentrite/junie-token` and `JUNIE_API_KEY` taken out, in the same order: the note for a missing file or
one of white space, whoever can read it, then the refusal of a file that cannot be read, of one that others can read,
and of a token with a tab or a line break inside it. Junie's module calls it, and its messages stay byte for byte.
`copilot` gives it `Copilot CLI`, `agentrite/copilot-token` and `COPILOT_GITHUB_TOKEN`. The wrapper passes a secret by
its name already, so `container/sandbox.sh` does not change.

### The module

`scripts/harnesses/copilot.mjs`, member by member:

| Member                       | Value                                                                                   |
|------------------------------|-----------------------------------------------------------------------------------------|
| `name`, `title`              | `copilot`, `Copilot CLI`                                                                |
| `wrappers.directory`         | `.github/agents`                                                                        |
| `wrappers.extension`         | `.agent.md`                                                                             |
| `wrappers.render`            | front matter of `name` and `descriptionBlock`, then `wrapperBody`, with no `tools`      |
| `wrappers.ownAgents`         | the eight names of R2, with a comment that says where they were read and when           |
| `wrappers.isKit`, `refreshed`| `isKitWrapper`, `refreshedWrapper`                                                      |
| `start.command`              | `copilot`                                                                               |
| `start.skipPermissions`      | `['--allow-all']` in both modes                                                         |
| `start.interactive`          | the options, then `--interactive=<prompt>`                                              |
| `start.headless`             | the options, then `--prompt=<prompt>`                                                   |
| `start.role`                 | the option `--agent=<role>`, no opening words                                           |
| `start.effort`               | the model as given, and `--reasoning-effort=<level>`                                    |
| `start`, the other three     | no refusal, no configuration, `typedPrompt` `false`                                     |
| `instructions`               | `claude.instructions`                                                                   |
| `sandbox.install`            | `{ from: 'npm', package: '@github/copilot' }`                                           |
| `sandbox.versionArgument`    | `COPILOT_VERSION`                                                                       |
| `sandbox.readVersion`        | the word of a first line that matches `^GitHub Copilot CLI (\S+)\.$`, else none         |
| `sandbox.versionRefusal`     | none                                                                                    |
| `sandbox.updates`            | the environment entry `COPILOT_AUTO_UPDATE=false`, no mount                             |
| `sandbox.logDirectories`     | `['.copilot']`                                                                          |
| `sandbox.hosts`              | `api.github.com` and `api.individual.githubcopilot.com`, each with its reason           |
| `sandbox.bell`               | the mount of `bell-hooks.json` at `/home/agent/.copilot/hooks/agentrite-bell.json`      |
| `sandbox.host`               | `tokenFileGiven`                                                                        |

### The headless run (R5, R6, R7)

* `arguments`: `--output-format json`, then `--session-id=<uuid>` with a `randomUUID()` for a new run, or
  `--resume=<id>` for a later one, each joined to its value, and the session returned in both cases
* One function gives the `content` of a line when it is an `assistant.message` without an `agentId` whose `data.content`
  is a string that is not empty. `read` takes the last of these as the response, and `follower` shows each, so that the
  two cannot differ
* `read` takes the session from the `sessionId` of the last `result` line. A run without one gives none, and the
  orchestrator keeps the id of `arguments`
* `follower` gives each `tool.execution_start` as a call by its `toolName`, a subagent's among them. Only the tool
  `bash` gives its `command`, and no call gives a description or a path, since the label takes a description before a
  command and R7 asks for the command. Each `subagent.started` is a call by its `agentName`. The shapes are built with
  `callFollowed`
* The time of each item is the `timestamp` of its line, an ISO 8601 string that the schema requires of every event, read
  as Claude Code's is, and `undefined` where it is no instant
* `errors`: none when the last `result` line has the `exitCode` `0`, else the `data.message` of each `session.error`
  line, in order. A run without a login has an `exitCode` of `1` and no such line, so it gives no error and is judged by
  its exit status
* `refused`: always empty

### The bell (R14)

`container/harnesses/copilot/bell-hooks.json`, mounted into the log directory as Antigravity CLI's hooks file is, its
mount point made by the wrapper:

```text
{
  "version": 1,
  "hooks": {
    "agentStop": [
      { "type": "command", "bash": "sh /etc/agentrite/bell/ring-bell.sh" }
    ],
    "notification": [
      { "type": "command", "matcher": "permission_prompt", "bash": "sh /etc/agentrite/bell/ring-bell.sh" }
    ]
  }
}
```

`notification` is raised for a finished shell command and a finished subagent too. GitHub's hooks reference says that
`matcher` is matched against the whole `notification_type`, and the schema and the changelog of the release name the
type `permission_prompt`. No run has shown it, so the verification on the host does.

### Names three harnesses share (R2)

`explore` is now an agent of Claude Code, OpenCode and Copilot CLI. `checkRoleName`'s message in
`scripts/agentrite-settings.mjs` joins three titles as "Claude Code, OpenCode and Copilot CLI". The file joins
`HARNESS_LIST` the same way, so one function does both. A message of one or two titles keeps its form. `general-purpose`
and `research` now name two harnesses.

## Files

- `scripts/agentrite-harness.mjs`: `copilot` in `HARNESSES`, `readers` in the type and the purposes
- `scripts/agentrite.mjs`: the instruction files of a project, each once with its readers
- `scripts/agentrite-settings.mjs`: the joined list of titles
- `scripts/agentrite-run.mjs`: the usage
- `scripts/agentrite-token-file.mjs`: new
- `scripts/harnesses/claude.mjs`, `scripts/harnesses/junie.mjs`: as above
- `scripts/harnesses/copilot.mjs`, `container/harnesses/copilot/bell-hooks.json`: new
- `startup-context.mjs`: `copilot` in `INSTRUCTION_FILES`
- `package.json`: `files` and `keywords`
- `tests/`: the files the tasks name
- `README.md`, `COMMANDS.md`, `ORCHESTRATOR.md`, `SETUP.md`, `SANDBOX.md`, `HARNESSES.md`, `CONTRIBUTING.md`,
  `CONTRACTS.md`: the documents
- `pointers/agentrite-roles/pointer.mjs`, `pointers/agentrite-roles/README.md`, `diagrams/components.mmd`,
  `diagrams/components.svg`: the harnesses they name

## Tasks

### What Copilot CLI shares with another harness

- [x] In `tests/agentrite-harness.test.mjs`, `tests/agentrite-instructions.test.mjs`, `tests/agentrite-init.test.mjs`,
  `tests/agentrite-refresh.test.mjs` and `tests/settings-update.test.mjs`, give the calls of Claude Code's notices and
  of its `instructions` the readers `['Claude Code']`, with every expected text as it is. Add the three notices for
  `['Copilot CLI']` and for both readers: the names, the verb, and every line at most 120 characters (R3, R16, R20)
- [x] Add a test of `tokenFileGiven` in `tests/agentrite-token-file.test.mjs`, with a title, a file and a variable of
  the test's own: the token trimmed; the note for no file, for an empty one, for one of white space and for one of white
  space that others can read; the refusals of an unreadable file, a shared one and a token with a tab or a line break
  inside it, none holding the token. Leave Junie's cases of `tests/agentrite-harness.test.mjs` as they are, as the pin
  of its messages (R12, R16, R20)
- [x] Give the contract's two members their `readers`, and change `scripts/agentrite.mjs` and
  `scripts/harnesses/claude.mjs` as the approach says (R3, R16, R19)
- [x] Write `scripts/agentrite-token-file.mjs`, have `scripts/harnesses/junie.mjs` call it, and add it to `files` of
  `package.json`, to the list of `tests/package-documents.test.mjs`, and to the kit's scripts that
  `tests/sandbox-wrapper.test.mjs`, `tests/sandbox-dev.test.mjs` and `tests/sandbox-project-dockerfile.test.mjs` copy
  (R12, R16)
- [x] Run `npm test`: no expected output of a command or of a start changed in this part (R16)

### The tests of the `copilot` module

- [x] `tests/agentrite-harness.test.mjs`: the list of six; `readVersion` of `GitHub Copilot CLI 1.0.125.` with and
  without the second line, of a prerelease, of a line without the last period, of another text and of nothing; the role,
  the command lines of a session and of a headless run, with a prompt that opens with a dash, `--allow-all` in both
  modes and the effort; the wrapper as written, with no `tools`, at `.github/agents/planner.agent.md`, recognized, and
  refreshed with its `model:` line; `instructions.file`; the token given as `COPILOT_GITHUB_TOKEN`, its note, its three
  refusals and white space in a file others can read, each naming `agentrite/copilot-token`; exactly the two hosts, and
  none of `cafe.github.com`, `exp.individual.githubcopilot.com` and `telemetry.individual.githubcopilot.com`; the
  updates, the log directory and the bell's mount (R1, R2, R3, R4, R8, R9, R10, R11, R12, R13, R14, R20)
- [x] `tests/agentrite-outcome.test.mjs`: the arguments of a new and of a resumed run. Fixtures of the lines the spec
  records: a run with an `assistant.message` of an empty `content`, a message, a `bash` call with a `description` beside
  its `command`, a call of another tool that has a `command` of its own, a `task` call, a `subagent.started`, a
  subagent's message and call with their `agentId`, a last message and a `result` of `0`; the same with a
  `session.error` the run recovered from; a run with `session.error` lines and a `result` of `1`; the run without a
  login, its one `result` line; a run with a `session.error` and no `result` line; an empty output, as the classic
  token's. Of each, the response, the session, the errors, `refused` empty, and what `follow` shows, the last message
  shown being the response (R5, R6, R7, R20)
- [x] `tests/agentrite-roles.test.mjs` and `tests/agentrite-settings.test.mjs`: each of the eight names refused in a
  project of `claude` alone with the message that names Copilot CLI, and the changed titles of `explore`,
  `general-purpose` and `research` (R2, R16, R20)
- [x] `tests/agentrite-init.test.mjs` and `tests/agentrite-refresh.test.mjs`: a project of `copilot` alone and one of
  `claude` and `copilot`, each with a `CLAUDE.md` that lacks lines and one that imports the kit's standards beside its
  own, and for `refresh` one that is missing: each notice once, naming Copilot CLI. `init` writes the wrappers and,
  where it is missing, `CLAUDE.md`, and no other instruction file. `refresh` keeps a `model:` line, removes the wrapper
  of a role that is gone and leaves an agent of the project's own. A project of the five other harnesses gets no
  `.github/` (R2, R3, R16, R20)
- [x] `tests/agentrite-run.test.mjs`: the rows of `copilot`, its effort, its start as the specifier and the usage, whose
  lines stay within 120 characters (R4, R18, R20)
- [x] `tests/orchestrate-project.mjs` and `tests/agentrite-orchestrate.test.mjs`: a `copilotPrinted` and a step of
  `copilot`: its arguments with a `--session-id=` of the form of a UUID, asked again with `--resume=` of that id, and
  `--follow` showing a message before the last, the shell command and the subagent; a step that exits `1` with the one
  `result` line of a run without a login, and one that exits `1` with nothing printed, each judged by its exit status
  (R5, R6, R7, R20)
- [x] `tests/wrapper-fixture.mjs`: the form `GitHub <title> <version>.` of a fake harness's version, and the token file
  of `copilot` in the fake home, written by the function that writes Junie's (R8, R20)
- [x] `tests/sandbox-wrapper.test.mjs`: the mount point `.copilot/hooks/agentrite-bell.json` among the files of a start
  with the bell; `COPILOT_GITHUB_TOKEN` given by its name alone, the token in no call; a token file others can read
  refused before a container starts; a start without the file printing its line (R10, R11, R12, R14, R20)
- [x] `tests/agentrite-sandbox.test.mjs`: the note of `copilot` for an empty home (R12, R20)
- [x] `tests/bell.test.mjs`: the hooks file holds `agentStop` and `notification` with its matcher and nothing else, and
  runs the script where the shared mount puts it (R14, R20)
- [x] `tests/startup-context.test.mjs`: `CLAUDE.md` as the instruction file of `copilot`, with the tokens of Claude
  Code's (R18, R20)
- [x] `tests/package-documents.test.mjs` and `tests/pointers.test.mjs`: the module in `files`, `copilot-cli` in
  `keywords`, and the pointer's texts with `copilot` (R18, R20)

### The `copilot` module

- [x] Narrow the test of `tests/bell.test.mjs` that no harness admits `github.com`, which took every host ending in it,
  to that host alone, since R13 admits `api.github.com` (R13)
- [x] Write `scripts/harnesses/copilot.mjs`, add it to `HARNESSES` after `agy`, and to `files` of `package.json` with
  the keyword `copilot-cli` (R1 to R13, R18)
- [x] Write `container/harnesses/copilot/bell-hooks.json` (R14)
- [x] Join the titles of the refusal of a role's name as the approach says (R2)
- [x] Change the usage of `agentrite run`: `--reasoning-effort=<level>` for copilot, `--allow-all` for copilot in a
  session and headless, and no model id for it, since no run showed one (R18)
- [x] Add `copilot: 'template'` to `INSTRUCTION_FILES`, and one sentence to `STATEMENT` that Copilot CLI reads
  `AGENTS.md` twice and it is counted once (R18)
- [x] Name Copilot CLI in `pointers/agentrite-roles/pointer.mjs` and its `README.md` (R18)
- [x] Write Copilot CLI's row and section of `HARNESSES.md`, last, with the six headings in their order, since
  `tests/harnesses-document.test.mjs` goes over `HARNESSES`. It says every point of R18's list, with links to GitHub's
  authentication reference and to the entry of `SANDBOX.md`, without describing the failure. "Its version in the
  sandbox" and "Running it" are written as those of Claude Code. "What is particular to it" holds besides that GitHub's
  cloud agent offers the wrappers as agents of a repository on `github.com`, and that it has no status line in the
  sandbox (R18, R21)
- [x] Leave `container/check-commit-message.mjs`, its tests, `standards.md`, `container/sandbox.sh`,
  `container/Dockerfile` and `container/compose.yml` as they are (R15, R16)
- [x] Run `npm test` and correct until it passes. Where a test that goes over `HARNESSES` assumed one harness to a file
  or to a secret, make it go over the module's values (R20)

### This repository's own files

- [x] Check that `git diff 4a4ef233` shows no change to `agentrite.json`, `CLAUDE.md`, `opencode.json`, `.agentrite/`,
  `sandbox/`, `templates/` or the wrapper directories at the root, and that the root has no `.github/agents/` (R16, R17)

### The documents

- [x] `README.md`: "The harnesses" and the text of the components image. `diagrams/components.mmd`: Copilot CLI and
  `.github/agents`, with the SVG by `npm run diagrams` (R18)
- [x] `COMMANDS.md`: `init`, `refresh` and `run` wherever they list the harnesses, with "so the five do not do the same"
  made true for six. `init` and `refresh` judge `CLAUDE.md` with `claude` or `copilot`, and print each notice once. What
  `--effort` and `--skip-permissions` give `copilot`, where its prompt stands, and the resume of a session:
  `--session-id=<uuid>` and then `--resume=<id>` (R3, R4, R18)
- [x] `ORCHESTRATOR.md`: what `--follow` shows of a step of `copilot`, a shell call by its command with no description,
  and that a step of it never has a refused call, as a denied tool is not read from its lines (R7, R18)
- [x] `SETUP.md`: the table of the files, the list of the wrappers, the paragraphs on an existing `CLAUDE.md` and on
  `CLAUDE.md` in "How the kit's instructions reach an agent", with `copilot` beside `claude` and that it reads
  `AGENTS.md` itself and again by the import, the names `harnesses` takes, the table of the harnesses' own agents, and
  what `refresh` reads (R2, R3, R18)
- [x] `SANDBOX.md`: `COPILOT_VERSION` and the form of its version in "Holding a harness version"; its line and its hooks
  file in "The bell"; its token file, as a row and a paragraph, and `<logs>/.copilot` with the bell's hooks file in
  "Where things are kept on the host"; and the entry of R21 in "When something goes wrong", after Junie's, with its four
  cases, the messages as the spec gives them, why, and what to do (R8, R10, R11, R14, R18, R21)
- [x] "Adding a harness" of `CONTRIBUTING.md`: the sixth module to follow; that a harness may read the instruction file
  of another, which then gives the members of that harness's module as its `instructions`, is named in `readers` and
  gets one notice with it; `scripts/agentrite-token-file.mjs` for a credential in a file of the developer's; under the
  trailers, that Copilot CLI's `Co-authored-by` is refused already. Change there what is no longer true (R18, R19)
- [x] Correct the line numbers that `CONTRACTS.md` gives in `scripts/agentrite.mjs`, `scripts/agentrite-run.mjs` and
  `startup-context.mjs` where this unit moved them (R18)
- [x] Run `npx agentrite wrap` on the Markdown changed, and check by hand that the lines it leaves are at most 120
  characters, but for tables (R18)

## Verification

- [x] `npm test` passes, and `npm run check-changes` passes after the commits
- [x] In a scratch project of the five other harnesses, `init` and `refresh` of the kit at `4a4ef233` and of this tree
  write the same files and print the same lines (R16)
- [x] With `@github/copilot` at the version current when it is run, installed in a directory of its own with no login:
  `copilot --version` is read by `readVersion`, and `--agent=`, `--model=`, `--reasoning-effort=high`, `--session-id=`,
  `--allow-all`, `--output-format json` and `--prompt=` together end with the missing login and not with an unknown
  option (R4, R5, R8)

The checks below need Docker, the token file and a terminal, which a run in the sandbox lacks. An implementer who cannot
make one leaves its box open and names it to the human, as a check for after the run.

- [x] In a scratch project of `claude` and `copilot` with `"bell": true`, a start builds the image, its label names
  `copilot@<version>`, `copilot --version` in it prints that version, and a second start builds nothing (R8)
- [x] In that sandbox a run of `copilot` with `--skip-permissions` answers, reads and writes `/work` and runs a command.
  The proxy's log shows it was refused no host it needed and asked for none of an update (R9, R11, R13)
- [x] The bell rings once at the end of a turn and once at a permission prompt, and not when a background command ends.
  Where the matcher is not honored, record what was seen, and the unit goes back to the planner (R14)
- [x] With `"bell": false` afterwards, `copilot` starts with the empty `agentrite-bell.json` the earlier start left.
  Where it refuses to start or says an error, record it, and the unit goes back to the planner (R14)
- [x] One step of the orchestrator on `copilot` with `--follow`, and one that resumes it in a new container: the role,
  the messages, the commands, the session and the response are as R5 and R7 say (R5, R7, R10)
- [x] A commit `copilot` makes in the sandbox with its trailer is refused by the hook (R15)

## Commit Points

- [x] `feature-0160 Plan Copilot CLI as a harness`: `plan.md` and the planner's entry
- [x] `feature-0160 Test what Copilot CLI shares with another harness`: the first two tasks, whose new cases may fail.
  The existing cases, with the readers added to their calls, pass
- [x] `feature-0160 Share the CLAUDE.md notices and the token file`: the rest of the first part. No command behaves
  otherwise, and `npm test` passes
- [x] `feature-0160 Test Copilot CLI as a harness`: the tests of the module, which may fail
- [x] `feature-0160 Add Copilot CLI as a harness`: the module, its bell file, the usage, the pointer package and its
  section of `HARNESSES.md`. `npm test` passes
- [x] `feature-0160 Describe Copilot CLI as a harness`: the other documents and the diagram
- [x] `feature-0160 Record the implementation`: the implementer's entries
