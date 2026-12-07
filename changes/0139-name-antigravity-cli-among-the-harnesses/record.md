---
kind: task
status: in-progress
timestamp: 2026-12-07T17:20:55Z
---

# 0139 Name Antigravity CLI among this repository's harnesses

This repository's `agentrite.json` names the harnesses its sandbox holds. Unit 0137 adds `junie` to them, so that its
definition can run a reviewer in Junie. The human wants Antigravity CLI, `agy`, in the sandbox as well, so that it can
be used in this repository as the others are. The installed release takes `agy` as a harness.

The task is built on the default branch once unit 0137 is merged into it, since both change `harnesses` and the
table of `CONTRIBUTING.md`:

* Add `agy` to `harnesses` in `agentrite.json`, after `junie`
* Run `npm run kit -- refresh`, and `npm run kit -- init` with no argument for `.agents/AGENTS.md`, which `refresh`
  does not write, and commit the files they write: the wrappers of every role in `.agents/agents/` and
  `.agents/AGENTS.md`
* Add `.agents/` to the table "What the repository holds besides the package" of `CONTRIBUTING.md`, and name `agy`
  wherever "The kit's own copy of the kit" there lists the harnesses of the root's `agentrite.json`
* Change no definition of the orchestrator: no step runs in Antigravity CLI

Logging in to Antigravity CLI is the developer's, once per log directory, as "Logging in to Antigravity CLI" of
`SETUP.md` gives, and is outside the task.

## Log

- 2026-12-07T17:20:55Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, wrote the record, and left the status
  at `draft` for the human to approve
- 2026-12-07T17:22:51Z [human] approved the record. The status is `approved`
- 2026-12-07T17:24:02Z [Claude Code, anthropic/claude-opus-5-5] as the planner, found that the task needs no plan: it is
  the four changes the record describes in full, and they fit the tree at `1364d70`, which holds unit 0137. The root's
  `harnesses` ends with `junie`, the installed release 9.0.0 takes `agy` and writes `.agents/agents/` and
  `.agents/AGENTS.md` for it, `.agents/` does not exist yet and is neither ignored nor in the package's `files`, and the
  one list of the root's harnesses in "The kit's own copy of the kit" of `CONTRIBUTING.md` is the sentence that adds
  `codex` and `junie` after the template's two. The status stays `approved`
- 2026-12-07T17:24:34Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work. The status is
  `in-progress`

## Amendments
