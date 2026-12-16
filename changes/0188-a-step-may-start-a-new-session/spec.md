# A step may start a new session

## Context

Within one run, a step of a role, a harness and a model that already ran continues that step's session, so that a
later round has the context of the earlier ones. The sessions of units 0179, 0180 and 0181 suggest that this costs more
than it gives:

- In every later round, the implementer and the Claude reviewer read nearly all the same files again: the files had
  changed between rounds, and compaction had summarized the earlier copies
- The history a session carries is paid for again at every turn of a later round, and brings a round close to the
  compaction limit of 300k from its start. The implementer of 0181 started its later rounds at 81k, 254k and 258k
  tokens, and compacted a minute into the last of them. Its Claude reviewer started its second round at 221k. A new
  session starts at about 30k
- Reopening a session is itself cheap, since the cache of its history had not expired between rounds

This does not prove that a new session is better: whether a new session loses track of what earlier rounds decided does
not show in token counts. The human wants to compare both ways on the same unit, as two variants that each run their
own definition through `--definition`, before deciding anything for the default.

## Requirements

1. A step of a definition may hold the key `session`, whose only value is `"new"`. Any step may hold it, in a repeat,
   in a group or in neither. A definition in which a step holds `session` with another value is refused before
   anything runs, as one with a value of another form is
2. A step that holds `"session": "new"` starts a new session of its harness each time it starts, and continues no
   session, whichever steps of its role, harness and model ran before it
3. An ask again of such a step continues the session of the step it asks, as it does for any step
4. A resume that reruns such a step starts a new session for it
5. A step that does not hold `session` continues the session of the last step of its role, harness and model that ran,
   in the run or in the run it resumes, a step that holds `"session": "new"` among them, as a step continues one today.
   A definition in which no step holds `session` runs exactly as it did before this unit
6. The kit's default definition holds no `session`
7. `ORCHESTRATOR.md` describes the key among the keys a step may hold, and its rule on continuing sessions names the
   exception, with what an ask again and a resume do

## Decisions

- **The usage supported.** A developer who writes a definition gives the key to the steps that are to start anew, to
  compare the usage and the outcome of runs with and without it, as variants of one unit or as runs of different units.
  The unit makes the comparison possible and decides nothing on which way is better
- **The key is `session` with the one value `"new"`**, a string as `stopWhen` holds one, rather than a boolean such as
  `"newSession": true`. It reads as what the step's session is, and leaves room for another value, such as a new
  session at each commit point of a step, without a second key. A key of the whole definition was rejected: a key per
  step lets the developer start anew only the implementer, or only the reviewers, and compare those apart
- **A new session at each start of the step, and not at each round.** The rule then holds the same for a step outside a
  repeat, as two steps of one role, harness and model in a row, and needs no notion of a round
- **An ask again continues the session.** It asks the session for the outcome its final response left out, which a new
  session does not have
- **A rerun of a resume starts anew**, as a start of the step does. Continuing there would mix the carried history into
  a run meant to show what new sessions do. What the stopped step did is in its commits, its entries in `record.md`
  and the working tree, which the new session reads as any session does. Limitation: a step stopped in the middle of
  its work, as by its time limit, is rerun without the reasoning it had reached
- **The command adds nothing to the prompt of a new session.** A step in a repeat is already told its round and the
  most rounds, and the roles already take what earlier rounds decided from files: the implementer its findings from the
  last review of its run under `.reviews` and the human's decisions from `record.md`, the reviewer the last review of
  its run for its delta review, and both the ticked tasks of `plan.md`. A sentence for it would change what the
  orchestrator adds to a prompt and cost words in every such prompt, for a gap nobody has seen. If the comparison shows
  new sessions losing track, that is a unit of its own
- **`state.json` is unchanged.** Its `sessions` keeps, per role, harness and model, the last session, which is what a
  step that continues and a resume need. The usage of each session is compared through the session trace, which
  `agentrite log` writes with the session's unit, variant and role, and which harness-telemetry reads: every session of
  a step of the kit's roles writes an entry with it. Keeping every session in `state.json` is BTR1
- **Two steps of one role, harness and model in one group stay refused**, also when both hold `"session": "new"`. They
  would no longer share a session, but as reviewers they could still write files of one name under `.reviews`, and no
  definition needs them
- **No `supersedes`.** Unit 0133, cancelled, split one step into several sessions at its commit points, with an outcome
  of its own, and was cancelled because the compaction at 300k kept the context of a step low enough. This unit does
  not split a step: it ends the history carried from one step to a later one, which 0133 did not touch, so it does not
  take up 0133's idea

## Non-goals

- Changing the kit's default definition, or deciding which way is better
- A new session within a step, at its commit points or at a size of its context, as 0133 had
- A tool that compares the usage of two runs: harness-telemetry and the session trace give it
- Keeping the variants of a unit apart, which units 0179, 0180 and 0181 cover

## Beyond the request

1. `state.json` keeps every session the run started, each with the number of its step, rather than the last per role,
   harness and model. It costs a change to the form of `state.json`, which `agentrite runs` and a resume read, and
   their tests. Without it, the sessions of one step are found through the session trace by unit, variant and role,
   which tells the rounds of a step apart only by their time
2. The line the command prints before a step says that the step starts a new session. It costs a word in that line and
   its tests. Without it, the run's `definition.json` shows which steps hold the key
