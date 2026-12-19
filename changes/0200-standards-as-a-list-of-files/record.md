---
kind: feature
status: in-progress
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

## Amendments
