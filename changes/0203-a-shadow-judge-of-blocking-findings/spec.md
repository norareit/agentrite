# A shadow judge of blocking findings

## Context

Review rounds keep running out on blocking findings about failures that nobody using the unit would meet. Rewording the
role files of the reviewer and the implementer has not stopped it reliably: units 0192, 0194 and 0201, and the cases
their records hold, are the recent attempts and accounts.

An experiment in `agentrite-evals`, `experiments/judge-blocking-findings/`, asked a separate model, which neither wrote
nor fixes a finding, to say of each finding whether it stays blocking or could be demoted. The prompt that did best,
`prompts/reach-and-harm.txt`, demotes only a failure that supported use does not bring about and whose harm is minor and
recoverable, keeps a broken rule of the standards, the process or the plan, and keeps when in doubt. With Opus 5.5 it
demoted 10 and 9 of 17 edge cases and 1 and 0 of 22 sound findings, in two runs. Fable did better and costs too much,
and Astra did clearly worse. The evidence has limits: the judge saw only the spec and the findings, read no code, was
not part of a merge, and the prompt was written after seeing the cases, so its figures are optimistic.

This unit makes that judge a role that runs as a shadow: it says what it would demote and changes nothing that blocks
and nothing a run does. The human installs it in three projects without a release, notices when a run stops, and
checks whether the shadow would have kept the run from stopping. Whether the judge may later decide anything is judged
by pass marks the human set, and is another unit.

## Requirements

- R1: The kit holds the role file `extra-roles/blocking-judge.md`. It opens with the front matter of a role file, then
  with the instruction to read `process.md` and the project's standards, as "Replacing a role or the standards" of
  `SETUP.md` gives. Its description, which a harness shows to the other agents of a project, names none of its criteria
- R2: The file says that the judge judges each open blocking finding of the last review of the run, as `process.md`
  defines it, as `KEEP` or `DEMOTE` with a reason of one sentence, and judges no other finding. It judges that review
  only when no file of its own names it
- R3: The file gives the criteria of `prompts/reach-and-harm.txt` in meaning:
    * `DEMOTE` asks both that the failure needs conditions nobody using the unit in the usage the spec supports would
      bring about, a broadly worded requirement being read under that usage, and that its harm is minor: noticed and
      easy to recover from had it happened
    * An input a tool accepts is not by itself evidence that someone would supply it, and a failure shown possible is
      not shown to be met
    * A failure that loses or silently changes data, leaves something blocked or weakens a security claim is not minor,
      however unlikely, and is kept
    * Anything else is kept: a failure supported use can meet, and a broken rule of the project's standards, of
      `process.md` or of the plan. In real doubt, the finding is kept
- R4: The judge judges a review against `spec.md` as it stood at the commit that review names, and not as it stands
  later. A task without `spec.md` is judged against its `record.md` as it stood at that commit, as the reviewers saw it
- R5: For each review it judges, also one without a blocking finding, the judge saves one file in the run's own
  directory of
  `.reviews`, as `process.md` gives it for the branch, named `judge-<instant>-<model>.md` by the rules `process.md`
  gives for the name of a review file. It holds nothing but:
    * frontmatter of `commit`, the commit the review names, and `review`, the name of the review's file
    * for each open blocking finding, a line `- <label>: KEEP. <reason>` or `- <label>: DEMOTE. <reason>`, and under
      each `DEMOTE` the line `  Ruling:`, left for the human to complete with `upheld` or `overruled`
- R6: The role file meets the rule of the standards on instruction files, and holds nothing the judge can do without,
  nor anything that `process.md`, the standards, `CONTRACTS.md` or the prompt the command adds to a step already say
  in kit 9.7.0. It keeps what 9.7.0 does not say, as the form of the judge's file and its writing no entry
- R7: The judge changes no file that git tracks, commits nothing and writes no entry in `record.md`. No role of the kit
  is pointed to its files: neither `record.md` nor a review names them
- R8: In a step of the orchestrator, the judge's outcome is `done`, with `questions` and `declines` empty, and its
  `findings` are those of the outcome of the step whose review it judges, with each `id`, `blocking` and `summary`
  unchanged. When it cannot find that outcome, its outcome is `failed`. The role file says that this copy holds also
  when the step judged nothing, and that it wins over the sentence of the command's prompt that `findings` is empty
  for a step that reviewed nothing
- R9: In a step of the orchestrator, `afterwards` holds one item for a review the step judged that has a blocking
  finding: the path of its file and the labels it would demote out of how many blocking findings, or none. It holds one
  item as well for each earlier file of its own in the run with a `Ruling:` line left empty: the path and the labels of
  those demotions. Outside the orchestrator, its final response gives the same
- R10: CONTRACTS.md holds the forms the judge writes and relies on, as its rules on contracts ask: the judge's file
  among the files of `.reviews` (C12), the judge as the one extra role that writes no entry (C23), and the judge's
  reliance on the outcome of the step whose review it judges
- R11: The row of `extra-roles/` in "What the repository holds besides the package" of `CONTRIBUTING.md` names the
  judge beside the security reviewer, as a role not in the package
- R12: Nothing else of the kit changes: no code, no command, no other role file, no template, and not `process.md`,
  `standards.md`, `SETUP.md` or `ORCHESTRATOR.md`
- R13: The last review the judge judges is a merged review, or in a round with no review-merger the review of its
  single reviewer, and the step whose outcome R8 copies is the review-merger's or that reviewer's (was BTR3)

## Decisions

- The usage this unit supports: the human, on one machine, running units of every kind, a task without `spec.md` among
  them, in `agentrite-epic`, `agentrite-variants` and `marvintpa` on kit 9.7.0 as installed, with the orchestrator, in
  the sandbox or on the host, on a unit's branch or a variant's, by definitions whose rounds end with a step of the
  review-merger, as all three do, or with a single reviewer step whose review is not merged, as the kit's default
  definition does. The judge defends against nothing and claims no safety: what it writes is advice to the human that
  changes no outcome
- The unit is a feature, since where the verdicts go, how the judge runs beside a run and what it may write are
  decisions
- It must work with 9.7.0 unchanged, and it does: the orchestrator of 9.7.0 runs any role that `roles` names as a step,
  and `npx agentrite run` starts one by hand. No change to the kit's code is needed
- The file lives in `extra-roles/`, which is not in the package, and not in `roles/`. A shadow whose worth is unproven
  is not shipped to every project, the three projects copy it in any case since nothing is released, and the package,
  `README.md` and `SETUP.md` stay as they are. A later unit that lets the judge decide moves it into the package
- The judge writes no entry in `record.md`, against what "Adding a role" of `SETUP.md` and C23 ask of an extra role.
  The implementer reads `record.md` in full, and the reviewer reads the file of every extra role with an entry and
  judges the work against it: it would read the judge's criteria and might grade by them, which changes what blocks.
  Without an entry, neither reads anything of the judge
- Its verdicts go in the run's own directory of `.reviews`, because it is the only place an agent may write that a unit
  run of the sandbox brings back: a tracked file reaches the roles, and nothing but the command writes in
  `.orchestrator`. The roles of the kit find reviews by the record entries C3 to C5 describe, and none names a file of
  the judge. A role that lists the directory may still come upon one and read it. Recorded as a limitation
- The human keeps the roles and the process small, so the role file is as compact as it can be. R6 points to the rule
  of the standards on instruction files rather than restating it, and the other requirements ask the file to carry
  little:
    * the judge's file holds no `harness`, `model`, `variant` or `kind`: its name gives the model, its directory the
      variant, and it is no review. It holds no line on whether the round was saved, since a file with at least one
      verdict line, each a `DEMOTE`, is one. A file with no verdict line is of a review without a blocking finding,
      which saved no round
    * the judge judges only the last review, and does not catch up on reviews left unjudged. As a step after every
      review, it leaves one unjudged only when it stopped before saving its file, and a resume reruns it on that review
    * the file sets no limit on what the judge reads
- The human chose where the judge runs: a step of the definition directly after the review-merger, or after the
  reviewer in a round without one, as the last step of each round of the repeat. Every round of every unit is then
  judged without the human starting anything, which both pass marks need, and the verdicts on the round that stopped
  a run are there when it stops. A step of a 9.7.0 run cannot be a perfect shadow, and these effects on the run are
  accepted with it:
    * the repeat's `until` is judged on the judge's outcome and no longer on that of the step before it. R8 makes the
      two equal, so the run goes on, ends or stops as before, as long as the judge copies the findings faithfully
    * a failure of the judge's harness or its time limit stops the run, as for any step, and so does an outcome missing
      or not of the form when the one ask again that 9.7.0 makes of a step with a known session fails as well. A
      resume reruns the judge
    * a resume without `--rounds` of a run whose repeat ran out reruns the judge and not the review-merger or the
      reviewer, so a decision of the human recorded since that review is not taken into it. Resuming with `--rounds`
      starts the next round from the implementer, as `ORCHESTRATOR.md` gives, and is not affected
    * each round takes one more step of Opus, of a few minutes. In the experiment a call at list price was about $0.05
      over all its cases and about $0.07 over the fresh ones, without tools, which a step has
  Rejected: running the judge by hand after each run, with `npx agentrite run`. It leaves every run exactly as it is,
  but a run the human does not follow with it goes unjudged, which biases the second pass mark towards the runs that
  stopped
- R8 ends in `failed` when the outcome to copy cannot be found, rather than in an empty list: empty `findings` would let
  `until` hold and end the repeat with findings open, unseen, where a stop is seen and resumed
- The prompt of 9.7.0 tells every step that `findings` is empty for a step that reviewed nothing, which R8 overrides in
  the role file. A model that follows the prompt in spite of it lists none, and a run whose repeat holds
  `"no-findings"` then ends as successful with a blocking finding open. The risk is greatest on a resume without
  `--rounds` of a run whose repeat ran out, where the rerun judge has nothing left to judge. Recorded as a limitation,
  with the advice to resume such a run with `--rounds`, which starts a new round from the implementer
- R13 is in the unit, though none of the three projects has such a round, so that the case is not forgotten when the
  judge becomes a role that ships. A reviewer step whose review is merged is never followed by the judge: the
  review-merger must directly follow it, and the judge follows the review-merger
- The model is Opus 5.5 on Claude Code at the effort `medium`, as in the experiment. A repeat of the experiment at the
  effort `high` did no better, 8 and 8 of 17 edge cases demoted against 10 and 9, with the same sound findings, at a
  higher cost: about $0.07 a call against $0.05 over all cases, and $0.08 against $0.07 over the fresh ones, as the
  experiment's README and its saved results show
- The pass marks the human accepted, for a later unit that may let the judge decide, are counted from the judge's
  files across the three projects, once 20 demotions have a ruling:
    * of the demotions the human ruled on, at most 1 in 10 is `overruled`
    * at least 1 unit in 5 of those run with the judge as a step has a file with at least one verdict line, each a
      `DEMOTE`. The units of the denominator are those with a file of
      the judge, which R5 gives every unit whose run had the judge as a step
  A finding reported again keeps its label within a run (C9), so a label of a run counts once, by its last verdict
- The human rules on a demotion by completing its `Ruling:` line, while the unit is fresh. The items of R9 name the
  file in the end report of the run, whatever ended it, so it is found when a run stops. A judge that saved its file
  and stopped before its outcome left no item, and the next step of the judge in the run names the file by the second
  sentence of R9 until each of its demotions has a ruling. What the reviewers judged against is
  `git show <commit>:changes/<unit>/spec.md`, or `record.md` for a task without one, with the commit of the file
- The files are ignored and stay on the machine they were written on, in each project's `.reviews`. A unit run of the
  sandbox brings them back to the host. Recorded as a limitation, as the reviews themselves are
- What installing takes, in each of the three projects, after the unit is built and without a release: the file copied
  to `roles/blocking-judge.md` and committed, its link to `process.md` changed to one that works from there,
  `"blocking-judge": "roles/blocking-judge.md"` added to `roles` of `agentrite.json`, `npx agentrite refresh` run, and
  the step `{ "role": "blocking-judge", "harness": "claude", "model": "claude-opus-5-5", "effort": "medium" }` added
  directly after the review-merger in the repeat of the project's definition, or after the reviewer of a round without
  one. All three definitions end their rounds with the review-merger today. A copy does not follow later changes of the
  kit's file until the file ships

## Non-goals

- No role that decides: nothing is demoted for real, and what blocks, what `complete` reads and what a run does stay as
  they are
- No change to the role files of the reviewer, the review-merger or the implementer, and none to the kit's code
- No release, and no section of `CHANGELOG.md`
- The installation in the three projects is not part of this unit's work or review. It follows the unit
- No fix of any finding

## Beyond the request

1. A script that counts the pass marks from the judge's files of the given projects. It costs a script and its tests,
   in this repository or in `agentrite-evals`. Without it the human counts them with a few searches, which the fixed
   lines of R5 allow
2. The judge installed in this repository too, in `orchestrator.project.json`. It costs an extra step a round here.
   Without it the kit's own units add no cases, and the 20 demotions take longer to reach
3. BTR3: taken, now R13
4. Each ruled round turned into a case of the experiment in `agentrite-evals`, its spec, findings and key. It costs a
   step for the human or an agent per round. Without it the shadow's evidence stays out of the experiment, which then
   tests the prompt on the cases it was written against
