# 0142 `runs --json` gives the steps of a run, a faulty run as an entry, and what a run resumes

## Context

The human is building a front end on top of the kit, first as a mod of the Herdr desktop app, that shows the runs of
the orchestrator across their projects and a stopped run step by step. The kit owns the contract every front end
reads: its commands and their JSON. A front end that reads the files of `.orchestrator/` itself, or derives their
names from a definition, holds logic of the kit, and breaks when that logic changes.

`npx agentrite runs --json` falls short of that in three ways, and its form is promised nowhere:

* It gives only the step a run is at, and the followed file of that step alone. No file holds the history of the
  steps that ran before it, each with its harness, model and round, in the order they ran: the end report prints it.
  `state.json` keeps only the last group's steps, by their numbers and places, and the harness sessions, by role,
  harness and model, which say neither which step ran when nor in which round
* One run whose `state.json` or `definition.json` is not of the form makes the command refuse the whole listing, with
  exit status 1, so one faulty run hides every other run of the project
* `state.json` holds the run a run resumes, and the JSON document does not give it, so a run and its resumes show as
  unrelated runs

This unit is milestone M1 of the human's plan for that front end, apart from how `runs` reads the files of a run,
which is a unit of its own.

## Requirements

- R1: When a step starts, the orchestrator adds it to a list `steps` in the run's `state.json`, in the order the steps
  start. Each entry holds the step's `number`, a whole number of at least 0 as that of `at`, its `round` and the
  `rounds` of its repeat, whole numbers of at least 1 with `round` at most `rounds` as those of `at`, both `null` for a
  step outside a repeat, its `role`, its `harness` and its `model`, each a string that is not empty as in the
  definition, its `effort`, such a string, or `null` for a step without one, and `asked`, `true` for an ask again and
  `false` for any other step. A run that starts no step has an empty list. A step of a group that a resume keeps runs
  nothing and is not in the resume's list
- R2: Each run of the JSON document of `runs` holds `steps`: for a run whose `state.json` holds `steps`, a list with
  one object for each of its entries, in that order, holding the keys of R1 and:
    - `followed`, the path, from the directory the command runs in, of the step's followed file, or `null` when the
      run's directory holds no such file
    - `outcome`, the step's outcome as its outcome file holds it, an object of the form of "The outcome of a step" in
      `ORCHESTRATOR.md`, or `null` when the run's directory holds no outcome file of the step
    - `response`, the path of the step's `response.md`, or `null` when there is none
    - `error`, the path of the step's `error.txt`, or `null` when there is none

  For a run whose `state.json` holds no `steps`, as one from before this unit, `steps` is `null`. A `steps` that
  `state.json` holds is of the form only when it is a list whose every entry holds the keys of R1 alone, each of the
  type and within the bounds R1 gives
- R3: Each run of the JSON document holds `resumes`: the path, in the form of `directory`, of the run it resumes, or
  `null` for a run that resumes none, also for one from before `state.json` held it. A `resumes` that `state.json`
  holds is of the form only when it is `null` or the name of a run's directory, an instant alone or followed by `--`
  and a variant, as the directories `runs` lists are named. The run it names is in the same unit's directory, and need
  not be there
- R4: A run is faulty when its `state.json` or `definition.json` cannot be read, is not JSON or is not of the form,
  its `steps` or its `resumes` among it, as R2 and R3 give it, when its `at` names a step its definition does not
  have, when its `heartbeat` is there and cannot be read, and when an outcome file of a step of R2 is there and cannot
  be read, is not JSON or is not an outcome of the form. A missing `heartbeat`, followed file, outcome file,
  `response.md` or `error.txt` is no fault, and a missing `definition.json` is one, as a file that cannot be read. A
  file is there only when `runs` reads it as there: one that its way of reading the files of a run takes as missing,
  as unit 0143 takes a symbolic link, or a file that is not a regular file, at the name of one of these, is missing. A
  faulty run no longer makes the command refuse. It is listed in its place among the others, by the instant its
  directory's name gives, with the state `faulty`, and the command exits 0
    - In the JSON document a faulty run holds `number`, `unit`, `variant`, `run` and `directory`, read from its
      directory's name as for any run, `state`, which is `faulty`, and `fault`, the line that names the file and what
      is wrong with it, in the form of the command's refusals today. For an outcome file that can be read, what is
      wrong with the outcome is in the words the orchestrator's own check of an outcome gives. A file that cannot be
      read, an outcome file among them, has the line of any file that cannot be read. Every other key of a run is
      `null` in it
    - `fault` is one line: a line break in it is written as `\n` and a carriage return as `\r`, as the label of a tool
      call is
    - In the text listing its line gives, after its instant, its unit and its state, the same line as `fault`
- R5: A run that is not faulty holds `fault`, which is `null`
- R6: `COMMANDS.md` promises the form of the JSON documents of `runs` and of `units`, in one place that the sections of
  both point to: within a major version of the kit, a later release only adds keys, a key keeps its name and its
  meaning, and a value of a key that is one
  of several words, as `state` or `status`, may be added, so a reader ignores a key it does not know and takes an
  unknown word as one it does not know. A major release may change the form, and its section of `CHANGELOG.md`
  says how
- R7: The section "agentrite runs" of `COMMANDS.md` gives `steps`, `resumes` and `fault`, the state `faulty` and the
  line a faulty run has, and no longer says that the command refuses a run that is not of the form. "What .orchestrator
  holds" of `ORCHESTRATOR.md` gives `steps` of `state.json`
- R8: Unit tests cover the entries of R1, the `steps`, `resumes` and `fault` of a run, a run from before `steps`, and a
  faulty run for each of the faults of R4. An end-to-end test runs `orchestrate` with a stub harness to its end and to
  a stop, and finds every step that ran in `runs --json`, with its outcome or its response, and lists a project with
  one faulty run and one sound run, finding both and exit status 0. It also resumes the run that stopped with
  `orchestrate --resume`, and finds the resume in `runs --json` with `resumes` equal to the `directory` of the run it
  resumes and its steps numbered on from that run

## Decisions

- **The orchestrator records the steps as they start (R1), rather than `runs` working them out.** No history of the
  steps, each with its harness, model and round in the order they ran, is kept today, only the last group and the
  sessions. Working them out would mean replaying the definition through the
  outcome files, the repeats, the groups, the asks again and the resumes, a second copy of the orchestrator's own
  order that would drift from it. Writing each step as it starts gives `runs` the order as it happened. Rejected:
  that replay; a file per step in the run's directory, which a reader would have to gather and order, where
  `state.json` is written whole already and read by `runs` anyway
- **A run from before R1 gives `steps: null`**, not a list worked out from its file names, which would hold numbers
  and roles without harness, model or round. A front end shows such a run as it shows one today, by the step it is at
- **`outcome` is the outcome itself, not the path of its file.** A front end then reads nothing of the run's directory
  for a step's result. The outcome is checked as the orchestrator checks it, so a front end gets the form the kit
  promises. `response.md` and `error.txt` are free text of any length, and are given as paths, as the followed file is
- **A faulty run is an entry in the text listing too, not only in JSON (R4).** One rule for both, and a developer at
  the terminal is as poorly served by a listing that one run blanks. Rejected: `faulty` in JSON only, which leaves the
  text refusing where the JSON goes on, and changes the exit status by an option. A script that relied on exit 1 for a
  faulty run now finds `faulty` in the listing
- **What `runs` still refuses.** The faults of R4 are those of one run, a file of it that cannot be read among them,
  so that no file of one run stops the listing of the others. A fault of `.orchestrator/` itself, or of a
  unit's directory in it, that keeps the command from reading which runs there are, is still refused, since no entry
  can stand for it
- **A promise in `COMMANDS.md`, not a `version` key (R6).** A key that is only added never breaks a reader that ignores
  what it does not know, so a version number would change on nothing a reader acts on. A change that breaks the form is
  a major release of the kit, as for any command, so the promise holds within a major version (R6). Rejected: a
  `version` key in each document
- **`resumes` as a path (R3)**, in the form of `directory`, so that a front end matches it to the run it resumes
  without building a path
- **A project's older release of the kit refuses a `state.json` that holds `steps`.** A front end that reads a project
  with a copy of the kit older than the project's sees it as a kit newer than its own, as the GUI's design already
  handles. With R4, that copy's successor lists such a run as faulty rather than hiding the project's runs

## Non-goals

- No list of steps worked out for a run from before R1
- No change to what the text listing of `runs` gives of a run that is not faulty: its steps and what it resumes are in
  the JSON alone
- No command that removes old runs
- No change to `units` but the promise of R6
- The part of the human's milestone M1 on how `runs` reads the files of a run, which a unit of its own covers

## Beyond the request

1. The steps of R2 for a run from before R1, worked out from the names of its files: `number` and `role` from the
   followed, outcome and response files, `harness`, `model` and `round` `null`. Cost: a reader of the names and their
   order, and tests of it. Without it such a run gives `steps: null`, and a front end shows only the step it is at
2. `--steps` for the text listing, printing under each run its steps as the end report lists them. Cost: an option, its
   documentation and tests. Without it a developer at the terminal reads the steps of a run in its end report, or in the
   JSON
