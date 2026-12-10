# 0151 The orchestrator names its unit in the terminal's title

## Context

Unit 0140 made `npx agentrite orchestrate` report the status of its run by OSC 7501, and the Herdr desktop app
(`herdr-app`) now lists such a run in its agents tab. The row shows the program, AgentRite, and its status, but not
which unit the run works on, so a human with several runs open cannot tell them apart without opening each pane.

The report of 0140 carries the unit as its `title` field, but the agents tab does not show it. As the reference of the
desktop app's mod interface reads, in the human's repository `agentrite-herdr` on 2026-12-10, the text an agent's row
shows after the program's name is the terminal's title, the one its program sets by the escape sequences OSC 0 and
OSC 2, and the fields `title` and `msg` of OSC 7501 are not among what the app gives a row. OpenCode, for one, sets
the terminal's title, and its row reads `OC | Unit 015...`.

## Requirements

- R1: When `npx agentrite orchestrate`, a run and a resume alike, writes a report of `working` by R3 of unit 0140, it
  writes directly before that report the escape sequence that sets the terminal's title, `ESC ] 2 ;`, then the title,
  then `ESC \`. It writes the sequence when, and only when, its standard output is a terminal, as for the reports of
  unit 0140, and on a pipe or a file it writes none
- R2: The title is the `title` of the reports of unit 0140: the name of the unit's directory, followed by `--` and the
  variant for a run on a variant's branch, as `0081-export--opus`
- R3: The title holds no control character: each one is written as the rule of R9 of unit 0140 writes it, as `\x1b`
- R4: The command writes no title on the reports of `done`, `blocked`, `error` and `clear`, and writes none when it
  exits, so it neither clears nor restores the title it set
- R5: `ORCHESTRATOR.md` gives, where it describes the reports of OSC 7501, the sequence of R1, when it is written, its
  title, and that a run leaves the title as it set it. The section "agentrite orchestrate" of `COMMANDS.md` says that
  the command sets the terminal's title to its unit, pointing to `ORCHESTRATOR.md`
- R6: Unit tests cover the sequence of R1 and the rule of R3 for its title. The end-to-end test of R11 of unit 0140
  finds the sequence of R1, with its title, directly before each report of `working` under a pseudo-terminal, and
  finds none when the standard output is a pipe

## Decisions

- **The terminal's title, and not a field of OSC 7501.** The desktop app shows a row's terminal title and none of the
  fields of the report, so only the title reaches the agents tab. Rejected: asking Herdr to show the report's `title`,
  which the kit cannot change and the human did not ask for
- **OSC 2, and not OSC 0.** OSC 2 sets the title alone, and OSC 0 sets the icon's name with it, which the run has no
  reason to change. Ghostty, on which the desktop app's terminals run, and xterm-compatible terminals know both
- **The same text as the report's `title` (R2).** It says the unit, and the variant that tells two runs of one unit
  apart, and starts with the number, which is what a truncated row keeps. One text for both keeps the pane and the
  report saying the same
- **Written with every report of `working` (R1), not once.** A step's harness writes its standard error straight to
  the terminal, as `ORCHESTRATOR.md` says, and could set a title of its own. Writing the title again as each step
  starts puts it back for the next step, and costs a few bytes per step
- **The title left as it is at the end (R4).** When the orchestrator ends, herdr-core removes its status and the row
  leaves the agents tab, as the amendment of unit 0140 records, so the title shows nowhere it matters. A shell that
  sets its title at each prompt, as zsh with oh-my-zsh does, replaces it at once. Restoring the title before the run
  is offered under "Beyond the request"
- **R3 although the directory's name is the kit's form.** The name comes from the checkout, which a run in the sandbox
  brings back from an agent's work, and the title is the one part of the sequence written as it is, not in base64.
  The rule of R9 of unit 0140 is already there to apply

## Non-goals

- No change to the reports of OSC 7501 of unit 0140, their fields or when they are written
- No title set by `npx agentrite run`, interactive or headless
- No title passed through tmux, which keeps the title of its own pane and does not pass it on to the terminal it runs
  in
- Nothing of the Herdr desktop mod of the human's plan, which is built in a repository of its own

## Beyond the request

1. The role of the step that runs in the title, after the unit, as `0081-export · reviewer`. Cost: the form of a second
   part of the title, its documentation and tests. Without it the row tells the
   runs apart by their units, and the step is seen in the pane, which shows the line before each step
2. The title the terminal had before the run restored when the command exits, by the title stack of xterm, `CSI 22;2 t`
   before the first title and `CSI 23;2 t` at every exit, a signal among them. Cost: two sequences on every path
   that ends the command, and tests of them, on terminals not all of which keep a stack. Without it the title stays the
   unit's until the shell sets another, which a shell that sets one at each prompt does at once
