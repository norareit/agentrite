# 0152 The orchestrator asks again for an outcome not of the form

## Approach

The ask again exists since unit 0088. `orchestrate` in `scripts/agentrite-orchestrate.mjs` decides it in `execute`:
a step judged `none` that is no ask again and whose session is known is followed by an ask again. `judgeStep` already
judges a timeout, then a failed harness or a reported error, before it looks at the reading, so a block not of the form
is judged `malformed` only for a step whose harness ended cleanly within its time limit. Widening the condition of
`execute` to `none` or `malformed` gives requirement 1, and the order of `judgeStep` with `sessions.has(key)` gives
requirement 6. Everything else an ask again is, its number, lines, files, `asked` in `state.json`, its row of the end
report, its standing for the step under `stopWhen` and `until`, the resume at the step it asked and the rules of a
group, hangs on `planned.asked` and on the `Ran` of the ask again, and holds for the new case unchanged (R4, R5, R7).
An ask again's own `malformed` stops the run, since an ask again is never asked again, with the line `endLine` writes
today (R5).

What is new is the prompt. `Planned` gains `fault`, the fault of the outcome block of the step an ask again asks when
that block was not of the form, and `undefined` for any other step. `plan` takes the `Ran` an ask again asks in the
place of its `asked` boolean, and sets `asked` and `fault` from it, so that the fault comes from the live reading of
the step and never from a file of the run's directory. `askAgainRequest` in `scripts/agentrite-outcome.mjs` takes the
fault as a second argument: without one it gives the prompt it gives today (R3), and with one it gives the prompt of
requirement 2. The fault is the text the line of a stop gives, the fault with a full stop, which `faultText` of
`scripts/agentrite-outcome.mjs` writes for the line and for the prompt alike. It is cut to its first 2000 code points
with `Array.from`, so that no surrogate pair is cut in
two, and then written by `visibleText` of `scripts/agentrite-terminal.mjs`, which writes every control character but
the tab and the line feed as `\x` and two lower-case hexadecimal digits, as the end report does. Each of the 2000 code
points is at most 4 bytes, in UTF-8 or as `\xhh`, which bounds the fault at 8000 bytes. `runStep` of
`scripts/agentrite.mjs` passes `planned.fault` to it.

The prompt of an ask again for a block not of the form is, its lines joined by line feeds:

```
<opening>

<the fault, cut and written out>
The fault was cut to its first 2000 characters.

Give the outcome of the step now, for its work as it stands.

<outcomeRequest(round)>
```

The line `The fault was cut to its first 2000 characters.` stands only for a fault longer than 2000 code points,
directly after it. `<opening>` is one line, built from string pieces as the paragraph of the ask again is today:
`Your last response held a block marked json that is not an outcome of the form asked for, so AgentRite's
orchestrator could not read the outcome of this step. The fault it found follows.`, with one space where this plan
breaks the line.

## Files

- `scripts/agentrite-outcome.mjs`: `askAgainRequest(round, fault)`, with the cut and the writing out of the fault, and
  the limit of 2000 as a named constant, and `faultText`, the fault with its full stop, which the stop line of
  `scripts/agentrite-orchestrate.mjs` uses too
- `CONTRACTS.md`: entries C10, C11 and C25, whose text and lines the unit moved
- `scripts/agentrite-orchestrate.mjs`: `fault` of `Planned` and its documentation, `plan` taking the `Ran` it asks,
  the condition of the ask again in `execute` and its comment, the callers of `plan` in `runStep` and `runGroup`,
  `fault: undefined` in `keptStep`, and the documentation of `orchestrate` that says which steps are asked again
- `scripts/agentrite.mjs`: `runStep` passes `planned.fault` to `askAgainRequest`, and its documentation says so
- `tests/agentrite-outcome.test.mjs`: the prompt of an ask again for a block not of the form
- `tests/agentrite-orchestrate.test.mjs`: the ask again of a block not of the form in `orchestrate`, and end to end
  with the fake harness
- `tests/agentrite-orchestrate-group.test.mjs`: the same in a group
- `ORCHESTRATOR.md`: "How a run ends"

## Tasks

- [x] In `tests/agentrite-outcome.test.mjs`, beside the test of unit 0088's R1, add tests of `askAgainRequest` with a
  fault (R2, R3, R9):
    - with `declines[0].label is no key of a decline. A decline holds finding and reason` and the round
      `{ at: 2, of: 3 }`, the prompt equals the text of "Approach" with that fault and its full stop and no sentence of
      the
      cut, followed by the request of the outcome with its round
    - with no fault, outside a repeat and in one, the prompt is that of the existing test, unchanged
    - a fault that holds a NUL, an escape character, a tab and a line feed is given with `\x00` and `\x1b` in the place
      of the first two, and the tab and the line feed as they are
    - a fault of 2000 characters, 2001 with its full stop, is given as its first 2000 followed directly by the line
      `The fault was cut to its first 2000 characters.`, and one of 1999 characters, 2000 with its full stop, is given
      whole without it
    - a fault of a block that is not JSON is given with its parse fault, as the end-to-end test below shows too
    - a fault of 2001 astral code points, such as an emoji, is cut to 2000 whole code points, holding no lone surrogate
    - a fault of 2001 NULs is given as 2000 `\x00` followed by the sentence of the cut, so that the cut came before the
      writing out and no `\x` and its digits is cut in two, and the fault takes at most 8000 bytes of the prompt
- [x] In `tests/agentrite-orchestrate.test.mjs`, beside the tests of unit 0088's R1 to R3 that use `runWith`, add
  tests (R1, R3, R4, R5, R6, R9):
    - a step whose block is not JSON, and one whose block is JSON with a decline that holds `label`, each with a
      session, is followed by an ask again numbered next, with `asked` true, the step's session, its `step`, item,
      round and index, and `fault` equal to the fault of the step's reading, and the run ends `complete` by the ask
      again's `done`, the step's `Ran` holding no stop
    - the ask again of a block not of the form that gives a decline stops the run by `declines` at the ask again
    - a step without a block, and one without a final response, is asked again with `fault` `undefined`, and every
      step that is no ask again has `fault` `undefined`
    - an ask again whose block is again not of the form stops the run by `malformed` at the ask again, three steps
      having run, and `endLine` of the end gives `Step 2 stopped the run: its outcome is not of the form asked for.`,
      a space, the fault of the ask again's own block and a full stop
    - an ask again whose block is not of the form and whose harness exited with 1 stops the run by `harness`, and one
      that ran past its time limit by `timeout`, each at the ask again
    - add to the test that a failed harness, a time limit reached, several blocks and an unknown session are not asked
      again the rows of a block not of the form with a session and the status 1, with a signal, with a reported error,
      past its time limit, and without a session, each stopping at the step itself with its stop as `judgeStep` gives
      it: `harness`, `harness`, `harness`, `timeout` and `malformed`
- [x] In `tests/agentrite-orchestrate-group.test.mjs`, beside the test that the ask again of a step of a group runs
  once every step has ended, add tests (R1, R5, R7):
    - a step of a group whose block is not of the form, with a session, is asked again once every step of the group
      has ended, in the order of the group, with its fault, and the run goes on by the ask again's outcome
    - in a group of three, where the step of the second place gives a block not of the form and its ask again gives
      one again, and the step of the third place gives `failed`, the run stops with the second place's ask again as
      `ran`, by `malformed`, and both as `stoppers`, in the order of the group, and `groupState` gives the second
      place the number of its first step and the stop `malformed`
- [x] In `tests/agentrite-orchestrate.test.mjs`, beside the end-to-end tests of unit 0088 with the fake harness, add
  end-to-end tests (R1, R2, R7, R10):
    - the implementer's step in Claude Code gives, with the session `implementer-session`, an outcome block whose one
      decline holds `label` in the place of `finding`, and its ask again gives `done`. The run exits 0, the ask again
      continues `implementer-session`, its prompt equals the opening the other ask again tests expect followed by
      `askAgainRequest({ at: 1, of: 3 }, fault)`, holds
      `declines[0].label is no key of a decline. A decline holds finding and reason` and not the step's own prompt,
      the line after step 1 ends with `an outcome not of the form asked for after` and a duration, the lines of
      step 2 say `asked again for its outcome`, its row of the end report ends with `asked again`,
      `01-implementer.response.md` holds the first response and `02-implementer.outcome.json` the outcome of the ask
      again
    - a step whose block is not JSON is asked again, with the parse fault in the prompt
    - the ask again gives a block not of the form again: the run exits 3 with the line
      `Step 2 stopped the run: its outcome is not of the form asked for. <fault>.` of its own block, followed by the
      path of `02-implementer.response.md`, both responses kept, and `at` of `state.json` holds `asked` true
    - remove from the test that each stop of a step exits 3 its row of a block not of the form, since a step of
      Claude Code always has a known session and is now asked again. The two tests above cover what it checked
- [x] Run `npm test`. The tests added or changed by the tasks above fail and every other test passes, and commit them
- [x] In `scripts/agentrite-outcome.mjs`, give `askAgainRequest` the parameter `fault`, a string or `undefined`, and
  build with it the prompt of "Approach", with the limit of 2000 as a named constant and the writing out by
  `visibleText`. Update its documentation to say both prompts (R2, R3)
- [x] In `scripts/agentrite-orchestrate.mjs`, add `fault: string | undefined` to `Planned` and to its description,
  change the parameter `asked` of `plan` to the `Ran` the ask again asks, or `undefined`, setting `asked` and `fault`
  from it, set `fault: undefined` in `keptStep`, pass the step's `entry` from `runStep` and `runGroup`, and ask again
  on `none` or `malformed` in `execute`. Update the comment on the judging there and the documentation of
  `orchestrate` to name both cases (R1, R4, R5, R6, R7)
- [x] In `scripts/agentrite.mjs`, have `runStep` give `askAgainRequest(round, planned.fault)` for an ask again, and
  say in its documentation and the comment above it that an ask again of a block not of the form is told its fault
  (R2)
- [x] In "How a run ends" of `ORCHESTRATOR.md` (R8):
    - in the list of the cases that stop a run, make the item of a block not of the form say that a single block not
      of the form stops the run only when the step is an ask again or its session is not known, and that more than one
      block always does, as the item of a missing block says for its case
    - rewrite the paragraph of the ask again so that it says which steps are asked again: one whose final response
      holds no block marked `json` or gave no final response, and one whose final response holds exactly one block
      marked `json` that is not an outcome of the form, whether not JSON or JSON not of the form, each when its harness
      exited with 0 and no signal, within its time limit, reported no error and its session is known
    - say the prompt of each kind: for a missing block, as today; for a block not of the form, that the last response
      held a block not of the form, the fault the command found as the stop line gives it after
      `its outcome is not of the form asked for.`, cut to its first 2000 characters, counted as code points, with the
      sentence `The fault was cut to its first 2000 characters.` directly after a cut one, and with every control
      character but the line feed and the tab written as `\x` and two lower-case hexadecimal digits after the cut, as
      the end report writes them, then the request for the outcome as it stands and the request of "The outcome of a
      step". The stop line keeps the fault as it is
    - say that an ask again is never asked again, so one whose final response holds no block, or one not of the form,
      stops the run, with the line `Step <n> stopped the run: its outcome is not of the form asked for. <fault>.` for
      the latter; that one that ran past its time limit, or whose harness failed or reported an error, stops it by
      that whatever its response holds; and that a step whose harness failed, also by an error it reported, or that
      ran past its time limit is not asked again, and neither is one whose final response holds more than one block
      marked `json`
    - in the paragraph on the rerun after `--resume`, say that the rerun is asked again when it gives no outcome or one
      not of the form and its session is known
- [x] Read `COMMANDS.md`, `CONTRACTS.md` and the other parts of `ORCHESTRATOR.md` that speak of the ask again, as "The
  outcome of a step" and "What .orchestrator holds", and confirm that none states that a block not of the form is not
  asked again. Change none of them unless one does, and log in `record.md` what was checked (R8)
- [x] Run `npx agentrite wrap` on `ORCHESTRATOR.md` and the unit's Markdown files, run `npm test` with every test
  passing, and commit the code and the documentation

## Verification

- [x] `npm test` passes at the second commit point, and at the first fails only in the tests the first four tasks add
  or change
- [x] At the second commit point, the end-to-end test of the run of unit 0149's fault shows in the ask again's prompt
  `declines[0].label is no key of a decline. A decline holds finding and reason` unchanged
- [x] `npm run check-changes` passes after the last commit
- [x] No line of the files changed, outside a Markdown table, is longer than
  120 characters

## Commit Points

- [x] `feature-0152 Test the ask again of an outcome not of the form`: the tests of the first four tasks, failing
  where they cover the new behavior
- [x] `feature-0152 Ask again for an outcome not of the form`: the code of `scripts/` and `ORCHESTRATOR.md`, with every
  test passing
