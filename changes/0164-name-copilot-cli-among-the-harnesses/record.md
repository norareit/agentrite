---
kind: task
status: implemented
timestamp: 2026-12-13T00:07:02Z
---

# 0164 Name Copilot CLI among this repository's harnesses

This repository's `agentrite.json` names the harnesses its sandbox holds and whose role wrappers it keeps. Unit 0160
added Copilot CLI, `copilot`, to the kit and left this repository's own files as they were, since the root is a project
of the installed release. That release is 9.4.0 now and takes `copilot`. The human wants to use Copilot CLI in this
repository as the other harnesses are used.

The task:

* Add `copilot` to `harnesses` in `agentrite.json`, after `agy`
* Run `npm run kit -- refresh` and commit the files it writes: the wrappers of the seven roles in `.github/agents/`.
  Copilot CLI needs no instruction file of its own, since it reads `CLAUDE.md`, which is there
* Add `.github/` to the table "What the repository holds besides the package" of `CONTRIBUTING.md`, and name `copilot`
  where "The kit's own copy of the kit" there lists what the root's `harnesses` adds to the default
* Change no definition of the orchestrator: no step runs in Copilot CLI

The repository is on `github.com`, so GitHub's cloud agent offers the wrappers there as custom agents, as `HARNESSES.md`
says. That is accepted.

The token of the sandbox is the developer's, in `agentrite/copilot-token` of the configuration directory, and is outside
the task.

## Beyond the request

1. Name `.junie/`, `.agents/` and `.github/` in the list of "This repository's own files" in "Adding a harness" of
   `CONTRIBUTING.md`, which stops at `.codex/`. It costs a few words. Without it the list stays incomplete, as units
   0137 and 0139 left it, while the table it points to is complete

## Log

- 2026-12-13T00:07:02Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on the human's request to add Copilot
  CLI to this repository, wrote the record. Made it a task, as 0113 and 0139 were for Codex and Antigravity CLI. Tried
  the change of `agentrite.json` and the refresh in a clone made for it: the refresh of 9.4.0 wrote the seven wrappers
  and changed no other tracked file, and `tests/repository-own-files.test.mjs` passed, 10 of 10, once the wrappers were
  committed, since it copies tracked files alone. Not tried: the whole suite, a build of the sandbox with `copilot` and
  a run of it there. The human has not decided BTR1. The status is `draft`
- 2026-12-13T00:07:15Z [human] approved the record. The status is `approved`
- 2026-12-13T00:09:03Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, began the work on `master`, and not
  on a branch of the task, as the human asked. BTR1 was not taken and stays out. The status is `in-progress`
- 2026-12-13T00:11:32Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, made the changes of the task in
  `fb9e8a3d`. `npm run kit -- refresh` wrote the seven wrappers of `.github/agents/`, and a second one there changed no
  file. No definition of the orchestrator changed, and no test was added, the task adding no logic. On `fb9e8a3d`,
  `npm test`, which holds the end-to-end tests, reported 3115 tests, 3111 passed, 4 skipped and 0 failed, and
  `npm run check-changes` exited 0. `./sandbox.sh --in-place --rebuild` built the image on the host, and in it
  `copilot --version` printed 1.0.125, `COPILOT_GITHUB_TOKEN` was set, and `api.github.com` and
  `api.individual.githubcopilot.com` answered. Not verified: a login with that token and a turn of `copilot` in a role.
  The status stays `in-progress`
- 2026-12-13T11:56:41Z [human] reviewed the changes of the task and accepted them
- 2026-12-13T11:56:43Z [human] set the unit to implemented by force on `master`, without the checks of the review. The
  status is `implemented`

## Amendments
