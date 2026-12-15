# 0180 A run sees only its own reviews and runs

## Context

Every unit run in the sandbox gets the host's whole `.reviews` and `.orchestrator` mounted, at `/work/.reviews` and
`/work/.orchestrator`. The runs of a unit's variants are kept apart only by name: a review of a variant ends in
`--<name>.md`, and a run of the orchestrator on a variant is in a directory that ends in `--<name>`, both beside those
of the unit's branch and of the other variants. A variant started after others have finished can read their reviews
and the output of every step of their orchestrator runs. The roles are told to take findings only from their own run,
but nothing keeps a model from looking, and in the first series of variants of `agentrite-variants` one variant read
another's finished work through git, which unit 0179 closes.

A bind mount cannot leave out files by their name, so as long as the runs share one directory, a container that gets
the directory gets all of them. This unit gives each run a directory of its own and mounts only that one.

## Requirements

- R1: On a variant's branch, a review is saved in `.reviews/<unit-directory>--<name>/`, with the variant's name, and its
  file name holds no `--<name>`. On the unit's branch it is saved in `.reviews/<unit-directory>/`, as before. The
  frontmatter of a review is as before, `variant` included. `process.md` states the directory of each and no longer
  asks for `--<name>` in the file's name
- R2: The orchestrator keeps a run on a variant's branch in `.orchestrator/<unit-directory>--<name>/<instant>/`, and a
  run on the unit's branch in `.orchestrator/<unit-directory>/<instant>/`, as before
- R3: `npx agentrite runs` shows the runs of both directories, each with its unit and its variant as before, and
  `npx agentrite orchestrate <unit> --resume` on a variant's branch resumes the latest run of that variant
- R4: A unit run in the sandbox, on a unit's branch or on a variant's, mounts of the host's `.reviews` only the
  directory of R1 for its branch, at the same path under `/work/.reviews`, and of the host's `.orchestrator` only the
  directory of R2 for its branch, at the same path under `/work/.orchestrator`. Besides those, it mounts only the
  project's list of accepted risks, `.reviews/security-accepted.md`, read-only at its path when the host has it, and
  for a variant the files of R10. No other file or directory of either is in the container, also not those of another
  unit. What the run writes in the two directories is on the host as it is written
- R5: The wrapper takes the unit's directory from the name of the branch, as `process.md` names a unit's branch: the
  kind's prefix, the directory's name and, for a variant, `--<name>`. A unit run on a local branch whose name is not of
  that form mounts neither directory, and the wrapper says so on standard error before the container starts
- R6: `--in-place`, `--workdir`, `--connect` and a run in a sandbox-only project mount what they did before the change
- R7: The documents say where a run's reviews and orchestrator runs are, and what of them a unit run sees: `process.md`,
  the role files where they say otherwise, `ORCHESTRATOR.md`, `CONTRACTS.md`, `COMMANDS.md` and `SANDBOX.md`
- R8: An end-to-end test runs two variants of one unit and a run on its branch, and shows that each container lists
  and reads only its own directory of `.reviews` and of `.orchestrator`, and that a file written in it is on the host
  while the container runs
- R9: `npx agentrite runs` and `npx agentrite orchestrate <unit> --resume` also take a variant's run in its directory
  of before the change, `.orchestrator/<unit-directory>/<instant>--<name>/`, as a run of that variant. Of the runs of a
  variant in both places, the latest is the one resumed (was BTR1)
- R10: A unit run on a variant's branch also mounts, read-only and at their own paths, the files of its variant from
  before the change: each file of `.reviews/<unit-directory>/` whose name ends in `--<name>.md`, and each directory
  `.orchestrator/<unit-directory>/<instant>--<name>/`. It mounts none of another variant's or of the unit's branch. An
  end-to-end test shows that such a run reads its own files of before the change, at the paths its record names, and
  not another variant's
- R11: The host's `.orchestrator/.gitignore` holds `*` alone after a unit run, as the orchestrator makes it hold on the
  host, also when only runs in the sandbox have used `.orchestrator`. The `.orchestrator/.gitignore` the orchestrator
  writes in a clone is the clone's own, and keeps the clone from being kept, since it ignores itself

## Decisions

- The supported usage is a unit run in the sandbox, on a unit's branch or a variant's, with the roles and the
  orchestrator. The unit keeps the agent in such a run from reading, through `.reviews` and `.orchestrator`, the files
  of any other run: another variant's, the unit's branch's for a variant and a variant's for the unit's branch, and
  another unit's. It does not defend against a run outside the sandbox, which reads the host's checkout, nor against
  what else every run of a project shares: the project's log directory, which holds the sessions of every harness, and
  the home volume. Unit 0181 covers it
- The name of the variant moves from the file and the run directory into the directory of the run, so that one bind
  mount can give a run its own files and nothing else. Rejected: copying a run's own files into a directory of its
  own before the run and copying new ones back after it, which loses the view of a run's reviews and steps on the host
  while it goes on, and adds host code that reads what a run wrote, which `AGENTS.md` treats as written by an
  adversary. Rejected too: mounting something over each file of another run, which misses a file another run writes
  after the container started, and leaving it to the roles, since a model can read what it is told not to
- The file name of a variant's review drops `--<name>`, since the directory says it and `process.md` says each thing
  once. The frontmatter keeps `variant`, so a file read outside its directory still says whose it is
- The spec review stays in `.reviews/<unit-directory>/`, so a variant does not see it. It reviews the spec on the
  default branch, before any variant, and no role of a variant's run reads it
- The rule holds for the unit's branch too, and for every unit: a run sees neither the variants of its unit nor the
  reviews and runs of another unit, which it does not need either
- A run on a branch that names no unit gets neither directory rather than a refusal. Before the change it got both
  whole, and a role that writes a review there writes it into the clone, where it is lost when the clone is removed.
  Such a run is outside the supported usage
- A unit whose variants are under way when the kit is updated goes on after the update, by R9 and R10. Its files of
  before the change stay where they are and are read there, since the records of the units name their paths and the
  orchestrator keeps the record of a run by the path of its directory, which a move would break. R10 is part of taking
  BTR1: without it, `--resume` in the sandbox finds the variant's run of before the change but its container cannot
  reach it, and an implementer cannot read the findings its record names. The files are mounted read-only, since a role
  writes a new review rather
  than change one, and a resume of the orchestrator makes a directory of its own
- The list of accepted risks is mounted into every unit run, since the security reviewer reads it in a unit review,
  and treats a missing list as an empty one, so without it every review would report accepted risks again. It is the
  human's, holds nothing of a run, and was in every unit run before the change. Read-only, since only the human writes
  it
- Limitation: a run on the unit's branch still sees the reviews and orchestrator runs of its variants from before the
  change, since they are in its own directories of `.reviews` and `.orchestrator`. They were there before the change
  too, and no variant writes there after it

## Non-goals

- The project's log directory and the home volume, which every run of a project shares. They hold the full sessions of
  every harness, those of the other variants included. Unit 0181 covers it
- Moving the reviews and runs of variants made before the change
- `--in-place` and `--workdir`, which mount the tree as it is, with its whole `.reviews` and `.orchestrator`

## Beyond the request

1. BTR1: taken, now R9
2. Each run gets a log directory and a home of its own, or a variant's run one per variant. Cost: large, likely a unit
   of its own, since the log directory also holds the logins of OpenCode, Codex and Antigravity CLI, which every run
   then needs. Without it, a later variant can read the full sessions of the earlier ones, their reasoning included,
   for example under `~/.claude/projects/-work`, where every unit run's Claude Code sessions are, and nothing tells the
   developer
