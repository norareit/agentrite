---
kind: feature
status: implemented
timestamp: 2026-11-30T15:46:40Z
---

# 0125 Several reviewers, merged into one review

## Log

- 2026-11-30T15:46:40Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master`, on the human's request
  after a session in which they chose a role that merges the reviews of several models into one review per round over
  reviewing in independent lanes, and frontmatter in the files of reviews. Made it a feature, since the work needs
  decisions. Wrote `spec.md`. The status is `draft`
- 2026-12-01T14:12:57Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master` at `3fafcdc`, revised
  `spec.md` on the human's request, made while 0121 walked the spec-reviewer's role file, that one unit gives the file
  of every review one form and that it be this one. R11 and R12 now say that `process.md` gives the frontmatter and the
  name `<prefix>-<instant>-<model>.md` for every file of a review, whichever role saves it, and that each role file
  gives its prefix: `review`, `merged`, `spec-review`, `security-review` and `security-audit`. The human decided that
  the form is written in `process.md`, that it covers the name and the frontmatter and not the body, and that the
  security reviewer's name no longer holds the commit. A merged review's name now holds the model too, so that every
  name has one form. R18 has the role files of the spec-reviewer and the security reviewer say what R11 and R12 say of
  them. A decision gives the reasons, and the non-goal that left out those two roles is removed. Read the role files of
  the reviewer, the spec-reviewer and the security reviewer, and `finish-security-audit.sh`, which matches only
  `security-audit-*.md`: no command reads the names. The status stays `draft`
- 2026-12-01T14:32:28Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master` at `136c5b3`, revised
  `spec.md` on the human's decision, after the walk of 0121 found that the security reviewer's record entry names the
  commit "as the name of your findings file gives it", which R12 no longer holds. R12 now says that the entry takes its
  `<commit>` from the `commit` of the file's frontmatter. The status stays `draft`
- 2026-12-02T12:05:50Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master` at `37f07fb`, revised
  `spec.md` on the human's decision, after they asked how the labels of the source reviews map to those of the merged
  review. R3 now has the merged review open with a table of a row per merged finding and a column per source review,
  each cell holding that source's labels of the finding, whether a delta source reports it again or says it is
  corrected, or `-`. A decision gives the reasons. The status stays `draft`
- 2026-12-02T12:30:22Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master` at `0cdd998`, revised
  `spec.md` on the human's decisions. The human took the item of "Beyond the request" on `init`: R19 now has `init`
  write the review-merger into `roles` after the four roles, without making it one `roles` must hold, and the item is
  removed, the next one renumbered to 2. The human also decided that `process.md` holds the minimum: R18 now has it
  hold R11 and R12 alone, and names the role file that says each of the other rules on the roles. R18 no longer has
  the unit log `wc -w`, which 0122 ended. Decisions give the reasons, and the one on adding the role by hand is
  replaced. The status stays `draft`
- 2026-12-02T12:36:53Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master` at `beaa376`,
  corrected "Beyond the request" to the form of the template: a taken item stays in its place with the line that says
  so, and no number changes. The revision before had removed item 2 and renumbered item 3, which is 3 again. Item 1
  is taken by the human as unit 0127, which the non-goal on reviewers at the same time now names. The status stays
  `draft`
- 2026-12-02T12:41:57Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master` at `f468e69`, revised
  `spec.md` on the human's decision, after finding that the orchestrator keeps a session by role and harness, as 0065
  decided, so that two reviewers of a round on one harness would continue one session. R20 now keeps a session by
  role, harness and model, with a resume of a run from before it reading its sessions by role and harness, and R18
  has `ORCHESTRATOR.md` say it. A decision gives the reasons and the alternative. The status stays `draft`
- 2026-12-02T12:51:48Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, reviewed `spec.md` and `record.md` in full
  at `cd8f17dbd240`. Returned F1 to F13. The findings are in
  `.reviews/0125-several-reviewers-merged-into-one-review/spec-review-2026-12-02T125039Z.md`.
  Could not verify the original discussion or the 0121 walkthrough. No live reviewer sessions were run.
- 2026-12-02T16:33:11Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master` at `73de4da`, revised
  `spec.md` on the human's decisions on the spec review's findings, every one of which the human accepted. F1: R8
  makes a source review full when the run holds no last review, as R16 defines it, and otherwise a delta of that
  review. F2: R6 has the merger stop with `needs-human` when the commit checked out differs from the reviewed work
  outside the unit's directory, and R15 says that a decision on a source label decides nothing. F3: R2 merges the
  source reviews whose reviewed work equals the newest one's outside the unit's directory, and names those it leaves
  out, in place of the stop for differing commits; the human chose this over one commit given to every reviewer. F4:
  R5 marks each earlier finding as settled, corrected or open, and only open ones are findings. F5: R13 gives the
  merger's outcome the open merged findings, and R14 refuses `stopWhen` on a reviewer whose review is merged. F6: R13
  and R14 take the reviewers directly before the merger, which must follow a reviewer step directly. F7: R5 keeps the
  first label of two found to be one problem, and R5 and R9 number on from every review that is not a source review.
  F8: R17 also refuses a run with source reviews and no last review, and R18 lets `process.md` define the last review
  as the last that is not a source review. F9: R15 has the implementer read the last review as R16 defines it. F10:
  settled as a limitation in a decision. F11: the session decision no longer says a definition held one step of each
  role, and R20 loses its rule for runs from before it, which the human left as a limitation. F12: R18 names the
  sections of `orchestrate`, `init` and `complete` in `COMMANDS.md`. F13: R19 ends with `(was BTR2)`. Decisions give
  the reasons. The status stays `draft`
- 2026-12-02T16:38:23Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `41ce1fb9fa8f` as a delta from `cd8f17dbd240`. Returned F2, F4, F6, F7, F10, F14 and F15 in
  `.reviews/0125-several-reviewers-merged-into-one-review/spec-review-2026-12-02T163717Z.md`.
  Could not verify the original discussion independently of the unit log. No live reviewer sessions were run.
- 2026-12-02T17:36:12Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master` at `533292f`, revised
  `spec.md` on the human's decisions on the delta spec review, every finding of which the human accepted. F2: R6 has
  the merger refuse with `needs-human` when `record.md` holds a decision of the human made after the oldest source
  review it would merge, a refusal the human accepted staying stuck. F4: R5 settles only a declined finding, and R4
  judges whether a finding blocks by the sources that report it open. F6: the decision on `stopWhen` says the merger
  judges the round when it is the last step, and leaves a step after it as a limitation. F7: R3 gives a new merged
  finding the axis of the source review recorded first, and the decision on provisional labels numbers from the
  reviews that are not source reviews. F10: the limitation covers two model ids that give one name. F14: R7 defines a
  source review as one made for merging, merged or not. F15: R5 no longer joins two findings of the review before
  it, which R3 keeps as two naming each other. The status stays `draft`
- 2026-12-02T17:39:30Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `3270f9e28bde` as a delta from `41ce1fb9fa8f`. Returned F2 and F16 in
  `.reviews/0125-several-reviewers-merged-into-one-review/spec-review-2026-12-02T173907Z.md`.
  Human decisions were taken from the unit log. No live reviewer sessions were run.
- 2026-12-02T17:43:01Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master` at `cf8d5b5`, revised
  `spec.md` on the third spec review, whose two findings each had one reading that works, which was built. F2: R6
  says that the decision, not the finding, was made after the oldest source review, and takes only the decisions of
  the merger's own run. F16: R3 keeps a row of the table for each of two findings of the review before that are one
  problem, which R5 marks apart, so that one may be corrected and the other open, and R5 loses a word left from the
  removed rule. The status stays `draft`
- 2026-12-02T17:43:51Z [human] approved the spec. The status is `approved`
- 2026-12-02T17:48:22Z [Claude Code, anthropic/claude-opus-5-5] as the planner, wrote `plan.md` against the tree
  of the unit's branch at `8da8cfc`, in four parts: `complete`, the orchestrator, `init` and the documents, each task
  tracing to R1 to R20. The plan fixes the texts the command adds to a prompt and the messages of the refusals of R14
  and R17. It leaves the repository's own `agentrite.json` unchanged, since it is judged against the installed
  release, and has the row of `roles/` in "What is here" of `README.md` name the new role, which keeps that table
  true. The status stays `approved`
- 2026-12-02T18:00:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work on
  `feature-0125-several-reviewers-merged-into-one-review` at `e641e92`. The status is `in-progress`
- 2026-12-02T18:09:24Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, built parts 1 to 4 of `plan.md`
  on `feature-0125-several-reviewers-merged-into-one-review`, each part with its tests committed before its code except
  as the next entry says. Part 1 is `complete` (`lastReview`, `reviewOpening`, `isSourceReview`, `reviewForm` by role),
  part 2 the orchestrator (`mergedReviewerSteps`, the refusals of R14, `Planned.merged`, the two prompt texts, sessions
  by role, harness and model in `sessionKey`, `resumePosition`, `ended` and `state.json`), part 3 `init` and the
  template, and part 4 the documents
- 2026-12-02T18:09:24Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, logs these departures from the
  plan, none of which changes what is built. The role file `roles/review-merger.md` was written and committed before
  the code of part 2 was finished, since the end-to-end test of the prompts of R13 needs a project whose `roles` holds
  the review-merger and its file; its text is the work of part 3. The text of `process.md` for R11 and R12 was written
  before its test in `tests/process-rules.test.mjs`, which is committed with the documents of part 4. The plan names
  the tests of `tests/agentrite-roles.test.mjs`, `tests/agentrite-run.test.mjs`, `tests/agentrite-refresh.test.mjs`,
  `tests/agentrite-config.test.mjs`, `tests/agentrite-instructions.test.mjs`, `tests/agentrite-settings.test.mjs`,
  `tests/settings-update.test.mjs`, `tests/installed-kit.mjs` and the fixtures of `tests/fixtures/` only as the
  expectations that the template moves: with `review-merger` in the default `roles`, they now count five roles and ten
  wrappers, and `tests/fixtures/` holds a wrapper of the review-merger for Claude Code and for OpenCode
- 2026-12-02T18:09:24Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, traced R1 to R20 to the work.
  R1 to R6: `roles/review-merger.md`. R7 to R10: `roles/reviewer.md`. R11 and R12: `process.md`, the prefixes in
  `roles/reviewer.md`, `roles/review-merger.md`, `extra-roles/spec-reviewer.md` and `extra-roles/security-reviewer.md`,
  and `tests/process-rules.test.mjs`. R13: `scripts/agentrite-outcome.mjs`, `runStep` of `scripts/agentrite.mjs`,
  `Planned.merged` of `scripts/agentrite-orchestrate.mjs`, with the tests of `tests/agentrite-orchestrate.test.mjs`.
  R14: `scripts/agentrite-definition.mjs` and `tests/agentrite-definition.test.mjs`. R15: `roles/implementer.md`. R16
  and R17: `scripts/agentrite-log-forms.mjs`, `scripts/agentrite-complete.mjs` and their tests, three of them end to
  end. R18: `ORCHESTRATOR.md`, `COMMANDS.md`, `SETUP.md`, `README.md` (the row of `roles/`) and `process.md`. R19:
  `templates/project/agentrite.json` and `tests/agentrite-init.test.mjs`. R20: `scripts/agentrite-orchestrate.mjs`,
  `scripts/agentrite.mjs`, `scripts/agentrite-runs.mjs` and their tests
- 2026-12-02T18:09:24Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, checked the passages of files in
  scope that this unit rewords against the commits that wrote them, by `git log -S`. The rule for `implemented` in
  `process.md` and the rules on the files of a variant's reviews were written by `3c005c4` (unit 0117) and `31855bd`
  (unit 0047): the first still names the last review of the run by the same conditions and now excludes a source
  review, the second still has a variant's review end in `--<name>.md` and a review of the unit's branch hold no `--`.
  The reviewer's rule on labels and on the name of its file, and its delta rule, were written by `3c005c4` and
  `31855bd`, and keep their meaning for a review that is not a source review. The spec reviewer's name was written by
  `1d3187f` (unit 0067), the security reviewer's by `fce5e64` (unit 0101): both now take the form of R12, which
  replaces their own forms as this unit's spec decides, and the security reviewer's name no longer holds the commit,
  which the `commit` of the frontmatter holds. The implementer's rule on where findings come from only gains a clause
- 2026-12-02T18:09:24Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, ran `npm test` on `a482159`,
  which holds all the code, tests and documents: 2106 tests, 2072 passed, 34 skipped and 0 failed. Not checked: a live
  run of two reviewers and the review-merger in a harness, and a record whose merge entry was written by a model, since
  the tests use the forms by hand and a stub harness. The repository's own `agentrite.json` is left as it is, as the
  plan says, so that this repository's wrappers for the review-merger are written when it installs a release with it
- 2026-12-02T18:09:30Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, ran `npm run check-changes` on the
  commit that precedes this entry, which passed, and `npm test` on the tree of that commit again after the plan and the
  record were ticked and logged. The status stays `in-progress`
- 2026-12-02T18:13:28Z [OpenCode, openai/gpt-6.1-sol] as the reviewer, reviewed the unit at `673f421b1608` in full.
  Returned `S1` and `C1`. Blocking findings: `S1`, `C1`. The findings are in
  `.reviews/0125-several-reviewers-merged-into-one-review/review-2026-12-02T181328Z-openai-gpt-6.1-sol.md`.
  Ran `npm test`: 2072 passed, 34 skipped, none failed; `npm run check-changes` passed. Did not verify live
  multi-model reviewer and merger sessions or the Docker-dependent tests skipped by the suite
- 2026-12-02T18:14:35Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted `S1` and `C1` of
  `.reviews/0125-several-reviewers-merged-into-one-review/review-2026-12-02T181328Z-openai-gpt-6.1-sol.md`, as the
  definition of the orchestrator for this step has an implementer do for a finding it agrees with, and not as a
  decision of the human. `S1`: `roles/review-merger.md` now lets the merger read the files of the reviews of its run
  that are not source reviews, the last review among them, besides the files its source reviews' entries name. `C1`:
  the three reviewer steps of the test of `mergedReviewerSteps` in `tests/agentrite-definition.test.mjs` are named
  `firstReviewer`, `secondReviewer` and `thirdReviewer`. The status stays `in-progress`
- 2026-12-02T18:17:16Z [OpenCode, openai/gpt-6.1-sol] as the reviewer, reviewed the unit at `5805b8c2a292` as a delta
  from `673f421b1608`. Verified `S1` and `C1` corrected and returned no findings. Blocking findings: none. The review is
  `.reviews/0125-several-reviewers-merged-into-one-review/review-2026-12-02T181716Z-openai-gpt-6.1-sol.md`.
  Ran `npm test`: 2072 passed, 34 skipped, none failed; `npm run check-changes` passed. Did not verify live
  multi-model reviewer and merger sessions or the Docker-dependent tests skipped by the suite
- 2026-12-02T23:04:37Z [human] set the unit to implemented, on the review at `5805b8c2a292`. The status is `implemented`

## Amendments
