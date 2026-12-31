# Setting up a project

How a project installs the kit, keeps its git hooks, sets its settings, replaces or adds roles, and updates to a
newer kit.

## Installing it into a project

The kit is the package `agentrite` on the npm registry, and a project adds it by its name:

```sh
npm install --save-dev agentrite
```

npm writes the package, with a range from the version it installed, under `devDependencies` of the project's
`package.json`, and the version, its address on the registry and an integrity hash into `package-lock.json`. The kit
assumes npm: `init` reads `package-lock.json`, and the sandbox's image installs from it.

Then set the project up from its root, naming only the harnesses it uses:

```sh
npx agentrite init claude opencode
```

A project whose default branch is not `master` names it:

```sh
npx agentrite init --default-branch main claude opencode
```

It prints each file it wrote, changed or skipped. It writes, and in a sandbox-only project, as said below, only some
of them:

| File                          | What it is for                                                                                         | In a sandbox-only project |
|-------------------------------|--------------------------------------------------------------------------------------------------------|---------------------------|
| `agentrite.json`              | The project's settings, which the kit's commands read. See "The project's settings"                    | Written                   |
| `.claude/agents/*.md`         | For `claude`: a wrapper per role for Claude Code, pointing at the role's file                          | Not written               |
| `.opencode/agents/*.md`       | For `opencode`: the same for OpenCode                                                                  | Not written               |
| `.codex/agents/*.toml`        | For `codex`: the same for Codex, as its custom agents                                                  | Not written               |
| `.junie/agents/*.md`          | For `junie`: the same for Junie, as its custom agents                                                  | Not written               |
| `.agents/agents/*.md`         | For `agy`: the same for Antigravity CLI, as its custom agents                                          | Not written               |
| `.github/agents/*.agent.md`   | For `copilot`: the same for Copilot CLI, as its custom agents                                          | Not written               |
| `.agentrite/instructions.md`  | The list of the instruction files in use, which the kit writes from `agentrite.json`                   | Not written               |
| `.reviews/.gitignore`         | Keeps the review findings in `.reviews/` out of git. Committed, and not edited                         | Not written               |
| `AGENTS.md`                   | The project's agent instructions, pointing at the list of the files in use                             | Not written               |
| `CLAUDE.md`                   | Imports the kit's `process.md`, the project's standards and `AGENTS.md`                                | Not written               |
| `opencode.json`               | For `opencode`: loads `process.md` and the standards. Amended if present                               | Not written               |
| `.codex/config.toml`          | For `codex`: tells Codex to read `process.md` and the standards. Written only when missing             | Not written               |
| `.junie/AGENTS.md`            | For `junie`: tells Junie to read `process.md` and the standards. Written only when missing             | Not written               |
| `.agents/AGENTS.md`           | For `agy`: tells Antigravity CLI to read `process.md` and the standards. Written only when missing     | Not written               |
| `sandbox.sh`                  | The shim that runs the kit's sandbox from the project root. See "Before the first run" in `SANDBOX.md` | Written                   |
| `sandbox/compose.project.yml` | The project's half of the sandbox configuration                                                        | Written                   |
| `.git/hooks/commit-msg`       | The hook that refuses a commit message the standards forbid. See "Git hooks"                           | Not written               |
| `.git/hooks/reference-transaction` | The hook that refuses to move a branch to a commit with a forbidden trailer. See "Git hooks"      | Not written               |

* Every generated file is the project's own once written, and the project may edit any of them, but for the list
  `.agentrite/instructions.md`, which `refresh` writes as `agentrite.json` gives it, and `.reviews/.gitignore`, which
  `refresh` writes as the release has it. Both are committed, as the wrappers are, and `.reviews/.gitignore` is not
  committed where the project's own `.gitignore` ignores `.reviews/` already
* The role files the wrappers point at, and the standards the list and `CLAUDE.md` name, are the kit's, as the default
  `agentrite.json` names them. See "Replacing a role or the standards"
* A project without the sandbox runs `npx agentrite init --no-sandbox claude opencode`, which leaves out `sandbox.sh`,
  `sandbox/compose.project.yml` and `.dockerignore`, as "agentrite init" in `COMMANDS.md` says, and writes `sandbox` as
  `false` in `agentrite.json`
* A project that uses the sandbox alone, without the change process in `changes/`, the roles or the orchestrator, is a
  sandbox-only project, and runs `npx agentrite init --sandbox-only claude opencode`. It gets `agentrite.json`,
  `sandbox.sh`, `sandbox/compose.project.yml` and `.dockerignore`, and nothing of the process: no wrapper, no list, no
  `.reviews/.gitignore`, no
  `AGENTS.md`, `CLAUDE.md`, `opencode.json`, `.codex/config.toml`, `.junie/AGENTS.md` or `.agents/AGENTS.md`, no
  `check-changes` script in `package.json` and no hook. `init` writes `process` as `false`, `sandbox` as `true` and
  `orchestrator` as `false` in `agentrite.json`, and the harnesses as `harnesses`. Its sandbox runs on a branch given by
  its name, as "Running on a branch without the change process" in `SANDBOX.md` says. The whole package is installed,
  the commands of the process among them
* `init` never regenerates one: a file it would create that already exists is left as it is and reported as skipped, so
  running it again only adds what is missing. In a project that has its `agentrite.json`, that is `npx agentrite init`
  with no argument
* The OpenCode wrappers are written with `mode: all`, which makes each role both a primary agent and a subagent. The
  roles are therefore also offered among the primary agents in OpenCode's own interface
* The Codex wrappers are custom agents of Codex, which Codex only ever spawns as subagents: it has no option that starts
  a session as one. `agentrite run` and the orchestrator therefore tell a run of Codex its role in its prompt, which
  opens with the role and the path of its file, and the wrappers serve the subagents a session of Codex spawns. A model
  pinned in a Codex wrapper holds for such a subagent alone, and not for the run that `agentrite run` starts
* The Junie wrappers are custom agents of Junie, which `agentrite run` and the orchestrator start a run as, with
  `--agent <role>`
* The Antigravity CLI wrappers are custom agents of Antigravity CLI, in `.agents/agents/`. `agentrite run` and the
  orchestrator tell a run of it its role in its prompt, which opens with the role and the path of its file, as for
  Codex, and the wrappers serve the subagents a session of it spawns
* The Copilot CLI wrappers are custom agents of Copilot CLI, in `.github/agents/`, which `agentrite run` and the
  orchestrator start a run as, with `--agent=<role>`
* `init` refuses to run, writing nothing, when `package.json` has no `name`, unless the project is without the sandbox:
  `--no-sandbox`, or `sandbox` `false` in its `agentrite.json`

The files a project is expected to edit are these:

* `agentrite.json`, where a setting is not what the project has. See "The project's settings"
* `AGENTS.md` has a marked section for where things are, which command to run and how an agent acts in the project, such
  as how its tests run, and keeps only that: a rule on what the committed result must look like goes in a standards
  file, as "Replacing a role or the standards" says, and what holds for every project is in the files the list names.
  The three sections above it, Development Guidelines, Roles and Changes in this project, are what make the kit's
  instructions reach an agent, and are best kept. See "How the kit's instructions reach an agent"
* `sandbox/compose.project.yml` holds the Compose project and image names, both derived from the `name` in
  `package.json`, the `PLAYWRIGHT_VERSION` build argument when the project has Playwright, the memory and CPU limits,
  and the project's `ALLOWLIST`. The allowlist lists only what the project needs beyond what the kit admits itself.
  See "Reaching more hosts" of [`SANDBOX.md`](SANDBOX.md)
* The role wrappers, to pin a model per role

`CLAUDE.md` is best left as written, and what it must keep is in "How the kit's instructions reach an agent".
`sandbox.sh`, `.agentrite/instructions.md` and `.reviews/.gitignore` are not files to edit, and of what a project adds
to a role wrapper
only a pinned model lasts. See "Updating a project to a newer kit".

A file that already exists:

* When `AGENTS.md` already exists, `init` leaves it untouched and prints the three sections it would have written,
  ready to be pasted in. An agent does not see the kit's instructions until the existing file holds them, so paste
  in whichever it lacks. When the file does not name `.agentrite/instructions.md`, `init` says so in a notice after
  the sections. See "How the kit's instructions reach an agent"
* When `CLAUDE.md` already exists, it is left untouched too, and must hold the lines
  `@node_modules/agentrite/process.md`, `@` and the path of each file of the project's standards, and `@AGENTS.md`. With
  `claude` or `copilot` among the harnesses, `init` prints a notice that names the ones it lacks. See "How the kit's
  instructions reach an agent"
* When `opencode.json` already exists, with `opencode` among the harnesses, `init` amends it as said below, or leaves
  it with a notice when it cannot
* When `.codex/config.toml` already exists, with `codex` among the harnesses, it is left untouched, and `init` prints a
  notice when its text does not name `node_modules/agentrite/process.md` and every path of the project's standards. See
  "How the kit's instructions reach an agent"
* When `.junie/AGENTS.md` already exists, with `junie` among the harnesses, it is left untouched, and `init` prints a
  notice when its text does not name `node_modules/agentrite/process.md` and every path of the project's standards. See
  "How the kit's instructions reach an agent"
* When `.agents/AGENTS.md` already exists, with `agy` among the harnesses, it is left untouched, and `init` prints a
  notice when its text does not name `node_modules/agentrite/process.md` and every path of the project's standards. See
  "How the kit's instructions reach an agent"
* An existing `sandbox/compose.project.yml` is left as it is

`init` also amends three files, adding only what is missing:

* `package.json` gains a `check-changes` script, unless it has one, keeping every other key, their order and the
  indentation:

  ```json
  "scripts": {
    "check-changes": "node node_modules/agentrite/scripts/check-changes.mjs"
  }
  ```

* `.dockerignore` is written when there is none. When it keeps any file of the kit's `container/` directory out of
  the build context, whatever its patterns, the exception is appended, so that the image build can reach the kit.
  Otherwise the file is left alone
* `opencode.json`, with `opencode` among the harnesses, is written when there is none. When it is a JSON object,
  whichever of `node_modules/agentrite/process.md` and the paths of the project's standards its `instructions` list
  lacks are added at the end of it, `process.md` first and the standards in the order of `standards`, or the list is
  added with all of them, keeping every other key, their order and the indentation. When it cannot be amended, because
  it cannot be read, is not JSON, is not a JSON object, or has an `instructions` that is not a list, it is left with a
  notice of what to add by hand. One that loads all of them already is left alone

A project whose `.dockerignore` excludes `node_modules` must let that one directory's files back in:

```
node_modules
!node_modules/agentrite/container/**
```

The exception names the files rather than the directory: `!node_modules/agentrite/container` alone does
not bring back a kit file that a pattern excluded by name.

A project that depends on Playwright gets a sandbox with its browser:

* `init` takes the version from `package-lock.json` and writes it into `sandbox/compose.project.yml` as the
  `PLAYWRIGHT_VERSION` build argument. When the lockfile resolves no `playwright`, `init` writes the compose file
  without the argument, and the sandbox is built without a browser. `init` exits 0 either way
* The browser is in the image when the project's compose file gives `PLAYWRIGHT_VERSION` under
  `services.sandbox.build.args`, and not otherwise: the build argument alone decides
* A project that starts using Playwright adds the argument by hand, as the version its `package-lock.json`
  resolves, and one that stops removes it, and both rebuild with `./sandbox.sh --in-place --rebuild`. `init` and
  `refresh` never rewrite `sandbox/compose.project.yml`, which is the project's own

`init` fills in the templates in the kit's `templates/project/`, which ship in the package, at
`node_modules/agentrite/templates/project/`. A project set up or repaired by hand starts from the same
files, filling in each `{{placeholder}}` itself.

### How the kit's instructions reach an agent

A harness loads the kit's `process.md` and the project's standards into every session, and an agent finds the role files
from `AGENTS.md`, because of what six files of the project hold. The standards are the files that `standards` in
`agentrite.json` names, which is `node_modules/agentrite/standards.md` alone unless the project changed the list, and
the paths below are those of a project that did not. For another list, each of the files below but `AGENTS.md` holds
every path of it, after `process.md` and in the order of the list, each in the form it gives the kit's `standards.md`.
Each file, what it must hold, and the harness that reads it:

* `AGENTS.md`, read by Claude Code, OpenCode, Codex, Junie, Antigravity CLI and Copilot CLI: the sections Development
  Guidelines, Roles and Changes in this project, as `init` writes them. They call the files that
  `.agentrite/instructions.md` names required reading, link that list, and name no role file and no standards file
  themselves. `init` and `refresh` print a notice for an `AGENTS.md` that is missing or does not hold the text
  `.agentrite/instructions.md`
* `CLAUDE.md`, read by Claude Code and Copilot CLI: the lines `@node_modules/agentrite/process.md`,
  `@node_modules/agentrite/standards.md` and `@AGENTS.md`, each on a line of its own and outside a code span or a fenced
  block. From them both load `process.md`, the standards and `AGENTS.md` into every session, and Copilot CLI reads
  `AGENTS.md` by itself too. With another list, a line `@` and the path for each file of it stands in the place of the
  second line. Where the list does not hold the kit's `standards.md`, the line `@node_modules/agentrite/standards.md` is
  removed, since it would load the kit's rules beside the project's own; `init` and `refresh` print a notice for it
* `opencode.json` at the project root, read by OpenCode, and needed only with `opencode` among the harnesses:
  `node_modules/agentrite/process.md` and `node_modules/agentrite/standards.md` in its `instructions` list. From it
  OpenCode loads `process.md` and the standards into every session, beside `AGENTS.md`, which it reads by itself. With
  another list, its paths stand in the place of the second, as for `CLAUDE.md`, and the kit's is removed where the list
  does not hold it. A list that `init` amends gains the paths it lacks at its end, so it may hold them in another order
  than `standards`, which gives no file precedence
* `.codex/config.toml`, read by Codex, and needed only with `codex` among the harnesses: a `developer_instructions` that
  tells Codex to read `node_modules/agentrite/process.md` and `node_modules/agentrite/standards.md` before anything
  else. Codex reads `AGENTS.md` by itself, and the developer instructions point at the files rather than hold them, as
  the role wrappers point at the roles. With another list, its paths stand in the place of the second, and the kit's is
  removed where the list does not hold it, as for `CLAUDE.md`. Two things of Codex's own hold for it:
    * Codex loads `.codex/config.toml` and `.codex/agents/` only in a project the developer marked trusted in their own
      configuration of Codex, as Codex asks at its first interactive start in the project. In a project that is not
      trusted it reads `AGENTS.md` alone. The kit does not write the developer's configuration and does not check the
      trust. In the sandbox the project is trusted for every run, as "Logging in" of Codex's section of
      [`HARNESSES.md`](HARNESSES.md#codex) says
    * The project's `developer_instructions` replaces one that the developer's own configuration of Codex sets, rather
      than adding to it
* `.junie/AGENTS.md`, read by Junie, and needed only with `junie` among the harnesses: a Markdown file that tells Junie
  to read `node_modules/agentrite/process.md` and `node_modules/agentrite/standards.md` before anything else. Junie
  reads the project's `AGENTS.md` too, and this file points at the files rather than holds them, as the role wrappers
  point at the roles. With another list, its paths stand in the place of the second, and the kit's is removed where the
  list does not hold it, as for `CLAUDE.md`. The developer may keep their own text in it, so one that exists is judged
  by its text and never changed. Junie loads `.junie/AGENTS.md`, `AGENTS.md` and `.junie/agents/` only in a project it
  trusts, which on the host is the developer's to grant. The kit does not check the trust. In the sandbox the project is
  trusted for every run, as "Logging in" of Junie's section of [`HARNESSES.md`](HARNESSES.md#junie) says

* `.agents/AGENTS.md`, read by Antigravity CLI, and needed only with `agy` among the harnesses: a Markdown file that
  imports `node_modules/agentrite/process.md` and `node_modules/agentrite/standards.md`, each as `@[label](../path)`,
  relative to the file. Antigravity CLI reads the project's `AGENTS.md` too. With another list, an import of each file
  of it stands in the place of the second. A file names a path here where it holds it as the target of a link from the
  file, whether the link is an import or stands in a sentence. One that exists is judged by its text and never changed.
  How Antigravity CLI is logged in, what Google's terms allow and where its telemetry is turned off are in [its section
  of `HARNESSES.md`](HARNESSES.md#antigravity-cli)

The list `.agentrite/instructions.md`, which the kit writes from `agentrite.json` with `init` and `refresh`, names by
their paths from the project root, each linked: the kit's `process.md`, each file of the standards in the order of
`standards`, and the file of each role, the four core roles first and then the roles of the project's own. It says that
these are the files whose instructions hold in the project, that the standards are the project's whole set of rules on
how text, documentation, commits, code and tests are written, and that the list is not edited by hand. The harnesses do
not load it. It is there for an agent that reads files itself, from `AGENTS.md` or from a kit role file, which sends it
to the standards and to the other role files by the list.

The three lines of `CLAUDE.md` with the default list are shown here in a block. In the file they are not in one, since
Claude Code does not read a line inside a fenced block or a code span:

```
@node_modules/agentrite/process.md
@node_modules/agentrite/standards.md
@AGENTS.md
```

With a standards file of the project's own beside the kit's, as `standards.project.md`, there are four: the line
`@standards.project.md` follows the line of the kit's `standards.md`.

The `opencode.json` that `init` writes into a project that has none:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "instructions": [
    "node_modules/agentrite/process.md",
    "node_modules/agentrite/standards.md"
  ]
}
```

The `.junie/AGENTS.md` that `init` writes into a project that has none:

```markdown
# The kit's instructions

Before anything else, read the files below in the project root and follow them. They hold the project's process and
its standards.

- node_modules/agentrite/process.md
- node_modules/agentrite/standards.md
```

The `.agents/AGENTS.md` that `init` writes into a project that has none names the same files, each imported with the
form `@[label](../path)` that Antigravity CLI reads, as `@[process.md](../node_modules/agentrite/process.md)`.

The `.codex/config.toml` that `init` writes into a project that has none:

```toml
developer_instructions = """
Before anything else, read the files below in the project root and follow them. They hold the project's process \
and its standards.

- node_modules/agentrite/process.md
- node_modules/agentrite/standards.md
"""
```

* `init` puts these into each of the files it writes, and into an `opencode.json` it can amend. For an `AGENTS.md`, a
  `CLAUDE.md`, a `.codex/config.toml`, a `.junie/AGENTS.md` or a `.agents/AGENTS.md` that exists, and for an
  `opencode.json` it cannot amend, it only prints a notice of what is missing. The project then adds that by hand
* No harness reports a file that lacks them. There is no error: a session starts without the kit's instructions in its
  context, and reads them only if the model follows the link to the list in `AGENTS.md`, and from it to the files
* `refresh` never adds them to `CLAUDE.md`, `opencode.json`, `.codex/config.toml`, `.junie/AGENTS.md` or
  `.agents/AGENTS.md`. It prints a notice on each run for as long as one of them lacks them, so a project that leaves
  them out on purpose gets that notice on every `refresh`
* A file names a path only where the path stands whole, and not where it is the end of a longer path: a file that names
  `node_modules/agentrite/standards.md` alone does not name a `standards.md` at the project root. The notice of `init`
  and `refresh` on a file that lacks a path names every line or path it lacks. Where a path of `standards`, or a longer
  path a file holds that ends in it, holds a space or begins with `@` or `-`, whether a file names that path is judged
  as a best effort, for this notice and for the one on the kit's `standards.md`: a notice may be missing, or be one too
  many
* Where no path of `standards` is the kit's `standards.md`, `init` and `refresh` print a notice for each of the five
  files that still names it, which names the files of the list. Where the list holds the kit's file, written with or
  without `./`, there is none. Like the other notices on these files, both are printed only for a file of a harness that
  `harnesses` names

### On a fresh clone

A fresh clone of a project has no kit. `npm ci` installs it with the project's other dependencies, at exactly the
release and integrity hash `package-lock.json` records, and fails rather than install anything else.

Installing and updating are `npm ci` and `npm install`, which run on the host and inside a project's sandbox alike:
the sandbox admits the hosts they need itself. See "Reaching more hosts" of `SANDBOX.md`. A project's `sandbox.sh`
runs the wrapper from `node_modules`, though, so a fresh clone needs `npm ci` on the host before its sandbox can
start.

A clone does not copy git's hooks, so a fresh clone has no `commit-msg` or `reference-transaction`
hook until `npx agentrite refresh` writes them. See [Git hooks](#git-hooks).

The kit is a development dependency. An install that leaves those out, as `npm ci --omit=dev` and an `npm ci` with
`NODE_ENV=production` do, installs no kit, and `npx agentrite` and `npm run check-changes` do not run there. A job
that runs the change check therefore installs with a plain `npm ci`.

### Shell shorthands (optional)

To type less, add these two lines to `~/.zshrc` or `~/.bashrc`:

```sh
alias agrt='npx --no-install agentrite'
orch() { ./sandbox.sh "$1" npx agentrite orchestrate "$@" --skip-permissions; }
```

`agrt units --open` then stands for `npx agentrite units --open`. From the project's root, `orch 0029` starts a run of
the orchestrator in the sandbox and `orch 0029 --resume` resumes it.

With nothing to set up, `npx agrt` is short for `npx agentrite` in a project with the kit installed.

## Git hooks

The kit puts two git hooks in a project:

| Hook                    | When git runs it                                             | What it refuses |
|-------------------------|--------------------------------------------------------------|-----------------|
| `commit-msg`            | After a commit message is written, before the commit is made | A message that holds a trailer the standards forbid, `Co-Authored-By` or `Claude-Session`, by the checker of [check-commit-message](COMMANDS.md#check-commit-message) |
| `reference-transaction` | Before a ref is changed, by whatever command                 | A move of a local branch to a commit that holds such a trailer and is not known yet, by the checker of [check-branch-commits](COMMANDS.md#check-branch-commits) |

When `commit-msg` refuses, git makes no commit and shows what the hook printed.

Each hook is written into the hooks directory that git uses for the project: `.git/hooks` unless the project sets
`core.hooksPath`, which git then reads in its place, a directory outside the project included. In a linked worktree
it is the hooks directory of the repository the worktree belongs to. `init` and `refresh` print its path relative to
the project root when it is under it, as `.git/hooks/commit-msg`, and as it is otherwise.

A hook is a shell script the owner may execute. Its second line is the kit's mark:

```sh
# agentrite: commit-msg hook
# agentrite: reference-transaction hook
```

`commit-msg` finds the top of the work tree that git runs it in, and runs
`node <top>/node_modules/agentrite/container/check-commit-message.mjs` with the path git gives it, so it uses the kit
installed in that work tree. When it cannot run its command it refuses the commit too, and says which of the two it is
and what to do, with its own name before the colon:

* `commit-msg: the commit message checker is not at <path>.`, when the work tree has no kit under `node_modules`. Its
  dependencies are installed in that work tree, as with `npm ci`, and the commit is made again. Each worktree needs its
  own, as the project's other commands do
* `<hook>: node is not on the PATH that git gives the hook, ...`, when git was started with a `PATH` that holds no
  `node`, as a git client outside a terminal may be. `node` is made reachable from git, and the commit is made again

`reference-transaction` checks the branches, the refs under `refs/heads/`, and no commit as it is made. A commit is
**known** when a local branch or a remote-tracking ref reaches it before the change, the refs under
`refs/remotes/sandbox/` apart, where the sandbox's wrapper fetches the commits of a unit run. When a command would move
or create a branch so that it reaches commits that are not known, as `commit`, `commit --amend`, `merge`,
`cherry-pick`, `revert`, `rebase`, `reset`, `branch`, `update-ref`, `symbolic-ref` and a `fetch` into a branch may, the
hook checks the
message of each of them by the rule of `commit-msg`. When one holds a forbidden trailer, no ref of the change is
changed and the command fails, whatever options it was given, `--no-verify` and `-n` among them.

It refuses nothing else. A deletion of a branch, a change of another ref, as a tag, the stash, a remote-tracking ref or
a detached `HEAD`, and a move to known commits are let through, so that a pull of a colleague's commit that holds the
trailer is not refused, and neither is a branch made at such a commit. A commit on a detached `HEAD` is checked when a
branch is moved to it.

A symbolic branch, as `git symbolic-ref refs/heads/<name> <ref>` makes, is a local branch too, and the commits it
reaches are known. One made onto a ref outside `refs/heads/` that exists is checked, as it is made, by the commit that
ref names, with git 2.46 or later, since an older git does not ask the hook about a symbolic ref. One made with its ref
in one change is not checked, nor is that ref moving later, and the commits it then brings are known.

Its refusal names, for each branch, each commit with its abbreviated id and subject and each offending line with its
number in the message:

```
main would take commits whose messages hold a trailer the standards forbid:
  1a2b3c4 Add a thing
    line 3: Co-Authored-By: Claude <noreply@anthropic.com>
The standards forbid the trailers Co-Authored-By and Claude-Session, even when a harness asks for them, so
main was not moved. Make these commits again without those lines, a commit just made by running its command
again without them. Do not skip this check, as with --no-verify: the standards forbid that too.
```

A refused command leaves what git wrote before it asked the hook: a refused `git merge` leaves the merged files in the
work tree and the index, and a refused rebase stays in progress with the branch where it was, until
`git rebase --abort` ends it.

The hook starts `node` only when there are commits to check, so that a command that brings none works with no `node` on
the `PATH` and with no kit under `node_modules`. It takes the checker of the kit installed in the work tree. When there
are commits to check and it cannot run the checker, it refuses the change, as `commit-msg` refuses a commit:

* `reference-transaction: the commit message checker is not at <path>.`, when the work tree has no kit under
  `node_modules`. Its dependencies are installed there, as with `npm ci`, and the command is run again
* `reference-transaction: node is not on the PATH that git gives the hook, ...`. `node` is made reachable from git,
  and the command is run again
* `reference-transaction: the commit message check could not run to its end: node ended with status <status>.`, when
  `node` or the checker fails, as where a package of the kit is incomplete. What is printed above it is mended, and the
  command is run again

Git before 2.28 does not run this hook, and `commit-msg` is then the only check of the trailers. Where `init` or
`refresh` writes or keeps the kit's hooks and the git it runs is older, it prints a notice that says so and that a git
of 2.28 or later runs the hook. The notice changes neither what else they write nor their exit status.

What `init` and `refresh` do with each hook:

* `init` writes the hook where nothing is at its path, making the hooks directory when it is missing, and prints
  `wrote <path>`. A file already there, of whatever content, it leaves as it is, and prints
  `skipped <path>, which exists`
* `refresh` writes the hook where nothing is at its path, and prints `wrote <path>`. A regular file that holds the
  mark as a line of its own is the kit's: it rewrites it as this release writes it, and makes it executable, printing
  `refreshed <path>`, or `up to date <path>` when there was nothing to change. Anything else at the path, a file
  without the mark or a symbolic link among it, is the project's own: it leaves it as it is, prints no line for it,
  and prints a notice that the hook at that path is not the kit's, that what the hook checks is then not checked unless
  that hook calls what the notice names, as below, and that this section says how
* Outside a git repository neither writes a hook. Each prints one notice that no hook was written and why, that the
  project is not inside a git repository or that git could not be run, with what git said. The notice changes
  neither what else they write nor their exit status
* Where git's hooks directory is the sandbox image's, which belongs to root and cannot be written, the `commit-msg`
  and `reference-transaction` hooks are the image's, and each of the two commands keeps its behavior for them. An image
  built by a kit that had no `reference-transaction` hook holds none, and each prints a notice that none was written and
  why, and that an image built from this version of the kit holds it. The notice changes neither what else they write
  nor their exit status
* `refresh` also removes the `pre-commit` hook that an earlier kit wrote, a regular file that holds the line
  `# agentrite: pre-commit hook`, and prints `removed <path>`. Anything else at that path, a file without the line or a
  symbolic link among it, it leaves as it is, with no line and no notice. `init` neither writes nor removes such a hook

A project with a hook of its own keeps it, and calls the kit from it, from the top of the work tree:

```sh
node node_modules/agentrite/container/check-commit-message.mjs "$1" || exit 1
```

for `commit-msg`, and

```sh
node_modules/agentrite/container/hooks/reference-transaction "$@" || exit 1
```

for `reference-transaction`, as the only command of the hook that reads its standard input, which the kit's hook takes
the changed refs from.

A project that does not want a hook puts a file of its own at its path, which `refresh` then leaves as it is.

A sandbox-only project gets no hook: neither `init` nor `refresh` writes, reads, removes or notices one there, and a
hook a project has is left as it is. The trailer checks enforce a rule of the kit's standards, which such a project has
not taken on, and the sandbox runs no `commit-msg` and no `reference-transaction` hook for it either.

`git commit --no-verify` skips `commit-msg`, and not `reference-transaction`. A commit that git makes
without running `commit-msg`, as some steps of `cherry-pick`, `revert` and `rebase` do, is checked by
`reference-transaction` alone, when a branch is moved to it. The standards forbid skipping a hook. The hooks in the
sandbox are the image's, and the clone's are not run there. See "Commit messages" in [`SANDBOX.md`](SANDBOX.md).

## Using Prettier or another formatter

A project that uses Prettier keeps it off Markdown, with this line in the `.prettierignore` at its root:

```
*.md
```

By default, Prettier uses one `.prettierignore` at a time: the `prettier` command takes the one in the directory it runs
in, and the plugins of IntelliJ and VS Code search for one. Run the command at the root, or pass the file with
`--ignore-path`. A project with more than one such file puts the line in each.

Without the line:

* Prettier with `proseWrap` set to `always` or `never` can join `@` lines of `CLAUDE.md`, which have to stand on a
  line each. `refresh` then says that `CLAUDE.md` does not load the kit's instructions, and the lines are put back by
  hand
* Prettier changes `.agentrite/instructions.md`, and with some settings the role wrappers too, and `refresh` writes them
  back

Another formatter that would change `CLAUDE.md` or a file that `refresh` writes back is kept off those files in the same
way, by its own settings. Without plugins, Prettier changes no other file that `refresh` writes back.

The kit wraps and checks no Markdown that it did not write. It writes and commits by itself the entries of `record.md`
that `log` with `--message`, `approve`, `cancel`, `complete` and `decide` commit at once, through an index of their own,
each broken at `wrapWidth` of `agentrite.json`, or on one line where it is `null`, and it writes back the files
`refresh` writes. A formatter that wraps the Markdown of the project:

* Uses `wrapWidth` as its width, or with `null` leaves the records unwrapped
* Keeps the form of C39 in [CONTRACTS.md](CONTRACTS.md#c39-a-record-that-a-projects-formatter-rewraps)

With another width, a later commit that runs the formatter may rewrap entries the kit wrote, or a hook that only checks
may refuse the commit the kit makes of an entry, which leaves `record.md` as it was. A formatter that changes more of a
record than where its lines break and a run of spaces between two words can make an entry missing to `complete`, a
review, a decline or a decision unread, or the change check fail.

For a project that wants its Markdown wrapped, [rumdl](https://github.com/rvben/rumdl), the npm package `rumdl`, is an
example. A project pins its version, since its defaults have changed between versions:

```sh
npm install --save-dev --save-exact rumdl@0.4.4
```

with a `.rumdl.toml` at the root that holds, with `line-length` set to `wrapWidth`:

```toml
[global]
enable = ["MD013"]
exclude = [".agentrite/instructions.md"]

[MD013]
line-length = 120
reflow = true
reflow-mode = "default"
stern = true
code-spans = false
code-blocks = false
```

* `npx rumdl fmt` wraps the files it is given, and `npx rumdl check` checks them
* `exclude` keeps rumdl off the list of the instruction files, which may hold a line longer than the width, as for a
  role of an extension, and which `refresh` would write back
* It leaves a paragraph whose lines all fit, and rewraps the whole of a paragraph that holds a line too long, joining
  the spaces between two words into one where it does
* `fmt` breaks no table, code block or heading, while `check` reports a heading longer than the width
* Without `stern = true`, the last word of a heading may run past the width unreported
* `code-spans = false` keeps `check` from reporting a line that only a code span makes too long, which neither the kit
  nor rumdl can break
* `code-blocks = false` keeps `check` from reporting a long line in a code block, which `fmt` does not break

A hook that a project writes to run its formatter is its own, which the kit leaves as it is.

A sandbox-only project does not need the line: the kit writes no Markdown there and checks none.

## The project's settings

A project's settings are in `agentrite.json` at the project root, a JSON object with eleven keys:

| Key             | What it holds                                         | What reads it                                                                               |
|-----------------|-------------------------------------------------------|---------------------------------------------------------------------------------------------|
| `defaultBranch` | The branch that units are cut from and compared with  | Change check, unit run, `approve`, `complete`, `decide`                                     |
| `harnesses`     | The harnesses the project uses, as a list             | `init`, `refresh`, `orchestrate` and `./sandbox.sh`                                         |
| `process`       | `true` with the change process, `false` without it    | `init` and `refresh`                                                                        |
| `sandbox`       | `true` with the sandbox, `false` without it           | `init` and `refresh`                                                                        |
| `bell`          | `true` for a sandbox that rings, `false` for none     | `./sandbox.sh`, at each start                                                               |
| `modelServer`   | `true` to admit the local model server, `false` not   | `./sandbox.sh`, at each start                                                               |
| `standards`     | A list of the paths of the project's standards files  | `init` and `refresh`                                                                        |
| `orchestrator`  | The path of the orchestrator's definition, or `false` | `orchestrate`                                                                               |
| `roles`         | Each role's name, with the path of its file in use    | `init`, `refresh`, `roles`, `run`, `log`, `approve`, `complete`, `decide` and `orchestrate` |
| `extensions`    | The npm packages that extend the kit in the project   | `refresh`, their commands, `approve`, `complete` and `decide`                               |
| `wrapWidth`     | The width of the entries the kit writes, or `null`    | `log`, `approve`, `cancel`, `complete` and `decide`                                         |

The default file, which `npx agentrite config` writes, and `npx agentrite init claude opencode` too:

```json
{
  "defaultBranch": "master",
  "harnesses": ["claude", "opencode"],
  "process": true,
  "sandbox": true,
  "bell": true,
  "modelServer": false,
  "standards": ["node_modules/agentrite/standards.md"],
  "orchestrator": "node_modules/agentrite/orchestrator.json",
  "roles": {
    "specifier": "node_modules/agentrite/roles/specifier.md",
    "planner": "node_modules/agentrite/roles/planner.md",
    "implementer": "node_modules/agentrite/roles/implementer.md",
    "reviewer": "node_modules/agentrite/roles/reviewer.md",
    "review-merger": "node_modules/agentrite/roles/review-merger.md",
    "spec-reviewer": "node_modules/agentrite/roles/spec-reviewer.md"
  },
  "extensions": {},
  "wrapWidth": 120
}
```

* `init` writes the file from its arguments in a project that has none, and `config` writes the default file. The
  default branch is `master` unless `--default-branch` or an edit says otherwise
* The file is committed
* Every key is required. `defaultBranch` is a string that is not empty,
  `harnesses` is a list of one or more of `claude`, `opencode`, `codex`, `junie`, `agy` and `copilot`, in which a name
  given more than once counts once, and `process`, `sandbox`, `bell` and `modelServer` are each `true` or `false`, not a
  string. A key the kit does not know is ignored
* `process` says whether the project uses the change process in `changes/`, with its roles and its orchestrator. It is
  `true` in the file `config` writes and in the one `init` writes without `--sandbox-only`, and `false` in a
  sandbox-only project, which `init --sandbox-only` writes. A file whose `process` and `sandbox` are both `false` is
  refused by every command that reads the whole file, with a message that names both keys and says that a project
  without the process has the sandbox: such a file would leave nothing of the kit set up. In a sandbox-only project
  every other key stays required and is judged as in a project with the process, but `init` and `refresh` write and
  read nothing of the process, as "agentrite init" and "agentrite refresh" in `COMMANDS.md` say, and the sandbox runs
  on a branch given by its name, as "Running on a branch without the change process" in `SANDBOX.md` says
* `bell` says whether the harnesses in the sandbox ring the terminal's bell when they need the developer or stop, as
  "The bell" in `SANDBOX.md` says. It is read at each start of the sandbox, so a change holds from the next start. It
  has no effect outside the sandbox: the harnesses on the host are the developer's, and the kit changes nothing of
  their configuration
* `modelServer` says whether the sandbox's firewall admits the port of the local model server on the host, as "The
  local model server" in `SANDBOX.md` says. Admitting it may also need the host's firewall opened to the sandbox's
  Docker networks, which the kit does not do: see "The host's firewall" there. It is `false` in the file `config` and
  `init` write, and a project that uses a local model server sets it to `true`. It is read at each start of the
  sandbox, so a change holds from the next start, with no rebuild of the image. It has no effect outside the sandbox
* `wrapWidth` is the width the kit breaks the entries that `log`, `approve`, `cancel`, `complete` and `decide` write at,
  a whole number of 100 or more, or `null`, with which each entry is one line. It is `120` in the file `config` and
  `init` write. A value that is neither, as `99` or `"120"`, is refused by every command that reads the whole file,
  naming the file and the key and saying what it must hold. A file that lacks the key is refused the same way. A
  formatter of the project that wraps Markdown uses the same width, as
  [Using Prettier or another formatter](#using-prettier-or-another-formatter) says
* `orchestrator` names the definition that `agentrite orchestrate` runs, or holds `false` for a project that does not
  use the orchestrator, which `init --no-orchestrator` writes. It is `false` or a path, not a string that says
  `false`. The file `config` and `init` write names the kit's default definition, and a project that wants another
  copies it and names the copy, as "The orchestrator" in `ORCHESTRATOR.md` says
* `standards` and `roles` name the kit's own files in the file `config` and `init` write. A project uses another file by
  naming its path instead, or more than one standards file by naming each in `standards`, as "Replacing a role or the
  standards" says. `roles` holds the names of the four core roles, `specifier`, `planner`, `implementer` and `reviewer`,
  each with the path of its file, and the file `config` and `init` write holds the review-merger and then the
  spec-reviewer after them, neither of which any command requires, so that a project may take either out. It may hold
  roles of the project's own besides, as "Adding a role" says. Two or more roles may name the same file, each role then
  getting its wrappers, with that file's description, and its line in the list
* `extensions` is an object from the name of an npm package, of the form `name` or `@scope/name`, to an object, whose
  keys the kit ignores but for `delegations`. That one grants roles of the extension the approval of a unit, its setting
  to `implemented`, the decision on a proposed decline, or some of them: an object with the keys `approve`, `complete`
  and `decide`, or some of them, each the name of a role that `roles` holds, as
  `{ "delegations": { "approve": "epic-approver", "complete": "epic-lander", "decide": "epic-settler" } }`, and any
  other key or value is refused. `approve`, `complete` and `decide` run for such a role with `--role` and `--author`, as
  "Taking a delegation" of [EXTENSIONS.md](EXTENSIONS.md#taking-a-delegation) says. It is `{}` in a project without an
  extension, and in the file `config` and `init` write. What an extension is, and what it takes to be one,
  [EXTENSIONS.md](EXTENSIONS.md) says
* The name of a role of the project's own is one or more words of the lowercase letters `a` to `z`, joined by single
  hyphens, as `security-reviewer`. A name of another form is refused, naming the name and the form. A name that a
  harness has for an agent of its own is refused too, whichever harnesses `harnesses` names and without regard to case,
  because a wrapper of that name and the harness's agent would take each other's place. The names are:

  | Harness         | Its own agents                                                                                                 |
  |-----------------|----------------------------------------------------------------------------------------------------------------|
  | Claude Code     | `Explore`, `Plan`, `general-purpose`, `claude`, `statusline-setup`, `claude-code-guide`, `fork`                |
  | OpenCode        | `build`, `plan`, `general`, `explore`, `compaction`, `title`, `summary`                                        |
  | Codex           | `default`, `worker`, `explorer`                                                                                |
  | Junie           | `junie-cli-docs`                                                                                               |
  | Antigravity CLI | `research`, `browser`, `self`                                                                                  |
  | Copilot CLI     | `explore`, `task`, `general-purpose`, `code-review`, `research`, `rubber-duck`, `security-review`, `rem-agent` |

  The message names the name and the harness. `agentrite roles` and the list `.agentrite/instructions.md` give the four
  core roles first and then the roles of the project's own, in the order of the file
* `standards` is a list of one or more paths, and the project's standards are the files it names, in the order of the
  list. A string that holds one path is read as the list of that one path: no command rewrites it, and none prints a
  notice for it. A list that is empty, or that has an entry which is no path, is refused
* A path in `standards`, `orchestrator` or `roles` is a string that is not empty, relative to the project root, that
  does not lead outside the project, and that names a regular file in the project's working tree. Whether it leads
  outside is judged on the path as it is written, with no symbolic link followed. Whether it names a file is judged with
  symbolic links followed, so a kit linked into `node_modules`, as `npm link` does, is taken
* The file is read by `refresh`, by `init` in a project that has one, by `agentrite roles`, by `agentrite run`, by
  `agentrite orchestrate`, by `agentrite approve`, by `agentrite cancel`, by `agentrite complete`, by
  `agentrite decide`, by `agentrite log`, by the change check, by a command of an extension, and by `./sandbox.sh`.
  Every form of `./sandbox.sh` but `--connect` reads `bell`, `modelServer` and `harnesses` at each start, and judges no
  other key of the file, unless a unit run, or a run on a branch in a sandbox-only project, cuts a branch or makes a new
  clone, which reads the whole file. `--connect` does not read it. Each command named here reads and judges the whole
  file, but for `./sandbox.sh` as just said.
* A command that reads the file refuses in a project that has none, and names `npx agentrite config` as the command that
  writes one. One that reads the whole file refuses a file that is not valid too, also when what is wrong is a key the
  command does not use, and names the file, the key, what is wrong with it and what it must hold. A path that names no
  file is refused so by every command that reads the whole file, also one that does not use it: the message names the
  key, the path and that there is no file at it. Either way it writes and changes nothing and exits with 1. No command
  takes a missing file for the default file, or a missing key for its default value
* A start of `./sandbox.sh` that cuts no branch and makes no new clone judges `bell`, `modelServer` and `harnesses`
  alone, in that order. It
  refuses a project with no file, a file that is not a JSON object, one that lacks `bell` and one whose `bell` is
  neither `true` nor `false`, one that lacks `modelServer` and one whose `modelServer` is neither `true` nor `false`,
  and one that lacks `harnesses` and one whose `harnesses` is not a list of one or more of the kit's harnesses. It
  names the file, the key, what it holds or that it is missing, and what it must hold, starts nothing and exits 1.
  Another key at fault does not stop it

A setting is changed by editing the file by hand. What to run afterwards:

* `defaultBranch`: nothing
* `bell`: nothing. It holds from the next start of the sandbox
* `modelServer`: nothing. It holds from the next start of the sandbox
* `wrapWidth`: nothing. It holds from the next entry the kit writes, and leaves the entries written before as they
  are
* `orchestrator`: nothing. It holds from the next run of `agentrite orchestrate`
* A harness added to `harnesses`: `npx agentrite refresh` writes its wrappers. The wrapper directories that the
  project's `AGENTS.md` lists are the project's to bring up to date. The next start of the sandbox builds its image
  again with the harness, as "Holding a harness version" in `SANDBOX.md` says
* `sandbox` set to `true`: `npx agentrite init` writes the files of the sandbox that are missing
* `extensions` changed: `npx agentrite refresh` judges the extensions, and writes nothing where one is at fault. A grant
  of `delegations`, or its removal, holds once it is committed on the default branch
* A role of the project's own added to `roles`: `npx agentrite refresh` writes its wrappers and the list
* A role taken out of `roles`, or renamed: `npx agentrite refresh` removes the wrappers of the old name, as "agentrite
  refresh" in `COMMANDS.md` says, and writes those of the new one
* A harness taken out, or `sandbox` set to `false`: no command removes a file, and what is left is removed by hand. The
  next start of the sandbox builds its image again without a harness taken out
* `process` set to `false`: `npx agentrite refresh` rewrites `sandbox.sh` as the shim of a sandbox-only project. No
  command removes a file of the process, and what is left, the wrappers, the list and the hooks among it, is
  removed by hand. Until `refresh` is run, the sandbox runs as the shim it has says
* `process` set to `true`: `npx agentrite init` with no argument writes the files of the process that are missing, and
  `npx agentrite refresh` then rewrites `sandbox.sh` as the shim of a project with the process
* The list of `standards`, a path of it or a file in `roles` changed: `npx agentrite refresh` rewrites the wrappers and
  the list, and prints the notices of "agentrite refresh" on a `CLAUDE.md`, an `opencode.json`, a `.codex/config.toml`,
  a `.junie/AGENTS.md` and a `.agents/AGENTS.md` that do not load every file of the new list, or still load the kit's
  `standards.md` though the list no longer holds it. The project changes those files by hand

## Replacing a role or the standards

A project can use a file of its own in the place of the kit's `standards.md`, and in the place of any of the role files
of the kit's four core roles, and keep everything else the kit wires up. It names the file's path, from the project
root, in `standards` or in the role's entry of `roles` in `agentrite.json`, commits the file, and runs
`npx agentrite refresh`. The process in `process.md` is the same in every project and is not replaced. What the shipped
roles do is in
[`ROLES.md`](ROLES.md).

The list of `standards` also takes standards files of the project's own beside the kit's. It says which of three the
project uses:

* the kit's standards as shipped: `["node_modules/agentrite/standards.md"]`
* standards of the project's own in their place, as `["docs/standards.md"]`
* the kit's with the project's own beside them, as `["node_modules/agentrite/standards.md", "standards.project.md"]`

A rule of the project's own goes where what it is about puts it: one on what the committed result must look like, which
the diff and the commits show, in a standards file, and where things are, which command to run and how an agent acts in
`AGENTS.md`. A broken rule of any file of the list blocks `implemented` as a broken rule of the kit's `standards.md`
does, and a rule of `AGENTS.md` does not block.

The kit merges no files and overrides no single rule: a project that disagrees with a rule of the kit's file replaces
that file with its own. The kit settles no contradiction between two files of the list, and the order of the list gives
no file precedence, so a project whose files contradict each other changes one of them.

A role file opens with front matter that holds its description, which is what a harness dispatches the role on and
what `agentrite roles` lists. The front matter opens and closes with a line `---`, and holds the description, and after
it the line `parallelizable` where the role says it, and nothing else. The description is in one of two forms. On one
line:

```markdown
---
description: Reviews a finished change unit against this project's checklist. Dispatch it with the unit directory.
---
```

Or folded, the text on lines indented by two spaces, which are read as one line joined by spaces:

```markdown
---
description: >-
  Reviews a finished change unit against this project's checklist.
  Dispatch it with the unit directory.
---
```

The line `parallelizable: true` or `parallelizable: false` follows the description, in either form:

```markdown
---
description: Reviews a finished change unit against this project's checklist. Dispatch it with the unit directory.
parallelizable: true
---
```

By `parallelizable: true` a role says that it does its work without changing a file that git tracks and without
committing, except for the commits of entries of `record.md` that `npx agentrite log` makes with `--message`. It may
write in paths that git ignores, as its review under `.reviews`. Only a role that says so runs in a group of steps that
run at the same time, as "The definition" of [ORCHESTRATOR.md](ORCHESTRATOR.md) gives, and a role file without the
line is not run in a group. The kit's reviewer says it, and its other roles say `parallelizable: false`. When a group
leaves the working tree changed, the run warns of it and goes on.

A command that reads the front matter refuses a role file without front matter in one of these forms, or with a
`parallelizable` of another value than `true` or `false`, names the file and the form or the values it takes, and
writes nothing. After the front matter, a role file holds:

* first, an instruction to read `process.md` and the project's standards, with a link to `process.md` that works from
  where the file is, such as `node_modules/agentrite/process.md` from the project root. The kit's role files say that
  the standards are the files `.agentrite/instructions.md` names, and a project's can name its own files directly
* what the role is given, what it produces and the status it sets, in terms of the documents of `changes/` and the
  statuses that `process.md` gives: a spec the human approves, a plan where the kind needs one, the work, and a review
  whose blocking findings still open hold back `implemented`. Each role covers one of these, and none is left out

A project's own role file follows the entries of [CONTRACTS.md](CONTRACTS.md) that name the role it replaces, and the
entries that bind every role that writes or relies on a form, for each form it writes or relies on. It may point to an
entry rather than restate it.

The standards files of the list are together the project's whole set of rules on how text, documentation, commits, code
and tests are written: with a list that does not hold the kit's file, the kit's `standards.md` no longer holds in the
project. A broken rule in one of them blocks `implemented` as a broken rule of the kit's does.

* A replaced file gets none of the kit's later improvements to the file it replaces. A new release changes the kit's
  files under `node_modules`, and not the project's
* The file is committed. A unit run of the sandbox works in a clone, which holds only what is committed, and every
  command that reads `agentrite.json` refuses a path that names no file
* What a project adds to a role without replacing it, as "our reviewer also checks the migrations", belongs in the
  project's `AGENTS.md`, which every session reads. The kit has no file for an addition to a role
* Two roles may name one file, as one file for the specifier and the planner. The process still has the two done at
  their own moments, and the file says how to do both

## Adding a role

A project can add roles of its own to the kit's four core roles. An extra role adds no stage and no status: the four
stages of `process.md` and its five statuses stay as they are, and each of the four roles still covers one stage and
moves the unit through the statuses. An extra role runs just before or just after one of the four, within that role's
stage, and moves the unit through none, but for a role of an extension that the project delegates the approval or the
setting to `implemented` to, as "Taking a delegation" of [EXTENSIONS.md](EXTENSIONS.md#taking-a-delegation) says. What
the shipped roles do is in [`ROLES.md`](ROLES.md). Some examples:

| Extra role          | Runs                         | The unit's status while it runs |
|---------------------|------------------------------|---------------------------------|
| A spec reviewer     | After the specifier          | `draft`                         |
| A plan reviewer     | After the planner            | `approved`                      |
| A test writer       | Before the implementer       | `approved` or `in-progress`     |
| A security reviewer | Before or after the reviewer | `in-progress`                   |

It is added by its name and the path of its file in `roles` of `agentrite.json`, after the four core roles, with the
file committed, and then `npx agentrite refresh`, which writes its wrappers for each harness and names it in the list
`.agentrite/instructions.md`. A name is of the form "The project's settings" gives. Removed from `roles`, with
`npx agentrite refresh` run after, its wrappers are removed too.

```json
  "roles": {
    "specifier": "node_modules/agentrite/roles/specifier.md",
    "planner": "node_modules/agentrite/roles/planner.md",
    "implementer": "node_modules/agentrite/roles/implementer.md",
    "reviewer": "node_modules/agentrite/roles/reviewer.md",
    "security-reviewer": "rules/security-reviewer.md"
  }
```

The spec reviewer of the table is one the kit ships, as the file `node_modules/agentrite/roles/spec-reviewer.md`, which
`init` and `config` write into `roles`.

The file of a role from a package, as that of an extension, is installed with the package and not committed.

The file of an extra role opens with the front matter of a role file, and then first with an instruction to read
`process.md` and the project's standards, as "Replacing a role or the standards" says of a role file. It follows the
entries of [CONTRACTS.md](CONTRACTS.md) that bind every role that writes or relies on a form, for each form it writes
or relies on, and may point to an entry rather than restate it. It also says:

* which of the four core roles it runs before or after, what it is given and what it produces. It sets no status: the
  statuses stay with the four roles, and the kit cannot enforce this, so the file must say it. The file of a role that
  takes a delegation says instead which status it sets, by which command, and that of a role that decides says that it
  sets no status, and by which command it decides
* where its findings go, such as to the human, to the role whose work it judged, or to the implementer. They do not
  block `implemented`; what blocks is in `process.md`. A project that wants a check to block makes it part of its
  reviewer, by replacing the reviewer's file
* that it writes at least one entry in the unit's `record.md`, as `as the <name>` with its name as `roles` gives it,
  each time it works on the unit. The kit's reviewer reads the file of each extra role that has such an entry and
  judges the work against it, as it does the files of the specifier, the planner and the implementer. An extra role
  with no entry did not work on the unit, and its file is not read

The kit does not read from a role file at which moment the role runs. An extra role is run at its moment in one of two
ways:

* by the orchestrator, where the project's own definition holds a step of that role, at the place the step has there, as
  [With roles and a definition of the project's own](WORKFLOWS.md#with-roles-and-a-definition-of-the-projects-own) of
  `WORKFLOWS.md` says
* by the human, who dispatches it in a session of the harness or with `npx agentrite run <name> <harness> <unit>`

## Installing an extension

An extension is an npm package that adds commands under `npx agentrite`, and may ship role files. What it may do is
in [EXTENSIONS.md](EXTENSIONS.md). Naming one is trusting it as the kit itself is trusted.

1. Install it: `npm install --save-dev <package>`
2. Name it in `extensions` of `agentrite.json`, as `"<package>": {}`. Installing and naming it grant it no delegation
3. For the roles it ships, add to `roles` the lines its documentation gives
4. Run `npx agentrite refresh`, which judges the extensions and writes the wrappers of the roles
5. Commit `package.json`, `package-lock.json`, `agentrite.json` and what `refresh` wrote

To delegate approving a unit, setting it `implemented` or deciding a proposed decline to a role the extension ships, add
`delegations` beside the extension's name in `extensions`, as its documentation gives, and commit it on the default
branch.

To take one out, remove its name from `extensions` and its lines from `roles`, uninstall the package, run
`npx agentrite refresh` and commit. A line of `roles` whose file is missing is refused by every command that reads the
whole file, so a checkout in which the package is not installed is refused until `npm install` is run.

## Updating a project to a newer kit

Install the newest release:

```sh
npm install --save-dev agentrite@latest
```

That changes only `package.json` and `package-lock.json`, which the project commits like any other change.
`npm outdated` reports when a newer release exists.

What a release changed, and what is worth knowing when updating to it, is in the kit's `CHANGELOG.md`, which after
the install is at `node_modules/agentrite/CHANGELOG.md`. It holds one section per release, newest first. A
project that skips releases reads every section between its old version and the new one.

A project does nothing to move to 9.10.0, but an extension with a command `decide` is at fault until it renames it, as
the kit has a command of that name.

A project does nothing to move to 9.9.0, but one whose `agentrite.json` holds a key `delegations` beside the name of an
extension already. That key was ignored and is now read, as "The project's settings" says: it grants what it holds, or
is refused.

A project with no `agentrite.json` first runs `npx agentrite config`, checks what it wrote against the project,
edits the file where the project differs, and commits it. See "The project's settings".

A project whose `agentrite.json` lacks `standards` and `roles` adds them, as the default file gives them, before any
command that reads the file runs again: until then every such command refuses the file. The two keys, after
`sandbox`:

```json
  "standards": ["node_modules/agentrite/standards.md"],
  "roles": {
    "specifier": "node_modules/agentrite/roles/specifier.md",
    "planner": "node_modules/agentrite/roles/planner.md",
    "implementer": "node_modules/agentrite/roles/implementer.md",
    "reviewer": "node_modules/agentrite/roles/reviewer.md"
  }
```

A `standards` that holds one path as a string stays valid and asks nothing of the project.

A project that keeps rules on what the committed result must look like in its `AGENTS.md`, where a broken one does not
block, moves them into a standards file of its own:

1. Write the file, move those rules into it out of `AGENTS.md`, and commit it
2. Add its path to `standards` in `agentrite.json`, whatever the list holds, after what it holds. A string becomes the
   list of its path and the new one
3. Add the path to the files that load the standards, `CLAUDE.md`, `opencode.json`, `.codex/config.toml`,
   `.junie/AGENTS.md` and `.agents/AGENTS.md`, those the project has, in the form "How the kit's instructions reach an
   agent" gives
4. Run `npx agentrite refresh`, which rewrites the list of the instruction files and names a file of step 3 that does
   not load the new one

A project whose `agentrite.json` lacks the review-merger, which merges the reviews of several reviewers into one, adds
it to `roles` after the four core roles if it wants it, with the file committed and `npx agentrite refresh` run after:

```json
    "review-merger": "node_modules/agentrite/roles/review-merger.md"
```

A project whose `agentrite.json` lacks the spec-reviewer, which reviews the spec of a draft unit before the human
approves it, adds it to `roles` after the four core roles if it wants it, and after the review-merger where `roles`
holds it, with the file committed and `npx agentrite refresh` run after:

```json
    "spec-reviewer": "node_modules/agentrite/roles/spec-reviewer.md"
```

A project whose `agentrite.json` lacks `orchestrator` adds it before any command that reads the file runs again:
until then every such command refuses the file. The line, after `standards`, with `false` for a project that does not
use the orchestrator:

```json
  "orchestrator": "node_modules/agentrite/orchestrator.json",
```

A project whose `agentrite.json` lacks `bell` adds it before any command that reads the file runs again, and before
the sandbox starts again: until then every such command refuses the file, and every start but `--connect` is
refused. The line, after `sandbox`, with `false` for a project that wants no bell:

```json
  "bell": true,
```

A project whose `agentrite.json` lacks `modelServer` adds it before any command that reads the file runs again, and
before the sandbox starts again: until then every such command refuses the file, and every start but `--connect` is
refused. The line, after `bell`, with `true` for a project that uses a local model server:

```json
  "modelServer": false,
```

A project whose `agentrite.json` lacks `extensions` adds it before any command that reads the whole file runs again:
until then every such command refuses the file. A start of the sandbox that cuts no branch and makes no new clone reads
keys of its own alone, and is not refused for it. The line, after `roles`:

```json
  "extensions": {},
```

Where no key follows `roles` in the file, add a comma after the `}` that closes it, and leave out the one after `{}`.

A project whose `agentrite.json` lacks `wrapWidth` adds it before any command that reads the whole file runs again:
until then every such command refuses the file. The line, after `extensions`, with the comma before it added to the
line it follows:

```json
  "wrapWidth": 120
```

A project whose `agentrite.json` lacks `process` adds it before any command that reads the file runs again: until then
every such command refuses the file. A start of the sandbox that cuts no branch and makes no new clone judges `bell`,
`modelServer` and
`harnesses` alone, and is not refused for it. The line, after `harnesses`:

```json
  "process": true,
```

The first start of the sandbox after the update builds its image again, since the image records the release of the
kit it was built from, and the wrapper says so before it builds.

Then bring the kit's own files in the project up to date, from the project root:

```sh
npx agentrite refresh
```

It rewrites the role wrappers of the harnesses that `agentrite.json` names, the list `.agentrite/instructions.md`,
`.reviews/.gitignore`, `sandbox.sh`, and the `commit-msg` and `reference-transaction` hooks when they
carry the kit's mark, as the new release writes them, writes any that are missing, and prints each file as written,
refreshed or up to date. A hook of the project's own
is left as it is, with a notice, as [Git hooks](#git-hooks) says. The list and `.reviews/.gitignore` are committed with
the
wrappers. In a project whose own `.gitignore` ignores `.reviews/`, and that does not track `.reviews/.gitignore` yet,
git does not show that file and there is nothing to commit of it. Without it
those copies stay as an older release wrote them, and nothing says so. In a project whose `agentrite.json` says
`sandbox` `false`, it leaves `sandbox.sh` out, so that one the project removed on purpose is not written back. In a
sandbox-only project it writes `sandbox.sh` alone.

In a project with the process, `refresh` also removes the `pre-commit` hook that an earlier kit wrote, and until it has
run, that hook refuses every commit with `unknown command: wrap`. A hook of the project's own that calls `wrap --check`,
as "Git hooks" gave it before, refuses every commit the same way until the project removes that call. A project that
wants its Markdown kept wrapped sets up a formatter, as
[Using Prettier or another formatter](#using-prettier-or-another-formatter) says.

* A model pinned in a wrapper survives: a line in its frontmatter that opens with `model:` is kept, as written, after
  the kit's own keys. In a Codex wrapper, a line before its `developer_instructions` that opens with the key `model` is
  kept, as written, before that line
* Everything else in a wrapper, and all of the list, of `.reviews/.gitignore` and of `sandbox.sh`, is replaced, other
  keys a project added to the
  frontmatter among them. The wrappers are tracked files, so `git diff` shows what a refresh changed, and git has what
  it replaced
* `AGENTS.md`, `CLAUDE.md`, `opencode.json`, `.codex/config.toml`, `.junie/AGENTS.md`, `.agents/AGENTS.md`,
  `sandbox/compose.project.yml`, `package.json` and `.dockerignore` are never written, and never created
* It reads `CLAUDE.md` with `claude` or `copilot` among the harnesses, `opencode.json` with `opencode`,
  `.codex/config.toml` with `codex`, `.junie/AGENTS.md` with `junie`, and `.agents/AGENTS.md` with `agy`, and after its
  lines prints a notice for each that does not load the kit's instructions, as "agentrite refresh" in `COMMANDS.md`
  says. A project set up before the release that loads them runs `npx agentrite init` with no argument, which writes or
  amends its `opencode.json`, and adds what the notices still name by hand. See "How the kit's instructions reach an
  agent"
* It reads `AGENTS.md` and prints a notice for one that does not name `.agentrite/instructions.md`. An `AGENTS.md` that
  `init` wrote before the list existed lists the kit's `standards.md` and role files itself. Its sections Development
  Guidelines and Roles are replaced by those that `npx agentrite init` with no argument prints, which link the list, so
  that agents are sent to the files `agentrite.json` names
* A path that holds something other than a regular file, such as a symbolic link, is left as it is and named on standard
  error. The other files are still refreshed, and the command exits 1

An improvement found while working in a project is made in the kit's repository, and committed there. The installed
copy under a project's `node_modules` is not a working copy of that repository, and nothing in it reaches there. The
improvement reaches that project, and every other, as a new release that each one updates to as above.
