# A stale run of the orchestrator can be resumed

## Context

A run of `npx agentrite orchestrate` that ends without writing its end, as by a crash of the machine, a power cut or a
kill of the command's own process, holds no end in its `state.json` and is listed as `stale` once its `heartbeat` is
over 60 seconds old. Nothing takes such a run further:

* `--resume` takes only a run that ended with the status 3, and refuses a stale one
* A new run refuses the unit once a step of the run set its status to `in-progress`. A run that died before that
  leaves the unit `approved`, and a new run takes it
* The human starts each remaining step by hand with `agentrite run`, keeping track of the rounds and the sessions the
  run held. Those steps are in no run of the orchestrator, so whatever reads the runs, as a measure of the time a unit
  took, misses them

Unit 0089 left this out, as the second item of its "Beyond the request", for the cost of telling a run that died from
one that still runs elsewhere. On 2026-12-15 it happened: the developer's machine crashed during the run of a variant
of unit 0002 of agentrite-variants, at its implementer in round 7 of 7, hours into the run, and the run could only be
finished by hand.

`state.json` of a stale run holds the step to rerun. The command writes it whole when each step starts and ends, with
the step the run is at and the sessions of the steps that ended. The commit a group started on, by which a resume
decides which outcomes of the group it keeps, is written only at the end of a run, so a stale run holds none.

## Requirements

- R1: `npx agentrite orchestrate <unit> --resume --stale` resumes the latest run of the unit on the variant of the
  branch checked out, the run a resume chooses, when that run is stale by the rule of "What .orchestrator holds" in
  `ORCHESTRATOR.md`, judged on the clock of the machine the command runs on when it is given
- R2: It reruns the step the stale run was at, in the round it was in, as a resume reruns the step that stopped a run:
  the rerun continues the session the stale run's `state.json` holds for the step's role, harness and model, and starts
  a new one when it holds none. A stale run that was at an ask again is resumed at the step that was asked. The rerun
  is judged as any step, and the run goes on from it by the definition
- R3: A stale run that was at a group is resumed at the group, and reruns every step of it, each as a first run of
  the group runs it, at the same time, with the number it had. It keeps no outcome of the group, also of a step that
  had ended, and the opening line names every step of the group
- R4: The prompt of each step it reruns is built as that of a resume's rerun, with the words of `--prompt` when given.
  Without `--prompt`, two sentences stand in their place, on one line: "The human resumed the run of AgentRite's
  orchestrator after the run ended without an end of its own, at this step or at a step of the same group. What the run
  did until then may stand in the tree."
- R5: `--rounds` is taken with `--resume --stale` as with `--resume`, and raises the limit of a repeat for the resume
  and every later one. The step the stale run was at is rerun with it as without it
- R6: In everything else it is a resume: a run of its own in a directory of its own, whose `state.json` names the stale
  run as `resumes`, which runs the stale run's definition with its limits of rounds and its overrides, numbers its
  steps on from it, prints the opening line of a resume first, and prints, writes and ends as a resume does. The
  directory of the stale run is not changed, so the stale run stays listed as `stale`
- R7: A run made with `--resume --stale` that stops with the status 3 is resumed with `--resume`, and one that turns
  stale itself with `--resume --stale`
- R8: `--resume --stale` refuses, starts nothing, writes nothing and exits 1 in every case in which `--resume` does,
  but for the state of the latest run, the refusals for the unit's status, the branch of the run, its record and the
  form of its files among them. For the state of the latest run it refuses when:
    - the run has a sign of life in the last 60 seconds. It names the run and its state, and says that a run is stale
      once it has had no sign of life for 60 seconds
    - the run has ended. It names the run and what `agentrite runs` gives for it, and for a run that ended with 3 says
      that `--resume` without `--stale` resumes it
    - the run is stale and was at no step yet. It names the run, and says that once its directory is removed the run
      before it, when there is one, is the latest of the unit and variant
    - the run is stale, was at a group, and its `state.json` holds no `steps`. It names the run, and says that the run
      was made before the kit kept the steps of a run, and that the human takes over from where it was
- R9: `--stale` without `--resume` is refused with the usage and exits 2, as `--prompt` without `--resume` is
- R10: The refusal of `--resume` without `--stale` for a stale run that was at a step also says that
  `--resume --stale` resumes it, once the human has made sure that neither the command of that run nor the harness of a
  step of it still runs. For a stale run that was at no step, and for one at a group whose `state.json` holds no
  `steps`, it says what the refusal of R8 for such a run says
- R11: Tests cover each case of R1 to R10: a stale run at a step outside a repeat, in a round of a repeat and at an ask
  again, with the session continued and with none held; a stale run at a group of which one step had ended and of which
  all had, every step rerun; the prompt
  with and without `--prompt`; `--rounds` with it; the new run's directory and its `resumes`, with the stale run's
  directory unchanged; a run made with `--resume --stale` resumed after a stop, and after turning stale; and each
  refusal of R8 to R10
- R12: The documents describe it:
    - "How a run ends" and "What .orchestrator holds" of `ORCHESTRATOR.md` say that a stale run is resumed with
      `--resume --stale`, what it reruns, the sentences of R4, what the human makes sure of first and how, on the host
      and in a unit run, and no longer say that a stale run is not resumed
    - "agentrite orchestrate" of `COMMANDS.md` gives `--stale` in its usage and its table of options, and the refusals
      of R8 to R10
    - The entry of "When something goes wrong" in `SANDBOX.md` on a crash of the container, the wrapper or the host
      during a unit run gives the command that resumes the stale run of the orchestrator in the kept clone

## Decisions

- **The usage the unit supports.** One developer on one machine, who saw or learned that a run of the orchestrator
  died, and who has made sure that nothing of it still runs: neither the command, on the host or in a container, nor
  the harness of a step, which can run on after the command's process was killed. `--stale` is the developer's
  statement of that. The command checks only what a run's directory can show, that the run has no end and no sign of
  life for 60 seconds. A resume given while the stale run's harness still works has two agents on one tree and
  perhaps on one session, and is outside the supported usage. The kit cannot check more: 0079 recorded that nothing
  in a run's directory shows an orphaned harness, and that the host cannot see a process in a container
- **A flag beside `--resume`, and not `--resume` alone.** A run that stopped for the human has an end, which proves
  that nothing of it runs. A stale run proves nothing: it may be asleep, or alive on a clock that is behind. So the
  human says in so many words that it is dead. Rejected: `--resume` taking a stale run without a flag, which would
  let a habitual resume start a second run beside a living one; and a command of its own, which would repeat every
  option and refusal of a resume
- **`--stale` takes only a stale run.** With a run that ended with 3 it is refused, and not taken as a plain resume,
  so that the flag never passes unnoticed into a command the human repeats. The refusal names the command to give
- **Stale is the rule there is, 60 seconds.** One rule tells a run's state for `agentrite runs`, for every reader of
  `.orchestrator/` and for this command, so a run the listing calls stale is one this command takes. Rejected: a
  longer margin for a resume, which would give a run two states at once, and guards against nothing the human's
  statement does not cover
- **The step the run was at is rerun, also when it had ended.** `state.json` names the step from its start until the
  next step starts. A step that had ended when the run died has its session and its outcome in the run, and its rerun
  continues that session and gives its outcome again. That costs a turn, in a window of at most a few seconds between
  two steps, and keeps one rule. See BTR1
- **A stale run at a group reruns the whole group.** The human decided so on the spec review. A step of the group
  that had ended is rerun with the others, which costs its turn again, for a reviewer a review, and only when a run
  dies during a group. Keeping its outcome would need what a stale run does not hold, the commit the group started
  on, and rules for an outcome that stops the run or awaits an ask again, which a kept outcome would pass over.
  Rejected for that, and left as BTR5
- **The rerun continues the session the run holds.** The command writes a step's session into `state.json` when the
  step ends. A step that died while it continued a session of its role, harness and model has that session in the
  run, and its rerun continues it. Whether the session then holds the turn that was cut off is the harness's, and was
  not checked for any harness. A step that died as the first of its role, harness and model has no session in the
  run, and its rerun starts a new one. Either way, what the step did may stand in the tree, committed or not, and in
  `record.md`. The sentences of R4 tell the step so, and with `--prompt` the human does
- **A harness that cannot continue the session is a limitation.** When the harness refuses or fails on the session the
  run holds, the rerun ends as a failure of its harness, the run stops with 3, and a `--resume` meets the same
  session. This unit gives no way to start the rerun in a new session
- **A stale run at a group that holds no `steps` is refused.** The human decided so after three rounds of review on
  one finding. The numbers the steps of a group had are in `steps` of `state.json`, which a run holds since 9.1.0. A
  run of 9.0.0, the one release with groups and without `steps`, holds them nowhere, and the names of its files do
  not always tell them, as when a step of the group failed and another was asked again. Nobody has such a run to
  resume, so it is refused, and the numbers of a group are never worked out from the names of files. Rejected:
  working them out where the files allow it, which is code and tests for a run of one old release. A stale run
  without `steps` at a step outside a group is resumed, since its number is the one the run was at
- **A stale run at no step is refused.** Between making its directory and starting its first step a run does nothing
  for well under a second. A stale run that is no resume has then done nothing, and one that is a resume has done
  nothing since the run it resumes. Removing its directory leaves the run before it as the latest, to be resumed as
  its own state allows, with `--resume` after a stop with 3, and the refusal says so. With no run before it, a new
  run takes a unit that is `approved`, and a unit that is `in-progress` is taken over by hand, as before this unit.
  Rejected: working out where such a run was to start, for a window this small
- **A run whose record does not match is refused, as a resume refuses it.** The command writes the record after
  `state.json`, so a machine that goes down between the two writes leaves a run that no resume takes. The human then
  takes over by hand, as before this unit. The record is what lets the command trust `state.json`, which an agent in
  a unit run can write, and this unit weakens nothing of it
- **The stale run's directory is not changed.** 0089 decided that a resume changes nothing of the run it resumes, and
  the reason holds: its files stay what its record vouches for. The stale run stays listed as `stale`, below the run
  that resumes it, which names it as `resumes`
- **`WORKFLOWS.md` is not changed.** Its ways give the commands of a run that goes as meant and of a stop for the
  human. A run that died is a failure to recover from, which is described where the run and the sandbox are

## Non-goals

- Telling whether the command or a harness of a stale run still runs, or ending one that does
- Writing an end into a stale run, or changing how `agentrite runs` lists it
- Resuming a stale run other than the latest of its unit and variant, or from another branch or machine
- Recovering the unfinished turn of the step that died, or its session when the run holds none
- Starting the rerun in a new session when the run holds one
- Resuming a stale run by itself, without the human's command
- Changing `CHANGELOG.md`, which is written when a release is made

## Beyond the request

1. **Going on after a step that had ended.** When the step the stale run was at had ended with an outcome, the resume
   would take that outcome and go on with what follows, in the place of rerunning the step. It costs a second way a
   resume starts, with the reading of a step's outcome from the stale run's files and its tests. Without it such a
   step runs once more in its own session, which costs a turn, and happens only when the run dies in the moment
   between two steps
2. **A stale run at no step, resumed in place.** The resume would start where that run was to start: at the first
   step, or at what the run it resumes was to rerun. It costs carrying that run's `--prompt` and `--rounds` over, and
   tests. Without it the refusal of R8 names the directory to remove
3. **The process of a run in `state.json`.** The run would hold the id of the command's process and whether it runs on
   the host or in a unit run, and `--resume --stale` would refuse while that process lives on the same machine. It
   costs keys in `state.json`, which 0079 declined as the second item of its "Beyond the request", and tests, and sees
   neither a harness that runs on without the command nor, from the host, a process in a container. Without it the
   human checks with `ps` or `docker ps`, as the documents of R12 say
4. **An end written into the stale run.** The resume would mark the stale run as taken over, so that it is no longer
   listed as `stale`. It costs a state of a new kind for every reader of `.orchestrator/`, and a record written for a
   run the command did not make. Without it the listing shows the stale run below the run that resumed it
5. **Keeping the outcomes of a group's steps that had ended.** A run would write the commit a group starts on when the
   group starts, and a resume of a stale run would keep the outcome of each step of the group that had ended on an
   unchanged tree, stopping again for a kept outcome that stops a run. It costs a write of `state.json` at the start
   of a group, rules for a kept stop, for a step that awaits an ask again and for a group whose steps had all ended,
   and their tests. Without it a review that had ended when the run died is made again
