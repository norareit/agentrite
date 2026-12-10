# 0149 Overrule the rounds of a repeat

## Context

A repeat of the orchestrator's definition runs at most the rounds its `times` gives. The kit's default repeats the
implementer and the reviewer for at most three rounds, which is usually enough. When it is not, the repeat runs out and
the run stops, and a resume of that run reruns the step that stopped it, in the last round, and gives the repeat no
round beyond those of the definition, as "How a run ends" in `ORCHESTRATOR.md` gives. The human then finishes the unit
by hand, with runs of the roles one by one.

The human wants to overrule the round limit of a repeat for one run, when a run starts and when it is resumed, without
changing the definition. To name the repeat on the command line, every repeat gets a name.

## Requirements

- R1: A repeat holds `name`, a string of one or more words of the lowercase letters `a` to `z` and the digits `0` to
  `9`, joined by single hyphens. No two repeats of a definition have the same name. A definition with a repeat without
  `name`, with a `name` not of that form, or with two repeats of one name is refused before anything runs, as any
  definition not of the form is, the message naming the definition's path and the place of the fault, as
  `steps[1].repeat.name`, what is wrong and what it must hold
- R2: The repeat of the kit's default definition, `orchestrator.json`, and that of this repository's own,
  `orchestrator.project.json`, are named `review`. Every definition and every repeat that `ORCHESTRATOR.md` and
  `WORKFLOWS.md` show holds a name, and is a definition the command takes
- R3: `agentrite orchestrate` takes `--rounds <name>=<count>`, also written `--rounds=<name>=<count>`, with a new run
  and with `--resume`. It may be given once for each repeat. For the run it starts, the repeat of that name has
  `<count>` rounds at most in the place of its `times`, and everything that `times` governs follows the count: when
  the repeat runs out, how many rounds it runs without `until`, the round limit each of its steps is told, the
  `rounds` of its steps in `state.json`, the line before and after each of its steps, the end report, and the digits
  of the numbers of the run's files
- R4: The command refuses, starts nothing, writes nothing and exits 1, after reading the definition the run would run,
  the one `agentrite.json` names or `--definition` names for a new run, and the run's `definition.json` for a resume,
  when a name given to `--rounds` is that of no repeat of it. The message names the name and lists the names of the
  repeats the definition holds, or says that it holds none
- R5: The command refuses with the usage, as it does wrong arguments, a value of `--rounds` that is not a name of the
  form of R1, `=` and a whole number of one or more in decimal digits, and two `--rounds` of one name
- R6: The definition is never altered by `--rounds`. A run's `definition.json` holds the text of the definition it
  runs as it was read, and a resume's holds that of the run it resumes, as they do today. A run's `state.json` holds
  the round limits the run gives in the place of `times` as `rounds`, an object that maps the name of a repeat to its
  count, empty for a run without any. A new run's are those of its `--rounds`. A resume's are those of the run it
  resumes, with those of its own `--rounds` in their place for the names it gives, so that a limit set once holds
  through every later resume of the run until a `--rounds` of that name changes it. A `state.json` without `rounds`,
  from before it, is read as one with none
- R7: A resume of a run that stopped because a repeat ran out, given `--rounds` for that repeat with a count greater
  than the rounds the repeat ran, reruns no step. It goes on with the next round of that repeat, from its first item,
  as the run would have gone on had the repeat held that count from the start: the round has the next number, each of
  its steps is told that round and the new limit, the steps continue the sessions of their role, harness and model in
  the run, and the first step takes the number the next step would have had in the run it resumes. The first line the
  resume prints names that step, as `Resuming the run ... at step <n>, round <round> of <count>, ...`, and the words of
  `--prompt`, when given, follow its own `prompt` in its prompt. A run that stopped at a group, of which the repeat ran
  out, is resumed the same way: no step of the group is rerun
- R8: A resume of a run that stopped because a repeat ran out, given `--rounds` for that repeat with a count no
  greater than the rounds the repeat ran, is refused, starts nothing, writes nothing and exits 1. The message names
  the repeat, the rounds it ran, and that the count must be greater than that for the repeat to get another round
- R9: A resume of a run that stopped in a round of a repeat for any other cause, as a step's questions, proposed
  declines or `stopWhen`, given `--rounds` for that repeat with a count less than the round it stopped in, is refused
  as in R8, the message naming the repeat, the round it stopped in, and that the count must be that round at least.
  Given a count of that round or more, the resume reruns the step that stopped the run as it does today, and the repeat
  has that count at most from then on
- R10: A resume without `--rounds` behaves as it does today, with the round limits of R6 of the run it resumes in the
  place of `times`. A resume of a run whose repeat ran out after a `--rounds` that raised its count reruns the step
  that stopped it in the last round of that count
- R11: `COMMANDS.md` gives `--rounds` in the usage line and the table of `agentrite orchestrate`, in the row of the
  table
  at the top of the file, and gives the refusals of R4, R8 and R9. The command's own usage gives it.
  `ORCHESTRATOR.md` gives `name` of a repeat in "The definition", `--rounds` and R7 to R10 in "How a run ends", and
  `rounds` of `state.json` in "What .orchestrator holds"
- R12: Unit tests cover the refusals of R1, R4, R5, R8 and R9, a new run with `--rounds` that lowers and one that
  raises the rounds of a repeat, the resume of R7 after a repeat of steps and after a repeat that ends in a group, the
  resume of R9 with a raised count, and `rounds` of `state.json` through a resume of a resume

## Decisions

- The supported usage is a developer who starts or resumes the orchestrator on a unit, on the host or in the sandbox,
  with a definition of the kit's form, and who wants a repeat to run more rounds, or fewer, in that run alone. The
  requirements hold for runs made by a kit with this unit. Nothing here defends against anything: `--rounds` is the
  developer's own input
- `name` is required and not optional, as the human decided. Without it a repeat could not be named on the command line,
  and an optional name would leave `--rounds` unusable for some definitions with no sign of it until a run is to be
  rescued. The projects of the human run the kit's default and this repository's two definitions, which this unit
  names. A project's own copy of a definition is refused after the update until its repeat is named. That is accepted,
  and the release notes tell such a project what to add, at the release, not in this unit
- A name is of the form a variant takes, so that `<name>=<count>` splits at its one `=` and needs no quoting in a shell,
  and the command already holds the pattern
- `review` names the default's repeat, since what it repeats is the work of a round of review: build or fix, then
  review. `--rounds review=5` reads as what it does
- The definition is never altered, and no altered copy of it stands in for it, as the human decided: `definition.json`
  stays the definition as it was read, and the override is the human's input to the run, kept in `state.json` beside
  the other state of the run, as `--prompt` is the human's input to a resume. The record of the run already holds the
  hash of `state.json`, so a resume reads the limits only from a `state.json` the command wrote
- `--rounds` sets the total count of rounds, not a number of rounds to add, so that the line `round 4 of 5` and the
  value given agree, and a resume of a resume does not add twice
- A limit set by `--rounds` carries on through resumes, R6, since a resume continues the same run, and a repeat that
  falls back to `times` after a resume would run out again at once
- `--rounds` may be given once per repeat, and twice for one name is refused rather than the last taken, since a
  definition holds few repeats and a doubled name is more likely a slip than an intent
- On a resume, a count that would leave the run already past the limit is refused, R8 and R9, rather than taken as an
  end of the repeat, since ending a repeat early on a resume is not what the human asked for and has no meaning that
  is obvious: the run stopped for a cause the human is to deal with. A count equal to the rounds a repeat that ran out
  ran is refused too, since it changes nothing and the human gave it to get another round
- A resume of R7 runs the first step of the next round rather than rerunning the stopped step: the stopped step is the
  last of the round, whose outcome made `until` fail, and the next round is what the human asked for. The words of
  `--prompt` go to that first step, since it is the step the resume starts with
- `--rounds` for a repeat the run it resumes has already passed, or has not reached, is taken and recorded as R6 gives.
  For a repeat already passed it has no effect, since a resume never goes back to an item before the one it starts at
- Only the progress lines and the end report the count changes are touched. No line names the repeat, since the kit's
  default holds one repeat, and a round already shows as `round <round> of <count>`
- `WORKFLOWS.md` changes only in the names of the repeats of the definitions it shows, R2. The commands of its ways do
  not change: `--rounds` is an option a developer adds when a run needs it, as `--prompt` is
- Limitation: a run made by a kit before this unit holds a `definition.json` whose repeats have no name. Such a run is
  read as one whose `definition.json` is not of the form the command writes: a resume of it is refused as faulty, and
  `agentrite runs` lists it as `faulty`. The human expects such runs to be few, and they are recovered as any run not
  resumed is, by the human taking over or by a new run of the unit

## Non-goals

- Changing the default's `times` of 3
- An override of any key of a definition other than the rounds of a repeat, as `until`, a step's model or its
  `timeoutMinutes`
- Naming the repeat in the progress lines, the reports to the terminal or the end report
- Any handling of a run made before this unit, beyond the limitation above
- The release notes for projects whose own definition holds a repeat without a name, which are written at the release

## Beyond the request

1. `agentrite runs`, and a resume, read the `definition.json` of a run with a repeat without a name as of the form,
   while a definition read for a new run must name every repeat. It would cost a second mode of the definition's
   reading, with its tests. Without it, every run made before this unit is listed by `agentrite runs` as `faulty`, with
   the line naming the missing `name`, which in this repository is every run in `.orchestrator/`; nothing is lost, and
   removing or keeping the old run directories is the developer's choice
2. The end line of a run whose repeat ran out names the repeat and gives the command that resumes it with another
   round, as `npx agentrite orchestrate 0029 --resume --rounds review=4`. It would cost a change to that line and to the
   hint after it, with their tests. Without it, the developer reads the name of the repeat in the definition, and the
   option in `COMMANDS.md`
