---
kind: task
status: approved
timestamp: 2026-12-13T12:47:38Z
---

# 0167 Shell shorthands in the installation instructions

A developer types `npx agentrite ...` and `./sandbox.sh <unit> npx agentrite orchestrate <unit> ...` many times a day.
`SETUP.md` gets a short optional part with two shorthands that a developer may add to the configuration of their own
shell. No code of the kit changes, and no instruction file.

The task:

* `SETUP.md` gets a subsection of "Installing it into a project", marked as optional. Being a part of the installing, it
  leaves the row of `SETUP.md` in the table of `AGENTS.md`, the opening of `SETUP.md` and the lines of `README.md` on
  `SETUP.md` as they are
* It gives the text for zsh and bash, as one text that both take, and names `~/.zshrc` and `~/.bashrc` as where it goes.
  It names no other shell
* It gives a shorthand for the kit's command:

  ```sh
  alias agrt='npx --no-install agentrite'
  ```

  and says that it runs the copy of the kit the project installed, at the version the project pinned, and that
  `--no-install` keeps npx from offering to download the kit in a directory that has none, where it ends with an error
  of npm. `agrt units --open` then stands for `npx agentrite units --open`
* It gives a shorthand for a run of the orchestrator in the sandbox:

  ```sh
  orch() { ./sandbox.sh "$1" npx agentrite orchestrate "$@" --skip-permissions; }
  ```

  with `orch 0029` to start a run and `orch 0029 --resume` to resume one, as the forms
  `./sandbox.sh 0029 npx agentrite orchestrate 0029 --skip-permissions` and
  `./sandbox.sh 0029 npx agentrite orchestrate 0029 --resume --skip-permissions` of `SANDBOX.md` and `ORCHESTRATOR.md`.
  It says that the unit comes first, that every option of `agentrite orchestrate` may follow it, as `--follow`,
  `--prompt` and `--rounds`, that it is run from the project's root as `./sandbox.sh` is, and that a run of a variant,
  whose `--variant` goes to `./sandbox.sh` and not to the orchestrator, is typed in full
* It says that the function holds `npx agentrite` and not the alias, since the command runs in the sandbox, where the
  alias does not exist
* It says that the shorthands exist only in the developer's interactive shell: agents, git hooks and scripts do not read
  them, so the kit's documents and instructions keep writing `npx agentrite`
* It says that a global install of the kit, `npm install --global agentrite`, is not the way to a shorter command: its
  one version would run against every project, whatever version the project pinned
* "npm run kit" of `CONTRIBUTING.md` gets one sentence: in this repository the two shorthands run the working tree's
  `agentrite`, as `npx agentrite` does here, and the installed release's command stays `npm run kit --`
* Nothing else changes: `COMMANDS.md` describes no new command, since a shorthand is none of the kit's, and
  `SANDBOX.md`, `ORCHESTRATOR.md` and `WORKFLOWS.md` keep the full forms

One step of the task changes no committed file: once the text is in `SETUP.md`, the two shorthands are put in the shell
configuration of each of the human's own machines, as `SETUP.md` gives them, by the human or by an agent in a session on
the host. A unit run in the sandbox cannot reach that configuration, so the step is not one of a run there. The record
logs that it is done, or that it is left to the human.

Decided in writing the record:

* The alias is named `agrt`, on the human's decision: `agentrite` is too long to type many times a day, and `agr` is
  taken by two plugins of Oh My Zsh, `aws`, where it prints the region, and `ubuntu`, where it removes a package. A
  developer who wants another name changes it in their own configuration
* The function is named `orch`. `orchestrate` saves little typing, and a shorter name as `ao` says nothing to who reads
  it in a history. A developer who wants another name changes it in their own configuration
* `--skip-permissions` is in the function and not left to the caller. The function always runs in the sandbox, where
  `COMMANDS.md` says the option belongs, every form of the command in `SANDBOX.md`, `ORCHESTRATOR.md` and `WORKFLOWS.md`
  that runs in the sandbox has it, and without it a headless step stops with nobody to ask. A caller who wants a run
  without it types the full command
* The option is written `--no-install`. npm 11 takes it and refuses the download with it, as tried in a directory
  without the kit. `--no` is the same option under its newer name

## Beyond the request

1. A third shorthand for a run of a variant, as `orchv 0029 opus` for
   `./sandbox.sh 0029 --variant opus npx agentrite orchestrate 0029 --skip-permissions`. It costs a function and a
   paragraph. Without it, a run of a variant is typed in full, as it is now
2. The same shorthands for fish, whose functions are written otherwise. It costs a second block of text to keep. Without
   it, a developer on fish writes them from the text for zsh and bash
3. A check in `orch` that a unit was given, with a line of usage. It costs a longer function to copy. Without it, `orch`
   alone passes an empty unit to `./sandbox.sh`. What the wrapper answers to one was not tried

## Log

- 2026-12-13T12:47:54Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, wrote the record of the task on the
  human's request for shorthands of the shell in the installation instructions. Read the forms of the command in
  `SANDBOX.md`, `ORCHESTRATOR.md`, `WORKFLOWS.md` and `COMMANDS.md`, and tried `npx --no-install agentrite` in a
  directory without the kit and in this repository. Made it a task, since it adds one optional part to `SETUP.md` and a
  sentence to `CONTRIBUTING.md`, and settled the name of the function, `--skip-permissions` in it and the spelling of
  `--no-install` in the record. The human has not decided BTR1 to BTR3. The status is `draft`
- 2026-12-13T13:15:30Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, named the alias `agr` in the place of
  `agentrite`, on the human's decision that `agentrite` is too long to type, and worded the line on a global install to
  fit. Nothing else of the record changed. The status is `draft`
- 2026-12-13T13:16:09Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, named the alias `agrt` in the place
  of `agr`, on the human's decision, since `agr` is a function of the plugin `aws` of Oh My Zsh and an alias of its
  plugin `ubuntu`. No plugin of Oh My Zsh on this machine defines `agrt`. The status is `draft`
- 2026-12-13T13:16:28Z [human] approved the record. The status is `approved`

## Amendments
