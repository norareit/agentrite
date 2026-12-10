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

The usage the unit supports is the Agents mod of the desktop app as it is installed, with the sidebar expanded. The
mod shows a row's terminal title only when the title does not start with `~` or `/` and holds no `@`. A tab that holds
one agent shows its title only when the tab has no name of its own or is named after the program, and otherwise the
tab's name. A tab that holds several agents shows each one's own title, whatever the tab's name. A collapsed sidebar
shows a number. The title stands from the start of each step until something else in the pane sets one, as a harness
that writes to the terminal, and the next step sets it again. A row that shows no title for one of these reasons is
outside the usage, and not a requirement that fails

## Requirements

- R1: When `npx agentrite orchestrate`, a run and a resume alike, writes a report of `working` by R3 of unit 0140, it
  writes directly before that report the escape sequence that sets the terminal's title, `ESC ] 2 ;`, then the title,
  then `ESC \`. It writes the sequence when, and only when, its standard output is a terminal, as for the reports of
  unit 0140, and on a pipe or a file it writes none
- R2: The title is the `title` of the reports of unit 0140, the name of the unit's directory followed by `--` and the
  variant for a run on a variant's branch, then ` · ` and the `role` of the step whose report of `working` it comes
  before, as `0081-export--opus · reviewer`. In a group, whose steps run at once, it is the role of the step that
  started last
- R3: The title holds no control character: each character from U+0000 to U+001F, U+007F, and each from U+0080 to
  U+009F, the tab and the line feed among them, is written as `\x` and its two hexadecimal digits in lower case, as
  `\x1b`
- R4: The command writes no title on the reports of `done`, `blocked`, `error` and `clear`, and writes none when it
  exits, so it neither clears nor restores the title it set
- R5: `ORCHESTRATOR.md` gives, where it describes the reports of OSC 7501, the sequence of R1, when it is written and
  its title, and that the command writes no title when it exits, so that the terminal keeps the title it has until
  something else changes it. The section "agentrite orchestrate" of `COMMANDS.md` says that the command sets the
  terminal's title to its unit and step, pointing to `ORCHESTRATOR.md`
- R6: Unit tests cover the sequence of R1, the form of the title of R2 and the rule of R3 for it. The end-to-end test
  of R11 of unit 0140 finds, under a pseudo-terminal, the sequence of R1 with its title directly before each report of
  `working`, for a run that ends with 0 and one that stops, and finds none when the standard output is a pipe
- R7: The title names the role of the step that runs, by R2 (was BTR1)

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
- **Written with every report of `working` (R1), not once.** What a step's harness writes to its standard error
  reaches the terminal unchanged, as `ORCHESTRATOR.md` says, and could set a title of its own. Writing the title again
  as each step
  starts puts it back for the next step, and costs a few bytes per step
- **The title left as it is at the end (R4).** When the orchestrator ends, herdr-core removes its status and the row
  leaves the agents tab, as the amendment of unit 0140 records, so the title shows nowhere it matters. A shell that
  sets its title at each prompt, as zsh with oh-my-zsh does, replaces it at once. Rejected: restoring the title by
  the title stack of xterm, `CSI 22;2 t` and `CSI 23;2 t`, which was taken as BTR2 and dropped on the spec review.
  herdr-core's terminal, Ghostty, ignores both sequences, as the review read its source, so in the desktop app it
  would change nothing
- **R3 although the directory's name is the kit's form.** The name comes from the checkout, which a run in the sandbox
  brings back from an agent's work, and the title is the one part of the sequence written as it is, not in base64.
  R3 has no exception for the tab and the line feed, as R9 of unit 0140 has for text a human reads, since a title
  is one line

## Non-goals

- No change to the reports of OSC 7501 of unit 0140, their fields or when they are written
- No title set by `npx agentrite run`, interactive or headless
- No title passed through tmux, which keeps the title of its own pane and does not pass it on to the terminal it runs
  in
- Nothing of the Herdr desktop mod of the human's plan, which is built in a repository of its own

## Beyond the request

1. BTR1: taken, now R7
2. The title the terminal had before the run restored when the command exits, by the title stack of xterm, `CSI 22;2 t`
   before the first title and `CSI 23;2 t` at every exit, a signal among them. Cost: two sequences on every path that
   ends the command, and tests of them, on terminals not all of which keep a stack. Without it the title stays the
   unit's until the shell sets another, which a shell that sets one at each prompt does at once. Taken, and left out
   again on the spec review, since the desktop app's terminal ignores both sequences
