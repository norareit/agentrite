---
kind: task
status: implemented
timestamp: 2026-12-17T21:45:02Z
---

# 0197 More CPUs for this repository's sandbox

Raise the default CPU limit of this repository's own `sandbox/compose.project.yml` from 6 to 15, so that `npm test` in a
unit run uses more of the host. Under the limit of 6, the suite took 102 seconds where the host took 90, and after the
split of unit 0196 it would take about 70 seconds where the host takes 27.

## What will be true

* `sandbox/compose.project.yml` reads `cpus: ${SANDBOX_CPUS:-15}`, and its comment says that a host of fewer than 15
  CPUs sets `SANDBOX_CPUS` to at most its own count
* The template `templates/project/sandbox/compose.project.yml`, which `init` writes into other projects, keeps 6

## Decisions

* The limit is in this repository's file and not in the developer's environment, so that the developer's other projects
  keep their own limits
* The limit caps a container and reserves nothing. Two units that run the suite at once can use 30 of the 32 CPUs of the
  developer's host. A third shares the CPUs with them, and each run takes longer
* Docker refuses a limit above the host's CPUs, naming the range it accepts, and starts no container. A contributor on a
  smaller host sets `SANDBOX_CPUS` and starts again
* The sandbox takes its limits from the checkout on the host, so a unit run has the new limit once this task is merged
  into `master`. Unit 0196 gains from it only when this task is merged first

## Log

- 2026-12-17T21:45:02Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, drafted the task after the human chose
  to raise the limit in this repository's compose file and not in their environment. The status is `draft`
- 2026-12-17T21:45:36Z [human] approved the record. The status is `approved`
- 2026-12-17T21:46:23Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work on `master` at the
  human's request. The status is `in-progress`
- 2026-12-17T21:46:23Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, set `cpus` in
  `sandbox/compose.project.yml` to `${SANDBOX_CPUS:-15}` with the comment on smaller hosts. The template keeps 6.
  `npm run check-changes` result is logged below
- 2026-12-17T21:46:47Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, verified: `npm run check-changes`
  reported no problem, and `tests/agentrite-init.test.mjs` passed 160 tests with 1 skipped. The full `npm test` was not
  run, as the change touches only a compose file no test reads
- 2026-12-17T21:47:43Z [human] set the unit to implemented by force on `master`, without the checks of the review. The
  status is `implemented`

