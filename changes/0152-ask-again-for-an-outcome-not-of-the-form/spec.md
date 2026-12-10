# 0152 The orchestrator asks again for an outcome not of the form

## Context

The orchestrator reads a step's outcome from the one block marked `json` of its final response. Since unit 0088, a
step whose response holds no such block, or whose harness gave no final response, is asked again in its session for
its outcome. A step whose block is there but is not an outcome of the form asked for is not asked again: it stops the
run, and the human has to resume it.

A run of the orchestrator for unit 0149, started at `2026-12-10T12:50:18Z`, stopped that way at step 5, the
implementer in round 2, with exit status 3 and a line that opened with
`Step 5 stopped the run: its outcome is not of the form asked for.` and gave as the fault
`declines[0].label is no key of a decline. A decline holds finding and reason.` The implementer had done its work and
wrote an outcome block whose three declines each held `label` where the form
asks for `finding`. One more turn in the same session, told what was wrong, would have let it correct the block, and
the run would have gone on to stop at its declines for the human, as it should.

A likely contributor is that one thing has three names: `id` of an item of `findings`, `finding` of an item of
`declines`, and the label of a finding in the implementer's role file. Unifying them was not chosen for this unit.

The human decided that an outcome block not of the form is asked again, as a missing block is, and that the ask
again's prompt gives the fault the command found, so that the step can correct it.

## Requirements

1. A step whose final response holds exactly one block marked `json` that is not an outcome of the form asked for,
   whether the block is not JSON or is JSON not of the form, does not stop the run when its harness exited with 0 and
   no signal, within its `timeoutMinutes`, reported no error, the step is no ask again, and its session is known. The
   command runs an ask again after it, as it does for a step whose final response holds no block marked `json`: the
   same role, harness, model, round and `timeoutMinutes`, continuing the step's session, in every harness alike, and
   for a step of a group once every step of the group has ended, in the order of the group
2. The prompt of the ask again of requirement 1 says that the last response held a block marked `json` that is not an
   outcome of the form asked for, gives the fault the command found, and asks for the step's outcome for its work as
   it stands, followed by the request of "The outcome of a step" of `ORCHESTRATOR.md`. The fault is the text that the
   line of a run stopped by that block would give after `its outcome is not of the form asked for.`, so that for the
   run of unit 0149 the prompt holds
   `declines[0].label is no key of a decline. A decline holds finding and reason.` The step's own `prompt` is not
   given to it
3. The prompt of the ask again of a step whose final response holds no block marked `json`, or that gave no final
   response, is as it was before this unit
4. The outcome of the ask again of requirement 1 stands for the step's, as that of any ask again does: the cases of
   "How a run ends" judge it, and so do the step's `stopWhen` and, for the last step of a round, the repeat's `until`,
   and the end report takes it as the step's
5. An ask again is never asked again. An ask again whose final response holds a block marked `json` not of the form
   stops the run, with exit status 3 and the line
   `Step <n> stopped the run: its outcome is not of the form asked for. <fault>.`, `<n>` being the number of the ask
   again and `<fault>` the fault of its own block. An ask again whose final response holds no block marked `json`, or
   more than one, stops the run as before this unit
6. A step whose block is not of the form still stops the run, as before this unit, when its harness exited with a
   status other than 0 or was ended by a signal, when it reported an error that ended the step, when it ran past its
   `timeoutMinutes`, or when its session is not known
7. An ask again of requirement 1 is a step of the run as any ask again is: it has the next number, its lines before
   and after it say that it asked again for the outcome, it has its files in the run's directory while the step it
   asks keeps its own `response.md`, `state.json` holds it with `asked` set to `true`, and its row of the end report
   says `asked again`. The line after the step it asks ends with `an outcome not of the form asked for after
   <duration>`, as the line of such a step does before this unit. A run that stopped at such an ask again is resumed
   at the step it asked, as a run stopped at any ask again is
8. "How a run ends" of `ORCHESTRATOR.md` says which steps are asked again, with that of requirement 1 among them, what
   the prompt of each kind of ask again holds, and that a step whose final response holds more than one block marked
   `json` is not asked again
9. Unit tests show that a step with an outcome block not of the form is asked again with a prompt that holds the fault,
   for a block that is not JSON and for one that is JSON not of the form, and that the run goes on by the ask again's
   outcome. They show that an ask again whose block is again not of the form stops the run with the line of
   requirement 5, and that a step with a block not of the form whose session is not known stops the run
10. An end-to-end test with the fake harness of the orchestrator's tests runs a step whose first response holds an
    outcome block not of the form and whose ask again gives an outcome of the form, and shows that the ask again's
    prompt holds the fault and that the run goes on by that outcome

## Decisions

- **A block not of the form is asked again, and several blocks are not.** The human decided the case of a block not
  of the form. A response with more than one block marked `json` is its sibling, but which block was meant is a
  question the command cannot answer from the fault, and no run has been seen to stop that way. Keeping it out keeps
  the unit to what was observed, and it is item 1 of "Beyond the request"
- **The prompt gives the fault in the words of the stop line.** The stop line's fault names the path in the block and
  what the form holds there, which is what the step needs to correct it. Writing it a second way would be a second
  text to keep true with the first. A prompt that only says the block was not of the form, as was the alternative,
  leaves the step to guess, and would likely give the same block again
- **The other rules of the ask again stay.** An ask again is never asked again, so a step cannot loop on a block it
  keeps getting wrong. A step whose harness failed, reported an error or ran out of time is not asked again, since it
  did not finish. An ask again needs the step's session, since a new session would not know the work it is asked
  about
- **`COMMANDS.md` does not change.** It describes the ask again only by `asked` of `state.json`, and gives exit status
  3 for a stopped run, which hold as they are. What a reader sees of the ask again, its lines, its prompt and the
  cases that stop a run, is in `ORCHESTRATOR.md`
- **The vocabulary of a finding's label stays.** The human did not choose to unify `id`, `finding` and the label of
  the implementer's role file. It is item 2 of "Beyond the request"

## Non-goals

- A response with more than one block marked `json` is not asked again
- The names of a finding's label in the outcome and in the role files do not change
- An ask again is not asked again, whatever its response holds
- A run that stopped before this unit at a block not of the form is not changed: it is resumed as before

## Beyond the request

1. Ask again a step whose final response holds more than one block marked `json`, with a prompt that says how many
   blocks it held and that the outcome is one block. It would cost a case in the judging of a step, a third prompt,
   its tests and a sentence of `ORCHESTRATOR.md`. Without it, such a step stops the run with a line that says how
   many blocks it held, and the human resumes it, which is cheap and has not been seen to happen
2. Give a finding's label one name in the outcome and in the role files, as renaming `finding` of a decline and `id`
   of a finding to one key, or naming the key in `roles/implementer.md` where it speaks of the label. It would cost a
   change of the form of an outcome, which every role's step and the runs kept from before read, or a line of the
   implementer's role file, which is paid for at every reading. Without it, a step that writes the wrong key is asked
   again by this unit and told the key the form holds
