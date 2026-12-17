# The suite runs the same git hooks in the sandbox as on the host

## Approach

Git's environment configuration is taken out of the environment of the test process itself, once, rather than at each
place that starts git. Whatever a test then starts with the environment it has, git or a command of the kit that runs
git, has none of it.

The place is `tests/temporary-directory.mjs`. Every repository a test makes is in a directory that its
`temporaryDirectory` made, since `tests/temporary-directory.test.mjs` fails for any other file of the suite that makes a
temporary directory. So every test file that makes a repository imports the module, directly or through a helper, before
its first test runs. The module gets a side-effect import of a new module, `tests/own-git-environment.mjs`, which
deletes from `process.env` the names that `withoutGitEnvironmentConfiguration` leaves out. `tests/git-environment.mjs`
stays pure. This also holds for one file run alone with `node --test <file>`, which an option in the `test` script of
`package.json` would not cover.

In a trial of this in a copy of the repository in the sandbox, every git process of the suite, logged by a `git` put
first on the `PATH`, started without `GIT_CONFIG_COUNT`, and `npm test` failed in the two tests of R1 alone, as on the
host.

One git process reads this repository and not one that a test made, and still needs `safe.directory`: the `git ls-files`
of `copyOfRepository` in `tests/repository-own-files.test.mjs`. On macOS `/work` of `./sandbox.sh --in-place npm test`
is shown as owned by root, as the comment in `container/compose.yml` says, and git refuses it without the setting. The
call is given `-c safe.directory=*`, which git honors from the command line. The trial, with
`GIT_TEST_ASSUME_DIFFERENT_OWNER=1` standing for the other owner, saw two tests of that file fail without it.

The two tests of R1 commit without the project's hooks, and do not give their project the checker: they are about
resuming a run, and no hook matters to them. The `git` helper of `inRepository` in
`tests/agentrite-orchestrate-group.test.mjs`, which makes both commits, starts git with `-c core.hooksPath=/dev/null`.
The trial saw all 48 tests of the file pass with it. The commands of the kit that the tests start are not given it, and
run the project's hooks as before.

The existing calls of `withoutGitEnvironmentConfiguration` in the test files stay as they are. They become redundant and
do no harm, and removing them would touch some dozen files for no requirement.

The tests of `tests/sandbox-commit-msg.test.mjs` that need Docker give a container the configuration on purpose, to test
the sandbox's own hooks. The process such a test starts is `docker`, and its git runs in the container, so R2 is read as
not applying to it. They do not change.

## Files

- `tests/own-git-environment.mjs`: new, deletes git's environment configuration from `process.env` when imported
- `tests/temporary-directory.mjs`: imports it, with a comment that says why here
- `tests/git-environment.test.mjs`: two tests of what a git process started in a repository of a test takes
- `tests/sandbox-git-environment.test.mjs`: runs that file with the configuration of `container/compose.yml`
- `tests/agentrite-orchestrate-group.test.mjs`: the `git` helper of `inRepository` runs no hook
- `tests/repository-own-files.test.mjs`: `git ls-files` names `safe.directory` itself
- `CONTRIBUTING.md`: a bullet in "The kit's own tests"

Nothing under `container/`, `scripts/` or `templates/` changes.

## Tasks

- [ ] See the two tests of R1 fail before any change: run
  `env -u GIT_CONFIG_COUNT node --test tests/agentrite-orchestrate-group.test.mjs` in the sandbox, which gives git the
  configuration it has on the host. 46 pass and 2 fail. Log the result in `record.md` (R1, R4)
- [ ] In `tests/git-environment.test.mjs`, add a test that makes a repository in a `temporaryDirectory`, writes an
  executable `pre-commit` hook to its `.git/hooks` that prints a line on standard error and exits 1, and runs
  `git commit --allow-empty` there with no `env` option, its identity given by `-c`. It asserts that the commit fails
  and that standard error holds the line of the hook (R2, R4)
- [ ] In the same file, add a test that runs `git config --show-scope --list` in such a repository with no `env` option,
  and asserts that no line of the scope `command` sets `safe.directory` or `core.hookspath` (R2)
- [ ] In `tests/sandbox-git-environment.test.mjs`, extract the making of the environment into a function, and add a test
  that runs `git-environment.test.mjs` by `assertTestFilesPass` with it, so that the two tests above are judged under
  the sandbox's configuration on the host too (R2, R4)
- [ ] See the two new tests of `tests/git-environment.test.mjs` fail in the sandbox, and the new test of
  `tests/sandbox-git-environment.test.mjs` fail also when started with `env -u GIT_CONFIG_COUNT`, as on the host. Log
  the result in `record.md` (R4)
- [ ] Add `tests/own-git-environment.mjs`, which deletes from `process.env` each name that
  `withoutGitEnvironmentConfiguration(process.env)` leaves out, and import it in `tests/temporary-directory.mjs`. Its
  comment says that the tests' git runs the hooks of the test's repository in the sandbox as on the host. The comment at
  the import says that every repository of a test is in a directory of this module (R2)
- [ ] In `tests/repository-own-files.test.mjs`, start the `git ls-files` of `copyOfRepository` with
  `-c safe.directory=*`, with a comment that this repository may be shown as another user's in the sandbox, where the
  suite leaves out the setting that admits it (R2)
- [ ] In `tests/agentrite-orchestrate-group.test.mjs`, start git in the `git` helper of `inRepository` with
  `-c core.hooksPath=/dev/null` before its arguments, with a comment that the project holds no checker for the hooks
  that `refresh` installs (R1)
- [ ] In "The kit's own tests" of `CONTRIBUTING.md`, add a bullet: the git processes that the tests start take none of
  the git configuration that the sandbox sets in the environment, so a test's repository runs its own hooks in the
  sandbox as on the host, and a test that commits after `init` or `refresh` gives the project what its hooks need or
  commits without them (R2)
- [ ] Check that the unit's branch changes nothing under `container/`, `scripts/` and `templates/`, and that
  `git rev-parse --git-path hooks` at `/work` in the sandbox, outside the suite, still prints
  `/usr/local/lib/agentrite/hooks` (R3)

## Verification

- [ ] `npm test` in the sandbox: no test fails
- [ ] `env -u GIT_CONFIG_COUNT npm test` in the sandbox, for the host: no test fails
- [ ] `GIT_TEST_ASSUME_DIFFERENT_OWNER=1 node --test tests/repository-own-files.test.mjs` in the sandbox: no test fails
- [ ] `git diff --stat origin/master...HEAD -- container scripts templates` prints nothing
- [ ] `npm run check-changes` passes

`npm test` on the host itself, where the tests that need Docker run too, is the human's to run after the run. The
implementer names it as such in its final response.

## Commit Points

- [ ] The new tests in `tests/git-environment.test.mjs` and `tests/sandbox-git-environment.test.mjs`. In the sandbox
  only these fail, and on the host the new one of `tests/sandbox-git-environment.test.mjs` with the two of R1, which
  fail there already
- [ ] The changes of the suite that make them pass, with the two tests of R1, and `CONTRIBUTING.md`
