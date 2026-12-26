# Lint the shell scripts with ShellCheck

## Approach

### The test (R1, R2, R3)

`tests/shell-scripts.mjs` holds what is particular to the lint, and `tests/shell-scripts.test.mjs` tests it on projects
of its own and then runs it on this repository. The helper exports:

- `trackedShellScripts(root)`: the paths of `git ls-files -z`, run with `-c safe.directory=*` as in
  `tests/repository-own-files.test.mjs`, that are still in the working tree and are shell scripts by R1. The first line
  of a file without an extension is one of `sh` or `bash` when the program of the `#!` line, by its path or after `env`,
  is named `sh` or `bash`. So `#!/usr/bin/env bash` and `#!/bin/sh` count, and `#!/usr/bin/env node` and `#!/bin/zsh` do
  not
- `assertShellCheckPasses(root, scripts, environment)`: starts `shellcheck` once for all the scripts, in `root`, and
  fails with what it printed for any status but 0

The arguments are `--norc --external-sources --source-path=SCRIPTDIR --severity=info --format=gcc --`, then the scripts.
`--external-sources` with `SCRIPTDIR` makes the two `source=unit-clone.sh` directives of `container/sandbox.sh` resolve,
which are SC1091 without it, also when both files are given. `--norc` keeps a developer's own `.shellcheckrc` out. The
format `gcc` prints the file, the line, the text and the code of a finding on one line.

A start that fails with `ENOENT` is ShellCheck not on the `PATH`, and the message says so and names "The kit's own
tests" of `CONTRIBUTING.md`.

A file without an extension is also one of `sh` or `bash` when `env` is given options, their operands or
assignments before the shell, as in `-S -u NAME LC_ALL=C bash`, and `assertShellCheckPasses` leaves `SHELLCHECK_OPTS`
out of what ShellCheck gets. `tests/tracked-files.mjs` lists the
tracked files that are in the working tree, for `trackedShellScripts` and `tests/repository-own-files.test.mjs`.

### The findings (R5)

The sandbox has no ShellCheck yet, so the findings were counted from outside the repository with 0.8.0, of the npm
package `shellcheck-binaries`, and 0.12.0, of `@vscode-shellcheck/shellcheck-wasm`. Debian trixie's version was not run.
5 of the 18 scripts have findings. On the 17 scripts besides the shim's template, whose output of 0.12.0 was not looked
at before its fix, 0.12.0 reports nothing that 0.8.0 does not. Below are those of 0.8.0. All
of it was tried on a copy of the tree: both versions then report nothing, and the suite passes but for what "The test of
the image's hooks" is about.

| Script                                  | Finding                                   | Fix                                                                                         |
|-----------------------------------------|-------------------------------------------|---------------------------------------------------------------------------------------------|
| `container/entrypoint.sh`               | SC2015, the two checks of the uids        | Braces around the two tests, `{ [ … ] && [ … ]; } \|\| die`                                 |
| `container/entrypoint.sh`               | SC2034, `keyword` of the resolvers' loop  | A directive: the keyword is read to get to the address                                      |
| `container/entrypoint.sh`               | SC2016, `probe_model_server`              | A directive: the inner bash expands its own arguments                                       |
| `container/entrypoint.sh`               | SC2034, `attempt`                         | A directive on the loop of `reachable`, where it is reported: the loop counts its tries     |
| `container/sandbox.sh`                  | SC2034, `bell`                            | No variable `bell`: nothing reads it. The arm `bell) ;;` stays, for a line that is printed  |
| `container/sandbox.sh`                  | SC2251, `needs_build`                     | An `if` on `version_fits` that returns 1, and `return 0` after it                           |
| `container/sandbox.sh`                  | SC2016, the `node -e` of `merged`         | A directive: the text is JavaScript                                                         |
| `container/sandbox.sh`                  | SC2034, `outcome`                         | A directive: the line is read to get to the next                                            |
| `container/sandbox.sh`                  | SC2178 and SC2128, `refusal`              | The text of a refused version is named `version_refusal`, as `refusal` is an array above it |
| `container/sandbox.sh`                  | SC2015, the loop over the recorded words  | Braces around the two tests before `\|\| continue`                                          |
| `container/unit-clone.sh`               | SC2148                                    | `# shellcheck shell=bash` before any code: the file is sourced and has no `#!` line         |
| `container/hooks/reference-transaction` | SC2034, `old`                             | A directive: the old value is read to get to the new one                                    |
| `templates/project/sandbox.sh`          | Parse errors and SC1083, the placeholders | "The shim's template" below                                                                 |

### The shim's template (R5)

`{{mode_comment}}` alone on a line is no shell, and a directive cannot silence a file that does not parse. The
placeholders move to where the template parses, and what `init` and `refresh` write stays the same to the byte, so no
project's shim is rewritten and no directive reaches one. `fillTemplate` does not change. The last lines become:

```sh
# installs the kit says nothing reliable about where the project is.{{mode_comment}}
exec "$here/node_modules/agentrite/container/sandbox.sh{{root_argument}}" "$@"
```

In `SHIM_MODES` of `scripts/agentrite.mjs`, `root_argument` replaces `mode`. It is `" "$here` for a project with the
process and `" --sandbox-only "$here` for a sandbox-only one: it closes the quote of the wrapper's path and leaves that
of the root open. `mode_comment` is empty or opens with a line break. A comment in `SHIM_MODES` says why the values have
this form.

### The test of the image's hooks (R5)

The test "refresh writes no pre-commit hook in the image's hooks directory, and says why" runs `refresh` against
`/usr/local/lib/agentrite/hooks` of the sandbox it runs in. That image is of the installed release. Once
`container/hooks/reference-transaction` differs from the hook there, by a fix or by a directive alike, `refresh` tries
to rewrite it and fails on the read-only file system. The test is then skipped, with a reason that says so, when the
image's hook is there and is not the working tree's. It runs again in the sandbox of `./sandbox-dev.sh`, and in that of
`./sandbox.sh` once the release that holds the hook is installed. `refresh` itself does not change.

### The sandbox (R4)

`sandbox/Dockerfile` opens with the two lines "Adding software to the sandbox" of `SANDBOX.md` gives, and installs
`shellcheck` with `apt-get` as the example there does. The image of a run that is already started does not get it, as
the spec's limitation says.

## Files

- `tests/shell-scripts.mjs`, `tests/shell-scripts.test.mjs`: new, the lint and its tests
- `tests/tracked-files.mjs`: new, the listing of the tracked files, which `tests/repository-own-files.test.mjs` takes
  too
- `tests/agentrite-init.test.mjs`: the two shims written out in full, and the values of the template
- `tests/agentrite-refresh.test.mjs`: the skip of the image's hooks, and the values of the template
- `tests/settings-update.test.mjs`: the values of the template
- `container/entrypoint.sh`, `container/sandbox.sh`, `container/unit-clone.sh`, `container/hooks/reference-transaction`:
  the findings
- `templates/project/sandbox.sh`, `scripts/agentrite.mjs`: the shim's placeholders
- `sandbox/Dockerfile`: new, ShellCheck in this repository's sandbox
- `CONTRIBUTING.md`: the documents

## Tasks

Tests:

- [x] In `tests/shell-scripts.test.mjs`, test `trackedShellScripts` in a repository in a `temporaryDirectory`: it gives
  a tracked `.sh` file without a `#!` line, and files without an extension that open with `#!/bin/sh` and
  `#!/usr/bin/env bash`. It leaves out one of `node`, one of `zsh`, one with no `#!` line, a file with another extension
  that opens with `#!/bin/sh`, and an untracked `.sh` file. A file whose first line becomes one of `sh` is then in, and
  one renamed from `.sh` to `.txt` is out (R1)
- [x] There, test `assertShellCheckPasses` on a script with an unquoted expansion: it fails, and the message holds the
  file, the line, `SC2086` and ShellCheck's text. A script whose only finding is of the severity `style`, as backticks
  for `$(…)`, SC2006, passes (R2)
- [x] There, test `assertShellCheckPasses` with a `PATH` that names an empty directory: it fails, and the message says
  that ShellCheck is not installed and names `CONTRIBUTING.md` and its section. This test needs no ShellCheck (R3)
- [x] There, run `assertShellCheckPasses` on `trackedShellScripts` of this repository (R1, R5)
- [x] In `tests/shell-scripts.test.mjs`, test that a file whose `env` takes `-S`, an option with its operand or an
  assignment before the shell and a file named `.sh` without a `#!` line are in, and that `SHELLCHECK_OPTS` silences no
  finding (R1, R2)
- [x] Write `tests/shell-scripts.mjs` as "The test" says (R1, R2, R3)
- [x] In `tests/agentrite-init.test.mjs`, compare the shim that `init claude` and `init --sandbox-only claude` write
  with its text written out in full. Both pass before the template changes (R5)
- [x] In `tests/agentrite-refresh.test.mjs`, add the skip of "The test of the image's hooks" to `inImage`. The test
  still runs here, as the hook has not changed yet (R5)

Code:

- [x] Fix each finding of the table in the three scripts of `container/` and in the hook, each directive on the line
  before what it silences, with a comment that says why (R5)
- [x] Change the shim's template and `SHIM_MODES` as "The shim's template" says, and the values that
  `tests/agentrite-init.test.mjs`, `tests/agentrite-refresh.test.mjs` and `tests/settings-update.test.mjs` fill the
  template with. The two shims written out in full pass unchanged (R5)
- [x] Add `sandbox/Dockerfile` (R4)

Documents:

- [x] In "The kit's own tests" of `CONTRIBUTING.md`, say that `npm test` runs ShellCheck on every tracked shell script
  and fails on a finding of `info` or above, that it fails without ShellCheck, and how to install it:
  `sudo apt-get install shellcheck` on Debian and Ubuntu, `brew install shellcheck` on macOS, and that the sandbox has
  it from `sandbox/Dockerfile`. Say how a script that is right is silenced. Correct "The other tests need no install"
  there, which is then false (R3, R6)
- [x] There, add to what the tests skip that the test of the image's hooks is skipped in a sandbox whose image holds
  another `reference-transaction` hook than the working tree (R5)
- [x] In "What the repository holds besides the package", name `Dockerfile`, which adds ShellCheck to the sandbox,
  beside `compose.project.yml` in the row of `sandbox/` (R6)

## Verification

- [x] With ShellCheck on the `PATH`, `npm test` passes on the final tree. Where the sandbox has none, make a directory
  outside the repository, run `npm pack shellcheck-binaries@0.8.0` in it, unpack the archive there, and put its
  `package/binaries/linux/<architecture>` first on the `PATH` of `npm test`. It is not installed in the repository. Log
  in `record.md` which version ran, so that the reviewer can do the same
- [x] Without ShellCheck on the `PATH`, only the tests of `tests/shell-scripts.test.mjs` that start it fail, with the
  message of R3
- [x] `git diff` of the shell scripts shows only the changes of the table
- [x] `npm run check-changes` passes
- [x] `npx agentrite wrap` was run on the Markdown files changed, and no changed line of code is longer than 120
  characters
- [x] Log in `record.md` that the build of `sandbox/Dockerfile` and the run with Debian's ShellCheck are left to the
  human, on the host: `./sandbox.sh --in-place npm test`, from a checkout that holds the file

## Commit Points

- [x] The tests. Only those of `tests/shell-scripts.test.mjs` that start ShellCheck fail here: for want of it, or, with
  it, the one on this repository for its findings
- [x] The scripts, the shim's template and `sandbox/Dockerfile`, with which the full suite passes where ShellCheck is
- [x] The documents
