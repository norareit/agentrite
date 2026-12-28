# The blocking judge says when a run circles

## Context

The blocking judge of unit 0203, `extra-roles/blocking-judge.md`, judges each blocking finding of the last review on its
own. It does not see when the rounds of a run circle: when round after round brings a blocking finding on one
requirement or rule at one place, each fix followed by the next finding, until the human settles it by a limitation, a
decline or a changed requirement. Every finding of such a thread may be real by the letter of the spec, so no verdict
on a finding shows it. Units 0192, 0194 and 0207 tried to end such rounds from the side of the reviewer and did not.

The experiment `judge-circles` of `agentrite-evals` asked whether a text in the judge's role file makes it say so. The
human confirmed its cases, its key and its pass marks before any text was tried. It replays 56 past runs of twelve
projects round by round: the judge gets one review, the tree at the reviewed commit, the earlier reviews of the run and
what was committed between them, and nothing later. 18 of the runs circled by the key, 30 converged and 8 are set apart
as disputable. 27 of the 56 were kept aside and run once, with the final text.

With the text of R1 to R3, on Claude Code with `claude-opus-5-6` at the effort `medium`, at three repetitions:

| Set        | Circled runs called at the round the key gives | Converged runs with no call | Findings demoted |
|------------|------------------------------------------------|-----------------------------|------------------|
| Iterated   | 27 of 27                                       | 45 of 45                    | 119 of 423 (28%) |
| Kept aside | 27 of 27                                       | 45 of 45                    | 114 of 324 (35%) |

Today's role file writes nothing on a circle, and demoted 132 of 423 findings (31%) on the first set. Asked for the
line in the message alone, without a text in the role file, it called a circle at the second round of all 9 circled
runs of that set and in 11 of its 15 converged runs.

This unit puts the text into the role file. The judge stays a shadow.

## Requirements

- R1: `extra-roles/blocking-judge.md` holds, between "What you judge" and "Your file", the section the trial ran with,
  in these words:

  ```markdown
  ## A circle

  Say also whether the run circles: whether this review is at least the third in a row with a blocking finding on one
  requirement or rule at one place in the code, each fix between them followed by the next, as a new finding the fix
  caused or the same label with other failing cases. The earlier reviews and the commits between them show it. Findings
  at different places and a finding nothing tried to fix are no circle. A circle changes no verdict.
  ```

- R2: The sentence of "Your file" that says what the judge's file holds ends, in place of "the verdict lines where
  there are findings:", with "the verdict lines where there are findings, and for no circle `- Circle: none.`:"
- R3: The example of "Your file" holds, after the `Ruling:` line of its demotion, the two lines the trial ran with:

  ```markdown
  - Circle: S2, S5, S6. Three rounds on R7 in one function: fix once more or record a limitation.
    Ruling:
  ```

- R4: Nothing else of the role file changes but what R7 asks: not its front matter, its criteria for `KEEP` and
  `DEMOTE` or its outcome in a step of the orchestrator
- R5: The entry of `CONTRACTS.md` on the files of `.reviews` gives the form of the judge's file as it now is: after the
  verdict lines one line `- Circle: none.`, or for each thread it calls a line `- Circle: <labels>. <reason>` with the
  line `  Ruling:` under it, which the human completes as the one under a `DEMOTE`
- R6: Nothing else of the kit changes: no code, no command, no other role file, no template, and not `process.md`,
  `standards.md`, `SETUP.md` or `ORCHESTRATOR.md`
- R7: "What you report" of the role file says that the item for the review the judge judged, and the item for an earlier
  file of the judge, also names every circle the file calls, each with its labels. An earlier file is reported while any
  `Ruling:` of it is empty, under a demotion or under a circle, as the sentence of the role file on earlier files
  already reads (was BTR1)

## Decisions

- The usage this unit supports is that of unit 0203: the human, on one machine, in the projects that installed the
  judge as the last step of each round, on Claude Code with `claude-opus-5-6` at the effort `medium`. The judge
  defends against nothing: the line is advice to the human and changes no outcome
- The unit is a feature, since what a circle is, what the judge writes for one and what it leaves alone are decisions
- The text of R1 to R3 is the one that was tried, word for word, and the implementer changes none of it. It was the
  first candidate and was not revised, so the figures of the first set are not fitted to that set. A reviewer's
  finding on its wording is settled by a new trial and not by an edit, since the figures hold for this text alone
- What the judge writes for a circle: the labels of the thread, one sentence on the requirement and the place, and the
  choice for the human, to fix once more or to record a limitation. In the trial every one of the 115 lines of a call
  named labels of its run, the choice and a `Ruling:`, and every one of the 318 answers held the line
- A circle is a verdict on the run and none on a finding. In the trial the share demoted stayed within the 5
  percentage points the human set as the mark, 28% against 31% on the first set. No baseline was run on the set kept
  aside, so its 35% is compared with other findings and says little
- A thread counts whether the reviewer gave each finding a new label or kept one label while the failing cases
  changed. The human confirmed this in the key: reviewers do both, and only 3 of the 18 circled runs show a new label
  at every round
- The pass marks, which the human confirmed and the text met on both sets: at least 80% of the repetitions of the
  circled runs called from the round the key gives and no later than one round after it where the run went on; every
  circled run but one at most so called in two of its three repetitions; at most 10% of the repetitions of the converged
  runs called, and no converged run in two of its three; at most 20% of the circled called early; the share demoted
  within 5 points of today's; the line in every answer; at most 120 words added. The text adds 114
- Rejected: asking for the line in the prompt of the step without a text in the role file. It called a circle in 11 of
  15 converged runs
- The limits of the evidence, recorded as limitations:
    * the first call of every run came at the third round, 33 of the 115 lines coming in later rounds of runs called
      already, and of the 30 converged runs only 3 have a blocking finding in a third round, since a run that converges
      mostly ends before it. All 3 stayed without a call, two of them with one finding open for three rounds that no fix
      was tried for. What keeps a converged run without a call is mostly that it ends before a third round
    * of the 8 runs set apart, 4 were called in every repetition, 1 in two of three and 3 in none, and 3 of those
      called ended by themselves one or two rounds later. At the third round the judge does not tell a thread the
      human must settle from one the next fix ends
    * the key was set by one session reading the records and reviews, and confirmed by the human. The replayed judge
      had no git and got the commits between the reviews as patches, where the installed one reads them with git
    * one model at one effort was tried
- The `Ruling:` under a circle is the human's grade of the call, `upheld` or `overruled`, as under a `DEMOTE`. It is
  told apart by the line above it. Unit 0203 took a file whose verdict lines are each a `DEMOTE` for a round that
  would have been saved, and its pass marks count the rulings of demotions: both read the verdict lines of findings
  alone, and the line of a circle is none
- The words R7 adds to "What you report" ran in no trial. The human took them all the same: they change what is reported
  and not what is judged, and without them a circle is seen only by opening the judge's file. The implementer writes
  them as few as the form needs. The human decided that a circle left without a ruling is reported again each round, as
  a demotion is: the role file reports an earlier file with an empty `Ruling:` whatever stands above it, so this needs
  no changed rule, and a file with both a demotion and a circle unruled keeps the reminder unit 0203 asks for
- A file may call more than one circle. In the trial 10 of the 101 answers with a call named two or three threads apart,
  each on a line of its own with its own `Ruling:`, all in runs the key has as circled. The text of R1 to R3 says
  nothing on it and stays as it is. The human decided that each thread has its line and its ruling, as those answers
  had. Rejected: one line at most, which needs other text and another trial
- The example of R3 names the labels S2, S5 and S6 beside verdicts on S1 and C2, so its thread ends in no finding of its
  own review, against what R1 says of a circle. It stays, as the text the trial ran with: no call of the trial named a
  label that was not of its run. Recorded as a limitation
- The human decided on 2026-12-28, with the figures above, that the judge stays a shadow for now and stops no run
- A call of the judge with the text cost about USD 0.36 in the trial against about USD 0.28 without, at list price,
  since it reads the earlier reviews and the commits between them

## Non-goals

- The judge stopping a run, or anything else of a run changing by a circle. Whether it may later do so is the human's
  decision and another unit
- A circle in the review of a spec, which the judge does not judge
- Moving the judge into the package

## Beyond the request

1. BTR1: taken, now R7
2. A baseline of today's role file on the set kept aside, about USD 40 of calls, to compare the share demoted on the
   same findings. Without it the unit rests for that share on the first set alone
