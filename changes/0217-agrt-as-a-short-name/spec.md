# The command agrt, short for agentrite

## Context

`npx agentrite` is long to type for a command a developer runs many times a day. "Shell shorthands (optional)" of
`SETUP.md` offers the shell alias `agrt`, which each developer adds by hand on each machine.

npx finds a command by its name among those the installed packages have, and a package may have several names for one
command. The kit has the one name `agentrite`. A second name, `agrt`, makes `npx agrt` work wherever the kit is
installed.

Where no installed package has a command `agrt`, npx looks for a package of that name on the npm registry and offers
to run it. No package had the name on 2026-12-29, so anyone may take it, and what they publish there is what a
developer who types `npx agrt` in the wrong directory is offered. The repository already holds a name on the registry
by a pointer, the package `agentrite-roles`, which prints what to run instead.

## Requirements

- R1: The package `agentrite` has two commands, `agentrite` and `agrt`, which run the same file. With the kit installed
  in a project, `npx agrt` with any arguments does, prints and exits with what `npx agentrite` does with the same
  arguments
- R2: `npx agentrite` works as it did, in a project with the kit and in a directory without it
- R3: The repository holds a second pointer package, named `agrt`, beside `agentrite-roles`. It has one command, `agrt`,
  no dependencies and no install scripts
- R4: The command of the pointer, whatever its arguments, prints to stderr and exits 1, and does nothing else. It says:
    - that `agrt` is the short name of `agentrite`, the command of AgentRite
    - that it was not found here because the project has no AgentRite installed, or a release without the short name
    - to run `npx agentrite` instead where AgentRite is installed
    - how to install AgentRite, by `npm install --save-dev agentrite`, and where its README is
- R5: The README of the pointer says the same, and that the package holds the name and installs nothing useful
- R6: `SETUP.md` says, where it gives the shell shorthands, that `npx agrt` is short for `npx agentrite` in a project
  with the kit installed. The alias and the function it gives stay as they are
- R7: `COMMANDS.md` says once, where the commands are introduced, that `npx agrt` runs every command given there as
  `npx agentrite`
- R8: `RELEASING.md` has the human publish each of the two pointers when its version is not the one on the registry, a
  pointer the registry does not have yet included. `CONTRIBUTING.md` names both where it says what `pointers/` holds
- R9: Tests cover the two commands of the package, and the content, the message and the exit status of the new pointer

## Decisions

- **`agentrite` stays the name in use.** The documents, the help texts, the messages and the instruction files go on
  saying `npx agentrite`. Only the pointer, and the documents that R6, R7 and R8 name, speak of `agrt`. One name
  throughout is easier to search for and to read, and the long one says what it is. Printing the name the user typed was
  rejected, since it would touch every message for no gain in what a user can do
- **A pointer and not a working copy.** The package `agrt` could depend on `agentrite` and run it. It was rejected: it
  would be a second package to release with every version, and would run another release than the one a project has
  installed
- **The pointer is published before the release that ships the command.** The human publishes it once the unit is on
  `master`, so that no release announces a name someone else can still take. This is a one-time exception to the order
  in `RELEASING.md`, and the message of the pointer is true before that release and after it. Later versions follow
  the order there
- **The registry may refuse the name.** npm refuses some new names that resemble existing ones, which shows only at
  publishing. The human then decides, before the release, whether the command ships with the name unclaimed or is taken
  out. The unit does not wait for the publishing to be implemented
- **Supported usage.** A developer types `npx agrt` in a project with a kit that has the command, by npm's npx. The
  pointer serves who types it elsewhere, unless a package installed globally has a command `agrt`, which npx runs before
  it looks on the registry. The unit defends against another party taking the name `agrt` on the registry, and not
  against names that resemble it

## Non-goals

- Publishing the pointer, which is the human's
- A short name for `./sandbox.sh`, or one for a single command of the kit, such as `orchestrate`. `agrt` shortens
  `agentrite` alone
- Removing the shell alias from `SETUP.md`. It is shorter still, and works with a kit that lacks the command

## Beyond the request

None
