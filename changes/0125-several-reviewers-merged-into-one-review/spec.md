# 0125 Several reviewers, merged into one review

## Context

The human wants a unit reviewed by more than one model, such as one in OpenCode on GPT Sol and one in Claude Code on
Opus, each giving a full and independent review. The implementer then works from what they found together, and each
model checks later rounds of the work again.

The kit cannot do this today. Several reviewer steps in one round of a definition would run, but:

* The reviewer's role file makes every review of a run after the first a delta of the review before it, continuing
  its labels. The second model of a round would therefore verify the first model's findings instead of reviewing the
  unit on its own
* `npx agentrite complete` reads the last entry of the reviewer in the run. A blocking finding of one model is not
  seen when another model reviewed after it and returned none
* `until` of a repeat is judged on the outcome of the last step of a round, so that the findings of the other
  reviewer steps of the round never decide whether the repeat ends
* The files under `.reviews/<unit-directory>/` say nothing about who wrote them, of which commit, and whether they are
  full or delta reviews, except in names whose form has changed from unit to unit

This unit adds a role that merges the reviews of a round into one review, so that every round still ends in exactly
one review, and what reads a review keeps reading one. It also gives the file of every review one form, whichever role
saves it.

## Requirements

### The review-merger

1. The kit ships a role `review-merger`, in `roles/review-merger.md`. It merges the source reviews of a run, defined
   in R7, into one merged review, and changes nothing else under review.
2. The source reviews it merges are those of its run made after the last merged review of the run, or all the source
   reviews of the run when it holds none. It reads the files their record entries name, and only files of its own run,
   by the rule on variants of `process.md`. When there is no such source review, it merges nothing and gives the
   outcome `failed`.
3. Every finding of every source review it merges is in exactly one finding of the merged review. A merged finding
   names each source finding it holds, by the file of its source review and the label it has there. Findings that two
   sources report as the same problem are one merged finding. Findings that contradict each other are separate merged
   findings, each naming the other. After its frontmatter, the merged review opens with a table that has a row for
   each merged finding, by its label, and a column for each source review, by the name of its file. A cell holds the
   labels the finding has in that source review, with, for a delta source review, whether that source reports it
   again or says it is corrected, and `-` where the source review holds none of it.
4. A merged finding is blocking when any source finding it holds is blocking, with the case of `process.md` and the
   requirement or rule that source names. The review-merger drops no finding and makes none non-blocking.
5. A merged finding that a source review reports again by its merged label keeps that label. Any other merged finding
   takes the next number of its axis in the run, following the numbering of the merged reviews before it. A merged
   finding of the review before it is corrected when every source review says so and none reports it again, and is
   otherwise reported again, blocking by R4. A note of a late planned test in a source review is carried into the
   merged review as a note.
6. The review-merger saves the merged review under `.reviews/<unit-directory>/`, and records it in `record.md` with one
   entry, committed alone as the reviewer commits its entry. The text of the entry, after the variant's phrase on a
   variant's branch, opens with ``merged the reviews of the unit at `<commit>` ``, with the commit the last of its
   source reviews names, and holds the one `Blocking findings:` sentence of the reviewer's entry, which lists every
   blocking merged finding. It names the merged file and the files of its source reviews. When the source reviews it
   merges name commits whose trees differ in a file outside the unit's directory under `changes/`, it merges nothing,
   records nothing, and gives the outcome `needs-human`, saying which commits differ.

### The reviewer

7. A source review is a review whose findings are merged by the review-merger. Its record entry is that of the reviewer,
   with ``reviewed the unit at `<commit>` for merging`` in place of ``reviewed the unit at `<commit>` ``, and holds no
   `Blocking findings:` sentence. A reviewer makes a source review when the human or the orchestrator, by R13, tells it
   that the review-merger merges its review.
8. A source review reads no other source review. The first source review of a run that holds no review before it is
   a full review. Every later one is a delta review of the last merged review of the run, or of the last review of the
   run when it holds no merged review, by the rules for a delta review of the reviewer's role file: it verifies every
   finding of that review, of whichever source it came from, and reviews the diff since the commit that review names.
9. A source review labels a new finding with the next number of its axis after the last merged review of the run, so
   that two source reviews of one round may give the same label to different findings. The merged review alone gives
   the labels the implementer and the human use.
10. A review that is not a source review is made as today.

### The files of reviews

11. `process.md` says that every file of a review saved under `.reviews/`, by any role, opens with YAML frontmatter
    holding `harness`, `model`, `variant`, which is empty on the unit's branch and in a review of no unit, `commit`,
    the commit reviewed or, for a merged review, the one R6 names, and `kind`, which is `full`, `delta` or `merged`. A
    delta review holds `from`, the commit it was compared against. A source review holds `merging: true`. A merged
    review holds `sources`, the names of the files of its source reviews.
12. `process.md` says that the file of a review is named `<prefix>-<instant>-<model>.md`, with `--<name>` before `.md`
    on a variant's branch as it gives. `<prefix>` is the one the role file of the role that saves the review gives:
    `review` for the reviewer, `merged` for the review-merger, `spec-review` for the spec-reviewer, and
    `security-review` for a unit review and `security-audit` for an audit of the security reviewer. `<instant>` is the
    UTC instant the file was saved, from `date -u +%Y-%m-%dT%H%M%SZ`, as `2026-11-30T101500Z`. `<model>` is the id of
    the model that wrote the review, with every `/` and every run of `-` written as one `-`, so that the name holds
    `--` only before a variant's name. Each role file gives its prefix and points to `process.md` for the rest. The
    name of a file of the security reviewer no longer holds the commit, which its frontmatter holds, and an audit
    still saves its file in `.reviews/security-audits/`. The record entry of a unit review of the security reviewer
    takes its `<commit>` from the `commit` of that frontmatter, where it took it from the name.

### The orchestrator

13. A reviewer step that is followed by a step of the review-merger in the same list of steps is told, in its prompt,
    that the review-merger merges its review.
14. A definition in which a step of the review-merger is not preceded by a reviewer step in the same list of steps is
    refused before anything runs, in the form of the refusals of a definition that `ORCHESTRATOR.md` gives.

### The implementer

15. In a run that holds a merged review, the implementer takes findings from the last merged review of its run alone,
    and never from a source review. The labels of its proposed declines are those of the merged review.

### `agentrite complete`

16. The last review of a run is the last entry of the run of the reviewer or of the review-merger that is not a source
    review. Every check `complete` makes of the last review is made of that entry, with the opening of R6 for an entry
    of the review-merger.
17. When a source review of the run stands after the last review, `complete` refuses. The message says that the
    reviews since the last review have not been merged, and that a run of the review-merger lets the command go on.

### The documents

18. `ORCHESTRATOR.md` gives a definition that runs two reviewers and the review-merger in a round, and says what R13 and
    R14 say, and what R20 says, where it says how a step continues a session. `COMMANDS.md` says what R16 and R17 say
    of `complete`. `SETUP.md` says how a project adds the review-merger to `roles` of an `agentrite.json` that lacks
    it. Of this unit, `process.md` holds what R11 and R12 say and nothing more. The role file of the review-merger says
    what R2 to R6 say, the reviewer's what R7 to R10 say, the implementer's what R15 says, and the role files of the
    spec-reviewer and the security reviewer what R12 says of them.

### `init`

19. Where `init` writes `roles` of `agentrite.json`, it writes the review-merger after the four roles, with the path of
    the kit's `roles/review-merger.md`. The review-merger is not one of the roles `roles` must hold: no command
    requires it there, and a project may take it out.

### The sessions of a run

20. Within one run, a step continues the session of the step of the same role, harness and model that ran before it,
    and no other. `state.json` keeps each session with its model. A resume of a run whose `state.json` holds a
    session without its model takes that session as the one of its role and harness, whatever the model.

## Decisions

* **A merging role rather than independent lanes.** The alternative was to keep each model's reviews apart as a lane,
  with its own deltas and labels, and to have `complete`, `until` and the implementer read every lane. That changes
  every reader of a review. A merging step keeps one review per round, so that `until`, `stopWhen`, the end report and
  most of `complete` work unchanged. It also keeps the merging out of the implementer's hands: the implementer judging
  which findings about its own work are duplicates could merge a blocking finding away
* **The review-merger cannot drop or soften a finding.** Its job is bookkeeping, and judging a finding belongs to the
  reviewers, the implementer's proposed declines and the human. Since every merged finding names its sources, a reader
  can check that nothing went missing
* **The merged review opens with a table of labels.** R3 already has every merged finding name its sources, but
  that mapping is spread over the findings. Since no command checks that nothing was dropped, the human does, and a
  table with a column per source review lets them read each column down instead of every finding. A column per file
  also keeps apart two source findings that share a label. The table does not show which findings contradict each
  other, which the findings themselves name
* **Every reviewer verifies every merged finding in a delta.** The independence that matters is that of the first,
  full review. In later rounds, each model checking all the findings is a cross-check, and checking only its own would
  let a fix nobody else looks at pass on one model's word
* **Source labels are provisional.** Two source reviews of a round run apart and cannot agree on numbers. Giving them
  the next numbers after the last merged review, and having the merged review renumber, needs no new label form and no
  new rule for the reviewer's numbering
* **Frontmatter is for readers and the roles, not for commands.** No command of the kit reads the files under
  `.reviews`, which code on the host treats as written by an adversary. Commands go on reading `record.md`. The file
  names only have to be unique and readable
* **The form of a review's file is in `process.md`, for every role that saves one.** `process.md` already says where
  a review's findings are saved and how the file of a variant's review is named, whichever role made it, so the form
  goes with those rules. One text keeps the files of the reviewer, the review-merger, the spec-reviewer, the security
  reviewer and any reviewer role a project adds in one form, where a form in each role file would drift apart. It costs
  words in a file every session reads. The security reviewer differs in where an audit is saved
  and in who reads its files, which its prefix and its own role file carry, and not in the form: the frontmatter tells
  nothing of a finding
* **The model is in the name, not after `--`.** `--` names a variant, a separate run of a unit on a branch of its own,
  whose name may be a model's but need not be. Putting the model after `--` would make every source review a variant's
  review, which the implementer of the unit's branch does not read
* **Of the rules of merging, `process.md` holds only the form of a review's file.** `process.md` is read in every
  session, and a role file only when its role is taken on. The rest of the unit's rules are followed by one role each,
  so each goes in that role's file, as "The length of the kit's instructions" of `AGENTS.md` asks of the files in
  scope. R18 names the files, because it would otherwise have `process.md` say what R2 to R15 say
* **`init` installs the review-merger, but no command requires it.** Installed, the role costs the description in its
  wrappers, which a harness gives every session, on top of the words this unit adds to `process.md` and to the role
  files of the reviewer and the implementer, which every project pays whether it merges or not. Against that small
  cost, a project that wants several reviewers finds the role in place. The alternative was a role a project adds
  itself with one line in `roles`, which `SETUP.md` still gives for a project set up before this unit. It stays out
  of the four roles `roles` must hold, since the default definition runs one reviewer and a project that never merges
  may take it out
* **A session is kept by role, harness and model.** Until this unit a definition ran one step of each role in a
  round, and a session was kept by role and harness. Two reviewers of a round on one harness, as Claude Code on Opus
  and on Sonnet, would then continue one session, and the second would read the first's review, which R8 forbids.
  Adding the model keeps them apart. A session belongs to one harness, so the harness stays in the key. The
  alternative was the place of the step in the definition, which also keeps apart two reviewers on the same harness
  and model, differing only in effort or prompt. That rule is harder to read in a definition, and such reviewers add
  no independence. A definition that changes a role's model between rounds starts a new session at the change, as an
  agent on another model is another agent
* **The reviewers of a round run one after another.** The orchestrator runs steps in order, and each reviewer commits
  its own record entry. R6 allows the commits of the round to differ by those entries alone

## Non-goals

* The kit's default `orchestrator.json` keeps one reviewer and no review-merger
* Reviewer steps of a round running at the same time, which unit 0127 adds
* Renaming or adding frontmatter to review files that already exist
* Merging the reviews of different variants, or comparing variants
* A command that checks that a merged review holds every source finding

## Beyond the request

1. BTR1: taken as the unit `0127-reviewers-of-a-round-at-the-same-time`
2. BTR2: taken, now R19
3. A check, in `complete` or a command of its own, that every source finding named in a source review is in the merged
   review. It would cost reading the files of `.reviews` on the host, which `AGENTS.md` treats as written by an
   adversary. Without it a dropped finding is seen by the human or by the next round's reviewers
