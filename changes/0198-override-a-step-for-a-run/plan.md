# 0198 Override a step's harness and model for a run

## Approach

The work has two parts, each with its tests committed before its code.

The first part names the steps, R1 and R2. `parseStep` of `agentrite-definition.mjs` takes `name`, of the form of a
repeat's `name` (`NAME_PATTERN`, `NAME_WORDS`), as the first key it judges, as `parseRepeat` judges a repeat's `name`
first. A step without it is parsed as today and holds no `name` key. `checkDistinctNames`, which today compares the
names of the repeats at the top level, walks every name of the definition in the order of the text: a step at the top
level, the steps of a group, a repeat's `name`, then the steps of the repeat and of its groups. It refuses the first
name an earlier one holds, at its path, as `steps[1].repeat.steps[0].name`, naming the earlier path. It holds for a
definition a run kept too, as it does for repeats today. The kit's `orchestrator.json` names its steps `planner`,
`implementer` and `reviewer`. `orchestrator.project.json` stays as it is.

The second part is `--role`, R3 to R10. One pure function of `agentrite-definition.mjs`,
`overriddenDefinition(definition, overrides)`, gives a copy of the definition in which each step whose `name`
`overrides` holds has the override's `harness` and `model`, and its `effort`, or no `effort` key when the override's
`effort` is `null`. Every other key of the step, and every other step, is as the definition gives it. The definition
given is not mutated. Everything after the refusals runs on that copy: `orchestrate`, the sessions, the lines, the end
report, the step files and `steps` and `sessions` of `state.json` all take the harness, the model and the effort of
`planned.step`, so R4 follows with no change to them. `definition.json` keeps being written from the text as it was
read, R7.

`parseOrchestrateArgs` reads `--role` into `overrides`, an object from the name of a step to
`{ harness, model, effort }`, `effort` `null` when the value gives none, read only by `Object.hasOwn`, as `rounds` is.
The refusals of several options follow the order `Object.entries` lists them in, and the spec chooses none. The value is
split as R5 says, by a
function `overridesOf`
beside `roundsOf`, each fault a line before the usage.

`prepareRun` makes the refusals of R6 after `checkRounds`, by a function `definitionToRun(definition, path, overrides,
names)` that, for each override in the order of `overrides`, refuses a name that no step of the definition holds, then
a harness that `harnesses` does not name. With overrides, it then applies all of them to the definition and parses the
result with `parseDefinition`, under the definition's path and the project's names, so that every rule of a definition
holds for it as it is run. They are judged together, since one override may undo what another alone would bring, as two
steps of a group that swap. The only rule they can then break is that of a shared session, whose fault carries the names
of the two steps, and the message names the last override of those that changes its step's harness or model, written
back as `<name>=<harness>/<model>[,<effort>]`, followed by the fault `parseDefinition` gives, which opens with the path
and names the place and what is wrong. It gives the parsed result, or without overrides the definition as it was read
and judged, which `prepareRun` gives `Prepared` with the text as read and the overrides.

`state.json` holds `overrides` after `rounds`: `{}` for a run without any. `stateFault` of `agentrite-runs.mjs` takes a
missing `overrides`, from a run before this unit, and judges one that is there: an object whose keys are of the form of
a name and whose values each hold `harness` and `model`, strings that are not empty, and `effort`, such a string or
`null`. `parseRun`, which `agentrite runs` and a resume read a run by, refuses as a fault of the form a name of
`overrides` that no step of the run's `definition.json` holds, and when it is given the project's names, as a resume
gives them, refuses a harness of an override that `harnesses` does not name, at `overrides.<name>.harness` of
`state.json`, so the message names the file, the step and the harness, R8. It judges those harnesses before it reads
`definition.json` against the project, whose fault would name neither. It returns the definition with the run's
overrides applied, and the overrides, `{}` when missing. So `agentrite runs` gives the step a run is at with what it ran
on, and a resume plans its steps, continues their sessions and prints its opening line by the overridden steps.
`prepareResume` refuses `--role` beside `--definition`, before any other refusal of a resume that reads the run, and
gives `Prepared` the run's overrides, which `runPrepared` writes into the resume's `state.json`, R8.

## Files

- `scripts/agentrite-definition.mjs`: `name` of `Step`, `PLACES.step` and `parseStep`; the walk of every name in
  `checkDistinctNames`; the typedefs `Override` and `Overrides`, `overriddenDefinition`, `stepsOf` and `stepNamesOf`
- `scripts/agentrite-orchestrate.mjs`: `--role` in `ORCHESTRATE_FORM`, `orchestrateUsage`, `ORCHESTRATE_OPTIONS`,
  `ORCHESTRATE_VALUES` and `parseOrchestrateArgs`; `overridesOf`
- `scripts/agentrite-runs.mjs`: `overrides` in `STATE_PLACE`, `overridesFault`, `RunState`, the comment of
  `stateFault`; `parseRun` applying and judging the overrides
- `scripts/agentrite.mjs`: `Prepared.overrides`; `definitionToRun` and `overriddenOrRefused`; `prepareRun` and
  `prepareResume`; `writeState` of
  `runPrepared`
- `orchestrator.json`: the names of its steps
- `ORCHESTRATOR.md`: the default definition, "The definition", `--role` beside `--definition`, "What .orchestrator
  holds"
- `COMMANDS.md`: the row at the top and "agentrite orchestrate"
- `WORKFLOWS.md`: "With variants"
- `tests/agentrite-definition.test.mjs`, `tests/package-documents.test.mjs`, `tests/workflows-document.test.mjs`,
  `tests/agentrite-runs.test.mjs`, `tests/agentrite-orchestrate-resume.test.mjs`, `tests/orchestrate-helpers.mjs`,
  `tests/agentrite-init.test.mjs`, `tests/agentrite-run.test.mjs` and the new
  `tests/agentrite-orchestrate-roles.test.mjs`: the tests below

## Tasks

### Part 1: the name of a step

- [x] Tests in `tests/agentrite-definition.test.mjs`, which fail until the code of part 1: a step with `name` is read
  with it, at the top level, in a group, in a repeat and in a group of a repeat, and one without has no `name` key; a
  step whose `name` is not a string, is empty, holds an uppercase letter, an underscore, a space, a leading, trailing
  or doubled hyphen is refused at its path, as `steps[1].repeat.steps[0].name`, with the must `a name of ${NAME_WORDS}`
  and the definition's path; `name` is judged first among the values of a step, before a `role` that is wrong; a group
  holding `name` is refused at its key, as today; two steps of one name, in a repeat and at the top level, and in two
  steps of a group, are refused at the later one, naming the earlier; a step of the name of a repeat, before the repeat
  and inside it, is refused at the later of the two; a definition a run kept refuses the same; the message of a second
  repeat of one name says that no other step or repeat holds the name. The existing tests of the repeat's name change
  to that message (R1, R10)
- [x] Tests, which fail until the code of part 1: `DEFAULT_DEFINITION` of `tests/package-documents.test.mjs` with
  `"name": "planner"`, `"name": "implementer"` and `"name": "reviewer"` as the first key of each step, for
  `orchestrator.json` and the block of `ORCHESTRATOR.md`; that `orchestrator.project.json` still parses and holds no
  step with a name (R2)
- [x] Commit point: the tests of part 1
- [x] `agentrite-definition.mjs`: `Step` gains `name?: string`. `PLACES.step.keys` opens with `name`, and its `holds`
  reads "A step holds role, harness and model, and may hold name, effort, prompt, stopWhen and timeoutMinutes".
  `parseStep` reads `name` first when the step holds it, by `valueAt` with the check of `NAME_FORM` and the must
  `a name of ${NAME_WORDS}`, and the step it returns holds `name` first. The typedef of `Repeat` keeps its comment (R1)
- [x] `checkDistinctNames(items)` walks every name in the order of the text, with its path, through a generator
  `namedPlaces(items)` that yields `[name, path]` for a step at the top level, for each step of a group, for a repeat's
  `name` and then for the steps of the repeat and of its groups, and refuses the first name an earlier one holds at its
  path with the must "a name that no other step or repeat of the definition holds, as <earlier path> does", by
  `jsonFault`. `parseItems` calls it where it does today (R1)
- [x] `orchestrator.json`, and the default definition of "The definition" in `ORCHESTRATOR.md`: `"name": "planner"`,
  `"name": "implementer"` and `"name": "reviewer"` as the first key of each step, on the one line of the planner (R2)
- [x] `ORCHESTRATOR.md`, "The definition": the bullet of a step says that it may hold `name`, of the form of a
  repeat's `name`, by which `--role` names the step, and that a step without it is not named by `--role`; the bullet of
  a repeat says that its `name` is held by no other repeat or step of the definition; the bullet of refusals of a key
  or value of another form covers a step's `name` not of the form and two names alike of steps and repeats, with the
  path `steps[1].repeat.steps[0].name`. Search the document for a sentence that says the default's steps hold no name,
  or lists the keys of a step, and keep it true (R1, R9)
- [x] `COMMANDS.md`, "agentrite orchestrate": the refusal of a definition not of the form names a step's `name` not of
  the form and a name that another step or repeat holds (R1, R9)
- [x] Run `npm test`, fix what fails, including a test that compares a step of the kit's default with a literal
  without `name`, which takes the `name`
- [x] Commit point: the code and documents of part 1

### Part 2: `--role`

- [x] Tests of `overriddenDefinition` and `stepNamesOf` in `tests/agentrite-definition.test.mjs`: an override replaces
  the `harness`, the `model` and the `effort` of the step of its name, at the top level, in a repeat and in a group,
  keeps its `name`, `prompt`, `stopWhen` and `timeoutMinutes`, and leaves every other step equal to the definition's;
  an override with `effort` `null` gives a step that holds no `effort` key, also when the step held one; two overrides
  apply to their two steps; the definition given is unchanged after the call; `stepNamesOf` gives the names of the
  steps in the order of the text, and none for a definition whose steps hold none, never a repeat's name (R3, R10)
- [x] Tests of `parseOrchestrateArgs` in `tests/agentrite-orchestrate-roles.test.mjs`: it gives `overrides` `{}`
  without the option; `{ implementer: { harness: 'opencode', model: 'llamacpp/qwen4-35b', effort: null } }` for
  `--role implementer=opencode/llamacpp/qwen4-35b` and the same for `--role=implementer=opencode/llamacpp/qwen4-35b`;
  effort `high` for `--role reviewer=claude/claude-opus-5-5,high`; a model holding `:` and `@`; for `a=b/c,d,e` the
  model `c,d` and the effort `e`; two `--role` of two names in the order given. It throws a line naming the fault and
  then the usage for: a value without `=`, without `/` after the first `=`, a name not of the form (`Impl`, `a_b`, `-a`,
  empty), an empty harness (`a=/m`), an empty model (`a=h/`, `a=h/,high`), a value ending in `,` (`a=h/m,`), two
  `--role` of one name, and `--role` without a value (R5, R10)
- [x] Command tests in `tests/agentrite-orchestrate-roles.test.mjs`, with the fixtures of `orchestrate-helpers.mjs` and
  `orchestrate-project.mjs`, whose project names the harnesses `claude` and `opencode`, each failing until the code of
  part 2:
  - a new run of the kit's default with `--role implementer=opencode/llamacpp/qwen4-35b,low`, whose reviewer has
    findings in rounds 1 and 2 and none in round 3: every call of the implementer is `agentrite run implementer
    opencode` with `--model=llamacpp/qwen4-35b` and `--effort=low`, in each round, its rounds after the first continue
    its session, the planner and the reviewer run as the definition gives, the lines of each implementer step give
    `opencode, llamacpp/qwen4-35b, effort low`, and `state.json` holds `overrides` with the override, `steps` with the
    implementer on `opencode`, `llamacpp/qwen4-35b`, `low`, and its session in `sessions` under `opencode` and that
    model, while `definition.json` equals the text of `orchestrator.json` (R3, R4, R7, R10)
  - `--role implementer=claude/claude-opus-5-5` on the default, whose implementer holds `effort`: its calls hold no
    `--effort`, its lines give no effort, and its entries of `steps` hold `effort` `null`, `overrides` holding
    `effort: null` (R3, R10)
  - `--role implementer=... --role reviewer=...` in one run: both steps run as their overrides give, the planner as
    the definition gives (R3, R10)
  - a definition by `--definition` with a group of two named reviewer steps of two harnesses and the review-merger,
    one reviewer overridden to another model: that step runs on it, the other and the merger as the definition gives
    (R3, R10)
  - a run by `--definition` of a definition whose steps hold no name and without `--role` runs as today and writes
    `overrides: {}` (R1, R7, R10)
  - an end report of a run that an overridden step stops, for the questions of its outcome, names the step with the
    harness and the model of the override (R4)
  - refusals with exit 1, nothing written under `.orchestrator` and no harness called, by the fixture `refused`: a name
    that no step holds, naming it, listing `planner, implementer and reviewer` and saying that the option takes the
    `name` of a step; `--role review=...` on the default, the name of its repeat, refused the same way; any name on a
    definition by `--definition` whose steps hold none, saying that no step of it holds a name; a harness that
    `harnesses` does not name, naming it and `claude, opencode`; on a definition with a group of two reviewers of
    `claude` and `opencode`, an override that gives the second the harness and the model of the first, the message
    naming the `--role` value as given, the definition's path, `steps[...].parallel.steps[1]` and that the two would
    share one session (R6, R10)
  - the refusals of R5 by the command, with exit 2 and the usage on standard error, for one value of each kind (R5)
  - a run stopped by the questions of its overridden implementer in round 1, resumed: the rerun runs on the override
    and continues the session of the override's harness and model, the opening line names the override's harness and
    model, and the resume's `state.json` holds the same `overrides`; it stops again, and a resume of that resume runs
    the implementer on the override still and holds the same `overrides` (R8, R10)
  - `--role implementer=claude/x` with `--resume` is refused with exit 1, saying that `--role` is not taken with
    `--resume` since a resume runs the steps as the run it resumes ran them, nothing written (R8, R10)
  - a resume of a run written by `writeRun` whose `state.json` holds `overrides` of a harness `junie` that the project
    does not name is refused by `resumeRefused`, naming `state.json`, `overrides.implementer.harness` and `junie` (R8,
    R10)
- [x] Tests in `tests/agentrite-runs.test.mjs`: a `state.json` with `overrides` of the form is read, and one without is
  read as `{}`; one whose `overrides` is no object, has a key not of the form, a value that is no object, a key of a
  value other than `harness`, `model` and `effort`, a `harness` or `model` empty or missing, or an `effort` that is
  empty or a number, is faulty, naming the path; one whose `overrides` names a step that `definition.json` does not
  hold is faulty, naming `overrides` and `definition.json`; `runs --json` gives a run with overrides by its state, its
  `step` with the harness and the model of the override, and holds no `overrides` key; a run whose `definition.json`
  names its steps and one whose `definition.json` holds no names are listed by their state and not as `faulty` (R7,
  R10)
- [x] The test of the keys of `state.json` in `tests/agentrite-orchestrate-resume.test.mjs` lists `overrides` after
  `rounds`. `USAGE_FORM` of `tests/orchestrate-helpers.mjs` and the usage lines of `tests/agentrite-init.test.mjs` and
  `tests/agentrite-run.test.mjs` hold `[--role <name>=<harness>/<model>[,<effort>]]` after
  `[--resume [--prompt <text>]]`
  (R7, R9)
- [x] A test in `tests/workflows-document.test.mjs` that "With variants" of `WORKFLOWS.md` holds two commands of
  `npx agentrite orchestrate` of one unit that differ in their `--role implementer=` and give no `--definition` (R9)
- [x] Commit point: the tests of part 2
- [x] `agentrite-definition.mjs`: the typedefs `Override`, `{ harness: string, model: string, effort: string | null }`,
  and `Overrides`, `Record<string, Override>`; `export function stepNamesOf(definition)`, the names of its steps in
  the order of the text, through the walk of part 1 restricted to steps; `export function
  overriddenDefinition(definition, overrides)`, as the approach says, copying only the steps it replaces and the lists
  that hold them, read by `Object.hasOwn` (R3)
- [x] `agentrite-orchestrate.mjs`: `role: { type: 'string', multiple: true }` in `ORCHESTRATE_OPTIONS`,
  `role: 'a name, a harness and a model'` in `ORCHESTRATE_VALUES`; `overridesOf(values)` giving `Overrides` or the text
  of the first fault, splitting each value as R5 says by `indexOf('=')`, `indexOf('/', at)` and `lastIndexOf(',')`,
  with the name matched against `NAME_PATTERN`, and the fault naming the value and the form
  `<name>=<harness>/<model>[,<effort>]`, or the name given twice; `parseOrchestrateArgs` gives `overrides`.
  `ORCHESTRATE_FORM` gains `[--role <name>=<harness>/<model>[,<effort>]]` after
  `[--resume [--prompt <text>]]`, and `orchestrateUsage` a line for it: for this run, the step of that name runs on that
  harness and model, at that effort
  or at none, in the place of its own; once for each step, with a new run, not with `--resume`. Keep every line within
  120 characters (R3, R5, R9)
- [x] `agentrite.mjs`: `Prepared` gains `overrides`. the check of the overrides as the
  approach says, its messages: for an unknown name, `--role names the step <name>, and the definition <path> holds the
  steps <names in words> by name` or `holds no step with a name`, followed by `. --role takes the name of a step, which
  the step holds as name`; for an unknown harness, `--role gives the step <name> the harness <harness>, which harnesses
  in agentrite.json does not name. The project has <harnesses in words>`; for a refused definition, `--role <value>
  makes the definition one the command refuses: <the fault of parseDefinition>`. `prepareRun` calls it after
  `checkRounds`, and gives `Prepared` the definition it gives and `overrides` (R6, R3)
- [x] `prepareResume`: refuses a non-empty `overrides` after the refusal of `--definition`, with the message
  `--role is not taken with --resume, since a resume runs the steps as the run it resumes ran them`, as
  `DEFINITION_WITH_RESUME` is a constant; takes `overrides` from `parseRun` into `Prepared` (R8)
- [x] `runPrepared`: `writeState` writes `overrides` after `rounds` (R7, R8)
- [x] `agentrite-runs.mjs`: `STATE_PLACE` takes `overrides` after `rounds`, and its `holds` names it; `overridesFault`
  as the approach says, through `objectFault` with a place of an override whose keys are `harness`, `model` and
  `effort`; `RunState` gains `overrides?`, and the comments of `stateFault` and `RunState` say that it is missing in a
  run from before unit 0198. `parseRun` reads the overrides, the state's or `{}`, refuses a name that `stepNamesOf` of
  the definition does not give as a `RunFault`, `<state.json>: overrides names the step <name>, which <definition.json>
  does not have`, and with `names.harnesses` a harness it does not name, by `jsonFault` at `overrides.<name>.harness`
  with the must of a harness of `parseStep`, under the path of `state.json`; it finds `step` in the overridden
  definition and returns it with `overrides` (R7, R8)
- [x] `COMMANDS.md`: the row at the top and the usage line of "agentrite orchestrate" with
  `[--role <name>=<harness>/<model>[,<effort>]]`; a row of the table for `--role <name>=<harness>/<model>[,<effort>]`,
  also `--role=...`, once for each step, with a new run and not with `--resume`, pointing to `ORCHESTRATOR.md`; the
  refusals of R6 among those of a run, the refusal of `--role` with `--resume` and that of an override's harness among
  those of a resume, and the refusals of R5 with the usage beside those of `--rounds` (R9)
- [x] `ORCHESTRATOR.md`: beside `--definition`, after its example, `--role` with an example, the step it addresses by
  its `name`, what it replaces, the harness, the model and the effort, the step running at no effort when the value
  gives none, what it leaves, every other key and every other step, that it holds in every round of a repeat, the form
  of its value and the limitation of a model whose id holds a `,`, that the definition with the overrides must be one
  the command takes, and that `--role` is not taken with `--resume`; in "What .orchestrator holds", `overrides` of
  `state.json` after `rounds`, `{}` for a run without any, missing and read as none in a run from before it, and that a
  resume runs with the overrides of the run it resumes and holds them in its own `state.json` (R9)
- [x] `WORKFLOWS.md`, "With variants": step 2 shows the two variants started on the definition of the project with a
  `--role implementer=` each, of two harnesses and models, in the place of or beside the commands without one, and says
  that one definition serves both. The combination at the end of the document is left as it is (R9)
- [x] Found during the work: `PARSED` of `tests/agentrite-orchestrate-output.test.mjs` holds `overrides: {}`, and the
  test of "With variants" joins the lines of a command that a `\` continues
- [x] Run `npm test` and fix what fails; run `npx agentrite wrap` on the Markdown files changed
- [x] Commit point: the code and documents of part 2

### Review fixes

The fixes of the findings of the merged review of `f4bce89f`.

- [x] Tests in `tests/agentrite-orchestrate-roles.test.mjs`: two reviewers of a group that swap their harnesses and
  models both run, and a resume of a run whose override and `definition.json` both name a harness that `harnesses` no
  longer names is refused naming `state.json` and the step, both failing without the fixes (`S1`, `S2`). One that pins
  that the refusal for a shared session names the override that shares it, and not an unrelated one given later (`S1`)
- [x] `definitionToRun`, then named `checkOverrides`, judges names and harnesses one override at a time, then the
  definition with all of them, and
  names the last of the overrides of the two steps that would share a session, which the fault of `parseDefinition`
  carries in its `cause` (`S1`)
- [x] `parseRun` judges the harnesses of the overrides before it reads `definition.json` against the project (`S2`)
- [x] `namedPlaces` takes the named steps and their paths from one generator, in a commit of its own that changes no
  behavior (`C1`)
- [x] Correct what this plan says of the order of the refusals, of the exit status of a malformed value and of the
  place of `--role` in the usage (`P1`, `P2`)

The fixes of the findings of the merged review of `b643a966`.

- [x] A test in `tests/agentrite-orchestrate-roles.test.mjs`, which fails without the fix: the refusal for a shared
  session does not name an override that leaves its step's harness and model as they were, given before or after the
  one that changes them (`S3`)
- [x] `overriddenOrRefused`, then named `checkOverriddenDefinition`, names the last override, of the two steps that
  would share a session, that changes
  its step's harness or model, found through `stepsOf` of `agentrite-definition.mjs` (`S3`)
- [x] `prepareRun` takes the definition a run runs from the check of the overrides, which validates nothing again when
  there is none, in a commit of its own (`C2`)
- [x] Say of the order of the refusals only that it is that of `Object.entries` (`P1`)

## Verification

- [x] `npm test` passes at each commit point of code, and at each commit of tests only the tests it adds or changes
  fail
- [x] `node scripts/agentrite.mjs orchestrate` prints the usage with `--role`, and `orchestrator.json` and
  `orchestrator.project.json` parse with `parseDefinition`
- [x] Every requirement R1 to R10 has a task above, and each test that R10 lists is among the tests of part 1 or part 2
- [x] `npm run check-changes` passes

## Commit Points

- [x] `feature-0198 Test the name of a step`: the tests of part 1
- [x] `feature-0198 Name the steps`: the code and documents of part 1
- [x] `feature-0198 Test the override of a step`: the tests of part 2
- [x] `feature-0198 Override a step for a run`: the code and documents of part 2
