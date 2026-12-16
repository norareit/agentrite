# 0181 A run keeps its sessions to itself

## Approach

A run on a variant's branch, a branch whose name holds `--` in a unit run or in a run on a branch of a sandbox-only
project, gets a home of its own. The wrapper mounts the variant's directory, `<logs>/variants/<branch>/` with each `/`
of the branch written as `~`, at `/home/agent`, in place of the home volume and of the harnesses' log directories that
every other run mounts. Runs that are not a variant's, those with `--in-place` and `--workdir` among them, mount the
home volume and the log directories as before, so their logins and settings stay where they are (R10) and nothing of
them moves.

What a variant shares with the other runs is listed by each harness's module, in a new member `sandbox.shared`: the
files of its login, its settings files and directories, and for OpenCode the tables of its login in `opencode.db`. The
kit's files for the harnesses, as `claude-cleanup-period-<n>.json`, are mounted read-only from the log directory as
now. Everything a module does not list is the variant's own, so a new kind of file a harness writes stays in the
variant's directory.

The shared files cannot be mounted one by one into the variant's home: a harness that writes a file by a rename, as
login files commonly are, fails on a bind mount of that file, and the home volume is a named volume of which
`docker compose run --volume` mounts no part. So the wrapper copies them, in a helper container of the sandbox's image
that runs the kit's script `container/variant-home.mjs` as the agent's user, with no network, no capability and a
read-only root. The helper mounts the home volume at `/home/agent`, where Docker fills a new volume from the image, the
project's log directory and the variant's directory, and never
runs in the variant's container, which sees nothing of the project's home.

* **Copy in**, before each start of a variant: every shared login and settings path is copied from where the other
  runs keep it, the log directory for a path under a harness's log directory and the home volume for any other, into
  the variant's home, replacing what was there. A path the project does not have is left in the variant as it is. The
  hash of each login file copied is kept in `<logs>/variant-logins/<branch>.json`, outside the variant's directory
* **OpenCode's login**: when the project's `opencode.db` exists, the variant's is made, when it is missing, from the
  project's definitions of the tables and indexes, with the rows of its `migration` table and of no other, and the
  rows of the login's tables are then replaced by the project's, by the columns both have, in one transaction. Nothing
  of the project's sessions is read into the variant's database, and a start copies the rows of four small tables
  however large the project's database is. The kit makes the empty database, rather than OpenCode, because the copy
  comes before OpenCode first starts in the variant
* **Copy back**, after the variant's container has ended and at the next start of that variant before its copy in:
  each login file of the variant that is a regular file and whose hash is not the one kept for it is written to the
  shared place by a rename, so that a login made or renewed in a variant holds for every later run (R3). OpenCode's
  login is never copied back, by the decision of the spec on OpenCode's login. Settings are never copied back:
  R9 gives a variant the project's settings and does not make a variant's change of them the project's
* Caches are not shared: a variant keeps its own npm cache and those of the harnesses in its directory. R2 allows a
  variant to see the shared caches and requires it of none, and copying them at every start would cost more than
  filling them again

The variant's directory and what the wrapper makes in it, the harnesses' log directories and the mount points of the
kit's files under them, are made as the developer with `make_mount_point`, which refuses a link and anything that is not
a directory, as for the log directory now. `--connect` joins the variant's container and so sees its mounts, which
needs no change of the wrapper and is shown by the end-to-end test (R5).

`compose.yml` declares the home volume at `/home/agent` today, and a Compose older than 2.35.0 mounts a volume the file
declares in place of a run's `--volume` at the same target, as it would for `/work`. So the declaration leaves the
file, and the wrapper passes the home volume as `--volume <project>_agent-home:/home/agent` for a run that is not a
variant's, by the name the volume has had, so that an existing project keeps its volume (R10). Docker creates a missing
named volume and fills it from the image on its first mount, as Compose did.

R6's evidence and the human's choices are in `record.md` and `spec.md`. The planner's test of OpenCode's renewal, in
`record.md`, found that a renewal in a variant leaves the project's login usable, so the plan holds nothing for it.

## Files

- `scripts/agentrite-harness.mjs`: the member `sandbox.shared` of a harness's module, `{ logins: string[], settings:
  string[], databaseLogins: { path: string, tables: string[] }[] }`, each path relative to the home, with its purpose
  in the table of members that validates a module
- `scripts/harnesses/claude.mjs`, `codex.mjs`, `opencode.mjs`, `junie.mjs`, `agy.mjs`, `copilot.mjs`: each module's
  `sandbox.shared`, as the table of `record.md` gives it
- `scripts/agentrite-sandbox.mjs`: a line `shared` of the output of `start` for each shared path, with its kind,
  `login`, `settings` or `database-login`, its path and, for `database-login`, its tables
- `container/variant-home.mjs`: new, the helper's script, with its commands `copy-in` and `copy-back`
- `container/Dockerfile`: copies `variant-home.mjs` to `/usr/local/lib/agentrite/variant-home.mjs`
- `container/compose.yml`: the home volume no longer declared at `/home/agent`, and its comments on the home and the
  log directory say what a variant mounts
- `container/sandbox.sh`: the variant's directory, its mount at `/home/agent`, the helper's runs before and after the
  container, the home volume's mount for other runs, and its header comment on the logs
- `tests/agentrite-harness.test.mjs`, `tests/agentrite-sandbox.test.mjs`: the member and the lines
- `tests/variant-home.test.mjs`: new, the helper's script on directories of the test, without Docker
- `tests/sandbox-unit-run.test.mjs`, `tests/sandbox-only.test.mjs`, `tests/wrapper-fixture.mjs`: a variant's mounts and
  the helper's runs, with the fake `docker` of the fixture
- `tests/sandbox-wrapper.test.mjs`, `tests/sandbox-dev.test.mjs`: the home volume's mount in the expected calls
- `tests/compose-work-volume.test.mjs`: the home volume is not declared at `/home/agent`
- `tests/sandbox-variant.test.mjs`: the end-to-end test of R8, with Docker
- `SANDBOX.md`: "Where things are kept on the host", "Two implementations of one unit" where it says what a variant
  has of its own, "What the sandbox defends against" where it lists what the agent writes, and "Logging in"
- `HARNESSES.md`: how often each harness is logged in, for variants and for other runs
- `CONTRIBUTING.md`: "Adding a harness", which names the module's members, gets `sandbox.shared`
- `COMMANDS.md`: the section of `./sandbox.sh`, where it says what a run mounts, read for what the change touches
- `ORCHESTRATOR.md`: where the record of a variant's run is

## Tasks

- [x] Add to `tests/agentrite-harness.test.mjs` that a module without `sandbox.shared`, or with a path in it that is
  absolute, holds `..` or is empty, is refused with the member's name, and that every module of the kit has one. Add to
  `tests/agentrite-sandbox.test.mjs` that `start` prints a line `shared` for each path of each harness of the project,
  in the kit's order of the harnesses, and none for a harness the project does not name (R2, R3, R9)
- [x] Write `tests/variant-home.test.mjs`, which runs `container/variant-home.mjs` with node on a home, a log directory
  and a variant's directory of the test, and shows: a shared login and a shared settings directory are copied in, from
  the log directory for a path under a harness's log directory and from the home otherwise; a second copy in replaces
  the variant's copy with the project's; a path the project lacks leaves the variant's as it is; a login file the
  variant changed is copied back by `copy-back` and an unchanged one is not; settings are never copied back; a link in
  the variant's directory, or in the shared place, at a shared path or above it, is neither followed nor copied, and
  the command fails naming the path; and for a SQLite database of the test with a table `credential`, a table
  `session` holding rows and a table `migration`, the variant's database gets every table, the rows of `credential`
  and `migration` and no row of `session`, a second copy in replaces the rows of `credential`, a project without the
  database makes none in the variant, and the login is never copied back (R2, R3, R4, R9)
- [x] Add to `tests/sandbox-unit-run.test.mjs` and `tests/sandbox-only.test.mjs`, which have git projects, with the fake
  `docker` of `tests/wrapper-fixture.mjs`: a variant's unit
  run, and a run of a sandbox-only project on a branch whose name holds `--`, mount
  `<logs>/variants/<branch with ~>/` at `/home/agent` and neither the home volume nor a log directory; the helper runs
  `copy-in` before the container and `copy-back` after it, with the network off, no capability and the mounts of the
  home volume, the log directory and the variant's directory alone; a run on the unit's branch, `--in-place` and
  `--workdir` mount `<project>_agent-home` at `/home/agent` and the log directories as before and run no helper; a
  branch `a/b--c` gets the directory `a~b--c`; a link at the variant's directory, or at a directory the wrapper makes
  in it, refuses the start; a container still running after `run` is not copied back from. Update
  `tests/compose-work-volume.test.mjs` so that the compose file declares no volume at `/home/agent`, and the expected
  calls of the other wrapper tests (R1, R3, R10)
- [x] Extend `tests/sandbox-variant.test.mjs`, which runs with Docker: a run on the unit's branch and two variants,
  each with a stand-in command that writes a file at each place R2 makes a variant's own, among them
  `~/.claude/projects/`, `~/.codex/sessions/`, OpenCode's data directory, `~/.bash_history` and
  `~/.local/state/agentrite/.orchestrator-runs/`, and reads a login and a settings file of each harness written in the
  home volume and the log directory before; the second variant sees neither the first's files nor those of the run on
  the unit's branch, each sees the shared files, a login file the first variant changes is the project's after its run,
  `--connect` to a running variant sees its files, and the second variant finds its own files again in a later run of
  its branch, once with its clone kept and once after the clone was removed (R2, R3, R4, R5, R8)
- [x] Commit the tests of the four tasks above, which fail for the new behavior only
- [x] Add `sandbox.shared` to `scripts/agentrite-harness.mjs`, its validation and its purpose, and to each module:
  Claude Code `logins: ['.claude/.credentials.json']`, `settings: ['.claude.json', '.claude/settings.json',
  '.claude/plugins', '.claude/skills']`; Codex `logins: ['.codex/auth.json']`, `settings: ['.codex/config.toml',
  '.codex/skills']`; OpenCode `logins: []`, `settings: ['.config/opencode', '.local/state/opencode/model.json']`,
  `databaseLogins: [{ path: '.local/share/opencode/opencode.db', tables: ['credential', 'account', 'account_state',
  'control_account'] }]`; Junie `logins: ['.junie/secure_credentials.json']`, `settings: ['.junie/settings.json']`;
  Antigravity CLI `logins: ['.gemini/antigravity-cli/antigravity-oauth-token',
  '.config/antigravity/credential-user-scope']`, `settings: ['.gemini/antigravity-cli/settings.json',
  '.gemini/config/config.json', '.gemini/config/mcp_config.json']`; Copilot CLI `logins: []`, `settings:
  ['.copilot/config.json']`; `databaseLogins: []` where not given (R2, R3, R6, R9)
- [x] Print the lines `shared` from `scripts/agentrite-sandbox.mjs` (R2)
- [x] Write `container/variant-home.mjs`: `copy-in` and `copy-back` over the shared entries given as arguments after
  the command, each `login=<path>`, `settings=<path>`, `database-login=<path>:<table>,...` or `log-directory=<path>`,
  with the home volume, the log directory and the variant's directory given as `home=`, `logs=` and `variant=`, and the
  file of the hashes, under the log directory, as `state=`. It reads every component with `lstat` and
  follows no link, copies a file by a temporary file and a rename in its target directory with the source's mode, and
  copies a directory by replacing the variant's whole. The database is opened with `node:sqlite`, the project's
  read-only; the variant's is made from the `sql` of the project's `sqlite_master` and the rows of `migration`, and its
  login's rows are deleted and inserted in one transaction. It exits 1 with a message naming the path for what it
  refuses, by "Exit statuses" of `COMMANDS.md`. Copy it in `container/Dockerfile` (R2, R3, R4, R9)
- [x] In `container/sandbox.sh`: read the lines `shared`; for a branch whose name holds `--`, make
  `<logs>/variants/<branch with ~>/` and the harnesses' log directories in it with `make_mount_point`, make the mount
  points of everything mounted under `/home/agent` there rather than in the log directory, mount it at `/home/agent`
  in place of the log directories, and run the helper with `docker run --rm --network none --read-only --cap-drop ALL
  --security-opt no-new-privileges:true --user "$AGENT_UID:$AGENT_GID"` on the image of the run, `copy-back` and then
  `copy-in` before `see_container_out`, and `copy-back` after it unless the container is still running or Docker cannot
  say; a helper that fails refuses the start, or after the run sets the status to 1 when it was 0 and says the variant's
  logins were not copied back. For every other run, pass `--volume "$project_agent_home:/home/agent"` with the volume
  named `<project>_agent-home`. Remove the volume from `container/compose.yml` and update the comments of both files
  (R1, R3, R4, R5, R10)
- [x] Run `npm test` and correct what fails
- [x] Commit the code
- [x] `SANDBOX.md`: in "Where things are kept on the host", a row and a paragraph for the variants' directories,
  `<data>/agentrite/<name>/variants/<branch>/` and `variant-logins/`, with what each holds and its removal with
  `rm -rf`, what a variant shares and that it is copied in at each start and its logins copied back, and the
  limitations the spec records that a reader meets: a variant made again of the same name finds the earlier one's
  directory, and variants run before the change left their sessions in the log directory. Correct "Two
  implementations of one unit", "Logging in" and "What the sandbox defends against" where the change makes them untrue
  (R7)
- [x] `HARNESSES.md`: for each harness, that it is logged in once per project for every run, variants among them,
  and for OpenCode that a variant takes the project's login at each start, so that a login made or renewed in a variant
  is not the project's (R7)
- [x] `CONTRIBUTING.md`, "Adding a harness": the member `sandbox.shared` and that a path it does not list is a
  variant's own. `COMMANDS.md`: the section of `./sandbox.sh` where it says what a run mounts, if it does.
  `ORCHESTRATOR.md`: where the record of a variant's run is (R2, R7)
- [x] Run `npx agentrite wrap` on the Markdown files changed, `npm test` and `npm run check-changes`, and commit the
  documents

## Tasks of the findings

The findings of the review of `f5b3dbb8`, as the merged review labels them. They change the Approach above where they
differ from it:

* A copy back runs before every run of the project that has a variant's directory, and after a variant's run, for
  every variant's directory and not the run's own alone, so that a login made in a variant whose container outlived its
  `run` reaches later runs. A variant other than the run's own that cannot be copied back from is warned of and passed
* A copy keeps the file's time of last change, and a login file that the project has changed since the variant took it
  is written over only by one changed later
* OpenCode's login is copied back by row: a row the variant's database has whose key the project never gave it, as a new
  login makes, goes to the project's database, which is made when it is missing. A renewal keeps its row's key and
  stays in the variant, by the decision of the spec
* A setting the project gave a variant and no longer has is removed from the variant
* With Claude Code's login file go the keys of its account and onboarding in `~/.claude.json`, by a new list
  `sandbox.shared.loginState`
* The entrypoint takes a variant's home that Docker shows as root's, as Docker Desktop shows a bind mount

- [x] Add the tests of the findings: `tests/variant-home.test.mjs` (`S1`, `S4`, `S5`, `S7`, `P1`, `P2`, `C1`, `C5`), the
  wrapper's (`S2`, `S4`), `tests/entrypoint-home-owner.test.mjs` (`S2`), the harness contract's and `start`'s (`S7`,
  `C4`), and in `tests/sandbox-variant.test.mjs` what R8 asks of the second variant (`S3`), its stand-in for `docker`
  for Bash 3.2 (`C2`) and the removal of the home volume in `containerProject` (`C3`)
- [x] Commit the tests, which fail for the findings
- [x] Fix `container/variant-home.mjs`, `container/sandbox.sh`, `container/entrypoint.sh`, the harness modules and
  `scripts/agentrite-sandbox.mjs`, and commit
- [x] Correct `SANDBOX.md`, `HARNESSES.md` and `CONTRIBUTING.md` where the fixes change them, and commit
- [x] Run `npm test` and `npm run check-changes`
- [x] Add two tests found needed during the work, to `tests/variant-home.test.mjs`: a pipe at a variant's database is
  refused and not opened, and a `~/.claude.json` that is no JSON is named and left while the login is written back

## Tasks of the second review's findings

The findings of the merged review of `ca6b1bef`. They change the Approach above where they differ from it:

* The account of a login is taken to the project once the variant's file holds it, also on a later copy back, while
  the project's login is still the variant's (`S7`)
* What is made before it takes the place of a path has a short name of its own in that path's directory (`S9`)
* A new database takes its place by a hard link, which replaces none. No file beside a database is removed: one left
  where its database is gone is refused (`C6`)
* A failing database is named once, and the wrapper says what the paths are also after a copy back that passed a
  variant over (`C11`, `C12`)

- [x] Add the tests of `S7`, `S9`, `C6`, `C9`, `C10`, `C11` to `tests/variant-home.test.mjs` and of `C12` to
  `tests/sandbox-unit-run.test.mjs`, leave no directory on the host from `tests/entrypoint-home-owner.test.mjs`
  (`C8`), and commit
- [x] Give each of Claude Code's shared paths one definition in `scripts/harnesses/claude.mjs` (`C7`), and commit
- [x] Fix `container/variant-home.mjs` and `container/sandbox.sh`, and commit
- [x] Correct `SANDBOX.md` where the fixes change it, and commit
- [x] Run `npm test` and `npm run check-changes`

## Tasks of the third review's findings

The findings `S10`, `C14` and `C16` of the merged review of `41c0c575`. They change the Approach above where they differ
from it:

* The file that keeps what a variant was given is `variant-logins/<branch>`, with no extension, so that its name fits
  whenever the name of the variant's home does (`S10`)
* What a new database takes of its source is read before the database is made, so that a failure of the source names the
  source (`C14`)

- [x] Add the tests of `S10`, `C14` and `C16`, and move the tests of the wrapper and the helper to the new name of the
  state file, and commit
- [x] Fix `container/variant-home.mjs` and `container/sandbox.sh`, and commit
- [x] Correct `SANDBOX.md`, and commit
- [x] Run `npm test` and `npm run check-changes`

## Task of the run on a host with Docker

`tests/sandbox-variant.test.mjs` failed on a host with Docker: the project of `containerProject` in
`tests/wrapper-fixture.mjs` holds no `container/harnesses/`, so for a project with OpenCode and Codex, Docker made
their files that the wrapper mounts as directories owned by root, and the test could not remove its directory.

- [x] Copy `container/harnesses/` into the project of `containerProject`, and commit
- [x] Run `tests/sandbox-variant.test.mjs` on a host with Docker, `npm test` and `npm run check-changes`

## Verification

- [x] `npm test` passes in the sandbox, where the tests that need Docker are skipped
- [x] `npm run check-changes` passes
- [x] The human runs `tests/sandbox-variant.test.mjs` on a host with Docker, and it passes (R8)

## Commit Points

- [x] `feature-0181` commit of the tests of tasks 1 to 4, before the code they cover
- [x] `feature-0181` commit of the harness member, the helper, the wrapper and the compose file
- [x] `feature-0181` commit of `SANDBOX.md`, `HARNESSES.md`, `CONTRIBUTING.md`, `COMMANDS.md` and `ORCHESTRATOR.md`
