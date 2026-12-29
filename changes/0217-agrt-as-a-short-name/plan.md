# The command agrt, short for agentrite

## Approach

`bin` of `package.json` gets a second name for the same file. The pointer `agrt` is made in the shape of
`pointers/agentrite-roles`: a `package.json`, a `README.md` and an executable `pointer.mjs` that prints one message to
stderr and exits 1. The rest is documents and tests.

### Points that are easy to get wrong

* **`agentrite` stays the first key of `bin`.** Where the kit is not installed, `npx agentrite` fetches the package and
  picks a command from its `bin`. All names of one file count as aliases there, and the first is taken (R2)
* **`package-lock.json` holds the `bin` of the root package too**, in `packages[""]`, and gets the same line. The entry
  `node_modules/agentrite` is the installed release and stays as it is. `npm install --package-lock-only --offline
  --ignore-scripts` changes the one line alone, as tried with npm 11.21.3
* **The tests read a pointer's files inside each test.** `tests/pointers.test.mjs` reads them at its top level now, and
  a read of the missing `pointers/agrt` there would fail the tests of `agentrite-roles` too at the commit of the tests
* **Nothing else speaks of `agrt`.** The help texts, the messages, the instruction files, `README.md` and the other
  documents keep `npx agentrite`, as the first decision of the spec says. `CHANGELOG.md` is written at the release

## Files

- `package.json`, `package-lock.json`: the second command
- `pointers/agrt/package.json`, `pointers/agrt/pointer.mjs`, `pointers/agrt/README.md`: new
- `tests/package-documents.test.mjs`: the assertion on `bin`
- `tests/package-install.test.mjs`: new, the packed kit and pointer installed by npm and run by npx
- `tests/agentrite-roles.test.mjs`: the two tests that took the package to have one command
- `tests/pointers.test.mjs`: the new pointer, and what holds for both pointers
- `SETUP.md`, `COMMANDS.md`, `RELEASING.md`, `CONTRIBUTING.md`: as R6, R7 and R8 say

## Tasks

Tests, before the code:

- [x] In `tests/package-documents.test.mjs`, have the test "package.json keeps the one command and the files the package
  holds" expect `bin` to be `agentrite` and `agrt`, both `scripts/agentrite.mjs`, with `agentrite` the first key, and
  name the two commands in its title. Assert there that `packages[""].bin` of `package-lock.json` equals it (R1, R2, R9)
- [x] In `tests/package-install.test.mjs`, pack the kit and the pointer `agrt`, install each into a new project with
  `npm install --offline` and run it with `npx --offline`: with the kit, `agrt` and `agentrite` give the same status,
  stdout and stderr for `roles --json`, which succeeds, and for no argument and an unknown command, which are refused.
  Without the kit, the pointer answers `agrt units --open` (R1, R2, R4, R9). The npm of these tests has user settings
  of its own that ask for JSON and starts no update check, which a test asserts, so that none reaches the registry
- [x] In `tests/pointers.test.mjs`, make what holds for both pointers one set of tests that goes over a list of the two:
      the name, the one command of that name with the file `pointer.mjs`, `files` as `['pointer.mjs']`, no
      `dependencies`, `scripts` or `private`, exit status 1 with an empty stdout, `npm install --save-dev agentrite` and
      the README's address in the message and in the README. Every assertion on `agentrite-roles` that is there now
      stays, and passes (R3, R9)
- [x] There, test the pointer `agrt` alone: version `1.0.0`; the message and the README, read with their line breaks as
      spaces, say each of the four points of R4; the README says that the package holds the name and installs nothing
      useful; and the output and the status are the same with no argument and with `units --open` (R3, R4, R5, R9)

- [x] In `tests/agentrite-roles.test.mjs`, have the test of the one command assert that the package has no command
  `agentrite-roles`, the exact `bin` being asserted in `tests/package-documents.test.mjs`, and have the test of the
  shebangs under `scripts/` take each file of `bin` once (R1)

The code:

- [x] Add `"agrt": "scripts/agentrite.mjs"` after `agentrite` to `bin` in `package.json`, and the same line to
  `packages[""].bin` in `package-lock.json` (R1, R2)
- [x] Write `pointers/agrt/package.json` with the keys of the one of `agentrite-roles`: name `agrt`, version `1.0.0`, a
  description that says it holds the short name of the command of AgentRite, the package agentrite, `type`, `bin` and
  `files` (R3)
- [x] Write `pointers/agrt/pointer.mjs`, executable as mode `100755` in git, with a comment on when it is reached. It
  reads no argument, prints one message with `console.error` and exits 1. The message says that `agrt` is the short name
  of `agentrite`, the command of AgentRite; that it was not found here because the project has no AgentRite installed,
  or a release without the short name; to run `npx agentrite` instead where AgentRite is installed; to install it with
  `npm install --save-dev agentrite`; and that its README is at `https://github.com/norareit/agentrite` (R4)
- [x] Write `pointers/agrt/README.md`, in the order of the README of `agentrite-roles`: that the package is a pointer,
  holds the name `agrt` on the npm registry and installs nothing useful, then what the message says, then that
  `npx agrt` fetches it where no installed package has the command, prints the above and exits with an error (R5)

The documents:

- [x] `SETUP.md`, "Shell shorthands (optional)": say that in a project with the kit installed `npx agrt` is short for
  `npx agentrite`, with nothing to set up. The alias, the function and the text on them stay word for word (R6)
- [x] `COMMANDS.md`: one sentence between the opening paragraph and the table, that `npx agrt` runs every command given
  there as `npx agentrite`. No row and no section changes (R7)
- [x] `RELEASING.md`, step 5: the passage on the pointer becomes one on the two, `agentrite-roles` and `agrt`, each a
  package of its own in `pointers/<name>`. The human publishes each one whose `version` is not what
  `npm view <name> version` prints, and one the registry does not have yet, for which that command fails with `E404`.
  Give the commands for each. What the passage says now stays true of both: a changed text gets a new version, the
  publishing comes after that of the kit, no agent does it, steps 6 and 7 do not wait, and `npx <name>` in an empty
  directory prints the new text (R8)
- [x] `RELEASING.md`, end of step 4: the sentence on the pointer's commands speaks of each pointer that step 5 says is
  to be published (R8)
- [x] `CONTRIBUTING.md`: the row of `pointers/` in "What the repository holds besides the package" names the two
  packages, which hold the names `agentrite-roles` and `agrt`. "Adding a harness" stays as it is, since the text of
  `agrt` names no harness (R8)

## Verification

- [x] In a scratch directory outside the repository, the output of `npm pack` was installed into a new project, and
  `npx --offline agrt` and `npx --offline agentrite` gave the same output and status with no argument, with
  `roles --json` and with an unknown option of `units` (R1, R2)
- [x] There, the pointer packed from `pointers/agrt` and installed into a project without the kit answered
  `npx --offline agrt units --open` with its message on stderr and status 1 (R3, R4)
- [x] `grep -rn agrt` over the tracked files outside `changes/` finds it only in the files under "Files" and in the
  older section of `CHANGELOG.md`
- [x] `git diff` of `SETUP.md` shows no removed line of the alias, the function or the text on them
- [x] `npx rumdl fmt` was run on the Markdown files of each commit before it, and no line it leaves alone is over 120
  characters but the rows of tables
- [x] `npm test` passes on the final tree
- [x] `npm run check-changes` passes on the final tree, committed

## Commit Points

- [x] The tests, before the code. The changed assertion on `bin`, the test of the two links and the tests of the pointer
  `agrt` fail there, and every other passes
- [x] The two commands and the pointer. The suite passes from here on
- [x] The documents
