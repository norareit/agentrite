# Extensions

An extension is an npm package that extends AgentRite in a project. It adds commands under `npx agentrite`, and it may
ship role files that a project names among its roles. This document is for who writes one.

## Naming an extension

A project installs the package as a dependency, `npm install --save-dev <package>`, names it in `extensions` of its
`agentrite.json`, and commits both:

```json
  "extensions": {
    "@example/epics": {}
  }
```

It then runs `npx agentrite refresh`, which judges the extensions, and after that the extension's commands, as
`npx agentrite epic`. "Installing an extension" in [SETUP.md](SETUP.md#installing-an-extension) gives the steps.

The kit reads the package at `node_modules/<name>` of the project root, and no other. A package that `extensions` does
not name is never read and nothing of it is run. Naming a package is trusting it as the kit itself is trusted: its
commands run with the rights of whoever runs them, and the kit confines them in nothing.

## What an extension may add

* Commands, which the manifest names
* Role files, which a project names in `roles` of its `agentrite.json`
* Taking a delegation: approving a unit, setting it `implemented` or deciding a proposed decline by one of its roles,
  where the project grants it, as [Taking a delegation](#taking-a-delegation) gives

## What an extension never does

* Change or contradict a rule of `process.md` or of the project's standards
* Add or change a status or a kind of a unit
* Change the form of a record, or of any other entry of [CONTRACTS.md](CONTRACTS.md)
* Change what the change check accepts
* Take the name of a command of the kit
* Cancel a unit, set one `implemented` by force, write an entry as `[human]`, or set a status but by `approve` and
  `complete` with `--role` and `--author`
* Decide a proposed decline but by `decide`

An extension writes a file of the kit's forms only by the kit's commands, or in the form `CONTRACTS.md` gives. It keeps
every other file it writes in a project in a directory of its own, outside `changes/`, `.agentrite/`, `.reviews/`,
`.orchestrator/` and the wrapper directories of the harnesses.

The kit enforces of these the rules on names. Of a delegation it also checks that the project grants it in
`agentrite.json` on its default branch, that the manifest asks for it, that the role's file is the one the extension
ships, and that the role's entry is the last in the unit's log, for `complete` and `decide` the last of its run. It
cannot check that the caller is that role, that the author given is the model that decided, or that the role decided as
the command records: it takes the caller's word for these. It refuses `--force` and the author `human` with `--role`,
and `cancel` takes no role. The rest binds whoever writes the extension, and a delegation is no barrier against an agent
that means to deceive.

## The manifest

The file `agentrite-extension.json` at the root of the package names what the extension adds:

```json
{
  "commands": { "epic": "commands/epic.mjs" },
  "delegations": {
    "approve": "roles/epic-approver.md",
    "complete": "roles/epic-lander.md",
    "decide": "roles/epic-settler.md"
  }
}
```

It holds a JSON object. `commands`, which may be left out, is an object from the name of a command to the path of a
file of the package:

* A name is one or more words of the lowercase letters `a` to `z`, joined by single hyphens
* A path is relative to the package's root, does not lead outside the package as it is written, and names a regular
  file, symbolic links followed

`delegations`, which may be left out, is an object with the keys `approve`, `complete` and `decide`, or some of them,
each the path of the role file of the package that the extension asks that action for, under the rules of a command's
path. Asking grants nothing.

A key the kit does not know is ignored.

The `package.json` of the package names the kit under `peerDependencies`, so that npm refuses an install with a kit the
extension is not made for. An extension that asks for `decide` names `^9.10.0` or later, since an earlier kit refuses
its manifest, and one that asks for `approve` or `complete` alone `^9.9.0` or later, since a kit before that ignores
the key. The kit checks that the peer is named, and not that its range admits the installed kit:

```json
{
  "peerDependencies": { "agentrite": "^9.10.0" }
}
```

The extensions of a project are valid together or not at all. One is at fault when its package is not installed, its
`package.json` does not name `agentrite` under `peerDependencies`, its manifest is missing, is not of this form or names
a path that does not hold, one of its commands has the name of a command of the kit or of another extension of the
project, or the project grants it a delegation that does not hold: one its manifest does not ask for, or one to a role
whose file in `roles` is not the file the manifest names for that action, in the package at `node_modules/<name>`. A
command of an extension and `refresh` then refuse, naming the first one at fault and what must be there. What a
manifest asks for and the project does not grant is no fault.

## How a command is started

`npx agentrite <command> [<argument>...]` runs the file the manifest gives with the Node.js the kit runs on:

* The file gets the arguments after the command's name as they were given. The kit reads none of them
* It runs in the directory, the environment and on the standard input, output and error the kit's command was started
  with. The kit prints nothing of its own, but for the line below
* The kit's command exits with the status the file's process exited with. For one that a signal ended it prints one
  line on standard error that names the command and the signal, and exits 1
* While the file runs, the kit waits through `SIGINT`, which a terminal sends to both processes, and passes `SIGTERM`
  and `SIGHUP` on to it
* `npx` does not give that status for Ctrl-C: it ends by `SIGINT`, whatever the command exits with. A caller that needs
  the status runs `node_modules/.bin/agentrite <command>`

The file is run with Node.js, so it needs no executable bit and no line that names an interpreter. It may start any
program itself.

A command follows "Exit statuses" of [COMMANDS.md](COMMANDS.md#exit-statuses): 0 for done, 1 for refused or failed, 2
for wrong arguments, and 3 and up for a meaning of its own.

It runs on the host and in the sandbox alike. A unit run brings back of its work only what "Getting the work back" of
[SANDBOX.md](SANDBOX.md#getting-the-work-back) gives.

## A role of an extension

A role that an extension ships is an extra role, and follows "Adding a role" in [SETUP.md](SETUP.md#adding-a-role), but
that one the project delegates an action to does that action, by the command
[Taking a delegation](#taking-a-delegation) gives, and its file says so. `approve` and `complete` set the status of the
action, and `decide` sets none. The kit takes no role from a manifest: a
project names the role's file in `roles` of its `agentrite.json`, by a path under `node_modules/<name>/`. Give in the
extension's own documentation the lines a project adds to `roles`, such as:

```json
    "epic-approver": "node_modules/@example/epics/roles/epic-approver.md",
    "epic-lander": "node_modules/@example/epics/roles/epic-lander.md",
    "epic-settler": "node_modules/@example/epics/roles/epic-settler.md"
```

A project that wants a file of its own for the role points the line at it. A role whose line it points elsewhere takes
no delegation.

## Taking a delegation

The human approves a unit, sets it `implemented` and decides a proposed decline, unless the project delegates the
action to a role of an extension.
The extension asks for it in [its manifest](#the-manifest), and the project grants it. Give in the extension's own
documentation the lines a project adds to `roles`, as above, and to `extensions` to grant, such as:

```json
  "extensions": {
    "@example/epics": {
      "delegations": { "approve": "epic-approver", "complete": "epic-lander", "decide": "epic-settler" }
    }
  }
```

The role logs its decision on the unit with `npx agentrite log`, with `--role` and `--author`, and then it, or the
extension's command, runs the delegated command. Nothing else may be logged between the two, in the unit for `approve`,
and in the run of the branch checked out for `complete` and `decide`, but for the entries `decide` writes for that role
and author:

```sh
npx agentrite approve 0010 --role epic-approver --author "<harness>, <provider>/<model>"
npx agentrite complete 0010 --role epic-lander --author "<harness>, <provider>/<model>"
npx agentrite decide 0010 S1 --declined --role epic-settler --author "<harness>, <provider>/<model>"
```

`--author` is read as `log` reads it, and is never `human`. `approve` runs on the default branch and `complete` on the
unit's branch or a variant's, as without the options, and `decide` on the unit's branch or a variant's. `decide` takes
`--declined` or `--to-be-fixed`, and sets no status. Each writes its entry and commits `record.md` alone, with a
subject that ends with ` by delegation`:

```text
- 2026-12-29T11:40:02Z [OpenCode, openai/gpt-6.3-astra] as the epic-approver, approved the spec by the delegation of
  `@example/epics`. The status is `approved`
- 2026-12-29T15:12:40Z [Claude Code, anthropic/claude-opus-5-6] as the epic-lander, set the unit to implemented by the
  delegation of `@example/epics`, on the review at `ff437ce`. The status is `implemented`
- 2026-12-31T11:22:32Z [OpenCode, openai/gpt-6.3-astra] as the epic-settler, decided the proposed decline of `S1` by
  the delegation of `@example/epics`: declined
```

A task has `approved the record`, and on a variant's branch the entry names the variant. A decision to fix a finding
reads `to be fixed` in the place of `declined`. The role logs its reasons once, and may then have several declines
decided one after another.

`approve` and `complete` make every check they make without the two options, `complete` every condition of
[process.md](process.md) for `implemented`. Besides these, each of the three commands refuses, writing nothing and
exiting 1:

* When `roles` holds no role of that name
* When no extension is granted the action for that role
* When an extension of the project is at fault, as `refresh` judges it
* When the last entry of `## Log`, for `complete` and `decide` the last of the run of the branch checked out, is not of
  that role by that author

`decide` also refuses on a branch that is neither the unit's nor a variant's of it, for a unit that is not
`in-progress`, when a file of the unit's directory is not committed as it stands, and when the run holds no proposed
decline of the label or holds a decision on it after the last one. The human overrules a role's decision by a later
entry.

The grant, `extensions` and `roles` are read from `agentrite.json` at the head of the local branch that
`defaultBranch` of the working tree's file names, so a grant that only the working tree or the branch checked out holds
grants nothing. A command also refuses without that local branch or a valid file at its head, and when `roles` of the
working tree gives the role another file.

A run of the orchestrator stops at a proposed decline, since the orchestrator knows no grants. An extension goes on
from that stop in three steps: the deciding role logs its reasons on the unit, `decide` records its decision, and
`npx agentrite orchestrate <unit> --resume` resumes the run. A `--prompt` of that resume, where one is given, says
that the decision is in the record, and does not give it as the human's.

## What to build on

Build on these:

* The forms of [CONTRACTS.md](CONTRACTS.md)
* The commands of [COMMANDS.md](COMMANDS.md), with `npx agentrite units --json`, `npx agentrite runs --json` and the
  exit statuses

Whatever else the package holds, its modules among it, may change in any release.

## When the kit adds a command

A later release of the kit may add a command of a name an extension has. That puts the extension at fault until its
command is renamed. The kit's command runs.
