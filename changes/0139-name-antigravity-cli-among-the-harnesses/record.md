---
kind: task
status: implemented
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
- 2026-12-07T20:09:14Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, made the changes of the task in
  `109cfab` and rewrapped the edited bullet of `CONTRIBUTING.md` in `572a01c`. `npm run kit -- refresh` wrote the seven
  wrappers of `.agents/agents/`, and `npm run kit -- init` wrote `.agents/AGENTS.md`. No definition of the orchestrator
  changed. On `572a01c`, `npm test`, which holds the end-to-end tests, reported 2606 tests, 2569 passed, 37 skipped and
  0 failed, and `npm run check-changes` exited 0. No test was added, the task adding no logic. Not verified: a build of
  the sandbox with `agy` and a run of `agy` in it. Noticed and left as it is, being outside the task: the list of
  instruction files under "This repository's own files" in "Adding a harness" of `CONTRIBUTING.md` names neither
  `.junie/` nor `.agents/`. The status stays `in-progress`
- 2026-12-07T20:12:07Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `27c979db3fcee8df61264c38188bc7bdcdbac1fe` for merging as a full review. Returned no findings. The review is in
  `.reviews/0139-name-antigravity-cli-among-the-harnesses/review-2026-12-07T201143Z-openai-gpt-6.2-sol.md`. Did not
  verify a real sandbox build or an authenticated `agy` run.
- 2026-12-07T20:14:38Z [Junie, google/gemini-4-neon] as the reviewer, reviewed the unit at `27c979d` for merging as a
  full review. Returned no findings. The review is in
  `.reviews/0139-name-antigravity-cli-among-the-harnesses/review-2026-12-07T201410Z-google-gemini-4-neon.md`. Did not
  verify building the sandbox image with `agy` or running `agy` in it
- 2026-12-07T20:23:15Z [Junie, google/gemini-4-neon] as the reviewer, reviewed the unit at `2eab5bb` for merging as a
  full review. Returned no findings. The findings are in
  `.reviews/0139-name-antigravity-cli-among-the-harnesses/review-2026-12-07T202251Z-google-gemini-4-neon.md`. Did not
  verify building the sandbox image with `agy` or running `agy` in it
- 2026-12-07T20:36:22Z [Junie, google/gemini-4-neon] as the reviewer, reviewed the unit at `7e0322f` for merging as a
  full review. Returned no findings. The findings are in
  `.reviews/0139-name-antigravity-cli-among-the-harnesses/review-2026-12-07T203549Z-google-gemini-4-neon.md`. Did not
  verify building the sandbox image with `agy` or running `agy` in it
- 2026-12-07T20:37:10Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `7e0322f` into one. Returned no findings. Blocking findings: none. The merged review is
  `.reviews/0139-name-antigravity-cli-among-the-harnesses/merged-2026-12-07T203710Z-anthropic-claude-sonnet-5-5.md`, of
  the source reviews `review-2026-12-07T201143Z-openai-gpt-6.2-sol.md`,
  `review-2026-12-07T201410Z-google-gemini-4-neon.md`, `review-2026-12-07T202251Z-google-gemini-4-neon.md` and
  `review-2026-12-07T203549Z-google-gemini-4-neon.md`. Left out none
- 2026-12-07T20:55:03Z [human] set the unit to implemented, on the review at `7e0322f`. The status is `implemented`

## Amendments
