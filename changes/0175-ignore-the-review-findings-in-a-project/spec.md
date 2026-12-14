# 0175 Ignore the review findings in a project

## Context

`process.md` calls `.reviews/` ignored, and the role files that save a review there rely on it. Nothing of the kit makes
it so: `init` and `refresh` do not read or write a `.gitignore`, and `SETUP.md` does not say that the project adds the
line. This repository has the line in its own `.gitignore`, so the gap does not show here. `.orchestrator` has no such
gap, since a run of the orchestrator writes a `.gitignore` inside it.

In a project without the line, the findings show as untracked files after the first review, and a `git add .` commits
them. Once pushed, they are as public as the repository is. This was found in a project set up with release 9.5.0, after
its first spec review.

## Requirements

What the two commands make true:

- R1: After `npx agentrite init` and after `npx agentrite refresh`, in a project that has the process, the `.gitignore`
  at the project root holds a line that ignores `.reviews/`
- R2: A line counts when it is `.reviews/`, `.reviews`, `/.reviews/` or `/.reviews`, trailing spaces and the line ending
  aside. When the file holds one, neither command writes it
- R3: When the file holds none, the line `.reviews/` is added at its end. What the file held stays as it was, but that a
  last line without a line break gets one first
- R4: When nothing is at the path, the file is written with the line `.reviews/` alone
- R5: When what is at the path is not a regular file, as a symbolic link or a directory, or cannot be read, it is left
  as it is. The command prints a notice that says why, and that the project is to ignore `.reviews/` itself. The notice
  changes neither what else the command writes nor its exit status
- R6: A command that refuses, writing nothing, does not write `.gitignore` either
- R7: In a sandbox-only project neither command reads or writes `.gitignore`, and neither prints anything of it

What they print:

- R8: `init` prints `wrote .gitignore`, `changed .gitignore` or `skipped .gitignore, which ignores .reviews/`. `refresh`
  prints `wrote .gitignore`, `changed .gitignore` or `up to date .gitignore`. Run a second time with nothing changed,
  each prints the last of its three

The documents:

- R9: `COMMANDS.md` says R1 to R8 in its sections of `init` and `refresh`, the place of the notice among the others
  included
- R10: `SETUP.md` has `.gitignore` in its table of the files `init` writes, and says in "Updating a project to a newer
  kit" that `refresh` adds the line. Where it lists the files of the project that `refresh` never writes, it stays true
- R11: No other document and no instruction file changes. `process.md` and the role files already call `.reviews/`
  ignored

## Decisions

- **Supported usage.** A developer runs `init` or `refresh` at the root of a project that uses the process, on the host
  or in the sandbox, whether or not the project is the root of its git repository. The unit keeps findings from being
  committed by accident. It does not keep them from someone who adds them with `git add --force`, or whose `.gitignore`
  lets `.reviews/` in again by a later line
- **The line is in the project's `.gitignore`.** The human chose it over a `.gitignore` inside `.reviews`, as
  `.orchestrator` has. A run of the orchestrator makes `.orchestrator` itself, so it can always write that file.
  `.reviews` is also made by a role that saves its findings, outside any command of the kit, so a file inside it would
  be missing in just that case. The line in the project's file is also there in every clone before the first review
- **`refresh` writes a file of the project, as an exception.** It leaves the other files that belong to the project
  alone, and at most prints a notice. That rule protects text a project wrote itself, which adding one line at the end
  does not touch, and `git diff` shows the line. A notice alone was the alternative: it keeps the rule whole, but leaves
  the findings open to a commit in every existing project until someone acts on it
- **The text of the file is judged, and git is not asked.** `git check-ignore` also counts the rules of the one machine,
  as a global ignore file, so it could call the directory ignored where another clone does not ignore it. The price is
  that a wider pattern, as `.*`, is not recognised and the line is added beside it, which does no harm
- **A project cannot choose to commit its findings.** The process says they are ignored, so there is no setting for it,
  and `refresh` puts back a line that was taken out
- **No line for `.orchestrator/`.** It ignores itself already

## Non-goals

- Taking findings out of git that a project committed before. Ignoring a directory does not untrack the files in it
- Lines for anything else, as `node_modules/`
- A `.gitignore` in a project that uses the sandbox alone, which has no reviews

## Beyond the request

1. A notice of `init` and `refresh` when git tracks files under `.reviews/`, with the `git rm --cached` that untracks
   them. It costs a call of git, a notice and its tests. Without it, a project that committed findings keeps them in git
   and goes on committing changes to them, which `git status` shows. Not recommended, as no project is known to have
   done so
