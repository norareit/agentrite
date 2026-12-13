# 0166 Extensions of the kit

## Context

The kit is to stop growing. Larger things, first a system of epics and a queue across projects, become npm packages of
their own that build on the kit. For that the kit gets extensions as a general feature, made for no one extension: a
project names the packages that extend the kit, and each adds commands under `npx agentrite` and roles that `refresh`
wires up as it does a role of the project's own.

This is the first of two units. The second, specified later, covers delegation: a role of an extension approving a unit
or setting it implemented. This unit changes no rule of `process.md` and nothing about who may approve, cancel or
complete.

## Requirements

Naming an extension:

- R1: `agentrite.json` holds a key `extensions`, required as its first nine keys are: an object from the name of an npm
  package to an object, and the empty object `{}` in a project without an extension. `init` and `config` write it as
  `{}`. A name is of the form `^(@[a-z0-9][a-z0-9._-]*/)?[a-z0-9][a-z0-9._-]*$`. A file that lacks the key, an
  `extensions` that is no object, a name of another form and a value that is no object are refused by every command
  that reads the whole file, as it refuses any other key at fault, and the message for a file that lacks the key gives
  `"extensions": {}` as what to add. The kit reads no key of an extension's object and ignores what it holds
- R2: The package of an extension is the directory `node_modules/<name>` of the project root, symbolic links followed,
  and no other. A package that `extensions` does not name is never read for a manifest and nothing of it is ever run,
  whatever its name and whatever it holds

The manifest:

- R3: The manifest of an extension is the file `agentrite-extension.json` at the root of its package, a JSON object
  that may hold `commands` and `roles`. Each is an object from a name to the path of a file of the package: relative to
  the package's root, not leading outside the package as the path is written, and naming a regular file, symbolic links
  followed. A name is of the form of the name of a role of the project's own. A key the kit does not know is ignored.
  As:

  ```json
  {
    "commands": { "epic": "commands/epic.mjs" },
    "roles": { "epic-writer": "roles/epic-writer.md" }
  }
  ```

- R4: The extensions of a project are valid together or not at all. An extension is at fault when:
    - its package is not installed
    - the `package.json` of its package does not name `agentrite` under `peerDependencies`
    - its manifest is missing, is not of the form of R3, or names a path that does not hold
    - one of its commands has the name of a command of the kit, or of a command of another extension of the project
    - one of its roles has a name that `roles` of `agentrite.json` holds, that another extension of the project gives a
      role, or that would be refused for a role of the project's own
- R5: A command that reads the extensions refuses at the first extension at fault, in the order of `extensions`. Its
  message names the package, what is wrong and what must be there, both packages or the package and `roles` for a name
  held twice, and for a package that is not installed the `npm install` that installs it. It writes nothing, starts
  nothing and exits 1
- R6: The commands that read the extensions are a command that is not the kit's, as R7 gives, and every command that
  reads the role files `roles` names, wherever it reads them: `refresh`, `init` in a project that has an
  `agentrite.json`, `roles`, `run` and `orchestrate`. No other command reads a package or a manifest: `approve`,
  `cancel`, `complete`, `log`, `units`, `runs`, `wrap`, the change check, the hooks and `./sandbox.sh` do what they did
  before, also with an extension at fault

Commands:

- R7: `npx agentrite <command> [<argument>...]`, for a command that the kit does not have and that an extension of the
  project provides, runs the file the manifest gives for it with the Node.js the kit runs on, with the arguments after
  the command's name as they were given, in the directory, the environment and on the standard input, output and error
  the kit's command was started with. The kit reads none of the arguments and prints nothing of its own
- R8: It exits with the status the extension's command exited with, and with 1 for one that a signal ended
- R9: A name that a command of the kit has runs the kit's command, whatever the extensions hold
- R10: A command that neither the kit nor an extension has is refused as an unknown command is today, with the usage
  and status 2, also in a project with no `agentrite.json`. A word that is not of the form of a command's name is never
  looked up among the extensions. In a project whose `agentrite.json` is not valid, a command that is not the kit's is
  refused as every command that reads the file refuses, with status 1

Roles:

- R11: The roles of a project are those `roles` names and then those of its extensions, in the order of `extensions`
  and within an extension in the order of its manifest. The path of an extension's role, from the project root, is
  `node_modules/<name>/` and then the path its manifest gives. Every command that reads the roles of the project treats
  a role of an extension as it does a role of the project's own:
    - `refresh`, and `init` in a project that has an `agentrite.json`, write its wrappers for each harness of
      `harnesses`, with the description of its file and a body that names its path, and keep a pinned model
    - `.agentrite/instructions.md` names it with its path, after the roles of `roles`
    - `roles` lists it, in the text and in the JSON document, whose `path` is that path
    - `run` starts a harness as it
    - a step of the orchestrator's definition may name it, and its `parallelizable` holds for a group
- R12: A role file of an extension without the front matter of a role file is refused as one of the project's own is
- R13: `refresh` removes the wrappers of a role that neither `roles` nor an extension names any more, as it removes
  those of a role taken out of `roles` today

Where an extension is read:

- R14: A command reads `extensions` only in the `agentrite.json` of the directory it is run in, and a package only
  under the `node_modules` of that directory. Nothing of the kit that runs on the host reads the `agentrite.json`, a
  manifest or a package of the clone of a unit run in order to find or run an extension

The documents:

- R15: `EXTENSIONS.md` is a document at the root of the repository and of the package, written for a human who writes
  an extension. No instruction file and no wrapper names it as something to read. It holds:
    - how a project names an extension and what it runs afterwards
    - what an extension may add: commands and roles
    - what an extension never does: change or contradict a rule of `process.md` or of the project's standards, add or
      change a status or a kind, change the form of a record or of any other entry of `CONTRACTS.md`, change what the
      change check accepts, or take the name of a command of the kit or of a role the project has. It writes a file of
      the kit's forms only by the kit's commands or in the form `CONTRACTS.md` gives, and keeps every other file it
      writes in a project in a directory of its own, outside `changes/`, `.agentrite/`, `.reviews/`, `.orchestrator/`
      and the wrapper directories
    - that the kit enforces of these only the rules on names, and that the rest binds whoever writes the extension
    - the manifest, with an example, and the peer dependency
    - how a command is started and what its exit status becomes, that it follows "Exit statuses" of `COMMANDS.md`,
      that it runs on the host and in the sandbox alike, and that a unit run brings back of its work only what
      "Getting the work back" of `SANDBOX.md` gives
    - that a role of an extension is an extra role and follows "Adding a role" of `SETUP.md`
    - the surface to build on: the forms of `CONTRACTS.md`, and in `COMMANDS.md` the commands, with `units --json`,
      `runs --json` and the exit statuses named. Whatever else the package holds, its modules among it, may change in
      any release
    - that a later release of the kit may add a command of a name an extension has, which puts that extension at fault
      until its command is renamed
- R16: The other documents hold what `AGENTS.md` requires of them:
    - `COMMANDS.md` has a row and a section for a command of an extension, with R7 to R10, names it in "Exit statuses"
      among the commands that pass on a program's status, and says of `refresh`, `init`, `roles`, `run` and
      `orchestrate` what R4 to R6 and R11 to R13 change
    - `SETUP.md` names `extensions` in "The project's settings" as a required key, with what to run after changing
      it, and has a short part on installing an extension that points to `EXTENSIONS.md`
    - `ORCHESTRATOR.md` says that a step may name a role of an extension
    - `README.md` names `EXTENSIONS.md` in "The documents" and in "What is here", and `AGENTS.md` has its row in the
      table of the documents, with its reader's question: how do I write an extension, and what may it do?
- R17: `CONTRACTS.md` has one entry, with the next free id, for the manifest and for how the kit starts a command of an
  extension, written by whoever writes an extension and by the kit, and relied on by the kit and by the extension. Its
  test reads the example of `EXTENSIONS.md` with the kit's reader of a manifest, and runs a command of an extension made
  for the test, checking its arguments, its directory and its status. The entries that say where a role's name and path
  come from say so of a role of an extension too

## Decisions

- **The usage the unit supports.** A developer installs an extension in a project as a dependency, names it in
  `extensions` and commits both. Its commands are then run from the project root, on the host in the developer's
  checkout and in the sandbox, by the developer, by a script or by an agent. Naming a package is trusting it as the kit
  itself is trusted: its commands run with the rights of whoever runs them, and the kit confines them in nothing. The
  sandbox confines them as it does every program
- **The threat model.** The unit keeps what a unit run brings back from selecting a program that the kit runs on the
  host. Resolution is from the directory the command is run in alone (R14), and whoever can write the `agentrite.json`
  and the `node_modules` of the developer's checkout can replace the kit itself already, so dispatch adds no way in. It
  does not defend against a named package that is hostile, against a command of the kit run on the host from inside a
  clone, which is outside the usage `SANDBOX.md` supports, or against what a commit contains: a commit of a unit's
  branch that adds an extension is run once the developer merges it and installs, and is in a diff they can read first
- **Commands run on the host and in the sandbox, and the sandbox does not change.** A unit run installs the clone's
  dependencies before its command, so a committed extension is there. A command that needs another host is admitted as
  "Reaching more hosts" says. Nothing is added to what a unit run brings back, so an extension's files reach the host
  as commits. `SANDBOX.md` does not change: a developer does nothing new with the sandbox for an extension
- **`extensions` is required**, on the human's decision, by the rule the settings file was made with: a key with a
  default when it is missing is an implicit setting, and since a key the kit does not know is ignored, a misspelled
  key shows only as the missing one. A project set up before the unit is refused by every command that reads the whole
  file until it adds `"extensions": {}`, which the message gives. That breaks such a project at the update, so the
  release that ships the unit is a major one. That `wrapWidth` may be left out is an exception this unit does not
  follow, and making it required is a task of its own
- **`extensions` is an object and not a list**, so that the second unit can put a grant beside an extension's name
  without changing the form. It costs a pair of braces. A list of names was rejected for that reason
- **The manifest ignores a key it does not know**, as `agentrite.json` does, so the second unit can add the
  delegations an extension asks for without a version of the manifest. An older kit then ignores the ask, which grants
  less and not more. No room beyond that is made
- **The manifest is a file of its own** and not a key of the package's `package.json`, so that its form is the kit's
  alone and has an entry of `CONTRACTS.md` to itself. The `package.json` is read for the peer dependency only
- **A command is a file run with Node.js**, not an executable: it needs no executable bit and no line that names an
  interpreter, and it runs wherever the kit does. It may start any program itself
- **The names of commands are flat**, as asked, and a clash is a fault and not a silent choice. Had the kit's command
  merely won, a release that adds a command would change what a script runs without a word. With R4 and R9 the kit's
  command runs, and every command that reads the extensions names the clash until the extension renames its own. A
  form `npx agentrite <extension> <command>` was rejected as not what was asked
- **An extension at fault stops only what uses extensions** (R6). Approving a unit or running the change check does not
  wait for a package to be installed. The form of the key is still judged with the whole file, as every key is
- **The range of the peer dependency is left to npm**, which refuses an install whose peer does not fit. The kit checks
  that the peer is named and not that its range admits the installed kit: that takes a reader of semver ranges, which
  the kit has not got and which would be its first dependency. An install forced past npm's refusal, or a linked
  package, is then not checked by anything. BTR1 is the check
- **A role of an extension is a role of the project in every command**, `run` and the orchestrator among them. One set
  of roles costs less than a set that some commands leave out, and an extension that runs its roles without a session
  does so with `run`
- **A role of an extension never replaces one that `roles` names**: the clash is refused, so an extension cannot take
  the place of one of the four, and a project sees at once that a name is held twice. BTR2 would let the project's file
  win instead
- **In a sandbox-only project** `refresh` and `init` read no role file and so no extension, and a command of an
  extension is run as in any project
- **Extensions are no component of the README and no way of `WORKFLOWS.md`.** The README changes by its line of the map
  and its row of "What is here", the diagrams stay, and `WORKFLOWS.md` and `HARNESSES.md` do not change
- **No instruction file changes but the row in `AGENTS.md`.** The reviewer finds the file of an extra role by
  `.agentrite/instructions.md`, which names a role of an extension as any other

## Non-goals

- Delegation: an extension's role approving a unit or setting it implemented, the grant in `agentrite.json`, what the
  manifest asks for and what `approve` and `complete` record. It is the second unit
- Any extension. The unit ships the mechanism, with an extension made for its tests alone
- Installing, updating or removing a package. npm does that, and the project edits `extensions` by hand
- Enforcing what an extension may not do, beyond the rules on names
- An interface of the kit's modules for an extension to import. An extension runs the kit's commands
- Running a role without a unit. `run` takes a unit as before
- An extension changing the sandbox, the image, the hooks or the orchestrator's definition

## Beyond the request

1. The kit checks that the range of the peer dependency admits the installed kit, and an extension whose range does not
   is at fault. Cost: a reader of npm's ranges in the kit, or the package `semver` as the kit's first dependency, and
   its tests. Without it: npm refuses the install as it does today, and an install forced past that, or a linked
   package, runs against a kit it was not written for and fails wherever the two differ
2. A project replaces a role of an extension by naming the role in `roles` with a file of its own, which then wins, as
   it replaces a role of the kit. Cost: the rule in place of the refusal of R4, a notice in `refresh` and the text in
   `SETUP.md`. Without it: a project that wants another file for an extension's role cannot have one, short of a copy
   of the extension
3. The extensions' commands are listed: in the usage the kit prints, and by a command that lists each extension with
   its commands and roles, with `--json`. Cost: a command, its section and its tests. Without it: a developer finds an
   extension's commands in the extension's own documentation or its manifest
4. `npx agentrite run` starts a role without a unit, for a role that works on none, as a role that writes an epic.
   Cost: a second form of `run` and of its prompt in each of the six harnesses. Without it: such a role is started in a
   session of the harness, or by the extension's own command starting the harness
