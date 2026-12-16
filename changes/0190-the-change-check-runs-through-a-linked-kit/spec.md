# 0190 The change check runs through a linked kit

## Context

`npm run check-changes` runs `node node_modules/agentrite/scripts/check-changes.mjs`, which `process.md` has every agent
run before it submits work. The reviews of unit 0186 found that the kit's checkers of commit messages skipped their
whole work, and exited 0, when the kit is reached through a symbolic link, as `SETUP.md` allows for a kit linked into
`node_modules`. Unit 0186 fixed its own checkers with a check of the entry point that follows links, and its reviewers
noted in each round from the second on that the change check still holds the old one. On 2026-12-16 the specifier of
0186 ran the change check in a git worktree whose `node_modules` was a symbolic link to the main checkout's, and was
told it passed, when it had checked nothing.

## Observed behavior

When a directory on the path by which the change check is started is a symbolic link, the check prints nothing,
checks nothing and exits 0, whatever the units hold and whatever arguments it is given.

## Expected behavior

The change check checks the units, prints what it finds and exits with `0`, `1` or `2`, as `COMMANDS.md` says, by
whatever path it is started.

## Steps to reproduce

1. In this repository, make a git worktree of a new branch cut from `master`, and make its `node_modules` a symbolic
   link to the main checkout's `node_modules`
2. In the worktree, append a line to the `spec.md` of an implemented unit, as 0179, and commit it
3. In the worktree, run `node node_modules/agentrite/scripts/check-changes.mjs`: it prints nothing and exits 0
4. From the main checkout, run `node node_modules/agentrite/scripts/check-changes.mjs <worktree>`: it names the unit's
   `spec.md` and exits 1

Reproduced on 2026-12-16 with agentrite 9.5.1, Node 26.9.0 and git 2.53.0. In the worktree,
`node node_modules/agentrite/scripts/check-changes.mjs too many args` also exits 0, where the main checkout prints the
usage and exits 2.

## Root cause

The script runs its work only when it is the entry point, which it tells by comparing `import.meta.url` with
`process.argv[1]` turned into a URL. Node gives the entry module the URL of its real path, with every symbolic link
resolved, and leaves `process.argv[1]` as the path was given. When a directory on that path is a link, the two
differ, the script takes itself for a module that another one imported, and ends without doing anything. Its exit
status is then 0.

## Fix

The change check tells that it is the entry point by the check that follows links, which unit 0186 added for the
checkers of commit messages and for the kit's command, rather than by a comparison of its own. So do the five other
scripts that hold a copy of that check of their own.

## Requirements

- R1: The change check, started as `npm run check-changes` or as
  `node node_modules/agentrite/scripts/check-changes.mjs`, checks the units and exits as "check-changes" of
  `COMMANDS.md` says, also where `node_modules` is a symbolic link and where `node_modules/agentrite` is one, as
  `npm link` makes it
- R2: Regression tests show, for a project whose `node_modules` is a symbolic link and for one whose
  `node_modules/agentrite` is one: a branch that changes the `spec.md` of an implemented unit makes the check exit 1
  and name it, a branch with no fault makes it exit 0, and two arguments make it print its usage and exit 2
- R3: The modules of the sandbox and of the settings of the kit, and this repository's own publishing check, statistics
  of spec reviews and startup context, tell that they are the entry point by the same check as the change check, and
  hold no check of their own. Each runs as before, through a symbolic link as without one (was BTR1)

## Decisions

- The usage: developers and agents run the change check before they submit work, on the host and in the sandbox, with
  the kit installed by `npm ci`, linked by `npm link`, or reached through a `node_modules` that is a link, as in a git
  worktree that shares the main checkout's. The unit makes the check run in each. It does not change what the check
  checks
- The kind is a bug: the change check exits 0 without checking, where `COMMANDS.md` says it checks and exits 1 on a
  fault
- The fix takes the check of the entry point that unit 0186 added, and R3 has the five scripts that hold a copy of their
  own take it too, so that the rule of when a script is run as a command is written once, apart from the egress proxy
  below. Rejected: resolving the links in the change check itself, which would be one more copy of that rule
- R3 changes how the five scripts are written and not what they do. It takes no test of its own: their tests show that
  each still runs
- The egress proxy holds the same comparison and is left as it is: it runs only in the sandbox's image, from a copy
  of the kit at a path with no link, where the comparison holds

## Non-goals

- The egress proxy's check of its entry point
- What the change check checks

## Beyond the request

1. BTR1: taken, now R3
