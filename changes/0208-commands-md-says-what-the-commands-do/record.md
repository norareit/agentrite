---
kind: task
status: implemented
timestamp: 2026-12-22T12:40:46Z
---

# 0208 COMMANDS.md says what the commands do

Correct `COMMANDS.md` in twelve places where it says something else than the command does, or leaves out part of it. An
audit of the repository against its own rules found the places, and each was checked against the tree at `003321d3`,
and the section of `sandbox.sh` again at `70f825ed`, after unit 0211 changed it. In each the code does what is intended,
so only the document changes.

## What will be true

Each item names the section of `COMMANDS.md` it is about, and says what that section states once the task is done.

**`sandbox.sh`**

1. The table of environment variables has a row for `XDG_CONFIG_HOME`, as it has since unit 0211: the directory in which
   the token files of Claude Code, Junie and Copilot CLI, `agentrite/claude-token`, `agentrite/junie-token` and
   `agentrite/copilot-token`, are read, in place of `~/.config`. It says nothing of OpenCode's configuration, which is
   read under `~/.config` whatever the variable holds
2. What is the kit's to set, and what a project's `sandbox/compose.project.yml` is refused for setting, includes
   `HARNESS_INSTALLS`, beside `HARNESS_PACKAGES`, `HARNESS_RECORD`, `HARNESS_DIRECTORIES` and `KIT_ALLOWLIST`
3. In a project whose `harnesses` names `agy`, a `sandbox/compose.project.yml` that gives `AGY_VERSION` is refused
   whatever the value, an exact version too, since Antigravity CLI is always installed at its latest release. Both
   places that tell of a refused version say so or cover it: the paragraph on what is refused before anything is built,
   and the list of what exits with `1`
4. What a start reads of the host for Claude Code, Junie and Copilot CLI is described, beside what it reads for
   OpenCode. Every form but `--connect` reads it, before it asks the host's harnesses, Docker or npm anything:
   * With `claude` in `harnesses`, `cleanupPeriodDays` of the host's `~/.claude/settings.json`, and nothing else of that
     file. Without the file or the key the start goes on. It refuses, with `1` and starting nothing, a file that cannot
     be read or is not a JSON object, and a value that is not a whole number of 1 or more
   * With `claude` in `harnesses`, whether `~/.claude/statusline-command.sh` is a file that can be read. When it is,
     Claude Code in the sandbox is given it as its status line, and when it is not, the start goes on and gives none, so
     a status line set inside the sandbox stays. The
     start refuses nothing of it
   * With `claude`, `junie` or `copilot` in `harnesses`, that harness's token file, in the directory of item 1. When
     the file is missing or holds only white space, the start goes on, and for Junie and Copilot CLI it says on
     standard error that the harness will not be logged in. For Claude Code it says nothing, and Claude Code uses the
     login it saved or asks for `/login`. It refuses, with `1` and starting nothing, a file that cannot be read, one
     with a token that the
     file's group or others may read, and a token with a tab or a line break inside it. The message names the file and
     never the token
   * The list of what exits with `1` names the two kinds of file at fault, the settings and a token file, beside the
     host's OpenCode configuration

**`agentrite approve`**

5. The refusals that exit with `1` include a `record.md` whose `kind` is not `feature`, `bug` or `task`, as the lists of
   `log`, `cancel` and `complete` do

**`agentrite complete`**

6. In the ordered list of refusals, the one of a lock that is not free after 60 seconds stands directly after the one of
   `changes/` holding no directory for the unit or more than one, and directly before the one of a `record.md` that is
   missing or at fault. Its text stays, and the other refusals keep their order

**`agentrite log` and `agentrite cancel`**

7. Each of the two sections says that a value that opens with `-` is given joined to its option, as
   `--text="-1 is the limit"` for `log` and `--reason="<text>"` for `cancel`, and that given as an argument of its own
   it counts as left out, so that the command prints what is wrong and its usage and exits `2`. It holds for `--author`,
   `--role`, `--text` and `--message` of `log`, and for `--reason` and `--by` of `cancel`
8. The refusals of `log` that exit with `1` include, with `--message`, a `record.md` that has a merge conflict in the
   index, which can be there with no merge, cherry-pick, revert or rebase under way, as after `git stash pop`

**`agentrite refresh`**

9. `.agentrite/instructions.md` is written whatever a regular file at its path holds. Something other than a regular
   file there, such as a directory or a symbolic link, is left and named on standard error, the other files are still
   refreshed, and the command exits `1`, as the section says of `.reviews/.gitignore`. The section no longer says that
   the list is written whatever is at its path

**`agentrite roles`**

10. The command exits `2` for an argument other than `--json`, and for `--json` given more than once

**`agentrite run`**

11. What the harness is given includes `--share-anonymous-statistics=false` for Junie, in a session and in a headless
    run, before the role and the other options. The sentence on what a harness gets with no `--` or nothing after it,
    which ends in "and nothing else", allows for the options the kit gives every run of a harness

**`agentrite orchestrate`**

12. After a session that is not of the form of one, the next step of the same role, harness and model starts a session
    of its own. The section no longer gives the role and the harness alone, since a step of the role on that harness
    with another model may continue the session of its own model

## How it is checked

* Besides this unit's directory, the unit changes `COMMANDS.md` alone
* Each item is compared with the code that does it, and no statement of `COMMANDS.md` that is true today is removed or
  changed in meaning
* `npm test` and `npm run check-changes` pass. No test is added, since no logic is

## Decisions

* The code stays as it is in each of the twelve. Item 7 documents the refusal and does not lift it: a word that opens
  with `-` after an option is taken for the next option, which catches a value that was forgotten, and the joined form
  gives every value
* The wording and the place within a section are the implementer's, but for the order of item 6
* What a start reads of the host is described in `COMMANDS.md` although `SANDBOX.md` and `HARNESSES.md` tell of the
  files too, since a reader of `COMMANDS.md` asks what the command takes, does and exits with
* Item 4 holds for a host with `HOME` set. With `HOME` unset and the XDG variables given, a start goes on and reads
  nothing of the host's home or of the token files. `COMMANDS.md` does not describe that case, which is a limitation:
  no developer's shell is without `HOME`
* Item 3 holds for every value a developer writes. A version equal to the text the wrapper itself puts in place of a
  version that is not given counts as not given, for every harness. `COMMANDS.md` does not say so, which is a
  limitation: nobody writes that text

## Beyond the request

Found while the twelve were checked, and left out unless the human takes them. Each changes `COMMANDS.md` alone.

1. The section of `run` says that the prompt gets a `--` in front of it but for Antigravity CLI and Copilot CLI. Junie's
   prompt is joined to its option too, `--prompt=<prompt>` in a session and `--task=<prompt>` headless, and the words
   that make a run headless, `--print` for Claude Code, `exec` for Codex and `run` for OpenCode, are not named. It costs
   a sentence or two. Without it, a reader who wants the exact command line of these harnesses is told wrongly for Junie
   and not in full for the others
2. The rule of item 7 holds for every option with a value of `run` and `orchestrate` as well, and is stated for
   `run --prompt` alone. It costs a sentence in each section. Without it, the command says
   that the option was given no value, and the developer has to guess the joined form
3. The rule of item 9 holds for the wrappers and `sandbox.sh` too, and is not stated for them. It costs a few words.
   Without it, the command still names the path it left

## Log

- 2026-12-22T12:40:46Z [Claude Code, anthropic/claude-opus-5-6] as the specifier, drafted the task after an audit of the
  repository against its own rules, with the twelve places each confirmed in the tree. The status is `draft`
- 2026-12-28T14:15:42Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `record.md` in full at
  `9501be2c`. Findings `F1`, `F2`, `F3`, `F4` and `F5` are in
  `.reviews/0208-commands-md-says-what-the-commands-do/spec-review-2026-12-28T141514Z-openai-gpt-6.3-astra.md`
- 2026-12-28T14:21:50Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, revised the record on the spec review
  at `9501be2c`, by the human's decision on each finding. `F1`, `F2` and `F3` are fixed: items 1 and 4 cover the token
  file of Claude Code, item 2 no longer calls `KIT_ALLOWLIST` a build argument, and item 4 tells of the status line
  script. `F4` and `F5` are recorded as limitations among the decisions. The status is `draft`
- 2026-12-28T14:23:21Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `record.md` as a delta from
  `9501be2c` at `a71b783b`. Findings `F6` and `F7` are in
  `.reviews/0208-commands-md-says-what-the-commands-do/spec-review-2026-12-28T142256Z-openai-gpt-6.3-astra.md`
- 2026-12-28T14:23:58Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, revised the record on the delta spec
  review at `a71b783b`, the human having asked for its findings to be settled. `F6` and `F7` are fixed in item 4:
  without a token file Claude Code uses its saved login or asks for `/login`, and without the host's script a status
  line set inside the sandbox stays. The status is `draft`
- 2026-12-28T14:24:17Z [human] approved the record. The status is `approved`
- 2026-12-28T15:21:20Z [Claude Code, anthropic/claude-opus-5-6] as the planner, found that the task needs no plan: it is
  twelve independent corrections of `COMMANDS.md` alone, and the record gives the section and the content of each, with
  the checks. All twelve fit the tree at `78408670`: they were compared with the code, and the refusals of items 7, 9
  and 10 were seen by running the commands. The row of item 1 is in the table already and does not yet name the three
  token files. The status is `approved`
- 2026-12-28T15:21:33Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, began the work. The status is
  `in-progress`
- 2026-12-28T15:24:13Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, made the twelve corrections in
  `COMMANDS.md` at `dc93b49d`, and reflowed the paragraphs they touch with `npx agentrite wrap`. Each was compared with
  the code, and the refusals of items 7 and 10 were also seen by running the commands. At `dc93b49d`, `npm test`
  reported 3615 tests, 3573 passed, 0 failed and 42 skipped, and `npm run check-changes` exited 0. No test was added
- 2026-12-28T15:26:12Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at
  `c7a54970c83075be2991542f1252936c14c26700` for merging in full. Returned `C1`. The findings are in
  `.reviews/0208-commands-md-says-what-the-commands-do/review-2026-12-28T152552Z-openai-gpt-6.3-astra.md`. Did not run
  Docker or verify a live Claude Code login.
- 2026-12-28T15:26:21Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `c7a54970c830` for merging
  as a full review. Returned `C1`. The findings are in
  `.reviews/0208-commands-md-says-what-the-commands-do/review-2026-12-28T152601Z-openai-gpt-6.2-sol.md`. Did not verify
  live Docker or Claude Code behavior.
- 2026-12-28T15:26:44Z [Claude Code, anthropic/claude-sonnet-5-6] as the review-merger, merged the reviews of the unit
  at `c7a54970c83075be2991542f1252936c14c26700` into one. Returned `C1` and `C2`. Blocking findings: none. The merged
  review is
  `.reviews/0208-commands-md-says-what-the-commands-do/merged-2026-12-28T152644Z-anthropic-claude-sonnet-5-6.md`, of the
  source reviews `review-2026-12-28T152552Z-openai-gpt-6.3-astra.md` and
  `review-2026-12-28T152601Z-openai-gpt-6.2-sol.md`. None was left out
- 2026-12-28T15:28:04Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, `C1` and `C2` of the merged
  review, neither of them blocking, are accepted by the definition of the orchestrator and fixed in `COMMANDS.md` at
  `d4f0f053`: the refusal of `AGY_VERSION` has a sentence of its own, and the bullet of item 4 says that the host's
  `settings.json` is read and parsed whole and that only `cleanupPeriodDays` of it is given to the sandbox, which is
  what item 4 means by nothing else of the file. Both are settled in documentation alone, so there is no regression run.
  At `d4f0f053`, `npm test` reported 3615 tests, 3573 passed, 0 failed and 42 skipped, and `npm run check-changes`
  exited 0
- 2026-12-28T15:29:50Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at
  `0d9d3e1b0169b5555d405dd204a4f6787fcfb672` for merging as a delta review from
  `c7a54970c83075be2991542f1252936c14c26700`. Returned no findings. The review is in
  `.reviews/0208-commands-md-says-what-the-commands-do/review-2026-12-28T152855Z-openai-gpt-6.3-astra.md`. Did not run
  Docker or live harnesses.
- 2026-12-28T15:30:03Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `0d9d3e1b016b` for merging
  as a delta review from `c7a54970c83075be2991542f1252936c14c26700`. Returned no findings. The review is in
  `.reviews/0208-commands-md-says-what-the-commands-do/review-2026-12-28T152907Z-openai-gpt-6.2-sol.md`. Did not verify
  live Docker or Claude Code behavior.
- 2026-12-28T15:30:18Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `0d9d3e1b0169b5555d405dd204a4f6787fcfb672` for merging as a delta review from
  `c7a54970c83075be2991542f1252936c14c26700`. Returned no findings. The review is in
  `.reviews/0208-commands-md-says-what-the-commands-do/review-2026-12-28T152907Z-openai-gpt-6.2-sol.md`. Did not verify
  live Docker or Claude Code behavior. This corrects the mistyped commit in my preceding entry; both entries name the
  same source review file.
- 2026-12-28T15:30:36Z [Claude Code, anthropic/claude-sonnet-5-6] as the review-merger, merged the reviews of the unit
  at `0d9d3e1b0169b5555d405dd204a4f6787fcfb672` into one. Returned no findings, `C1` and `C2` being corrected. Blocking
  findings: none. The merged review is
  `.reviews/0208-commands-md-says-what-the-commands-do/merged-2026-12-28T153036Z-anthropic-claude-sonnet-5-6.md`, of the
  source reviews `review-2026-12-28T152855Z-openai-gpt-6.3-astra.md` and
  `review-2026-12-28T152907Z-openai-gpt-6.2-sol.md`. None was left out
- 2026-12-28T15:31:22Z [human] set the unit to implemented, on the review at `0d9d3e1b0169b5555d405dd204a4f6787fcfb672`.
  The status is `implemented`
