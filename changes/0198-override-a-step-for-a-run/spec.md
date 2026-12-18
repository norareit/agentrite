# Override a step's harness and model for a run

## Context

A step of the orchestrator's definition names the harness, the model and the effort its role runs on. To run a unit
with another model for one step, a developer copies the definition, changes the step in the copy, commits it and names
it with `--definition`. Variants of a unit that compare implementers each need such a copy: the first series of the
extension agentrite-variants ran seven definitions that differed only in the harness, the model and the effort of the
implementer.

The human wants to give a step another harness, model and effort for one run on the command line of `agentrite
orchestrate`, so that one definition serves every variant. To name the step on the command line, a step may get a
name, as every repeat got one for `--rounds`.

## Requirements

- R1: A step of a definition, the item that holds `role`, may hold `name`, a string of the form a repeat's `name` takes:
  one or more words of the
  lowercase letters `a` to `z` and the digits `0` to `9`, joined by single hyphens. Any step may hold it, in a repeat,
  in a group or in neither, and a step without it is a step as it is today. A group holds no `name`, and a repeat's is
  as it is today. No two names of a definition are the same, those of its steps and of its repeats taken together. A
  definition with a step whose `name` is not of that form, with two steps of one name, or with a step of the name of a
  repeat, is refused before anything runs, as any definition not of the form is, the message naming the definition's
  path and the place of the fault, as `steps[1].repeat.steps[0].name`, what is wrong and what it must hold
- R2: The steps of the kit's default definition, `orchestrator.json`, are named `planner`, `implementer` and
  `reviewer`. The default as `ORCHESTRATOR.md` shows it holds its names
- R3: `agentrite orchestrate` takes `--role <name>=<harness>/<model>[,<effort>]`, also written
  `--role=<name>=<harness>/<model>[,<effort>]`, with a new run. It may be given once for each step. For the run it
  starts, the step of that name in the definition the run runs, in every round when it stands in a repeat, runs on that
  harness and that model in the place of its own `harness` and `model`. It runs at that effort in the place of its own
  `effort`, and at no effort, as a step without `effort` does, when the option gives none. Every other key of the step
  holds as the definition gives it, and every other step runs as the definition gives it
- R4: Everything that a step's `harness`, `model` and `effort` govern follows the override: the `agentrite run` of the
  step and of its ask again, which session the step continues, the lines the command prints of the step, the reports to
  the terminal, the end report, and the step in `steps` and its session in `sessions` of `state.json`
- R5: The value of `--role` is read as follows. The name is what stands before its first `=`. The harness is what
  stands between that `=` and the first `/` after it. What follows that `/` is the model when it holds no `,`, and else
  the model up to its last `,` and the effort after it. The command refuses with the usage, as it does wrong arguments,
  a value without `=` or without `/` after it, a name that is not of the form of R1, a value whose harness, model or
  effort is empty, the effort being empty when the value ends in `,`, and two `--role` for one name
- R6: The command refuses, starts nothing, writes nothing and exits 1, after reading the definition the run would run,
  the one `agentrite.json` names or `--definition` names, when:
    - a name given to `--role` is that of no step of the definition, also when it is the name of a repeat. The message
      names the name and lists the names of
      the steps of the definition that hold one, or says that no step of it holds a name. It says that the option
      takes the `name` of a step, so that a role given where no step is named so is not taken for a fault of the role
    - a harness given to `--role` is one that `harnesses` in `agentrite.json` does not name. The message names the
      harness and the harnesses the project has
    - the definition, with the harness and the model of every `--role` in the place of those of its steps, is one the
      command refuses, as one in which two steps of a group have the same role, harness and model. The message names
      the `--role` that brought the fault, where in the definition the fault is and what is wrong
- R7: The definition is never altered by `--role`. A run's `definition.json` holds the text of the definition it runs
  as it was read. A run's `state.json` holds the overrides of the run as `overrides`: an object that maps the name of a
  step to `{ "harness", "model", "effort" }`, with `null` as the effort of an override that gives none, and empty for a
  run without any. A `state.json` without `overrides`, from before it, is read as one with none, by a resume and by
  `agentrite runs`. `agentrite runs` lists by its state a run with `overrides` and one without, and a run whose
  `definition.json` holds names of steps and one whose `definition.json` holds none
- R8: A resume runs the steps of the run it resumes with that run's overrides, and its `state.json` holds them as its
  own, so that they hold through every later resume. `--role` with `--resume` is refused as `--definition` with
  `--resume` is, the message saying that a resume runs the steps as the run it resumes ran them. A resume refuses,
  starts nothing, writes nothing and exits 1 when an override of the run it resumes names a harness that `harnesses` in
  `agentrite.json` does not name, as it refuses a `definition.json` that does. The message names `state.json`, the step
  and the harness
- R9: `COMMANDS.md` gives `--role` in the usage line and the table of `agentrite orchestrate`, in the row of the table
  at the top of the file, and gives the refusals of R5, R6 and R8. The command's own usage gives it. `ORCHESTRATOR.md`
  gives `name` of a step in "The definition", with its refusals, and `--role` beside `--definition`, with what it
  replaces in a step and what it leaves, and gives `overrides` of `state.json` and what a resume does with it in "What
  .orchestrator holds". "With variants" of `WORKFLOWS.md` shows two variants of one definition that differ in the
  implementer, each started with its `--role`
- R10: Tests cover the refusals of R1, a definition whose steps hold no name running as it does today, a run in which
  an overridden step runs on the harness, the model and the effort given, in every round of its repeat, while the other
  steps run as the definition gives them, one of the steps of a group overridden alone, an override without an effort
  on a step that holds one, two steps overridden in one run, the refusals of R5, R6 and R8, that of R6 for the name of a
  repeat among them, `overrides` of `state.json`
  through a resume of a resume, and `agentrite runs` as R7 gives

## Decisions

- The supported usage is a developer, or a program such as agentrite-variants that starts the command for them, who
  starts the orchestrator on a unit, on the host or in the sandbox, with a definition of the kit's form, and who wants
  one or more steps to run on another harness and model in that run alone. Nothing here defends against anything:
  `--role` is the developer's own input. A resume reads `overrides` only from a `state.json` that the record of the run
  shows the command wrote, as it reads the rest of that file, and gives the model and the effort to `agentrite run` as
  it gives those of a definition
- The override is of a step, by its name, and not of a role, as the human decided. An override of a role holds for
  every step of the role, which cannot swap one of several reviewers, and which needs a refusal for a role whose steps
  run on different models. A name addresses one step, as a repeat's does for `--rounds`. A role that stands in two
  places of a definition, as an implementer in a repeat and one after it, takes a `--role` for each
- The option is `--role`, as the human decided, and not `--step`. What it addresses is always an item that holds a
  role, and what it replaces is what that role runs on, where `--step` was read as an option that could also name a
  repeat or a group. Its value opens with the `name` of the step and not with its role, which the refusal of R6 says
  when the name is unknown. In the kit's default the two are the same word
- A step's `name` is optional, as the human decided, where unit 0149 required that of a repeat. A required name would
  refuse every project's own definition after the update, a second time. 0149 required the name because `--rounds` is
  reached for when a run is to be rescued, which is too late to learn that the name is missing. An override is planned
  before the run starts, and the refusal of R6 lists the steps that can be named
- A step without `name` cannot be overridden, also when its role is that of no other step, as the human decided. A
  second way to address a step would be a second rule to look a step up by, for the saving of one key
- The names of a definition are one set, R1, as the human decided: a name then names one thing in a definition, by
  one rule. Sets apart, with `--rounds` looking up only repeats and `--role` only steps, were rejected, since they
  would let one name mean two things in one file. No definition is refused by it that runs today, since no step holds a
  name yet. A step cannot take the name of a repeat, as `review` in the kit's default
- The steps of the kit's default are named, R2, so that a project that runs the default can override a step without a
  definition of its own, and by their roles, so that `--role implementer=...` reads as what it does. This repository's
  own definition, `orchestrator.project.json`, gets no names, as the human decided: nothing here overrides its steps,
  and it is named when something does
- The value is `<harness>/<model>[,<effort>]`. A name of the form of R1 holds no `=`, and a harness's name holds no
  `/`, so the first `=` and the first `/` after it split the value whatever the model's id holds, as the `/` of
  `llamacpp/qwen4-35b` or the `:` and the `@` that the ids of some providers hold. The effort follows the last `,`,
  since no id of a model seen so far holds one. Limitation: a model whose id holds a `,` cannot be given without an
  effort, since what follows its last `,` would be read as the effort. Such a model is run by a definition
- The harness, the model and the effort are overridden together, and the effort of the step is not kept when the option
  gives none. An effort is the harness's own level for the model, so the level a definition gives for one model says
  nothing of another, and may be one the other harness does not know. A variant that is to run at its harness's default
  must
  also be able to say so, as the definition of a local model in the first series did by holding no `effort`
- A step's `prompt`, `stopWhen` and `timeoutMinutes` are kept, R3. The `prompt` of the default's implementer says what
  the definition does with findings, which holds whatever model runs it
- The rules of a definition hold for it as it is run, R6: an override that gives a step of a group the role, harness
  and model of another step of the group is refused, since the two would share one session. Outside a group two steps
  of one role, harness and model continue one session, as a definition that names them so does today, and are not
  refused
- An effort given to `--role` is not judged against the harness when the run starts, as the `effort` of a definition's
  step is not. The kit knows the levels of no harness: the step's `agentrite run` gives the level to the harness as it
  is written, and what a harness does with a level it does not know is the harness's own, for an override as for a
  definition
- The definition is never altered, and the overrides are kept in `state.json`, as unit 0149 decided for `--rounds`:
  `definition.json` stays the definition as it was read, and the override is the developer's input to the run. Each
  step's own harness, model and effort are in `steps` of `state.json` already, so `agentrite runs --json` shows what a
  step ran on without a new key
- A resume keeps the overrides and takes no `--role`, R8. A resume continues one run, and its steps continue the
  sessions of their role, harness and model. Changing a step's model at a resume is a wish of its own, item 1 of
  "Beyond the request"

## Non-goals

- An override of any other key of a step, as its `prompt` or its `timeoutMinutes`
- An override of the effort alone. The harness and the model of the definition are given again with the other effort
- An override of every step of a role by one option
- `--role` with `--resume`, item 1 of "Beyond the request"
- Naming a step in the lines the command prints, in the end report, in `steps` of `state.json` or in what
  `agentrite runs` gives, in its text or in its JSON document
- Names for the steps of this repository's own definition, and of the definitions and fragments that
  `ORCHESTRATOR.md` and `WORKFLOWS.md` show, beyond the default of R2 and what "With variants" of R9 needs
- Folding the definitions of agentrite-variants into one, which is a unit of that project once this one is released
- Changing the combination of ways at the end of `WORKFLOWS.md`, which gives its second variant a copy of the
  definition

## Beyond the request

1. `--role` with `--resume`, so that a run that stopped can go on with another model for a step, as when a model
   failed. It would cost rules for how the resume's overrides join those of the run it resumes and for the step that
   is rerun, which then starts a session of its own, with their tests. Without it, the developer runs the remaining
   steps by hand with `npx agentrite run`, as they do today
2. A run with overrides prints them once at its start, before its first step, each as the step's name and what it
   runs on in the place of what the definition gives, as `implementer: opencode, llamacpp/qwen4-35b`. It would cost a
   line of output and its tests. Without it, the line the command prints before each step, when that step starts,
   gives the harness, the model and the effort the step runs on, which for an overridden step are those of the
   override, R4. Nothing a run prints then says that they come from an override and not from the definition, and what
   a later step will run on shows only once it starts. `state.json` holds the overrides from the start
