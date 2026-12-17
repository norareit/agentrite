# The suite runs the same git hooks in the sandbox as on the host

## Context

Since unit 0186, `npx agentrite refresh` installs a `reference-transaction` hook, which runs the commit message
checker at `node_modules/agentrite/container/check-branch-commits.mjs` of the project and refuses the commit when the
checker is not there. Two tests of `tests/agentrite-orchestrate-group.test.mjs` run `refresh` in a temporary project
and then commit in it. On the host they fail, and every run of the suite in the sandbox since 0186, in 0186, 0189 and
0190 among others, logged them as passing. So a change that breaks the suite on the host alone passes every round of a
unit run unseen, and the human finds it only by running `npm test` themselves.

## Observed behavior

On the host, on `a26c3e87` with git 2.53.0, `npm test` reports 3458 tests, 2 failing:

* "a repeat that ran out after a group is resumed by rerunning the steps that kept until"
* "a repeat that ran out in a group, given --rounds, starts the next round with the words"

Both fail on a commit with `--no-verify` in the temporary project, which the hook refuses with "the commit message
checker is not at `<temporary project>/node_modules/agentrite/container/check-branch-commits.mjs`". In the sandbox
the same tests pass.

## Expected behavior

The two tests pass on the host. A test of the suite gives the same result in the sandbox as on the host, as far as the
git hooks of the repositories it makes are concerned.

## Steps to reproduce

1. On the host, in this repository, run `node --test tests/agentrite-orchestrate-group.test.mjs`: 46 pass and 2 fail
2. Run it again with `GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=core.hooksPath GIT_CONFIG_VALUE_0=<an empty directory>`, as
   the sandbox sets the hooks directory: all 48 pass

## Root cause

Reproduced by the steps above. Two causes meet:

* The two tests make a project whose `node_modules/agentrite` holds the kit's instruction files and not the checker, so
  the hook that `refresh` installs there cannot find it, and `--no-verify` does not skip a `reference-transaction` hook
* `container/compose.yml` sets `core.hooksPath` to a directory of the image through `GIT_CONFIG_COUNT`,
  `GIT_CONFIG_KEY_1` and `GIT_CONFIG_VALUE_1`. The two tests run `refresh` with an environment of their own, which holds
  none of these, but run their `git commit` with the environment of the suite, which in the sandbox holds them. So that
  commit runs the hooks of the image's directory and not those `refresh` installed in the project's `.git/hooks`. The
  image of this repository's sandbox is built from the installed kit, 9.5.1, whose directory holds only a `commit-msg`
  hook, which `--no-verify` skips, so no hook refuses the commit there. Some tests of the suite already start git
  without git's environment configuration, by a helper of the suite that removes all of it, and others, these two among
  them, start it with the suite's environment

## Fix description

The two tests commit in a project whose hooks can run, or whose commits do not depend on the project's hooks. The git
processes that the tests start take none of git's environment configuration that the sandbox gives, as some tests
already do, so that in the sandbox they run the hooks of the test's repository as on the host.

## Requirements

- R1: On the host, the two tests of the Observed behavior pass
- R2: A git process that a test of the suite starts in a repository the test made takes none of git's environment
  configuration that `container/compose.yml` sets, neither `core.hooksPath` nor `safe.directory`, in the sandbox and on
  the host alike
- R3: A commit that the agent makes in the clone of a unit run, outside the suite, still runs under the hooks of the
  directory of the image that `container/sandbox.sh` names
- R4: Regression tests: the two tests of R1, seen failing on the host without the fix; and a test that fails when a git
  process started as the tests start them takes `core.hooksPath` from the environment, seen failing with it set as
  `container/compose.yml` sets it

## Decisions

- The usage the unit supports: `npm test` of this repository, run by the human on the host with the host's git, 2.53.0
  where the bug was seen, and by a role in the sandbox with the git of the sandbox's image, 2.47.3 in the image built
  from the installed kit 9.5.1. The unit makes no claim on security: R3 keeps what the sandbox's hooks directory guards,
  and the tests' own repositories are temporary
- The fix is on the side of the tests and not of the hook: the hook refuses, as unit 0186 specified, when its checker is
  missing, and a real project that ran `refresh` has its dependencies installed
- R2 leaves out `safe.directory` too, as the suite's helper already does for the tests that use it, since a
  test owns the repository it made and needs it there in neither place, and one rule for every test is simpler to keep
  than two
- R2 is part of the unit and not only the two tests, since without it the next test that depends on a project's hooks
  passes in the sandbox and fails on the host in the same way
- How the tests leave out git's environment configuration, and whether the two tests give their project the checker or
  commit without the project's hooks, differ only in how the work is done and are left to the plan

## Non-goals

- The tests that need Docker, which the sandbox skips: they still run only on the host
- The `reference-transaction` and `commit-msg` hooks and their checkers do not change
- The suite is not run on the host by any role, and no role is asked to

## Beyond the request

1. The git processes of the tests read no configuration of the host's user or system either, so that a setting of the
   human's own, as a `core.hooksPath` or commit signing in their global config, cannot make a test pass or fail on their
   machine alone. It costs setting `GIT_CONFIG_GLOBAL` and `GIT_CONFIG_NOSYSTEM` where R2 is built, and the identity of
   the tests' commits wherever a test relies on the global one. Without it, a test that fails on one machine is found
   when it fails there, as this bug was
