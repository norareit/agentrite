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
   line of a run stopped by that block would give after `its outcome is not of the form asked for.`, written in the
   prompt as follows, and only in the prompt:
    * A fault longer than 2000 characters, counted as Unicode code points, is cut to its first 2000, and the prompt
      says directly after it `The fault was cut to its first 2000 characters.`
    * Every control character of the fault but the line break and the tab, U+0000 to U+001F, U+007F and U+0080 to
      U+009F, is then written as `\x` and its two hexadecimal digits in lower case, as `\x00`, as the end report of
      the orchestrator writes them

   The fault takes at most 8000 bytes of the prompt, whatever the block held, which keeps the prompt well below the
   limit on the size of one argument of a program. A fault of at most 2000 characters and no such control character
   is given unchanged, so that for the run of unit 0149 the prompt holds
   `declines[0].label is no key of a decline. A decline holds finding and reason.` The step's own `prompt` is not
   given to it
3. The prompt of the ask again of a step whose final response holds no block marked `json`, or that gave no final
   response, is as it was before this unit
4. The outcome of the ask again of requirement 1 stands for the step's, as that of any ask again does: the cases of
   "How a run ends" judge it, and so do the step's `stopWhen` and, for the last step of a round, the repeat's `until`,
   and the end report takes it as the step's
5. An ask again is never asked again. An ask again whose harness exited with 0 and no signal, within its
   `timeoutMinutes`, and reported no error, and whose final response holds a block marked `json` not of the form,
   stops the run with exit status 3 and the line
   `Step <n> stopped the run: its outcome is not of the form asked for. <fault>.`, `<n>` being the number of the ask
   again and `<fault>` the fault of its own block, written as before this unit. An ask again that ran past its
   `timeoutMinutes` stops the run by its time limit, and one whose harness otherwise did not end so, exiting with a
   status other than 0, ended by a signal or reporting an error, stops it by the failure of its harness, both as before
   this unit, whatever its final response holds. An ask again whose final response holds no block marked `json`, or
   more than one, stops the run as before this unit. In a group, an ask again of requirement 1 whose block is not of
   the form is one more step that stopped the run, and the rules of a group stay as before this unit: the first step
   that stopped the run, in the order of the group, gives the line of the stop, and the other steps that stopped it
   are reported as before this unit
6. A step whose block is not of the form still stops the run, as before this unit, when its harness exited with a
   status other than 0 or was ended by a signal, when it reported an error that ended the step, when it ran past its
   `timeoutMinutes`, or when its session is not known
7. An ask again of requirement 1 is a step of the run as any ask again is: it has the next number, its lines before
   and after it say that it asked again for the outcome, it has its files in the run's directory while the step it
   asks keeps its own `response.md`, `state.json` holds it with `asked` set to `true`, and its row of the end report
   says `asked again`. The line after the step it asks ends with `an outcome not of the form asked for after
   <duration>`, as the line of such a step does before this unit. A run that stopped at such an ask again is resumed
   at the step it asked, as a run stopped at any ask again is. A run that a step of a group stopped is resumed at the
   group, and the resume reruns the steps of the group that a resume reruns before this unit, the step that an ask
   again asked standing for the ask again
8. "How a run ends" of `ORCHESTRATOR.md` says which steps are asked again, with that of requirement 1 among them, what
   the prompt of each kind of ask again holds, the fault cut and its control characters written as requirement 2
   says, and that a step whose final response holds more than one block marked `json` is not asked again. Its
   paragraph on the rerun after `--resume` says that the rerun is asked again when its outcome is not of the form, as
   by requirement 1, as it is when it gives no outcome
9. Unit tests show that a step with an outcome block not of the form is asked again with a prompt that holds the fault,
   for a block that is not JSON and for one that is JSON not of the form, and that the run goes on by the ask again's
   outcome. They show that an ask again whose block is again not of the form stops the run with the line of
   requirement 5, that an ask again whose block is not of the form and whose harness exited with a status other than
   0 stops the run by the failure of its harness, and that a step with a block not of the form whose session is not
   known stops the run. They show that the prompt writes a NUL and an escape character of the fault as `\x00` and
   `\x1b`, that a fault of more than 2000 characters is cut to its first 2000 with the sentence of requirement 2 after
   it, and that one of 2000 characters is not cut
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
- **In the prompt the fault is cut and its control characters are written out.** The fault can carry text of the
  block, a key or a value, of any length and with any character. The prompt of an ask again is passed to the harness
  as an argument of a program, which cannot hold a NUL and is limited in size, so a fault given unchanged could keep
  the ask again from starting for a block requirement 1 covers. On Linux the limit on one argument is 32 pages, 128
  KiB with 4 KiB pages, and the bound of 8000 bytes on the fault keeps the prompt well below it. The human chose to cut
  the fault at 2000 characters, which bounds its size whatever the block held, and to write its control characters as
  the kit already writes them on the terminal, so that every block requirement 1 covers gets its ask again. The cut
  is made before the control characters are written out, so that no `\x` and its digits is cut in two. Passing the
  prompt in a file or on the standard input, the alternative, would change how every harness is started for one case
  of one prompt. The stop line keeps the fault as before this unit, since it is written to the terminal and the
  record of the run and not passed as an argument
- **A long key or value can crowd out the guidance, as a recorded limitation.** The cut does not keep the validator's
  own words: the fault names a rejected key or value before it says what the form holds there, so a very long key or
  value can leave the ask again only the cut fault, a prefix of that key or value, and the sentence that it was cut.
  The human chose to keep the cut as it is. Such a step still gets its ask again, and an ask again that gives a block
  not of the form again stops the run, as requirement 5 says
- **A harness that failed comes before the form of the response.** An ask again that ran past its time is reported
  by its time limit, and one whose harness otherwise failed or reported an error by the failure of its harness, as
  every step is before this unit, also when its response holds a block not of the form. The time limit and the
  failure say more of what went wrong than the form of the block, and the human chose to keep them first, each under
  its own stop reason
- **The rules of a group stay.** In a group, which step gives the line of the stop, how the other steps that stopped
  the run are reported and which steps a resume reruns stay as before this unit, and an ask again whose block is not
  of the form is one more step that stopped the run. A rule of its own for this case would make the report of a
  group depend on which kind of stop a step met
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
