---
kind: task
status: implemented
timestamp: 2026-12-13T13:34:33Z
---

# 0168 wrapWidth as a required key

`wrapWidth` is the one key of `agentrite.json` that may be left out, a missing key standing for 120. Unit 0134 added it
that way so that a project set up before it needed no change. That is an exception to the rule the settings file was
made with in unit 0045, and the human decided on 2026-12-13 to remove it: a key with a default when it is missing is an
implicit setting, and since a key the kit does not know is ignored, a misspelled key shows only as the missing one. A
file that holds `"wrapwidth": 100` is taken without a word today, and the width stays 120.

After the task `wrapWidth` is required as every other key is, and the kit holds no width of its own: the only 120 left
is the one the default file holds.

The task:

* A file that lacks `wrapWidth` is refused by every command that reads the whole file, as it refuses a file that lacks
  any other key: it names the file and the key, says that the key is missing and what it must hold, writes and changes
  nothing and exits 1. For this key the message also gives the line to add, `"wrapWidth": 120`
* `wrap`, and so the `pre-commit` hook, refuses such a file in the same way, with the same message, where it reads the
  file: in the directory it runs in when files are named, and at the top of the work tree when none is. It refuses
  whether or not there is a file to wrap, so the hook refuses every commit of such a project until the key is there
* `wrap` and the hook refuse in the same places where there is no `agentrite.json` at all, as every command that reads
  the file does in a project that has none: the message names `npx agentrite config` as the command that writes one,
  nothing is written and the status is 1
* `wrap` and the hook keep judging `wrapWidth` alone. A file at fault in another key does not stop them, as before
* What a valid value is does not change: a whole number of 100 or more. `init` and `config` keep writing `120`, and the
  default file stays as it is
* `refresh` still never writes `agentrite.json`. A file that lacks the key is no longer left as it is with the width
  120: `refresh` refuses it, as it refuses any file that is not valid
* The entries that `log`, `approve`, `cancel` and `complete` write are wrapped at the `wrapWidth` the file holds. These
  commands read the whole file, so none of them writes an entry in a project whose file lacks the key
* This repository's own `agentrite.json`, which lacks the key, gets `"wrapWidth": 120` as its last key
* The documents say so, in the parts unit 0134 wrote and wherever else a missing key or a missing file stands for 120:
    * `SETUP.md`, "The project's settings": all ten keys are required, and what it says of `wrapWidth` loses the
      missing key that stands for 120 and the project that needs no change
    * `SETUP.md`, "Updating a project to a newer kit": a part as the ones for `orchestrator` and `bell`, that a project
      whose file lacks `wrapWidth` adds it before any command that reads the file runs again and before its next
      commit, with the line to add and where it goes
    * `COMMANDS.md`: "The width" of `agentrite wrap` gives no width for a file without the key or a directory without
      the file, and says what is refused. What `agentrite refresh` says of a file that lacks `wrapWidth` is that it is
      refused
    * `AGENTS.md`, "Line limit": this repository sets `wrapWidth` to 120, where the text says it keeps the default.
      The file is in scope of "The length of the kit's instructions", so the change is checked against unit 0134,
      whose commit `02ea3324` wrote the text, and the record names it
    * `CONTRACTS.md`: no entry rests on the default, C30 naming no width. It changes only where a line it cites moves
    * `README.md`, `WORKFLOWS.md`, `SANDBOX.md`, `ORCHESTRATOR.md` and `HARNESSES.md` say nothing of the key or its
      default and do not change
* The tests cover: a file that lacks the key, refused by the reader of the whole file and by the reader `wrap` uses,
  with the line to add in the message. `wrap` with files named and with none, and the hook, in a project whose file
  lacks the key and in one with no file. `refresh` refusing a file that lacks the key, in place of the test that it
  leaves such a file as it is. That `init` and `config` write `120` is tested already

Decided in writing the record:

* **It is a task.** The request says what is true afterwards, and what it left open is settled below by the rule
  `SETUP.md` already states: no command takes a missing file for the default file, or a missing key for its default
  value. The task adds no command, option, key or form
* **A project set up before the task adds the key at the update.** Until it does, every command that reads the file
  and every commit is refused, with a message that gives the line. That breaks such a project, so the release that
  ships the task is a major one. Unit 0166 makes `extensions` required by the same rule and is meant for the same
  release. Neither depends on the other: this task is written against the nine keys and `wrapWidth`, and whichever of
  the two is built second gives its message for a missing key the form the first gave its own
* **Where there is no `agentrite.json`, `wrap` refuses, and nothing of the kit needs a width there.** Today it wraps at
  120. The commands that wrap a record's entry read the whole file and refuse without one already, a start of
  `./sandbox.sh` reads no width, and the sandbox has no `wrap` hook, so `wrap` is the only command the question
  touches. Keeping 120 there was rejected: it is the implicit setting the task removes, at one remove. It is also
  wrong today in a project that set another width: `wrap` with files named, run from a subdirectory, finds no file
  there and breaks the lines at 120, and since the command joins no lines the breaks stay. What the refusal costs:
  `wrap` with files named is run from the project's root, as the kit's other commands are. The hook loses nothing: it
  runs at the top of the work tree and already refuses where
  the kit is not installed there. BTR2 is the alternative for the subdirectory
* **`wrap` refuses also with nothing to wrap.** A command that reads the file refuses one that is not valid whatever it
  would have used of it, and a project that lacks the key learns so at its first commit and not at its first commit of
  Markdown
* **The message gives the line to add for this key, and not for the other nine.** A project meets the missing key only
  at the update, where the line is all it needs. The other keys were required from the release that added them, and
  their messages stay as they are

## Beyond the request

1. `refresh` adds `"wrapWidth": 120` to a file that lacks it. It costs the first command besides `init` and `config`
   that writes `agentrite.json`, a rule for where the line goes in a file edited by hand, and the question of why it
   adds this key and no other. Without it, a developer adds the one line the message gives
2. `wrap` with files named finds `agentrite.json` in the nearest directory above the one it runs in. It costs a rule of
   lookup that no other command of the kit has. Without it, `wrap` run from a subdirectory is refused with a message
   that names `npx agentrite config`, which is the wrong remedy there, and the developer runs it from the root

## Log

- 2026-12-13T13:35:12Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, on `master`, wrote the record of the
  task on the human's request to make `wrapWidth` a required key of `agentrite.json`. Read the decisions of unit 0045 on
  implicit settings, the parts of unit 0134 on the width and its default, R1 and the decision on the key of unit 0166,
  the readers of the file, and every place of `SETUP.md`, `COMMANDS.md`, `CONTRACTS.md` and `AGENTS.md` that names the
  key. Made it a task and not a feature: the request says what is true afterwards, the task adds no command, option, key
  or form, and the cases it left open are settled in the record by the rule `SETUP.md` already states, that no command
  takes a missing file for the default file or a missing key for its default value. The specifier's choices, which the
  human has not decided: `wrap` and the hook refuse where there is no `agentrite.json`, in place of wrapping at 120,
  they refuse also with nothing to wrap, and only the message for this key gives the line to add. No entry of
  `CONTRACTS.md` rests on the default. The human has not decided BTR1 and BTR2. The status is `draft`
- 2026-12-13T13:40:08Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, recorded two decisions of the human,
  both as the record has them: `wrap` and the hook refuse where there is no `agentrite.json`, and they refuse a file
  that lacks the key also when there is nothing to wrap, so every commit is refused until the key is added. The human
  has not decided BTR1 and BTR2. The status is `draft`
- 2026-12-13T14:07:01Z [human] approved the record. The status is `approved`
- 2026-12-13T19:40:18Z [GitHub Copilot CLI, anthropic/claude-sonnet-5] as the implementer, began the work. The status is
  `in-progress`
- 2026-12-13T19:42:16Z [GitHub Copilot CLI, anthropic/claude-sonnet-5] as the implementer, made `wrapWidth` the last
  entry of `KEYS` in `scripts/agentrite-settings.mjs`, so every command that reads the whole file refuses a file that
  lacks it, with a line that gives the sentence to add, "wrapWidth": 120, for this key alone. Removed
  `DEFAULT_WRAP_WIDTH` and the early return of `parseWrapWidth` that used it, added `NO_SETTINGS_FILE_MESSAGE` so
  `wrap`'s `widthIn` throws the same message `readSettings` does for a project with no `agentrite.json`, in place of
  defaulting to 120. Updated `tests/agentrite-settings.test.mjs`, `tests/agentrite-wrap-command.test.mjs` (its
  `repository` fixture now writes a default `agentrite.json`), `tests/agentrite-refresh.test.mjs` (R23 now expects
  refusal) and `tests/pre-commit-hook.test.mjs` (two new tests, for a file that lacks the key and for no file at all,
  each with a commit that has a file to wrap and one that has none). Added "wrapWidth": 120 as the last key of this
  repository's own `agentrite.json`. Updated `SETUP.md`, `COMMANDS.md` and `AGENTS.md` as the record's task describes,
  checking `AGENTS.md` against unit 0134's commit `02ea3324`, which wrote the text changed. `npm
  test` passes, 3218 of 3222, 4 skipped, at `88324070baa3d6b8f61dc8c4ae5c0eecc3fb2474`, and `npm run
  check-changes` exits 0
- 2026-12-13T19:52:39Z [Claude Code, anthropic/claude-opus-5-5] as the reviewer, reviewed the unit at `910dd333` as a
  full review. Returned `S1`, `S2`, `S3`, `C1`, `C2` and `C3`. Blocking findings: `S1`, `S2`, `C1`. The findings are in
  `.reviews/0168-wrapwidth-as-a-required-key/review-2026-12-13T195239Z-anthropic-claude-opus-5-5.md`. Could not verify
  which model implemented the unit
- 2026-12-13T20:00:12Z [GitHub Copilot CLI, anthropic/claude-sonnet-5] as the implementer, applied S1, S2, S3 and C1 and
  C2, the findings agreed with, from the review at `910dd333`. Re-added to COMMANDS.md the sentence that refresh refuses
  a file that lacks wrapWidth, which S1 found missing (S1). Added a run of wrap with no file named to the missing-key
  test, alongside the one with a file named (S2). Dropped the trailing period from the line wrapWidth's message gives to
  add, so it is valid JSON copied as is, and updated the four tests that asserted it (S3). Made WRAP_WIDTH_KEY call
  keyNamed('wrapWidth') in place of repeating its lookup (C1), and checkKey read a key's whenMissing field generically
  in place of checking the key's name (C2). C3, on the timestamp of the began-the-work entry, needed no change, as the
  review itself says. npm test passes, 3222 tests, 3218 pass and 4 skipped, and npm run check-changes exits 0
- 2026-12-13T20:03:05Z [Claude Code, anthropic/claude-opus-5-5] as the reviewer, reviewed the unit at `a93d5cad` as a
  delta review from `910dd333`. Returned `C3` and `C4`. Blocking findings: none. The findings are in
  `.reviews/0168-wrapwidth-as-a-required-key/review-2026-12-13T200305Z-anthropic-claude-opus-5-5.md`. Could not verify
  which model implemented the unit
- 2026-12-13T20:09:25Z [human] set the unit to implemented, on the review at `a93d5cad`. The status is `implemented`

## Amendments
