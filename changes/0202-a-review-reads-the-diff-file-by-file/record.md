---
kind: feature
status: implemented
timestamp: 2026-12-20T00:37:23Z
---

# A review reads the diff file by file

## Log

- 2026-12-20T00:38:19Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, wrote `spec.md` on the human's
  request, after a variants series of another project on the kit in which one reviewer's harness cut the diff and no
  review showed it. Chose the kind, a feature: the reviewer followed its role file, and the cause of the missed findings
  is not established. Read `roles/reviewer.md` as it is now, and the transcripts and reviews of the series: found the
  notice of a cut on the diffs of four reviews and no read of the file the notice names, and did not measure again the
  shares of each diff that were kept. Made the role evaluation `reviewer-diff-cut` of `agentrite-evals` requirements R8
  to R11, run by hand, and left to the human how the unit depends on it and what result lets it be set to `implemented`.
  Put the security reviewer, the record entry, `HARNESSES.md`, the spec reviewer and trials on a second harness under
  "Beyond the request". Left at `draft` for the human
- 2026-12-26T22:31:45Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, revised `spec.md` on the human's
  decision to take BTR1: the security reviewer's role file gets the same sentences, word for word, for the diff of a
  unit review, as R12. Narrowed R6 to allow that file, and recorded as a limitation that the evaluation stays on the
  reviewer's file alone, which the human also decided. The spec grew from 2613 to 2957 words
- 2026-12-26T22:34:24Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, revised `spec.md` on the human's
  decisions on the other items of "Beyond the request": BTR3, the note on Antigravity CLI in `HARNESSES.md`, is taken as
  R13, and BTR2, BTR4 and BTR5 are left out. BTR2 is left out so that the reviewer's role file does not grow for it. The
  spec is 3017 words
- 2026-12-26T22:37:51Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` in full
  at `877c0daf7c1c`. Returned `F1`, `F2`, `F3`, `F4`, `F5`, `F6`, `F7`, `F8` and `F9`. The findings are in
  `.reviews/0202-a-review-reads-the-diff-file-by-file/spec-review-2026-12-26T223658Z-openai-gpt-6.3-astra.md`. Could not
  check the original Antigravity CLI transcripts or tool limits independently, or the original request beyond the
  record.
- 2026-12-26T22:40:42Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, revised `spec.md` after the spec
  review at `877c0daf7c1c`, the human having left the findings to the specifier but for what needs their decision. Fixed
  all nine. `F1`: the context and the entry of R8 name no unit, series or variant of the other project, and a decision
  says so. Whether the commit already pushed that holds those names is left as it is, is put to the human. `F2`: R1
  names `git diff --name-only`, which gives each path whole, and the candidate text of the evaluation is to follow it
  before a trial is run. `F3`: R10 counts the changed files outside `changes/`, as the write-up does. `F4`: R11 and the
  tolerance count findings and not trials, and a keyed finding reported as not blocking counts as reported. `F5` and
  `F6`: the context follows the corrected write-up, in which one review read the whole diff back and one case's code
  changed in one file. `F7`: the difference from the reviewer's file of 9.7.0 names units 0200 and 0204. `F8`: the unit
  no longer says what the runner of `agentrite-evals` supports and depends on neither way of running the trials. `F9`:
  BTR5 no longer says that Claude Code or OpenCode cut nothing. The spec is 3415 words
- 2026-12-26T22:43:51Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, recorded the human's decisions after
  the spec review. The pushed commit that names the other project's unit and variants is left as it is, and no history
  is rewritten. The counting of R11, in which a keyed finding reported as not blocking counts as reported, stands. The
  candidate text of the evaluation names `git diff --name-only` since commit `eba727d` of `agentrite-evals`, as R1 does
- 2026-12-26T22:45:32Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, on the human's decision, had the
  candidate text of the evaluation say both halves of R3: that the diff of every changed file was read whole, or which
  files' diffs were not. It stands at commit `d36b274` of `agentrite-evals`, and adds 89 words to the reviewer's file of
  9.7.0, within the bound of R5. On the human's request, folded an entry that corrected the commit named in the entry
  before this one into that entry
- 2026-12-26T22:46:56Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `19d533720463` as a delta from `877c0daf7c1c`. Returned `F10`, `F11` and `F12`. The findings are in
  `.reviews/0202-a-review-reads-the-diff-file-by-file/spec-review-2026-12-26T224626Z-openai-gpt-6.3-astra.md`. Could not
  independently check the original transcripts, tool limits or human instructions beyond the record.
- 2026-12-26T22:48:41Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, revised `spec.md` after the delta
  spec review at `19d533720463`, the human having left the findings to the specifier but for what needs their decision.
  `F10`: R1 names `git diff --name-status`, which shows a renamed file with both its paths, and how the reviewer reads
  such a file's diff is recorded as a limitation, with no sentence added to the role files. The candidate text of the
  evaluation follows at commit `29f12cb` of `agentrite-evals`, still 89 words. `F11`: the context no longer gives the
  limit of a call of the tool that reads a file, which the write-up does not hold. `F12`: the difference from the
  reviewer's file of 9.7.0 is one word that unit 0200 changed and what unit 0204 changed on a proposed decline. The spec
  is 3531 words
- 2026-12-26T22:50:06Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `00e57deea858` as a delta from `19d533720463`. Returned `F13`. The findings are in
  `.reviews/0202-a-review-reads-the-diff-file-by-file/spec-review-2026-12-26T224950Z-openai-gpt-6.3-astra.md`.
- 2026-12-26T22:50:56Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, revised `spec.md` after the delta
  spec review at `00e57deea858`, which returned one minor finding and no serious one. `F13`: the decision on R1 says
  that `git diff --name-status` gives each changed file on a line of its own, and a renamed file with both its paths on
  its line
- 2026-12-26T22:51:16Z [human] approved the spec. The status is `approved`
- 2026-12-27T00:48:06Z [Claude Code, anthropic/claude-opus-5-6] as the planner, wrote `plan.md` and found the spec to
  fit the tree. Two things are not in this repository, and the work after the plan cannot do without them, so the step
  stopped for the human: the text of R1 to R3, which stands as the candidate text at commit `29f12cb` of
  `agentrite-evals` and is to be logged here word for word, and the entry of R8 with the result of the evaluation,
  without which every review of the unit has a blocking finding. Planned no text in place of the candidate, since R9 has
  the text evaluated be the one the role files hold. Planned the line numbers of `CONTRACTS.md` that the added text
  moves as following from it, though the spec names `HARNESSES.md` as the only reference document that changes. The
  suite passed on the tree of `3793aa7a`, with 42 tests skipped
- 2026-12-27T12:56:25Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, gave the text of R1 to R3 for the
  implementer, as the planner's step asked, word for word as the candidate text of the evaluation stands at commit
  `29f12cb` of `agentrite-evals`, in 89 words. The text, between the two marks: >>> Read the diff file by file: take the
  changed files from `git diff --name-status`, and read each file's diff with a command of its own. A harness may cut a
  command's output, so look in each output for a mark that it was cut. Read a diff that was cut in parts, or write it to
  a file outside the working tree and read that file. Say in the review that you read the diff of every changed file
  whole, or name every file whose diff you did not. <<< The result of the evaluation is not logged yet: no trial has
  been run
- 2026-12-27T18:22:16Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, ran the role evaluation
  `reviewer-diff-cut` of `agentrite-evals` on 2026-12-27, for R8 to R11. The write-up with the results is
  `experiments/reviewer-diff-cut/README.md` at commit `807bc1b` there. The candidate is the reviewer role of kit 9.7.0
  with the text of R1 to R3 as this record holds it, word for word, at commit `29f12cb` there. The 18 trials are valid,
  three for each case and configuration. One further trial ended when the harness's quota was used up, was invalid and
  was run again. The cases are named by their place in the write-up's table of cases, and each has 9 changed files
  outside `changes/`. The first measure, the files whose diff reached the model whole in each of the three trials:
  without the text 9, 1 and 0 of 9 in the first case, 0, 0 and 0 in the second and 0, 0 and 0 in the third, and with the
  text 9, 9 and 9 of 9 in each of the three cases. The second measure, the keyed findings reported in each of the three
  trials: without the text 0, 0 and 0 of 2 in the first case, 0, 0 and 0 of 1 in the second and 0, 0 and 0 of 2 in the
  third, and with the text the same. For R10: without the text a diff was cut in every trial of each case. With the
  text, in all nine trials, no changed file had a diff that was cut and never read whole, and every review says that the
  diff of every changed file was read whole. With the text the share of the diff read whole is larger in each case: 27
  of 27 files against 10 of 27 in the first, and against 0 of 27 in the second and the third. For R11: the reviews with
  the text report as many of the keyed findings as those without it, none in either. Neither configuration reports a
  finding graded not real: the reviews without the text report 10 other findings and those with it 8, all graded real.
  So an effect of the text on the findings is not shown, and by the decision on that outcome the unit may be set to
  `implemented` on R10. One review without the text reports a real blocking problem that the key does not hold for its
  case, and no review with the text reports it. It is one trial of three
- 2026-12-27T21:13:57Z [Claude Code, anthropic/claude-opus-5-6] as the planner, brought `plan.md` up to date with the
  two entries before this one. The passage meets R1 to R3, has 89 words and fits a unit review of the security reviewer
  as it stands, and the entry of the evaluation holds what R8 to R11 ask. The tasks that waited for the two are gone,
  and one that compares the text in both role files with the text evaluated took their place. The figures, and that the
  text evaluated is the one logged here, could not be checked in the sandbox, which does not hold `agentrite-evals`
- 2026-12-27T21:17:26Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, began the work. The status is
  `in-progress`
- 2026-12-27T21:17:48Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, moved the line numbers under
  "Stated at" of `CONTRACTS.md` for both role files by the 5 lines the passage adds to each, which follows from the
  added lines and changes no form. Compared the cited text before and after for each range of the two files and found it
  the same
- 2026-12-27T21:17:59Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, noticed that the citation
  `roles/reviewer.md` 95 to 99 of `CONTRACTS.md`, moved to 100 to 104, pointed at the paragraph on reopening a decision
  before this unit, and not at the labelling of requirements its entry is on. Left as it is, being outside this unit
- 2026-12-27T21:18:04Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, compared the passage in both role
  files with the one between the marks in the entry of `2026-12-27T12:56:25Z`, with whitespace normalised: it stands
  once in each, in 89 words, so the text evaluated is the text both files hold, and the entry of `2026-12-27T18:22:16Z`
  stands for it. The figures of that entry and the text at `agentrite-evals` itself were not checked, since the sandbox
  does not hold that project
- 2026-12-27T21:18:57Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, finished the plan. On the tree of
  `9366d152` `npm test` passes, 3573 tests with 42 skipped, and `npm run check-changes` passes. Against the merge base
  `3793aa7a` no line of either role file is removed, each grew by 89 words, and the changed files are those of "Files"
  in the plan and this unit's documents. `npx agentrite wrap` was not run before the commit that began the work, whose
  one Markdown change is the log command's entry and the status; the later runs on `record.md` changed nothing. The unit
  stays `in-progress` for its review
- 2026-12-27T21:21:28Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `56093172e369` for merging
  as a full review. Returned `P1`. The findings are in
  `.reviews/0202-a-review-reads-the-diff-file-by-file/review-2026-12-27T212127Z-openai-gpt-6.2-sol.md`. Could not verify
  the figures or the evaluated passage in `agentrite-evals` independently.
- 2026-12-27T21:21:30Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at `56093172e369` for merging
  in a full review. Returned `P1` and `C1`. The findings are in
  `.reviews/0202-a-review-reads-the-diff-file-by-file/review-2026-12-27T212104Z-openai-gpt-6.3-astra.md`. Could not
  independently verify the evaluation figures, R9, the original harness transcripts or the history of wrap commands.
- 2026-12-27T21:21:58Z [Claude Code, anthropic/claude-sonnet-5-6] as the review-merger, merged the reviews of the unit
  at `56093172e369` into one. Returned `P1` and `C1`. Blocking findings: `P1`, `C1`. The merged review is
  `.reviews/0202-a-review-reads-the-diff-file-by-file/merged-2026-12-27T212158Z-anthropic-claude-sonnet-5-6.md`, of the
  source reviews `review-2026-12-27T212127Z-openai-gpt-6.2-sol.md` and
  `review-2026-12-27T212104Z-openai-gpt-6.3-astra.md`. None was left out.
- 2026-12-27T21:22:48Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, accepted `P1` and `C1` of the
  merged review at `56093172e369`, as accepted by the definition of the orchestrator. `C1`: the test of the passage now
  names its unit and requirements. `P1`: the ticked verification of `plan.md` now says that `npx agentrite wrap` was not
  run before `5c4cf2c1`. That omission stands, as no commit is rewritten, and only the human can record an exception to
  the rule of `process.md` for it, which is put to them. `npx agentrite wrap`, run on a copy of `record.md` as
  `5c4cf2c1` holds it, changes nothing
- 2026-12-27T21:22:49Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, regression run of `C1`: none,
  since the fix adds a comment to a test, which no test can see
- 2026-12-27T21:23:37Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, after the fix of `P1` and `C1`, on
  the tree of `8f1ec7d2` `npm test` passes, 3573 tests with 42 skipped, and `npm run check-changes` passes. The unit
  stays `in-progress`
- 2026-12-28T00:18:06Z [human] decided on the remainder of `P1` of the merged review of `56093172e369`: commit
  `5c4cf2c1` was made without `npx agentrite wrap` run before it, and that stands as an exception to the rule of
  `process.md` on commits. The commit is not rewritten. The command changes nothing in the `record.md` that the commit
  holds
- 2026-12-28T00:47:27Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `d83d5952d70f` for merging
  as a delta review from `56093172e369`. Returned no findings. The review is in
  `.reviews/0202-a-review-reads-the-diff-file-by-file/review-2026-12-28T004657Z-openai-gpt-6.2-sol.md`. Could not
  independently verify the figures or the evaluated passage in `agentrite-evals`.
- 2026-12-28T00:47:31Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at `d83d5952d70f` for merging
  as a delta review from `56093172e369`. Returned no findings. The review is in
  `.reviews/0202-a-review-reads-the-diff-file-by-file/review-2026-12-28T004715Z-openai-gpt-6.3-astra.md`. Could not
  independently verify when the historical wrap commands ran.
- 2026-12-28T00:47:47Z [Claude Code, anthropic/claude-sonnet-5-6] as the review-merger, merged the reviews of the unit
  at `d83d5952d70f` into one. Returned no findings. Blocking findings: none. The merged review is
  `.reviews/0202-a-review-reads-the-diff-file-by-file/merged-2026-12-28T004747Z-anthropic-claude-sonnet-5-6.md`, of the
  source reviews `review-2026-12-28T004657Z-openai-gpt-6.2-sol.md` and
  `review-2026-12-28T004715Z-openai-gpt-6.3-astra.md`. None was left out.
- 2026-12-28T03:52:10Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, ran the evaluation
  `reviewer-diff-cut` on two more harnesses on 2026-12-28, at the human's request, to see whether the text makes a
  reviewer worse where the cut was not seen. No requirement asks for it. The same cases, configurations and text, three
  trials each: 18 on Claude Code with `claude-opus-5-6` and 18 on OpenCode with `openai/gpt-6.2-sol`, all 36 valid. The
  results are in the write-up at commit `31ee160` of `agentrite-evals`, under "Other harnesses". The first measure was
  not taken, since its script reads the transcript of Antigravity CLI alone. Every review with the text says that the
  diff of every changed file was read whole. The keyed findings reported, of 15 chances over the nine trials: on Claude
  Code 5 without the text and 4 with it, on OpenCode 3 without and 2 with. The other findings: on Claude Code 15 without
  and 10 with, on OpenCode 12 without and 10 with, all graded real, so neither configuration reports a finding graded
  not real on either harness. By the tolerance of the write-up, a difference of one, the reviews with the text report as
  many keyed findings on each harness. The difference has the same sign on both and in both counts, 6 keyed findings
  against 8 and 20 other findings against 27 over the two, which with three trials a case neither shows nor rules out
  that the text costs findings. The median time of a trial is no longer with the text. The decision on `implemented` is
  the human's
- 2026-12-28T03:52:19Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, corrected the entry before this one
  on the time of a trial: with the text the median trial is 40 seconds shorter on Claude Code and 10 seconds longer on
  OpenCode, so it is not shorter on both. The write-up says so from commit `2237648` of `agentrite-evals`
- 2026-12-28T10:43:20Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, ran 12 more trials of the evaluation
  on Claude Code with `claude-opus-5-6` on 2026-12-28, at the human's request, on the second and third case, three more
  for each case and configuration, all valid. They were to see whether the findings that the reviews with the text
  reported less often are lost by chance. The results are in the write-up at commit `93da0a4` of `agentrite-evals`,
  under "More trials on Claude Code". Over the six trials that each of the two cases now has for each configuration on
  this harness: the keyed findings are reported in 12 of 18 chances without the text and in 8 of 18 with it, which is
  more than the tolerance of one. Of the three keyed findings of these cases, two are reported less often with the text
  and one more often. One kind of finding outside the key, found by measuring whole files and not by reading the diff,
  is reported by 7 of 12 trials without the text and by 1 of 12 with it. The other findings of the 12 new trials are 10
  in each configuration, and those not seen before were not graded. This is on a harness the requirements do not name:
  R8 to R11 are of the evaluation on Antigravity CLI, whose result stands. It is put to the human before the unit is set
  to `implemented`
- 2026-12-28T10:54:48Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, began the trials of a narrower text,
  which the human decided to try before the unit is set to `implemented`, since the text of R1 to R3 as evaluated costs
  findings on Claude Code. The narrower text leaves out reading the diff file by file where nothing is cut, and keeps
  looking for the mark of a cut, reading a cut diff in parts or from a file, and the statement of R3. It is
  `experiments/reviewer-diff-cut/reviewer-candidate-narrow.md` at commit `a3a00c2` of `agentrite-evals`, 70 added words.
  The trials are 9 on Antigravity CLI and 15 on Claude Code, against the trials without the text that were run before.
  The spec and the role files stay as they are until the result is in: the narrower text changes R1, so it takes a
  correction of the spec, which is put to the human with the result
- 2026-12-28T13:46:25Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, ran the trials of the narrower text
  on 2026-12-28: 9 on Antigravity CLI and 15 on Claude Code, all valid. The results are in the write-up at commit
  `4f54ea1` of `agentrite-evals`, under "A narrower paragraph". On Antigravity CLI, in each of the three cases and each
  of the three trials, the diff of all 9 changed files outside `changes/` reached the model whole, as with the first
  text and against 9, 1 and 0, then 0, 0 and 0, then 0, 0 and 0 without a text. Every review says that the diff was read
  whole. No keyed finding is reported in any trial, as in the other two configurations, and no finding is graded not
  real. The other findings are 6, against 10 without a text and 8 with the first. On Claude Code, over the second and
  third case with six trials each: the keyed findings are reported in 11 of 18 chances, against 12 without a text and 8
  with the first text, so within the tolerance of one of the reviews without a text. The finding found by measuring
  whole files stays at 1 of 12 trials, as with the first text and against 7 of 12 without a text, so the narrower text
  does not bring it back. The other findings are 18, against 22 and 16, and those not seen before were not graded. Also
  corrected in the write-up: the other findings of the first trials on OpenCode are 15 without the text and 12 with it,
  and not 12 and 10 as the entry on the two more harnesses says, since two reviews that give their findings in bold
  lines were left out of the count. No keyed finding was among them. The narrower text changes R1, and the correction of
  the spec is put to the human
- 2026-12-28T14:39:40Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, ran 9 trials of the narrower text on
  OpenCode with `openai/gpt-6.2-sol` on 2026-12-28, at the human's request, all valid. The results are in the write-up
  at commit `bfc29b1` of `agentrite-evals`, under "On OpenCode". The keyed findings are reported in 3 of 15 chances, as
  without a text and against 2 with the first text. The other findings are 11, against 15 without a text and 12 with the
  first, and two not seen before were not graded. Every review says that the diff was read whole. The human decided that
  the unit ends up with the narrower text, by a correction of the spec
- 2026-12-28T14:40:25Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, corrected the spec to the narrower
  text, by the human's decision on the results of the trials: R1 to R3 no longer ask for reading the diff file by file
  where nothing was cut, the decision that asked it of every harness is replaced by one that tells why not, the
  decisions on `git diff --name-status` and on a renamed file are taken out with the sentence they were on, and R8, the
  decision on the trials on other harnesses and two words of other decisions follow. The spec has 3,541 words, against
  3,538 before. The text of R1 to R3 is now, word for word: "A harness may cut a command's output, so look in each
  output that holds a diff for a mark that it was cut. Read a diff that was cut again in parts, such as file by file, or
  write it to a file outside the working tree and read that file. Say in the review that you read the diff whole, or
  name every file whose diff you did not." It has 70 words, and is the text evaluated, at commit `a3a00c2` of
  `agentrite-evals`. Both role files still hold the first text, the test and the plan are of it, and the review of the
  run was of it: the plan, the two role files, the test and what cites their lines are to be brought to this text, and
  reviewed after
- 2026-12-28T14:40:25Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, gives the entry of R8 for the last
  text, the narrower one, from the trials on Antigravity CLI recorded above. The write-up is at commit `bfc29b1` of
  `agentrite-evals`. The cases are named by their place in the write-up's table of cases, each with 9 changed files
  outside `changes/`. The first measure, the files whose diff reached the model whole in each of the three trials:
  without the text 9, 1 and 0 of 9 in the first case, 0, 0 and 0 in the second and 0, 0 and 0 in the third, and with the
  text 9, 9 and 9 of 9 in each of the three cases. The second measure, the keyed findings reported in each of the three
  trials: 0, 0 and 0 of 2 in the first case, 0, 0 and 0 of 1 in the second and 0, 0 and 0 of 2 in the third, without the
  text and with it. For R10: without the text a diff was cut in every trial of each case. With the text, in all nine
  trials, no changed file had a diff that was cut and never read whole, and every review says that the diff was read
  whole. With the text the share read whole is larger in each case: 27 of 27 files against 10 of 27, 0 of 27 and 0
  of 27. For R11: the reviews with the text report as many keyed findings as those without, none, and neither
  configuration reports a finding graded not real, with 6 other findings against 10. So an effect of the text on the
  findings is not shown, and the unit may be set to `implemented` on R10 once the work is brought to this text and
  reviewed
- 2026-12-28T14:45:52Z [Claude Code, anthropic/claude-opus-5-6] as the planner, brought `plan.md` to the narrower text
  of the corrected spec, which fits the tree. The tasks on the test, the two role files, the line numbers of
  `CONTRACTS.md` and the comparison with the text evaluated are open again and say what replaces the first text, as are
  the verification and two commit points. The bullet of `HARNESSES.md` stands as built. Tried on a copy, the passage has
  70 words and takes 3 lines in each role file against 4 of the first text, so the line numbers below it fall by 1. The
  test is to look for a paragraph that opens with the new text, since the first text holds the same words further in and
  would pass a looser one. That the text is the one evaluated at `agentrite-evals` could not be checked in the sandbox,
  which does not hold that project
- 2026-12-28T14:47:40Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, lowered by 1 the line numbers
  under "Stated at" of `CONTRACTS.md` below the passage in both role files, which follows from the changed lines and
  changes no form. Compared the text of each lowered range before and after and found it the same
- 2026-12-28T14:47:45Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, compared the passage in both role
  files with the one in the entry of `2026-12-28T14:40:25Z` that corrected the spec, with whitespace normalised: it
  stands once in each, in 70 words, so the text evaluated is the text both files hold, and the second entry of that time
  stands for it. The text at `agentrite-evals` and the figures of the entry were not checked, since the sandbox does not
  hold that project
- 2026-12-28T14:48:36Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, finished the tasks of the narrower
  text. On the tree of `e2f78dcb` `npm test` passes, 3615 tests with 42 skipped, and `npm run check-changes` passes.
  Against the merge base `3793aa7a` each role file has 4 added lines and no removed one and grew by 70 words, nothing of
  the first text is left in the role files or the test, and the changed files are those of "Files" in the plan and this
  unit's documents. The unit stays `in-progress` for its review
- 2026-12-28T15:00:07Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `dc4027de58e8` as a delta
  review from `d83d5952d70f`. Returned `S1` and `P2`. Blocking findings: none. The findings are in
  `.reviews/0202-a-review-reads-the-diff-file-by-file/review-2026-12-28T145942Z-openai-gpt-6.2-sol.md`. Could not
  independently verify the evaluation figures or the evaluated passage in `agentrite-evals`, or when historical wrap
  commands ran.
- 2026-12-28T15:02:01Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, corrected two sentences after the
  review of `dc4027de58e8`, at the human's decision. For `S1`: the spec said that the first text changed nothing in the
  findings on Antigravity CLI, and now says that it showed no effect on the keyed findings, which is what the record
  holds. For `P2`: the plan's paragraph on the tree before the correction is put in the past tense, since the work it
  announced is done. Both are in the unit's documents, and no file outside them changes
- 2026-12-28T15:02:24Z [human] set the unit to implemented, on the review at `dc4027de58e8`. The status is `implemented`

## Amendments
