# 0166 Extensions of the kit

## Approach

### The key `extensions`

`scripts/agentrite-settings.mjs` gets `extensions` as the tenth of `KEYS`, after `roles`, so that it is required, judged
after the nine, and named by `MUST_HOLD_OBJECT`. `checkKey` words the fault as for every key, with this `must`:

```text
an object from the name of the npm package of each extension to an object.
A project without an extension adds "extensions": {}
```

A `parseExtensions`, beside `parseRoles` and called after it, judges each name and value in the order of the file, with
these two messages, each after `agentrite.json: `. They are broken here and are one line each, as the `must` is:

```text
extensions holds <name as JSON>, which is not the name of an npm package. It must be of the form name or
@scope/name, in lowercase letters, digits, dots, underscores and hyphens, each part opening with a letter or a digit

extensions[<name as JSON>] is <value as JSON>. It must hold an object, as {}
```

`Settings.extensions` is the object as the file holds it, so that a later unit finds what stands beside a name, and no
code of this unit reads a value. `settingsText` writes it with `JSON.stringify` on one line between `roles` and
`wrapWidth`, which gives `"extensions": {},`. `settingsToWrite` of `scripts/agentrite.mjs` takes it from the template.
`parseStart` and `parseWrapWidth` do not change, so a start that cuts no branch and `wrap` do not judge the key.

The module exports `isProjectPath` and `ROLE_NAME_FORM`, whose JSDoc then says that a manifest is judged by them too. It
gets no new import, because the sandbox's wrapper runs it and tests copy it with the modules it imports today.

### Reading the extensions

A new module, `scripts/agentrite-extensions.mjs`, finds and judges them and starts nothing:

* `MANIFEST_FILE`, `agentrite-extension.json`
* `parseManifest(text)`: the commands of a manifest as a list of `{ name, path }` in the order of the file, empty
  without `commands`. It touches no file, and throws what is wrong and what must be there for a text that is not JSON, a
  value that is no object, a `commands` that is no object, a name not of `ROLE_NAME_FORM` and a path for which
  `isProjectPath` is false
* `readExtensions(root, names, kitCommands)`: the commands of all the extensions, each `{ name, extension, file }` with
  `file` absolute, or a throw for the first extension at fault. The names of the kit's commands are an argument, since
  the module cannot import the entry point

`readExtensions` reads every extension first and judges afterwards, because the first at fault in the order of
`extensions` may be one whose command clashes with that of a later one (R4, R5). Reading one gives
`{ name, names, commands, fault }`. `names` are the names of the commands of its manifest that are of the form, kept
also when a path or another entry is at fault, so that a clash is seen. A path is looked up as it is written, without
normalizing it, and Node.js is given the file that lookup found. `fault` is the first that holds of:

1. `node_modules/<name>` is no directory, symbolic links followed
2. its `package.json` cannot be read, is not a JSON object, or has no own key `agentrite` in an object
   `peerDependencies`
3. its manifest cannot be read, or `parseManifest` throws
4. a path of its manifest names no regular file, by `isRegularFile`

Then, in the order of `extensions`, each is refused for its `fault`, else for a command in `kitCommands`, else for a
command that another extension has. Each message opens with the package's name and gives what is wrong and what must be
there. The one for a package that is not installed ends with
`Run: npm install, or npm install --save-dev <name> where package.json does not name it`. The one for a name held twice
names both packages, whichever is first. Names are compared as own keys or in a list, never by a lookup that finds
`constructor` on an object's prototype.

### Finding and starting a command

In `scripts/agentrite.mjs`, the entry point asks `extensionCommand(root, word)` before `parseArgs`. It returns
`undefined`, and the flow is then today's, for no word, a word not of `ROLE_NAME_FORM`, a word that is an own key of
`COMMANDS`, and a root where nothing is at `agentrite.json`, by `exists`. Otherwise it reads the settings with
`readSettings`, gives `Object.keys` of `extensions` and of `COMMANDS` to `readExtensions`, and returns the command of
that name or `undefined`. What it throws is printed as every refusal is, with status 1. With `undefined`, `parseArgs`
refuses the word with the usage and status 2. `parseArgs` does not change, and neither does the usage.

`runExtensionCommand({ name, file }, args)` starts `process.execPath` with `[file, ...args]` by `spawn` with
`stdio: 'inherit'` and neither `cwd` nor `env`, so that both are the command's own. It resolves to the child's status,
and for one that a signal ended prints `agentrite: the command <name> was ended by the signal <signal>` and resolves
to 1. A child that cannot be started rejects, which ends in status 1.

It is `spawn` and not the `spawnSync` of `run`, since R8 holds for Ctrl-C too. With `spawnSync` the terminal's `SIGINT`
ends the kit's command at once, so the status of an extension that handles the signal is lost and the line is not
printed. While the child runs, the kit therefore listens to three signals, registered before the `spawn`:

* `SIGINT`: it does nothing and waits. The terminal sends it to the child as well, and passing it on would give the
  child two
* `SIGTERM` and `SIGHUP`: passed on to the child, which would otherwise outlive the kit's command when only that was
  signalled

`refresh` calls `readExtensions` directly after `readSettings`, before the templates and the roles are read and in a
sandbox-only project too, and uses nothing of what it returns. No other command calls it (R6).

### Roles, and what does not change

R11 needs no code: a path under `node_modules/<name>/` in `roles` is taken today. Tests hold it. Nothing under
`container/` changes, and no code reads the clone of a unit run for an extension (R14). BTR1, BTR3 and BTR4 are not
decided and are not built.

### Found by trying the key in a copy of the tree

With the key in `KEYS`, the template and the root's `agentrite.json`, only `tests/agentrite-settings.test.mjs` and one
test of `tests/agentrite-config.test.mjs` failed. Every other suite takes its settings from the template or from
`kitSettingsText`, or writes a file that only a start or `wrap` reads.

## Files

- `scripts/agentrite-settings.mjs`: the key, `parseExtensions`, `settingsText`, the type `Settings`, the two exports
- `scripts/agentrite-extensions.mjs`: new, as above
- `scripts/agentrite.mjs`: `settingsToWrite`, `refresh`, `extensionCommand`, `runExtensionCommand`, the entry point
- `templates/project/agentrite.json`: `"extensions": {}` between `roles` and `wrapWidth`
- `agentrite.json`: `"extensions": {}` after `roles`. "The kit's own copy of the kit" of `CONTRIBUTING.md` has a unit
  add a required key to the root's file, and the installed release ignores it
- `package.json`: `EXTENSIONS.md` after `CONTRACTS.md`, and `scripts/agentrite-extensions.mjs` after
  `scripts/agentrite-settings.mjs`, in `files`
- `tests/extension-fixture.mjs`: new, a helper that writes an extension into a project's `node_modules`
- `tests/agentrite-extensions.test.mjs`: new
- `tests/installed-kit.mjs`, `tests/agentrite-settings.test.mjs`, `tests/agentrite-config.test.mjs`,
  `tests/agentrite-init.test.mjs`, `tests/agentrite-refresh.test.mjs`, `tests/contracts.test.mjs`,
  `tests/package-documents.test.mjs`, `tests/document-links.test.mjs`: as the tasks say
- `EXTENSIONS.md`: new
- `CONTRACTS.md`, `COMMANDS.md`, `SETUP.md`, `README.md`, `AGENTS.md`: as the tasks say

`SANDBOX.md`, `WORKFLOWS.md`, `HARNESSES.md`, `ORCHESTRATOR.md`, `CONTRIBUTING.md`, `CHANGELOG.md`, `diagrams/`, the
role files, `process.md` and `standards.md` do not change.

## Tasks

The tests, before the code:

- [x] In `tests/installed-kit.mjs`, take `extensions` from the template as the default of `kitSettingsText`, and let it
  take another. `KIT_SETTINGS` stays the settings that name the kit's files, since `instructionsList` is given it (R1)
- [x] Write `tests/extension-fixture.mjs` with one function that writes a package into `node_modules/<name>` of a root:
  its `package.json` with the peer dependency, its manifest and its files, each of which a test can replace or leave out
  (R17)
- [x] In `tests/agentrite-settings.test.mjs`, give `VALID`, `OBJECT_SENTENCE` and the literal texts the key, and correct
  the counts in the titles. Test the key when missing, with `"extensions": {}` in the message, and for each JSON type
  that is no object; the names `epics`, `@scope/epics` and `a.b_c-1` as taken; `Epics`, `../epics`, `@scope`, `a/b`,
  `.bin` and the empty string as refused; a value that is no object as refused; and an object with keys in it as taken
  and given as written. Test that `parseStart` and `parseWrapWidth` take a file without the key, and that the module run
  by itself prints the branch of a project that names an extension that is not installed (R1, R6)
- [x] In `tests/agentrite-config.test.mjs` and `tests/agentrite-init.test.mjs`, test that `config` and `init`, with and
  without `--sandbox-only`, write `"extensions": {}` after `roles`, and that `init` in a project whose file lacks the
  key refuses and writes nothing. Correct the literal ending of `roles` in the test of the default file (R1)
- [x] In the new `tests/agentrite-extensions.test.mjs`, test `parseManifest`: the example of R3, no `commands`, an
  unknown key ignored, a text that is not JSON, a value and a `commands` that are no object, the names `Epic`, `epic-`,
  `epic1` and the empty one, and a path that is no string, empty, absolute or leads outside as written, with one that
  goes up and back inside taken (R3)
- [x] In the same file, test `readExtensions`: a scoped name, a package and a command's file that are symbolic links;
  each fault of R4 alone, with the package, what is wrong and what must be there in its message, the `npm install` for a
  package not installed, and a path that names a directory or nothing; a command with the name of a command of the kit;
  a command of two extensions, with both packages named; and the order: of two at fault the first is named, and a first
  one that clashes with a third is named before a second that is not installed (R2, R4, R5)
- [x] In the same file, run the command in a project and test that it hands on the arguments as given, `--help`, `--`,
  an empty one and one with a space among them, its directory, a variable of the environment and its standard input;
  that standard output and standard error hold what the extension printed and nothing else; that a command named
  `constructor` is run; and that the statuses 0, 2 and 7 are passed on (R7, R8)
- [x] In the same file, test signals: a command that ends itself by `SIGTERM` gives the one line and status 1; in a
  process group of its own that is sent `SIGINT`, a command that handles it and exits 3 gives 3 and no line; and
  `SIGTERM` sent to the kit's process alone ends the extension's command too. Wait for a line the extension prints
  before sending. Do the same for `SIGHUP`, and test that a command that handles a signal passed on gives its status
  (R8)
- [x] In the same file, test what runs no extension: the name of a command of the kit runs the kit's, also when an
  extension has it; an unknown word gives the usage and status 2 with `extensions` `{}`, with a sound extension and with
  no `agentrite.json`; `--help`, `Epic` and no word give what they give today in a project whose `agentrite.json` is not
  JSON, where `epic` gives status 1; a package in `node_modules` that `extensions` does not name is not run and its
  faulty manifest is not mentioned; and an extension at fault refuses a sound one's command, which then leaves no trace
  of having run (R2, R5, R9, R10)
- [x] In the same file, test that the command run in a subdirectory of the project without an `agentrite.json` gives the
  usage and status 2, and that a package installed only in the `node_modules` of a directory above the project is not
  installed (R2, R14)
- [x] In the same file, test that with an extension at fault each other command prints and exits as it does with
  `extensions` `{}`: `config`, `init`, `roles`, `units`, `runs`, `wrap --check`, `log`, `approve`, and the change check
  in full, and `run`, `orchestrate`, `cancel` and `complete` up to their refusal of a unit that does not exist, which
  follows the reading of the settings. Compare what `log` and `approve` print apart from the commit's hash (R6)
- [x] In the same file, test that a role file of an extension that `roles` names by its path under `node_modules/` is
  listed by `roles --json`, gets its wrapper and its line of the list from `refresh`, and is taken by `log --role`, and
  that a manifest with a key `roles` adds no role (R11)
- [x] In `tests/agentrite-refresh.test.mjs`, test that `refresh` refuses an extension at fault with status 1 and leaves
  every file of the project as it was, in a project with the process and in a sandbox-only one, and that with a sound
  extension it prints and writes what it does without one (R5, R6)
- [x] In `tests/contracts.test.mjs`, add the test of `C33`: `parseManifest` takes the example under "The manifest" of
  `EXTENSIONS.md`, and a command of an extension made for the test gets its arguments and its directory, and its status
  is passed on. Import `scripts/agentrite-extensions.mjs` inside the body of the test, so that the tests of the other
  contracts still run at the commit of the tests (R17)
- [x] In `tests/package-documents.test.mjs`, add `EXTENSIONS.md` to the documents the package ships and both new files
  to the expected `files`. In `tests/document-links.test.mjs`, add `EXTENSIONS.md` to `DOCUMENTS` (R15)

The code, with the documents its tests read:

- [x] Add the key to `scripts/agentrite-settings.mjs`, to `settingsToWrite`, to `templates/project/agentrite.json` and
  to the root's `agentrite.json` (R1)
- [x] Write `scripts/agentrite-extensions.mjs` and add it to `files` of `package.json` (R2, R3, R4, R5)
- [x] Judge the extensions in `refresh` before anything is written, and say so in its JSDoc (R5, R6)
- [x] Write `extensionCommand` and `runExtensionCommand` and call them in the entry point of `scripts/agentrite.mjs`
  (R7, R8, R9, R10, R14)
- [x] Write `EXTENSIONS.md` with what R15 lists, under these headings: "Naming an extension", "What an extension may
  add", "What an extension never does", "The manifest", "How a command is started", "A role of an extension", "What to
  build on" and "When the kit adds a command". "The manifest" holds the example of R3 and, as a second block, the
  `peerDependencies` of a `package.json`. "How a command is started" says what the approach above does with `SIGINT`,
  `SIGTERM` and `SIGHUP`. Link only to headings that exist at this commit. Add the document to `files` of `package.json`
  (R15)
- [x] Add `C33`, "The manifest of an extension and the start of its command", to `CONTRACTS.md` under the headings of
  every entry. Its form is R3, the peer dependency, and the start and the status of R7 and R8. It is written by whoever
  writes an extension and by the kit, relied on by the kit and by the extension, stated at `EXTENSIONS.md` and
  `scripts/agentrite-extensions.mjs`, and binds no role (R17)
- [x] In `COMMANDS.md`, add the section "A command of an extension" after "agentrite runs", with the block
  `npx agentrite <command> [<argument>...]` and R7 to R10, and its row at the same place of the table, whose second
  column is 60 characters at most. Add it to the commands of "Exit statuses" that pass on a program's status: the status
  is the extension's once it started, and 1 for one a signal ended. In "agentrite refresh" say what it judges, when, and
  that it writes nothing and exits 1 at a fault, in a sandbox-only project too. In "agentrite init" and "agentrite
  config" name `extensions` as `{}` among what is written. Link here too only to headings that exist at this commit
  (R16)

The other documents:

- [x] In `SETUP.md`, "The project's settings": eleven keys of which the first ten are required, the row of `extensions`,
  the key in the default file, a point on its form that links to `EXTENSIONS.md`, `refresh` in what to run after
  changing it, and a command of an extension among what reads the file (R16)
- [x] In `SETUP.md`, add "Installing an extension" after "Adding a role": `npm install --save-dev <package>`, its name
  in `extensions`, the lines of `roles` its documentation gives, `npx agentrite refresh`, the commit, and what taking an
  extension out asks, the lines of `roles` among it, with a link to `EXTENSIONS.md`. In "Adding a role" say that the
  file of a role from a package is installed with the package and not committed. In "Updating a project to a newer kit"
  add the paragraph for a file that lacks `extensions`, in the form of the one for `process`, with the line
  `"extensions": {},` after `roles` (R1, R16)
- [x] In `README.md`, add `EXTENSIONS.md` to "The documents" and to "What is here". In `AGENTS.md`, add its row to the
  table of the documents, with the question "How do I write an extension, and what may it do?" (R16)
- [x] Bring the line numbers in `CONTRACTS.md` up to date in every entry that cites `SETUP.md` or
  `scripts/agentrite.mjs`, whose lines this unit moves: C3, C14, C21, C22, C23 and C25. Change no other text of them
  (R17)

## Fixes of the first review

- [x] Write the new tests and the code as the standards ask: the shared predicate for a JSON object,
  the name `testContext`, lines of at most 120 characters, the layout of the test of `refresh` (C1, C2, C3, C5, C6)
- [x] Tests, before the fixes: a path of a manifest is checked and run as it is written, with symbolic links followed,
  and a command of an extension with another faulty entry still clashes (S2, S4)
- [x] Tests that pin what holds: a failed start of a command, a command of the kit's own name in a project, the
  statuses of the comparison of the other commands, and the status through the kit's executable under `SIGINT` (C6, C7,
  P2, S1)
- [x] Check a command's path with symbolic links followed and give Node.js the file that lookup found. Keep the names
  of a manifest's commands when one of its entries is at fault (S2, S4)
- [x] Bring `COMMANDS.md`, `EXTENSIONS.md` and `SETUP.md` up to date, and the message of a path that does not hold
  (S1, C4, C8, C9)

## Verification

- [x] `npm test` passes, with no failure and no test newly skipped
- [x] `npm run kit -- refresh` at the root prints `up to date` for every file and changes none, and
  `npx agentrite refresh` does not refuse the root's `agentrite.json`
- [x] In a scratch project made with `npm pack` and `npm install` of the tarball, with a small extension linked into it,
  the extension's command runs by `npx agentrite <command>` and passes its status on
- [x] `git grep -l EXTENSIONS.md` names no file under `roles/`, `extra-roles/` or `templates/`, and neither `process.md`
  nor `standards.md`
- [x] `git diff --stat master` names nothing under `container/`, and none of the files that "Files" says do not change
- [x] `npx agentrite wrap --check` passes, and `npm run check-changes` passes once everything is committed

## Commit Points

- [x] The tests. At `e0fcb252` the failures were of tests added or changed for the unit and of the test of
  `tests/sandbox-git-environment.test.mjs` that runs the tests of `init` and `refresh` again.
  `tests/agentrite-extensions.test.mjs` failed as a whole at its import, and `record.md` says what the later runs of its
  tests showed
- [x] The code with `EXTENSIONS.md`, `CONTRACTS.md`, `COMMANDS.md`, the template, the root's `agentrite.json` and
  `package.json`. The whole suite passes
- [x] `SETUP.md`, `README.md`, `AGENTS.md` and the line numbers of `CONTRACTS.md`
