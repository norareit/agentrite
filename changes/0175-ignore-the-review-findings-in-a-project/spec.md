# 0175 Ignore the review findings in a project

## Context

`process.md` calls `.reviews/` ignored, and the role files that save a review there rely on it. Nothing of the kit makes
it so. The directory is made by the role that saves the first findings, or by a unit run of the sandbox, which mounts
it, and neither `init` nor `refresh` writes anything for it. `SETUP.md` does not say that the project has to ignore it.
This repository has the line in its own `.gitignore`, so the gap does not show here. `.orchestrator` has no such gap,
since a run of the orchestrator writes a `.gitignore` inside it.

In a project without the line, the findings show as untracked files after the first review, and a `git add .` commits
them. Once pushed, they are as public as the repository is. This was found in a project set up with release 9.5.0, after
its first spec review.

## Requirements

The file:

- R1: The kit has one more file of its own in a project that has the process, `.reviews/.gitignore`. It holds the two
  lines `*` and `!.gitignore`, so that git ignores everything in `.reviews/` but that file. The project commits it,
  unless its own `.gitignore` ignores `.reviews/` already
- R2: `npx agentrite init` writes it when nothing is at its path, with the sandbox and without it, and otherwise leaves
  what is there. It prints `wrote .reviews/.gitignore` or `skipped .reviews/.gitignore, which exists`
- R3: `npx agentrite refresh` writes it when it is missing and rewrites it when it holds anything else, with the sandbox
  and without it. It prints `wrote`, `refreshed` or `up to date` before the path, as for the kit's other files. Where
  something other than a regular file is at the path, it does what it does for those: it leaves it, names it on standard
  error, still refreshes the other files and exits 1
- R4: In a sandbox-only project neither command reads or writes it, makes `.reviews/` or prints anything of it
- R5: Neither command reads or writes the project's own `.gitignore`

The documents:

- R6: `COMMANDS.md` says R1 to R4 in its sections of `init` and `refresh`
- R7: `SETUP.md` names the file among those `init` writes, as one that is committed and not edited. "Updating a project
  to a newer kit" names it among those `refresh` writes, and says that it is committed with the wrappers, and that in a
  project whose own `.gitignore` ignores `.reviews/`, and that does not track the file yet, git does not show it and
  there is nothing to commit
- R8: No instruction file changes. `process.md` and the role files already call `.reviews/` ignored

## Decisions

- **Supported usage.** A developer runs `init` or `refresh` at the root of a project that uses the process, on the host
  or in the sandbox, whether or not the project is the root of its git repository, and commits what the command wrote.
  `.reviews` is missing or a directory there, and holds no `.gitignore` that the project wrote itself: `init` leaves
  such a file as it is, whatever its rules, and `refresh` is what replaces it with the kit's. The unit keeps findings
  from being committed by accident. It does not keep them from someone who adds them with `git add --force` or who
  changes the file
- **The kit writes a file of its own inside `.reviews/`.** The human chose this, in place of a line in the project's
  `.gitignore`, which they had chosen first. `init` is what sets a project up, and `refresh` already writes the kit's
  own files, so neither needs a new rule. It also keeps to the decision of unit 0065 that the kit writes no `.gitignore`
  of a project
- **The file is committed, unlike the one in `.orchestrator`.** That one holds `*` alone and so ignores itself, which
  works because each run of the orchestrator writes it. A role can save findings in a session where none of the kit's
  code ran before, so the file has to be in every clone already, and `!.gitignore` lets git track it
- **Rejected: a line in the project's `.gitignore`.** It needs an exception to the rule that `refresh` leaves the
  project's files alone, and rules on which spellings of the line count and on a file that cannot be amended
- **Rejected: `npx agentrite log` writes the file.** It runs after each review that has an entry, but the file has
  nothing to do with logging, and a security audit logs nothing
- **Rejected: the role that saves the findings writes the file.** It adds words to what every session loads and
  exceptions to the role files that forbid any other new file, and it holds only as long as each agent follows it
- **Limitation: a branch cut before the file was committed does not have it.** On such a branch, when no other rule
  ignores `.reviews/`, git shows the findings that are in the working tree as untracked, and a `git add -A` stages them.
  Merging the default branch into it, or
  running `refresh` on it, gives it the file. A line in the project's `.gitignore` would have the same gap
- **Limitation: the sandbox while only one side has the file.** A unit run mounts the host's `.reviews` over that of the
  clone. When the host's checkout has the file and the unit's branch was cut before it was committed, git in the sandbox
  shows it as untracked. The other way around it shows it as deleted. Both end once both branches hold the file
- **A project that ignores `.reviews/` in its own `.gitignore` stays as it is.** Git then ignores the new file too, and
  the project's line goes on doing the work. Taking the line out and committing the file is the project's choice
- **A project cannot choose to commit its findings.** The process says they are ignored, so there is no setting for it,
  and `refresh` puts back a file that was changed or removed

## Non-goals

- Taking findings out of git that a project committed before. Ignoring a directory does not untrack the files in it
- A change of this repository's own `.gitignore`
- A change of how `.orchestrator` ignores itself
- The file in a project that uses the sandbox alone, which has no reviews

## Beyond the request

1. A notice of `init` and `refresh` when git tracks files under `.reviews/`, with the `git rm --cached` that untracks
   them. It costs a call of git, a notice and its tests. Without it, a project that committed findings keeps them in git
   and goes on committing changes to them, which `git status` shows. Not recommended, as no project is known to have
   done so
