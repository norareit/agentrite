# 0149 Overrule the rounds of a repeat

## Approach

The work has two parts, each with its tests committed before its code.

The first part names the repeats, R1, R2 and R12. `parseDefinition` takes `name` in the object of `repeat`, of the form
a variant takes, and refuses two repeats of one name. It takes a new option, `kept`, for a definition a run kept in its
`definition.json`, under which a repeat may lack `name`. `parseRun`, which both `agentrite runs` and a resume read a run
by, passes `kept: true`. `readDefinition`, which reads the definition of a new run, does not. The pattern of a variant
moves first, in a refactoring commit of its own, from `agentrite-orchestrate.mjs` to `agentrite-definition.mjs`, as
`NAME_PATTERN` with the words that describe it, so that the definition module checks a name without importing the
orchestrator module, which imports it. `VARIANT_PATTERN` stays exported from `agentrite-orchestrate.mjs` as that
constant, so its importers do not change.

The second part is `--rounds`, R3 to R11. A run holds its round limits as `Rounds`, a plain object from the name of a
repeat to its count, read only by `Object.hasOwn`, since a name such as `constructor` is of the form. One function,
`roundLimit(repeat, rounds)`, gives a repeat's limit: its count in `rounds` when the repeat has a name that `rounds`
holds, and else its `times`. Every place that reads `times` today reads `roundLimit` instead: `runRepeat`, `numberWidth`
and so `stepFileName`, and `stepNamedBy` of `agentrite-runs.mjs`. The definition object is never changed and no copy of
it with other `times` is made. `orchestrate` takes the run's `Rounds` as a fourth argument. `state.json` holds them as
`rounds`, after `definition`, and every reader of a run passes on the `rounds` of the run's own `state.json`, `{}` when
missing.

For R7, a resume must know that the run it resumes stopped because a repeat ran out. `state.json` does not say so today
for a step outside a group, so `ended` gains `ranOut`, `true` when a repeat that ran out ended the run and `false` for
any other end, written in every end from this unit on and read as `false` when missing. Only runs made by this unit can
have named repeats, so an older run never needs it. `agentrite runs` keeps giving `ended` with its three keys of today,
so its JSON output does not change.

A resume of R7 starts at a new kind of position, of a new round: `Position` gains `opens: true`, with the item of the
repeat, the round after the one the run stopped in, index 0, and the number after the highest the run it resumes gave,
`Math.max(at.number, ...numbers of group.steps) + 1`, since `at` is the step last started and a kept step of a group
does not start. Such a position has no `group`, so no step is rerun or kept, and its first item runs as in any round:
a step alone, or every step of a group at the same time. `Planned` gains `opens`, true for every step of that first item
and for none of their asks again, and `rerun` is false for each. `runStep` gives a step with `opens` the words of
`--prompt` after its own `prompt` when they are given, and nothing in their place when they are not: the sentence
`RESUMED` says the run stopped at the step, which is untrue of a step of a new round, so the only reading of R7 that
works is that the words are added only when given.

The opening line of every resume gives each step it starts with with the limit the resume runs under, so that under R9
the line says `round 2 of 5` and not the `of` that `at` of the stopped run holds.

The refusals of R4 and R8 are made once the definition the run would run is read, after every refusal the command makes
today, for a new run and for a resume alike, so that a run that cannot be resumed anyway is refused for that. The
refusals of R5 are made by `parseOrchestrateArgs`, with the usage.

## Files

- `scripts/agentrite-definition.mjs`: `NAME_PATTERN` and `NAME_WORDS`; `name` in `Repeat`, its check and the check that
  no two are the same; the option `kept`
- `scripts/agentrite-orchestrate.mjs`: `VARIANT_PATTERN` from `NAME_PATTERN`; `Rounds`, `roundLimit`; `orchestrate`,
  `runRepeat`, `numberWidth`, `stepFileName` with the limits; `Position.opens`, `Planned.opens`, `nextRoundPosition`;
  `--rounds` in `ORCHESTRATE_FORM`, `orchestrateUsage`, `ORCHESTRATE_OPTIONS` and `parseOrchestrateArgs`; the help of
  `--resume` and `--prompt`
- `scripts/agentrite-runs.mjs`: `rounds` of `state.json`, `ranOut` of `ended`, both in their places and faults;
  `parseRun` with `kept: true`; `stepNamedBy`, `isAskAgain`, `runFrom` and `stepNames` with the run's `rounds`
- `scripts/agentrite.mjs`: `prepareRun` and `prepareResume` with the refusals of R4 and R8, the merged `rounds` of R6
  and the position of R7; the opening line with the resume's limit; `runPrepared` writing `rounds` and `ranOut`, and
  passing the limits to `orchestrate` and `stepFileName`; `runStep` with the words for `opens`
- `orchestrator.json`, `orchestrator.project.json`: `"name": "review"` in the repeat
- `ORCHESTRATOR.md`: the default definition and the fragments with `name`; "The definition", "How a run ends" and
  "What .orchestrator holds"
- `WORKFLOWS.md`: `name` in the three repeats it shows
- `COMMANDS.md`: the row at the top and "agentrite orchestrate"
- `tests/repository-own-files.test.mjs`, `tests/agentrite-init.test.mjs` and `tests/agentrite-run.test.mjs`: the
  definition read without names for the installed release, and the usage lines of the command
- `tests/agentrite-definition.test.mjs`, `tests/package-documents.test.mjs`, `tests/workflows-document.test.mjs`,
  `tests/agentrite-orchestrate.test.mjs`, `tests/agentrite-orchestrate-group.test.mjs` and
  `tests/agentrite-runs.test.mjs`:
  the tests below, and `name` in the repeats of the definitions that tests give a new
  run

## Tasks

### Part 1: the name of a repeat

- [x] Refactoring, no change of behavior: move the source of the form of a variant to `agentrite-definition.mjs` as
  `export const NAME_PATTERN = '[a-z0-9]+(?:-[a-z0-9]+)*'`, and the words of `variantOf`'s refusal, "one or more words
  of the lowercase letters a to z and the digits 0 to 9, joined by single hyphens", as `NAME_WORDS`. In
  `agentrite-orchestrate.mjs`, `VARIANT_PATTERN` becomes `NAME_PATTERN` imported, and `variantOf` uses `NAME_WORDS`.
  The suites pass unchanged (R1)
- [x] Tests in `tests/agentrite-definition.test.mjs`, which fail until the code task below: a definition is refused,
  with the path of the definition and the place of the fault, for a repeat without `name` (`steps[1].repeat.name`, the
  value missing and what it must hold), for a `name` that is not a string, is empty, holds an uppercase letter, an
  underscore, a space, a leading, trailing or doubled hyphen, and for a second repeat with the name of the first, the
  message naming the place of the second and the first; that the key `name` is judged in the order of the keys of the
  object of `repeat`; that a definition with named repeats is read with each `name`; that with `kept: true` a repeat
  without `name` is read, and one with a `name` not of the form, or two of one name, are still refused (R1, R12, R11)
- [x] Tests, which fail until the code task below: `DEFAULT_DEFINITION` of `tests/package-documents.test.mjs` with
  `"name": "review"` as the first key of the repeat, both for `orchestrator.json` and the block of `ORCHESTRATOR.md`; a
  test that `orchestrator.project.json` parses with `parseDefinition` and its repeat is named `review`; a test in
  `tests/workflows-document.test.mjs`, or beside it in `tests/package-documents.test.mjs`, that every block marked
  `json` of `ORCHESTRATOR.md` and `WORKFLOWS.md` whose object has `steps` at its root parses with `parseDefinition`
  without names, and every one with `repeat` at its root parses placed alone in `steps` of a definition, and that the
  object of every `repeat` in them holds `name` (R2)
- [x] Command tests in `tests/agentrite-orchestrate.test.mjs`, which fail until the code task below: a new run whose
  definition, given by `--definition`, has a repeat without `name` is refused with exit 1, nothing written and nothing
  run, naming the path and `steps[1].repeat.name`; a run kept from before names, written by `writeRun` with a
  `definition.json` whose repeat has no `name`, is listed by `runs` by its state and not as `faulty`, and a resume of it
  without `--rounds` reruns its step as today (R1, R12, R11)
- [x] Add `"name"` to every repeat of a definition that a test gives a new run of the command, as files written for
  `--definition` or as the project's definition, in `tests/agentrite-orchestrate.test.mjs`,
  `tests/agentrite-orchestrate-group.test.mjs`, a name of the form unique in its
  definition, as `review`. Leave the definitions given to `orchestrate()` directly, which are not parsed, and the
  `definition.json` that a test writes as a kept run, as they are, since R12 reads those (R1, R12)
- [x] Commit point: the tests of part 1
- [x] In `agentrite-definition.mjs`: `Repeat` gains `name?: string`, documented as missing only in a definition a run
  kept from before names. `PLACES.repeat` takes the keys `name`, `times`, `steps` and `until`, and holds "The object of
  repeat holds name, times and steps, and may hold until". `parseRepeat` reads `name` first, by `valueAt`, refusing a
  value that is not a string matching `^${NAME_PATTERN}$`, with the must `a name of ${NAME_WORDS}`; under `kept` a
  missing `name` is taken and the repeat holds none (R1, R12)
- [x] `parseDefinition(text, { path, kept, ...names })`: `kept`, a boolean, defaults to false, is documented as the
  reading of a definition a run kept, R12, and is passed down to `parseRepeat`. `parseItems` refuses, after reading the
  items, the first repeat whose `name` an earlier repeat holds, at `steps[<n>].repeat.name`, with the must "a name that
  no other repeat of the definition holds, as steps[<k>].repeat.name does", by `jsonFault` (R1, R12)
- [x] `parseRunDefinition` of `agentrite-runs.mjs`, which `parseRun` calls for `agentrite runs` and for a resume, passes
  `kept: true`. `readDefinition` of `agentrite.mjs` does not, so a new run's definition names every repeat (R12)
- [x] Add `"name": "review"` as the first key of the repeat in `orchestrator.json` and `orchestrator.project.json`, and
  in the default definition of "The definition" in `ORCHESTRATOR.md`. Add a name to the two fragments there and the
  three repeats of `WORKFLOWS.md`, as `review`, each as the first key of its repeat. In "The definition" of
  `ORCHESTRATOR.md`, the bullet of a repeat says that it holds `name`, a string of one or more words of the lowercase
  letters `a` to `z` and the digits `0` to `9`, joined by single hyphens, which no other repeat of the definition holds
  and by which `--rounds` names it, and the bullet of refusals for a key or value of another form covers a repeat
  without `name` and two repeats of one name, with the path `steps[1].repeat.name` (R1, R2, R10)
- [x] In "agentrite orchestrate" of `COMMANDS.md`, the refusal of a definition not of the form names a repeat without
  `name`, with a `name` not of the form or with the `name` of another repeat (R1)
- [x] Run `npm test` and fix what fails
- [x] Commit point: the code and documents of part 1

### Part 2: `--rounds`

- [x] Tests of `parseOrchestrateArgs` in `tests/agentrite-orchestrate.test.mjs`, which fail until the code below: it
  gives `rounds`, an object from name to count, `{}` without the option, for `--rounds review=5`,
  `--rounds=review=5` and two `--rounds` of two names, with and without `--resume`; it throws the usage after a line
  that names the fault for a value without `=`, with an empty name or count, a name not of the form, a count of `0`,
  a negative, a fraction, `5x`, and for two `--rounds` of one name, and `--rounds` without a value (R3, R5, R11)
- [x] Tests of the pure functions, which fail until the code below: `roundLimit` gives `times` for a repeat without a
  name or not in `rounds`, and the count for one in it, also for a repeat named `constructor` and no rounds;
  `orchestrate`
  with `{ review: 5 }` runs a repeat named `review` of `times` 3 that never meets `until` for 5 rounds, each step told
  `{ at, of: 5 }`, and ends ran-out with `rounds: 5`, and a repeat without `until` for 5 rounds; `numberWidth` and
  `stepFileName` with a raise of a repeat from 1 to 50 give three digits; a position of a new round with `opens` runs
  the next round from its first item with no step `rerun` and every step of that item, and none of their asks again,
  with `opens`, from a repeat of steps and from a repeat whose first item is a group; `nextRoundPosition` gives the
  round after `at`, index 0 and the number after the highest of `at` and the group's numbers (R3, R7, R11)
- [x] Tests of `agentrite-runs.mjs` in `tests/agentrite-runs.test.mjs`: a `state.json` with `rounds` of names of the
  form to whole numbers of one or more is read, one without it is read as `{}`, and one whose `rounds` is no object, or
  holds a key not of the form or a count that is not a whole number of one or more, is faulty, naming the path; `ended`
  with `ranOut` `true` or `false` is read, and without it; `runs --json` gives `ended` with `status`, `line` and `error`
  alone; a run whose `state.json` holds `rounds` that raise its repeat names the files of its steps with the width of
  the raised count, and its `at` in a round of the raised count names its step; a run whose `definition.json` holds a
  repeat without `name` is listed by its state and not as `faulty` (R6, R12, R11)
- [x] Command tests in `tests/agentrite-orchestrate.test.mjs`, with the fixtures `stoppedRun`, `resume`, `writeRun` and
  `resumeRefused`, each of which fails until the code below:
  - a new run with `--rounds review=4` of the default definition, whose reviewer never clears, runs four rounds,
    prints `round <n> of 4` before and after each step, tells each step `of a repeat of at most 4 rounds`, writes
    `rounds: { review: 4 }` and steps with `rounds` 4 in `state.json`, ends with the line that the repeat ran its 4
    rounds, and writes `ranOut: true` (R3, R6, R11)
  - a new run without `--rounds` writes `rounds: {}`, and `ranOut: false` at an end by any other case; the test of the
    keys of `state.json` lists `rounds` after `definition` (R6)
  - refusals with exit 1, nothing written and nothing run: a new run with `--rounds other=5`, naming `other` and the
    names `review`; a new run with `--rounds review=3` and `review=2`, naming `review`, its limit 3 and that the count
    must be greater; a resume with `--rounds review=4` of a run that holds `rounds: { review: 5 }`, naming the limit
    5; a resume with `--rounds other=5`, naming `other` and `review`; and the usage for the values of R5 (R4, R5, R8,
    R11)
  - the resume of R7 after a repeat of steps that ran out: a run with the default definition runs out at step 6, and a
    resume with `--rounds review=4 --prompt "Look at S1 again."` runs no rerun, prints first `Resuming the run
    <run>/ at step 7, round 4 of 4, implementer, ...`, gives the implementer its own `prompt`, the words, and the
    request of the outcome for round 4 of 4, in the session of the implementer, then the reviewer in its session, and
    its files are numbered from 7; without `--prompt` the implementer's prompt holds no sentence of a resume (R7, R11)
  - the resume of a resume: after the resume above runs out at round 4, a resume without `--rounds` reruns step 8,
    the reviewer, in round 4 of 4, and its `state.json` holds `rounds: { review: 4 }`, and a resume of that with
    `--rounds review=6` goes on with round 5 of 6 and holds `rounds: { review: 6 }` (R6, R9, R11)
  - the resume of R9 after another stop: a run that stops in round 1 by the implementer's questions, resumed with
    `--rounds review=5`, reruns that step in round 1 of 5, says so in its first line, and goes on to round 5 at most
    (R9, R11)
  - a resume with `--rounds review=4` of a run kept from before names, written by `writeRun` with a
    `definition.json` whose repeat has no `name`, is refused, saying that the definition holds no repeat with a name
    (R12, R4, R11)
- [x] Command tests in `tests/agentrite-orchestrate-group.test.mjs`, which fail until the code below: a definition whose
  repeat ends in a group with the review-merger after it, as `orchestrator.project.json`, that runs out, resumed with
  `--rounds`, reruns no step of the group and starts the next round at its first step; a definition whose repeat ends
  in a group that runs out, and one whose repeat's first item is a group, resumed with `--rounds` and `--prompt`,
  start every step of the first group of the next round at the same time, each with the words, under the numbers after
  the highest of the run, and the first line names each step of the group, apart by `; ` (R7, R11)
- [x] Commit point: the tests of part 2
- [x] `agentrite-orchestrate.mjs`: the typedef `Rounds`, `Record<string, number>`, and
  `export function roundLimit(repeat, rounds)`. `orchestrate(definition, effects, from, rounds = {})` passes
  `roundLimit(entry.repeat, rounds)` to `runRepeat` as its limit in place of `times`, which the loop, the `of` of each
  round and the `rounds` of a ran-out end take. `numberWidth(definition, rounds)` and `stepFileName(definition, rounds,
  number, role, kind)` count each repeat by its limit (R3)
- [x] `Position` gains `opens?: true`, a resume at the first item of a new round, and `Planned` gains `opens: boolean`.
  `export function nextRoundPosition(at, sessions, group, limit)` gives the position of R7, as the approach says. In
  `orchestrate`, a position with `opens` makes `plan` set `rerun` false and `opens` true for the steps of the first
  member it plans, and for no ask again; `keptStep` sets `opens` false. Document both keys in their typedefs (R7)
- [x] `parseOrchestrateArgs`: `rounds: { type: 'string', multiple: true }` in `ORCHESTRATE_OPTIONS`, `'a name and a
  count'` in `ORCHESTRATE_VALUES`, each value matched against `^(${NAME_PATTERN})=(\d+)$` and a count of one or more,
  a second value of one name refused, each fault a line before the usage, and the result holding `rounds`, made by
  `Object.fromEntries`. `ORCHESTRATE_FORM` gains `[--rounds <name>=<count>]` after `[--resume [--prompt <text>]]`, and
  `orchestrateUsage` a line for it: for one run, the repeat of that name runs `<count>` rounds at most in place of its
  `times`, greater than its limit, once for each repeat, and kept by the resumes of the run. The help of `--resume`
  says that it reruns the step that stopped the run, or with `--rounds` for a repeat that ran out goes on with its next
  round and reruns no step, and that of `--prompt` that the words go to every step the resume starts with (R3, R5, R10)
- [x] `agentrite-runs.mjs`: `STATE_PLACE` takes `rounds` after `definition`, with its `holds` sentence; `roundsFault`
  takes a missing value and refuses one that is no object, a key not matching `NAME_PATTERN` and a count that is not a
  whole number of one or more; `ENDED_PLACE` takes `ranOut`, true or false, missing in an end from before it, with its
  `holds` sentence; `RunState` gains `rounds?` and `ended.ranOut?`, and the comment of `stateFault` names them as
  missing in a run from before this unit. `stepNamedBy` compares `round.of` with `roundLimit` of the run's `rounds`.
  `parseRun` returns `rounds`, the state's or `{}`, and `runFrom`, `stepNames` and `isAskAgain` name files with it.
  `runFrom` gives `ended` with `status`, `line` and `error` alone (R6, R12)
- [x] `agentrite.mjs`: `Prepared` gains `rounds`. A function `checkRounds(definition, path, given, current)` throws for
  the first name of `given` that no repeat of the definition holds, R4, naming the name and the names of its repeats in
  words, or saying that the definition holds no repeat with a name, and for the first count not greater than the
  repeat's current limit, R8, naming the repeat, the limit and that the count must be greater than it. `prepareRun`
  calls it last, with the current limits `{}`, and its `rounds` are those given. `prepareResume` calls it last with the
  run's `rounds`, and its `rounds` are the run's with the given in their place (R4, R6, R8)
- [x] `prepareResume`, for R7: when the run's `ended.ranOut` is true and `--rounds` names the repeat of the item `at`
  names, the position is `nextRoundPosition` with the new limit and the run's `group` when it is of that item and round,
  and the opening line names the step, or each step of the group by place with the numbers from the position's,
  through `openingLine`. Otherwise the position is that of today, R9, and the opening line gives the round of `at`
  with `of` the limit of the resume's `rounds` (R7, R9)
- [x] `runPrepared`: `state.json` holds `rounds` after `definition`; the end writes `ranOut: end.kind === 'ran-out'`
  after `error`; `orchestrate` is given the `rounds` and `fileOf` names files with them. `runStep` gives a step with
  `opens` the words of `--prompt` after its own prompt when they are given, and nothing in their place when not (R3, R6,
  R7)
- [x] `COMMANDS.md`: the row at the top and the usage line of "agentrite orchestrate" with `[--rounds <name>=<count>]`,
  the row at the top describing `--resume` and `--prompt` as R10 asks; in the table, a row for `--rounds <name>=<count>`
  with `--rounds=<name>=<count>`, once for each repeat, with a new run and with `--resume`, and the rows of `--resume`
  and `--prompt` as the help says; the refusals of R4 and R8 among those of a run and among those of a resume; and the
  refusals with the usage for the values of R5 beside that of `--prompt` without `--resume` (R10)
- [x] `ORCHESTRATOR.md`: in "The definition", the bullet that a step is told its round and how many rounds the repeat
  has at most says the count follows `--rounds`; in "How a run ends", `--rounds` for a new run and a resume with an
  example, its limits kept through resumes, R7 in place of the sentence that a repeat that ran out gets no round beyond
  those of the definition, with its first line and the words of `--prompt`, R8, and R9; in "What .orchestrator holds",
  `rounds` and `ranOut` of `state.json`, each missing in a run from before it, and that the `definition.json` of a run
  from before names may hold repeats without a name, which `agentrite runs` and a resume read, and whose repeat
  `--rounds` cannot name, R12 (R10, R12)
- [x] Run `npm test` and fix what fails; run `npx agentrite wrap` on the Markdown files changed
- [x] Commit point: the code and documents of part 2

## Verification

- [x] `npm test` passes at each commit point of code, and at the commits of tests only the tests they add or change
  fail. The test commit `fdd842de` holds a test file that does not load, a duplicate constant, which `f89ba812` fixes,
  so
  `npm test` passes at the commit points of code from `f89ba812` on
- [x] `node scripts/agentrite.mjs orchestrate` prints the usage with `--rounds`, and the definitions of the
  repository's root parse: `node -e` importing `parseDefinition` on `orchestrator.json` and
  `orchestrator.project.json`
- [x] Every requirement R1 to R12 has a task above, and the tests of R11 and R12 are each among the tests of part 1
  or part 2
- [x] `npm run check-changes` passes

## Commit Points

- [x] `feature-0149 Move the form of a name to the definition`: the refactoring of the pattern
- [x] `feature-0149 Test the name of a repeat`: the tests of part 1
- [x] `feature-0149 Name every repeat`: the code and documents of part 1
- [x] `feature-0149 Test the rounds of a run`: the tests of part 2
- [x] `feature-0149 Overrule the rounds of a repeat`: the code and documents of part 2
