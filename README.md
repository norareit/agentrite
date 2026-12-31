![logo.svg](logo.svg)

---

A kit for running coding agents by a fixed process.

The shared instructions and tooling that coding agents work under, in one place so that an improvement is made once
rather than once per project. Projects install it as the npm package `agentrite` and keep only what is
specific to them.

By default the kit holds:

* the process, in `process.md`: how a change is specified, planned, built, reviewed, recorded and frozen
* four opinionated core roles, the specifier, the planner, the implementer and the reviewer, each a file under `roles/`.
  The kit ships optional roles besides, as [`ROLES.md`](ROLES.md) says
* the memory, the units under `changes/`: each change's spec, plan, decisions and record, committed, so that every
  machine and every harness reads the same context
* the orchestrator, `agentrite orchestrate`: it takes an approved unit through its roles, each step in a harness and
  on a model of its own
* the sandbox, a container that an agent runs in
* the standards, in `standards.md`: the rules on how text, documentation, commits, code and tests are written

The process is the same in every project. A project names its standards files in its `agentrite.json`, the kit's, its
own or both. It can replace each of the roles with a file of its own, named there too. See [Replacing a role or the
standards](SETUP.md#replacing-a-role-or-the-standards). A project can add roles of its own as well. See [Adding a
role](SETUP.md#adding-a-role).

## The name

A rite is a prescribed way of doing something, and that is what this kit is at its core. `process.md` lays down how
a change is specified, planned, recorded and frozen, and the roles and the sandbox exist so that agents follow it.

The name reads three ways, and all three are meant:

* a **rite** for agents: the process they work by
* agents done **right**
* agents that **write**

The "rite" is also Ritenoar's, whose projects carry it.

## The sandbox

The sandbox is a Docker container that a harness is run in, with a clone of a unit's branch or the project mounted
read-write at `/work`. `./sandbox.sh` starts it, in the forms "Commands" of `COMMANDS.md` gives. The reference is
[`SANDBOX.md`](SANDBOX.md), which in a project is at `node_modules/agentrite/SANDBOX.md`.

## The harnesses

The kit runs the agents in these harnesses, each named to `init` by the name beside it:

* Claude Code, `claude`
* OpenCode, `opencode`
* Codex, `codex`
* Junie, `junie`
* Antigravity CLI, `agy`
* Copilot CLI, `copilot`

## The components

![The components of the kit: ./sandbox.sh runs agentrite orchestrate, which runs agentrite run, which starts a harness,
Claude Code, OpenCode, Codex, Junie, Antigravity CLI or Copilot CLI; the harness reads the role wrappers, which point at
the roles, which follow process.md and the standards, the kit's or the project's own; and the harness reads and writes
the units in changes/](https://raw.githubusercontent.com/norareit/agentrite/master/diagrams/components.svg)

## Quick start

Install the kit into the project, and set the project up from its root, naming only the harnesses it uses:

```sh
npm install --save-dev agentrite
npx agentrite init claude opencode
```

Commit what the two wrote on the default branch, the dependency in `package.json` and `package-lock.json` and the
files `init` wrote, once `git status` shows nothing else. The sandbox works on a clone of what is committed, and
without them the clone has neither the kit nor the project's settings:

```sh
git status
git add -A
git commit -m "Install AgentRite"
```

Then take a first unit from its spec to the merge:

1. Specify it on the default branch, in a session of the harness with the specifier as its agent, and ask for the
   change. The specifier writes the unit's `spec.md` and `record.md` under `changes/`, here `changes/0001-...`:

   ```sh
   claude --agent specifier
   ```

2. Read the spec, have it corrected where needed, and approve it:

   ```sh
   npx agentrite approve 0001
   ```

3. Start the sandbox on the unit. It cuts the unit's branch and opens a shell in the container:

   ```sh
   ./sandbox.sh 0001
   ```

4. In the sandbox, plan, implement and review the unit, one role at a time:

   ```sh
   npx agentrite run planner claude 0001
   npx agentrite run implementer claude 0001
   npx agentrite run reviewer opencode 0001
   ```

   Or have the orchestrator take it through the three:

   ```sh
   npx agentrite orchestrate 0001 --skip-permissions
   ```

5. Leave the sandbox with `exit`. The unit's branch on the host is brought up to date with the work of the sandbox
6. Check out the unit's branch on the host and set the unit to `implemented`, which `npx agentrite complete` does when
   the record shows that the last review saw the work as it stands and lists no blocking finding still open, that every
   proposed decline is decided, and that the plan is ticked:

   ```sh
   git checkout feature-0001-...
   npx agentrite complete 0001
   ```

7. Merge the unit's branch on the default branch, once the unit is `implemented`:

   ```sh
   git checkout <default branch>
   git merge feature-0001-...
   ```

Everything else about installing the kit, configuring it and keeping it up to date is in [`SETUP.md`](SETUP.md).

## How it works

A change is worked as a unit, a directory under `changes/`, by four core roles in this order:

| Role        | Is given                      | Produces                                                             |
|-------------|-------------------------------|----------------------------------------------------------------------|
| Specifier   | A request                     | What the unit must make true: its `spec.md`, or a task's `record.md` |
| Planner     | An approved unit              | The unit's `plan.md`: the ordered tasks the implementer then follows |
| Implementer | An approved unit and its plan | The implementation, with the plan ticked and the record kept         |
| Reviewer    | An implemented unit           | Its findings, which it returns and does not apply                    |

A task has no plan, and a bug may have none, which its record then says; the implementer is given such a unit
without one. The rules each role works by are in `process.md`, the project's standards and the role's own file: the
kit's `standards.md` and the files under `roles/`, unless the project replaced them.

Each of the four core roles covers one stage of the process and moves the unit through the statuses. A project can add
roles that run just before or just after one of the four, within its stage, and that move it through none, but for a
role of an extension that the project delegates the approval or the setting to `implemented` to. See
[Adding a role](SETUP.md#adding-a-role).

The kit ships optional roles that run within a stage, as [`ROLES.md`](ROLES.md) says.

A unit moves through these statuses, as `process.md` gives them:

| Status        | Set by                                                                           | When                                                                                                                                                               |
|---------------|----------------------------------------------------------------------------------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| `draft`       | The specifier                                                                    | It wrote the spec, or a task's record                                                                                                                              |
| `approved`    | The human, or a delegated role, with `npx agentrite approve`                     | The human, or that role, approved the spec, or a task's record                                                                                                     |
| `in-progress` | The implementer                                                                  | It began the work                                                                                                                                                  |
| `implemented` | The human or a delegated role, with `npx agentrite complete`, or the implementer | The last review saw the work as it stands and lists no blocking finding open, every proposed decline is decided, and every task of the plan is ticked              |
| `cancelled`   | The human, with `npx agentrite cancel`                                           | From `draft`, `approved` or `in-progress`, for a unit that will not be done                                                                                        |

![The workflow: on the default branch you specify the unit with the specifier and approve it; ./sandbox.sh starts the
sandbox on the unit's branch, where the planner creates the plan, the implementer implements the changes and a reviewer
of another model family reviews against the spec and the plan, back to the implementer for its findings, or agentrite
orchestrate runs all three at once; you then exit the sandbox, which brings the branch back, set the unit implemented
with npx agentrite complete, and merge
it](https://raw.githubusercontent.com/norareit/agentrite/master/diagrams/workflow.svg)

The writers current workflow:

1. Use Claude Code with Opus as the `specifier` role and ask it to refine a feature (or bug or task) together
2. Read the `spec.md` that comes out of this, ask for a few clarifications or corrections if necessary and approve it
3. Run the `sandbox.sh 0007` where `0007` is the change number. This cuts the branch and starts the container
4. Run Claude Code with Opus as the `planner` role and ask it to create a plan for feature 0007
5. Run Claude Code with Sonnet or OpenCode with Qwen 3.8 27b as the `implementer` role and ask it to implement the
   plan
6. Run OpenCode with GPT Sol as the `reviewer` role and ask it to review the code
7. Reopen Claude (`claude -c`) and ask the implementer to check the review and see which changes need to be made
8. Repeat step 6 and 7 until no more issues arise
9. Exit the container. This will fast-forward the branch on the host to the one from the container (which was a
   separate checkout!). At this point it is up to you how to handle the rest. You can create a pull request and check
   the changes yourself, or you can simply set the change `implemented` by running `npx agentrite complete` on its
   branch and merge it back to the default branch

## The documents

* [`WORKFLOWS.md`](WORKFLOWS.md): which way of using the kit fits me, and what do I run for it?
* [`COMMANDS.md`](COMMANDS.md): what does a command take, what does it do and how does it exit?
* [`CONTRACTS.md`](CONTRACTS.md): which forms does one piece of the kit write and another rely on, and what binds a
  role of a project?
* [`ORCHESTRATOR.md`](ORCHESTRATOR.md): how does the orchestrator take a unit through its roles, and what does a run
  keep?
* [`SETUP.md`](SETUP.md): how is the kit installed into a project, or the sandbox alone without the change process,
  configured, given other roles and updated?
* [`ROLES.md`](ROLES.md): what does each role do, and what may it change?
* [`SANDBOX.md`](SANDBOX.md): how is an agent run in the sandbox, and what does the sandbox keep it from?
* [`HARNESSES.md`](HARNESSES.md): what do I do to use a harness with the kit, and what is particular to it?
* [`EXTENSIONS.md`](EXTENSIONS.md): how do I write an extension, and what may it do?
* [`CHANGELOG.md`](CHANGELOG.md): what did a release change, and what is to be done when updating to it?
* [`CONTRIBUTING.md`](CONTRIBUTING.md): how is the kit itself worked on?

## What is here

| Path                 | What it holds                                                                               |
|----------------------|---------------------------------------------------------------------------------------------|
| `process.md`         | How work is done: the changes process, the roles, the commit prefixes                       |
| `standards.md`       | The rules on how text, documentation, commits, code and tests are written                   |
| `orchestrator.json`  | The orchestrator's default definition, which a project may copy and change                  |
| `CHANGELOG.md`       | What each release changed, and what is worth knowing when updating to it                    |
| `README.md`          | What the kit is and how a project uses it                                                   |
| `LICENSE`            | The MIT License, which the kit is open source under                                         |
| `SANDBOX.md`         | The reference of the sandbox                                                                |
| `HARNESSES.md`       | Per harness, its configuration, login, admitted hosts and what is particular to it          |
| `COMMANDS.md`        | Every command a project runs, with every argument and option, and the exit statuses         |
| `CONTRACTS.md`       | The forms one piece of the kit writes and another relies on, with what binds a role         |
| `ORCHESTRATOR.md`    | The orchestrator: its definition, how a run ends and what it keeps                          |
| `EXTENSIONS.md`      | For who writes an extension: its manifest, its commands and what it never does              |
| `SETUP.md`           | Installing the kit into a project, its settings, its roles and updating it                  |
| `ROLES.md`           | What each role the kit ships does, when it runs and what it may change                      |
| `WORKFLOWS.md`       | The ways to use the kit, what each is for, what is run for it and how they combine          |
| `package.json`       | The package's name, its version and the commands it installs                                |
| `roles/`             | The instructions of the four core roles and of the optional roles                           |
| `templates/changes/` | The starting `spec.md`, `plan.md` and `record.md` for a change unit                         |
| `templates/project/` | The files `agentrite init` writes, one of the kit's git hooks among them, and `config`'s    |
| `scripts/`           | `check-changes.mjs`, the freeze check, and the `agentrite` command                          |
| `container/`         | The agent sandbox: image, entrypoint, egress proxy, wrapper, Compose file, checkers, hooks  |

Nothing here names a particular project. A rule that would need rewording to make sense elsewhere belongs in the
project's own `AGENTS.md`, which links here for the rest.
