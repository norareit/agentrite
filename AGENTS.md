This document contains critical instructions for coding agents working in this repository. Follow these guidelines
precisely.

We eat our own dog food: this project uses AgentRite. Of the files
[`.agentrite/instructions.md`](.agentrite/instructions.md) names, the kit's `process.md` and the project's standards
are **required reading** before any change, and a role's file when the role is taken on.

## The kit's command

In this repository `npx agentrite` runs the working tree's `agentrite`, not the installed release's. Run the installed
release's as `npm run kit -- <command>`, with the arguments `npx agentrite <command>` takes, also in a command given to
`./sandbox.sh`. Where `SANDBOX.md`, `ORCHESTRATOR.md`, `COMMANDS.md` or a hint of the orchestrator gives
`npx agentrite`, write `npm run kit --` here, as in:

```sh
./sandbox.sh 0029 npm run kit -- orchestrate 0029 --resume --skip-permissions
```

The rest is in "Commands" of [CONTRIBUTING.md](CONTRIBUTING.md#commands).

## The suites

The full suite is `npm test`, and the change check is `npm run check-changes`. In the sandbox, which has no Docker, the
tests that need it are skipped. Running them takes nothing more from [CONTRIBUTING.md](CONTRIBUTING.md).

## Ways of working

* Rewrite no commit that exists, by an amend, a reset, a squash, a rebase or a replay, also when it is not pushed,
  unless the human asked for that rewrite. The request permits that one rewrite only. Make a correction of your own
  as a new commit, and then ask the human whether to fold it into the earlier one. Check files, as for the line
  limit of `standards.project.md`, before committing them rather than amending after
* The review of a unit is made by another model in another harness. A session that implemented a unit hands it over
  at `in-progress`, and neither offers the review nor starts it
* Build a reading of a spec that is the only one that works, such as `package-lock.json` changing with
  `package.json`, and log it in one line of `record.md`. Do not put it to the human as a decision

## Security findings

A finding of the security reviewer, [`extra-roles/security-reviewer.md`](extra-roles/security-reviewer.md), is kept
out of everything published, since everything committed in this repository is.

* A security finding, the decision on it and its outcome are written in nothing committed. This is an exception to
  the rule of `process.md` that the outcome of each finding is recorded in `record.md`
* No role but the security reviewer reads a file of `.reviews` whose name begins with `security-`. The implementer
  takes no findings from one, and the reviewer takes none as its last review, as exceptions to their role files
* A finding the human hands to another role is given in the hand-over
* A fix the human hands to a role is described by what it changes and not by the attack it stops, in a plan, a
  record, a commit message and a code comment alike
* A finding the human decides to fix is specified as a feature or a task, and never as a bug. Its documents state
  what will be true once it is done, as what the code does or refuses, and state no observed behavior, no steps to
  reproduce and no root cause. This is an exception to the rule of `process.md` on the kinds of a unit, which a bug
  would otherwise be
* Nothing of the unit of such a fix is pushed before the release that ships it is published: not its documents on
  `master`, not its branch, and not `master` once it holds either. Its commits are pushed by the push of that
  release, step 7 of [`RELEASING.md`](RELEASING.md), which follows `npm publish`, so the fix becomes public as a
  release that users can move to
* The advisory of such a fix is created and published by the human at the release that ships the fix, in step 8 of
  [`RELEASING.md`](RELEASING.md), from the fields of the security reviewer's finding. No role creates one on GitHub
  before it

## Releasing

`CHANGELOG.md` holds one section per release and ships in the package. A section is written when a release is made,
for all the units in it at once, and never by a unit as it is implemented: a unit cannot know which version it will
be released in, and one summary of a whole release reads better than lines written apart.

How a release is made, the release notes among it, is in [`RELEASING.md`](RELEASING.md). Read it when asked to make
a release, and follow it. Start none unasked.
