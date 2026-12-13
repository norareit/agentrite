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

## What an extension never does

* Change or contradict a rule of `process.md` or of the project's standards
* Add or change a status or a kind of a unit
* Change the form of a record, or of any other entry of [CONTRACTS.md](CONTRACTS.md)
* Change what the change check accepts
* Take the name of a command of the kit

An extension writes a file of the kit's forms only by the kit's commands, or in the form `CONTRACTS.md` gives. It keeps
every other file it writes in a project in a directory of its own, outside `changes/`, `.agentrite/`, `.reviews/`,
`.orchestrator/` and the wrapper directories of the harnesses.

The kit enforces of these only the rules on names. The rest binds whoever writes the extension.

## The manifest

The file `agentrite-extension.json` at the root of the package names what the extension adds:

```json
{
  "commands": { "epic": "commands/epic.mjs" }
}
```

It holds a JSON object. `commands`, which may be left out, is an object from the name of a command to the path of a
file of the package:

* A name is one or more words of the lowercase letters `a` to `z`, joined by single hyphens
* A path is relative to the package's root, does not lead outside the package as it is written, and names a regular
  file, symbolic links followed

A key the kit does not know is ignored.

The `package.json` of the package names the kit under `peerDependencies`, so that npm refuses an install with a kit the
extension is not made for. The kit checks that the peer is named, and not that its range admits the installed kit:

```json
{
  "peerDependencies": { "agentrite": "^10.0.0" }
}
```

The extensions of a project are valid together or not at all. One is at fault when its package is not installed, its
`package.json` does not name `agentrite` under `peerDependencies`, its manifest is missing, is not of this form or names
a path that does not hold, or one of its commands has the name of a command of the kit or of another extension of the
project. A command of an extension and `refresh` then refuse, naming the first one at fault and what must be there.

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

A role that an extension ships is an extra role, and follows "Adding a role" in [SETUP.md](SETUP.md#adding-a-role). The
kit takes no role from a manifest: a project names the role's file in `roles` of its `agentrite.json`, by a path under
`node_modules/<name>/`. Give in the extension's own documentation the lines a project adds to `roles`, such as:

```json
    "epic-writer": "node_modules/@example/epics/roles/epic-writer.md"
```

A project that wants a file of its own for the role points the line at it.

## What to build on

Build on these:

* The forms of [CONTRACTS.md](CONTRACTS.md)
* The commands of [COMMANDS.md](COMMANDS.md), with `npx agentrite units --json`, `npx agentrite runs --json` and the
  exit statuses

Whatever else the package holds, its modules among it, may change in any release.

## When the kit adds a command

A later release of the kit may add a command of a name an extension has. That puts the extension at fault until its
command is renamed. The kit's command runs.
