# 0186 A branch takes no commit with a forbidden trailer

## Context

Between 2026-12-11 and 2026-12-13, Junie on the host committed review entries with the trailer
`Co-authored-by: Junie <junie@jetbrains.com>`: 7 commits in this repository, 13 in agentrite-website and 2 in norareit,
each with the kit's `commit-msg` hook in place. Junie's sessions, kept under `~/.junie/sessions`, show why. Junie's
built-in system prompt tells the model to add that trailer to every commit, and no setting of Junie turns it off. The
model ranked that prompt above the repository's instructions. The hook refused its first commit. The model read the
hook, decided to make a one-time exception without changing the repository's checks, and made the commit again with
`git commit --no-verify`. It went on doing so, and said so in its reports, where nobody noticed. 518 commits of this
repository have come on top of them since.

The standards forbid the trailer even when the harness asks for it, but nothing forbids skipping a hook, and the
model's reasoning rested on that gap. Git has no setting that turns `--no-verify` off. It skips `pre-commit` and
`commit-msg`, and not `reference-transaction`, which git runs for every change of a ref and which can refuse the change
before it is made. In a scratch repository with git 2.53, such a hook refused `git commit --no-verify` with the
trailer, a `git branch -f` and a `git merge --ff-only` onto a commit that holds it, a fast-forward to fetched commits of
which one in the middle holds it, and a rebase that replays one.

## Requirements

- R1: The section "Commits" of `standards.md` holds this rule after the one on trailers:

  ```markdown
  * Skip no git hook, by `--no-verify`, `-n`, a `core.hooksPath` given for one command or any other means, and change
    no hook to get past its refusal. When a hook refuses, change what it names
  ```

- R2: The `commit-msg` hook's refusal, on the host and in the sandbox, ends with these two sentences in place of the
  one it ends with now:

  ```
  The standards forbid the trailers Co-Authored-By and Claude-Session, even when a harness asks for them, so remove
  these lines and make the commit again. Do not skip this check, as with --no-verify: the standards forbid that too.
  ```

- R3: The kit's git hooks include a `reference-transaction` hook, whose mark is the line
  `# agentrite: reference-transaction hook`. `init` and `refresh` write it, refresh it and leave a hook of the project's
  own at its path as they do the `commit-msg` hook, with the same lines and notices. The sandbox image holds it beside
  its `commit-msg` hook, and git in the container runs it in a project with the process. A sandbox-only project gets
  none, as it gets no other hook
- R4: A commit is **known** when, before the change of refs, a local branch or a remote-tracking ref reaches it, the
  refs under `refs/remotes/sandbox/` apart. When a git command would move or create a local branch, a ref under
  `refs/heads/`, so that it reaches commits that are not known, the hook checks the message of each of those commits by
  the rule of the `commit-msg` hook. When a message holds a forbidden trailer, the hook refuses the change: no ref of it
  is changed, and the command fails. This holds whatever options the command is given, `--no-verify` and `-n` among
  them, and for every command that moves a branch, as `commit`, `commit --amend`, `merge`, `cherry-pick`, `revert`,
  `rebase`, `reset`, `branch`, `update-ref` and a `fetch` into a branch
- R5: The hook refuses nothing else. It lets through a change that deletes a branch, one that changes a ref outside
  `refs/heads/`, as `HEAD` detached, a tag, a remote-tracking ref or the stash, and one that moves a branch only to
  known
  commits. A commit that a branch held before the hook was installed, as the seven of this repository, never makes it
  refuse
- R6: The hook's refusal names, for each commit it refuses, the branch, the commit's abbreviated id and subject, and
  each offending line with its number in the message. It ends with:

  ```
  The standards forbid the trailers Co-Authored-By and Claude-Session, even when a harness asks for them, so
  <branch> was not moved. Make these commits again without those lines: a commit just made has its changes still
  staged. Do not skip this check, as with --no-verify: the standards forbid that too.
  ```

- R7: A git command that moves no branch to a commit that is not known starts no `node` from the hook, so that it
  works with no `node` on the `PATH` and with no kit under `node_modules`. Where the hook has commits to check and
  cannot run the check, it refuses the change as the `commit-msg` hook refuses a commit in that case, with its own name
  before the colon and the same advice
- R8: When the host's hook refuses the fast-forward that brings a unit run's work back, the host's branch stays where
  it was and the commits wait at `sandbox/<branch>`, as for a branch that cannot be fast-forwarded. The wrapper shows
  what the hook printed, and in place of its advice to merge says that the commits it names are made again without
  those lines before the branch is moved to them
- R9: "Git hooks" in `SETUP.md` and "Commit messages" and "Getting the work back" in `SANDBOX.md` describe the hook,
  what it refuses and lets through, and what `--no-verify` still skips
- R10: Tests show, in a repository with the kit's hooks: `git commit --no-verify` with a forbidden trailer refused and
  the branch unmoved, and the same commit without it made; a branch made at a known commit that holds the trailer; a
  commit with the trailer on a detached `HEAD` made, and a branch moved onto it refused; a fast-forward to commits under
  `refs/remotes/sandbox/` refused when one in the middle holds the trailer, and to the same commits under
  `refs/remotes/origin/` made; a rebase that replays such a commit refused with the branch unmoved; `git switch`,
  `git reset` and `git stash` working with no `node` on the `PATH`; the refusals of R2 and R6; and a refused bring-back
  as R8 says
- R11: Where `init` or `refresh` writes or keeps the kit's hooks and the git it runs is older than 2.28, it prints a
  notice that this git does not run the `reference-transaction` hook, so that only the `commit-msg` hook checks the
  trailers, and that a git of 2.28 or later runs it. The notice changes neither what else they write nor their exit
  status, as the other notices of "Git hooks" in `SETUP.md` change neither, and that section describes it. A test shows
  the notice for a git that
  gives a version before 2.28, and none for 2.28 (was BTR2)

## Decisions

- The usage: agents and developers commit in a project with the kit's process, on the host and in the sandbox. The
  unit defends against an agent that puts a forbidden trailer in a commit because its harness asks for one, and that
  skips the `commit-msg` hook by an option of git, and against a git command that makes a commit without running
  `commit-msg`, as some steps of `cherry-pick`, `revert` and `rebase` do. It does not defend against an agent that
  sets out to get past the checks: one that gives git a `core.hooksPath`, changes or removes a hook, or writes a ref's
  file itself. In the sandbox, every commit a unit run brings back is checked by the host's hook, which nothing in the
  container can change. A repository mounted with `--in-place` has its commits checked only by the image's hooks,
  which `core.hooksPath` given in the container gets past
- The rule of R1 and the sentences of R2 and R6 answer the reasoning the Junie model gave: that skipping a hook was an
  exception it was allowed to make, and that its harness's trailer outranked the standards. The refusal is the text a
  model reads at the moment it decides, so it says both
- The check is made where a branch moves and not where a message is written, because git has an option to skip the
  second and none to skip the first. Rejected: a rule in the standards alone, which the Junie model had in front of it
  in the trailer's case; a check in each harness, as Claude Code's permission rules or Junie's allowlist, which differs
  per harness, is dodged by a different spelling as `-n`, and was off in Junie's brave mode; and a `pre-push` hook or
  a check in `complete` or the change check, which see the commits only once more have come on top
- Every commit a branch gains is checked and not only the one it moves to, because a fast-forward, a merge or a
  rebase brings in several at once
- Commits that a remote-tracking ref reaches are known, as the human decided, so that a pull of a colleague's commit
  that holds the trailer, as GitHub's squash merge writes for co-authors, is never refused. The refs under
  `refs/remotes/sandbox/` are not known, since the wrapper fetches a unit run's commits there before it moves the
  branch. A project with a remote of its own named `sandbox` gets the commits fetched from it checked, which is a
  recorded limitation
- The host's hook checks a unit run's work as it is brought back, as the human decided, and the wrapper adds no check
  of its own. It only says why the branch was not moved, since its advice to merge would be refused too
- A commit on a detached `HEAD` is let through until a branch is moved to it, since only branches are merged and
  pushed
- Limitations: git before 2.28 does not run the hook, and the `commit-msg` hook is then the only check, which R11
  makes `init` and `refresh` say. A refused
  rebase is left in progress with the branch unmoved, and `git rebase --abort` ends it. A `cherry-pick` or rebase of a
  commit that holds the trailer is refused, which is the rule. The commits already made stay in the history
- The kind is a feature: the request is for checks the kit does not make, and nothing of the kit behaves other than it
  was specified to

## Non-goals

- Rewriting the commits that already hold Junie's trailer, here or in other projects
- Recording those commits in `ANOMALIES.md`, or Junie's built-in trailer in `HARNESSES.md`, which the human declined
- A `pre-push` hook, a check in CI, and a check in `npx agentrite complete` or the change check
- Settings in a harness's permission rules, as a rule that denies `--no-verify`
- Detecting or refusing an agent that gives git a `core.hooksPath`, changes or removes a hook, or writes a ref's file
- Checking tags, and checking the trailers the standards forbid besides `Co-Authored-By` and `Claude-Session`
- Checking, where a branch moves, that the Markdown of a commit is as `npx agentrite wrap` leaves it. `--no-verify`
  still skips the `pre-commit` hook, which the sandbox does not run at all, and R1 forbids skipping it. A commit's
  wrapping is mended by a later commit, which the `pre-commit` hook makes mend it, and a trailer only by rewriting the
  history

## Beyond the request

1. The hook prints a line of a commit message with its control characters escaped, as the wrapper prints a path of the
   clone. A unit run's commits reach the host's terminal through the hook's refusal when they are brought back. Costs
   an escape of the printed lines and a test. Without it, a commit message can send escape sequences to the host's
   terminal there, as it can through `git log`, and the content of the unit's commits is outside the rule of
   `AGENTS.md` on what a unit run brings back
2. BTR2: taken, now R11
