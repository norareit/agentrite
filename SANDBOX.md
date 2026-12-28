# The sandbox

How the agent sandbox is used, by what a reader does with it. The commands that start it, with every argument and
option, are in "Commands" of [`COMMANDS.md`](COMMANDS.md), and what the sandbox confines is in
"What the sandbox defends against".

* [Before the first run](#before-the-first-run)
* [Running a unit](#running-a-unit)
* [Running on a branch without the change process](#running-on-a-branch-without-the-change-process)
* [Getting the work back](#getting-the-work-back)
* [Two agents on one unit](#two-agents-on-one-unit)
* [Two implementations of one unit](#two-implementations-of-one-unit)
* [Running on the tree as it is](#running-on-the-tree-as-it-is)
* [Commit messages](#commit-messages)
* [Logging in](#logging-in)
* [Reaching more hosts](#reaching-more-hosts)
* [Holding a harness version](#holding-a-harness-version)
* [Adding software to the sandbox](#adding-software-to-the-sandbox)
* [The status line](#the-status-line)
* [The bell](#the-bell)
* [The local model server](#the-local-model-server)
* [Where things are kept on the host](#where-things-are-kept-on-the-host)
* [What the sandbox defends against](#what-the-sandbox-defends-against)
* [When something goes wrong](#when-something-goes-wrong)

## Before the first run

The sandbox is a Docker container that a harness is run in, with a clone of a unit's branch or the project mounted
read-write at `/work`.

What a run needs:

* The host needs Docker, 23.0 or later: Desktop on macOS, Engine on Linux
* Never run it with `sudo`. When Docker needs elevated permissions on the machine, add the user to the `docker` group
  instead
* A run says what it mounts at `/work`, and there is no default. A command that names no unit, and gives no
  `--in-place`, no `--workdir` and no `--connect` either, starts nothing and names the forms

A project configures the sandbox with two files, and may add a third:

* `sandbox.sh` at the project root, a shim that execs `node_modules/agentrite/container/sandbox.sh` with the
  project root as its first argument, after `--sandbox-only` in a sandbox-only project
* `sandbox/compose.project.yml`, holding what varies per project: the Compose project name, the image name, the egress
  allowlist, the resource limits and, for a project with Playwright, the `PLAYWRIGHT_VERSION` build argument
* `sandbox/Dockerfile`, which the project may add for software it needs in the sandbox, such as a JDK, and which
  the wrapper builds on the kit's image. `init` and `refresh` do not write it. See "Adding software to the sandbox"

What a run does, besides what the sections below say:

* A unit run, or a run with `--in-place`, builds the image on first use and opens a shell in the container. A command
  appended to it runs instead of the shell, as in `./sandbox.sh 0029 claude` and `./sandbox.sh --in-place npm test`
* `./sandbox.sh --in-place --rebuild` builds the image again before running

## Running a unit

```sh
./sandbox.sh 0029 claude
./sandbox.sh feature-0029-sandbox-clone-of-the-branch claude
```

A unit run mounts a clone of the unit's branch at `/work`, not the developer's checkout. It is for the planner, the
implementer and the reviewer. Specifying is done on the host, on the default branch: the specifier commits the unit's
spec and record there, and the human approves them there.

The unit is a local branch, named in one of two ways:

* By its name
* By a number that its name holds as a whole number: `0029` names `feature-0029-sandbox-clone-of-the-branch`, and
  `29` and `002` name nothing

When a number names no branch, the wrapper cuts one from the default branch, which the first unit run of a unit
does. The default branch is the local branch that `defaultBranch` names in `agentrite.json`:

1. The wrapper reads the `agentrite.json` of the checkout the command is run from, as it is in the working tree, on
   whatever branch that checkout is and whether or not the file is committed. It is not the clone's
2. It looks at `changes/` as the default branch holds it, and takes the one unit there whose directory opens with
   that number and a dash
3. The branch is cut from the default branch. Its name is `feature`, `bugfix` or `task`, by the `kind` in the unit's
   record on the default branch, then a dash and the directory's name
4. The wrapper says what it cut, from which branch and commit and for which unit, before it builds an image or
   starts a container

No branch is cut for a unit that is `draft` on the default branch. Approve it there with `npx agentrite approve
<unit>`, and the same command cuts the branch, from the default branch with the approval on it. No branch is cut for a
unit that is `implemented` there either, since its work is done: further work on it is a new unit. A branch that exists
is run as it is, whatever its record holds, and the wrapper does not move it.

A run that cuts no branch and makes no new clone, as a unit run that resumes a clone, `--in-place` or `--workdir`, reads
only `bell`, `modelServer` and `harnesses` of `agentrite.json`, as "The bell", "The local model server" and "Holding a
harness version" say, and judges no other key. `--connect` reads none of it. A run that makes a new clone reads
`defaultBranch` too, from the same file as when a branch is cut, and is refused with the reader's message, before a
build and with no clone made, when the file is refused.

Before the container starts, the wrapper clones the repository, with that branch checked out at the commit the
host's branch is at:

* The clone holds what is committed and nothing else. Uncommitted work, ignored files such as a `.env`, and
  `node_modules` stay on the host. Without `node_modules` the role files under it are not found, the suite does not
  run, and the change check refuses too, since the files that `agentrite.json` names under `node_modules` are not
  there. So a new clone that holds a `package-lock.json` has its dependencies installed with `npm ci` in the
  container, as the agent and after the firewall, before the command or the shell starts:
    * The wrapper's standard error says first that the dependencies are being installed, and what npm prints, on its
      standard output and its standard error alike, is on standard error too. The standard output of the run is the
      command's own
    * An install that fails starts no command. The work is brought back as after any run, and the wrapper exits with
      npm's status. See "When something goes wrong"
    * A clone without a `package-lock.json` is not installed, and nothing is said of an install
    * A clone that an earlier run left is resumed as it is and not installed, and neither is the tree of `--in-place`
      or `--workdir`, nor a command of `--connect`
* A project's own role or standards file, named in `agentrite.json`, is in the clone only when it is committed
* The clone holds its branch as `origin/<branch>` and the host's local default branch as `origin/<default branch>`, at
  the commit the host's default branch is at when the clone is made, and no other branch, no tag and no object that
  only something else of the host reaches. `origin/<default branch>` is the base the change check compares with. With
  no local default branch the clone holds its branch alone. A clone that an earlier run left is resumed with what it
  holds, also when it was made before this rule, and discarding it, as "Where things are kept on the host" says, gives
  a clone by the rule
* The change check inside the clone reads the clone's own `agentrite.json`, which is the one committed on the unit's
  branch. So the file is committed: with none in the clone, the check refuses there
* Of the host's `.reviews` and `.orchestrator`, the run mounts one directory of each, at the same place under `/work`,
  and no other beside it: `<unit-directory>` for a run on the unit's branch and `<unit-directory>--<name>` for a run on
  a variant's branch. So what the run writes there is on the host as it is written. The wrapper makes the two
  directories on the host, and their mount points in the clone, as the developer before the container starts. It mounts
  the one of `.orchestrator` whatever `orchestrator` in `agentrite.json` holds
* The host's `.reviews/security-accepted.md`, when it is there, is mounted read-only
* The wrapper makes `.orchestrator/.gitignore` hold `*` in the project root and in the clone, so that git ignores the
  runs of the orchestrator on the host and in the container
* A branch whose name is not that of a unit's branch or of a variant's gets neither `.reviews` nor `.orchestrator`. The
  wrapper says so on standard error and starts the run all the same. What the run writes there stays in its clone, and
  is lost when the clone is removed
* The image, the allowlist, the limits and the harness versions are those of the checkout the command is run
  from, on whatever branch that is, and not those of the clone. A unit that changes `sandbox/compose.project.yml`
  runs without its own change until that is checked out on the host
* Where the clone is on the host is in "Where things are kept on the host"

Several runs:

* Two units run side by side, each on its own clone, in its own container, and each container has the full memory
  and CPU limits of the project's compose file
* Two runs never work on one branch: the container is named after the Compose project and the branch. See "Two
  agents on one unit"
* Two checkouts of one project on one host share a branch's clone
* A unit's variants run beside the unit's run and beside each other, each on a branch of its own. See "Two
  implementations of one unit"

Every command in the sandbox, of a unit run, of `--in-place`, of `--workdir` and of `--connect`, has the `TERM` and the
`COLORTERM` of the terminal the wrapper was run from, so a harness draws in the colours it draws in there on the host.
Run from a shell without a `TERM`, as a script may be, the command has the `TERM` Docker gives a command: `xterm` on a
terminal, and none without one. A `TERM` that the image holds no description of, as that of a terminal named after its
own program may be, is `xterm-256color` in the sandbox, with the host's `COLORTERM` beside it. `echo $TERM` in the
sandbox shows which it is.

The orchestrator, which takes a unit through its roles, runs in a unit run as any command does, and passes
`--skip-permissions` to every step. See "The orchestrator" of `ORCHESTRATOR.md`:

```sh
./sandbox.sh 0029 npx agentrite orchestrate 0029 --skip-permissions
```

From the shell of a unit run, it is `npx agentrite orchestrate 0029 --skip-permissions`.

`--follow` is given to the command in a unit run as on the host, to print each step's messages and tool calls while
it runs:

```sh
./sandbox.sh 0029 npx agentrite orchestrate 0029 --skip-permissions --follow
```

A run that stopped for the human is resumed in a unit run on the same branch, once the human has done what it
stopped for, with `--resume`, and with the human's words to the step it reruns in `--prompt`:

```sh
./sandbox.sh 0029 npx agentrite orchestrate 0029 --resume --skip-permissions --prompt "Take the second reading of R2."
```

For a unit run that starts nothing, see "When something goes wrong".

## Running on a branch without the change process

```sh
./sandbox.sh docs-rewrite claude
./sandbox.sh --connect docs-rewrite
```

A sandbox-only project uses the sandbox without the change process in `changes/`, the roles or the orchestrator. It
is set up with `npx agentrite init --sandbox-only` and the harnesses it uses, as in
`npx agentrite init --sandbox-only claude`, as "Installing it into a project" in [`SETUP.md`](SETUP.md) says, and its
`agentrite.json` holds `"process": false`. Its shim tells the sandbox so, and a run there is given a branch rather than
a unit:

* The local branch of that exact name is run on a clone, as a unit run is. Only local branches are looked at
* A name that is no local branch gets a branch of that name first, cut from the head of the local default branch that
  `defaultBranch` names in `agentrite.json`. The wrapper says what it cut, from which branch and at which commit,
  before it builds an image or starts a container. Nothing of `changes/` is read and no name is matched as a number:
  `0029` is cut as a branch named `0029`
* A name that git takes for no branch cuts nothing and starts nothing. See "When something goes wrong"
* A command given without saying what to mount is taken for a branch's name, so `./sandbox.sh claude` cuts a branch
  `claude`. The wrapper names the branch when it cuts it, and `git branch -d claude` removes it
* The clone is made, brought back, kept and resumed as a unit run's is, as "Getting the work back" says, and two runs
  never work on one branch, since the container is named after the Compose project and the branch
* Neither `.reviews` nor `.orchestrator` is mounted in the clone or made in the project root: both are the change
  process's
* `--connect BRANCH` runs a command beside the run of that branch, as "Two agents on one unit" says for a unit. It
  cuts no branch
* There are no variants. Two runs beside each other are given two branches. A branch whose name holds `--` is run in a
  home of its own all the same, as "A variant's home" says
* `--in-place` and `--workdir` run as they do with the process, as "Running on the tree as it is" says
* No commit message is checked, and no Markdown, as "Commit messages" says

A project that changes `process` in `agentrite.json` runs `npx agentrite refresh`, which rewrites `sandbox.sh` for the
other mode, as "The project's settings" in `SETUP.md` says. Until then the sandbox runs as the shim it has.

## Getting the work back

When the container exits, whatever its exit code, the wrapper brings the work back:

1. It fetches the clone's branch into the host's repository as `sandbox/<branch>`. Only that branch is fetched
2. It fast-forwards the host's branch to it, whether or not that branch is checked out, and removes
   `sandbox/<branch>`. When the host's branch cannot be fast-forwarded, the commits wait at `sandbox/<branch>`. So
   they do when the branch is checked out with a change to a tracked file, staged or not, and when the host's
   `reference-transaction` hook refuses the move, as said below. An untracked file holds it
   back only where the merge would overwrite or remove it
3. It removes the clone when nothing in it would be lost. A clone that holds a file that is not committed, apart
   from ignored files, or a commit on another branch or in a stash, is kept, and the wrapper says where it is and
   what it holds

As the branch is moved, the host's `reference-transaction` hook checks the commits of the run, as "Git hooks" in
[`SETUP.md`](SETUP.md) says. When it refuses, the host's branch stays where it was, and where the branch is checked
out, its index and tracked files are set back to those of its commit, and your untracked files are kept. The wrapper
shows what the hook printed, and then:

* For a commit with a forbidden trailer, that those commits are made again without those lines before the branch is
  moved to them
* When the hook could not run the check, that the commits wait at `sandbox/<branch>` and are merged once what the hook
  names is mended

A unit run without a terminal, as a script or another program starts it, is ended by `SIGINT`, `SIGTERM` or `SIGHUP`
sent to the process group of the wrapper. When the container still runs after the signal, the wrapper stops it: the
command gets `SIGTERM`, and is killed when it has not ended after 30 seconds. The wrapper waits until the container has
ended and then brings the work back as above. A signal sent to the wrapper's process alone, as `kill <pid>` sends it,
ends neither the command nor the container.

A clone that was kept is resumed by the same command, as it is: it is not updated from the host's branch. How a
clone is discarded is in "Where things are kept on the host".

The wrapper moves the unit's branch, or the variant's, while you stay on the branch you have checked out, which is
usually the default branch, and it checks out and moves no other branch. To set the unit to `implemented`, check out
the unit's branch, or the variant's, and run `npx agentrite complete <unit>`.

For commits that wait, a crash during a unit run and a removal that fails, see "When something goes wrong".

## Two agents on one unit

```sh
./sandbox.sh --connect <unit> [COMMAND...]
```

A second command is run beside the first command of a unit run with `--connect`, from another terminal on the host.
It runs the command in the container of the run that is under way for the unit, beside what runs there, and with no
command it opens the shell a unit run opens. That is how two harnesses work on one unit at the same time, such as the
implementer in one and the reviewer in the other. In one terminal:

```sh
./sandbox.sh 0029 claude
```

And in another, while that runs:

```sh
./sandbox.sh --connect 0029 opencode
```

* The unit is given as a unit run takes it: by its branch's name, or by a number that one local branch's name
  holds. It names the container that the unit run of that branch named
* The connected command is in that container, not in one like it. It has the same `/work`, the same home and the
  same processes, and the firewall and the egress proxy stand between it and the network as they do for the first
  command
* It runs as the agent, as the first command does: the same user and groups, no capability and no way to gain one,
  `HOME`, `USER`, `LOGNAME` and `PATH` as the first command has them, and `/work` as its working directory. Its
  `TERM` and `COLORTERM` are those of the terminal `--connect` was run from, and not the first command's: one that
  its shell lacks is not taken from the first command
* It is given a terminal when `--connect` is run from one, and none when it is not, so a script can connect a
  command and give it its input. The wrapper exits with the status the command exited with
* Any number of commands may be connected to one run at a time. Two harnesses in one clone write the same files and
  commit on the same branch, and keeping them out of each other's way is the developer's, as it is with two
  terminals on the host
* A command of OpenCode that is connected, as `./sandbox.sh --connect 0029 opencode` or `opencode session list`, is
  not given `--standalone` by the kit, which gives it only to the starts it makes itself. It works through the
  shared background server of OpenCode

The first command owns the container, so end the first shell last:

* When the first command ends, the container stops, every connected command ends with it, and the wrapper of the
  unit run brings the work back, as "Getting the work back" says. The wrapper of a connected command then prints
  nothing and exits with 137
* A session of a harness in a connected shell that had not saved what it held is lost with the container. A commit
  is not: whatever was committed in the clone is brought back, and a file that was not committed keeps the clone
* A connected command that ends changes nothing for the first command or for another connected command

Only a unit run can be connected to. A run with `--in-place` or `--workdir` has a container whose name the wrapper made
up, and no unit to give.

For a `--connect` that runs nothing, see "When something goes wrong".

## Two implementations of one unit

```sh
./sandbox.sh <unit> --variant <name> [COMMAND...]
```

A variant is a second run of a unit, with its own clone, its own container and its own branch, so that two models can
implement one unit, each on its own, and the results can be laid side by side. `--connect` is not that: it puts two
agents on one tree. In two terminals, with another `--model` in each:

```sh
./sandbox.sh 0029 --variant opus npx agentrite run implementer claude 0029 --model <id>
./sandbox.sh 0029 --variant gpt-6-1 npx agentrite run implementer opencode 0029 --model <id>
```

Each clone is new and holds no `node_modules`, so each has its dependencies installed before its command, as "Running
a unit" says.

* `--variant` is optional. Without it a unit run is as "Running a unit" says. It is given before the unit or right
  after it, and it is refused together with `--in-place` and `--workdir`, which have no unit, and when it is given
  twice
* A variant's name is one or more words of the lowercase letters `a` to `z` and the digits `0` to `9`, joined by
  single hyphens, as `opus` or `gpt-6-1`. A name of another form is refused before anything is started
* The variant works on the branch that is the unit's branch, two hyphens and the name, as
  `feature-0029-sandbox-clone-of-the-branch--opus`. It is a unit run of that branch, and everything "Running a unit"
  and "Getting the work back" say of a unit run holds for it
* When that branch does not exist, the wrapper cuts it from the host's branch of the unit, as that branch is and at
  the commit it is at, whatever its record holds, and says what it cut and from which commit before it builds an image
  or starts a container. A unit with no branch gets its branch cut first, from the default branch, as "Running a unit"
  says, and then the variant's, so that a unit that is `draft` or `implemented` there gets neither. Commits of a unit
  run that is under way and has not been brought back to the host are in its clone and not in the variant. When the
  branch exists, the run works on it as it is, and nothing of the unit's branch is taken into it
* A variant runs while the unit's run, or another variant, runs, and while none does. Any number may run at a time.
  Starting, running and ending one stops nothing in another container, writes nothing in another clone and moves no
  other branch
* A variant's commits are brought back to the variant's branch and to no other. The unit's branch and the other
  variants' are as they were
* A number names the unit's branch alone, whatever variants the unit has. A variant is named afterwards by its unit
  and its name, as in `./sandbox.sh --connect 0029 --variant opus`, or by its branch's full name, as in
  `./sandbox.sh feature-0029-sandbox-clone-of-the-branch--opus`. `--variant` is not given with a branch that is
  a variant's already
* `--connect` with `--variant` runs the command in the variant's container, and without it in the unit run's
* A variant has a home of its own, so that its harnesses keep their sessions, and what else they write there, to
  themselves. It shares the project's logins and settings, as "A variant's home" says, but a login that OpenCode renews
  in a variant stays in that variant

The reviews and the runs of the orchestrator of each branch are in directories of that branch, and a unit run mounts
those of its own branch alone: `.reviews/<unit-directory>/` and `.orchestrator/<unit-directory>/` for the run on the
unit's branch, and `.reviews/<unit-directory>--<name>/` and `.orchestrator/<unit-directory>--<name>/` for a variant's.
So an implementer takes findings only from the reviews of its own run. The roles read the variant from the branch they
are on. `npx agentrite runs` on the host lists the runs of all of them, and shows the variant of each.

To compare two results and take one, use git. Compare with `git diff <unit's branch> <variant's branch>`, or of two
variants' branches. Set a variant's run to `implemented` on the variant's branch before it is taken, with
`npx agentrite complete <unit>` there, since on the unit's branch the command reads the reviews of the unit's branch
only. Take a completed variant by moving the unit's branch to it with `git branch --force <unit's branch> <variant's
branch>` while the unit's branch is not checked out, or by a merge of its branch into the unit's branch that
fast-forwards it, as `git merge --ff-only`.
A variant that is not taken is a branch to delete, with `git branch --delete --force`, and its clone with `rm -rf` of
its directory when one was kept, as "Where things are kept on the host" says.

## Running on the tree as it is

```sh
./sandbox.sh --workdir /path/to/other/clone
./sandbox.sh --in-place --mount ~/reference:ro --mount ~/scratch
```

* In place, with `--in-place`, the sandbox mounts the project at `/work` as it is on the host, `node_modules`
  included
* `--workdir DIR` mounts `DIR` at `/work`, as it is, in place of a clone or the project root. The container works on
  a full checkout on a branch, not a `git worktree`: a worktree's `.git` points at an absolute path on the host that
  does not resolve inside the container. To isolate the work further, run the unit on a clone, which makes the clone
  and brings its commits back. See "Running a unit"
* `--mount HOST` mounts a host directory at `/mnt/<basename>`, read-write, and `--mount HOST:ro` mounts it
  read-only. The option may be repeated

In a run with `--in-place` or `--workdir`, the host and the sandbox share one `node_modules`: an install on either
side writes into the same directory. A unit run has a clone with a `node_modules` of its own, which the host never
installs into. For what an install on the other side changes, see "When something goes wrong".

A run with `--in-place` or `--workdir` without a terminal is ended by `SIGINT`, `SIGTERM` or `SIGHUP` sent to the
process group of the wrapper, as a unit run is: when the container still runs after the signal, the command gets
`SIGTERM` and is killed when it has not ended after 30 seconds, and the wrapper ends once the container has. There is no
work to bring back. A signal sent to the wrapper's process alone ends neither the command nor the container.

## Commit messages

A commit in the sandbox whose message holds a trailer the standards forbid, `Co-Authored-By` or `Claude-Session`, is
refused, and git makes no commit. `git commit` prints each offending line and what to do, and exits 1:

```
line 3: Co-Authored-By: Claude <noreply@anthropic.com>
The standards forbid the trailers Co-Authored-By and Claude-Session, even when a harness asks for them, so remove
these lines and make the commit again. Do not skip this check, as with --no-verify: the standards forbid that too.
```

The same commit without those lines is made. It is the rule of the project's own `commit-msg` hook on the host, run
by the same checker, as "Git hooks" in [`SETUP.md`](SETUP.md) says.

A `reference-transaction` hook beside it refuses to move or create a local branch so that it reaches a commit with such
a trailer that no local branch and no remote-tracking ref, those under `refs/remotes/sandbox/` apart, reached before, by
`git commit --no-verify` as by any other
command, and the command fails. It lets through every other change, as a commit on a detached `HEAD`, a tag, the stash,
the deletion of a branch and a move to commits that are known that way. `--no-verify` still skips `commit-msg`, and not
this hook. Its refusal and what it leaves behind are in "Git hooks" of [`SETUP.md`](SETUP.md).

* The hooks are the image's, and not the clone's: git in the container runs the hooks of a directory in the image,
  which the agent cannot write. They hold in a unit run, with `--in-place`, `--workdir` and `--mount`, and in a command
  of `--connect`, and in a unit run's clone before `npm ci`, since nothing of the project is needed for it
* Git in the container runs the image's hooks only. The hooks of a repository mounted with `--in-place` or
  `--workdir`, and those of a hooks directory that its configuration names, as `npm ci` may set in a clone, are not
  run there. A project runs its own checks in the sandbox as commands
* In a sandbox-only project no commit message is checked: git in the container runs the hooks of an empty directory of
  the image, so a message with those trailers is committed. The hooks of a mounted repository, and of a hooks
  directory its configuration names, are not run there either
* The sandbox runs no `pre-commit` hook: nothing checks there that the Markdown of a commit is as `npx agentrite wrap`
  leaves it, and `process.md` tells the agent to run the command before it commits. `init` and `refresh` run in the
  sandbox write no `pre-commit` hook where git's hooks directory is the image's, which cannot be written. They give this
  notice, change nothing else and exit `0`:

  ```
  No pre-commit hook was written at /usr/local/lib/agentrite/hooks/pre-commit, because git's hooks directory here is
  the sandbox image's, which cannot be written. The sandbox runs no hook that checks the Markdown that npx agentrite
  wrap would change, so run npx agentrite wrap before a commit, as process.md says. See "Git hooks" in
  node_modules/agentrite/SETUP.md.
  ```

* The image holds the hooks of the kit it was built from. The first start after an update of the kit builds the image
  again, and the wrapper says so before it builds:

  ```
  sandbox.sh: the image was built from the kit 8.0.0 and 8.1.0 is installed. Rebuilding.
  ```

## Logging in

How each harness is logged in to its model provider is in its section of [`HARNESSES.md`](HARNESSES.md). A login made
from the sandbox's shell is kept.

A login is made once per project for every run, variants among them, and one made or renewed in a variant holds for the
later runs too, but for a login that OpenCode renews there, which stays in the variant.

* Claude Code is given the token of your file `agentrite/claude-token` on the host at each start, where you keep one,
  and uses its saved login where you do not. "Logging in" of Claude Code's section of
  [`HARNESSES.md`](HARNESSES.md#claude-code) says how the token is made
* Junie asks in its first session of a project's log directory whether to import the configuration of Claude Code or
  Codex. Choose `Skip`: the kit's instructions reach Junie through `.junie/AGENTS.md` and its wrappers already, and
  the question is not asked again

Where each harness keeps its login is in "Where things are kept on the host". For a login that cannot complete, and
for a login or a prompt that fails, see "When something goes wrong".

## Reaching more hosts

The sandbox's egress is bounded by hostname. What leaves the container is:

* DNS to its resolvers
* the local model server's host and port, only in a project whose `agentrite.json` holds `"modelServer": true`. See
  "The local model server"
* HTTPS on port 443 to the allowlisted hosts

Everything else is denied, whatever its port or address.

The allowlist is two lists together. Both are checked the same way, and a host in both is admitted once.

`KIT_ALLOWLIST`, in the kit's `container/compose.yml`, holds the hosts the kit itself needs: its own host, and the
hosts of each harness the project's `agentrite.json` names under `harnesses`, which the wrapper adds at each start.
They need no listing in a project, and a kit release that needs another host adds it, with no change to any project.
A harness's hosts are admitted only in a project that names that harness, and the section of each harness in
[`HARNESSES.md`](HARNESSES.md) lists them. The kit's own host is:

| Host                                | Admitted                 | What it is for                                                      |
|-------------------------------------|--------------------------|---------------------------------------------------------------------|
| The npm registry                    | Always                   | The probe host, and `npm ci` and `npm install` inside the container |

A project's `sandbox/compose.project.yml` does not set `KIT_ALLOWLIST`, nor the build arguments `HARNESS_PACKAGES`,
`HARNESS_RECORD` and `HARNESS_DIRECTORIES`, which are the kit's to set.

`ALLOWLIST`, in the project's `sandbox/compose.project.yml`, holds what the project needs besides, and may be empty
or left out. Add the API host of any other model provider the project's agents use, and whatever its tools and
tests reach. A provider's login may need further hosts. See "When something goes wrong".

* Allowlist entries are hostnames, matched exactly. A subdomain needs its own entry
* Plain HTTP is refused, also to an allowlisted host, and so is TLS on any port but 443

OpenCode has no web search in the sandbox, in a headless run and in a session: the kit's configuration of OpenCode holds
`"websearch": false`. From OpenCode 2.0.29 on, neither a project nor a developer can turn it on, whatever the allowlist
admits. Below 2.0.29, a provider chosen for it in OpenCode's configuration, the project's or the home volume's, can
bring it back, and the search then reaches only a host the allowlist admits.

For a connection that is refused, and for a sandbox that the entrypoint refuses to start, see "When something goes
wrong".

## Holding a harness version

```yaml
services:
  sandbox:
    build:
      args:
        CLAUDE_CODE_VERSION: 2.1.288
        OPENCODE_VERSION: 2.4.2
        CODEX_VERSION: 0.167.0
        JUNIE_VERSION: 4231.3
        COPILOT_VERSION: 1.0.125
```

A project holds a version by adding the build argument to its `sandbox/compose.project.yml`, for any of its harnesses
but Antigravity CLI, which is always the latest release. Give an exact version. The argument of a harness the project
does not name is ignored.

The image holds the harnesses the project's `agentrite.json` names under `harnesses`, and no other: of Claude Code,
OpenCode, Codex, Junie, Antigravity CLI and Copilot CLI, any one or more. A harness the project does not name is not in
the sandbox, and its command is not found there. For each harness on its own, the version is the first of these that
exists:

1. the version the project's `sandbox/compose.project.yml` gives
2. the version installed on the host

With neither of the two, the image gets the latest published version at the time it is built. Antigravity CLI is the
exception: neither the project nor the host chooses its version, as "Antigravity CLI" below says.

The host's version:

* It is what `claude --version`, `opencode --version`, `codex --version`, `junie --version` and `copilot --version`
  print, for the command on the `PATH` of whoever runs `./sandbox.sh`. Of what OpenCode prints, as `opencode v2.4.2`,
  the version is the word after the `v`, `2.4.2`. Of what Codex prints, as `codex-cli 0.167.0`, the version is the word
  after `codex-cli`. Of what Junie prints, as `Junie version: 26.11.4 (4231.3)`, the version is the build in the
  brackets, `4231.3`, which is what `JUNIE_VERSION` gives too. Of what Copilot CLI prints, whose first line is
  `GitHub Copilot CLI 1.0.125.`, the version is the word after `CLI`, without the full stop, `1.0.125`. Only the
  harnesses the project names are asked
* Antigravity CLI's host version is not a source: of what `agy --version` prints, as `1.5.23`, a start only compares it
  with the image's and says when they differ
* A harness that is not there, or that is reached only through a shell alias, counts as not installed
* So does one whose command is there and prints no version, and the wrapper says so at each start

A newer version:

* At each start the wrapper compares the versions it wants with those the image was built with, which the image
  holds in one label, `com.ritenoar.agentrite.harnesses`, as words such as `claude@2.1.288 opencode@2.4.2`, and
  builds the image again by itself when they differ, saying which harness and why. So no flag is needed after a
  harness is updated on the host
* A harness with neither source has the latest published version. The sandbox keeps that version until the image is
  built again, whatever is published in the meantime. `./sandbox.sh --in-place --rebuild` builds it again, and is how
  such a sandbox gets a newer one. A build for another reason, such as an update of another harness on the host,
  brings the latest too
* The latest Junie is learned from the vendor's list of builds, `update-info.jsonl` in its repository
  `jetbrains-junie/junie`, which `curl` reads on the host: the greatest version among its entries for Linux, as the
  vendor's installer takes it. The image installs it with the vendor's installer. The latest Claude Code, OpenCode,
  Codex and Copilot CLI are learned from the npm registry

Antigravity CLI:

* The image holds the latest release of `agy` at the time it is built, which is read from the vendor's manifest on the
  host, installed by the image's build and checked against the manifest's SHA-512. Its vendor publishes only the latest
  release, so neither a project nor the host chooses a version
* A start builds nothing for a newer release. `./sandbox.sh --in-place --rebuild` builds the image with the release the
  manifest then names, and the label of the image records it as `agy@<version>`
* A start prints a line when the host holds another version of `agy` than the image, and goes on. The sandbox's `agy`
  does not update itself

Another set of harnesses:

* `agentrite.json` is read at each start. When the harnesses the image holds are not those it names, a harness
  added or one taken away, the wrapper builds the image again at the next start, saying which harnesses the image
  holds and which the file names, as in `the image holds the harnesses claude and opencode, and agentrite.json names
  claude`
* The new image holds the harnesses the file names, and the allowlist and the mounts of a run are theirs alone. A
  harness taken away keeps its sessions and its login in the project's log directory, where a later image that holds
  it finds them again

To see what an image holds, read its labels, where `<image>` is as "Where things are kept on the host" has it, or
ask the harness in the sandbox:

```sh
docker image inspect --format '{{ json .Config.Labels }}' <image>
./sandbox.sh --in-place claude --version
```

The image is per machine. Two developers on one project run what their own hosts have, until the project holds a
version. The versions and the image are worked out from the checkout the command is run from, also for a unit run.
See "Running a unit".

For a build that fails, and for a version of a harness that breaks something, see "When something goes wrong".

## Adding software to the sandbox

```dockerfile
ARG AGENTRITE_IMAGE
FROM ${AGENTRITE_IMAGE}

ARG TARGETARCH
RUN apt-get update \
    && apt-get install -y --no-install-recommends openjdk-25-jdk-headless \
    && rm -rf /var/lib/apt/lists/*
ENV JAVA_HOME=/usr/lib/jvm/java-25-openjdk-${TARGETARCH}
```

A project adds software to the sandbox's image with a Dockerfile of its own, at `sandbox/Dockerfile`. It opens with
these two lines:

```dockerfile
ARG AGENTRITE_IMAGE
FROM ${AGENTRITE_IMAGE}
```

The kit gives `AGENTRITE_IMAGE` the name of its own image, so the file is built on the kit's image. What the file
runs, it runs as root, and the project root is its context, as it is for the kit's own Dockerfile. A project without
the file runs the kit's image as it is.

The example above installs a JDK from the Debian packages of the image, which is Debian trixie, and sets
`JAVA_HOME`. `TARGETARCH` is `amd64` or `arm64`, as the machine is, so the path holds on both.

A `PATH` that the file sets with `ENV`, as `ENV PATH=/opt/tool/bin:$PATH` for a tool installed under `/opt`, is the
`PATH` of the agent's commands: of the command a run starts, and of a command that `--connect` runs.

The file must not change the entrypoint, the command, the user or the working directory that the kit's image sets,
with `ENTRYPOINT`, `CMD`, `USER` or `WORKDIR`. The kit's entrypoint is what installs the firewall and drops to the
agent. At every start with the file, the wrapper compares the image with the kit's, and refuses to start an image
that changes one of them.

The build runs on the host, with the host's network, outside the sandbox's firewall, as the build of the kit's image
does.

The file is committed with the project. The image is built from the file of the checkout the command is run from,
also for a unit run. So a change to it that an agent made in a unit run's clone reaches the image only once the
developer has it in that checkout. See "Running a unit".

The image is built anew at a start:

* when the content of `sandbox/Dockerfile` is not the content the image was built from, which the image records as
  a label, and when the file was added or removed since the image was built. The wrapper says so
* whenever the kit's image is built, for a reason in "Holding a harness version", for an update of the kit as
  "Commit messages" says, or because there is none. The project's file is then built on it in the same start
* with `--rebuild`, which builds both

Otherwise a start builds nothing, and needs no network.

A tool the file adds that downloads at run time, such as a build tool that fetches dependencies, needs its hosts in
the project's `ALLOWLIST`. See "Reaching more hosts".

What the file must not do besides, with what goes wrong and what to do instead:

* Install into `/home/agent` or `/work`. Both are mounted over at run time, so what the file put there is hidden,
  or, in the home, seen only in a home volume made after the build, and never in a variant's home. Install under
  `/usr/local` or `/opt`
* Leave a tool to write outside the agent's home, `/work` and `/tmp` at run time. The root filesystem is read-only
  then, and the tool fails when it writes elsewhere. Point its cache and its settings into the home or `/tmp`, as
  with an environment variable the tool reads
* Install or upgrade a harness of the kit. The image then holds another version than the kit takes it to hold. Hold a
  version, of a harness other than Antigravity CLI, as "Holding a harness version" says, and name a harness in
  `agentrite.json` to have it installed
* Set `PLAYWRIGHT_BROWSERS_PATH`, which the kit's image sets to where the browser tests find the browser. Setting it
  anew changes how the browser tests behave. Leave it as the kit's image sets it. What keeps each harness from updating
  itself is `DISABLE_AUTOUPDATER` and `DISABLE_UPDATES` for Claude Code, `OPENCODE_CONFIG` for OpenCode,
  `JUNIE_SKIP_UPDATE_CHECK` for Junie, `AGY_CLI_DISABLE_AUTO_UPDATE` for Antigravity CLI and `COPILOT_AUTO_UPDATE` for
  Copilot CLI, and for Codex no variable but the kit's file mounted read-only at `/etc/codex/managed_config.toml`. Each
  is given to every run of a project that names the harness, and stands above what the file sets

For a build of the file that fails, see "When something goes wrong".

## The status line

A developer's own Claude Code status line is shown in the sandbox of a project that names `claude`. When
`~/.claude/statusline-command.sh` is a file on the host that can be read as the sandbox starts, the wrapper mounts it
read-only at `/etc/claude-code/statusline-command.sh`, together with the kit's
`container/harnesses/claude/managed-settings.json` at `/etc/claude-code/managed-settings.json`, whose one setting
runs the script with `bash`. With no such file on the host, neither is mounted.

* That script is the only file under the host's `~/.claude` the sandbox can read, and the agent cannot change it.
  The credentials, the settings and the history stay on the host, apart from the number of "How long Claude Code's
  sessions are kept", which the wrapper reads on the host and gives the sandbox alone
* The script runs in the sandbox, so the tools it calls must be in the image, which has `jq` and `git`
* Managed settings stand above Claude Code's other settings, so while the host file exists it replaces a status line
  set inside the sandbox, in the home volume's `~/.claude/settings.json`
* A script under another name is reached with a symbolic link at `~/.claude/statusline-command.sh`
* It is mounted at each start, so a start picks up the script and a change to it with no rebuild, and nothing is
  written to the home volume
* OpenCode has no such status line, and nothing is mounted for it
* When the developer's organization delivers managed settings from the claude.ai console, Claude Code by default
  uses those and ignores the file, so the status line is then whatever that policy gives

## The bell

The harnesses in the sandbox ring the terminal's bell when they need the developer or stop:

* Claude Code at each `Notification`, when it asks for a permission or waits for input, and at each `Stop`, when it
  ends a turn
* OpenCode each time a turn ends, each time a turn fails and each time it asks for a permission
* Codex each time it ends a turn
* Antigravity CLI each time its loop ends, by a `Stop` hook
* Copilot CLI each time a turn ends and each time it asks for a permission, by an `agentStop` hook and a `notification`
  hook
* Junie rings none: it has no hook that runs a command when a turn ends

It rings in every project whose `agentrite.json` holds `"bell": true`, which the file `init` and `config` write holds.
Nothing is set in the home volume or on the host: the wrapper mounts the kit's `container/bell/ring-bell.sh` read-only
at each start, and for each harness the project names its file of `container/harnesses/<name>/`, Claude Code's hooks as
managed settings, OpenCode's plugin, a directory named in its configuration, and Codex's `notify` command in its system
configuration, `/etc/codex/config.toml`, and Antigravity CLI's `Stop` hook in its hooks file under its log directory,
`.gemini/config/hooks.json`, which the wrapper makes empty in the log directory, or in a variant's home, first when it
is missing, so that Docker does not make it as root. With `"bell": false` that file is not mounted. Copilot CLI's hooks
are in the hooks file `agentrite-bell.json` of `.copilot/hooks`, under its log directory, which the wrapper mounts
read-only there and makes empty first when it is missing. With `"bell": false` it is not mounted. A `notify` the
project's `.codex/config.toml` or the home sets stands above the kit's, and Codex then runs that one instead.

* The bell is the one byte BEL, written to the session's terminal. It comes out on the terminal the sandbox was
  started from, and through it tmux, which marks the window whose pane rang
* The host's own hooks, plugins and settings of a bell do not hold in the sandbox, which reads none of the host's
  settings but the number of "How long Claude Code's sessions are kept". A hook that calls `tmux` cannot work there
  either, since tmux runs on the host
* A bell the developer sets in the home volume rings besides, and is not removed
* A run with no terminal, such as `agentrite run --headless` started by a script, rings nothing
* When the developer's organization delivers managed settings from the claude.ai console, Claude Code may ignore
  the kit's, as it does for the status line, and then rings as that policy says

To turn it off, a project sets `"bell": false` in its `agentrite.json`. The file is read at each start, so the
change holds from the next start, with no rebuild. A developer who wants no bell in a project that rings mutes it in
their terminal or in tmux.

## The local model server

The sandbox reaches the local model server only in a project whose `agentrite.json` holds `"modelServer": true`. It
is then one host and port outside the allowlist: `MODEL_SERVER_HOST` on `MODEL_SERVER_PORT`, which
`container/compose.yml` sets to `host.docker.internal` and `11434`, and nothing else on the host. The entrypoint logs
the address it admitted.

With `"modelServer": false`, which the file `npx agentrite config` and `npx agentrite init` write holds, nothing of
the host is reachable, and the entrypoint logs that the local model server is not admitted. The file is read at each
start, so a change holds from the next start, with no rebuild.

With the port admitted, the container reaches the server's whole API, as any program on the host does, and not only
what a harness uses of it. What the server does for a caller, such as pulling a model from a registry the caller
names, it does from the host, beyond the allowlist and the firewall of the container.

**The host's firewall**

On a host whose firewall denies incoming traffic, `ufw` for example, you must open that firewall yourself: it has to
admit the sandbox's Docker networks to the server's port. `"modelServer": true` alone does not do this. It opens the
sandbox's own firewall and changes nothing on the host.

The sandbox runs on the default network of its Compose project, `<name>_default`, where `<name>` is the `name:` in the
project's `sandbox/compose.project.yml`. Each project has a network of its own. Docker gives each new network a range
from its default pools: `172.17.0.0/16` to `172.31.0.0/16` first, and `/20` ranges of `192.168.0.0/16` once those are
taken. A network keeps its range until it is removed, so the range depends on which networks existed when it was made,
and your rules may admit one project and not another. Read the subnet of a project's network on the host with:

```sh
docker network inspect <name>_default --format '{{range .IPAM.Config}}{{.Subnet}} {{end}}'
```

`docker network prune` removes the networks that no container uses, which gives their ranges back.

Leave the range of the host's own LAN out of the rules: a rule that admits a range holding it opens the server to the
LAN as well. All of `192.168.0.0/16` may hold it, as it holds the LAN of most homes, so admit a network there by its
own subnet only.

With `ufw`, only where your LAN does not lie in `172.16.0.0/12`, one rule covers all the `172` ranges:

```sh
sudo ufw allow from 172.16.0.0/12 to any port 11434 proto tcp
```

Where your LAN lies in `172.16.0.0/12`, do not add that rule. There, and for a network outside that range, add a rule
for the network's own subnet:

```sh
sudo ufw allow from <subnet> to any port 11434 proto tcp
```

A rule holds at once, with no new start of the sandbox.

Each start that admits the server tries a connection to it, and warns when it fails, naming the subnet of the
sandbox's network. The start carries on. For the warning, see "When something goes wrong".

**OpenCode and the host's local providers**

With `"modelServer": true` and `opencode` among `harnesses`, each start but `--connect` reads the host's OpenCode
configuration, `~/.config/opencode/opencode.json` or `~/.config/opencode/opencode.jsonc`, and gives OpenCode in the
sandbox the file's local providers. The file is read at each start, so a change to it holds from the next start, with
no rebuild. Any other start reads nothing of it.

A provider is local when its `options.baseURL` is an `http` URL on `localhost`, `127.0.0.1` or `[::1]`, at the port of
the local model server, `11434`. Of a local provider only `npm`, `name`, `options.baseURL` and `models` cross, and of
each of its models only `name`, `limit`, `options` and `variants`. Each crosses as the file holds it, but for the host
of `baseURL`, which becomes `host.docker.internal`, with the scheme, the port and the path as they are:
`http://localhost:11434/v1` becomes `http://host.docker.internal:11434/v1`.

Nothing else of the file crosses: no other provider, no other key of a local provider or of its models, `apiKey` and
`headers` among them, and no other key of the file, such as `model`, `plugin`, `mcp` or `permission`. The file itself
is not mounted, so an API key the file holds stays on the host. A secret written into a key that crosses, such as a
model's `options`, crosses as written, and the agent can read it.

The local providers are in the kit's configuration of OpenCode, `/etc/opencode/opencode.json`, beside
`"update": "disable"` and `"websearch": false`, for which see "Reaching more hosts". It is the file of OpenCode's
configuration that stands above every other, and the agent cannot write it. What else of OpenCode a developer wants in
the sandbox, an API key or a default model among it, they set in the home volume's `~/.config/opencode/opencode.json`,
where it stays for the project. A provider of the same name there
loses to the kit's configuration the settings both of them set, and keeps the rest. A developer who wants another
provider of a local server gives it another name.

Before the container starts, the start prints one line of what it gave OpenCode:

```
sandbox.sh: OpenCode is given the local provider "ollama" of /home/me/.config/opencode/opencode.json
```

or that the file holds no local provider on port `11434`, or that there is no `opencode.json` or `opencode.jsonc` in
`~/.config/opencode/`. With no file, or no local provider, the start goes on, and OpenCode in the sandbox has no
provider of the kit's.

For a model that the container cannot reach, see "When something goes wrong".

## Where things are kept on the host

What the sandbox keeps on the host, where it is and how it is removed:

| What              | Where it is                                                                                                                                                                           | How it is removed                       |
|-------------------|---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|-----------------------------------------|
| The clone         | `~/.local/state/agentrite/<Compose project>/<branch>`                                                                                                                                 | `rm -rf` of its directory               |
| The log directory | `<data>/agentrite/<name>`                                                                                                                                                             | `rm -rf` of the directory               |
| A variant's home  | the directory `<data>/agentrite/<name>/variants/<branch>` and the file `<data>/agentrite/<name>/variant-logins/<branch>`, the record of the logins and settings the variant was given | `rm -rf` of both                        |
| The home volume   | `<project>_agent-home`                                                                                                                                                                | `docker volume rm <project>_agent-home` |
| The image         | `<image>`                                                                                                                                                                             | `docker image rm <image>`               |
| The kit's image   | `<image>-base`                                                                                                                                                                        | `docker image rm <image>-base`          |
| Claude's token    | `<config>/agentrite/claude-token`                                                                                                                                                     | `rm` of the file                        |
| Junie's token     | `<config>/agentrite/junie-token`                                                                                                                                                      | `rm` of the file                        |
| Copilot's token   | `<config>/agentrite/copilot-token`                                                                                                                                                    | `rm` of the file                        |

**Claude Code's token**

The file of the developer's that Claude Code's token is read from, in a project that names `claude`. `<config>` is
`$XDG_CONFIG_HOME` when that is set and `~/.config` when it is not. The file holds the token alone, with white space
around it allowed, and is the developer's alone, as `chmod 600`. The wrapper only reads it, at each start, and never
writes, copies or moves it. "Logging in" of Claude Code's section of [`HARNESSES.md`](HARNESSES.md#claude-code) says
how it is made.

A harness other than Claude Code that the developer starts by hand in the sandbox's shell has the token in its
environment. One that records its environment, as Junie does in the files of its sessions, may then keep a copy in the
log directory, which removing the token's file does not remove.

**Junie's token**

The file of the developer's that Junie's token is read from, in a project that names `junie`. `<config>` is
`$XDG_CONFIG_HOME` when that is set and `~/.config` when it is not. The file holds the token alone, with white space
around it allowed, and is the developer's alone, as `chmod 600`. The wrapper only reads it, at each start, and never
writes, copies or moves it. "Logging in" of Junie's section of [`HARNESSES.md`](HARNESSES.md#junie) says how it is made.
Junie sends what it reads of the project to its service with each prompt, to the model chosen and to a helper model of
another provider besides.

**Copilot CLI's token**

The file of the developer's that Copilot CLI's token is read from, in a project that names `copilot`, in the same
`<config>` directory, and held and read as Junie's is. "Logging in" of Copilot CLI's section of
[`HARNESSES.md`](HARNESSES.md#copilot-cli) says how the token is made.

**The clone of a unit run**

The clone of the unit's branch that a unit run mounts at `/work`. It is under `$XDG_STATE_HOME` when that is set.
What it holds is in "Running a unit". A variant's clone is kept as a unit run's is, at its branch's name, as in
`~/.local/state/agentrite/<Compose project>/feature-0029-sandbox-clone-of-the-branch--opus`.

A run on a branch in a sandbox-only project keeps its clone as a unit run's is, at the branch's name. A unit run makes
`.reviews` and `.orchestrator` in the project root, as "Running a unit" says, and a sandbox-only project's root gets
neither.

To discard a clone, remove its directory with `rm -rf`. When the wrapper removes it itself is in "Getting the work
back".

**The project's log directory**

Claude Code, OpenCode, Codex, Junie, Antigravity CLI and Copilot CLI each keep a log of every session on disk: what was
asked, what was answered and how many tokens it took. In the sandbox those logs are on the host and not in the home
volume. In every run but a variant's, whatever is mounted at `/work`, the wrapper mounts a directory of the host over
each directory in the agent's home that holds the logs of a harness the project names, and over that of the session
trace of `npx agentrite log`, which every project has. A variant keeps its logs in a home of its own, as "A variant's
home" says.

Every run of one project root uses that directory: a unit run of any branch, `--in-place` and `--workdir` alike, and the
homes of variants lie in it. The wrapper makes it, with the directories of the project's harnesses and of the session
trace in it, as the developer, before the container starts.

`<logs>` is the project's log directory, `<data>/agentrite/<name>`:

* `<data>` is `$XDG_DATA_HOME` when that is set and `~/.local/share` when it is not
* `<name>` is the name of the project root's directory, so a project at `~/projects/norareit` has
  `~/.local/share/agentrite/norareit/`

It holds `<logs>/.local/state/agentrite/.session-trace`, mounted at
`/home/agent/.local/state/agentrite/.session-trace`, in every project, whatever harnesses it names: the session trace,
which "The session trace" of [`COMMANDS.md`](COMMANDS.md#the-session-trace) describes. The host's own trace, in the
developer's home, is mounted into no container.

It holds besides, of each harness the project names or named before:

* `<logs>/.claude/projects`, mounted at `/home/agent/.claude/projects`: Claude Code's sessions. A sandboxed session
  is started in `/work`, so Claude Code's sessions are under `.claude/projects/-work`
* `<logs>/.local/share/opencode`, mounted at `/home/agent/.local/share/opencode`: OpenCode's data: its database,
  its login. OpenCode's login is in its database, `<logs>/.local/share/opencode/opencode.db`, a file of the host
* `<logs>/.codex`, mounted at `/home/agent/.codex`: the whole of Codex's home: its login, its configuration, its
  sessions, the SQLite files that index them, which resuming a session needs, and its logs. Codex's login is
  `<logs>/.codex/auth.json`, a file of the host. A session is resumed in a later container of the project, since
  both its file and its index are there
* `<logs>/.junie`, mounted at `/home/agent/.junie`: Junie's home: its sessions, its logs and its settings. Junie writes
  its environment into the files of its sessions, `JUNIE_API_KEY` among it, so its token is in them, and so in every
  project's log directory that a run of Junie has used. Junie writes those files for the developer alone, as mode 600.
  Revoking the token at `https://junie.jetbrains.com/cli` makes every copy useless, and removing the log directory
  removes them
* `<logs>/.gemini`, mounted at `/home/agent/.gemini`: Antigravity CLI's home: its login, its settings, its
  conversations and its logs. Its login is `<logs>/.gemini/antigravity-cli/antigravity-oauth-token`, a file of the host
  that holds a refresh token and is the developer's alone, as mode 600. With `"bell": true` it holds
  `<logs>/.gemini/config/hooks.json` too, the hooks file of the bell, which the wrapper mounts read-only over the empty
  file it makes
* `<logs>/.copilot`, mounted at `/home/agent/.copilot`: Copilot CLI's home: its settings, its sessions, its hooks and
  its logs. With `"bell": true` it holds `<logs>/.copilot/hooks/agentrite-bell.json` too, the hooks file of the bell,
  which the wrapper mounts read-only over the empty file it makes
* `<logs>/claude-cleanup-period-<n>.json`, such as `claude-cleanup-period-365.json`, mounted read-only at
  `/etc/claude-code/managed-settings.d/agentrite-cleanup-period.json`: the number `<n>` of "How long Claude Code's
  sessions are kept", alone. The wrapper writes the file of a number at a start when the host holds that number
  and the file is not there yet, and changes or removes none, so one is left for each number the host has held
* `<logs>/opencode-configuration-<hash>.json`, mounted read-only at `/etc/opencode/opencode.json` in the place of the
  kit's file: the kit's configuration of OpenCode with the local providers of "The local model server". `<hash>` is
  drawn from the content. The wrapper writes the file of a content at a start when there are local providers and the
  file is not there yet, and changes or removes none, so one is left for each content the host's file has given

The directories have the places they have in a home, so a tool on the host that reads the harnesses' logs is
given that one path and reads them there. What a harness writes belongs to the developer on the host, who reads it
like any other file of theirs, without Docker.

With no sandbox of the project running, remove the directory with `rm -rf`. The sessions of the harnesses, the session
trace, the logins of OpenCode and Codex, Antigravity CLI's `.gemini/antigravity-cli/antigravity-oauth-token` and what
Junie keeps in `.junie/secure_credentials.json`, the files of the numbers and the configurations of OpenCode go with it,
and the homes of the variants. The next run makes the directory again, empty.

**How long Claude Code's sessions are kept**

Claude Code in the sandbox removes its sessions older than `cleanupPeriodDays`, by default 30 days, each time it
starts. The wrapper takes the number from the host's `~/.claude/settings.json` at each start, and from no other file
of the host, so a value in the host's project or local settings, or in a file under `CLAUDE_CONFIG_DIR`, is not
taken. To keep the sessions of every sandboxed project for a year, the host's `~/.claude/settings.json` holds,
beside what it already holds:

```json
{
  "cleanupPeriodDays": 365
}
```

* Only the number reaches the sandbox, and nothing else of the file. It is given to Claude Code as managed
  settings, so it stands above a `cleanupPeriodDays` set in the home volume's `~/.claude/settings.json`, and the
  agent cannot change it
* With no number on the host, because there is no such file or it holds no `cleanupPeriodDays`, the sandbox keeps
  Claude Code's default of 30 days, or the value set in the home volume
* A change on the host holds from the next start, with no rebuild. A shell connected with `--connect` has the number
  of the run it joins
* A number made smaller removes, at the next start, the sessions older than it. Sessions removed earlier do not come
  back when it is made larger
* The start is refused when the host's file cannot be read, is not a JSON object, or holds a `cleanupPeriodDays`
  that is not a whole number of 1 or more, such as `0`, `1.5`, `-1` or `"365"`
* When the developer's organization delivers managed settings from the claude.ai console, Claude Code may ignore the
  number, as it does the status line, and then keeps sessions as that policy says
* OpenCode's and Codex's sessions are not affected

**A variant's home**

A unit run of a variant, and a run on a branch of a sandbox-only project whose name holds `--`, has as the agent's home
a directory of the host, in the place of the home volume and of the directories of the logs:
`<data>/agentrite/<name>/variants/<branch>`, in the project's log directory, with each `/` of the branch written `~`.
Its sessions, its shell history, the records of its runs of the orchestrator and its caches are there, and no other run
sees them. A later run of the same branch finds them, whether its clone was kept or removed, so that a harness resumes
its session there and `npx agentrite orchestrate <unit> --resume` its run. `--connect` sees what the run it joins sees.
A run with `--in-place` or `--workdir` has the home volume, whatever branch is checked out.

A variant shares these with the project's other runs, each a path below the home:

| Harness         | Logins                                                                                       | Settings                                                                                                                    |
|-----------------|----------------------------------------------------------------------------------------------|-----------------------------------------------------------------------------------------------------------------------------|
| Claude Code     | `.claude/.credentials.json`, and the token on the host, as in every run                      | `.claude.json`, `.claude/settings.json`, `.claude/plugins`, `.claude/skills`                                                |
| OpenCode        | The login's tables of `.local/share/opencode/opencode.db`                                    | `.config/opencode`, `.local/state/opencode/model.json`                                                                      |
| Codex           | `.codex/auth.json`                                                                           | `.codex/config.toml`, `.codex/skills`                                                                                       |
| Junie           | `.junie/secure_credentials.json`, and the token on the host, as in every run                 | `.junie/settings.json`                                                                                                      |
| Antigravity CLI | `.gemini/antigravity-cli/antigravity-oauth-token`, `.config/antigravity/credential-user-scope` | `.gemini/antigravity-cli/settings.json`, `.gemini/config/config.json`, `.gemini/config/mcp_config.json`                    |
| Copilot CLI     | The token on the host, as in every run                                                       | `.copilot/config.json`                                                                                                      |

* At each start of a variant they are copied into its home from where the other runs keep them, the log directory for a
  path in a directory of the logs and the home volume for any other. What the project has replaces what the variant had,
  a directory as a whole. A setting that the project gave the variant and no longer has is removed from it, and what the
  project never had stays as the variant has it
* A variant's change of a setting is not the project's, and the next start of the variant replaces it where the project
  has that file
* A login that a variant made or renewed is written back after its run, and before every later run of the project,
  so that one made in a variant whose container outlived its `run` holds for the later runs once another starts. A login
  file that the project has changed since the variant took it is replaced only by one changed later
* With Claude Code's login file go the account and the onboarding it went through, from the variant's `.claude.json` to
  the project's. An account that the variant's file does not hold yet, as while a login is under way, follows on a
  later copy, while the project's login is still that one
* A new login of OpenCode is added to the project's database, which is made when the project has none. A login that
  OpenCode renews in a variant stays in that variant, until its next start replaces it with the project's
* `<data>/agentrite/<name>/variant-logins/<branch>` keeps what the variant was given of the project: a hash of
  each login file, the keys of the rows of OpenCode's login, the settings, by which a change is told, and the login
  files whose account is still to follow
* No cache is shared, and the home holds none of the files the image puts in a new home, such as `.bashrc`

The copying is done in a container of the sandbox's image of its own, before a run's container starts and after a
variant's has ended. It has no network and mounts the home volume, the log directory and, for the copy into a variant,
the variant's home alone.

The home stays when the clone is removed and when the branch is deleted, so that a variant made again of the same name
finds the earlier one's. Two Compose projects of one project root share it, as they share the log directory. To remove
it, with no container of the variant running:

```sh
rm -rf <data>/agentrite/<name>/variants/<branch> <data>/agentrite/<name>/variant-logins/<branch>
```

A variant run by an earlier release of the kit left its sessions in the directories of the logs, where they stay.

**The home volume**

The agent's home, `/home/agent`, in every run but a variant's, is a named volume, which survives a container.

`<project>` is not the repository's name but the Compose project's, the `name:` key in the project's own
`sandbox/compose.project.yml`. `docker volume ls` shows the exact name.

It holds:

* Claude Code's login and settings, which are beside its projects directory and not in it
* whatever else a harness keeps in its home
* the npm cache
* the records of the runs of the orchestrator made in a unit run that is not a variant's, in
  `~/.local/state/agentrite/.orchestrator-runs`, which a resume of such a run takes, as "What .orchestrator holds" of
  `ORCHESTRATOR.md` says

The directories of the harnesses' logs and of the session trace in the home are not of the volume: the harnesses'
sessions, and with them the logins of OpenCode and Codex, Antigravity CLI's
`.gemini/antigravity-cli/antigravity-oauth-token` and what Junie keeps in `.junie/secure_credentials.json`, and the
trace are in the project's log directory on the host. The rest of `~/.local/state/agentrite` is of the volume.

```sh
docker volume ls
docker volume rm <project>_agent-home
```

Removing the volume discards the harnesses' saved logins, such as Claude Code's, and the records of the orchestrator's
runs, so it leaves no run that stopped in the sandbox before it to resume, but a variant's. A variant keeps in its
home its own copy of what it took from the volume. The next start creates a new volume owned by the agent.

**The image**

What the wrapper builds for the project's sandbox. `<image>` is the `image:` of the project's
`sandbox/compose.project.yml`. It holds the harnesses the project's `agentrite.json` names. For which versions, and
what a change of `harnesses` does, see "Holding a harness version".

```sh
docker image rm <image>
```

The next start builds the image again. Each rebuild leaves the image it replaced behind, untagged, at about 0.6 GB.
`docker image prune` removes them.

**The kit's image**

A project with a `sandbox/Dockerfile` has two images. `<image>` is the project's file built on the kit's image, and
the kit's image is kept beside it as `<image>-base`, the base the project's file is built on. A project without the
file has no `<image>-base`, and one that removed the file keeps the one it had until it is removed. See "Adding
software to the sandbox".

```sh
docker image rm <image>-base
```

The next start with a project's file builds it again, and the project's file on it.

## What the sandbox defends against

What it confines:

* The container's root filesystem is read-only. The agent writes the working directory, its home volume, the
  project's log directory on the host and `/tmp`, and in a variant's run its own home in the place of the home volume
  and of the log directory
* `/tmp` is in memory and is emptied when the container stops, and files in it can be run, so a test suite or a tool
  that runs what it writes to the temporary directory works as on the host
* Egress is bounded by hostname: HTTPS on port 443 to the allowlisted hosts, and little else. See "Reaching more
  hosts"
* Everything that confines the container is in `container/compose.yml` and `container/entrypoint.sh`

Nothing of the host is reachable but what is mounted at `/work`, with these exceptions:

| Of the host                                                                                                                                              | Mounted                             | In `SANDBOX.md`                     |
|----------------------------------------------------------------------------------------------------------------------------------------------------------|-------------------------------------|-------------------------------------|
| The developer's `~/.gitconfig`                                                                                                                           | Read-only                           |                                     |
| The developer's Claude Code status line                                                                                                                  | Read-only                           | "The status line"                   |
| The directories of the logs in the project's log directory, but in a variant's run                                                                       | Read-write                          | "Where things are kept on the host" |
| The variant's home, in the project's log directory, in a variant's run only                                                                              | Read-write                          | "Where things are kept on the host" |
| The local model server's port, with `"modelServer": true`                                                                                                |                                     | "The local model server"            |
| Of the developer's OpenCode configuration, the keys of its local providers alone, with the port                                                          | No                                  | "The local model server"            |
| The run's own directory of the project's `.reviews`, in a unit run only                                                                                  | Read-write                          | "Running a unit"                    |
| The run's own directory of the project's `.orchestrator`, in a unit run only                                                                             | Read-write                          | "Running a unit"                    |
| The project's `.reviews/security-accepted.md`, when it is there, in a unit run only                                                                      | Read-only                           | "Running a unit"                    |
| Claude Code's token, in a project that names `claude`, when its file holds one                                                                           | No                                  | "Where things are kept on the host" |
| Junie's token, in a project that names `junie`, when its file holds one                                                                                  | No                                  | "Where things are kept on the host" |
| Copilot CLI's token, in a project that names `copilot`, when its file holds one                                                                          | No                                  | "Where things are kept on the host" |
| Of the developer's Claude Code settings, the number `cleanupPeriodDays` alone, in a project that names `claude`, when `~/.claude/settings.json` holds it | No                                  | "Where things are kept on the host" |
| The directories given with `--mount`                                                                                                                     | Read-write, or read-only with `:ro` | "Running on the tree as it is"      |

The `~/.gitconfig` makes commits from inside carry the same name and email as on the host.

A unit run defends the host's repository against an agent that was misled, for example by an instruction injected
through a dependency, and that writes whatever it likes under `/work`, the clone's `.git` included. Against
that agent:

* nothing it writes is run on the host by the wrapper
* nothing reaches the host's repository but the commits of the unit's branch and the files in the run's own
  directories of `.reviews` and `.orchestrator`
* a git hook, a line in `.git/config` and a file in `node_modules` stay in the clone
* a commit in the container runs the image's `commit-msg` and `reference-transaction` hooks, which the agent cannot
  write, and not a hook of the clone
* the kit's commands on the host follow no link the agent made under `.orchestrator`, write under it only in the
  directory of their own run, and resume only a run made where it is resumed whose files are as that run left them
* the wrapper compares the clone's files with the branch without running any filter of git

It does not defend against:

* what a commit contains. A script in a commit runs on the host once the developer checks it out and runs it. The
  commit is in a diff the developer can read first
* what a review file says, to a human or to an agent that reads it on the host
* what a file under `.orchestrator` says, to a human, or a program other than the kit's commands, that reads it on the
  host
* a run with `--in-place` or `--workdir`, which mounts a directory as it is
* a command that sets `core.hooksPath` itself, which runs neither of those hooks. `git commit --no-verify` skips
  `commit-msg` alone, as "Commit messages" says
* a flaw in git's handling of a fetch from a hostile repository, or in Docker
* the saved logins. Where they are is in "Where things are kept on the host"
* what is in the project's log directory, which is one more place of the host that such an agent writes, in every
  run, a variant's home among it

The agent writes the project's log directory. It is a directory of the host that the agent writes besides `/work`, and
what is in it was written by an agent that may have been misled: it can put anything there, a false record of usage and
a link to a file elsewhere among it. So whatever reads the log directory treats what it finds as data. A container
reaches its own project's log directory and no other project's, no directory above it, and none of the host's own
`~/.claude`, OpenCode or `~/.codex` directories. A variant's container reaches of it only its own home and the files of
the kit that are mounted read-only, and neither the home volume nor the sessions of other runs.

What a variant shares is copied in a container with no network, no capability and a root it cannot write, which mounts
the home volume, the log directory and, for the copy into a variant, the variant's home alone, and the copy follows no
link at a shared path or above it, so that a link a run made leads to nothing else of the host. A login that a variant
makes is written to the project's, as a run that is not a variant's writes its own.

Docker's own command starts a process in a running container too, and that process is not what `--connect` gives.
`docker exec <container> bash`, with no user named, is root and holds `NET_ADMIN`, `SETUID`, `SETGID` and `KILL`,
and `NET_ADMIN` is what changing the firewall takes. `--connect` is the way to a second shell. See "Two agents on one
unit".

Egress is bounded by hostname, as "Reaching more hosts" says. It does not stop data leaving through a host that is
allowlisted, or through DNS to the permitted resolvers.

The supported usage is one developer, one host, branches made on the host, and a clone that only the wrapper and
the sandbox touch. Submodules and Git LFS are as plain `git clone` leaves them, and a push to a remote from inside
a clone does not work: its `origin` is the host's path, which the container cannot reach.

## When something goes wrong

Each failure is given by what you see, in bold, then why, then what to do.

**For a unit run, the wrapper says why and starts nothing: it refuses the unit, or cuts no branch for it.**

Why, and what to do for each:

* The unit is given by a name that no branch has, which is refused. Give the unit by the name of a branch that
  exists, which `git branch` lists, or by its number. A command that is given with no unit before it, as in
  `./sandbox.sh claude`, is taken for the unit: say what to mount first
* The unit is given by a number that names no branch, and the default branch holds no unit of that number. Specify
  the unit and commit it on the default branch first: the wrapper cuts a branch for a unit whose directory is in
  `changes/` on the default branch. Or give the number of a unit that is there
* The unit is given by such a number, and the unit's record on the default branch cannot be read or names no kind
  the kit has. Commit a `record.md` for the unit on the default branch whose frontmatter names its `kind` as
  `feature`, `bug` or `task`
* The unit is given by such a number, and the default branch that `agentrite.json` names is no local branch. Make
  the local branch, for example with `git branch main origin/main` for a default branch `main`. Or, when the name
  is not the project's default branch, correct `defaultBranch` in `agentrite.json`

**In a unit run, the orchestrator refuses the unit as `draft`, although it is approved on the default branch.**

Why: the checkout the run reads holds the record from before the approval. It is a branch cut before the approval, a
variant cut from such a branch, or a clone kept from an earlier run, which is resumed as it is and not updated from the
host's branch. What to do: bring the work of a kept clone back to the host first, merge the default branch into the
branch the run is on, on the host, and run again.

**A variant is not started, or a run says that logins were not copied back, after a line of `variant-home.mjs`.**

Why: the container that copies what the variant shares could not copy a file, which the line of `variant-home.mjs`
names, such as a database of OpenCode that cannot be read. The wrapper says what each path of that container is on the
host. What to do: correct or remove the file named, and start again. A file of the variant's home can be removed with
the whole home, as "A variant's home" says. When the line is `Cannot find module`, the image holds no
`variant-home.mjs`: start with `--rebuild`.

**In a sandbox-only project, the wrapper says why and starts nothing: it refuses the branch, or cuts none for it.**

Why, and what to do for each:

* The name is not one git takes for a branch, such as `HEAD`, a name that opens with `-`, or one that holds a space
  or `..`. Give a name git takes, which `git check-ref-format --branch <name>` prints and a name it refuses does not
* The default branch that `agentrite.json` names is no local branch, so no branch can be cut from it. Make the local
  branch, for example with `git branch main origin/main` for a default branch `main`. Or, when the name is not the
  project's default branch, correct `defaultBranch` in `agentrite.json`
* With `--connect`, the name is no local branch, so there is no run to connect to. Give the name of the branch whose
  run is under way, which `git branch` lists

**A unit run prints that the dependencies of the clone are being installed with `npm ci`, then npm's error, starts no
command, and the wrapper exits with npm's status.**

Why: `npm ci` failed in the new clone, as it does for a `package-lock.json` that is out of step with `package.json`,
for a registry that the allowlist does not admit, or for an install script that failed.

What to do: correct what npm names on the unit's branch, commit it and run again. A clone that held no work the host
lacks was removed, so the next run makes a new clone and installs it. A clone that was kept is resumed as it is,
without an install, so run `npm ci` in its shell.

**A unit run says that fetching the default branch into the clone failed, and starts no container.**

The clone of the branch was made and the host's default branch could not be fetched into it, so the clone is at its path
without `origin/<default branch>`, and a run that resumed it would lack its dependencies too. Discard the clone as
"Where
things are kept on the host" says, and run the same command again.

**In a unit run's clone, or in a new checkout, the change check, `npx agentrite` and `./sandbox.sh` refuse
`agentrite.json`, saying that `standards` or a role of `roles` is a path and there is no file at it.**

Why: every command that reads `agentrite.json` checks that each file it names is in the working tree. The kit's own
files are under `node_modules`, which a new checkout does not have until `npm ci` has run. A unit run's new clone has
its dependencies installed before the command, so the case is left for a clone that a run resumed, for a new
checkout, and for a clone whose install failed. A project's own role or standards file is in a clone only when it is
committed.

What to do: run `npm ci` in the clone or the checkout, for a path under `node_modules`. For a file of the project's
own, commit it on the branch the clone is of. For a path that names no file anywhere, as after a release that moved
one of the kit's files, correct the path in `agentrite.json`.

**After a signal to a run without a terminal, Docker prints an error that names `--signal`, and the container goes on.**

Why: the host's Docker is older than 23.0, so it cannot stop the container as the wrapper asks. A unit run also says
that the container is still running and that nothing was fetched. What to do: stop the container with
`docker stop <name>`, by the name `docker ps` lists, and for a unit run give the same command again, which resumes the
clone. Then update Docker to 23.0 or later.

**The container, the wrapper or the host crashed during a unit run.**

Why: after a crash, the clone is still there and nothing has been fetched.

What to do: `./sandbox.sh <unit> true` resumes it, runs nothing of note and brings its commits back. A run of the
orchestrator that the crash cut off is stale in the kept clone. Once `docker ps` lists no container of the run,
`./sandbox.sh <unit> npx agentrite orchestrate <unit> --resume --stale --skip-permissions` resumes it, as
["A stale run"](ORCHESTRATOR.md#a-stale-run) of `ORCHESTRATOR.md` gives.

**The host's branch is left as it is, the commits wait at `sandbox/<branch>`, and the wrapper names the command
that merges them.**

Why: the host's branch moved meanwhile and cannot be fast-forwarded. The same happens when the branch is checked
out and the commits add a file where the host has an ignored one, which a fast-forward would overwrite.

What to do:

```sh
git merge sandbox/<branch>
```

**The wrapper says that the work tree and index of the host still hold files of a run's commits.**

Why: a hook of yours refused the merge of the run's commits after git had written their files, and git could not set
them back, as when another git process holds the index.

What to do: see what `git status` shows before you commit. No tracked file held a change of yours before the merge, so
`git reset --hard` puts the files back. It also discards what you changed in tracked files since, so stash that first.
The commits wait at `sandbox/<branch>`.

**In a unit run, git shows the files under `.reviews` as untracked.**

Why: the clone's `.reviews` is what the unit's branch committed, with the run's own directory of the host mounted in it,
and a branch that lacks `.reviews/.gitignore` does not ignore what stands there.

What to do: commit nothing of them in the run, since they are on the host already. Bring the run's work back, then on
the host merge a branch that holds the file, such as the default branch, into the unit's branch.

**The wrapper keeps the clone and lists among its files that are not committed files the agent did not change.**

Why: git converts these files when it checks them out, as Git LFS and an end-of-line attribute make it do, so the
clone holds them as git wrote them and not as they are committed. The wrapper compares the clone's files with the
branch by their bytes as they are, without running any conversion of git, so such a file differs.

What to do: make sure that nothing else is listed, which the agent did change and which would be lost, and then
remove the clone:

```sh
rm -rf <clone>
```

**The wrapper says that the removal of a clone failed, and where the remains are: beside the clone's place, as
`.discarded-<branch>`.**

Why: the removal itself failed, for example on a directory the agent made read-only.

What to do: remove the remains by hand.

**`--connect` runs nothing, says why and exits with 1, or with 2 for an option of a run.**

Why, and what to do for each:

* The unit names no local branch, and it exits with 1. A number that no branch holds is refused although the default
  branch holds a unit of that number: a unit with no branch has no run to connect to, and only a unit run cuts the
  branch. Start a unit run of the unit first, giving the unit by its number, as in `./sandbox.sh 0029`: a branch that is
  not there yet is cut for a number and not for a name. Then connect to it while it runs
* Docker could not be asked whether the container is running, and it exits with 1. See that Docker runs and that the
  user may use it: Docker's own error is printed above the wrapper's. Then give the command again
* It is given together with `--in-place`, `--workdir`, `--mount` or `--rebuild`, which are options of a run, and it
  exits with 2. It names the option. Leave the option out: `--connect` takes the unit and a command, and nothing else

**After an install on one side of a shared `node_modules`, packages of the other side are gone, and nothing
reports it.**

On a macOS host:

* After an install in the sandbox, the host's macOS-only packages are gone. `fsevents`, which Playwright uses to
  watch files, is one. Playwright still runs without it, so the loss goes unnoticed
* After an install on the host, the sandbox's Linux-only packages are gone in the same way
* A package that ships a native binary per platform, as a bundler may, then fails on the side that did not install
  last, because the binary it finds is the other platform's

Why: in a run with `--in-place` or `--workdir`, an install on either side of the shared `node_modules` installs for
that side's platform and removes what only the other side's platform used. On a Linux host both sides are the same
platform and nothing is lost. A macOS host is the case where it matters.

What to do: `npm ci` on the side about to be used restores that side. On the host:

```sh
npm ci
```

And for the sandbox:

```sh
./sandbox.sh --in-place -- npm ci
```

Use `npm ci` rather than `npm install`. `npm install` swaps the platform-limited packages but leaves every package
that is already installed as the other side left it, including a binary that one of them set up for the other
platform.

**A login that sends the browser back to a port on `localhost` cannot complete in the sandbox.**

Why: the container publishes no port, and its firewall drops every inbound connection.

What to do: use a login that needs no callback. For OpenAI in OpenCode with a ChatGPT account, that is:

```
opencode auth login openai --method chatgpt-headless
```

* The method's name is the one OpenCode 2.4.2 listed when this was written, and another version may name it
  differently
* It prints an address and a code to enter there, in any browser, and completes on its own once the code is
  accepted
* The kit admits the two hosts this login needs itself, so the project adds nothing for it. See OpenCode's section of
  [`HARNESSES.md`](HARNESSES.md#opencode)
* A login with an API key needs `api.openai.com` in the project's `ALLOWLIST` instead

**A headless run of Antigravity CLI waits about a minute and ends with `authentication failed or timed out`.**

Why: `agy` is not logged in in this project's log directory, and it waits for the code of a login even with no
terminal, then gives up with that message, which does not say what to do. A start of the project says that there is no
login, and a step of the orchestrator names the missing login.
What to do: log in as "Logging in" of Antigravity CLI's section of [`HARNESSES.md`](HARNESSES.md#antigravity-cli) says,
with `./sandbox.sh --in-place agy`, and run again.

**A start prints that Junie will not be logged in, and goes on.**

Why: the project names `junie` and the file `agentrite/junie-token` is missing, or holds nothing but white space. The
first run of Junie then fails with `Cannot find authorization`, and the orchestrator ends the step with Junie's message.
What to do: make the token and put it in the file as "Logging in" of Junie's section of
[`HARNESSES.md`](HARNESSES.md#junie) says, and start again.
The next start reads the file again, with no rebuild.

**A start says that `agentrite/claude-token` cannot be read, and Claude Code's token is read from it.**

Why: the project names `claude`, and what is at the token's place cannot be read as a file, such as a directory or a
file whose mode keeps you from reading it. What to do: make it a file of yours alone that you can read, as with
`chmod 600`, holding the token as "Logging in" of Claude Code's section of
[`HARNESSES.md`](HARNESSES.md#claude-code) says, or remove what is at the path, so that Claude Code uses its saved
login. Then start again.

**Copilot CLI is not logged in, or refuses its token.**

Why: the file `agentrite/copilot-token` holds no token `copilot` can use. What is seen tells which:

* The file is missing, or holds nothing but white space: a headless run fails with
  `Error: No authentication information found.`
* GitHub does not accept the token: `Error: Authentication token found but could not be validated.`, and GitHub's
  `Bad credentials`
* The token is a classic one: `Error: Classic Personal Access Tokens (ghp_) are not supported by Copilot.`, and a
  session starts with a warning that `COPILOT_GITHUB_TOKEN` is ignored
* The token could not be checked: `Error: Authentication token found but could not be validated.`, and a line that the
  token may still be valid and to check the network connection

What to do: in the first three cases, put a fine-grained token in the file as "Logging in" of Copilot CLI's section of
[`HARNESSES.md`](HARNESSES.md#copilot-cli) says, and start the sandbox again. Do not sign in as `copilot`'s message
suggests, with `/login` among it. In the fourth, leave the token as it is, and see that GitHub can be reached.

**A login or a prompt fails. A refused client fails with a TLS `unrecognized_name` alert.**

Why: the connection is to a host that is not on the allowlist, and is refused.

What to do: the refusal is in the proxy's log, `/run/egress-proxy.log`, which the agent can read:

```sh
grep 'not allowlisted' /run/egress-proxy.log
```

What a project adds to its `ALLOWLIST` is in "Reaching more hosts".

**The entrypoint refuses to start.**

Why: at start-up the entrypoint proves the boundary before it drops to the agent, and refuses to start if any check
fails. The message names the check that failed. The checks, and what to do for each:

* The canary host (`FIREWALL_CANARY`) cannot be reached on port 80. When the canary is reached, nothing a reader
  does repairs it: egress is not confined. Do not work around it, for example by naming another canary, and report
  it to whoever maintains the kit. When the message says that the canary does not resolve, see that the host has
  network and DNS
* Every allowlisted host, and the probe host (`FIREWALL_PROBE`), can be reached through the proxy. When a host is
  not reached, the message names it. See that the host machine has network. For a host of the project's
  `ALLOWLIST`, see that its name is right and that it answers HTTPS on port 443, and correct it or take it out
* The canary's hostname, presented at the probe's own address, is refused by the proxy, which shows that the check
  is on the hostname and not the address. When the canary's hostname is not refused, the same holds as when the
  canary is reached: egress is not bounded by hostname, so do not work around it, and report it

**The sandbox does not start, although an image exists.**

Why: a build that the wrapper started by itself failed, for example with no network, or a build of the project's
`sandbox/Dockerfile` failed. Docker's output names the instruction of the file that failed.

What to do: holding the versions the image already has, in the project's `sandbox/compose.project.yml`, without
committing the edit, is how to start the sandbox while a build cannot run. For the project's `sandbox/Dockerfile`,
correct the file, or remove it without committing the removal to start without it while it cannot build.

**A version of a harness breaks something.**

What you see is one of:

* the harness's own error, such as `Unable to connect`, or a feature that is missing, with the refused host in
  `/run/egress-proxy.log`
* a login method OpenCode does not know
* a blank status line
* an update attempt that fails against the read-only root and the firewall
* for a version that is not on the npm registry, a build that fails with npm's error

Why: the kit needs OpenCode 2 or later, and otherwise checks no version of any harness for what this list names. What it
promises for no version, because none is checked:

* that every harness starts with the kit's allowlist alone
* that the login command for OpenCode in this section names a method that exists
* that the developer's status line shows through the managed settings
* that what a run is given does switch every harness's self-update off

What to do, in the order of least effort: add the refused host to the project's `ALLOWLIST`, or, for a harness other
than Antigravity CLI, hold a version that works in the project's `sandbox/compose.project.yml`.

**The container cannot reach the model of the local model server: the start warns that the connection to it failed,
or a harness's request to it hangs, with no error.**

What you see is one or more of:

* at the start, `WARNING: the connection to <address>:<port> timed out`
* at the start, `WARNING: the connection to <address>:<port> was refused or failed`
* a request of a harness to the model that hangs

Why, by what the entrypoint logged at the start:

* That the local model server is not admitted: the project's `agentrite.json` lacks `"modelServer": true`, so the
  firewall admits nothing of the host. What is not admitted is dropped, so a request gets no answer and waits until
  the harness's own timeout, which may be long
* The warning that the connection timed out: the server is admitted, and the likely cause is a firewall of the host
  that drops the request, as on a Linux host whose firewall denies incoming traffic by default, `ufw` for example.
  Anything else that leaves the connection unanswered gives the same warning
* The warning that the connection was refused or failed: the likely cause is that the server is not running on the
  host, or is not listening on the port at an address the container reaches, or that a firewall of the host rejects
  the request rather than dropping it

Inside the sandbox, `curl -m 5 http://host.docker.internal:11434/api/tags` tries the connection again. It times out
both when the server is not admitted and when the host drops the request, and the entrypoint's line at the start tells
the two apart.

What to do:

* Not admitted: set `"modelServer": true` in the project's `agentrite.json`, and start the sandbox again
* Timed out: open the host's firewall to the subnet the warning names, on the server's port, `MODEL_SERVER_PORT`.
  With `ufw`, only where that subnet lies in `172.16.0.0/12` and your LAN does not:

  ```sh
  sudo ufw allow from 172.16.0.0/12 to any port 11434 proto tcp
  ```

  Where your LAN lies in `172.16.0.0/12`, or the subnet lies outside it, add this rule instead:

  ```sh
  sudo ufw allow from <subnet> to any port 11434 proto tcp
  ```

  Leave the range of the host's own LAN out of the rules, or the server answers the LAN too. "The host's firewall" in
  "The local model server" says which ranges the sandbox's networks take. A rule holds at once, with no new start of
  the sandbox
* Refused or failed: start the server on the host, and see that it listens on the port at an address the container
  reaches: on a Linux host, a server that listens on the host's loopback address alone is not reached. Where a
  firewall of the host rejects, open it as for the timeout

**A harness continues or lists another project's sessions, a reader cannot tell the two projects' sessions apart, and
the two share every login that is in the log directory: the logins of OpenCode and Codex, Antigravity CLI's
`.gemini/antigravity-cli/antigravity-oauth-token` and what Junie keeps in `.junie/secure_credentials.json`.**

Why: two projects whose root directories have one name share a log directory, wherever on the host they are.

What to do: renaming one of the roots ends it.

**Pasting an image into Claude Code with Ctrl+V pastes nothing, and Claude Code answers that images are pasted with
Ctrl+V.**

Why: text reaches the harness through the terminal, but an image does not. Claude Code reads an image from the
system clipboard itself, with `wl-paste` or `xclip`. The image holds neither, and the container cannot reach the
host's display, so there is no clipboard for it to read.

What to do: save the image in the directory the container works in, or in one it mounts, and name its path in the
container in the prompt, relative to the working directory for example. Dragging a file into the terminal types its
path on the host, which the container does not have, since it mounts the work at `/work`.
