# 0183 Lint the shell scripts with ShellCheck

## Context

About 3200 lines of the kit are shell: the sandbox's wrapper and its git functions, the container's entrypoint, the
install scripts of harnesses, the shims and the git hooks. They are checked by `bash -n` and by what the suite happens
to run. The scripts already carry `# shellcheck` directives, and the plan of 0179 scheduled a ShellCheck run, but
ShellCheck is installed neither on the developer's host nor in the sandbox: the records of 0034, 0045, 0097 and 0179
each note that it could not be run, and 0179 removed the task from its plan for that reason. The human asked for a
unit of its own that makes ShellCheck part of how this repository is checked.

## Requirements

- R1: `npm test` holds a test that runs ShellCheck on every shell script the repository tracks: each file whose name
  ends in `.sh`, and each file without an extension whose first line is `#!` and the path of a program named `sh` or
  `bash`, or `#!` and the path of a program named `env` whose next word is `sh` or `bash`, as the git hooks. A file
  without an extension with any other first line is not linted. A script that gains or loses such a name or first line
  is in or out of the test without a change to it
- R2: The test fails when ShellCheck reports a finding of severity `info` or above, and its message holds what
  ShellCheck reported: the file, the line, the code and the text of each finding
- R3: When `shellcheck` is not on the `PATH`, the test fails, and its message says that ShellCheck is not installed and
  names where `CONTRIBUTING.md` says how to install it
- R4: The sandbox of this repository has ShellCheck, from the Debian package of the image, so that `npm test` in a unit
  run of this repository runs the test of R1
- R5: The scripts pass the test once the unit is done. A finding is fixed in the script, or, where the script is right
  as it is, silenced by a directive on the line before it with a comment that says why. What the scripts do does not
  change, which the suite shows as it passed before
- R6: `CONTRIBUTING.md` says that `npm test` runs ShellCheck, how a developer installs it on the host, and that the
  test fails without it. "What the repository holds besides the package" names this repository's
  `sandbox/Dockerfile`

## Decisions

- The supported usage is a developer or an agent working on the kit itself, in this repository, on the host or in its
  sandbox. ShellCheck reads the scripts and runs none of them, so the unit claims nothing on safety
- ShellCheck runs as a test of `npm test`, not as a command of its own. The suite is what the roles that build and
  review a unit run already, the
  implementer before handing over and the reviewer on what it reviews, so the scripts are checked each time with no new
  instruction. Rejected: an `npm run shellcheck` beside the suite, which a role runs only when an instruction file tells
  it to, and those words are paid for at every reading
- Without ShellCheck the test fails and is not skipped, so everyone who works on the kit has ShellCheck. The repository
  has no CI, so the host and the sandbox are the only places the suite runs, and a skip on a host without ShellCheck
  would leave the scripts unchecked there with one line of output that nobody acts on, as the four units of the context
  left them. ShellCheck is one package on Linux and on macOS, the hosts the kit supports, and the message of R3 names
  how to install it. Rejected: skipping as the tests that need Docker do. Those skip because the sandbox cannot hold
  Docker, and no such reason holds here. The cost is that a contributor without ShellCheck has a failing suite, also
  for a change that touches no shell, until they install it
- R1 reads two forms of a first line and no other. The hooks open with `#!/bin/sh`, and the scripts that name `env`
  there give it `bash` alone, as `#!/usr/bin/env bash`. A first line that gives `env` an option or an assignment before
  the shell, as `env -S bash -eu`, is outside the supported usage: no tracked file has one, and such a file is linted
  once it has a `.sh` name or one of the two forms. Rejected: reading the command line of `env`, with its options,
  their operands, its assignments and the quoting of `-S`, which each of three rounds of review found incomplete.
  Limitation: nothing reports a file that is left out for its first line
- The sandbox gets ShellCheck from a `sandbox/Dockerfile` of this repository, the way the kit offers any project to add
  software, and not from the kit's image, which every project on the kit builds and which needs no ShellCheck for them.
  Rejected: an npm package as a development dependency, which would need no install on the host. `shellcheck` fetches
  the program from GitHub, which the sandbox's allowlist does not admit. `shellcheck-binaries` holds the programs in
  the package, as the ShellCheck project released them, but was last published in 2022 and holds ShellCheck 0.8.0, and
  is about 150 MB unpacked
- Limitation: the sandbox's image is built from the `sandbox/Dockerfile` of the checkout the sandbox is started from,
  also for a unit run. A sandbox started from a checkout without the file has no ShellCheck, so the test of R1 fails
  there, as it does for this unit's own run until the file is in that checkout
- The severity is `info` and above, which ShellCheck calls `info`, `warning` and `error`. `info` holds SC2086, the
  unquoted expansion that splits a path on its spaces, which is the mistake most worth catching in these scripts.
  `style` is left out: its findings are on how a line is written and not on what it does. See BTR2
- Limitation: the host's ShellCheck and the sandbox's may be different versions, which report differently. The test in
  the sandbox is the one a review runs, so a finding only the host's version reports is fixed or silenced when it is
  met, as any other
- The findings of the first run are not counted here: ShellCheck could not be run when this spec was written. The plan
  counts them, and R5 holds whatever their number

## Non-goals

- ShellCheck for the projects on the kit, in the kit's image or in what `init` writes
- Shell inside other files: the `RUN` lines of the Dockerfiles, the scripts the tests write, and the examples in the
  documents
- How the scripts are formatted, which a formatter as `shfmt` would decide

## Beyond the request

1. A pre-commit hook of this repository that runs ShellCheck on the scripts a commit changes. Cost: a hook and its
   test. Without it, a finding is seen at the next `npm test`, before the work is handed over
2. The severity `style` too. Cost: more findings to fix or silence in the first run, and a directive on each line
   whose style is kept on purpose. Without it, such lines are as they are now
