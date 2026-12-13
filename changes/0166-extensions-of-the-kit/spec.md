# 0166 Extensions of the kit

## Context

The kit is to stop growing. Larger things, first a system of epics and a queue across projects, become npm packages of
their own that build on the kit. For that the kit gets extensions as a general feature, made for no one extension: a
project names the packages that extend the kit, and each adds commands under `npx agentrite` and brings role files
that the project names in `roles` as it names a role of its own.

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
  that may hold `commands`, an object from the name of a command to the path of a file of the package: relative to the
  package's root, not leading outside the package as the path is written, and naming a regular file, symbolic links
  followed. A name is of the form of the name of a role of the project's own. A key the kit does not know is ignored.
  As:

  ```json
  {
    "commands": { "epic": "commands/epic.mjs" }
  }
  ```

- R4: The extensions of a project are valid together or not at all. An extension is at fault when:
    - its package is not installed
    - the `package.json` of its package does not name `agentrite` under `peerDependencies`
    - its manifest is missing, is not of the form of R3, or names a path that does not hold
    - one of its commands has the name of a command of the kit, or of a command of another extension of the project
- R5: A command that reads the extensions refuses at the first extension at fault, in the order of `extensions`. Its
  message names the package, what is wrong and what must be there, both packages for a name held twice, and for a
  package that is not installed the `npm install` that installs it. It writes nothing, starts
  nothing and exits 1
- R6: The commands that read the extensions are a command that is not the kit's, as R7 gives, and `refresh`, which
  judges them in every project before it writes anything. No other command reads a package or a manifest: `init`,
  `config`, `roles`, `run`, `orchestrate`, `approve`, `cancel`, `complete`, `log`, `units`, `runs`, `wrap`, the change
  check, the hooks and `./sandbox.sh` do what they did before, also with an extension at fault

Commands:

- R7: `npx agentrite <command> [<argument>...]`, for a command that the kit does not have and that an extension of the
  project provides, runs the file the manifest gives for it with the Node.js the kit runs on, with the arguments after
  the command's name as they were given, in the directory, the environment and on the standard input, output and error
  the kit's command was started with. The kit reads none of the arguments and prints nothing of its own, but for the
  line of R8
- R8: It exits with the status the extension's command exited with. For one that a signal ended it prints one line on
  standard error that names the command and the signal, and exits 1
- R9: A name that a command of the kit has runs the kit's command, whatever the extensions hold
- R10: A command that neither the kit nor an extension has is refused as an unknown command is today, with the usage
  and status 2, also in a project with no `agentrite.json`. `agentrite.json` is read for a first word only when the
  word is of the form of a command's name and is no command of the kit: any other word, as `--help`, is answered as
  today, whatever the file holds. In a project whose `agentrite.json` is not valid, a word that is so read is refused
  as every command that reads the file refuses, with status 1

Roles:

- R11: A role file of an extension is a role of the project when `roles` of `agentrite.json` names it, with a path
  under `node_modules/<name>/`, as it names any role of the project's own, and is then treated as one by every
  command. The kit takes no role from a manifest: naming a package in `extensions` adds no role, and a role file that
  `roles` does not name is no role

R12 and R13 were removed in the revision after the first spec review, with the roles that a manifest gave.

Where an extension is read:

- R14: A command reads `extensions` only in the `agentrite.json` of the directory it is run in, and a package only
  under the `node_modules` of that directory. Nothing of the kit that runs on the host reads the `agentrite.json`, a
  manifest or a package of the clone of a unit run in order to find or run an extension

The documents:

- R15: `EXTENSIONS.md` is a document at the root of the repository and of the package, written for a human who writes
  an extension. No instruction file and no wrapper names it as something to read. It holds:
    - how a project names an extension and what it runs afterwards
    - what an extension may add: commands, and role files that a project names in `roles`
    - what an extension never does: change or contradict a rule of `process.md` or of the project's standards, add or
      change a status or a kind, change the form of a record or of any other entry of `CONTRACTS.md`, change what the
      change check accepts, or take the name of a command of the kit. It writes a file of
      the kit's forms only by the kit's commands or in the form `CONTRACTS.md` gives, and keeps every other file it
      writes in a project in a directory of its own, outside `changes/`, `.agentrite/`, `.reviews/`, `.orchestrator/`
      and the wrapper directories
    - that the kit enforces of these only the rules on names, and that the rest binds whoever writes the extension
    - the manifest, with an example, and the peer dependency
    - how a command is started and what its exit status becomes, that it follows "Exit statuses" of `COMMANDS.md`,
      that it runs on the host and in the sandbox alike, and that a unit run brings back of its work only what
      "Getting the work back" of `SANDBOX.md` gives
    - that a role of an extension is an extra role and follows "Adding a role" of `SETUP.md`, and that the extension's
      own documentation gives the lines a project adds to `roles` for it
    - the surface to build on: the forms of `CONTRACTS.md`, and in `COMMANDS.md` the commands, with `units --json`,
      `runs --json` and the exit statuses named. Whatever else the package holds, its modules among it, may change in
      any release
    - that a later release of the kit may add a command of a name an extension has, which puts that extension at fault
      until its command is renamed
- R16: The other documents hold what `AGENTS.md` requires of them:
    - `COMMANDS.md` has a row and a section for a command of an extension, with R7 to R10, names it in "Exit statuses"
      among the commands that pass on a program's status, and says of `refresh` what R4 to R6 change
    - `SETUP.md` names `extensions` in "The project's settings" as a required key, with `refresh` as what to run
      after changing it, and has a short part on installing an extension, the lines of `roles` for its roles among it,
      that points to `EXTENSIONS.md`. "Adding a role" says that the file of a role from a package is installed with
      the package and not committed
    - `README.md` names `EXTENSIONS.md` in "The documents" and in "What is here", and `AGENTS.md` has its row in the
      table of the documents, with its reader's question: how do I write an extension, and what may it do?
- R17: `CONTRACTS.md` has one entry, with the next free id, for the manifest and for how the kit starts a command of an
  extension, written by whoever writes an extension and by the kit, and relied on by the kit and by the extension. Its
  test reads the example of `EXTENSIONS.md` with the kit's reader of a manifest, and runs a command of an extension made
  for the test, checking its arguments, its directory and its status

## Decisions

- **The usage the unit supports.** A developer installs an extension in a project as a dependency, names it in
  `extensions`, names the roles it brings in `roles`, and commits these. Its commands are then run from the project
  root, on the host in the developer's
  checkout and in the sandbox, by the developer, by a script or by an agent. Naming a package is trusting it as the kit
  itself is trusted: its commands run with the rights of whoever runs them, and the kit confines them in nothing. The
  sandbox confines them as it does every program
- **The threat model.** The unit keeps what a unit run brings back from selecting a program that the kit runs on the
  host. Resolution is from the directory the command is run in alone (R14), and whoever can write the `agentrite.json`
  and the `node_modules` of the developer's checkout can replace the kit itself already, so dispatch adds no way in. It
  does not defend against a named package that is hostile, against a command of the kit run on the host from inside a
  clone, which is outside the usage `SANDBOX.md` supports, or against what a commit contains: a commit of a unit's
  branch that adds an extension is run once the developer merges it and installs, and is in a diff they can read first
- **Commands run on the host and in the sandbox, and the sandbox does not change.** A unit run installs the
  dependencies of a new clone that holds a `package-lock.json` before its command, so an extension committed with its
  lock is there, as the kit itself is. A command that needs another host is admitted as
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
- **The manifest ignores a key it does not know**, as `agentrite.json` does, so a later unit can add a key, as the
  delegations an extension asks for or the roles it offers to a command that installs them, without a version of the
  manifest. An older kit then ignores the ask, which grants
  less and not more. No room beyond that is made
- **The manifest is a file of its own** and not a key of the package's `package.json`, so that its form is the kit's
  alone and has an entry of `CONTRACTS.md` to itself. The `package.json` is read for the peer dependency only
- **A command is a file run with Node.js**, not an executable: it needs no executable bit and no line that names an
  interpreter, and it runs wherever the kit does. It may start any program itself
- **The names of commands are flat**, as asked, and a clash is a fault and not a silent choice. Had the kit's command
  merely won, a release that adds a command would change what a script runs without a word. With R4 and R9 the kit's
  command runs, and every command that reads the extensions names the clash until the extension renames its own. A
  form `npx agentrite <extension> <command>` was rejected as not what was asked
- **An extension at fault stops only its commands and `refresh`** (R6). A run of a role, approving a unit or the
  change check does not wait for an extension to be put right, but for the limitation below. `refresh` judges the
  extensions because it is what a
  developer runs after a change of the settings, so a fault, a clash with a command of a new release of the kit among
  them, shows there and not first when a command is typed. The form of the key is still judged with the whole file, as
  every key is
- **The range of the peer dependency is left to npm**, which refuses an install whose peer does not fit. The kit checks
  that the peer is named and not that its range admits the installed kit: that takes a reader of semver ranges, which
  the kit has not got and which would be its first dependency. An install forced past npm's refusal, or a linked
  package, is then not checked by anything. BTR1 is the check
- **A role of an extension is named in `roles`**, on the human's decision, and is taken from no manifest. `roles`
  then holds every role the project has, by the rule the settings file was made with: what is not in the file is an
  implicit setting. Every command that reads roles, `log` with its `--role` among them, works on such a role as it
  does today, and a project that wants a file of its own for an extension's role
  points the line at it. The cost is that a developer writes the lines by hand, from the extension's documentation,
  and takes them out when the extension goes. A command of the kit that writes them is a unit of its own
- **Known limitation: a role line whose file is missing stops every command that reads the whole file, as it
  does today.** A path of `roles`
  that names no file is refused by every command that reads the whole of `agentrite.json`, also one that uses no role.
  So an
  extension that is not installed while `roles` names a role file of it stops `approve`, `log`, the change check and
  every other such command, but not `wrap` or a start of `./sandbox.sh` that cuts no branch, which judge keys of
  their own alone, as a checkout without the kit installed does for the kit's own roles, and installing the packages
  ends it.
  The settings are judged as before this unit and no path is exempt. What R6 says of an extension at fault holds for
  every other fault, and for a package that is not installed and has no line in `roles`. The message is then the one
  for a path that names no file, which names the key and the path, and the message of R5 with the `npm install` is
  seen only for a package without such a line
- **Known limitation of R8: under `npx`, Ctrl-C ends `npx` by `SIGINT`**, on the human's decision, whatever the
  extension's command exits with, so `npx` does not give the status R8 says. The kit cannot change that. R8 holds of
  the kit's command, which run as `node_modules/.bin/agentrite` gives the status
- **In a sandbox-only project** a command of an extension is run, and `refresh` judges the extensions, as in any
  project
- **Extensions are no component of the README and no way of `WORKFLOWS.md`.** The README changes by its line of the map
  and its row of "What is here", the diagrams stay, and `WORKFLOWS.md` and `HARNESSES.md` do not change
- **No instruction file changes but the row in `AGENTS.md`.** The reviewer finds the file of an extra role by
  `.agentrite/instructions.md`, which names a role of an extension as any other role of `roles`

## Non-goals

- Delegation: an extension's role approving a unit or setting it implemented, the grant in `agentrite.json`, what the
  manifest asks for and what `approve` and `complete` record. It is the second unit
- Any extension. The unit ships the mechanism, with an extension made for its tests alone
- Installing, updating or removing a package. npm does that, and the project edits `extensions` and `roles` by hand
- A command that writes an extension and the lines of its roles into `agentrite.json`, and one that takes them out. It
  is a unit of its own, after this one
- Enforcing what an extension may not do, beyond the rules on names
- An interface of the kit's modules for an extension to import. An extension runs the kit's commands
- Running a role without a unit. `run` takes a unit as before
- An extension changing the sandbox, the image, the hooks or the orchestrator's definition

## Beyond the request

1. The kit checks that the range of the peer dependency admits the installed kit, and an extension whose range does not
   is at fault. Cost: a reader of npm's ranges in the kit, or the package `semver` as the kit's first dependency, and
   its tests. Without it: npm refuses the install as it does today, and an install forced past that, or a linked
   package, runs against a kit it was not written for and fails wherever the two differ
2. No longer an item. It asked that a project replace a role of an extension by a file of its own. With R11 the project
   names the file of every role in `roles`, so it holds without a rule
3. The extensions' commands are listed: in the usage the kit prints, and by a command that lists each extension with
   its commands, with `--json`. Cost: a command, its section and its tests. Without it: a developer finds an
   extension's commands in the extension's own documentation or its manifest
4. `npx agentrite run` starts a role without a unit, for a role that works on none, as a role that writes an epic.
   Cost: a second form of `run` and of its prompt in each of the six harnesses. Without it: such a role is started in a
   session of the harness, or by the extension's own command starting the harness
