# 0179 A clone holds its branch and the default branch alone

## Context

A variant is meant to be an independent run of a unit, so that the results of several models can be laid side by
side. In the first series of variants of unit 0002 of `agentrite-variants`, the variant `qwen-4-35b` was cloned in the
local lane after four other variants had finished. It read `origin/feature-0002-score-the-variants--opus` 61 times,
taking in that variant's plan, record, source modules and test fixtures, and adapted its own work from them. The
variant `inkling-2-mini` tried as well, but its clone was made at the start, when the other branches held only the
shared starting point. Nothing told the developer that the later variants of a lane could see the others' work.

## Observed behavior

The clone of a unit run, of a variant and of a branch of a sandbox-only project holds every branch the host has, as
`origin/*`, as each branch is at the moment of the clone. It also holds the tags reachable from its branch, and every
object of the host's repository, also those that no ref of the clone reaches.

## Expected behavior

The clone holds its own branch and the default branch, and nothing else: no other branch, no tag, and no object that
only something else of the host reaches.

## Steps to reproduce

1. In a project with the kit and the sandbox, with a branch `master` holding a tag, a branch `feature-1` cut from it
   and a branch `feature-1--opus` cut from `feature-1` with a commit of its own, cut a branch `feature-1--x` from
   `feature-1`
2. Start a run of that variant's branch, as `./sandbox.sh feature-1--x sh -c 'git branch -r; git tag'`
3. `git branch -r` in the clone lists `origin/feature-1--opus`, `origin/feature-1` and `origin/master`, and `git tag`
   lists the tag

Reproduced on 2026-12-15 with the `prepare_clone` of this repository, agentrite 9.5.1, and git 2.53.0. A clone of the
same repository by `git clone --single-branch` from the repository's path still held the commit of `feature-1--opus`,
found by `git cat-file --batch-all-objects`, though no ref of the clone named it. Cloned by the pack protocol, with
`--no-local`, it did not.

## Root cause

`prepare_clone` makes the clone with `git clone --no-hardlinks --branch <branch> <root> <clone>`. That takes every
branch of the host as a remote-tracking branch and the tags that reach into what it fetched. Since the source is a
path, git copies the host's object store as it is, so the objects of every branch are in the clone whatever refs it
takes.

## Fix

The clone is made by the pack protocol and not by copying the object store. It takes only its branch, and fetches the
host's local default branch as `origin/<default branch>`, with no tags. The default branch is read as it is read when
a branch is cut: `defaultBranch` of the `agentrite.json` in the working tree of the checkout the command is run from.

## Requirements

- R1: A new clone of a unit run, of a variant and of a run on a branch of a sandbox-only project has these refs and no
  others: its branch, `origin/<branch>`, `origin/<default branch>`, and at most an `origin/HEAD` that points to one of
  the two remote-tracking branches. It holds no tag
- R2: Every object in a new clone is reachable from the commit its branch is at or the commit the host's default branch
  is at when the clone is made. An object that only another branch, a tag or anything else of the host reaches is not
  in the clone, also not as an object no ref names
- R3: `origin/<default branch>` in a new clone is at the commit the host's local default branch is at when the clone is
  made. The default branch is the one `defaultBranch` names in the `agentrite.json` of the checkout the command is run
  from, as it is in the working tree. When the host has no local branch of that name, the clone holds its branch alone,
  as `origin/<default branch>` was missing from it before the fix, and the run goes on
- R4: When the reader of `agentrite.json` refuses the file, a run that would make a new clone starts no container and
  says why, with the reader's message, as a run that cuts a branch says it. A run that resumes a clone reads no
  `defaultBranch` to make its clone, and
  `--in-place`, `--workdir` and `--connect` read none. A run that cuts a branch from the default branch reads it to cut
  the branch as before the fix, also when it then resumes a clone that an earlier run left
- R5: When the host has a local default branch, the change check inside a new clone finds its base by
  `origin/<default branch>`, as before the fix
- R6: The work is brought back as before the fix: the clone's branch is fetched into the host's branch, or to
  `sandbox/<branch>` when that cannot be fast-forwarded, and the clone is removed or kept by the same rule
- R7: `SANDBOX.md` says what a clone holds, as R1 to R3 give it, in place of its line that the host's other branches
  are in the clone, and says that a run that makes a new clone reads `defaultBranch`
- R8: A regression test fails on the wrapper as it was before the fix. It makes the clone of a variant in a repository
  where the host has another variant's branch with a commit of its own, a branch that is no variant's and a tag, and
  checks the refs of R1 and the objects of R2

## Decisions

- The kind is a bug: the sandbox gives a run more than the run needs, and a variant's independence, which the variants
  exist for, does not hold
- The supported usage is a unit run, a variant's or a run on a branch of a sandbox-only project, made by the wrapper of
  the sandbox from a repository on the host. The unit keeps an agent in the run from reading, through git in its clone,
  the commits of the host's other branches and tags, as they are at the clone or later. It does not defend against what
  reaches the container otherwise: the mounted `.reviews` and `.orchestrator`, which every run of the project shares, a
  remote the network allowlist lets the container reach where the branches are pushed, or a branch that holds another's
  work because the developer merged it in
- The rule holds for every run that makes a clone, and not for variants alone. A unit run does not need the unfinished
  branches of other units either, and one rule for every clone needs no test for whether a run is a variant's
- A variant's clone does not hold the unit's branch. The change check goes by the default branch, and the commits of the
  unit's branch up to where the variant was cut are in the variant's own history
- The clone holds no tag. No part of the kit reads a tag in a clone, and the request was for the branch and the default
  branch and nothing else
- R2 is on objects and not on refs alone. Rejected: `git clone --single-branch` from the host's path, which leaves out
  the other refs but copies the whole object store, so a model can still find the other branches' commits by listing
  the objects. Rejected too: a full clone whose other refs are deleted afterwards, for the same reason
- The default branch is read from the checkout the command is run from, as when a branch is cut, and not from the
  `agentrite.json` committed on the branch. Limitation: when the two name different branches, the change check in the
  clone, which reads the clone's own file, does not compare with the host's default branch. It finds no base and
  refuses there, or, when the file names the run's own branch, it takes the branch's own head as its base and compares
  nothing. Before the fix it found the base when the host had a branch of the name the file gives. It is recovered by
  committing the right `defaultBranch` on the branch
- Limitation: when the fetch of the default branch fails after the branch is cloned, the clone stays at its path
  without `origin/<default branch>`, and the next run resumes it as it is, without its dependencies installed, since a
  resumed clone is not installed, so that its work fails. Discarding the clone,
  as "Where things are kept on the host" of `SANDBOX.md` says, gives a new one
- Limitation: a branch named `HEAD`, or whose name begins with `HEAD/`, is outside the supported usage. A clone takes
  `origin/HEAD` for the host's checked-out branch, and some versions of git refuse to make it beside such a branch:
  git 2.47.3 fails with `cannot lock ref 'refs/remotes/origin/HEAD'` when the run's branch is `HEAD/stable` and the
  host has it checked out, where git 2.53.0 makes the clone. The clone is then not made and no container starts. A
  unit's branch, named as `process.md` names it, is never such a branch, and a branch of a sandbox-only project is
  recovered by renaming it. Supporting it would mean making the clone without `git clone`, which takes on the object
  format, the shallow history and the claim of the clone's path that `git clone` handles
- A clone that an earlier run left, made before the fix, is resumed as it is, with every branch it held. Discarding it,
  as "Where things are kept on the host" of `SANDBOX.md` says, gives a clone by the new rule

## Non-goals

- What `.reviews` and `.orchestrator` show a run. Both are mounted from the project root and hold the reviews and the
  orchestrator's runs of every variant of a unit, so a later variant can read the others' there. Unit 0180 covers it
- `--in-place` and `--workdir`, which mount a tree as it is and make no clone
- Telling the developer which variants of a series could see which others' work before this fix

## Beyond the request

1. A variant's container sees in `.reviews/<unit-directory>/` and `.orchestrator/<unit-directory>/` only the files of
   its own variant. Cost: the two mounts change from one directory each to a layout per variant, which the roles, the
   orchestrator and `npx agentrite runs` depend on; likely a unit of its own. Without it, a later variant can still read
   the others' reviews and the output of their orchestrator steps, the same exposure this unit closes in git, and
   nothing tells the developer
2. A resumed clone that holds refs other than those of R1 is refused, or named on standard error, with what to do to
   discard it. Cost: one listing of the clone's refs from the host before the run. Without it, a clone left by a run
   before the fix is resumed with every branch, which the developer does not see, and is recovered by discarding the
   clone
