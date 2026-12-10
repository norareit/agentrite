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
- R2: The title is the `title` of the reports of unit 0140, the name of the unit's directory followed by `--` and the
  variant for a run on a variant's branch, then ` · ` and the `role` of the step whose report of `working` it comes
  before, as `0081-export--opus · reviewer`. In a group, whose steps run at once, it is the role of the step that
  started last
- R3: The title holds no control character: each one is written as the rule of R9 of unit 0140 writes it, as `\x1b`
- R4: The command writes no title on the reports of `done`, `blocked`, `error` and `clear`
- R5: `ORCHESTRATOR.md` gives, where it describes the reports of OSC 7501, the sequence of R1, when it is written and
  its title, and the sequences of R8 and when each is written. The section "agentrite orchestrate" of `COMMANDS.md` says
  that the command sets the terminal's title to its unit and step and restores it, pointing to `ORCHESTRATOR.md`
- R6: Unit tests cover the sequence of R1, the form of the title of R2 and the rule of R3 for it. The end-to-end test
  of R11 of unit 0140 finds, under a pseudo-terminal, the sequence of R1 with its title directly before each report of
  `working`, `CSI 22;2 t` before the first of them and `CSI 23;2 t` as the last bytes the command writes, for a run
  that ends with 0 and one that stops. It finds none of them when the standard output is a pipe
- R7: The title names the role of the step that runs, by R2 (was BTR1)
- R8: The command saves the terminal's title before it sets one and restores it when it exits, by the title stack of
  xterm. It writes `CSI 22;2 t` directly before the first sequence of R1 of the run, and `CSI 23;2 t` when it ends
  after it wrote that: after the end report on an exit with 0 or 3, before it exits with any other status, and on
  `SIGINT`, `SIGTERM` or `SIGHUP` after the report of `clear` and before it passes the signal on. A run that wrote no
  `CSI 22;2 t`, as one the command refuses or one on a pipe, writes no `CSI 23;2 t` (was BTR2)

## Decisions

- **The terminal's title, and not a field of OSC 7501.** The desktop app shows a row's terminal title and none of the
  fields of the report, so only the title reaches the agents tab. Rejected: asking Herdr to show the report's `title`,
  which the kit cannot change and the human did not ask for
- **OSC 2, and not OSC 0.** OSC 2 sets the title alone, and OSC 0 sets the icon's name with it, which the run has no
  reason to change. Ghostty, on which the desktop app's terminals run, and xterm-compatible terminals know both
- **The report's `title`, then the role (R2, R7).** The report's `title` says the unit, and the variant that tells two
  runs of one unit apart, and starts with the number, which is what a truncated row keeps. The role after it says
  which step the run is in, the part of the line before a step a human reads first. The rest of that line, the round,
  the harness, the model and the effort, stays in the pane, since a row has room for little. The report's `title` is
  not changed to match, since 0140 defined it and Herdr does not show it
- **The role of the step that started last in a group.** The steps of a group run at once, and a title holds one text.
  Rejected: the roles of all the steps of the group, which a row would cut off after the first
- **Written with every report of `working` (R1), not once.** A step's harness writes its standard error straight to
  the terminal, as `ORCHESTRATOR.md` says, and could set a title of its own. Writing the title again as each step
  starts puts it back for the next step, and costs a few bytes per step
- **The title stack of xterm to restore the title (R8).** A program cannot read the terminal's title back on every
  terminal, and the stack restores it without reading it. xterm keeps the stack. Whether Ghostty does, and so the
  desktop app, was not checked, and the human checks it in `herdr-app` once the unit is built. A terminal that keeps
  none ignores both sequences, and then the title stays the run's until the shell sets another, as a shell that sets its
  title at each prompt, zsh with oh-my-zsh among them, does at once. `CSI 23;2 t` comes last on an exit with 0 or 3, so
  that the title names the run while the end report is written, and on a signal it is written where the command already
  writes `clear`
- **No title on the reports that end a run (R4).** The title of the last step stays until the command restores the
  title by R8, which on an exit with 0 or 3 is directly after the end report, so a title of its own for the end would
  show for no time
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

1. BTR1: taken, now R7
2. BTR2: taken, now R8
