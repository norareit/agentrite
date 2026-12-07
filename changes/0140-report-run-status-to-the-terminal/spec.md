# 0140 The orchestrator reports the status of its run to its terminal

## Context

The human runs the units of their projects through the orchestrator, mostly in the sandbox, in panes of the Herdr
desktop app (`herdr-app`). Herdr shows the status of each pane's program in its agents tab and notifies when one needs
the human. A harness run interactively, as Claude Code, reports its own status there, also inside `./sandbox.sh`. The
steps of a run are headless, so nothing reports a run of the orchestrator: a pane that runs one shows no status, and a
run that stopped for the human is found only by looking at the pane.

The Herdr desktop app runs on herdr-core, which takes the status of a terminal's program only from the program itself,
by OSC 7501, the Program Status Protocol, and never guesses it from the screen. As herdr-core's source reads on its
`master` at commit `23bae62` of 2026-12-06, a report is the escape sequence `ESC ] 7501 ; <fields> ESC \`, its fields
`<key>=<value>` apart by `:`. `state` is one of `idle`, `working`, `done`, `blocked`, `error` and `clear`, which
removes the status. The optional fields include `app`, the program's name, and `title` and `msg`, each encoded in
base64. A report replaces the one before it, and the status is removed when the pane's program ends. herdr-core states
the protocol as a preview.

This unit is milestone M3 of the human's plan for a front end on top of the kit. It needs nothing of the other
milestones. Its plan also asks that text an agent wrote never passes escape sequences to the terminal: a run that
reports its status is only as reliable as the guarantee that nothing else in its output reports one.

## Requirements

- R1: `npx agentrite orchestrate`, a run and a resume alike, writes an OSC 7501 report to its standard output when, and
  only when, its standard output is a terminal. Run with its standard output on a pipe or a file, it writes none
- R2: Each report is `ESC ] 7501 ;` followed by fields apart by `:` and ended by `ESC \`. Its fields are `state`, then
  `app=agentrite`, then `title`, then `msg`. `title` is the name of the unit's directory, followed by `--` and the
  variant for a run on a variant's branch, as `0081-export--opus`. `title` and `msg` are encoded in base64, so that the
  report holds no byte of them as it is
- R3: When a step starts, the command reports `working`, with the line it prints before the step as `msg`, without
  `: started`, as `step 2, round 1 of 3, reviewer, opencode, openai/gpt-6.2-sol, effort high`. A step of a group and an
  ask again are steps for this. A step that a resume keeps, which runs nothing, reports nothing
- R4: When a run ran every item of the definition to its end and exits 0, the command reports `done`, with the line
  that says how the run ended as `msg`
- R5: When a run stops and exits 3, the command reports `error` when the run stopped for a reason outside the
  step's judgement of its work: its harness failed, by its exit status, a signal or an error it reported;
  the step ran past its time limit; or its final response held no outcome of the form, also after an ask again. It
  reports `blocked` for every other stop: an outcome `needs-human` or `failed`, questions, proposed declines, a
  blocking finding of a step with `stopWhen`, and a repeat that ran out. In both, `msg` is the line that says how the
  run ended, as `state.json` holds it
- R6: The report of R4 or R5 is written before the end report, so that it stands as the last status of the pane
  however long the human takes to read the report
- R7: A run that ended with a status other than 0 and 3 after it reported `working`, as by an error of the command
  itself, reports `error` before it exits, with a `msg` that says the orchestrator ended by an error of its own. A run
  that a signal ends, `SIGINT`, `SIGTERM` or `SIGHUP`, reports `clear` before it passes the signal on, so that no pane
  keeps showing `working` for a run that no longer runs
- R8: A run that the command refuses and that starts nothing, which exits 1, writes no report
- R9: Every text that `orchestrate` writes to a terminal and that a harness or an agent gave holds no control
  character but the line break and the tab: each other character from U+0000 to U+001F, U+007F, and each from U+0080 to
  U+009F, is written as `\x` and its two hexadecimal digits in lower case, as `\x1b`. This holds for the text messages
  and tool calls that `--follow` prints, and for every part of the end report taken from a step's outcome or from the
  harness: its summary, findings, questions, proposed declines, items of `afterwards`, the error the harness reported
  and the refused tool calls. It holds on a pipe as on a terminal. The followed files, the outcome files and
  `state.json` keep the text as the harness gave it
- R10: `ORCHESTRATOR.md` gives, under "How a run ends", the reports of R1 to R8: when each is written, its state and its
  fields, and that a terminal that does not know OSC 7501 shows nothing of them. It gives the rule of R9 where it
  describes what `--follow` and the end report print. The section "agentrite orchestrate" of `COMMANDS.md` says that
  the command reports the status of its run to a terminal, pointing to `ORCHESTRATOR.md`
- R11: Unit tests cover the encoding of a report, the state that each way a run ends gives, and the rule of R9. An
  end-to-end test runs `orchestrate` with a stub harness under a pseudo-terminal and finds the reports of a run that
  ends with 0 and of one that stops, in their order, and finds none when the standard output is a pipe

## Decisions

- **OSC 7501 and not Herdr's terminal app's socket.** The desktop app, which the human uses, runs on herdr-core and
  reads the status only from the program, by OSC 7501. The terminal app `herdr` takes a status by `pane.report_agent`
  over its socket, which the sandbox never mounts, since whoever holds it can type into every pane. An escape sequence
  reaches the pane through the terminal the run already has, on the host and through `./sandbox.sh` alike, and needs
  nothing mounted. Rejected: the socket, for that reason; both at once, since the terminal app is not what the human
  uses
- **The run as a whole is the program that reports, not each step.** The orchestrator is the program of its terminal,
  and its harness steps run headless, with no terminal of their own to report on. Rejected: a record of its own per
  step, by herdr-core's `id`, which a group of steps would use, since the human asked for the run's status
- **`blocked` and `error` split by whose move it is.** `blocked` is a run that waits for the human's judgement: an
  answer, a decision, a review's findings. `error` is a run that could not go on for a reason outside the work, which
  the human deals with or waits out before resuming, as a harness that failed. A step whose final response held no
  outcome of the form is `error`, since no judgement of the step stopped the run. An outcome `failed` is `blocked`,
  since the step judged its own work and reported it
- **`msg` is the kit's own line.** The line that says how the run ended is what `state.json` holds and what
  `npx agentrite runs` prints, so the pane and the listing say the same. The error the harness reported is not in
  `msg`, so that the status a front end shows carries no text a harness gave. Base64 keeps every byte of `title` and
  `msg` out of the terminal, as herdr-core's own encoder writes them
- **Only on a terminal (R1), with no setting to turn it off.** A terminal that does not know OSC 7501 consumes the
  sequence and shows nothing, as it does any OSC it does not know, so a report does no harm on one. A pipe or a file
  would keep the bytes, so none is written there. The command already tells a terminal from a pipe for the colour of
  its warning frame. A setting is offered under "Beyond the request"
- **The report before the end report (R6).** A report written after the end report would follow it on the screen
  without a sign, and one written before keeps the order of what happened
- **`clear` on a signal (R7).** A run ended by a signal leaves no end in `state.json` and shows as `stale` in `runs`.
  The pane's program, the shell that started the run, goes on, so herdr-core would keep the last report, `working`.
  `clear` removes it, which says no more than the kit knows. The command passes the signals on already, so the report
  is written there
- **R9 in the same unit.** The human's plan puts it in this milestone. It holds for what `orchestrate` itself writes.
  What the harness writes to its standard error reaches the terminal directly, as `ORCHESTRATOR.md` says, and is not
  read by the command
- **Checked by the human in `herdr-app`.** The sandbox has no desktop session, so that the status reaches a pane of
  the desktop app, on the host and through `./sandbox.sh`, is checked by the human once the unit is built. The
  end-to-end test of R11 checks the bytes the command writes

## Non-goals

- No status reported by `npx agentrite run`, interactive or headless. An interactive harness reports its own, and a
  headless one is a step of a run or of a script
- No `kind` for `blocked` and no `progress`, both optional in the protocol
- No report to Herdr's terminal app, and none through tmux, which does not pass the sequence on to the terminal it
  runs in
- No change to what the harness writes to its standard error, which reaches the terminal as before
- No change to `npx agentrite runs`, its text or its JSON
- Nothing of the Herdr desktop mod of the human's plan, which is built in a repository of its own

## Beyond the request

1. A setting `statusReports` in `agentrite.json`, `true` by default, which `false` turns the reports off. Cost: a key
   of the settings, its validation, `config` and its documentation in `SETUP.md`. Without it a terminal that
   misreads the sequence shows stray characters, which the human recovers from by running with the output on a pipe
   until the setting exists
2. `kind=question` on a `blocked` report of a stop for questions or proposed declines, and `kind=permission` on one of
   a stop by tool calls the harness refused for lack of permission. Cost: a mapping of the stops to two kinds and a
   field of the report. Without it the pane shows `blocked` with the line that says why, and the end report gives the
   rest
3. The rule of R9 for the text of `npx agentrite runs`, which prints the first line of the error a harness reported.
   Cost: the same function used there, and a test. Without it that line is printed as `state.json` holds it
4. A report by `pane.report_agent` to Herdr's terminal app when the command runs inside it outside the sandbox, which
   it knows by `HERDR_ENV=1`. Cost: a client of the socket and a test of it. Without it a run in the terminal app shows
   no status there
