---
kind: feature
status: implemented
timestamp: 2026-12-02T12:36:53Z
---

# 0127 Reviewers of a round at the same time

## Log

- 2026-12-02T12:36:53Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master` at `beaa376`, on the
  human's request to take item 1 of "Beyond the request" of 0125 as a unit of its own. Made it a feature, since the
  work needs decisions. Read "The definition", "The outcome of a step", "How a run ends" and "What .orchestrator
  holds" of `ORCHESTRATOR.md`, how `SANDBOX.md` mounts `.reviews` in a unit run, and how the orchestrator keeps a
  session, by role and harness. Wrote `spec.md`. The status is `draft`
- 2026-12-02T12:41:57Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master` at `f468e69`, revised
  `spec.md` on the human's decision that 0125 keeps a session by role, harness and model. Removed the requirement and
  the decision that kept the sessions of a group by the step's place in it, numbered the requirements after it one
  lower, and said in the context that 0125 keeps the sessions apart. The status stays `draft`
- 2026-12-02T16:33:24Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master` at `e3c4811`, revised
  `spec.md` to follow 0125, whose R14 now refuses `stopWhen` on a reviewer step whose review the merger merges, and
  whose R13 now tells the reviewer steps directly before a merger. R2 names the refusal of `stopWhen` in a group, R3
  follows the wording of R13, and R7 no longer judges a step of a group by its `stopWhen`. The status stays `draft`
- 2026-12-03T22:28:38Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master` at `7fdec9b`, revised
  `spec.md` on the human's decisions that a role says in its front matter whether it may run in a group, by
  `parallelizable: true`, that steps of different roles may share a group, and that a merger is required only after
  a group of two or more reviewers, since only for the reviewer did the kit decide that reviews are merged. Added the
  role's front matter as R1 to R3, generalized the review turn to a work turn, judged a step of a group by its
  `stopWhen` again in R10, since a step whose review is not merged may hold one, added R11 on `until` after a group
  and R16 on `SETUP.md`, renumbered the rest, and added item 2 of "Beyond the request". The status stays `draft`
- 2026-12-03T22:32:22Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master` at `689bba3`, revised
  `spec.md` on the human's decision that every role of the kit, and of this repository's `extra-roles/`, states
  `parallelizable` explicitly. R3 now gives the value of each, `true` for the reviewer and `false` for the others,
  and the first decision says that the orchestrator checks the line before anything runs but not that a role keeps
  to it, and why the line stays optional for a project's own roles. The status stays `draft`
- 2026-12-03T22:36:18Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master` at `81908ae`, revised
  `spec.md` on the human's decision to take item 2 of "Beyond the request" as a warning rather than a stop. R12 to R15
  now compare the working tree after the work turns of a group with the one it started on, and show a change as a
  warning in a frame and a color of its own, again after the end report, and in `warnings` of `state.json`, without
  stopping the run or changing its exit status. Added the decision behind it, replaced the non-goal of checking a
  parallelizable role, removed the item from "Beyond the request", and renumbered the requirements after R11. The status
  stays `draft`
- 2026-12-03T22:48:05Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master` at `006935c`, revised
  `spec.md` on the human's decision that a command of the kit makes writing a record entry safe when several steps do it
  at once, in place of two turns per step of a group. R1 to R5 add `npx agentrite log`, which appends and commits one
  entry under a lock, and have the reviewer and the review-merger write their entries with it everywhere. A step of a
  group now runs in one turn, its ask again follows the group, and the check of the working tree takes commits of
  `record.md` alone as no change. R10 again requires a merger only after two or more reviewers, R23 adds the section of
  `COMMANDS.md`, the requirements are renumbered, and item 2 of "Beyond the request" now offers the command to the other
  roles. The status stays `draft`
- 2026-12-03T23:01:09Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master` at `affd506`, revised
  `spec.md` on the human's decisions that every entry of `## Log` and `## Amendments` is written with `npx agentrite
  log`, by a rule of `process.md` and in this unit, that the command takes `--no-commit` with no exception for a step of
  a group, and that the command adds the variant's phrase itself. The front matter stays a hand edit. R1 to R7 now give
  the command, its `--message` and `--no-commit`, the rule of `process.md`, and role files and a template of records
  that say nothing of how an entry is written. Added the decisions behind them, replaced the non-goal of the other
  roles, removed item 2 of "Beyond the request", and renumbered the requirements after R7. The status stays `draft`
- 2026-12-03T23:01:38Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master` at `693efc0`, restored
  item 2 of "Beyond the request" on the human's request, with the note that the human took it and that R6 and R7 hold it
  in a wider form. The status stays `draft`
- 2026-12-03T23:04:16Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master` at `ad85eec`, revised
  `spec.md` on the human's decision that `agentrite log` writes entries of `## Log` only, and that entries of `##
  Amendments` stay written by hand. R1, R6 and R7 now name `## Log` alone, R5 refuses a frozen unit with a message that
  points to an amendment, the context, a decision and a non-goal say so, and item 3 of "Beyond the request" offers a
  command for amendments. The status stays `draft`
- 2026-12-03T23:10:03Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, reviewed `spec.md` and `record.md` in full
  at `86f38ee` on `master`. Findings F1 to F9 are in
  `.reviews/0127-reviewers-of-a-round-at-the-same-time/spec-review-2026-12-03T230902Z-openai-gpt-6.2-sol.md`.
  Live harness behavior under parallel execution could not be checked because the feature is not implemented.
- 2026-12-03T23:23:59Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master` at `b8075a0`, revised
  `spec.md` on the findings of the spec review at `86f38ee`, each of which was checked against the code and documents it
  names and held. On the human's decisions: `F1` fixed in R12 and R14, where the look-back of a merger counts a group as
  its reviewer steps and goes on past it; `F2` fixed in R12, which refuses two steps of a group of the same role,
  harness and model; `F3` fixed in R24, where a resume after a repeat that ran out reruns the steps of the group whose
  outcome kept `until` from holding; `F4` fixed in R23 and R24, where the end report gives the details of every step of
  the group that stops the run and a resume gives its `--prompt` to every step it reruns; `F5` fixed in R24, where a
  resume reruns the whole group when the tree outside the unit's directory changed; `F7` fixed in R4 and R25, where
  `approve`, `cancel` and `complete` take the same lock and a call waits at most 60 seconds; `F8` fixed in R3, where a
  commit with `--message` holds its entry alone and leaves other uncommitted changes as they were. As the only readings
  that work: `F6` fixed in R18, which compares with the tree as it was when the group started, and `F9` fixed in a new
  R28 on "With several reviewers" of `WORKFLOWS.md`. Added the decisions behind them and widened the non-goal on other
  writers. The status stays `draft`
- 2026-12-03T23:27:00Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `3a43196` on `master` as a delta from `86f38ee`. The verification of F1 to F9 and findings F10 to F14 are in
  `.reviews/0127-reviewers-of-a-round-at-the-same-time/spec-review-2026-12-03T232623Z-openai-gpt-6.2-sol.md`.
  Live harness behavior under parallel execution could not be checked because the feature is not implemented.
- 2026-12-03T23:39:44Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master` at `925ff25`, revised
  `spec.md` on the findings of the delta spec review at `3a43196`, each of which was checked and held. As the only
  readings that work: the rest of `F8` fixed in R9 and the decision on `--no-commit`, which say that the command takes
  the option from a step of a group and that an entry left uncommitted there breaks the role's word and is warned of;
  `F10` fixed in R18, which compares the uncommitted change of each path with the one it had when the group started, so
  that an entry `log` committed is no change; `F14` fixed in R25, which names the rows and sections of `approve`,
  `cancel`, `complete` and the `--prompt` of `orchestrate`. On the human's decisions: `F11` fixed in R3, where the entry
  is added to the commit, the index and the working tree alike; `F12` settled as a limitation in R24, a decision and a
  non-goal, where a reviewer step before the group is not rerun and the merger leaves its review out and names it; `F13`
  fixed in R24, where a rerun step keeps its number and a kept step is listed as kept. The status stays `draft`
- 2026-12-03T23:41:08Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master` at `df723cd`, recorded
  in `spec.md`, on the human's decision, that the check of the working tree takes every commit that changes `record.md`
  alone as one of `log`, in the decision on the warning and as a non-goal. The status stays `draft`
- 2026-12-03T23:43:10Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `fd1a6b5` on `master` as a delta from `3a43196`. The verification of F8 and F10 to F14 and findings F15 to F17 are in
  `.reviews/0127-reviewers-of-a-round-at-the-same-time/spec-review-2026-12-03T234244Z-openai-gpt-6.2-sol.md`.
  Live harness behavior under parallel execution could not be checked because the feature is not implemented.
- 2026-12-03T23:47:10Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master` at `5e1a17c`, revised
  `spec.md` on the findings of the delta spec review at `fd1a6b5`, each of which was checked and held. As the only
  readings that work: the rest of `F14` fixed in R25, which requires the rows of the five commands in the table at the
  top of `COMMANDS.md` to be true; `F15` fixed in R24, where a step of a group keeps the number of the run that first
  ran the group through every resume; `F16` fixed in R5, where `--message` refuses unless each of the three versions of
  `record.md` has a `## Log` heading. `F17` waits for the human's decision. The status stays `draft`
- 2026-12-03T23:48:46Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master` at `7d2973e`, settled
  `F17` of the delta spec review at `fd1a6b5` as a limitation, on the human's decision: the check of the working tree
  reads the working tree and not the index, so that only the staging of a change that was there before the group is not
  warned of. Recorded it in the decision on the warning and as a non-goal of `spec.md`. The status stays `draft`
- 2026-12-03T23:50:36Z [human] approved the spec. The status is `approved`
- 2026-12-03T23:57:22Z [Claude Code, anthropic/claude-opus-5-5] as the planner, wrote `plan.md` against `32d9771` on
  the unit's branch, in six parts with a commit point each, every task traced to R1 to R28. As the only readings that
  work: the uncommitted change of the unit's `record.md` in R18 is compared as its changed lines without line numbers,
  so that an entry that `log` added to both the commit and the working tree is no change of an earlier hand edit; the
  role files keep the subject of the commit of an entry and what they say of `## Amendments`, and lose the check of
  `git status` and `git commit --only`, as the decision on the command says. Outside a git repository the check of the
  working tree finds no difference and a resume reruns every step of the group, since neither has a commit to compare.
  The entries of this unit are written by hand until part 1 builds `log`. The status stays `approved`
- 2026-12-04T00:05:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work on the unit's
  branch at `0262e84`, read `spec.md`, `plan.md` and `record.md` in full. The entries of this unit are written by hand
  until part 1 builds `log`. The status is `in-progress`
- 2026-12-04T00:50:35Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, checked the text that the unit
  rewords in process.md, the role files and the template against the units that wrote it, found with `git log -S` on the
  removed phrases: bugfix-0068 (d1243e0, the reviewer commits its own entry, whose check of git status and git commit
  --only the unit removes as its decision on log says), feature-0086 (76fa6c3, the security reviewer role and its
  entry), feature-0117 (3c005c4) and feature-0125 (70fbcb3, the entry of the review-merger and the source review). The
  subject of each commit, the form of each text and what each file says of `## Amendments` are kept, and the timestamp
  rule of process.md is kept in the words unit 0108 tests.
- 2026-12-04T00:50:40Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, took readings of the spec and plan
  that are the only ones that work: the fault of `parseRoleFrontMatter` names `parallelizable: true` and
  `parallelizable: false` as the optional line after the description; `End` gains `stoppers` and `unheld`, the steps of
  a group that stop the run and that kept `until` from holding; `endReport` is given the response paths of every step by
  number, since a group has more than one step to point to; the `until` of a step in `group` of `state.json` is judged
  only for a repeat that ran out, and is `null` for any other end; a resume of a group takes the commit of its own start
  as the commit the kept outcomes stand on; the warning of the tree check is followed by a blank line with `--follow`,
  as the frames are apart; and the installed release of the kit in `node_modules` refuses a role file with
  `parallelizable:`, so the two tests that run that release against this repository fail until a release that reads the
  line is installed.
- 2026-12-04T00:52:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, ran the suites on the final tree:
  `npm test` ran 2235 tests, of which 2233 passed. The two that failed run the installed release of the kit in
  `node_modules` against this repository, and that release, written before `parallelizable`, refuses
  `extra-roles/spec-reviewer.md` for its front matter; they pass once a release that reads the line is installed. `npm
  run check-changes` passed. Every changed line is at most 120 characters. The status stays `in-progress`
- 2026-12-04T10:33:29Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `5f6aac4` in full. Returned
  `S1` to `S4`, `P1` and `C1` to `C4`. Blocking findings: `S1`, `S2`, `S3`, `S4`, `C1`, `C4`. The findings are in
  `.reviews/0127-reviewers-of-a-round-at-the-same-time/review-2026-12-04T103241Z-openai-gpt-6.2-sol.md`. Did not verify
  live parallel harness sessions.
- 2026-12-04T11:52:58Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, handled the review of `5f6aac4`
  (`review-2026-12-04T103241Z-openai-gpt-6.2-sol.md`) on the human's request, each finding checked first. Fixed: S1,
  `log --message` now refuses while a merge, cherry-pick, revert or rebase waits for its commit, and COMMANDS.md says
  so; S2, the tree check no longer reads the status columns, so staging an edit made before the group is no change, and
  the plan says so; S3, the end report gives the blocking findings still open of every step of a group that stops the
  run; S4, ORCHESTRATOR.md describes the frames of a group's lines and the end report of a group stop and of a repeat
  that ran out; C1, the fixtures of the group tests commit with `--no-verify`, so the kit's hook does not run in them;
  C2, the refused calls of an ask again are those of the step it asked, found by its place; C4, `testContext` replaces
  `t` in the group tests. Each fix has a test that fails without it. P1 needs no change, since the boxes are ticked. C3
  is the release order of the two installed-release tests, which R10 makes unavoidable, left to the human. The status
  stays `in-progress`.
- 2026-12-04T11:58:23Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, on the human's decision, took the
  `parallelizable` line out of `extra-roles/spec-reviewer.md` and `extra-roles/security-reviewer.md`, which departs from
  R10 until the task that adds it back right before the next release. Both roles are read as not parallelizable without
  it, as before. The decision is in `spec.md`, and the test of the front matter of the role files checks the extra roles
  for the absence of the line. The two tests of the installed release pass, and `npm test` passes in full. This replaces
  what the entry of the final suites says of them. The status stays `in-progress`.
- 2026-12-04T12:05:16Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `6b64a8e` as a delta review
  from `5f6aac4`. Returned `S5` and `P2`. Blocking findings: `S5`. The findings are in
  `.reviews/0127-reviewers-of-a-round-at-the-same-time/review-2026-12-04T120446Z-openai-gpt-6.2-sol.md`. Did not verify
  live parallel harness sessions.
- 2026-12-04T12:15:37Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, handled the delta review of
  `6b64a8e` (`review-2026-12-04T120446Z-openai-gpt-6.2-sol.md`), each finding checked first. Fixed: S5, the tree check
  now compares whether the working tree's file is executable beside its blob, so a change of the executable bit of an
  already dirty file is a change of the tree, and the plan says so, with a test that fails without it; P2, the completed
  task of the plan on the role files now says what the decision on the extra roles left. The status stays `in-progress`.
- 2026-12-04T12:19:48Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `117e10c` as a delta review
  from `6b64a8e`. Returned `S5`. Blocking findings: `S5`. The findings are in
  `.reviews/0127-reviewers-of-a-round-at-the-same-time/review-2026-12-04T121917Z-openai-gpt-6.2-sol.md`. Did not verify
  live parallel harness sessions.
- 2026-12-04T12:27:22Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, handled the delta review of
  `117e10c` (`review-2026-12-04T121917Z-openai-gpt-6.2-sol.md`), its one finding checked first. Fixed: S5, the tree
  check read any execute bit of the file as executable, where git reads the owner bit alone; it now reads the owner bit,
  the plan says so, and a test with two files, one given the owner bit and one the group bit alone, fails without it.
  The status stays `in-progress`.
- 2026-12-04T12:33:28Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `2676ffc` as a delta review
  from `117e10c`. Returned no findings. Blocking findings: none. The review is in
  `.reviews/0127-reviewers-of-a-round-at-the-same-time/review-2026-12-04T123310Z-openai-gpt-6.2-sol.md`. Did not verify
  live parallel harness sessions.
- 2026-12-04T12:41:09Z [human] set the unit to implemented, on the review at `2676ffc`. The status is `implemented`

## Amendments
