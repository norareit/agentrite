---
kind: feature
status: implemented
timestamp: 2026-12-19T12:37:39Z
---

# The project's standards are a list of files, and a rule of AGENTS.md does not block

## Log

- 2026-12-19T12:39:03Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, wrote `spec.md` on the human's
  request, from the contradiction between the second blocking case of `process.md`, the one standards file
  `.agentrite/instructions.md` names and the rules a project keeps in its `AGENTS.md`. The human decided the dividing
  line between the files, `standards` as a list of files, the move of this repository's rules on the committed result
  into a standards file of its own, no check for overlong lines of code, and the review-merger's rule left as it is.
  Read the reviews of 0145, 0149, 0158 and 0180 in `.reviews/` and corrected the summary given by them: in 0158 and 0180
  a source blocked by "Match the surrounding code" of the standards. Chose that a `standards` written as a string stays
  valid as the list of one path, one item per file in the list of the instruction files, the two sentences in
  `process.md`, the sections moved whole into `standards.project.md`, and that the root's `agentrite.json` names that
  file only after the release, since the installed release refuses a list. Left at `draft` for the human
- 2026-12-19T13:20:56Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` in full
  at `50310adfab742900c9ccfcb0e986eec301761e3b`. Findings F1 to F9 are in
  `.reviews/0200-standards-as-a-list-of-files/spec-review-2026-12-19T132020Z-openai-gpt-6.3-astra.md`. Checked the
  request as recorded in the unit. Could not independently verify the original conversation, live harness loading or
  truncation by `agy`.
- 2026-12-19T13:29:47Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, revised `spec.md` for the findings of
  the spec review of `50310ad`, each as the human decided. `F2`: fixed, R7 has a path named only where it stands whole,
  and R9 tests a `standards.md` at the root beside the kit's. `F3`: fixed, R5 keeps the import lines or paths for a list
  of the kit's one file, and R12 names the sentence of `templates/project/CLAUDE.md` that changes. `F4`: fixed, R17 has
  the updating project add its file to the list, whatever the list holds. `F5`: recorded as a limitation among the
  decisions, an amended `opencode.json` may hold the paths in another order than the list. `F6`: fixed, R7 keeps what
  else each file had to hold, as `@AGENTS.md`. `F7`: fixed, R5, R7 and R8 hold for the files of the project's harnesses.
  `F8`: fixed, R8 judges the kit's file as before this unit. `F9`: fixed, the new R29 has every pointer to a moved
  section name the file it is in. `F1` awaits the human's decision, and nothing was changed for it. Also had R17 correct
  the sentence of "Installing it into a project" of `SETUP.md` that gives house style and code rules as what the marked
  section of `AGENTS.md` is for, which R13 would leave untrue. The spec is 3782 words, from 3445
- 2026-12-19T13:42:27Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, revised `spec.md` for `F1` of the
  spec review of `50310ad`, as the human decided: fixed. R25 has this repository's `.agents/AGENTS.md` keep its two
  imports and name `standards.project.md` in a sentence that says to read it and follow it, by a link and not an import,
  so that `agy` cuts nothing of it at its limit of 24,000 bytes. R7 says that such a link names the path, as the
  judgement before this unit takes it, so the file draws no notice. R20 has the line of `HARNESSES.md` give the room the
  kit's instructions leave and what a project past it does. Two decisions are added: the one for this repository, and
  the limit as a limitation for every other project, with the kit writing such a sentence and a check of the bytes
  rejected. The decision that the sections move whole no longer says that the file is loaded into every session. The
  spec is 4137 words, from the 3445 of the first version, and was 3783 after the revision before, where the entry above
  gives 3782
- 2026-12-19T13:45:54Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `fa727b6d34b2f5c5bbec04fc4da6fa20cd6d3431` as a delta from `50310adfab742900c9ccfcb0e986eec301761e3b`. Finding F10 and
  the verification of the previous review are in
  `.reviews/0200-standards-as-a-list-of-files/spec-review-2026-12-19T134528Z-openai-gpt-6.3-astra.md`. Could not
  independently verify the human’s conversation, live `agy` truncation or model compliance, or whether other projects
  have reached the size limit.
- 2026-12-19T13:48:59Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, revised `spec.md` for `F10` of the
  delta spec review, a correction of fact: fixed. The decision that `agy` is told to read `standards.project.md` said
  that `agy` runs no role here, which is false: the records of 12 units, from 0150 to 0173, hold 37 entries by
  Antigravity CLI, as the reviewer and as the implementer. The decision now says that `agy` has run roles in this
  repository, so that an import that is cut would reach a role, and rejects importing the file and recording the cut for
  that. No requirement changed, and no other place of `spec.md` and no entry of this record held the claim. The spec is
  4164 words
- 2026-12-19T13:51:30Z [human] approved the spec. The status is `approved`
- 2026-12-19T17:21:26Z [Claude Code, anthropic/claude-opus-5-5] as the planner, wrote `plan.md` against the tree at
  `38ab5421`. Every requirement has a task. The plan reads R7 by its words, so that `./docs/rules.md` in
  `.codex/config.toml` or `.junie/AGENTS.md` is a longer path and does not name `docs/rules.md`. It has
  `npm run startup-context` take both forms of `standards`, by R2, and keeps the placeholder of
  `templates/project/CLAUDE.md`, since that command fills the templates of older revisions
- 2026-12-19T17:21:50Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work. The status is
  `in-progress`
- 2026-12-19T17:26:57Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, the new and changed tests were
  committed before the code, at `47cb0091`, where `node --test` of the changed test files reported failures in new and
  changed assertions and in `tests/agentrite-instructions.test.mjs` as a whole, which imports `holdsWholePath`. Two of
  them were wrong and are corrected in `98059eac`: an assertion that no line of `refresh` says standards, which the
  notice on the git hooks does, and three calls of `startupCounts` left with a string
- 2026-12-19T17:26:57Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, checked the reworded sentences,
  found by `git log -S`, against the units that wrote them. `process.md` and `standards.md`: 0052 R9, whose two blocking
  cases are unchanged, and 0121, which trimmed the opening sentences. That what is specific to a project is in its
  `AGENTS.md`, of 0052, gives way to R12. The role files: 0054 R13 to R15, 0121 and 0153;
  `extra-roles/security-reviewer.md`: 0086. `templates/project/CLAUDE.md` and `templates/project/AGENTS.md`: 0010
  requirement 3, whose marked place stays and whose house style and code rules give way to R13, and 0054
- 2026-12-19T17:28:33Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, moved this repository's rules on
  the committed result. Now in `standards.project.md`, each whole under its heading and in the order `AGENTS.md` had
  them: "General guidelines" with "Line limit", "The documents", "Exit statuses", "Code on the host and what a unit run
  brings back" and "The length of the kit's instructions". Still in `AGENTS.md`: the opening, "The kit's command", "The
  suites", "Ways of working", "Security findings" and "Releasing". The new file opens with a title and one sentence of
  its own
- 2026-12-19T17:28:33Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, the sentences whose words changed
  in the move: in "The length of the kit's instructions", "this `AGENTS.md`" among the files in scope is now "this
  `standards.project.md`, `AGENTS.md`", since the section is in the new file and both are in scope; in "Ways of
  working", "as for the line limit" is now "as for the line limit of `standards.project.md`", since the section it
  points at moved. `CLAUDE.md` names the new file in its opening sentence and its list, has three places for
  instructions, and gives `AGENTS.md` by the dividing line of R11 in place of anything specific to this repository,
  which is no longer true. `RELEASING.md` names `standards.project.md` for the files in scope. Checked against 0122,
  which wrote "The length of the kit's instructions", task 0071, which wrote "Ways of working", and 0121, which wrote
  the sentences of `CLAUDE.md`. Searched the Markdown files, scripts and tests outside `changes/` and `CHANGELOG.md`,
  and `.claude/`, for other pointers to the moved sections and found none
- 2026-12-19T17:28:33Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, on the tree of this commit,
  `npm run kit -- refresh` printed `up to date` for every file it writes under git and no notice of an instruction file.
  It wrote the ignored `.reviews/.gitignore`, which this clone lacked, and said that the sandbox's git hooks are not
  ones it writes. `refresh` of the `instructions` of each harness of the working tree, given this repository's files and
  the list of the kit's standards and `standards.project.md`, returned no notice
- 2026-12-19T17:32:08Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, described the list of standards
  files in `SETUP.md`, `COMMANDS.md`, `README.md`, `CONTRIBUTING.md`, `HARNESSES.md` and `CONTRACTS.md`. The bytes of
  the `agy` line are 24,000 less the 13,127 of `process.md`, the 5,858 of `standards.md` and the 134 of the
  `.agents/AGENTS.md` that `init` writes, rounded down to 4,800. In `CONTRACTS.md` the cited lines of changed files
  moved with their text. The three citations of `SETUP.md`, in C14, C23 and C25, already named other text before this
  unit, and now cite the passages their entries describe
- 2026-12-19T17:32:08Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, ran the verification of the plan
  on b01fb887. `npm test`: 3567 tests, 3526 pass, 0 fail, 41 skipped. `npm run check-changes` passed. The installed
  release's `refresh` found every file up to date and printed no instruction notice, only the two on the git hooks of
  the sandbox image. The `refresh` of each harness of the working tree, given the root's files and the list with
  `standards.project.md`, returned no notice. The root's `agentrite.json`, `.agentrite/instructions.md`,
  `roles/review-merger.md` and `package.json` are as they were
- 2026-12-19T17:35:26Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `8aa19140` for merging as a
  full review. Returned `S1`, `S2`, `S3`, `C1` and `C2`. The findings are in
  `.reviews/0200-standards-as-a-list-of-files/review-2026-12-19T173520Z-openai-gpt-6.2-sol.md`. Both suites passed, with
  41 tests skipped. Did not verify live harness loading or Antigravity truncation.
- 2026-12-19T17:36:03Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at `8aa19140` for merging as
  a full review. Returned `S1`, `S2`, `S3`, `S4`, `P1`, `C1`, `C2`, `C3` and `C4`. The findings are in
  `.reviews/0200-standards-as-a-list-of-files/review-2026-12-19T173510Z-openai-gpt-6.3-astra.md`. Did not verify live
  harness loading, the 41 skipped tests or historical command output. Checked the installed refresh in the suite’s copy,
  not at the shared root.
- 2026-12-19T17:36:43Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `8aa19140` into one. Returned `S1`, `S2`, `S3`, `S4`, `P1`, `C1`, `C2`, `C3`, `C4` and `C5`. Blocking findings:
  `S1`, `S2`, `S3`, `S4`, `C1`, `C2`, `C3`, `C4`. The merged review is
  `.reviews/0200-standards-as-a-list-of-files/merged-2026-12-19T173643Z-anthropic-claude-sonnet-5-5.md`, of the source
  reviews `review-2026-12-19T173520Z-openai-gpt-6.2-sol.md` and `review-2026-12-19T173510Z-openai-gpt-6.3-astra.md`.
  Left out none
- 2026-12-19T17:37:39Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted `S1`, `S2`, `S3`, `S4`,
  `P1`, `C1`, `C2`, `C3`, `C4` and `C5` of the merged review of `8aa19140`, as accepted by the definition of the
  orchestrator, and added their tasks to `plan.md`. None is proposed for declining
- 2026-12-19T17:40:03Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, regression run of `S1`: at
  `c1396788`, without the fix, the three tests added there failed, one in `tests/agentrite-harness.test.mjs` and two in
  `tests/agentrite-instructions.test.mjs`. They pass at `d7f4eee1`, which fixes it. A limitation stays: a path with a
  space that the list does not hold cannot be told from words before a shorter path, so a file of Codex or Junie that
  names `Team Standards.md` alone, unlisted, still names a listed `Standards.md`
- 2026-12-19T17:40:03Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, regression run of `C1`, `C2`, `C3`
  and `C4`: none, they change how code and tests are written and not what they do. The message of `standards` is the
  same text built from the path's, and no type check was run for `C2`, the repository having none
- 2026-12-19T17:40:03Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, regression run of `P1` and `C5`:
  none, each finding is on what a test checks. At `2b30e1d4` the tests pass. With a second import written into
  `CLAUDE.md` by `scripts/agentrite.mjs` in the working tree, six tests of `tests/agentrite-init.test.mjs` failed, the
  one of the list of two among them, and with `isOwnStandards` comparing without normalizing, five tests of
  `tests/agentrite-harness.test.mjs` failed, one for each of the five files
- 2026-12-19T17:40:03Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, for `S3`, the commits that wrote
  the reworded text, found by `git blame` and `git log -S`, checked by unit: `process.md`, `e4c9fc03` (0121) for the
  opening, after `128f725e` and `b2b30b85` (0052), and `128f725e` (0052) for the sentence of what does not block,
  rewrapped by `cb4937e5` (0134); `standards.md`, `77629ad1` (0121); the role files, `60a1c2d2` (0054) and `50f5d0f6`,
  `0630c3b7`, `4f5fd90a` and `f2647005` (0121), and `cd43ff94` (0153) for `roles/spec-reviewer.md`, whose line is from
  `eb120221` (0121); `extra-roles/security-reviewer.md`, `76fa6c33` (0086) and `a33c49db` (0121); the two templates,
  `ca50eda4` (0010) and `b0483a84` (0054); `CLAUDE.md`, `0f6de103` (0121); "The length of the kit's instructions",
  `dc4eb550` (0122); "Ways of working", `3fc9bc53` (task 0071), rewrapped by `cb4937e5` (0134)
- 2026-12-19T17:40:49Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, on the code of `135c27a2`, with
  the plan and the record as at `a769ed2c`, `npm test` reported 3570 tests, 3529 pass, 0 fail, 41 skipped, and
  `npm run check-changes` passed at `a769ed2c`. The installed release's `refresh` found every file up to date and
  printed only its two notices on the git hooks of the sandbox image, and the `refresh` of each harness of the working
  tree returned no notice for the root's files and the list with `standards.project.md`
- 2026-12-19T17:42:53Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `90eae27f` for merging as a
  delta review from `8aa19140`. Returned `S1` and `P1`. The findings are in
  `.reviews/0200-standards-as-a-list-of-files/review-2026-12-19T174253Z-openai-gpt-6.2-sol.md`. Both suites passed, with
  41 tests skipped. Did not verify live harness loading.
- 2026-12-19T17:43:20Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at `90eae27f` for merging as
  a delta review from `8aa19140`. Returned `S1`, `S5` and `P2`. The findings are in
  `.reviews/0200-standards-as-a-list-of-files/review-2026-12-19T174242Z-openai-gpt-6.3-astra.md`. Did not verify live
  harness loading, the 41 skipped tests or the temporary test mutations.
- 2026-12-19T17:43:47Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `90eae27f` into one. Returned `S1`, `S5`, `P1` and `P2`. Blocking findings: `S1`, `S5`. The merged review is
  `.reviews/0200-standards-as-a-list-of-files/merged-2026-12-19T174347Z-anthropic-claude-sonnet-5-5.md`, of the source
  reviews `review-2026-12-19T174253Z-openai-gpt-6.2-sol.md` and `review-2026-12-19T174242Z-openai-gpt-6.3-astra.md`.
  Left out none
- 2026-12-19T17:44:25Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted `S5`, `P1` and `P2` of
  the merged review of `90eae27f`, as accepted by the definition of the orchestrator
- 2026-12-19T17:44:25Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, proposed to decline `S1`: what is
  left of it takes a standards path that holds a space or starts with `@`, whose tail is a path of the list while the
  longer one is not in it, and it costs a missing notice. The text of a file cannot settle it: the list item
  `- Team Standards.md` has the form of `- Read Standards.md`, a backticked `cat Standards.md` that of a backticked path
  with a space, and `- @team/standards.md` that of an import of `team/standards.md`. Reading each list item or quoted
  text as one path would warn of files that do name the path. The recommendation is to decline it, which keeps it as a
  limitation of R7
- 2026-12-19T17:44:57Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, regression run of `S5`: at
  `99da642a`, without the fix, the test added there failed in `tests/agentrite-instructions.test.mjs`. It passes at
  `7898f23f`
- 2026-12-19T17:44:57Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, regression run of `P1`: none, the
  finding is on what a test checks. At `bbe900f1`, with the line `@unexpected.md` appended to the template of
  `CLAUDE.md` in the working tree, two tests of `tests/agentrite-init.test.mjs` failed, and they pass without it. `P2`
  changed `plan.md` alone
- 2026-12-19T17:46:29Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, on the tree of `52cb9334`,
  `npm test` reported 3571 tests, 3530 pass, 0 fail, 41 skipped, `npm run check-changes` passed, the installed release's
  `refresh` wrote nothing, and the `refresh` of each harness of the working tree, run on `f9ab0b68`, returned no notice
  for the root's files and the list with `standards.project.md`
- 2026-12-19T18:10:50Z [human] decided the proposed decline of `S1`: declined
- 2026-12-19T18:17:24Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at `bad5156d` for merging as
  a delta review from `90eae27f`. Returned `S6`. The findings are in
  `.reviews/0200-standards-as-a-list-of-files/review-2026-12-19T181652Z-openai-gpt-6.3-astra.md`. Did not verify live
  harness loading, the 41 skipped tests or the temporary template mutation.
- 2026-12-19T18:17:28Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `bad5156d` for merging as a
  delta review from `90eae27f`. Returned `S6`. The findings are in
  `.reviews/0200-standards-as-a-list-of-files/review-2026-12-19T181727Z-openai-gpt-6.2-sol.md`. Both suites passed, with
  41 tests skipped. Did not verify live harness loading.
- 2026-12-19T18:17:44Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `bad5156d` into one. Returned `S6`. Blocking findings: `S6`. The merged review is
  `.reviews/0200-standards-as-a-list-of-files/merged-2026-12-19T181744Z-anthropic-claude-sonnet-5-5.md`, of the source
  reviews `review-2026-12-19T181652Z-openai-gpt-6.3-astra.md` and `review-2026-12-19T181727Z-openai-gpt-6.2-sol.md`.
  Left out none
- 2026-12-19T18:59:11Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, corrected `spec.md` as the human
  decided on the stop of the run: a decision, "The paths R7 supports", says that R7, and R8 where it judges whether a
  file names a path, hold where neither the path of the list nor a longer path a file holds, of which it is the end,
  holds a space or begins with `@` or `-`, and that the judgement is a best effort and a wrong one a limitation
  elsewhere. R7 points to the decision, no other requirement changed, and what R1 and R3 accept as a path stays as it
  is. It settles as outside the supported usage `S1`, a longer path in a file that holds a space or begins with `@`, and
  `S6`, a list that holds `- rules.md` beside `rules.md`, with the case `S6` names of an only path that begins with
  `- `. The code is not touched. The spec is 4415 words
- 2026-12-19T19:11:22Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, changed no code for `S6` of the
  merged review of `bad5156d`: by the decision "The paths R7 supports" of `spec.md`, added in `f9ab28d7`, it is outside
  the supported usage, both of its cases taking a path of the list that begins with `-`, so what it describes is a
  limitation and no failure of R7 or R8. It is not proposed for declining. On `f9ab28d7`, whose code is that of
  `52cb9334`, `npm test` reported 3571 tests, 3530 pass, 0 fail, 41 skipped, and `npm run check-changes` passed
- 2026-12-19T19:13:03Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `cbdf36e3` for merging as a
  delta review from `bad5156d`. Returned `S7`. The findings are in
  `.reviews/0200-standards-as-a-list-of-files/review-2026-12-19T191253Z-openai-gpt-6.2-sol.md`. Both suites passed, with
  41 tests skipped. Did not verify live harness loading.
- 2026-12-19T19:13:17Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at `cbdf36e3` for merging as
  a delta review from `bad5156d`. Returned `S7`. The findings are in
  `.reviews/0200-standards-as-a-list-of-files/review-2026-12-19T191242Z-openai-gpt-6.3-astra.md`. Did not verify live
  harness loading, the 41 skipped tests or the conversation behind the recorded decision.
- 2026-12-19T19:13:37Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `cbdf36e3` into one. Returned `S7`. Blocking findings: `S7`. The merged review is
  `.reviews/0200-standards-as-a-list-of-files/merged-2026-12-19T191337Z-anthropic-claude-sonnet-5-5.md`, of the source
  reviews `review-2026-12-19T191253Z-openai-gpt-6.2-sol.md` and `review-2026-12-19T191242Z-openai-gpt-6.3-astra.md`.
  Left out none
- 2026-12-19T19:14:02Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted `S7` of the merged review
  of `cbdf36e3`, as accepted by the definition of the orchestrator. `SETUP.md` and `COMMANDS.md` now say that for a path
  the decision "The paths R7 supports" leaves out, the judgement is a best effort and a notice may be missing or one too
  many, and the cited lines of `SETUP.md` in `CONTRACTS.md` moved with them. No code changed, so no regression run
- 2026-12-19T19:15:01Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, on `fa2a8e59`, `npm test` reported
  3571 tests, 3530 pass, 0 fail, 41 skipped, and `npm run check-changes` passed. The installed release's `refresh`
  changed no tracked file, writing only the ignored `.reviews/.gitignore`, which this clone lacked
- 2026-12-19T19:16:47Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `ff1dad10` for merging as a
  delta review from `cbdf36e3`. Returned no findings. The review is in
  `.reviews/0200-standards-as-a-list-of-files/review-2026-12-19T191550Z-openai-gpt-6.2-sol.md`. Both suites passed, with
  41 tests skipped. Did not verify live harness loading.
- 2026-12-19T19:17:26Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at `ff1dad10` for merging as
  a delta review from `cbdf36e3`. Returned no findings. The review is in
  `.reviews/0200-standards-as-a-list-of-files/review-2026-12-19T191558Z-openai-gpt-6.3-astra.md`. Did not verify live
  harness loading, the 41 skipped tests or the prior state of the ignored `.reviews/.gitignore`.
- 2026-12-19T19:17:40Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `ff1dad10` into one. Returned no findings. Blocking findings: none. The merged review is
  `.reviews/0200-standards-as-a-list-of-files/merged-2026-12-19T191740Z-anthropic-claude-sonnet-5-5.md`, of the source
  reviews `review-2026-12-19T191550Z-openai-gpt-6.2-sol.md` and `review-2026-12-19T191558Z-openai-gpt-6.3-astra.md`.
  Left out none
- 2026-12-19T19:18:08Z [human] set the unit to implemented, on the review at `ff1dad10`. The status is `implemented`

## Amendments
