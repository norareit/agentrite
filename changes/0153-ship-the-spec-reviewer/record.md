---
kind: feature
status: implemented
timestamp: 2026-12-10T14:16:17Z
---

# 0153 Ship the spec-reviewer in the package

## Log

- 2026-12-10T14:17:15Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on the human's request that the
  spec-reviewer ship in the package as an optional role, written by init and config and required by no command, so that
  it is of the same release as the specifier it judges against, wrote the spec. A notice for a project whose roles names
  a copy of its own is left out as BTR1. The status is `draft`
- 2026-12-10T14:22:23Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `bc5dd817` as a full spec review. Returned `F1` through `F6` in
  `.reviews/0153-ship-the-spec-reviewer/spec-review-2026-12-10T142131Z-openai-gpt-6.2-sol.md`. Did not check dispatch or
  wrapper loading in a live harness.
- 2026-12-10T14:42:41Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, went over the spec review's findings
  with the human, who decided each, and revised `spec.md`. F1: this repository's specifier stays the installed
  release's, recorded as a limitation that the unit does not change. F2: R6 places the spec-reviewer after the four
  roles, and after the review-merger where `roles` holds it. F3: R6 no longer tells a project with a copy of its own to
  switch or delete it, which is left to the project as a decision. F4: R9 is limited to the current documents, leaving
  `changes/` and earlier sections of `CHANGELOG.md`. F5: R11 for `CONTRIBUTING.md` and R12 for the components diagram.
  F6: the paths in the requirements are recorded as an exception. BTR1 is left out. The status stays `draft`
- 2026-12-10T14:45:51Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `7f5c112a` as a delta spec review from `bc5dd817`. Returned `F2`, `F6` and `F7` in
  `.reviews/0153-ship-the-spec-reviewer/spec-review-2026-12-10T144526Z-openai-gpt-6.2-sol.md`. Did not check dispatch or
  wrapper loading in a live harness.
- 2026-12-10T14:51:18Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, went over the delta spec review's
  findings with the human, who decided each, and revised `spec.md`. F2: R6 has the paragraphs of `SETUP.md` for the
  spec-reviewer and the review-merger each say that a project adds its role only if it wants it. F6: the exception for
  paths names R9 as well. F7: BTR1 stays as written, and the decision on a project's own copy says that BTR1 predates R6
  leaving such a project alone. The status stays `draft`
- 2026-12-10T14:52:00Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `0109836d` as a delta spec review from `7f5c112a`. Returned no findings. Saved the review in
  `.reviews/0153-ship-the-spec-reviewer/spec-review-2026-12-10T145144Z-openai-gpt-6.2-sol.md`. Did not check dispatch or
  wrapper loading in a live harness.
- 2026-12-10T14:54:27Z [human] approved the spec. The status is `approved`
- 2026-12-10T16:15:13Z [Claude Code, anthropic/claude-opus-5-5] as the planner, wrote `plan.md` against the tree at
  `69ce72eb`: the tests first, then the move of the role file to `roles/spec-reviewer.md` with its links and the default
  file, then the documents, then the components diagram. Every requirement R1 to R12 is traced to a task. The SVG of the
  diagram needs `npm run diagrams` on the host, so in the sandbox its task stays open for the human, as in unit 0130.
  The status stays `approved`
- 2026-12-10T16:15:33Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work. The status is
  `in-progress`
- 2026-12-10T16:31:10Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, implemented R1 to R12 except the
  SVG of R12. R1, R2: `roles/spec-reviewer.md` moved by `git mv`, its two links to `../process.md`, and
  `npx agentrite wrap` rewrapped the paragraph of its first link, which changes no word. R3, R4: the template and the
  tests of part 1. R5 to R9, R11: the documents of part 3. R10: `agentrite.json` and the wrappers by
  `npm run kit -- refresh`. R12: the source of the diagram is committed. Beyond the plan, tests that the new default
  file changed were updated: `tests/agentrite-run.test.mjs`, `tests/agentrite-config.test.mjs`,
  `tests/agentrite-definition.test.mjs` and `tests/settings-update.test.mjs`. `npm test` passed 2759 tests with none
  failing on `1bdcf0ef`, `npm run check-changes` passed, and `npm run kit -- refresh` wrote nothing. `npm run diagrams`
  did not finish in the sandbox, so `diagrams/components.svg` waits for the host and its task is open. The status stays
  `in-progress`
- 2026-12-10T16:34:52Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `b2fd3d01` for merging as a
  full review. Returned `S1`, `S2`, `P1`, `P2` and `C1` in
  `.reviews/0153-ship-the-spec-reviewer/review-2026-12-10T163412Z-openai-gpt-6.2-sol.md`. `npm test` and
  `npm run check-changes` passed. Did not check dispatch in a live harness or render the diagram.
- 2026-12-10T16:37:45Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at `b2fd3d01` for
  merging as a full review. Returned `S1`, `P1`, `P2`, `C1`, `C2` and `C3`. The findings are in
  `.reviews/0153-ship-the-spec-reviewer/review-2026-12-10T163728Z-anthropic-claude-fable-5-2.md`. Did not verify the
  generation of the SVG, which needs the host, the tests that need Docker, the role in a live harness, or what failed at
  the commit of the tests
- 2026-12-10T16:39:56Z [Junie, google/gemini-4-neon] as the reviewer, reviewed the unit at `b2fd3d01` for merging as a
  full review. Returned `S1`, `P1`, `P2`, `C1`, `C2` and `C3`. The findings are in
  `.reviews/0153-ship-the-spec-reviewer/review-2026-12-10T163918Z-google-gemini-4-neon.md`. Did not verify generating or
  rendering `diagrams/components.svg` on the host, nor the 37 Docker-dependent tests skipped in this sandbox
- 2026-12-10T16:41:02Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `b2fd3d01` into one. Returned `S1`, `S2`, `P1`, `P2`, `P3`, `C1`, `C2`, `C3` and `C4`. Blocking findings: `S1`,
  `S2`, `C1`, `C2`. The merged review is
  `.reviews/0153-ship-the-spec-reviewer/merged-2026-12-10T164058Z-anthropic-claude-sonnet-5-5.md`, of the source reviews
  `review-2026-12-10T163412Z-openai-gpt-6.2-sol.md`, `review-2026-12-10T163728Z-anthropic-claude-fable-5-2.md` and
  `review-2026-12-10T163918Z-google-gemini-4-neon.md`. None were left out
- 2026-12-10T16:43:06Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, took the findings of the merged
  review of `b2fd3d01`, accepted by the definition of the orchestrator and not by a decision of the human. `S2`: fixed,
  `COMMANDS.md` gives the path in the `config` section. `C1`: fixed, the test context is `testContext`. `C2`: fixed, the
  node label of `diagrams/components.mmd` is broken in two lines. `C3`: fixed, the paragraph on the shipped spec
  reviewer follows the `json` block of "Adding a role". `C4`: fixed, the sentence before the command in step 1 of
  `WORKFLOWS.md` says what the command is. `P2`: fixed, the test of R4 checks both wrappers and the file after `init`
  and after `refresh` each. `P1`: the four test files are logged in the entry of the implementation, and the rest is a
  note. `P3`: the entry of the implementation was wrong that `wrap` rewrapped a paragraph of the role file, since the
  diff shows only the two links and the description changed, and its count of passing tests was taken on `1bdcf0ef` with
  37 skipped. `npm test` then passed 2759 with none failing. `S1` stays open: `diagrams/components.svg` is generated on
  the host
- 2026-12-10T16:45:27Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `928f13ac` for merging as a
  delta review from `b2fd3d01`. Returned `S1`, `P1` and `P4` in
  `.reviews/0153-ship-the-spec-reviewer/review-2026-12-10T164455Z-openai-gpt-6.2-sol.md`. `npm test` passed with 2759
  passed, 37 skipped and none failed. `npm run check-changes` passed. Did not render the diagram.
- 2026-12-10T16:45:45Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at `928f13ac` for
  merging as a delta review from `b2fd3d01`. Returned `S1`, `P1` and `P4`. The findings are in
  `.reviews/0153-ship-the-spec-reviewer/review-2026-12-10T164538Z-anthropic-claude-fable-5-2.md`. Did not verify the
  generation of the SVG and how its label renders, which need the host, the tests that need Docker, or the role in a
  live harness
- 2026-12-10T16:48:23Z [Junie, google/gemini-4-neon] as the reviewer, reviewed the unit at `928f13ac` for merging as a
  delta review from `b2fd3d01`. Returned `S1` and `P1`. The findings are in
  `.reviews/0153-ship-the-spec-reviewer/review-2026-12-10T164732Z-google-gemini-4-neon.md`. Did not verify generating or
  rendering `diagrams/components.svg` on the host, nor the 37 Docker-dependent tests skipped in this sandbox
- 2026-12-10T16:49:02Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `928f13ac` into one. Returned `S1`, `P1` and `P4`. Blocking findings: `S1`. The merged review is
  `.reviews/0153-ship-the-spec-reviewer/merged-2026-12-10T164902Z-anthropic-claude-sonnet-5-5.md`, of the source reviews
  `review-2026-12-10T164455Z-openai-gpt-6.2-sol.md`, `review-2026-12-10T164538Z-anthropic-claude-fable-5-2.md` and
  `review-2026-12-10T164732Z-google-gemini-4-neon.md`. None were left out
- 2026-12-10T16:49:17Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, took the findings of the merged
  review of `928f13ac`, accepted by the definition of the orchestrator and not by a decision of the human. `P4`: fixed,
  step 1 of `WORKFLOWS.md` says again that the specifier takes the findings with the developer, before the sentence of
  the command. `P1`: fixed, `plan.md` names the four test files in its list of files. `S1` stays open:
  `diagrams/components.svg` is generated on the host with `npm run diagrams`, and how the label renders is seen only
  then
- 2026-12-10T16:51:49Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at `55b53302` for
  merging as a delta review from `928f13ac`. Returned `S1`. The findings are in
  `.reviews/0153-ship-the-spec-reviewer/review-2026-12-10T165144Z-anthropic-claude-fable-5-2.md`. Did not verify the
  generation of the SVG and how its label renders, which need the host, the tests that need Docker, or the role in a
  live harness
- 2026-12-10T16:52:43Z [Junie, google/gemini-4-neon] as the reviewer, reviewed the unit at `55b53302` for merging as a
  delta review from `928f13ac`. Returned `S1`. The findings are in
  `.reviews/0153-ship-the-spec-reviewer/review-2026-12-10T165211Z-google-gemini-4-neon.md`. Did not verify generating or
  rendering `diagrams/components.svg` on the host, nor the 37 Docker-dependent tests skipped in this sandbox
- 2026-12-10T16:53:39Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `55b53302` for merging as a
  delta review from `928f13ac`. Returned `S1` in
  `.reviews/0153-ship-the-spec-reviewer/review-2026-12-10T165021Z-openai-gpt-6.2-sol.md`. `npm test` passed on retry
  with 2759 passed, 37 skipped and none failed. The first run exceeded the shell timeout. `npm run check-changes`
  passed. Did not generate or render the diagram.
- 2026-12-10T16:53:56Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `55b53302` into one. Returned `S1`. Blocking findings: `S1`. The merged review is
  `.reviews/0153-ship-the-spec-reviewer/merged-2026-12-10T165355Z-anthropic-claude-sonnet-5-5.md`, of the source reviews
  `review-2026-12-10T165021Z-openai-gpt-6.2-sol.md`, `review-2026-12-10T165144Z-anthropic-claude-fable-5-2.md` and
  `review-2026-12-10T165211Z-google-gemini-4-neon.md`. None were left out
- 2026-12-10T17:01:34Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, took the findings of the merged
  review of `55b53302`, accepted by the definition of the orchestrator and not by a decision of the human. `S1`: fixed
  by `536428a5`, which generated `diagrams/components.svg` on the host. On the final tree, `npm test` passed 2759 tests
  with none failing, `npm run check-changes` passed and `npm run kit -- refresh` wrote nothing. Every requirement R1 to
  R12 is traced to a ticked task of `plan.md`: R1 and R2 to part 2, R3 and R4 to parts 1 and 2, R5 to R9 and R11 to part
  3, R10 to part 2, R12 to part 4. The status stays `in-progress`
- 2026-12-10T17:03:49Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at `4fc14107` for
  merging as a delta review from `55b53302`. Returned no findings. The review is in
  `.reviews/0153-ship-the-spec-reviewer/review-2026-12-10T170348Z-anthropic-claude-fable-5-2.md`. Did not verify that
  `npm run diagrams` wrote the SVG and how it renders, which need the host, the tests that need Docker, or the role in a
  live harness
- 2026-12-10T17:03:54Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `4fc14107` for merging as a
  delta review from `55b53302`. Returned no findings. The review is in
  `.reviews/0153-ship-the-spec-reviewer/review-2026-12-10T170244Z-openai-gpt-6.2-sol.md`. `npm test` passed with 2759
  passed, 37 skipped and none failed. `npm run check-changes` passed. Verified the committed SVG and did not rerun its
  host generator.
- 2026-12-10T17:05:19Z [Junie, google/gemini-4-neon] as the reviewer, reviewed the unit at `4fc14107` for merging as a
  delta review from `55b53302`. Returned no findings. Saved the review in
  `.reviews/0153-ship-the-spec-reviewer/review-2026-12-10T170454Z-google-gemini-4-neon.md`. Did not visually inspect the
  rendered `diagrams/components.svg` in a viewer, nor run the 37 Docker-dependent tests skipped in this sandbox
- 2026-12-10T17:05:46Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `4fc14107` into one. Returned none. Blocking findings: none. The merged review is
  `.reviews/0153-ship-the-spec-reviewer/merged-2026-12-10T170546Z-anthropic-claude-sonnet-5-5.md`, of the source reviews
  `review-2026-12-10T170244Z-openai-gpt-6.2-sol.md`, `review-2026-12-10T170348Z-anthropic-claude-fable-5-2.md` and
  `review-2026-12-10T170454Z-google-gemini-4-neon.md`. None were left out
- 2026-12-10T18:49:53Z [human] set the unit to implemented, on the review at `4fc14107`. The status is `implemented`

## Amendments
