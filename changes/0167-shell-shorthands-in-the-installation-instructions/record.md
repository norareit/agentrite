---
kind: task
status: implemented
timestamp: 2026-12-13T12:47:38Z
---

# 0167 Shell shorthands in the installation instructions

A developer types `npx agentrite ...` and `./sandbox.sh <unit> npx agentrite orchestrate <unit> ...` many times a day.
`SETUP.md` gets a short optional part with two shorthands that a developer may add to the configuration of their own
shell. No code of the kit changes, and no instruction file.

The task:

* `SETUP.md` gets a subsection of "Installing it into a project", marked as optional, that says to add these two lines
  to `~/.zshrc` or `~/.bashrc`:

  ```sh
  alias agrt='npx --no-install agentrite'
  orch() { ./sandbox.sh "$1" npx agentrite orchestrate "$@" --skip-permissions; }
  ```

* It says in a sentence or two what `agrt units --open`, `orch 0029` and `orch 0029 --resume` do
* Nothing else changes: no other document and no instruction file mentions the shorthands

One step of the task changes no committed file: once the text is in `SETUP.md`, the two shorthands are put in the shell
configuration of each of the human's own machines, as `SETUP.md` gives them, by the human or by an agent in a session on
the host. A unit run in the sandbox cannot reach that configuration, so the step is not one of a run there. The record
logs that it is done, or that it is left to the human.

Decided in writing the record:

* The alias is named `agrt`, on the human's decision: `agentrite` is too long to type many times a day, and `agr` is
  taken by two plugins of Oh My Zsh, `aws`, where it prints the region, and `ubuntu`, where it removes a package. A
  developer who wants another name changes it in their own configuration
* The function is named `orch`. `orchestrate` saves little typing, and a shorter name as `ao` says nothing to who reads
  it in a history. A developer who wants another name changes it in their own configuration
* `--skip-permissions` is in the function and not left to the caller. The function always runs in the sandbox, where
  `COMMANDS.md` says the option belongs, every form of the command in `SANDBOX.md`, `ORCHESTRATOR.md` and `WORKFLOWS.md`
  that runs in the sandbox has it, and without it a headless step stops with nobody to ask. A caller who wants a run
  without it types the full command
* The option is written `--no-install`. npm 11 takes it and refuses the download with it, as tried in a directory
  without the kit. `--no` is the same option under its newer name

## Beyond the request

1. A third shorthand for a run of a variant, as `orchv 0029 opus` for
   `./sandbox.sh 0029 --variant opus npx agentrite orchestrate 0029 --skip-permissions`. It costs a function and a
   paragraph. Without it, a run of a variant is typed in full, as it is now
2. The same shorthands for fish, whose functions are written otherwise. It costs a second block of text to keep. Without
   it, a developer on fish writes them from the text for zsh and bash
3. A check in `orch` that a unit was given, with a line of usage. It costs a longer function to copy. Without it, `orch`
   alone passes an empty unit to `./sandbox.sh`. What the wrapper answers to one was not tried

## Log

- 2026-12-13T12:47:54Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, wrote the record of the task on the
  human's request for shorthands of the shell in the installation instructions. Read the forms of the command in
  `SANDBOX.md`, `ORCHESTRATOR.md`, `WORKFLOWS.md` and `COMMANDS.md`, and tried `npx --no-install agentrite` in a
  directory without the kit and in this repository. Made it a task, since it adds one optional part to `SETUP.md` and a
  sentence to `CONTRIBUTING.md`, and settled the name of the function, `--skip-permissions` in it and the spelling of
  `--no-install` in the record. The human has not decided BTR1 to BTR3. The status is `draft`
- 2026-12-13T13:15:30Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, named the alias `agr` in the place of
  `agentrite`, on the human's decision that `agentrite` is too long to type, and worded the line on a global install to
  fit. Nothing else of the record changed. The status is `draft`
- 2026-12-13T13:16:09Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, named the alias `agrt` in the place
  of `agr`, on the human's decision, since `agr` is a function of the plugin `aws` of Oh My Zsh and an alias of its
  plugin `ubuntu`. No plugin of Oh My Zsh on this machine defines `agrt`. The status is `draft`
- 2026-12-13T13:16:28Z [human] approved the record. The status is `approved`
- 2026-12-13T18:20:29Z [Claude Code, anthropic/claude-opus-5-5] as the planner, found that the task needs no plan: it is
  one subsection of "Installing it into a project" in `SETUP.md` and one sentence in "npm run kit" of `CONTRIBUTING.md`,
  and the record describes both in full. Both fit the tree: `npx --no-install agentrite` ran the command in this
  repository and ended with an error of npm in a directory without the kit, and the forms `orch` stands for are those of
  `SANDBOX.md` and `ORCHESTRATOR.md`. The shell configuration of the machines of the human is out of reach of a run in
  the sandbox, so the implementer logs that step as left to the human. The status stays `approved`
- 2026-12-13T18:20:56Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work. The status is
  `in-progress`
- 2026-12-13T18:22:39Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, added "Shell shorthands
  (optional)" to `SETUP.md` and the sentence to "npm run kit" of `CONTRIBUTING.md`. On `4dba7506`, `npm test` reported
  3217 tests, 3179 passed, 0 failed and 38 skipped, and `npm run check-changes` reported nothing. No code changed, so no
  test was added. The two lines of the text were tried in bash against a stand-in `sandbox.sh`: `orch 0029`,
  `orch 0029 --resume` and `orch 0029 --prompt "two words"` passed the arguments the record gives, and in a directory
  without the kit `npx --no-install agentrite` ended with an error of npm. They were not tried in zsh, which is not
  installed here
- 2026-12-13T18:22:39Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, left to the human the step of
  putting the two shorthands in the shell configuration of each of their own machines, which a run in the sandbox cannot
  reach
- 2026-12-13T18:26:27Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at `6cf1b71d` for merging as
  a full review. Returned `C1`. The findings are in
  `.reviews/0167-shell-shorthands-in-the-installation-instructions/review-2026-12-13T182458Z-openai-gpt-6.3-astra.md`.
  Did not verify the examples in zsh or run a real sandbox, since zsh and Docker were unavailable.
- 2026-12-13T18:26:54Z [Junie, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `6cf1b71d` for merging in full.
  Returned `S1`. The findings are in
  `.reviews/0167-shell-shorthands-in-the-installation-instructions/review-2026-12-13T182641Z-openai-gpt-6.2-sol.md`. The
  suite and change check passed. Did not verify zsh or run an actual sandbox orchestration.
- 2026-12-13T18:27:17Z [Antigravity CLI, google/gemini-4-neon-high] as the reviewer, reviewed the unit at `6cf1b71d` for
  merging as a full review. Returned no findings. The findings are in
  `.reviews/0167-shell-shorthands-in-the-installation-instructions/review-2026-12-13T182700Z-google-gemini-4-neon-high.md`.
  Did not verify the two shorthands in zsh (not installed here), the 38 skipped tests (36 needing Docker and 2 skipped
  Junie pre-release tests), or adding the shorthands to the human's host shell configurations
- 2026-12-13T18:28:09Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at `6cf1b71d` for
  merging, as a full review. Returned `C1`. The findings are in
  `.reviews/0167-shell-shorthands-in-the-installation-instructions/review-2026-12-13T182742Z-anthropic-claude-fable-5-2.md`.
  Did not verify the two shorthands in zsh, `orch` against the real `./sandbox.sh`, or on a host the behavior of the
  harness that `C1` rests on
- 2026-12-13T18:28:41Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `6cf1b71d` into one. Returned `C1` and `C2`. Blocking findings: none. The merged review is
  `.reviews/0167-shell-shorthands-in-the-installation-instructions/merged-2026-12-13T182841Z-anthropic-claude-sonnet-5-5.md`,
  of the source reviews `review-2026-12-13T182458Z-openai-gpt-6.3-astra.md`,
  `review-2026-12-13T182641Z-openai-gpt-6.2-sol.md`, `review-2026-12-13T182700Z-google-gemini-4-neon-high.md` and
  `review-2026-12-13T182742Z-anthropic-claude-fable-5-2.md`. Left out none
- 2026-12-13T18:30:46Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, applied `C1`, accepted by the
  definition of the orchestrator: the text of `SETUP.md` on `agrt` now says that the error of npm comes where npx has no
  copy of the kit, and that it may run a cached or globally installed one. The record says without that condition that
  the command ends with an error in a directory without the kit, which does not hold: with npm 11.21.3 in an empty
  directory, `npx --no-install agentrite units --open` was refused with an empty cache, and ran the kit once the cache
  held it, and also with the kit installed globally. The alias is unchanged. On `4231a039`, `npm test` reported 3217
  tests, 3179 passed, 0 failed and 38 skipped, and `npm run check-changes` reported nothing
- 2026-12-13T18:30:46Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, proposed to decline `C2`: the
  approved record has the text say that agents do not read the shorthands, so another wording departs from what the
  human approved, and documents and instructions keep the full command either way. The finding agrees with what the Bash
  tool of Claude Code says of itself, that it loads the aliases and functions of the profile of the user, which was not
  tried on a host. Should the human decide it `to be fixed`, the sentence could read that git hooks, scripts and the
  sandbox do not have the shorthands, and that an agent on the host may or may not
- 2026-12-13T18:47:04Z [human] decided the proposed decline of `C2`: to be fixed
- 2026-12-13T18:47:04Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, cut the task down on the human's
  decision that the unit only gives the instructions to install the shorthands in `SETUP.md`, and that nothing else in
  the kit mentions them. The explanations around the two lines and the sentence in `CONTRIBUTING.md` left the task, and
  with them the sentences that `C1` and `C2` are on
- 2026-12-13T18:48:40Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, applied the decision on `C2`:
  `SETUP.md` holds only the two lines and what they do, which also removes the text `C1` was applied to, and
  `CONTRIBUTING.md` is as on `master`. On `98f0d930`, on the host, `npm test` reported 3217 tests, 3213 passed, 0 failed
  and 4 skipped, and `npm run check-changes` reported nothing. `orch 0029` and
  `orch 0029 --resume --prompt "two words"`, against a stand-in `sandbox.sh`, passed the expected arguments in zsh and
  in bash
- 2026-12-13T18:53:49Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, squashed the commits of the branch
  into two at the human's request, so the commits the entries above name are no longer in the history. The files are
  those of `98f0d930`, but for this record
- 2026-12-13T18:54:28Z [human] set the unit to implemented by force on
  `task-0167-shell-shorthands-in-the-installation-instructions`, without the checks of the review. The status is
  `implemented`

## Amendments
