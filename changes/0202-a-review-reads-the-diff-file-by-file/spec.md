# A review reads the diff file by file

## Context

`roles/reviewer.md` has the reviewer run `git diff` against the merge base and says nothing on a diff that the harness
cuts. A harness may keep only part of a command's output. The reviewer then judges a diff it saw a part of, and nothing
in its review shows that.

It was seen in a variants series of a unit of another project on the kit, on release 9.7.0. `gemini-4-neon` on
Antigravity CLI made a full review of each of five variants, and reported no blocking finding in any. On three of them
the next reviewer reported blocking findings, five in all. On two of the three the code had not changed since. On the
third it had changed in one file, by a rename and in what one scan reads.

What the transcripts of Antigravity CLI show, by the write-up of the evaluation at its commit `79569d2`:

* Its command tool keeps about 10,000 characters of a command's output and replaces the rest by a notice that the output
  was cut. The notice names a file that holds the whole output
* In all five reviews the largest `git diff` of the code got that notice. Between about 16% and about 50% of its output
  was kept
* In four of the five, no later call reads the file the notice names. In the fifth, one of the three with findings of
  the next reviewer, two calls read it, so that the whole diff reached the model, and the review still reported neither
  of the two findings
* The reviewer did read the role file, the unit's documents, the earlier reviews and the changed source and test files
  whole, with the tool that reads a file
* None of the saved reviews says that a diff was cut

The diffs of the three variants with findings of the next reviewer are 33,383, 74,515 and 76,517 bytes against their
merge base, over 11 files each, as measured for this spec. The figures of the transcripts were not measured again for
it.

Not established:

* That the cut caused the missed findings. The model may report few blocking findings whatever it reads, it had the
  changed files themselves whole, and the one review that read the whole diff missed its findings all the same
* Whether another harness cut a diff in that series
* Whether Antigravity CLI loads `process.md` and the standards through its rules file. That is not this unit's subject

What goes wrong at runtime without this unit: on a harness that cuts a command's output, a review of a unit whose diff
is longer than the cap rests on a part of the diff, its record entry reads as that of any review, and `implemented` may
follow from it. A unit review of the security reviewer reads the same diff with one command, on whichever harness the
human dispatches it in, and its role file asks for no reading of the changed files themselves. No security review with a
cut diff was observed.

## Requirements

- R1: `roles/reviewer.md` says, once, under "What you read", that a harness may cut the output of a command, and that
  the reviewer looks in each output that holds a diff for a mark that it was cut
- R2: The same text says that the reviewer reads a diff that was cut again in parts, as file by file, or writes it to a
  file outside the working tree and reads that file
- R3: The same text says that the review states either that the diff was read whole, or which files' diffs were not
- R4: The text of R1 to R3 holds for every diff the reviewer reads under its role file: that of a full review, that
  since the last review's commit in a delta review, and that of a source review. It is stated once and repeated in no
  other section
- R5: The text of R1 to R3 is added sentences. The unit rewords and removes no sentence that `roles/reviewer.md` holds,
  and the file gains at most 90 words
- R6: The unit changes no file that an agent loads as an instruction but `roles/reviewer.md` and
  `extra-roles/security-reviewer.md`: not `process.md`, `standards.md`, another file under `roles/` or `extra-roles/`,
  nor a template under `templates/`
- R7: The unit adds no command, no option, no status, no key of a review's frontmatter, no form of a record entry and
  no check of a script. The statement of R3 is free text that no command reads
- R8: Before the unit is set to `implemented`, its `record.md` holds an entry with the result of the role evaluation
  `reviewer-diff-cut` of the sibling project `agentrite-evals`, whose write-up is
  `experiments/reviewer-diff-cut/README.md` there. The entry names the commit of `agentrite-evals` that holds the
  write-up, and gives for each of the two configurations and each of the three cases the two measures over the three
  repetitions. The entries on the first text and on the trials on other harnesses, which the decisions below tell of,
  stay in the record beside it
- R9: The two configurations of that evaluation are the reviewer's role file without and with the text of R1 to R3, all
  else equal. The text evaluated is, word for word, the text the unit adds to `roles/reviewer.md`. A change of that
  text after the evaluation takes the trials with the change again, and the entry of R8 is of the last text
- R10: The first measure, taken from the transcript of the harness, is how much of the diff reached the model whole,
  counted over the changed files outside `changes/`, as the write-up counts them. The entry of R8 shows, over those
  files:
    * Without the text, a diff that was cut in at least one trial of each case, so that the evaluation is of the
      problem this unit is for
    * With the text, in all nine trials, no changed file whose diff was cut and never read whole without the saved
      review naming it
    * With the text, in each case, a larger share of the diff read whole than without it
- R11: The second measure is which of the blocking findings the evaluation's key holds a review reports, with every
  finding a review reports graded real or not. A keyed finding counts once for each trial whose review reports it as a
  finding, blocking or not, and not where the review names it as an accepted risk or leaves it out. A finding graded
  not real counts once for each trial that reports it. The entry of R8 says for it whether the reviews with the text
  report
  more, as many or fewer of the keyed findings, and how many findings graded not real each configuration reports. It
  holds back `implemented` only as the decision on a worse outcome below says
- R12: `extra-roles/security-reviewer.md` holds the sentences that R1 to R3 add to `roles/reviewer.md`, word for word
  and once, placed so that they are on the diff of a unit review and not on an audit. They are added sentences: the unit
  rewords and removes no sentence that the file holds, and the file gains at most 90 words (was BTR1)
- R13: `HARNESSES.md` says, under "What is particular to it" of Antigravity CLI, that its command tool keeps about
  10,000 characters of a command's output and replaces the rest by a notice that names a file with the whole output, and
  that this was seen in December 2026 (was BTR3)

## Decisions

- The usage this unit supports: an agent that takes on the reviewer's role, or the security reviewer's in a unit review,
  under the kit's own role file, in a harness that lets it run a command on one file's diff and read a file outside the
  working tree in parts, by hand or in a step of the orchestrator. A project that replaced either role file by one of
  its own is outside it for that role. So is a changed file whose diff cannot be read whole by either means of R2, as a
  file of one very long line: R3 has it named,
  and nothing more is asked
- The unit is a feature and not a bug. The reviewer did what its role file says, and the cause of the missed findings
  is not established. It is no task, since what is in scope, how a cut is made visible and what the evaluation must
  show are decisions
- The rule is of the two roles that review the diff of the work and goes in their role files, not in `process.md`,
  whose words every session pays for and whose rules are those every role follows
- The security reviewer gets the rule in this unit, though no security review with a cut diff was observed. The two
  role files are alike today in naming one command for the diff and saying nothing on a cut, the cap is the harness's
  and not the role's, and a rule in one of them alone would leave the review whose misses cost most as the one that may
  rest on a part of the diff unseen. What follows from it:
    * The sentences are the same word for word, so that the text R9 evaluates is the text both files hold, and a change
      of it after the evaluation changes both
    * The evaluation is of the reviewer alone. That the text has the same effect in the security reviewer's file is
      reasoned from the same harness and the same sentences and is not tested. Recorded as a limitation. Trials of the
      security reviewer were rejected: they need cases with keyed security findings, which the evaluation does not have
    * An audit reads the tree and no diff, so the rule is on a unit review alone
    * The statement of R3 is in the security reviewer's response and its findings file. Its record entry keeps its one
      fixed text. A diff not read whole is no finding, so the rule of this repository on security findings does not
      bear on the statement
    * Rejected: a sentence in the security reviewer's file that points to "What you read" of the reviewer's. It keeps
      the two alike by itself, and costs every security review a reading of another role's file to save about 70 words
- R4 is met by where the text stands. "What you read" is on everything the reviewer reads, and the delta review has the
  reviewer review its diff as it would review any diff, so the text holds there without a second statement. A source
  review is made by the same rules
- The text does not ask for reading the diff file by file where nothing was cut. The spec as approved did, with the
  changed files taken from `git diff --name-status` and a command for each file's diff, and that text was built and
  evaluated first. On Antigravity CLI it met R10 and showed no effect on the keyed findings. On Claude Code, which the
  human
  had tried as well, the reviews with it reported the keyed findings in 8 of 18 chances against 12 of 18 without a
  text, over two cases with six trials each, more than the tolerance below. The human then decided to try a narrower
  text and, on its result, that the unit ends up with it: R1 to R3 are corrected to it. With the narrower text R10 holds
  on Antigravity CLI as with the first, and the keyed findings on Claude Code are 11 of 18. The record holds the
  figures. What follows from it:
    * Reading file by file stays in the text as one way to read a diff that was cut, since it is how the reviews on
      Antigravity CLI got a cut diff whole in most trials
    * The decisions of the approved spec on `git diff --name-status`, on `--stat` and `--name-only` as rejected, and on
      the diff of a renamed file lapse with the sentence they were on, and are taken out
    * One kind of finding outside the key, found by measuring whole files, was reported less often on Claude Code with
      either text than without, 1 of 12 trials against 7 of 12. The narrower text did not bring it back, and part of
      the difference is the spread of the trials without a text. Recorded as a limitation: what the text costs there, if
      anything, is not established
    * Still rejected, as in the approved spec: leaving it to the notice of the harness, which named the file with the
      whole output in all five reviews of the context, four of which never read it, and raising the cap of the harness
      in the kit's adapter, since whether it can be set is not known and every other harness would keep its own
- The unit keeps its name and its title, which are of the first text, since a unit's directory is not renamed
- R3 asks for the statement in both cases, so that a review that says nothing on it reads as one that did not follow
  the rule, as the role file already asks for an axis without findings. Naming every file read whole was rejected: it
  grows with the unit and says no more than the one sentence
- A review that names a file whose diff it did not read whole is still a review. It gives no outcome of its own to a
  step of the orchestrator and does not block by itself: an unread diff is not a finding. What the human does with such
  a review is theirs to decide
- The role file already has the reviewer say in its record entry what it could not verify. A diff not read whole is
  that, and this unit adds no sentence on the record entry. Whether a reviewer writes it there is not tested, and an
  explicit sentence is BTR2
- R5 and R12 allow only additions, so that the rule of this repository on rewording text of an instruction file, with
  its check of the commits that wrote the text, does not come into play. The sentence that names `git diff` against the
  merge base among the commands stays as it is, and the new text says how its output is read. The bound of 90 words is
  from the first text, and the narrower text has 70
- The evaluation is run on the host, at the human's request, and not by a unit run of the sandbox, which holds neither
  `agentrite-evals` nor the project of the cases. Whether its trials are run by hand or by the runner of role
  evaluations that `agentrite-evals` has in draft is left to that project, and this unit depends on neither. Its shape,
  which its write-up states in full: three of the five reviews of the context as cases, kept under refs of that project,
  the two configurations of R9, and three repetitions of each on Antigravity CLI with `gemini-4-neon` at high effort
- The entry of R8 names each case by its place in the table of cases of the write-up, and holds counts and shares
  alone: no name of the project, of its unit or of a variant, and no text of a finding. That is the rule of this
  repository on research into other projects, and it is why this spec names none of them either
- R8 to R11 are requirements, so a unit built without the evaluation has a false requirement and a blocking finding by
  the first case of `process.md`. The reviewer of this unit cannot see `agentrite-evals` from the sandbox. It judges
  that the entry of R8 is there and holds what R8 to R11 ask, and reports that the figures and R9 could not be checked.
  The human, who has both repositories, settles those. Recorded as a limitation
- The evaluation may be run before the approval, with the text of R1 to R3 as drafted there, and its entry logged in
  `record.md` then. The requirements hold whichever comes first
- The cases were reviewed under release 9.7.0, whose reviewer's file differs from this repository's by one word that
  unit 0200 changed and by what unit 0204 changed in it since, on a proposed decline. The evaluation takes the file of
  9.7.0 as the configuration without the text, and that file with the text added as the other. No difference is on
  reading a diff, and they are taken as immaterial
- What is concluded from the second measure:
    * More keyed findings with the text, and no more findings graded not real: the record says that the evaluation
      showed it, for this harness, this model and these three cases, and no further
    * As many: the unit may still be set to `implemented` on R10. The rule is then kept for what R10 shows, that a
      review no longer rests on a cut diff unseen, and the record says that an effect on the findings was not shown.
      Nothing the unit writes claims one
    * Fewer keyed findings, or more findings graded not real: the entry says so and the unit is not set to
      `implemented` until the human has decided, on the record, to keep the text, change it or cancel the unit
- Nine trials of a configuration are few. A difference of one between the configurations, in the count of keyed
  findings or in that of findings graded not real, each as R11 counts it, is read as no difference. The counts are of
  findings and not of trials, so that a trial that loses two keyed findings is a difference of two
- A keyed finding reported as not blocking counts as reported, since the measure is of what the reviewer saw, and how
  it grades what it saw is not what the text is for
- R10 counts the files outside `changes/`, while the rule of R1 to R3 is on the whole diff. The unit's documents are
  read whole with the tool that reads a file whatever becomes of their diff, so a cut of their diff loses nothing the
  measure is for
- The evaluation of R8 to R11 is on one harness and one model. The trials on Claude Code and OpenCode, which are
  what BTR5 describes, were run at the human's request outside the requirements, and their results are in the record.
  BTR5 stays as it was written
- Of the reference documents only `HARNESSES.md` changes, by R13. `README.md` describes the reviewer by its input and
  output, which stay the same. The note of R13 gives the month it was seen in, since the cap is that of the release of
  Antigravity CLI the series ran on and a later one may differ. It is taken because a reference document is read when
  it is needed and not at every session, and without it the next person who doubts a review of that harness finds the
  cap in the transcripts again

## Non-goals

- No change to `roles/spec-reviewer.md`, whose delta review reads the diff of the unit's documents. It is BTR4
- No change to `roles/review-merger.md`. The merger compares commits by the files that differ and reads no diff of the
  work
- No change to the kit's adapter of Antigravity CLI, and no setting of a harness's cap
- No finding on whether Antigravity CLI loads `process.md` and the standards
- No check by a script or the orchestrator that a review holds the statement of R3
- No evaluation in this repository, and no runner for one. The write-up, the cases and the grading stay in
  `agentrite-evals`
- No new review of the variants of the series the evidence comes from

## Beyond the request

1. BTR1: taken, now R12
2. A sentence in "Record that you reviewed" of `roles/reviewer.md` that the record entry names the files whose diffs
   were not read whole. It costs about 15 words. Without it the statement of R3 is sure to be only in the response and
   in the review's file, which is ignored and stays on the machine it was written on, and the committed record shows
   the cut only where the reviewer takes it as something it could not verify
3. BTR3: taken, now R13
4. The same rule in `roles/spec-reviewer.md` for the diff of a delta spec review. A long spec's diff can pass the cap
   seen here. It costs about 40 words. Without it a delta spec review on a harness that cuts may miss a changed part of
   the documents, though the spec reviewer reads the documents themselves whole. Not observed
5. The same trials on a harness on which no review was seen to rest on a cut diff, as Claude Code or OpenCode, to show
   that the rule costs no findings
   there. It costs eighteen more trials by hand and their grading. Without it a loss on such a harness would show only
   in later reviews, as fewer findings or longer reviews, and would be hard to tell from the model's own variation
