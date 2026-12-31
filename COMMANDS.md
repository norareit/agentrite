# Commands

Every command a project that installed the kit runs, each with every argument, option and environment variable it
takes.

`npx agrt` runs every command given here as `npx agentrite`.

| Command                                                                                                                                                                                                | What it does                                                   | Section                                                 |
|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|----------------------------------------------------------------|---------------------------------------------------------|
| `npx agentrite init [--sandbox-only] [--no-sandbox] [--no-orchestrator] [--default-branch <name>] <harness>...`                                                                                        | Sets a project up, writing `agentrite.json` from its arguments | [agentrite init](#agentrite-init)                       |
| `npx agentrite init`                                                                                                                                                                                   | Sets a project up again from its `agentrite.json`              | [agentrite init](#agentrite-init)                       |
| `npx agentrite config`                                                                                                                                                                                 | Writes the default `agentrite.json` into a project             | [agentrite config](#agentrite-config)                   |
| `npx agentrite refresh`                                                                                                                                                                                | Judges extensions, brings a project's kit files up to date     | [agentrite refresh](#agentrite-refresh)                 |
| `npx agentrite roles [--json]`                                                                                                                                                                         | Lists the roles of the project                                 | [agentrite roles](#agentrite-roles)                     |
| `npx agentrite units [<number>] [--open \| --status <status>] [--kind <kind>] [--limit <count>] [--json]`                                                                                              | Lists the units of `changes/`, with their status               | [agentrite units](#agentrite-units)                     |
| `npx agentrite log <unit> --author <author> [--role <role>] --text <text> (--message <subject> \| --no-commit)`                                                                                        | Writes an entry of `## Log`, its trace line, maybe a commit    | [agentrite log](#agentrite-log)                         |
| `npx agentrite approve <unit> [--role <role> --author <author>]`                                                                                                                                       | Approves a unit and commits its `record.md` under the lock     | [agentrite approve](#agentrite-approve)                 |
| `npx agentrite cancel <unit> --reason <text> [--by <unit>]`                                                                                                                                            | Cancels a unit and commits its `record.md` under the lock      | [agentrite cancel](#agentrite-cancel)                   |
| `npx agentrite complete <unit> [--force \| --role <role> --author <author>]`                                                                                                                           | Sets implemented if allowed, commits `record.md` under lock    | [agentrite complete](#agentrite-complete)               |
| `npx agentrite decide <unit> <label> (--declined \| --to-be-fixed) --role <role> --author <author>`                                                                                                    | Decides a proposed decline for a delegated role                | [agentrite decide](#agentrite-decide)                   |
| `npx agentrite run <role> <harness> <unit> [--prompt <text>] [--model <id>] [--effort <level>] [--headless] [--skip-permissions] [-- <harness arguments...>]`                                          | Starts a role, keeping sessions and Claude's token apart       | [agentrite run](#agentrite-run)                         |
| `npx agentrite orchestrate <unit> [--definition <file>] [--resume [--stale] [--prompt <text>]] [--role <name>=<harness>/<model>[,<effort>]] [--rounds <name>=<count>] [--skip-permissions] [--follow]` | Takes an approved unit through its roles                       | [agentrite orchestrate](#agentrite-orchestrate)         |
| `npx agentrite runs [<number>] [--limit <count>] [--json]`                                                                                                                                             | Lists the runs of the orchestrator and their state             | [agentrite runs](#agentrite-runs)                       |
| `npx agentrite <command> [<argument>...]`                                                                                                                                                              | Runs a command that an extension of the project adds           | [A command of an extension](#a-command-of-an-extension) |
| `npm run check-changes`                                                                                                                                                                                | Runs the change check, by the project's own command            | [check-changes](#check-changes)                         |
| `node node_modules/agentrite/scripts/check-changes.mjs [<repository root>]`                                                                                                                            | Runs the change check, on the repository root given            | [check-changes](#check-changes)                         |
| `node node_modules/agentrite/container/check-commit-message.mjs <commit message file>`                                                                                                                 | Refuses a commit message with a trailer the standards forbid   | [check-commit-message](#check-commit-message)           |
| `node node_modules/agentrite/container/check-branch-commits.mjs`                                                                                                                                       | Refuses commits with a forbidden trailer, read from stdin      | [check-branch-commits](#check-branch-commits)           |
| `./sandbox.sh [--rebuild] [--mount HOST[:ro]]... UNIT [--variant NAME] [COMMAND...]`                                                                                                                   | Unit's branch, cut if approved or in progress, with tokens     | [sandbox.sh](#sandboxsh)                                |
| `./sandbox.sh [--rebuild] [--mount HOST[:ro]]... --in-place [COMMAND...]`                                                                                                                              | Starts the sandbox on the project root as it is, with tokens   | [sandbox.sh](#sandboxsh)                                |
| `./sandbox.sh [--rebuild] [--mount HOST[:ro]]... --workdir DIR [COMMAND...]`                                                                                                                           | Starts the sandbox on a directory as it is, with tokens        | [sandbox.sh](#sandboxsh)                                |
| `./sandbox.sh --connect UNIT [--variant NAME] [COMMAND...]`                                                                                                                                            | Runs a command beside a unit run that is under way             | [sandbox.sh](#sandboxsh)                                |
| `./sandbox.sh [--rebuild] [--mount HOST[:ro]]... BRANCH [COMMAND...]`                                                                                                                                  | Sandbox-only project: a sandbox on a branch, with tokens       | [sandbox.sh](#sandboxsh)                                |
| `./sandbox.sh --connect BRANCH [COMMAND...]`                                                                                                                                                           | In a sandbox-only project, runs a command beside a run         | [sandbox.sh](#sandboxsh)                                |

## agentrite init

```sh
npx agentrite init [--sandbox-only] [--no-sandbox] [--no-orchestrator] [--default-branch <name>] <harness>...
npx agentrite init
```

Sets a project up, from its root: writes `agentrite.json`, the wrappers of every role `roles` names, the list of the
instruction files in use, `.reviews/.gitignore`, the project's agent instructions, the sandbox's files and the
`commit-msg` and `reference-transaction` hooks, writes or
amends `opencode.json` with `opencode`, writes a missing `.codex/config.toml` with `codex`, writes a missing
`.junie/AGENTS.md` with `junie`, writes a missing `.agents/AGENTS.md` with `agy`, and prints each file it wrote, changed
or skipped. The hooks are written as [Git hooks](SETUP.md#git-hooks) says. The first form is for a project with no
`agentrite.json`, and writes that file from its arguments. The second is for a project that has one, and takes the
harnesses and the sandbox setting from it.

| Argument or option        | What it is                                                                              |
|---------------------------|-----------------------------------------------------------------------------------------|
| `<harness>...`            | `claude`, `opencode`, `codex`, `junie`, `agy` or `copilot`, one or more, for the harnesses the project uses |
| `--sandbox-only`          | For a project that uses the sandbox without the change process, as said below           |
| `--no-sandbox`            | For a project without the sandbox. Leaves out what is only for it, as said below        |
| `--no-orchestrator`       | For a project without the orchestrator. Writes `orchestrator` as `false`                |
| `--default-branch <name>` | The project's default branch, written as `defaultBranch`. `master` when not given       |

In a project with no `agentrite.json`:

* `init` writes the file with the harnesses given, each once and in the order `claude`, `opencode`, `codex`, `junie`,
  `agy`, `copilot` whatever order they were given in, with `process` as `true`, with `sandbox` as `false` when
  `--no-sandbox` is given and `true` when it is not, with `defaultBranch` as the name given, or `master`, with
  `orchestrator` as `false` when `--no-orchestrator` is given and as the kit's default definition,
  `node_modules/agentrite/orchestrator.json`, when it is not, with `bell` as `true`, `modelServer` as `false`,
  `extensions` as `{}` and `wrapWidth` as `120`, a key that holds a whole number of 100 or more or `null`, as
  [agentrite config](#agentrite-config) says, and with `standards` and `roles` naming the kit's own files, as the
  default file does, `standards` as the list of the one path `node_modules/agentrite/standards.md`. `roles` holds the
  four core roles and, after them, the review-merger and the spec-reviewer, with the paths of the kit's
  `roles/review-merger.md` and `roles/spec-reviewer.md`. No command requires either there, and a project may take either
  out
* Before it writes anything, it checks that each path of `standards`, `orchestrator` and `roles` names a file, the paths
  of `standards` in the order of the list and before the others. In a project where the kit is not installed under
  `node_modules`, it refuses as a command that reads an `agentrite.json` whose path names no file does, writes nothing
  and exits 1
* It prints `wrote agentrite.json` first and, at the end, after its notices, the content of the file as it wrote it.
  When `--default-branch` was not given it then prints a notice that `master` was written as the default branch, and
  that a project whose default branch is another changes `defaultBranch` in `agentrite.json`
* `--default-branch` goes at any place among the harnesses. The word after it is the name, whatever that word is, and
  given more than once the last one counts. With no word after it, or with an empty one, `init` prints why and its
  usage, writes nothing and exits 2. The form `--default-branch=<name>` is not taken, and is refused as an unknown
  harness
* With no harness, `init` prints its usage, writes nothing and exits 2

In a project with an `agentrite.json`:

* A `standards` that holds one path as a string is read as the list of that one path, and `init` neither rewrites it nor
  prints a notice for it. One that is neither a string nor a list, a list that is empty, and a list with an entry that
  is no path is refused, as every command that reads the whole file refuses it: `init` names the file, the key, what is
  wrong and what the key must hold, writes nothing and exits 1. See "The project's settings" in `SETUP.md`
* With no argument, `init` writes what is missing for the harnesses the file names, and with `sandbox` `true` for the
  sandbox, prints `skipped agentrite.json, which exists`, and leaves the file as it is
* Given a harness, `--no-sandbox`, `--no-orchestrator` or `--default-branch`, also when the arguments say what the file
  says, it refuses: it writes nothing, exits 1, and says that the settings are read from the file, that a setting is
  changed by editing it, and that `npx agentrite init` with no argument then writes what is missing

`.reviews/.gitignore` holds the two lines `*` and `!.gitignore`, so that git ignores everything in `.reviews/`, where
the roles save their review findings, but that file. The project commits it, unless its own `.gitignore` ignores
`.reviews/` already. `init` writes it when nothing is at its path and leaves what is there otherwise, and prints
`wrote .reviews/.gitignore` or `skipped .reviews/.gitignore, which exists`.

The wrappers, the list `.agentrite/instructions.md`, `CLAUDE.md`, `opencode.json`, `.codex/config.toml` and
`.junie/AGENTS.md` and `.agents/AGENTS.md` follow `standards` and `roles` in `agentrite.json`. Below, the standards
paths are those `standards` names, in the order of the list, which in the default file is
`node_modules/agentrite/standards.md` alone. A file that `init` writes names `node_modules/agentrite/process.md` and
then every standards path, in that order. A file names a path only where the path stands whole, and not where it is the
end of a longer path: one that names `node_modules/agentrite/standards.md` alone does not name a `standards.md` at the
project root. Where a path of `standards`, or a longer path a file holds that ends in it, holds a space or begins with
`@` or `-`, whether a file names that path is judged as a best effort, by `init` and `refresh` alike: a line or a notice
that says a file loads or lacks it may be wrong, and a notice may be missing. Each role's wrappers carry the description
of the role file `roles` gives and point at that file, and
`init` refuses, writing nothing, a role file that does not open with the front matter that "Replacing a role or the
standards" in `SETUP.md` gives, naming the file and the form it must have.

With `opencode` among the harnesses, `init` writes `opencode.json` when nothing is at its path, naming OpenCode's schema
`https://opencode.ai/config.json` and holding all those paths in its `instructions` list, and prints
`wrote opencode.json`. One that is a JSON object it amends, keeping every other key, their order, the indentation and
whether it ends in a line break, and adding no `$schema`: it adds whichever of `node_modules/agentrite/process.md` and
the standards paths its `instructions` list lacks at the end of the list, `process.md` first and the standards in the
order of `standards`, or adds the list with all of them, and prints `changed opencode.json`. One whose list holds all
those paths already, or that is not JSON and whose text holds each of them in quotes, as one with a comment in it can,
it leaves as it is, and prints
`skipped opencode.json, which loads node_modules/agentrite/process.md and <standards paths>`, the paths joined by
` and `. Any other it leaves as it is, and prints `skipped opencode.json, which cannot be amended` and a notice that
says why and names the paths to add by hand: one that cannot be read, is not JSON, is not a JSON object, or has an
`instructions` that is not a list. No state of the file makes `init` refuse, and it writes everything else as it would
have. Without `opencode`, `init` does not read `opencode.json` and prints nothing of it.

With `codex` among the harnesses, `init` writes `.codex/config.toml` when nothing is at its path, with a
`developer_instructions` that tells Codex to read `node_modules/agentrite/process.md` and every standards path before
anything else, and prints `wrote .codex/config.toml`. One that exists it never changes, since it judges a TOML file by
its text and does not amend it. When its text holds all those paths it prints
`skipped .codex/config.toml, which loads node_modules/agentrite/process.md and <standards paths>`. Otherwise, also for
one that cannot be read, it prints `skipped .codex/config.toml, which does not name the kit's instructions` and a notice
that names the paths to add to its `developer_instructions` by hand. Without `codex`, `init` does not read
`.codex/config.toml` and prints nothing of it.

With `junie` among the harnesses, `init` writes `.junie/AGENTS.md` when nothing is at its path, a Markdown file that
tells Junie to read `node_modules/agentrite/process.md` and every standards path before anything else, and prints
`wrote .junie/AGENTS.md`. One that exists it never changes, since the developer may keep their own text in it. When its
text holds all those paths it prints
`skipped .junie/AGENTS.md, which loads node_modules/agentrite/process.md and <standards paths>`. Otherwise, also for one
that cannot be read, it prints `skipped .junie/AGENTS.md, which does not name the kit's instructions` and a notice that
names the paths to add by hand. Without `junie`, `init` does not read `.junie/AGENTS.md` and prints nothing of it.

With `agy` among the harnesses, `init` writes `.agents/AGENTS.md` when nothing is at its path, a Markdown file that
imports `node_modules/agentrite/process.md` and every standards path, each with a line `@[<file name>](../<path>)`,
which Antigravity CLI inlines, and prints `wrote .agents/AGENTS.md`. One that exists it never changes, since the
developer may keep their own text in it. When its text holds each of those paths as the target of a link from the file,
an import or a link in a sentence, it prints
`skipped .agents/AGENTS.md, which loads node_modules/agentrite/process.md and <standards paths>`. Otherwise, also for
one that cannot be read, it prints `skipped .agents/AGENTS.md, which does not name the kit's instructions` and a notice
that names the lines to add by hand. Without `agy`, `init` does not read `.agents/AGENTS.md` and prints nothing of it.

`CLAUDE.md` that exists is left as it is. With `claude` or `copilot` among the harnesses, which both read it, and only
when it lacks one of the lines `@node_modules/agentrite/process.md`, `@<standards path>` of each standards path and
`@AGENTS.md`, `init` prints a notice that names the lines it lacks, once also with both. A line counts when it is
exactly that text, ending in LF or CRLF.

When no path of `standards` is the kit's `standards.md`, written with or without `./`, `init` also prints a notice for a
`CLAUDE.md` that still holds the line `@node_modules/agentrite/standards.md`, with `claude` or `copilot` among the
harnesses, and for an `opencode.json` that still holds `node_modules/agentrite/standards.md` in its `instructions` list,
or in quotes in a file that is not JSON, with `opencode`, and for a `.codex/config.toml`, a `.junie/AGENTS.md` or a
`.agents/AGENTS.md` whose text still holds it, with `codex`, `junie` or `agy`. The harness then loads both sets of
rules. The notice names the files of `standards` and the line or the entry to remove, and `init` removes neither. With
the kit's file in the list there is no such notice.

An `AGENTS.md` that exists is left as it is, and `init` prints the sections it would have written, as "Installing it
into a project" says. When that `AGENTS.md` does not hold the text `.agentrite/instructions.md`, a notice follows: that
agents then do not learn from it which role and standards files the project uses, which the list names, and that
`refresh` does not change `AGENTS.md`. `.agentrite/instructions.md` that exists is left as it is, as every file
`init` would create is.

The notices come in this order: the sections of `AGENTS.md`, the notice of `AGENTS.md` and the list, the lines
`CLAUDE.md` lacks, the kit's standards in `CLAUDE.md`, an `opencode.json` that cannot be amended, the kit's standards in
`opencode.json`, the paths `.codex/config.toml` lacks, the kit's standards in it, the paths `.junie/AGENTS.md` lacks,
the kit's standards in it, the lines `.agents/AGENTS.md` lacks, the kit's standards in it, and last the hooks': that no
hook was written, outside a git repository, or else, where git's hooks directory is the sandbox image's, that none was
written of a hook the image lacks, and then that git is older than 2.28. With `copilot` and without `claude`, the two
notices of `CLAUDE.md` come after those of `.agents/AGENTS.md` instead.

With `--no-sandbox`, or with `sandbox` `false` in the file, `init` writes the role wrappers, the list,
`.reviews/.gitignore`, `AGENTS.md`, `CLAUDE.md` and the hooks, amends `package.json`, writes or amends `opencode.json`
with `opencode`, writes a missing
`.codex/config.toml` with `codex`, writes a missing `.junie/AGENTS.md` with `junie`, writes a missing
`.agents/AGENTS.md` with `agy`, and prints the same lines and
notices for them. It does not write, change or read `sandbox.sh`, `sandbox/compose.project.yml` or `.dockerignore`,
prints no line for any of the three, and leaves one that exists as it is. It runs when `package.json` has no `name`, and
does not read `package-lock.json`. It still refuses, writing nothing, when `package.json` is missing or cannot be read.
The option goes at any place among the harnesses, and given more than once it counts as given once.

`--no-orchestrator` changes only what `init` writes as `orchestrator`, and `init` writes no other file for the
orchestrator either way. The option goes at any place among the harnesses, and given more than once it counts as given
once. The form `--no-orchestrator=<value>` is not taken, and is refused as an unknown harness, as
`--no-sandbox=<value>` is.

`--sandbox-only` is for a project that uses the sandbox without the change process in `changes/`, the roles or the
orchestrator. In a project with no `agentrite.json`, `init` writes the file with `process` as `false`, `sandbox` as
`true` and `orchestrator` as `false`, and the other keys as it writes them without the option. The option goes at any
place among the harnesses, and given more than once it counts as given once. The form `--sandbox-only=<value>` is not
taken, and is refused as an unknown harness, as `--no-sandbox=<value>` is. `init` still needs one or more harnesses
with it, and writes them as `harnesses`. Given together with `--no-sandbox`, in either order, it is refused: `init`
says that a sandbox-only project has the sandbox, prints its usage, writes nothing and exits 2. Given together with
`--no-orchestrator`, it writes what it writes alone. In a project with an `agentrite.json` it is refused as every other
argument is.

In a sandbox-only project, one whose `agentrite.json` holds `"process": false`, whether `init` was given
`--sandbox-only` or no argument, `init` writes `agentrite.json` when it is missing, `sandbox.sh`,
`sandbox/compose.project.yml` and `.dockerignore` as for the sandbox, and prints its line for each. The `sandbox.sh`
it writes passes `--sandbox-only` to the kit's wrapper before the project root, so that the sandbox runs on a branch,
as the forms of a sandbox-only project in [sandbox.sh](#sandboxsh) say. It does not write, change or read the role
wrappers, `.agentrite/instructions.md`, `.reviews/.gitignore`, `AGENTS.md`, `CLAUDE.md` or `opencode.json`, does not add
the `check-changes`
script to `package.json`, and does not write the `commit-msg` or `reference-transaction` hook. It reads no
role file, prints no
line and no notice
for any of them, and leaves one that exists as it is. It still checks that each path of `standards`, `orchestrator`
and `roles` names a file, and prints the content of the file it wrote and the notice of the default branch, as without
the option.

It exits with `0`, `1` when it refuses or fails, and `2` for wrong arguments, as [Exit statuses](#exit-statuses) says.

See "Installing it into a project", "Git hooks", "How the kit's instructions reach an agent", "The project's
settings" and "Replacing a role or the standards" in `SETUP.md`.

## agentrite config

```sh
npx agentrite config
```

Writes the default `agentrite.json` into a project that has none, from the project root. It takes no argument: given
one, it prints its usage, writes nothing and exits 2. The default file holds `"modelServer": false`, so the sandbox
admits no local model server until the project sets it to `true`,
`"standards": ["node_modules/agentrite/standards.md"]`, `"extensions": {}`, and `"wrapWidth": 120`, the width that the
kit breaks the entries it writes in `record.md` at, as [agentrite log](#agentrite-log) says. `wrapWidth` holds a whole
number of 100 or more, or `null`, with which each entry is one line. A file that holds anything else there, or lacks the
key, is refused by every command that reads the whole file, which names the file and the key and says what it must hold.
`init` writes `120` too. Its `roles` holds the four core roles, the review-merger and the
spec-reviewer, the last with the path `node_modules/agentrite/roles/spec-reviewer.md`, and no command requires the last
two.

It prints `wrote agentrite.json`, the content of the file as it wrote it, and a notice: these are the kit's defaults,
nothing of the project was looked at to find them, each is to be checked against the project, `agentrite.json` is
edited by hand where one is wrong, and the file is committed. It reads nothing else of the project, and runs in one
that has no `package.json`.

Where something is at the path of `agentrite.json`, a file that is not valid among it, `config` leaves it as it is,
prints `skipped agentrite.json, which exists`, prints no content and no notice, and exits 0.

It exits with `0`, `1` when it fails, and `2` for an argument, as [Exit statuses](#exit-statuses) says.

See "The project's settings" in `SETUP.md`.

## agentrite refresh

```sh
npx agentrite refresh
```

Brings the kit's own files in a project up to date with the installed release, from the project root, and prints
a line for each file: `wrote`, `refreshed` or `up to date` before its path, as in `wrote .reviews/.gitignore`,
`refreshed .reviews/.gitignore` and `up to date .reviews/.gitignore`. It takes no argument: the harnesses and the
sandbox setting are read
from `agentrite.json`, which it never writes. Given any argument, it prints its usage and that the two are read from
`agentrite.json`, writes nothing and exits 2.

Before it writes anything, it judges the extensions that `extensions` of `agentrite.json` names, in a sandbox-only
project too. For one at fault, as "The manifest" of [EXTENSIONS.md](EXTENSIONS.md#the-manifest) gives, it names the
first one in the order of `extensions`, what is wrong and what must be there, writes nothing and exits 1. A grant of
`delegations` in `extensions` that does not hold is such a fault of its extension: one for an action that the
extension's manifest does not ask for, where the line says that the manifest must hold `delegations.<action>` or the
grant be taken out of `extensions`, and one for a role for which `roles` gives another file than the manifest names,
where it says what `roles.<role>` must be, or to take the grant out. Where it finds no path to give, it names the path
of the manifest, and says that `roles.<role>` must be a path to that file, or to take the grant out.

It refreshes the wrappers of every role `roles` names, the roles of the project's own included, for the harnesses that
`harnesses` names, a pinned model that survives included. Each role's wrappers are written from the role file that
`roles` gives: its description, and a body that says to read that file. A role file that does not open with the front
matter "Replacing a role or the standards" in `SETUP.md` gives is refused: `refresh` names the file and the form the
front matter must have, writes nothing and exits 1. It then writes the list `.agentrite/instructions.md` from
`standards` and `roles`, whatever a regular file at its path holds. It writes `.reviews/.gitignore` when it is missing
and rewrites it when it holds anything else than the two lines [agentrite init](#agentrite-init) gives, with `sandbox`
`true` and `false`. Something other than a regular file at the path of either of the two, such as a directory or a
symbolic link, it leaves and names on standard error, still refreshes the other files and exits 1. With `sandbox` `true`
it refreshes `sandbox.sh` too, and writes one that is missing. With `sandbox` `false`, `sandbox.sh` is not read or
written and no line is printed for it: what is at its path, a symbolic link or a directory included, changes neither
what `refresh` prints nor its exit status. After them it writes the `commit-msg` and
`reference-transaction` hooks where there are none, and rewrites one that carries the kit's mark, as [Git
hooks](SETUP.md#git-hooks) says. It then removes from git's hooks directory a `pre-commit` hook that an earlier kit
wrote there, a regular file that holds the line `# agentrite: pre-commit hook`, and prints `removed <path>`, the path
printed as the paths of the hooks are. Anything else at that path, a file without the line or a symbolic link among it,
is left as it is, with no line and no notice. A file whose `wrapWidth` is not a whole number of 100 or more or `null`,
or that lacks the key, is refused, as `refresh` refuses any file that is not valid.

In a sandbox-only project, one whose `agentrite.json` holds `"process": false`, `refresh` writes `sandbox.sh` as the
shim of a sandbox-only project, which passes `--sandbox-only` to the kit's wrapper, and writes or reads nothing else. It
reads no role file, writes no wrapper, no list, no `.reviews/.gitignore` and no hook, removes no wrapper, and prints no
notice of `CLAUDE.md`,
`opencode.json`, `.codex/config.toml`, `.junie/AGENTS.md`, `.agents/AGENTS.md`, `AGENTS.md` or the hook. It prints the
line of `sandbox.sh` alone. In a project with the process it writes `sandbox.sh` as the shim of a project with the
process, so that a project that changes `process` runs `refresh` to have the shim of the other.

After the lines of the files and before the notices, `refresh` removes the wrapper of a role that `roles` no longer
names, as a role taken out or renamed leaves one. In the wrapper directory of each harness that `harnesses` names, it
removes a regular file `<name>.md`, or `<name>.toml` for Codex and `<name>.agent.md` for Copilot CLI, whose `<name>` is
not a role `roles` names, when the text after its front matter, or after the line `developer_instructions = """` of a
Codex wrapper, is the body the kit writes in a wrapper: to read a file by its path from the project root and follow it,
whatever the path. A model pinned in the front matter, or before that line, does not stop the removal. It prints
`removed <path>` for each file it removes. A file with another body, such as an agent of the project's own, a symbolic
link and a directory are left as they are, and `refresh` says nothing of them. `init` removes nothing.

A `standards` that holds one path as a string is read as the list of that one path, and `refresh` neither rewrites it
nor prints a notice for it. A list that is at fault is refused as [agentrite init](#agentrite-init) gives. The list
`.agentrite/instructions.md` holds one item `* Standards: ...` for each file of `standards`, in the order of the list.

It reads `CLAUDE.md` with `claude` or `copilot` among the harnesses, `opencode.json` with `opencode`, and
`.codex/config.toml` with `codex`, `.junie/AGENTS.md` with `junie` and `.agents/AGENTS.md` with `agy`, and never writes
or creates any of them. After the lines of the files, it prints a notice, after an empty line, for each that does not
load the kit's instructions: a `CLAUDE.md` that is missing or lacks one of the lines
`@node_modules/agentrite/process.md`, `@` and each path that `standards` names, and `@AGENTS.md`, and an `opencode.json`
that is missing or does not hold `node_modules/agentrite/process.md` and every path that `standards` names in its
`instructions` list, judged as `init` judges it, and a `.codex/config.toml` that is missing, cannot be read, or whose
text does not hold all those paths, and a `.junie/AGENTS.md` that is missing, cannot be read, or whose text does not
hold all those paths, and a `.agents/AGENTS.md` that is missing, cannot be read, or whose text does not link all those
paths. A path counts only where it stands whole, as [agentrite init](#agentrite-init) gives. For a path with a space or
a leading `@` or `-` the notices are a best effort, as given there. The notice says why the
file does not load them, names every line or path that is missing, and says that `refresh` does not add them. When no
path of `standards` is the kit's `standards.md`, it prints the notices `init` prints for a `CLAUDE.md`, an
`opencode.json`, a `.codex/config.toml`, a `.junie/AGENTS.md` and a `.agents/AGENTS.md` that still load the kit's
`standards.md`.

It reads `AGENTS.md` too, whatever the harnesses, and never writes it. For one that is missing, or does not hold the
text `.agentrite/instructions.md`, it prints a notice: that agents then do not learn from `AGENTS.md` which role and
standards files the project uses, that `refresh` does not change `AGENTS.md`, and where `SETUP.md` says what it must
hold. The notices come in this order: the lines `CLAUDE.md` lacks, the kit's standards in it, what `opencode.json`
lacks, the kit's standards in it, what `.codex/config.toml` lacks, the kit's standards in it, what `.junie/AGENTS.md`
lacks, the kit's standards in it, what `.agents/AGENTS.md` lacks, the kit's standards in it, `AGENTS.md`, then the
hooks': none written outside a git repository, or else, in the sandbox image's hooks directory, none written of a hook
the image lacks, then a git older than 2.28, and last a hook of the project's own at
its path. With `copilot` and without `claude`, the two notices of `CLAUDE.md` come after
those of `.agents/AGENTS.md` instead. None of them changes what `refresh` writes or its exit status.

It exits with `0`, `1` when it refuses or fails, and `2` for an argument, as [Exit statuses](#exit-statuses) says.

See "Updating a project to a newer kit", "Git hooks", "How the kit's instructions reach an agent", "The project's
settings" and "Replacing a role or the standards" in `SETUP.md`.

## agentrite roles

```sh
npx agentrite roles [--json]
```

Lists the roles of the project, from its root, each with the description that the role file `roles` in
`agentrite.json` gives holds, which is the description its wrappers hold. The four core roles come first, in the order
`specifier`, `planner`, `implementer`, `reviewer`, and the roles of the project's own follow, in the order of `roles`.
The JSON document is an object with one key, `roles`, an array that holds each role as an object with its `name`, its
`description`, which is on one line, not wrapped, and its `path`: the path of its file as `roles` gives it, from the
project root. The text listing does not show the path.

It reads `agentrite.json` and refuses as every command that reads it does, in a project that has none or whose file is
not valid. It refuses a role file that does not open with the front matter "Replacing a role or the standards" in
`SETUP.md` gives too, and names the file and the form the front matter must have. Either way it prints nothing on
standard output and exits 1.

| Argument or option | What it is                                                                   |
|--------------------|------------------------------------------------------------------------------|
| `--json`           | Prints the same roles, in the same order, as one JSON document, for a script |

It exits with `0`, `1` when it refuses or fails, and `2` for an argument other than `--json`, and for `--json` given
more than once, as [Exit statuses](#exit-statuses) says.

## agentrite units

```sh
npx agentrite units [<number>] [--open | --status <status>] [--kind <kind>] [--limit <count>] [--json]
```

Lists the units of `changes/` in the directory it runs in. It reads that `changes/` as it stands in the working tree
and nothing else: no other branch, no other revision and no `agentrite.json`, so it runs in a project that has none.
A unit is a directory of `changes/` whose name is four digits, a hyphen and at least one character more. No other
directory is listed or found by its number. The units come in the order of their number, the highest first, and units
with the same number in the order of their directory names. The options may stand at any place among the arguments.

Each unit is one line: its number, its status, its kind and its title, the first three padded to the widest value of
their column among the lines listed, the columns separated by two spaces. The status and the kind are the values of
the `status` and `kind` fields of the unit's `record.md`, as written there. The title is the first `#` heading of the
record, without the unit's number and the space after it when the heading begins with them.

```text
0077  in-progress  feature  The units of a project can be listed
0076  implemented  bug      A bug
```

Without a filter every unit is listed. `--open` leaves out the units whose status is `implemented` or `cancelled`.
`--status <status>` lists the units of that status, one of `draft`, `approved`, `in-progress`, `implemented` and
`cancelled`. `--kind <kind>` lists the units of that kind, one of `feature`, `bug` and `task`, and goes with `--open`
and with `--status`: a unit is listed when it passes each filter given. `--open` and `--status` are not given together.

`<number>` is exactly four digits. With it the command shows the unit or units whose directory opens with those
digits and a hyphen, which are several when units share a number, and the filters apply to them as to a listing.
Without it at most 50 units are listed. `--limit <count>` sets another maximum and `--limit 0` lists every unit. The
limit counts the units that remain after the filters, so that `--open` lists up to that many open units. When the
limit leaves units out, the listing ends with the line

```text
showing <shown> of <total> units, --limit 0 shows them all
```

When there is nothing to show, because `changes/` holds no unit or the filters left out every unit, or the unit that
`<number>` names, the listing is the one line `no units`, or `no units with` and what was given, joined by a comma and a
space, in the order the number, `--open`, `--status <status>`, `--kind <kind>`, as in `no units with 0077, --open`. The
command exits `0`.

With `--json` the command prints one JSON document instead: an object with the key `units`, an array of the units
listed in the same order, and the key `total`, the number of units there are after the filters and before the limit.
Each unit is an object with its `number`, a string of the four digits, its `directory`, its `status`, its `kind` and
its `title`. When there is nothing to show, `units` is an empty array and no line of text is printed. What a later
release may change in the document is in [The JSON documents](#the-json-documents).

It refuses a unit whose `record.md` is missing, or has no `status` field, no `kind` field or no `#` heading, naming
the file and what is missing in it, a `<number>` that opens no directory of `changes/`, and a directory with no
`changes/`, naming it. Each prints nothing on standard output and exits 1. It prints what is wrong, then its usage, and
exits 2 for a `<number>` that is not four digits, a second `<number>`, `--status`, `--kind` or `--limit` without a
value or given twice, a `<status>` or a `<kind>` that is none of the values, a `<count>` that is not a whole number of
zero or more, `--open` together with `--status`, `--limit` together with `<number>`, and an option the command does
not take.

| Argument or option  | What it is                                                                                  |
|---------------------|---------------------------------------------------------------------------------------------|
| `<number>`          | Four digits. Shows the unit or units whose directory opens with them                        |
| `--open`            | Leaves out the units whose status is `implemented` or `cancelled`                           |
| `--status <status>` | Lists the units of that status only. Not given with `--open`                                |
| `--kind <kind>`     | Lists the units of that kind only                                                           |
| `--limit <count>`   | Lists at most that many units, 50 without it, and every unit for 0. Not given with a number |
| `--json`            | Prints one JSON document in place of the text                                               |

It exits with `0`, `1` when it refuses or fails, and `2` for a wrong argument, as [Exit statuses](#exit-statuses)
says.

## agentrite log

```sh
npx agentrite log <unit> --author <author> [--role <role>] --text <text> (--message <subject> | --no-commit)
```

Writes one entry of `## Log` in a unit's `record.md`, from the project root, on the branch checked out. It is the way
every entry of `## Log` is written, but for those that `approve`, `cancel`, `complete` and `decide` write. It reads the
unit's `record.md`, `agentrite.json`, what git gives of the repository and the environment variables of
[the session trace](#the-session-trace), and asks nothing.

The entry is added directly after the last entry of `## Log`, or directly after the heading when `## Log` holds no
entry, and nothing else of `record.md` changes, its front matter and `## Amendments` among it. It holds the instant
the command runs, in UTC, `[<author>]`, `as the <role>, ` when `--role` is given, ``on the variant `<name>`, `` when
the branch checked out is a variant's, and the text:

```text
- 2026-12-03T22:51:07Z [Claude Code, anthropic/claude-opus-5-5] as the reviewer, on the variant `opus`, reviewed the
  unit at `1a2b3c4` in full. Blocking findings: none.
```

The entry is broken at the `wrapWidth` of `agentrite.json`, into lines no longer than it, each line after the first
indented by two spaces:

* A line is broken at a space or a run of spaces, which the break replaces. Inside the brackets of the author it is
  broken only at a single space with no white space after it, so that the author is read as it was given
* No break is made inside an inline code span, the destination or title of a link, an autolink or an HTML tag, nor where
  the next line would open as a block of Markdown does, or would make the lines before it a heading or the header of a
  table
* A line is longer than the width only where these rules leave no break that would shorten it, as with a word longer
  than a line. A pipe or a tab in the text does not keep a line whole
* With `wrapWidth` `null`, the entry is one line, whatever its length

An entry is supported while its
opening, through the role, fits on one line at `wrapWidth`, which a `wrapWidth` of 100 or more gives for any usual name
of a harness and a model, since `complete` reads the opening of a review's entry on its first line. The command writes
the text as it is given, and changes neither the status nor any other
field of the front matter, which stay edits by hand, and writes no entry of `## Amendments`.

With `--message`, the command commits `record.md` alone, on the branch checked out, with the prefix of the unit's
commits, as `feature-0127`, a space and the subject as its message. A subject that opens with the unit's own prefix, in
any letter case, followed by a space, by a colon, or by one or more marks before a space or the end of the subject, is
committed with the prefix once, in lower case: the command removes the prefix, those marks and the spaces after them,
and the line of success shows the message handed to git. So `feature-0127: Record`, `feature-0127:Record` and
`Feature-0127, Record` all give `feature-0127 Record`. A mark is any character but a letter, a digit or a space, so
punctuation and symbols, an emoji among them, are marks. A prefix that a mark other than a colon joins to text, as in
`feature-0127-x`, is part of a longer word, and the subject is taken as given. One that then holds nothing, or opens
with a prefix again, is refused, as said below. The command adds the entry to each of the three versions of `record.md`,
and to nothing else of them: the commit holds `record.md` as the commit checked out holds it, with the entry, the index
holds it as the index held it, with the entry, and the working tree holds it as the working tree held it, with the
entry. A change of `record.md` staged before the command stays staged, and one only in the working tree stays there, and
neither is in the commit. Whatever else the working tree or the index holds is left as it was. The commit is made as any
`git commit` of the developer is, with their identity and the repository's hooks, the `commit-msg` hook of the kit among
them. When the commit fails, as when a hook refuses it, `record.md` and the index are as they were before the command,
what git printed goes to standard error, and the command exits 1.

With `--no-commit`, the command adds the entry to the working tree's `record.md` alone and commits nothing, so that the
caller commits it with other changes.

Calls of `log`, and calls of `approve`, `cancel`, `complete` and `decide`, in one working tree run one after another
under one lock, the file `agentrite-record.lock` in the git directory of the working tree. A call that finds another
under way waits until it has ended, and then reads `record.md` as the other left it. A call that has waited 60 seconds
refuses, writes nothing and commits nothing, and its message names the lock and says to remove it when no other call
runs. An edit of `record.md` by hand while a call runs is not covered by the lock.

On success it prints one line, the file, the branch and the commit by its short hash and its message, or that nothing
was committed, and exits 0. It pushes nothing.

```text
changes/0127-x/record.md: logged on feature-0127-x, in 1b191d2 feature-0127 Record the review
```

It prints nothing on standard output, writes nothing, commits nothing and exits 1 when:

* `agentrite.json` is missing or is not valid
* `--role` names no role of `roles` in `agentrite.json`
* the project root is in no git repository, or no branch is checked out, as on a detached `HEAD`
* `changes/` holds no directory for the unit, or more than one for its digits
* the unit's `record.md` is missing, or has no `status` field, no `kind` field or no `## Log` heading, or gives a kind
  that is not `feature`, `bug` or `task`. The line names the file and what is wrong
* the unit's status is `implemented` or `cancelled`. The line says that an entry of a frozen unit is an amendment,
  written by hand under `## Amendments`
* with `--message`, `record.md`, with a `## Log` heading, is missing from the commit checked out or from the index, as
  for a unit whose record is staged and not yet committed. The line names the version
* with `--message`, `record.md` has a merge conflict in the index, which can be there with no merge, cherry-pick, revert
  or rebase under way, as after `git stash pop`
* with `--message`, git is in the middle of a merge, a cherry-pick, a revert or a rebase that waits for its commit,
  which a commit of one entry would end with another tree. It says to finish or abort it, or to use `--no-commit`
* the lock is not free after 60 seconds, as said above

With no `<unit>`, a second one, `--` or an option it does not take, an option given twice or without its value, both or
neither of `--message` and `--no-commit`, no `--author` or no `--text`, a value that is empty or holds a line break, or
an `--author` that holds `]`, it prints what is wrong, then its usage, and exits 2.

It does the same, writing and committing nothing, for a `--message` subject that opens with the prefix of another unit,
or with the unit's digits under another kind, and for one that holds nothing after the unit's own prefix or opens with a
prefix again after it. These refusals hold for a prefix in the same spellings as the removal of the unit's own, as
said above. Such a subject is refused once the unit's `record.md` is read, so a refusal of that reading, or of a frozen
unit, comes first and exits 1.

| Argument or option    | What it is                                                                                                                                                                                      |
|-----------------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| `<unit>`              | A directory of `changes/`, by its name, with or without `changes/` before it, or by its four digits                                                                                             |
| `--author <author>`   | Required. Who made the entry, in square brackets: harness, provider and model, or `human`                                                                                                       |
| `--role <role>`       | The role the author acts in, a role of `agentrite.json`. Left out for an entry of no role                                                                                                       |
| `--text <text>`       | Required. The text of the entry, one line, after the author, the role and the variant                                                                                                           |
| `--message <subject>` | Commits `record.md` alone, with the unit's prefix and this subject. Give the subject without the prefix, which the command adds: the unit's own at its start is removed. Not with `--no-commit` |
| `--no-commit`         | Commits nothing. Not given with `--message`                                                                                                                                                     |

Each option that takes a value is also taken as `--name=<value>`. A value of `--author`, `--role`, `--text` or
`--message` that opens with `-` is given joined to its option, as `--text="-1 is the limit"`. Given as an argument of
its own, it counts as left out: the command prints what is wrong and its usage and exits 2. It exits with `0`, `1` when
it refuses or fails, and `2` for a wrong argument, as [Exit statuses](#exit-statuses) says.

### The session trace

So that harness-telemetry can tell which unit and role a session worked for, each run of `log` that leaves an entry in
`record.md`, with `--message` or `--no-commit`, appends one line to the trace of the home it runs in, when it finds the
session of exactly one harness in its environment. The session is found by a variable, and a variable that is not set or
is empty gives none:

| Harness         | `harness` in the line | `session`                                                              |
|-----------------|-----------------------|------------------------------------------------------------------------|
| Claude Code     | `claude`              | the value of `CLAUDE_CODE_SESSION_ID`                                  |
| OpenCode        | `opencode`            | the value of `OPENCODE_SESSION_ID`                                     |
| Codex           | `codex`               | the value of `CODEX_THREAD_ID`                                         |
| Antigravity CLI | `agy`                 | the value of `ANTIGRAVITY_CONVERSATION_ID`                             |
| Junie           | `junie`               | the last segment of `JUNIE_TMPDIR`, without the `junie-` it opens with |

Junie gives a session only when the last segment of `JUNIE_TMPDIR` opens with `junie-session-`, as
`/tmp/junie-session-261213-020819-143b` gives `session-261213-020819-143b`. Copilot CLI's sessions are not traced.

No line is written when no session is found, as for a human at a terminal, when the sessions of two or more harnesses
are found, as when a session of one harness started another, or by a run that leaves no entry, as one that is refused or
whose commit fails. `approve`, `cancel`, `complete` and `decide` write none.

A line is one JSON object on one line, ended by a line feed, with these fields in this order, shown here over several
lines:

```json
{
  "version": 1,
  "time": "2026-12-13T02:08:11Z",
  "project": "/work",
  "unit": "0123-export-to-csv",
  "variant": null,
  "role": "reviewer",
  "author": "OpenCode, openai/gpt-6.2",
  "harness": "opencode",
  "session": "ses_d930e9f23ffeyS1NAecHzZDAMJ"
}
```

| Field                | What it holds                                                                                 |
|----------------------|-----------------------------------------------------------------------------------------------|
| `version`            | 1                                                                                             |
| `time`               | The timestamp the command wrote into the entry                                                |
| `project`            | The absolute path of the project root as the command sees it, as `/work` in a unit run        |
| `unit`               | The name of the unit's directory, without `changes/`                                          |
| `variant`            | The variant's name on a variant's branch, and `null` on any other                             |
| `role`               | The role given with `--role`, and `null` for an entry without one                             |
| `author`             | What `--author` gave, unchanged                                                               |
| `harness`, `session` | Those of the table above                                                                      |

The trace is the file `.local/state/agentrite/.session-trace/trace.jsonl` in the home of the user who runs the command,
on the host and in the sandbox alike, whatever `XDG_STATE_HOME` holds. The command makes the file and its directory when
they are missing, and only appends to it. In the sandbox the directory is one of the host, as "Where things are kept on
the host" of [SANDBOX.md](SANDBOX.md#where-things-are-kept-on-the-host) says.

A line that cannot be written changes nothing else of the run: the entry, the commit, what the command prints and its
exit status are as when the line is written, and nothing reports it. Nothing trims the file.

## agentrite approve

```sh
npx agentrite approve <unit> [--role <role> --author <author>]
```

Approves a unit, from the project root. It takes exactly one `<unit>`, and with no option it is the human's approval.
`--role` and `--author` record the approval of a role that the project has delegated it to, as "Taking a delegation"
of [EXTENSIONS.md](EXTENSIONS.md#taking-a-delegation) says.

It writes in the unit's `record.md` and nowhere else. The `status` field of the front matter becomes `approved`, and
nothing else of the front matter changes. An entry is added to `## Log`, directly after its last entry, with the
instant the command runs, in UTC:

```text
- 2026-10-23T11:23:18Z [human] approved the spec. The status is `approved`
```

A task has `approved the record` in place of `approved the spec`. Without `--role` and `--author` the entry names the
human whoever runs the command. With them it names the author and the role, as `[<author>] as the <role>`, and the
extension the role is granted by, as below, and the subject of its commit ends ` by delegation`:

```text
- 2026-10-23T11:23:18Z [Claude Code, anthropic/claude-opus-5-5] as the product-owner, approved the spec by the
  delegation of `acme-roles`. The status is `approved`
```

The entry is broken as the entry of `agentrite log` is, at `wrapWidth`.

It then commits `record.md` alone, on the default branch that `defaultBranch` in `agentrite.json` names, with the
message `feature-<number> Approve the spec`, `bugfix-<number> Approve the spec` or `task-<number> Approve the record`,
by the kind of the unit and the four digits of its directory. Whatever else the working tree or the index holds is
left as it was, and is not in the commit. The commit is made as any `git commit` of the developer is, with their
identity and the repository's hooks, the `commit-msg` hook of the
kit among them. When the commit
fails, as when a
hook refuses it, `record.md` and the index are as they were before the command, what git printed goes to standard
error, and the command exits 1.

It runs under the lock of the records that `agentrite log` describes, and waits for another call of `log`, `approve`,
`cancel`, `complete` or `decide` in the working tree to end before it reads `record.md`.

On success it prints one line, the unit's directory, the new status and the commit by its short hash and its message,
and exits 0. It pushes nothing and makes no branch.

```text
changes/0082-a-unit-can-be-approved-by-a-command/ is approved, in 1b191d2 feature-0082 Approve the spec
```

It prints nothing on standard output, writes nothing, commits nothing and exits 1, with one message on standard error
for the first of these that holds, in this order:

* `agentrite.json` is missing or is not valid
* the project root is in no git repository, or the branch checked out is not the default branch. The line names the
  branch checked out, or that none is, and the default branch
* `changes/` holds no directory for the unit, or more than one for its digits
* with `--role` and `--author`, the refusals of a delegation below
* the lock of the records is not free after 60 seconds. The line names the lock and says to remove it when no other
  call of `log`, `approve`, `cancel` or `complete` runs
* the unit's `record.md` is missing, or has no `status` field, no `kind` field or no `## Log` heading, or gives a kind
  that is not `feature`, `bug` or `task`. The line names the file and what is wrong
* the unit's status is not `draft`. The line names the status and says that an approval moves a unit from `draft`
* the unit is a feature or a bug and has no `spec.md`. The line names the file and says that the approval of a
  feature or a bug is that of its spec
* a file of the unit's directory differs from what the commit checked out holds: changed, staged, or not tracked. The
  line names each file with its state, and says that the human approves what is committed, so that the files are
  committed first
* with `--role` and `--author`, the last entry of `## Log` is not one of the role by that author. The line says that
  the role logs its decision on the unit before the command runs

The refusals of a delegation, of `approve`, `complete` and `decide`, come in this order. The grant is read from
`agentrite.json` at the head of the local default branch, so that one in the working tree alone grants nothing:

* the repository holds no local default branch
* the head of the default branch holds no `agentrite.json`, or no valid one
* `roles` of that file, or else `roles` of the file in the working tree, holds no such role. The line says which
* an extension that the file of the default branch names is at fault, a grant of it among the faults, as
  [agentrite refresh](#agentrite-refresh) says
* no extension is granted the action for the role. The line says where a project grants it, and names another action
  the role is granted
* `roles.<role>` of the working tree names another file than that of the default branch. The line names both

With no `<unit>`, a second one, an option other than these two, one of `--role` and `--author` without the other, an
option without a value, a role or an author that holds a line break, an author that holds `]`, or `--author human`, it
prints what is wrong, then its usage, and exits 2.

| Argument or option | What it is                                                                                          |
|--------------------|-----------------------------------------------------------------------------------------------------|
| `<unit>`           | A directory of `changes/`, by its name, with or without `changes/` before it, or by its four digits |
| `--role <role>`    | The role that approves, one `roles` names and a project grants `approve`. Given with `--author`     |
| `--author <name>`  | Who runs the role, written in the brackets of the entry, never `human`. Given with `--role`         |

It exits with `0`, `1` when it refuses or fails, and `2` for a wrong argument, as [Exit statuses](#exit-statuses)
says.

## agentrite cancel

```sh
npx agentrite cancel <unit> --reason <text> [--by <unit>]
```

Cancels a unit, from the project root, on the branch checked out, whichever it is. It reads the unit's `record.md` in
the working tree, writes there, and commits on that branch. It reads, merges, deletes, moves, cuts and checks out no
other branch, and it does not compare the branch checked out with `defaultBranch`. Where the cancellation is recorded,
and what is done with the unit's branch, are the developer's to choose with git: cancel on the unit's branch and merge
it to keep what it holds, cancel on the default branch as well to keep it unmerged, or cancel on the default branch
and delete the branch when it is of no further use.

It writes in the unit's `record.md` and nowhere else. The `status` field of the front matter becomes `cancelled`, and
nothing else of the front matter changes. An entry is added to `## Log`, directly after its last entry, with the
instant the command runs, in UTC and the reason:

```text
- 2026-11-06T14:04:56Z [human] cancelled the unit: Not needed any more. The status is `cancelled`
```

With `--by`, the entry names the directory of the unit that did the work or made the cancelled one moot:

```text
- 2026-11-06T14:04:56Z [human] cancelled the unit: Done elsewhere. The unit `0042-a-unit` did the work or made it
  moot. The status is `cancelled`
```

The reason is the text of `--reason` with its surrounding white space and one final full stop removed, since the entry
adds its own. The entry is broken as the entry of `agentrite log` is, at `wrapWidth`. The entry names the human whoever
runs the command.

It then commits `record.md` alone, on the branch checked out, with the message `feature-<number> Cancel the unit`,
`bugfix-<number> Cancel the unit` or `task-<number> Cancel the unit`, by the kind of the unit and the four digits of its
directory. Whatever else the working tree or the index holds is left as it was, and is not in the commit. The commit is
made as any `git commit` of the developer is, with their identity and the repository's hooks, the `commit-msg` hook of
the kit among them. When the commit fails, as when a hook refuses it, `record.md` and the index are as they were before
the command, what git printed goes to standard error, and the command exits 1.

It runs under the lock of the records that `agentrite log` describes, and waits for another call of `log`, `approve`,
`cancel`, `complete` or `decide` in the working tree to end before it reads `record.md`.

On success it prints one line, the unit's directory, the new status, the branch and the commit by its short hash and
its message, and exits 0. It pushes nothing.

```text
changes/0098-fast-tests-by-default/ is cancelled on master, in b79f39c feature-0098 Cancel the unit
```

It prints nothing on standard output, writes nothing, commits nothing and exits 1 when:

* `agentrite.json` is missing or is not valid
* the project root is in no git repository, or no branch is checked out, as on a detached `HEAD`. The line says which,
  and that a cancellation is committed on a branch
* `changes/` holds no directory for the unit, or more than one for its digits
* the unit's `record.md` is missing, or has no `status` field, no `kind` field or no `## Log` heading, or gives a kind
  that is not `feature`, `bug` or `task`. The line names the file and what is wrong
* the unit's status is `implemented`. The line says that an implemented unit is never cancelled, and that undoing its
  work is a new unit that names it in `supersedes`
* the unit's status is `cancelled`. The line says that the unit is cancelled already on the branch checked out
* the unit's status is any other that is not `draft`, `approved` or `in-progress`. The line names the status and says
  that a unit is cancelled from those three
* `--by` names no directory of `changes/`, or more than one for its digits, or names the unit being cancelled. The
  line names what `--by` was given and what is wrong
* a file of the unit's directory differs from what the commit checked out holds: changed, staged, or not tracked. The
  line names each file with its state, and says that the human cancels what is committed, so that the files are
  committed or discarded first
* the lock of the records is not free after 60 seconds. The line names the lock and says to remove it when no other
  call of `log`, `approve`, `cancel` or `complete` runs

With no `<unit>`, a second one, no `--reason`, a `--reason` or a `--by` without its value or given twice, a `--reason`
that is empty once its white space and final full stop are removed or that holds a line break, or an option it does not
take, it prints what is wrong, then its usage, and exits 2.

A value of `--reason` or `--by` that opens with `-` is given joined to its option, as `--reason="<text>"`. Given as an
argument of its own, it counts as left out: the command prints what is wrong and its usage and exits 2.

| Argument or option | What it is                                                                                          |
|--------------------|-----------------------------------------------------------------------------------------------------|
| `<unit>`           | A directory of `changes/`, by its name, with or without `changes/` before it, or by its four digits |
| `--reason <text>`  | Required. The reason in words, one line. Also taken as `--reason=<text>`                            |
| `--by <unit>`      | The unit that did the work or made this one moot, given as `<unit>` is. Also taken as `--by=<unit>` |

It exits with `0`, `1` when it refuses or fails, and `2` for a wrong argument, as [Exit statuses](#exit-statuses)
says.

## agentrite complete

```sh
npx agentrite complete <unit> [--force | --role <role> --author <author>]
```

Sets a unit to `implemented`, from the project root, on the unit's branch or on a variant's branch of the unit, when
the record of the unit shows that the rule of `process.md` for `implemented` holds. The unit's branch is the prefix of
the unit's kind, `feature`, `bugfix` or `task`, a hyphen and the name of its directory, as
`feature-0117-set-a-unit-implemented-by-a-command`, and a variant's branch is the unit's branch, `--` and a variant's
name of the form `agentrite orchestrate` takes. `--role` and `--author` record the decision of a role that the project
has delegated it to, as "Taking a delegation" of [EXTENSIONS.md](EXTENSIONS.md#taking-a-delegation) says, and
`--force` is never delegated. The command reads the unit's `record.md` and `plan.md` in the working
tree, `agentrite.json`, what git gives of the repository, and what the change check reads. It reads nothing under
`.reviews/` or `.orchestrator/`, asks nothing, reads nothing from its standard input, opens no editor and needs no
terminal. It merges, pushes, cuts, moves, deletes and checks out no branch.

The rule is read from the entries of `## Log`. The entries of a run are those of the branch checked out: on a variant's
branch the entries whose text, after who made it and, for an agent in a role, after `as the <role>, `, opens with
``on the variant `<name>`, ``, with the variant's name, and on the unit's branch the entries with no such phrase. An
entry wrapped over several lines is read as its lines joined, each continuation line's indent taken as one space. The
last review of the run is the last entry of the reviewer, `as the reviewer`, or of the review-merger,
`as the review-merger`, of the run in the order of `## Log` that is not a source review, an entry of the reviewer for
a review made for merging. A delegated entry, of `approve` or `complete`, is no review, though the role may have
either name. Whether it saw the work as it stands is read from the commits. The commit that added its
entry is the newest commit reachable from the commit checked out at which `record.md` holds the entry's opening, up to
and including its role, at the start of more lines than at each of its parents, and the commits after it are those
reachable from the commit checked out and not from it. The commit the entry names need not exist in the repository,
so that a rebase of the branch, or a fresh clone of it, does not change the answer. What a commit touches is read the
same whatever the `diff.*` settings of git say, and no external diff or textconv driver runs. The command reads eight
forms. The text of each is given after the phrase of the variant on a variant's branch.

The reviewer's entry opens with ``reviewed the unit at `<commit>` ``, with the commit by its hash, of 7 to 40
lowercase hexadecimal characters, in backticks, and holds exactly one sentence that is `Blocking findings: none.` or
`Blocking findings: ` followed by the labels of the blocking findings still open after the review, each in backticks,
separated by a comma and a space, and a full stop. Its opening, up to and including `as the reviewer`, stands whole on
the entry's first line:

```text
- 2026-11-22T14:02:11Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `1a2b3c4` as a delta review
  from `9f8e7d6`. Returned `S3` and `C1`. Blocking findings: `S3`. The findings are in
  `.reviews/0042-a-unit/review-2026-11-22T140100Z.md`. Did not verify the behavior of the harness
```

A source review's entry is the reviewer's with ``reviewed the unit at `<commit>` for merging`` in place of its opening
and with no `Blocking findings:` sentence. The review-merger's entry opens with
``merged the reviews of the unit at `<commit>` ``, with the commit the newest of its source reviews names, and holds
the one `Blocking findings:` sentence of the reviewer's entry, which lists every blocking finding of the merged review.
Its opening, up to and including `as the review-merger`, stands whole on its first line:

```text
- 2026-11-22T14:30:00Z [Claude Code, anthropic/claude-opus-5-5] as the review-merger, merged the reviews of the unit at
  `1a2b3c4` into one. Returned `S1` and `C1`. Blocking findings: `S1`. The merged review is
  `.reviews/0042-a-unit/merged-2026-11-22T142900Z-anthropic-claude-opus-5-5.md`
```

The implementer's proposal to decline a finding, one entry for each finding, opens with
``proposed to decline `<label>`: ``, with the finding's label, and then gives the reason. The command reads it of an
entry of any author:

```text
- 2026-11-22T14:20:00Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, proposed to decline `C2`: The
  function is long, and splitting it would separate steps that change together
```

The human's decision on it is an entry of `[human]`, whoever writes it, with no role, that opens with
``decided the proposed decline of `<label>`: `` followed by `declined` or `to be fixed`:

```text
- 2026-11-22T14:35:00Z [human] on the variant `opus`, decided the proposed decline of `C2`: to be fixed
```

The decision of a delegated role, which [agentrite decide](#agentrite-decide) writes, is an entry of an agent in a role
that opens with ``decided the proposed decline of `<label>` by the delegation of `<extension>`: `` followed by the same
two words. The command takes it as it takes the human's:

```text
- 2026-12-31T11:22:32Z [OpenCode, openai/gpt-6.3-astra] as the run-settler, decided the proposed decline of `S1` by
  the delegation of `acme-roles`: declined
```

The implementer's decline of a finding that does not block, made without the human, one entry for each finding, opens
with ``declined `<label>`, which does not block: ``, with the finding's label, and then gives the reason. The command
reads it of an entry of any author:

```text
- 2026-11-22T14:20:00Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, declined `C3`, which does not
  block: the input it names does not get past the check before it
```

The human's decision on it is an entry of `[human]`, whoever writes it, with no role, that opens with
``decided the decline of `<label>`: `` followed by `declined` or `to be fixed`:

```text
- 2026-11-22T14:40:00Z [human] decided the decline of `C3`: to be fixed
```

When a review since the decline took it as settled, no role takes up a finding decided `to be fixed` by itself. Name the
finding and the file of the review that reported it when asking for the fix, and ask the reviewer to verify it: the
command requires a review after the decision, and does not check that the review looked at the fix.

A record written before these forms has none of them in its entries, and without `--force` the command refuses a last
review that is not of the form of the reviewer's entry, so that a review in the form, as a delta review of the commit
checked out, lets it go on. A decline, proposed or not, that is not of the form is not seen.

It writes in the unit's `record.md` and nowhere else. The `status` field of the front matter becomes `implemented`,
and nothing else of the front matter changes. An entry is added to `## Log`, directly after its last entry, with the
instant the command runs, in UTC, and the commit of the last review as that review's entry names it, broken as the
entry of `agentrite log` is, at `wrapWidth`:

```text
- 2026-11-22T14:02:11Z [human] set the unit to implemented, on the review at `ff437ce`. The status is `implemented`
```

Without `--role` and `--author` the entry names the human whoever runs the command, and names no variant. With them
it names the author and the role, and the extension the role is granted by, names the variant on a variant's branch,
and the subject of its commit ends ` by delegation`:

```text
- 2026-11-22T14:02:11Z [Claude Code, anthropic/claude-opus-5-5] as the product-owner, set the unit to implemented by
  the delegation of `acme-roles`, on the review at `ff437ce`. The status is `implemented`
```

It then commits `record.md` alone, on the branch checked out, with the message `feature-<number> Set the unit to
implemented`, `bugfix-<number> Set the unit to implemented` or `task-<number> Set the unit to implemented`, by the kind
of the unit and the four digits of its directory. Whatever else the working tree or the index holds is left as it was,
and is not in the commit. The commit is made as any `git commit` of the developer is, with their identity and the
repository's hooks, the `commit-msg` hook of the
kit among them.
When the commit fails, as when a hook refuses it,
`record.md` and the index are as they were before the command, what git printed goes to standard error, and the command
exits 1.

It runs under the lock of the records that `agentrite log` describes, and waits for another call of `log`, `approve`,
`cancel`, `complete` or `decide` in the working tree to end before it reads `record.md`.

On success it prints one line, the unit's directory, the new status, the branch and the commit by its short hash and
its message, and exits 0:

```text
changes/0042-a-unit/ is implemented on feature-0042-a-unit, in 1a2b3c4 feature-0042 Set the unit to implemented
```

With `--force`, the command sets the unit to `implemented` on any branch checked out, without the check of the branch
and without the checks of the reviews, the declines of both kinds and the decisions of the run, so that the human sets a
unit they judge done. It still refuses as the list of refusals below says, but for the refusals that the list names as
made without `--force` alone. Its entry is an entry of `[human]` that says the unit was set to `implemented` by force,
names the branch checked out and says that the checks of the review were not made, broken the same way. It takes the
place of the entry of the review, and the commit, its message, the hooks, the lock and the line printed are those
without `--force`. On `master` it is:

```text
- 2026-12-10T16:07:42Z [human] set the unit to implemented by force on `master`, without the checks of the review.
  The status is `implemented`
```

It prints nothing on standard output, writes nothing, commits nothing and exits 1, with one message on standard error
for the first of these that holds, in this order:

* `agentrite.json` is missing or is not valid
* the project root is in no git repository, or no branch is checked out, as on a detached `HEAD`. The message says
  which, and that a unit is set to `implemented` on its branch, or, with `--force`, by force on the branch checked out
* `changes/` holds no directory for the unit, or more than one for its digits
* with `--role` and `--author`, the refusals of a delegation, as [agentrite approve](#agentrite-approve) lists them,
  with the delegation of `complete`
* the lock of the records is not free after 60 seconds. The message names the lock and says to remove it when no other
  call of `log`, `approve`, `cancel` or `complete` runs
* the unit's `record.md` is missing, or has no `status` field, no `kind` field or no `## Log` heading, or gives a kind
  that is not `feature`, `bug` or `task`. The message names the file and what is wrong
* without `--force`, the branch checked out is neither the unit's branch nor a variant's branch of it. The message
  names the branch checked out and the unit's branch, and says that a unit is set to `implemented` on its branch
* the unit's status is not `in-progress`. For `implemented`, the message says that the unit is implemented already on
  the branch checked out, and that a later correction is an amendment or a new unit that names it in `supersedes`. For
  `cancelled`, that a cancelled unit is never set back, and that taking it up again is a new unit that names it in
  `supersedes`. For `draft`, that the unit is not approved, and is approved on the default branch with
  `npx agentrite approve`. For `approved`, that its work has not begun, and that the implementer moves it to
  `in-progress` as it begins. For any other, the message names the status and says that a unit is set to
  `implemented` from `in-progress`
* the unit is a feature and has no `plan.md`, or has a `plan.md` with a task that is not ticked, counted as the change
  check counts it. The message names the file and the count of the tasks not ticked. A bug or a task without a
  `plan.md` passes
* a file of the unit's directory differs from what the commit checked out holds: changed, staged, or not tracked. The
  message names each file with its state, and says that the human completes what is committed, so that the files are
  committed or discarded first
* the change check fails on the repository. The message gives what the check reported
* the refusals from this one to the end of the list are made without `--force` alone
* the run of the branch checked out has no review. The message names the run, the unit's branch or the variant, and
  says that the reviewer reviews the unit first
* a source review of the run stands after the last review, or the run holds a source review and no last review. The
  message says that the reviews since the last review, or the reviews of the run, have not been merged, and that a run
  of the review-merger lets the command go on
* the last review of the run is not of the form given above. The message names the entry by its timestamp, says that it
  is not of the form the command reads, and that a review in that form, as a delta review of the commit checked out,
  lets the command go on
* the commit that added the entry of the last review is a merge commit, with the message of a merge given below, or
  touches a file outside the unit's directory. The message names those files and that commit by its short hash, and
  says that the commit of the last review also holds other work, so that the reviewer reviews it again from the parent
  of that commit, which it names by its short hash. When that commit has no parent in the history the repository
  holds, as the oldest commit of a shallow clone, the message says so in place of naming a parent, and says that
  fetching the full history, or another review, lets the command go on
* a commit after the one that added the entry is a merge commit. The message names the newest such merge by its short
  hash, and says that rebasing the branch on the default branch, or another review, lets the command go on
* a commit after the one that added the entry touches a file outside the unit's directory, a renamed file by both its
  paths and a changed, added or removed gitlink among them. The message names those files, each once, and the commit
  that added the entry by its short hash, and says that the work changed after the last review, so that the reviewer
  reviews it again. A commit that touches only the unit's own directory, its `record.md` and `plan.md` among it, does
  not count, and neither does an empty commit
* the last review lists a blocking finding still open. The message names its labels
* a proposed decline of the run has no entry of a decision, of the human or of a delegated role, of the same run after
  it with the same label. The message names each such decline by its label, and says that the human decides it
* a decline of the run made without the human has no entry of the human's decision on it of the same run after it with
  the same label, and the last review of the run before its entry does not exist, is not of the form given above or
  lists the label as blocking. The message names each such label, and says that the human decides it
* an entry of a decision of the run, on a decline of either kind, that decides a finding `to be fixed` stands after the
  last review, also one that a later entry reversed. The message names it, and says that the fix is reviewed first. It
  says that the human decided it only where every such entry is the human's
* with `--role` and `--author`, the last entry of `## Log` of the run is not one of the role by that author. The
  message names the run and says that the role logs its decision on the unit before the command runs

With no `<unit>`, a second one, a second `--force`, a value given to `--force`, `--force` with `--role` or `--author`,
one of those two without the other, one of them without a value, a role or an author that holds a line break, an author
that holds `]`, `--author human`, or any other option, it prints what is wrong, then its usage, and exits 2.

| Argument or option | What it is                                                                                                                            |
|--------------------|---------------------------------------------------------------------------------------------------------------------------------------|
| `<unit>`           | A directory of `changes/`, by its name, with or without `changes/` before it, or by its four digits                                   |
| `--force`          | Sets the unit to `implemented` on the branch checked out without the checks of the branch and of the review, before or after `<unit>` |
| `--role <role>`    | The role that sets it, one `roles` names and a project grants `complete`. Given with `--author`       |
| `--author <name>`  | Who runs the role, written in the brackets of the entry, never `human`. Given with `--role`           |

It exits with `0`, `1` when it refuses or fails, and `2` for a wrong argument, as
[Exit statuses](#exit-statuses) says.

## agentrite decide

```sh
npx agentrite decide <unit> <label> (--declined | --to-be-fixed) --role <role> --author <author>
```

Records the decision of a role on one proposed decline, where the project has delegated it `decide`, as "Taking a
delegation" of [EXTENSIONS.md](EXTENSIONS.md#taking-a-delegation) says. It runs from the project root, on the unit's
branch or on a variant's branch of the unit, and all of it is required. The human does not use it: their decision is an
entry of `[human]`, written with [agentrite log](#agentrite-log), in the form
[agentrite complete](#agentrite-complete) reads.

It writes in the unit's `record.md` and nowhere else, and changes no status. An entry is added to `## Log`, directly
after its last entry, with the instant the command runs, in UTC, naming the author, the role, the variant on a
variant's branch and the extension the role is granted by, broken as the entry of `agentrite log` is, at `wrapWidth`:

```text
- 2026-12-31T11:22:32Z [OpenCode, openai/gpt-6.3-astra] as the run-settler, decided the proposed decline of `S1` by
  the delegation of `acme-roles`: declined
```

With `--to-be-fixed`, the entry ends with `to be fixed` in the place of `declined`.

It then commits `record.md` alone, on the branch checked out, with the message
`feature-<number> Decide the proposed decline of <label> by delegation`, with `bugfix` or `task` by the kind of the
unit. Whatever else the working tree or the index holds is left as it was. The commit, the repository's hooks, what a
failed commit leaves and the lock of the records are those of [agentrite approve](#agentrite-approve). It writes no line
of [the session trace](#the-session-trace).

On success it prints one line, ``changes/<directory>/: the proposed decline of <label> is decided on <branch>:
<decision>, in <hash> <message>``, with the commit by its short hash and its message, and exits 0. It pushes nothing.

It prints nothing on standard output, writes nothing, commits nothing and exits 1, with one message on standard error
for the first of these that holds, in this order:

* `agentrite.json` is missing or is not valid
* the project root is in no git repository, or no branch is checked out
* `changes/` holds no directory for the unit, or more than one for its digits
* the refusals of a delegation, as [agentrite approve](#agentrite-approve) lists them, with the delegation of `decide`
* the lock of the records is not free after 60 seconds
* the unit's `record.md` is missing, or has no `status` field, no `kind` field or no `## Log` heading, or gives a kind
  that is not `feature`, `bug` or `task`
* the branch checked out is neither the unit's branch nor a variant's branch of it
* the unit's status is not `in-progress`
* a file of the unit's directory differs from what the commit checked out holds: changed, staged, or not tracked
* the run of the branch checked out holds no proposed decline of the label, or holds a decision on it after the last
  one. The message says which
* the last entry of `## Log` of the run is not one of the role by that author. A decision the command wrote for them is
  such an entry, so that a role that logged its reasons once can have several declines decided one after another

With no `<unit>` or no `<label>`, a third word, a label that is empty or holds white space or a backtick, both of
`--declined` and `--to-be-fixed` or neither, a missing `--role` or `--author`, an option given twice or without its
value, a value given to `--declined` or `--to-be-fixed`, any other option, a role or an author that holds a line break,
an author that holds `]`, or `--author human`, it prints what is wrong, then its usage, and exits 2.

| Argument or option | What it is                                                                                          |
|--------------------|-----------------------------------------------------------------------------------------------------|
| `<unit>`           | A directory of `changes/`, by its name, with or without `changes/` before it, or by its four digits |
| `<label>`          | The label of the finding whose proposed decline is decided, as `S1`                                 |
| `--declined`       | The finding is declined. Not given with `--to-be-fixed`                                             |
| `--to-be-fixed`    | The finding is to be fixed. Not given with `--declined`                                             |
| `--role <role>`    | The role that decides, one `roles` names and a project grants `decide`                              |
| `--author <name>`  | Who runs the role, written in the brackets of the entry, never `human`                              |

It exits with `0`, `1` when it refuses or fails, and `2` for a wrong argument, as [Exit statuses](#exit-statuses)
says.

## agentrite run

```sh
npx agentrite run <role> <harness> <unit> [--prompt <text>] [--model <id>] [--effort <level>] [--headless]
                  [--skip-permissions] [-- <harness arguments...>]
```

Starts a harness as one of the roles, for one unit, from the project root. Run with no argument, it prints its
usage. It reads `agentrite.json` and the role files it names, and refuses as `agentrite roles` does, starting
nothing. Given a role that `roles` does not name, it refuses too: it prints on standard error the role and the roles
the project has, starts nothing and exits 1.

| Argument or option          | What it is                                                                          |
|-----------------------------|-------------------------------------------------------------------------------------|
| `<role>`                    | A role that `agentrite.json` names, as `agentrite roles` lists them                 |
| `<harness>`                 | `claude`, `opencode`, `codex`, `junie`, `agy` or `copilot`                          |
| `<unit>`                    | A directory of `changes/`, by its name or by the four digits its name opens with    |
| `--prompt <text>`           | Adds its text to the prompt, as it is written. Also `--prompt="<text>"`             |
| `--model <id>`              | The harness's own id of a model, passed on as `--model=<id>`. Also `--model=<id>`   |
| `--effort <level>`          | The harness's own level of reasoning, given with `--model`. Also `--effort=<level>`  |
| `--headless`                | Runs the harness without a session, for a script: it works on the prompt and ends   |
| `--skip-permissions`        | Ends the harness's questions about permissions. The option belongs in the sandbox   |
| `-- <harness arguments...>` | Ends the command's own arguments. What follows goes to the harness as it is written |

`agentrite run` starts the harness in the directory the command is run from, with the role as its agent and one prompt:
`The unit is changes/<directory>/.` Codex and Antigravity CLI have no option that starts them as an agent, so their
prompt opens with `` You act as the <role>. Read `<role file>` in the project root and follow it: it is the instruction
of your role. `` and an empty line, before the unit. A unit run by its number, in each harness:

```sh
npx agentrite run implementer claude 0032
npx agentrite run reviewer opencode 0032
npx agentrite run reviewer codex 0032
npx agentrite run reviewer junie 0032
npx agentrite run reviewer agy 0032
npx agentrite run reviewer copilot 0032
```

* The unit is given by its directory's name, with or without `changes/` before it and a slash after it, or by the
  four digits its name opens with
* The command takes a unit that has a directory, so the specifier of a unit that does not exist yet is started in a
  session of the harness, not with `run`
* The command starts no sandbox: it starts the harness where it is run, on the host or inside the sandbox, and
  `./sandbox.sh` is still what starts the sandbox. In a unit run of the sandbox, `npx agentrite` is there in the
  clone, whose dependencies the run installs before the command, like the role files

The options, which may stand anywhere among the arguments before a `--`:

* The text of `--prompt` is added to the prompt after an empty line. The text is one argument, so a shell's quotes
  go around it, and it may hold any word, one that opens with a dash among them. A text that itself opens with a
  dash is given as `--prompt="<text>"`. The command takes no word after the unit that is not an option

  ```sh
  npx agentrite run reviewer opencode 0032 --prompt "start with the tests of the wrappers"
  ```

* `--headless` chooses between the two modes. Without it the harness opens a session on the terminal the command was run
  on, with the prompt as its first, which for OpenCode the developer gives, as item 3 below says. With it the harness is
  run without a session
* `--model` takes an id such as `claude-sonnet-5-5` for Claude Code, `openai/gpt-6.2-sol` for OpenCode or `gpt-6.2-sol`
  for Codex, and `gemini-4-hydrogen` for Antigravity CLI. Junie and Copilot CLI take ids of their own. The kit has no
  names of its own for models. The harness gets the id as it is written, joined to its option as one argument,
  `--model=<id>`, so an id that opens with a dash is not taken for an option of the harness. Without `--model` the
  harness gets no model and decides by itself. For Claude Code and OpenCode, a model pinned in the role's wrapper is
  what such a run is expected to use. Codex does not start its run as the wrapper's agent, so a model pinned in a Codex
  wrapper holds only for a subagent of that role that the run spawns, and the run itself uses `--model` or the model
  Codex chooses by its own configuration
* `--effort` takes the harness's own word for a level of reasoning, such as `high`, and the command does not judge it:
  the harness refuses a level it does not know, with its own message. Claude Code, Junie and Antigravity CLI get
  `--effort=<level>`, Copilot CLI gets `--reasoning-effort=<level>`, OpenCode gets the level joined to its model,
  `--model=<id>#<level>`, a variant of the model, which is the provider's own reasoning effort, and Codex gets `-c` and
  `model_reasoning_effort=<level>`, which sets that configuration key for the run. Each level is joined to its option or
  its key in one argument, so a level that opens with a dash is not taken for an option of the harness. `--effort`
  without `--model` is refused, since a level is meant for a model: the command prints that an effort is given only with
  `--model`, prints its usage, starts no harness and exits 2. So is `--effort` with a `--model` for OpenCode that
  already names a variant after a `#`: the command prints a line that names both and says to give the effort in one of
  them only, prints its usage, starts no harness and exits 2. Without `--effort` the harness gets no effort and decides
  by itself
* `--skip-permissions` holds in both modes. Claude Code gets `--dangerously-skip-permissions`, which bypasses every
  check, OpenCode gets `--auto`, which approves what is not explicitly denied, and Codex gets
  `--dangerously-bypass-approvals-and-sandbox`, which skips every approval and Codex's own sandbox, and Junie gets
  `--brave` in a session, which runs its tools without asking, and Antigravity CLI gets `--dangerously-skip-permissions`
  in a session and in a headless run, which approves every tool, and Copilot CLI gets `--allow-all` in both, which
  allows every tool, path and URL, so the six do not do the same. A headless run of Junie asks no question, so it is
  given none. The command does not look where it runs, and on the host the flag does what its name says

What the harness is given, in this order:

1. The role, as an option for Claude Code, OpenCode, Junie and Copilot CLI, the model as `--model=<id>`, the effort as
   the harness takes it, and the permission flag. Every start of OpenCode gets `--standalone` before these, so that it
   works in a server of its own and not in the shared one that OpenCode starts in the background. A headless start of
   OpenCode gets the role as `--agent <role>`. An interactive start, OpenCode's full terminal client, takes no `--agent`
   or `--model`, so it gets them in `OPENCODE_CONFIG_CONTENT`, as `default_agent` and as `model`, with the level of
   `--effort` joined to it, over what the variable holds already, which is read with comments and trailing commas as
   OpenCode reads it and kept. The command refuses an interactive start of OpenCode whose `OPENCODE_CONFIG_CONTENT` is
   no JSON object once read so, with a line that names the variable and what is wrong with it, starts no harness and
   exits 1. An empty one is taken as not set, and a headless start passes the variable on as it is and is not refused
   for it. Every run of Junie, in a session and headless, gets `--share-anonymous-statistics=false`, before the role and
   the other options
2. Every argument after the `--`, as it is written and in the order given
3. The prompt, which is the last argument the harness gets, opening with the role for Codex and Antigravity CLI. Where
   the harness takes it as an argument of its own, the command puts a `--` in front of it, except Antigravity CLI, whose
   prompt is joined to its option, `--prompt-interactive=<prompt>` in a session and `--print=<prompt>` headless, and
   except Copilot CLI, whose prompt is joined to `--interactive=<prompt>` in a session and `--prompt=<prompt>` headless.
   An interactive start of OpenCode gets no prompt. Before it starts OpenCode, the command prints that OpenCode is not
   given the prompt at its start, the prompt, to be given to OpenCode as the first message, and that Enter starts it,
   and waits for a line of its standard input or the end of it. What follows that line is OpenCode's

The harness is started without the variables of [the session trace](#the-session-trace) that belong to another harness,
on the host and in the sandbox alike, so that what it logs is not taken for part of a session the command was started
from. The variable of the harness started is passed on as it is. This holds for every step of the orchestrator, which
starts each one through `run`.

Every harness but Claude Code is started without `CLAUDE_CODE_OAUTH_TOKEN`, the variable of its token, on the host and
in the sandbox alike.

The command reads none of the arguments it passes on: it does not look whether one repeats or undoes an argument of its
own, such as a second `--model`, and what the harness makes of that is the harness's. With no `--`, or with nothing
after it, the harness gets the role, the prompt, what the options give and the options the kit gives every run of that
harness, and nothing else.

Stopping a run:

* The command does not pass a signal on. A signal sent to the command alone, as `kill <pid>` does, ends the command
  and leaves the harness running, still at work on the unit
* A caller that stops a run starts the command in a process group of its own and signals the group, as
  `kill -- -<pgid>` does, which reaches the command and the harness alike
* Ctrl-C on a terminal already goes to both

A session is resumed with the harness's own options, after the `--`. In Claude Code, give the first run an id, which
is a UUID, and resume it by that id:

```sh
npx agentrite run implementer claude 0032 --headless -- --session-id 0b6f3c1e-58a4-4c0f-9d1b-2f1f6e3a7c55
npx agentrite run implementer claude 0032 --headless --prompt "go on" -- --resume 0b6f3c1e-58a4-4c0f-9d1b-2f1f6e3a7c55
```

In OpenCode, read the id of the session from `opencode session list` after the first run, and resume it by that:

```sh
npx agentrite run reviewer opencode 0032 --headless
opencode session list
npx agentrite run reviewer opencode 0032 --headless --prompt "go on" -- --session ses_ef35877c0ffefJvzVbIUZSXpWV
```

In Junie, read the id of the session from the `sessionId` of the first line of what `junie --output-format json-stream`
prints, and resume it by that:

```sh
npx agentrite run reviewer junie 0032 --headless -- --output-format json-stream
npx agentrite run reviewer junie 0032 --headless --prompt "go on" -- --session-id <id> --resume
```

In Antigravity CLI, read the conversation from the `conversation_id` of the first line of what
`agy --print --output-format stream-json` prints, and continue it with `--conversation`:

```sh
npx agentrite run reviewer agy 0032 --headless -- --output-format stream-json
npx agentrite run reviewer agy 0032 --headless --prompt "go on" -- --conversation <id>
```

In Copilot CLI, give the first run an id, which is a UUID, with `--session-id`, and resume it by that id with
`--resume`:

```sh
npx agentrite run reviewer copilot 0032 --headless -- --session-id=0b6f3c1e-58a4-4c0f-9d1b-2f1f6e3a7c55
npx agentrite run reviewer copilot 0032 --headless --prompt "go on" -- --resume=0b6f3c1e-58a4-4c0f-9d1b-2f1f6e3a7c55
```

In Codex, read the id of the thread from what `codex exec --json` prints, the `thread_id` of its `thread.started`
event, and resume it by that. Codex takes `resume` and the id after its other options:

```sh
npx agentrite run reviewer codex 0032 --headless -- --json
npx agentrite run reviewer codex 0032 --headless --prompt "go on" -- resume 01a1b16f-df1e-7c02-9266-33d818a31172
```

A resumed run gets the role as its agent again, and its prompt again: the unit, and the text when there is any.
That holds with `--headless`. A session of OpenCode that is resumed so opens on what was said before and does not
send the new prompt. An interactive session of OpenCode that the command resumes keeps the role, the model and the
effort it was saved with, whatever the run gives: OpenCode's terminal client does not replace them.

The command starts nothing when:

* the role's wrapper for the harness is missing, or holds anything but what `refresh` would write from the role file
  that `roles` in `agentrite.json` gives, a pinned model aside. The command names the file and names the command that
  repairs it, which writes the wrappers of the harnesses that `agentrite.json` names:

  ```sh
  npx agentrite refresh
  ```

  So a project that moved to a newer kit, or changed `roles`, runs `refresh` before `run`, and a key a project added
  to a wrapper by hand stops `run` until `refresh` has removed it. See "Updating a project to a newer kit" in
  `SETUP.md`
* the harness's own command is not on the `PATH`
* `changes/` holds no directory for the unit, or more than one for its digits

Before it starts the harness, it exits with `1` when it refuses or fails, and `2` for wrong arguments. Once the
harness started, it passes on the harness's status, and exits with `1` when a signal ended the harness. See
[Exit statuses](#exit-statuses).

## agentrite orchestrate

```sh
npx agentrite orchestrate <unit> [--definition <file>] [--resume [--stale] [--prompt <text>]]
                          [--role <name>=<harness>/<model>[,<effort>]] [--rounds <name>=<count>]
                          [--skip-permissions] [--follow]
```

Takes an approved unit through its roles, from the project root, by the definition that `orchestrator` in
`agentrite.json` names: it runs each step as `agentrite run` with `--headless`, one at a time, except the steps of a
group, which it runs at the same time, and ends when every item of the definition has run or a step stops the run.
With `--resume`, it resumes the latest run of the unit, which stopped for the human, as "How a run ends" in
`ORCHESTRATOR.md` gives. With `--resume --stale`, it resumes the latest run when that run is stale, as "A stale run"
there gives. Run with no argument, it prints its usage.

When its standard output is a terminal, the command reports the status of its run to it and sets the terminal's title
to its unit and the role of the step that runs, as "How a run ends" in `ORCHESTRATOR.md` gives.

| Argument or option                           | What it is                                                                                                                                                                                                                                                                    |
|----------------------------------------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| `<unit>`                                     | A directory of `changes/`, by its name or by the four digits its name opens with                                                                                                                                                                                              |
| `--definition <file>`                        | Runs this definition, relative to the project root or absolute. Also `--definition=<file>`                                                                                                                                                                                    |
| `--resume`                                   | Resumes the latest run of the unit, which stopped for the human, by rerunning the step that stopped it, or with `--rounds` for a repeat that ran out by going on with its next round and rerunning no step. See "How a run ends" in `ORCHESTRATOR.md`                         |
| `--stale`                                    | With `--resume`, resumes the latest run when it is stale, by rerunning the step it was at, or every step of its group. Make sure first that nothing of that run still runs. See "A stale run" in `ORCHESTRATOR.md`                                                            |
| `--prompt <text>`                            | With `--resume`, the human's words to every step the resume starts with: the steps it reruns, or the steps of the first item of the new round when it reruns none. Also `--prompt="<text>"`                                                                                   |
| `--role <name>=<harness>/<model>[,<effort>]` | For this run, the step of that name runs on that harness and model, at that effort or at none. Once for each step, with a new run, not with `--resume`. Also `--role=...`. See "The definition" in `ORCHESTRATOR.md`                                                          |
| `--rounds <name>=<count>`                    | For this run, the repeat of that name runs `<count>` rounds at most in the place of its `times`, and `<count>` is greater than its limit. Once for each repeat, with a new run and with `--resume`. Also `--rounds=<name>=<count>`. See "How a run ends" in `ORCHESTRATOR.md` |
| `--skip-permissions`                         | Passed to the `agentrite run` of every step. The option belongs in the sandbox                                                                                                                                                                                                |
| `--follow`                                   | Prints each step's messages and tool calls while it runs. See "How a run ends" in `ORCHESTRATOR.md`                                                                                                                                                                           |

It refuses, starts nothing, writes nothing and exits 1 when:

* the project has no `agentrite.json`, or its file is not valid, as every command that reads the file refuses
* `orchestrator` is `false`, also with `--definition`. It says that the project opted out, and which key to change
* the path of `--definition` names no file. It names the path
* the definition is not of the form "The orchestrator" in `ORCHESTRATOR.md` gives, as one with a repeat without `name`,
  with a step or a repeat whose `name` is of another form, or with two steps, two repeats or a step and a repeat of one
  `name`. It names the definition's path, where in it the
  fault is, what is wrong and what it must hold
* the definition has a step of the review-merger that no reviewer step directly precedes in its list of steps, or a
  reviewer step that the review-merger merges and that holds `stopWhen`. It names the `role` of the step of the
  review-merger, or the `stopWhen`, as it does any fault of the definition
* the definition has a group of fewer than two steps, a group that holds a repeat or a group, a step of a group whose
  role does not say that it is parallelizable, two steps of a group with the same role, harness and model, or a group
  of two or more reviewer steps that no step of the review-merger directly follows. It names the group, as it does
  any fault of the definition
* a name given to `--rounds` is that of no repeat of the definition the run would run. It names the name, and lists the
  names of the repeats the definition holds, or says that it holds no repeat with a name
* the count given to `--rounds` for a repeat is not greater than the repeat's limit, its `times`. It names the repeat
  and its limit, and says that the count must be greater than it
* a name given to `--role` is that of no step of the definition the run would run, also when it is the name of a repeat.
  It names the name, lists the names of the steps that hold one, or says that no step holds one, and says that the
  option takes the `name` of a step
* a harness given to `--role` is one that `harnesses` in `agentrite.json` does not name. It names the harness and the
  harnesses the project has
* the definition with the harness and model of every `--role` in it is one the command refuses, as one with two steps of
  a group of the same role, harness and model. It names the `--role` that brought the fault, and where in the definition
  it is and what is wrong
* `changes/` holds no directory for the unit, or more than one for its digits
* the unit's status is not `approved`. It names the status, and says that a run starts the work of an approved unit.
  For a `draft` unit it also says that the record read in this checkout is `draft`, and that a unit not yet approved
  is approved on the default branch with `npx agentrite approve <unit>`. It says that a unit approved on the default
  branch already means a checkout that holds the record from before the approval, which is recovered by merging the
  default branch into the branch the run is on, on the host, and running again, and that the work of a clone the
  sandbox kept is brought back to the host first. A `record.md` that is missing, or holds no status, is refused as
  one that is missing a status field
* the branch checked out in the project root ends in `--` and a variant that is not one or more words of the lowercase
  letters `a` to `z` and the digits `0` to `9`, joined by single hyphens. It names the branch and the form a variant
  takes. A directory that is in no git repository, and a detached `HEAD`, are not refused
* `.orchestrator`, `.orchestrator/.gitignore` or the run's own directory of `.orchestrator` is a symbolic link,
  `.orchestrator` or that directory is there and is not a directory, or `.orchestrator/.gitignore` is there and is not
  a regular file. The run's own directory is `.orchestrator/<unit-directory>`, and on a variant's branch
  `.orchestrator/<unit-directory>--<name>`, with the variant's name. It names the path, says that it is not what the
  command makes there, and says to remove it

With `--resume`, it refuses as a run does for `agentrite.json`, for `orchestrator`, for the unit, for the form of the
variant and for the paths under `.orchestrator`. It refuses `--definition`, saying that a resume runs the definition of
the run it resumes, and `--role`, saying that a resume runs the steps as the run it resumes ran them, and in the place
of the refusal of a unit that is not `approved`, it refuses a unit whose status is neither `approved` nor
`in-progress`, naming the status and saying that a resume takes a unit that is approved or in progress. Beside these, it
refuses, starts nothing, writes nothing and exits 1 when:

* the unit has no run on the variant of the branch checked out. It names the unit, and the variant or that the runs
  it looked for have none
* without `--stale`, the latest of those runs has not ended, or ended with a status other than 3. It names the run,
  its state and what `agentrite runs` gives after the state, and says that a resume takes a run that ended with 3,
  which a run does when it stops for the human. For a stale run that was at a step it also says that
  `--resume --stale` resumes it, once you have made sure that neither the command of that run nor the harness of a step
  of it still runs
* with `--stale`, the latest of those runs has had a sign of life in the last 60 seconds. It names the run and its
  state, and says that a run is stale once it has had no sign of life for 60 seconds
* with `--stale`, the latest of those runs has ended. It names the run and what `agentrite runs` gives for it, and for
  a run that ended with 3 says that `--resume` without `--stale` resumes it
* the latest of those runs is stale and was at no step yet, with `--stale` and without it. It names the run, and says
  that once its directory is removed the run before it, when there is one, is the latest of the unit and variant
* the latest of those runs is stale, was at a group, and its `state.json` holds no `steps`, with `--stale` and without
  it. It names the run, and says that the run was made before the kit kept the steps of a run, and that you take over
  from where it was
* the latest run's `state.json` holds no `branch`, or one other than the branch checked out. It names both
* the latest run has no record, its record is not of the form the command writes, or its `definition.json` or its
  `state.json` is not as the record holds. It names the run, says that a resume takes a run made where it is resumed
  whose files are as that run left them, and that `npx agentrite orchestrate <unit>` starts a new run. Where the
  records are kept is in "What .orchestrator holds" in `ORCHESTRATOR.md`
* the latest run's `state.json` or `definition.json` cannot be read, a symbolic link at its name among it, or is not
  of the form the command writes, for which `agentrite runs` lists a run as `faulty`, or its `state.json` holds an
  end and no step it was at. It names the file and what is wrong with it
* the latest run's `definition.json` names a role or a harness that `agentrite.json` does not, as a run refuses its
  definition. It names the file, where in it the fault is, what is wrong and what it must hold
* a name given to `--rounds` is that of no repeat of the run's `definition.json`, which holds no repeat with a name when
  the run was made before repeats had names. It names the name, and lists the names of the repeats or says that it holds
  none
* the count given to `--rounds` for a repeat is not greater than its limit, the one the resumed run holds in `rounds`
  of its `state.json`, or else its `times`. It names the repeat and its limit, and says that the count must be greater
* an override of the latest run's `state.json` names a harness that `agentrite.json` does not. It names `state.json`,
  the step and the harness
* the latest run's `state.json` holds a session that is not a letter or a digit followed by up to 127 letters, digits,
  `-` and `_`. It names the session's role and harness and the form a session takes

Every other refusal of `--resume` holds with `--stale` too.

`--prompt` or `--stale` without `--resume` is refused with the usage, as wrong arguments are. So are a value of `--role`
without `=` or without `/` after it, with a name that is not of the form of a step's `name`, or with an empty harness,
model or
effort, the effort being empty when the value ends in `,`, and two `--role` for one name. So is a value of `--rounds`
that is not a name of the form of a repeat's `name`, `=` and a whole number of one or more in decimal digits, and two
`--rounds` for one name.

It takes no `--`: a step's harness gets the arguments the definition and the command give it, and no other.

While it runs, a run or a resume:

* passes a session to a step's harness only when it is of the form above. A session a harness gives that is not is kept
  neither among the run's sessions nor for a later step: the command says so on standard error, and the next step of its
  role on that harness and model starts a session of its own
* makes sure, before each write in the run's directory, that the directory, with every link resolved, is
  `<run>/` in the run's own directory of `.orchestrator`, in the project root. When it is not, the command writes
  nothing more, ends
  the step that runs by `SIGTERM` to its process group and `SIGKILL` when a process of the group is left 10 seconds
  later, names the directory it found where the run's directory should be, and exits 1

| Environment variable | What it is                                                                                                 |
|----------------------|------------------------------------------------------------------------------------------------------------|
| `XDG_STATE_HOME`     | Where the record of each run is kept, `agentrite/.orchestrator-runs/` in it, in place of `~/.local/state`  |

Every step runs in a process group of its own. `SIGINT`, `SIGTERM` and `SIGHUP` sent to the command, as Ctrl-C on
the terminal and `kill <pid>` send them, are sent on to the step that runs, and the command then ends by the same
signal.

It exits with `0` for a run that ran every item of the definition to its end, `1` when it refuses or fails, `2` for
wrong arguments or none, which it refuses with its usage, and `3`, its own status, for a run that a step or a
repeat stopped, which waits for the human. A resume exits as a run does. See [Exit statuses](#exit-statuses).

See "The orchestrator" in `ORCHESTRATOR.md`.

## agentrite runs

```sh
npx agentrite runs [<number>] [--limit <count>] [--json]
```

Lists the runs of the orchestrator in the directory it runs in. It reads `.orchestrator/` as it stands there and
nothing else: no `changes/`, no `agentrite.json` and no git, so it runs in a directory that has none of them. A run is
a directory `.orchestrator/<unit-directory>/<run>/`, or `.orchestrator/<unit-directory>--<name>/<run>/` for a run of
the variant `<name>`, whose `<unit-directory>` is four digits, a hyphen and at least one character more, whose `<name>`
is a variant's name and whose `<run>` is an instant of the form `2026-10-21T10:00:00Z`. No other directory of
`.orchestrator/` is listed, whatever it holds, and nor is a run whose directory holds no `state.json`, which the
orchestrator writes right after making the directory. The runs come by the instant they started, the latest first. Runs
that started at the same instant come in the order of their unit directories, and runs of one unit with no variant
first and then by the variant's name. The options may stand at any place among the arguments.

Each run is one line: the instant it started, the four digits of its unit followed by `--` and its variant for a run on
a variant's branch, its state, and what the state gives. The first three are padded to the widest value of their column
among the lines listed, the columns separated by two spaces. The variant is the one the directory's name gives. The
state is judged by the rule of "What .orchestrator holds" in `ORCHESTRATOR.md`, on the clock of the machine the command
runs on:

* `running`: the run has no end and a sign of life in the last 60 seconds. The line gives the step the run is at, as the
  line the orchestrator prints before a step names it, without `: started`, or `before its first step`
* `stale`: the run has no end and no sign of life in the last 60 seconds. The line gives `no sign of life since` and the
  instant of its `heartbeat`, or `no sign of life` for a run with none, then `, at` and the step, or
  `, before its first step`
* `ended`: the run's `state.json` holds an end, whatever its `heartbeat` holds. The line gives the line of its end, as
  `state.json` holds it, and for a run that a failure of its harness stopped and that reported an error, after it a
  space, `The harness reported:`, a space and the first line of the error, cut to its first 100 characters, as
  `state.json` holds it
* `faulty`: a file of the run cannot be read or is not of the form the orchestrator writes. The line gives the fault,
  which names the file and what is wrong with it, a line break in it written as `\n` and a carriage return as `\r`

A run is `faulty` when:

* its `state.json` or `definition.json` cannot be read, a missing `definition.json` among it, is not JSON or is not of
  the form the orchestrator writes
* anything but a regular file, such as a symbolic link, a directory or a named pipe, stands at the name of its
  `state.json` or `definition.json`. `runs` neither follows nor reads it, and the fault says that it is no regular file.
  A run whose directory holds a symbolic link at `state.json` is listed, also when the link names nothing
* its `at` names a step its definition does not have
* its `heartbeat` is there and cannot be read
* the outcome file of a step of its `steps` is there and cannot be read, is not JSON or is not an outcome of the form
  of "The outcome of a step" in `ORCHESTRATOR.md`

A missing `heartbeat`, followed file, outcome file, `response.md` or `error.txt` is no fault. A symbolic link, or
anything else but a regular file, at its name is read as missing and is no fault either. So is a file of a step whose
name is not that of a file directly in the run's directory, as a role that holds `/` makes. A faulty run is listed in
its place among the others, and the command exits `0`.

```text
2026-10-23T10:05:00Z  0081--opus  running  step 2, round 1 of 3, reviewer, opencode, openai/gpt-6.2-sol
2026-10-23T09:40:00Z  0081        stale    no sign of life since 2026-10-23T09:41:10Z, before its first step
2026-10-22T16:00:00Z  0080        ended    The run ran every item of the definition to its end.
```

What the line of an `ended` run with an error of its harness gives, after its instant, its unit and its state, reads:

```text
Step 1 stopped the run: its harness exited with 1. The harness reported: API Error: 500 stub: Internal server error.
```

`<number>` is exactly four digits. With it the command lists the runs whose unit directory opens with those digits and a
hyphen, those of every variant among them. Without a limit at most 50 runs are listed. `--limit <count>` sets another
maximum and `--limit 0` lists every run. The limit counts the runs that remain after `<number>`. When the limit leaves
runs out, the listing ends with the line

```text
showing <shown> of <total> runs, --limit 0 shows them all
```

When there is nothing to show, because there is no `.orchestrator/`, it holds no run, or no run is of the unit that
`<number>` names, the listing is the one line `no runs`, or `no runs of` and the number when one was given. The command
exits `0`.

With `--json` the command prints one JSON document instead: an object with the key `runs`, an array of the runs listed
in the same order, and the key `total`, the number of runs there are after `<number>` and before the limit. What a
later release may change in the document is in [The JSON documents](#the-json-documents). Each run is an object with:

* `number`, a string of the four digits of its unit, and `unit`, the name of its unit directory
* `variant`, its variant, or `null` for a run without one, and `branch`, the branch its `state.json` holds, or `null`
  for a run without one, as one from before `state.json` held it
* `run`, the instant it started, and `directory`, the path of its directory from the directory the command runs in
* `state`, one of `running`, `stale`, `ended` and `faulty`
* `heartbeat`, the instant its `heartbeat` holds, or `null` when it holds none of the form, is missing, or is a
  symbolic link or anything else but a regular file
* `step`, `null` for a run that is not at a step yet, or an object with the step's `number`, its `round` and the
  `rounds` of its repeat, both `null` for a step outside a repeat, its `role`, its `harness`, its `model` and its
  `effort`, or `null` for a step without one
* `followed`, the path from the directory the command runs in of the file that holds the followed output of the run's
  step, or `null` for a run with no step and when the run's directory holds no such file, as for a run from before the
  followed files or a step whose file is not yet made. It is also `null` for a symbolic link or anything else but a
  regular file at the file's name, and for a name that is not that of a file directly in the run's directory. The
  command reads whether the file is there and not what it holds
* `ended`, `null` for a run without an end, or its end as `state.json` holds it, with its `status`, its `line` and its
  `error`, a string for a run that a failure of its harness stopped and that reported an error, and `null` otherwise,
  also for an end written before `state.json` held it
* `resumes`, the path of the directory of the run it resumes, in the form of `directory`, or `null` for a run that
  resumes none, also for one from before `state.json` held it. The run it names need not be there
* `steps`, `null` for a run from before `state.json` held them, or an array with one object for each step the run
  started, in the order they started, empty for a run that started none. A step of a group that a resume keeps is not
  among the resume's steps. Each object holds:
    * `number`, `round`, `rounds`, `role`, `harness`, `model` and `effort`, as those of `step`
    * `asked`, `true` for an ask again and `false` for any other step
    * `followed`, the path from the directory the command runs in of the step's followed file, or `null` when the run's
      directory holds no such file
    * `outcome`, the outcome as the step's outcome file holds it, an object of the form of "The outcome of a step" in
      `ORCHESTRATOR.md`, or `null` when the run's directory holds no outcome file of the step
    * `response`, the path of the step's `response.md`, or `null` when there is none
    * `error`, the path of the step's `error.txt`, or `null` when there is none
* `fault`, `null` for a run that is not `faulty`, or the line that names the file and what is wrong with it

A faulty run holds `number`, `unit`, `variant`, `run` and `directory`, read from the name of its directory as for any
run, `state` and `fault`. Every other key of it is `null`.

When there is nothing to show, `runs` is an empty array and no line of text is printed.

A faulty run is listed and does not make the command refuse. It prints what is wrong, then its usage, and exits 2 for
a `<number>` that is not four digits, a second `<number>`, `--limit` without a value or given twice, a `<count>` that is
not a whole
number of zero or more, and an option the command does not take.

| Argument or option | What it is                                                                          |
|--------------------|-------------------------------------------------------------------------------------|
| `<number>`         | Four digits. Lists the runs of the unit or units whose directory opens with them    |
| `--limit <count>`  | Lists at most that many runs, 50 without it, and every run for 0                    |
| `--json`           | Prints one JSON document in place of the text                                       |

It exits with `0`, `1` when it refuses or fails, and `2` for a wrong argument, as [Exit statuses](#exit-statuses)
says.

## A command of an extension

```sh
npx agentrite <command> [<argument>...]
```

Runs a command that the kit does not have and that an extension of the project adds, a package that `extensions` of
`agentrite.json` names. It runs the file the extension's manifest gives for it with the Node.js the kit runs on, with
the arguments after the command's name as they were given, in the directory, the environment and on the standard input,
output and error the kit's command was started with. The kit reads none of the arguments, and prints nothing of its own
but for the line of a signal. The arguments, options and environment variables of the command are the extension's. Run
it from the project root: only the `agentrite.json` and the `node_modules` of the directory it is run in are read.

It exits with the status the extension's command exited with. For one that a signal ended it prints one line on standard
error that names the command and the signal, and exits 1. While the command runs, the kit waits through `SIGINT`, which
a terminal sends to both, and passes `SIGTERM` and `SIGHUP` on to it.

`npx` does not give that status for Ctrl-C: it ends by `SIGINT`, whatever the command exits with. Where the status
after Ctrl-C matters, run the command as `node_modules/.bin/agentrite <command>`.

A name that a command of the kit has runs the kit's command. A name that neither the kit nor an extension has is refused
as an unknown command, with the usage and status 2, also in a project with no `agentrite.json`. `agentrite.json` is read
for a first word only when the word is of the form of a command's name, lowercase words joined by single hyphens, and is
no command of the kit: any other word, as `--help`, is answered as ever, whatever the file holds. In a project whose
`agentrite.json` is not valid, a word that is so read is refused as every command that reads the file refuses, with
status 1. The extensions are judged before the word is looked for among their commands. So while one of the project's
extensions is at fault, every word that is so read is refused with status 1, one that no extension has among them, with
a message that names the package, what is wrong and what must be there.

See [EXTENSIONS.md](EXTENSIONS.md).

## check-changes

```sh
npm run check-changes
node node_modules/agentrite/scripts/check-changes.mjs [<repository root>]
```

The change check. It compares the committed work on the current branch with the default branch, and exits with 1
and a list of the offending units when the `spec.md` or `plan.md` of a unit that is `implemented` or `cancelled` on
the merge base with the default branch changed, such a unit was deleted, an implemented plan has unticked tasks, or
an entry of `## Log` or `## Amendments` of a `record.md` stands after a blank line that separates it from an entry
before it in the same section. Such an entry is named by its first line, and one that already stood after a blank
line on the default branch is not rejected. A cancelled unit's plan with unticked tasks is not rejected.

The default branch is the one that `defaultBranch` names in the `agentrite.json` at the repository root, as that
file is in the working tree. The check takes the local branch of that name, and `origin/<default branch>` when the
local one gives no common ancestor. When neither gives one it fails, and names the two it tried.

| Argument or option  | What it is                                                                           |
|---------------------|--------------------------------------------------------------------------------------|
| `<repository root>` | Optional, and the working directory when it is not given. It takes no other argument |

It exits with `0`, `1` for units at fault or a check that failed, and `2` for more than one argument, which it
refuses with its usage and without checking anything, as [Exit statuses](#exit-statuses) says.

See "Installing it into a project" and "The project's settings" in `SETUP.md`.

## check-commit-message

```sh
node node_modules/agentrite/container/check-commit-message.mjs <commit message file>
```

The check of a commit message against the trailers the standards forbid, which the `commit-msg` hook of the project
and that of the sandbox run. It reads the file and refuses the message when a line of it starts with `Co-Authored-By:`
or `Claude-Session:`, the name in any case, as git reads a trailer's name, with nothing before it and the colon right
after it. A line that starts with `#` is not read, and a name anywhere but at the start of a line refuses nothing.

For a message it does not refuse it prints nothing. For one it refuses it prints on standard error, for each
offending line, `line <number>: <line>`, with the line's number in the file and the line as written, and then:

```
The standards forbid the trailers Co-Authored-By and Claude-Session, even when a harness asks for them, so remove
these lines and make the commit again. Do not skip this check, as with --no-verify: the standards forbid that too.
```

A file it cannot read it refuses with `check-commit-message: cannot read <path>: <reason>`.

| Argument or option      | What it is                                                                  |
|-------------------------|-----------------------------------------------------------------------------|
| `<commit message file>` | The file that holds the message, as git gives it to a `commit-msg` hook     |

It exits with `0` for a message it does not refuse, `1` for one it refuses or a file it cannot read, and `2` for no
path or more than one, which it refuses with what is wrong and its usage, reading nothing, as
[Exit statuses](#exit-statuses) says.

See "Git hooks" in `SETUP.md`.

## check-branch-commits

```sh
node node_modules/agentrite/container/check-branch-commits.mjs
```

The check of the commits a branch would take against the trailers the standards forbid, which the
`reference-transaction` hook of the project and that of the sandbox run. It takes no argument and reads on standard
input a line `<branch> <commit>` for each commit, and judges each commit's message as
[check-commit-message](#check-commit-message) judges one.

For messages it does not refuse it prints nothing. Otherwise it prints the line `check-branch-commits: refused` on
standard output, by which the hook tells a refusal from a check that did not run, and on standard error, for each branch
with a commit
it refuses, the branch, each such commit with its abbreviated id and subject, in the order read, each offending line
with its number in the message, and then:

```
The standards forbid the trailers Co-Authored-By and Claude-Session, even when a harness asks for them, so
<branch> was not moved. Make these commits again without those lines, a commit just made by running its command
again without them. Do not skip this check, as with --no-verify: the standards forbid that too.
```

A commit git cannot read it refuses with `check-branch-commits: cannot read the commit <commit>: <reason>`, and a
line that is not `<branch> <commit>`, a branch name that git takes and the commit as its full object id, with
`check-branch-commits: line <number> of standard input is not <branch> <commit>: <line>`.

It takes no argument, option or environment variable of its own.

It exits with `0` when it refuses nothing, `1` for a message it refuses, a line it cannot take or a commit it cannot
read, and `2` for an argument, which it refuses with what is wrong and its usage, reading nothing, as
[Exit statuses](#exit-statuses) says.

See "Git hooks" in `SETUP.md`.

## sandbox.sh

```sh
./sandbox.sh [--rebuild] [--mount HOST[:ro]]... UNIT [--variant NAME] [COMMAND...]
./sandbox.sh [--rebuild] [--mount HOST[:ro]]... --in-place [COMMAND...]
./sandbox.sh [--rebuild] [--mount HOST[:ro]]... --workdir DIR [COMMAND...]
./sandbox.sh --connect UNIT [--variant NAME] [COMMAND...]
./sandbox.sh [--rebuild] [--mount HOST[:ro]]... BRANCH [COMMAND...]
./sandbox.sh --connect BRANCH [COMMAND...]
```

The forms with `BRANCH` are those of a sandbox-only project, as said below, which takes `--in-place` and `--workdir`
too and has no form with `UNIT`. A project with the process has no form with `BRANCH`.

Starts the sandbox, from the project root, with what the form names mounted at `/work`, and opens a shell in it.
With `--connect` it starts nothing, and runs beside a unit run that is under way. A unit given by a number that no
branch holds gets its branch first, cut from the default branch that `agentrite.json` names. It gets none when the unit
is `draft` there, until the unit is approved there, nor when it is `implemented` there, further work on it being a new
unit, nor when it is `cancelled` there. With `--variant` the run is of a variant of the unit, on a branch of its own,
and a variant's branch that does not exist is cut from the unit's branch as that branch is.

Every form but `--connect` reads `bell`, `modelServer` and `harnesses` from the project's `agentrite.json` at each
start, before it asks the host's harnesses, Docker or npm anything. The image holds the harnesses that `harnesses`
names and no other, and is built again at the start after the list changed. With `"bell": true` those harnesses ring
the terminal's bell. With `"modelServer": true` the firewall admits the port of the local model server, and with
`false` it admits nothing of the host, as "The local model server" in `SANDBOX.md` says. It refuses a project with no
`agentrite.json`, a file that lacks `bell` or whose `bell` is neither `true` nor `false`, a file that lacks
`modelServer` or whose `modelServer` is neither `true` nor `false`, and a file that lacks `harnesses` or whose
`harnesses` is not a list of one or more of the kit's harnesses, with a message that names the file, the key and what
it must hold, and starts nothing. `bell` is judged first, then `modelServer`, then `harnesses`. See "The project's
settings" in `SETUP.md`.

Before it builds anything, it refuses a project's `sandbox/compose.project.yml` that gives a harness's version, such as
`CLAUDE_CODE_VERSION`, that is not an exact version, and one that sets `HARNESS_PACKAGES`, `HARNESS_INSTALLS`,
`HARNESS_RECORD`, `HARNESS_DIRECTORIES` or `KIT_ALLOWLIST`, which are the kit's to set. In a project whose `harnesses`
names `agy`, it refuses one that gives `AGY_VERSION` too, whatever the value, an exact version among them, since
Antigravity CLI is always installed at its latest release. The message names the file, the argument and what to do. See
"Holding a harness version" and "Reaching more hosts" in `SANDBOX.md`. It refuses one that sets `MODEL_SERVER_ADMITTED`
too, with a message that names the file, that the variable is the kit's to set, and that `modelServer` in
`agentrite.json` admits the local model server.

In a project whose `agentrite.json` holds `"modelServer": true` and whose `harnesses` names `opencode`, every form but
`--connect` reads the host's OpenCode configuration at each start, before it asks the host's harnesses, Docker or npm
anything: `~/.config/opencode/opencode.json` or `~/.config/opencode/opencode.jsonc`, with the comments and trailing
commas OpenCode accepts. It gives OpenCode in the sandbox the local providers of the file, and nothing else of it, as
"The local model server" in `SANDBOX.md` says. Any other start reads nothing of the file. Before the container starts
it prints one line to standard error: `sandbox.sh: OpenCode is given the local provider "<name>" of <file>`, with
each provider it gives named, or that the file holds no local provider on port `11434`, or that there is no
`opencode.json` or `opencode.jsonc` in `~/.config/opencode/`. With no file, or no local provider, the start goes on.
It refuses, with `1` and starting nothing, a file that cannot be read, one that is not a JSON object once its
comments and trailing commas are taken out, a `~/.config/opencode/` that holds both files, and a local provider whose
`models`, or a model of them, is not a JSON object. The message names the file, or the two, the provider and the
model where there is one, what is wrong and what to do.

Every form but `--connect` also reads the following of the host for Claude Code, Junie and Copilot CLI at each start,
before it asks the host's harnesses, Docker or npm anything:

* With `claude` in `harnesses`, the host's `~/.claude/settings.json`, which is read and parsed whole and of which only
  `cleanupPeriodDays` is given to the sandbox. Without the file or the key the start goes on. It refuses, with `1` and
  starting nothing, a file that cannot be read or is not a JSON object, and a value that is not a whole number of 1 or
  more
* With `claude` in `harnesses`, whether `~/.claude/statusline-command.sh` is a file that can be read. When it is, Claude
  Code in the sandbox is given it as its status line. When it is not, the start goes on and gives none, so that a status
  line set inside the sandbox stays. The start refuses nothing of it
* With `claude`, `junie` or `copilot` in `harnesses`, that harness's token file, `agentrite/claude-token`,
  `agentrite/junie-token` or `agentrite/copilot-token`, in the directory that `XDG_CONFIG_HOME` gives in the table
  below, or else in `~/.config`. When the file is missing or holds only white space, the start goes on, and for Junie
  and Copilot CLI it says on standard error that the harness will not be logged in. For Claude Code it says nothing, and
  Claude Code uses the login it saved or asks for `/login`. It refuses, with `1` and starting nothing, a file that
  cannot be read, one with a token that the file's group or others may read, and a token with a tab or a line break
  inside it. The message names the file and never the token

| Argument or option | What it is                                                                                   |
|--------------------|----------------------------------------------------------------------------------------------|
| `UNIT`             | Mounts a clone of the unit's branch, given by its name or by the unit's number in its name   |
| `--variant NAME`   | Runs a variant of the unit, on the branch `<unit's branch>--NAME`. Optional                  |
| `--in-place`       | Mounts the project root, as it is                                                            |
| `--workdir DIR`    | Mounts `DIR`, as it is                                                                       |
| `--connect UNIT`   | Runs the command in the container of the unit's run that is under way. Takes `--variant`     |
| `BRANCH`           | In a sandbox-only project, mounts a clone of the local branch of that name                   |
| `--connect BRANCH` | In a sandbox-only project, runs the command in the container of the branch's run             |
| `--rebuild`        | Builds the image before running, even if it exists and holds the wanted harness versions     |
| `--mount HOST`     | Also mounts the host directory `HOST` at `/mnt/<basename>`, read-write. It may be repeated   |
| `--mount HOST:ro`  | The same, read-only                                                                          |
| `--`               | Ends the options, so that what follows is the unit or the command, even one opening with `-` |
| `COMMAND...`       | Runs this instead of the shell                                                               |

`--variant` is given as `--variant NAME` or `--variant=NAME`, before `UNIT` or as the argument right after it. It is
refused with `--in-place` and `--workdir`, and when given twice. Besides `--variant`, `--connect` takes no option.

A unit run, of a variant or not, mounts of the project root's `.reviews` and `.orchestrator` only its own directory of
each, `<unit-directory>` for a run on a unit's branch and `<unit-directory>--<name>` for a run on a variant's branch,
read-write, at the same place under `/work`, and `.reviews/security-accepted.md`, read-only, when the project root has
it. It makes its two directories when they are missing, and makes `.orchestrator/.gitignore` hold `*`, in the project
root and in the clone. On a branch whose name is not of either form, it mounts neither, starts all the same, and says on
standard error that the branch `<branch>` is not named as a unit's branch is, so neither is mounted, and that what the
run writes there stays in its clone and is lost when the clone is removed.

A unit run of a variant, and a run on a branch of a sandbox-only project whose name holds `--`, has a home of its own in
the project's log directory, into which what the variant shares is copied before it and out of which its logins are
copied back, as "A variant's home" of `SANDBOX.md` says. It refuses, with `1` and starting no container, when a copy
before it fails, and a copy that fails after it turns the status `0` of the command into `1`. Every other run of a
project that has a variant's home copies the variants' logins back before it, and one that cannot says so and goes on.

On a branch of either form, it also refuses, with `1` and starting no container, when `.reviews`, `.orchestrator` or
its own directory of either is a symbolic link or not a directory, or `.orchestrator/.gitignore` or
`.reviews/security-accepted.md` is a symbolic link or not a file. It checks the project root before it makes the clone,
and then the clone, where it checks `.reviews/security-accepted.md` only when the project root has the list. The message
names the path, says what the sandbox does there, and says to remove it and start again.

In a sandbox-only project, the shim that `init` and `refresh` write there passes `--sandbox-only` to the kit's
wrapper, and the sandbox takes the forms of a sandbox-only project:

* `BRANCH` is the name of a branch. A local branch of that exact name is run as it is. A name that is no local branch
  gets a branch of that name first, cut from the head of the local branch that `defaultBranch` in `agentrite.json`
  names, and the cut is said on standard error, with the branch it was cut from and the commit. Only local branches
  are looked at, no name is matched as a number, and nothing of `changes/` is read: a name of digits is a branch's name
  as any other is. A name that git takes for no branch, such as `HEAD` or one holding a space or `..`, is refused with
  `1`, and nothing is cut or started. A missing local default branch is refused with `1` as it is for a unit
* The run on the clone is made, brought back and resumed as a unit run is, and its container is named after the
  branch. Neither `.reviews` nor `.orchestrator` is mounted or made
* `--connect BRANCH` runs the command in the container of the run of the local branch of that exact name. A name that
  is no local branch is refused with `1`, and nothing is cut
* `--variant` is refused in every form with `2`, before anything is read, built or cut: variants belong to the change
  process
* `--in-place` and `--workdir` run as they do in a project with the process
* The forms printed with a refusal of the arguments, and when nothing to mount was given, are those of a sandbox-only
  project

`--sandbox-only` is the shim's to pass, before the project root. Typed as an argument of `./sandbox.sh`, in either kind
of project, it is refused as an option the sandbox does not take, with `2`.

A word that opens with `-` where an option stands, and is none of the options above, is refused, named, and the
forms printed. A unit or a command that opens with `-` goes after `--`. A command's own options after the unit, or
after `--in-place COMMAND`, are the command's, and are passed on as they are.

Before the command in the container starts, or the one of `--connect`, it exits with `2` for wrong arguments and with
`1` for every other refusal or failure of its own: among them an `agentrite.json` at fault, a unit that names no branch,
a unit given by a number that names no branch and that is draft, implemented or cancelled on the default branch, a run
under way for the branch or none to connect to, a clone not yet brought back, a project's compose file that gives a
version of another shape, or gives `AGY_VERSION` where `harnesses` names `agy`, or sets what is the kit's to set, a
version of OpenCode below 2, from the project's `sandbox/compose.project.yml` or from the host's `opencode`, the host's
OpenCode configuration, Claude Code settings or a token file at fault, and Docker or npm that cannot be asked. A Docker
command it runs before that which fails, as Compose reading the configuration or the build of the image, ends it with
Docker's status, which it passes on. Once the command started, it passes on the command's status, as [Exit
statuses](#exit-statuses) says. A unit run of a new clone that holds a `package-lock.json` installs the clone's
dependencies with `npm ci` in the container before the command, and when that install fails it starts no command and
passes on npm's status.

With a project's `sandbox/Dockerfile`, `--rebuild` builds that file anew on the image too. See "Adding software to
the sandbox" in [`SANDBOX.md`](SANDBOX.md).

| Environment variable | What it is                                                                                                                                                                                       |
|----------------------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| `SANDBOX_MEM_LIMIT`  | The memory limit, in place of the `8g` that `init` writes in `sandbox/compose.project.yml`                                                                                                       |
| `SANDBOX_CPUS`       | The CPU limit, in place of the `6` that `init` writes in `sandbox/compose.project.yml`                                                                                                           |
| `TERM`               | The terminal type, passed to the command. One the image lacks becomes `xterm-256color`                                                                                                           |
| `COLORTERM`          | Whether the terminal shows 24-bit colour. Passed to the command when set and not empty                                                                                                           |
| `XDG_STATE_HOME`     | Where the clones of unit runs are kept, in place of `~/.local/state`                                                                                                                             |
| `XDG_DATA_HOME`      | Where the project's log directory is, in place of `~/.local/share`                                                                                                                               |
| `XDG_CONFIG_HOME`    | The directory in which the token files of Claude Code, Junie and Copilot CLI, `agentrite/claude-token`, `agentrite/junie-token` and `agentrite/copilot-token`, are read, in place of `~/.config` |

See in `SANDBOX.md` "Before the first run", "Running a unit", "Running on a branch without the change process",
"Getting the work back", "Two agents on one unit", "Two implementations of one unit", "Running on the tree as it is",
"Reaching more hosts", "Holding a harness version", "The bell" and "Where things are kept on the host".

## The JSON documents

The form of the JSON documents of [`agentrite runs`](#agentrite-runs) and [`agentrite units`](#agentrite-units) with
`--json` holds within a major version of the kit:

* a later release only adds keys, and a key keeps its name and its meaning
* a value of a key that is one of several words, as `state` or `status`, may be added

So a reader ignores a key it does not know, and takes an unknown word as one it does not know. A major release may
change the form, and its section of `CHANGELOG.md` says how.

## Exit statuses

Every command of the kit exits with a status that means the same in each:

| Status     | What it means                                                                                     |
|------------|---------------------------------------------------------------------------------------------------|
| `0`        | The command did what it was asked                                                                 |
| `1`        | The command was given arguments it takes, and refused or failed. Its message says why             |
| `2`        | The arguments are wrong. It says what is wrong, prints its usage or its forms, and starts nothing |
| `3` and up | A meaning of one command's own, which that command's section in "Commands" names                  |

* A check that finds something at fault, as the change check does, ends with `1`
* The arguments are wrong for an option the command does not take, an option without its value, a value not of the
  form the option takes, arguments that do not go together, and one that is missing
* No two meanings of one command share a status. One command of the kit has a status of its own:
  `npx agentrite orchestrate` exits `3` for a run that stopped for the human

A command that runs another program and exits with that program's status passes on whatever that program gave, and
a caller cannot tell it from the command's own. Before that program started, the command's own statuses hold:

* A command of an extension, once it started. One that a signal ended has no status to pass on, and the kit exits `1`
* `npx agentrite run`, once the harness started. A harness that a signal ended has no status to pass on, and the
  command exits `1`
* `./sandbox.sh` with a unit, `--in-place` or `--workdir`, once the command, or the shell, in the container started.
  A unit run of a new clone passes on the status of the install of its dependencies as well, once that started:
  npm's, when the install fails and starts no command. A unit run whose command exited `0` and whose work was not
  brought back exits `1`. Before that, a Docker command it runs which fails, as Compose reading the configuration or
  the build of the image, passes on Docker's status
* `./sandbox.sh --connect`, once the connected command started
