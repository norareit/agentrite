---
kind: feature
status: implemented
timestamp: 2026-12-26T22:11:54Z
supersedes: 0205-wrap-only-the-paths-a-project-lists
---

# 0212 The kit wraps only what it writes

## Log

- 2026-12-26T22:12:04Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on the human's request, wrote
  `spec.md`: the kit drops `wrap`, its `pre-commit` hook and the rule of `process.md` to run it, and wraps only the
  entries it writes, at `wrapWidth` or on one line with the new value `null`; `refresh` removes the hook it wrote; a new
  contract, C38, says what the readers of `record.md` rely on when a project's formatter rewraps it; `SETUP.md` gives
  rumdl as an example; and this repository moves to rumdl 0.4.4 with a pre-commit hook of its own that checks. It
  replaces draft unit 0205, which the human is to cancel with `--by` this unit. The status is `draft`
- 2026-12-26T22:23:08Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` fully
  at `b8bcc8ff`. Findings: `F1`, `F2`, `F3`, `F4`, `F5`, `F6`, `F7`, `F8`. Saved in
  `.reviews/0212-the-kit-wraps-only-what-it-writes/spec-review-2026-12-26T222220Z-openai-gpt-6.3-astra.md`. Could not
  verify the exact historical 619-file trial, changes in rumdl defaults across releases or the original request beyond
  the unit documents.
- 2026-12-26T22:27:05Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on the human's request, settled the
  spec review's findings by fixing all eight: F1, R5 forbids only code that wraps or checks the wrapping of Markdown,
  and the process's readers stay; F2, an entry whose text holds a pipe or a tab is broken by R13, which keeps a line
  from reading as a table's header, R2 keeps today's lines wherever today's kit breaks, `.rumdl.toml` gains
  `code-spans = false`, checked with rumdl 0.4.4, and an entry the kit cannot break and rumdl reports is a limitation,
  recovered by `log --no-commit`; F3, C38 lets the spaces between two words become one; F4, R17 names a project's own
  hook that calls `wrap --check`; F5, a commit with no Markdown goes through without rumdl; F6, R14 lets the removal of
  R7 be described; F7, the commands commit through an index of their own, `log` only with `--message`; F8, the context
  says 0205 is cancelled. The spec grew from 3,782 to 4,285 words. The status stays `draft`
- 2026-12-26T22:27:05Z [human] declined BTR1, BTR2, BTR3 and BTR4
- 2026-12-26T22:32:46Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `896ee2c3` as a delta from `b8bcc8ff`. Findings: `F2`, `F9`, `F10`, `F11`, `F12`. Saved in
  `.reviews/0212-the-kit-wraps-only-what-it-writes/spec-review-2026-12-26T223212Z-openai-gpt-6.3-astra.md`. Could not
  verify the historical claim that no such unbreakable entry has ever been written.
- 2026-12-26T22:35:21Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on the human's request, settled the
  delta spec review's findings by fixing all five: F2, R2 keeps today's lines only where they meet R13, and R13 breaks
  at a run of spaces as at one; F9, C38 lets a run of spaces become one space and no more, so no space is added to a
  phrase a reader matches; F10, the limitation on entries the kit cannot break goes, since rumdl 0.4.4 at R20 passes a
  word, a code span, a link title and an HTML tag longer than the width alone on a line, each checked; F11, a word
  longer than 120 needs nothing, since `fmt` puts it on a line of its own, which `check` passes; F12, the decision on
  Prettier says rumdl changes line breaks and runs of spaces. The spec is 4,330 words. The status stays `draft`
- 2026-12-26T22:37:05Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `3f322a52` as a delta from `896ee2c3`. Finding: `F13`. Saved in
  `.reviews/0212-the-kit-wraps-only-what-it-writes/spec-review-2026-12-26T223641Z-openai-gpt-6.3-astra.md`.
- 2026-12-26T22:37:52Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on the human's request, settled F13 of
  the second delta spec review as a limitation: R13 lets a line pass the width wherever its rules leave no break that
  would shorten it, rather than only for a word or a construct longer than a line, and the decision on the lines the kit
  cannot break records that rumdl reports a line left long because every such break would open a block, which takes two
  words that together pass the width, recovered by `log --no-commit`. The status stays `draft`
- 2026-12-26T22:42:14Z [human] approved the spec. The status is `approved`
- 2026-12-28T16:03:13Z [Claude Code, anthropic/claude-opus-5-6] as the planner, stopped before writing `plan.md`, since
  the spec no longer fits the tree. R10 and R11 ask for a new entry `C38` of `CONTRACTS.md` and a test `C38`, and R16
  and two decisions name it, but since the approval unit 0209 gave `C38` to another entry, "The decision on the findings
  of a spec review", in `a5eb57c7`. `CONTRACTS.md` says that an id never changes and is never given to another entry, so
  the spec cannot be built as written. The next id that no entry has had is `C39`. No `plan.md` was written, and the
  unit goes back to the specifier and the human. The status stays `approved`
- 2026-12-28T16:11:49Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, on the human's decision, corrected
  `spec.md` to fit the tree as it is since units 0209 and 0210: the new contract entry and its test are `C39` wherever
  the spec named `C38`, which unit 0209 gave to another entry in `a5eb57c7`, and R15 gains that the bullet of "The
  project's settings" on what reads `agentrite.json` names neither `wrap` nor the `pre-commit` hook, a sentence unit
  0210 added in `fd04ad92`. Every other section the spec names was checked against the changes since the approval and
  needs nothing. The spec grew from 4,366 to 4,384 words. The status stays `approved`
- 2026-12-28T16:24:36Z [Claude Code, anthropic/claude-opus-5-6] as the planner, wrote `plan.md` against the corrected
  spec, which fits the tree. The way the hook of R21 calls rumdl was tried with rumdl 0.4.4: a staged file read from the
  index, through `git commit -- <path>` too, and a rumdl without its package for the platform. The status stays
  `approved`
- 2026-12-28T16:24:51Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, began the work. The status is
  `in-progress`
- 2026-12-28T16:30:37Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, compared the new `wrappedEntry`
  with that of the commit before it, at 100 and 120, by a scratch script that is not committed: 4,385 entries of
  `## Log` in `changes/` and 20,000 generated texts. No entry whose old lines met R13 is broken otherwise, and none has
  more characters past the width than before. Of the entries of the records, 17 results differ: 15 hold a pipe, a tab or
  a run of spaces, and in the other 2 the old lines were longer than R13 allows. None of them has a line that a parser,
  markdown-it, would read alike if broken further. No difference was a fault, so task 8 gained no case. Where the new
  lines read otherwise than the one line, each had a line that ends in a backslash, a break R13 does not forbid and the
  kit takes only when no other lets the line fit
- 2026-12-28T16:33:34Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, checked the text removed from
  `process.md` and reworded in `standards.project.md` with `git log -S`. The rule of `process.md` to run
  `npx agentrite wrap` was written by `02ea3324` of unit 0134, whose R19 asked for it and which R9 of this unit removes.
  The line limit was written by `02ea3324` and `44e0359f` of units 0134 and 0200, and its text on headings and
  definitions and on a table's line goes back to `1cff30e2` of unit 0094. R20 of unit 0134 kept what is true of this
  repository, the working tree's command at the default width, which R22 replaces by rumdl; R23 of unit 0200 moved the
  section whole; R25 of unit 0094, that a line of a table may be longer in every document, holds in the new wording with
  its strength. The clause of the rule of `process.md` against wrapping by hand and then correcting goes with the rule,
  and Markdown is still wrapped by the command. Searched again for the final wording of the line limit, which the
  commits of this unit alone added
- 2026-12-28T16:38:34Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, read the statement of R16 that
  without `stern = true` the last word of a line may run past the width as holding for headings and lines of code, and
  wrote it so in `SETUP.md`: with `reflow = true`, rumdl 0.4.4 reports a paragraph line whose last word runs past the
  width with `stern` set to either value, and only a heading or a line of code goes unreported without it.
- 2026-12-28T16:38:34Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, verified on the final tree.
  `npm test`, with ShellCheck on the `PATH`, reported 3594 tests, 3552 passed, 0 failed and 42 skipped: 39 need Docker;
  one needs a sandbox image with the `reference-transaction` hook of the working tree, which this unit does not change;
  and two are the junie pre-release cases, which the tests skip by design for a harness not installed from npm.
  `npm run check-changes` passed, and `npx rumdl check` passed on every Markdown file the unit changed. The searches of
  the plan find only what it allows, and `npm pack --dry-run` lists none of the files it names. In a scratch project set
  up by the installed release, `refresh` of the working tree printed `removed .git/hooks/pre-commit`, and a second one
  nothing of it.
- 2026-12-28T16:42:58Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at
  `73cd6e00bbdc564e973a6e48d1c767e60af68c72` for merging in full. Returned `S1`, `S2`, `S3`, `S4`, `P1`, `C1`, `C2` and
  `C3`. The findings are in
  `.reviews/0212-the-kit-wraps-only-what-it-writes/review-2026-12-28T164204Z-openai-gpt-6.3-astra.md`. Could not verify
  the exact scratch comparison and migration, the final handover or the skipped environments.
- 2026-12-28T16:44:20Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `73cd6e00bbdc564e973a6e48d1c767e60af68c72` for merging as a full review. Returned `S1`, `S2`, `S3`, `S4`, `P1` and
  `C1`. The findings are in
  `.reviews/0212-the-kit-wraps-only-what-it-writes/review-2026-12-28T164343Z-openai-gpt-6.2-sol.md`. Did not
  independently rerun the historical wrapping corpus or verify Docker-only, macOS or Bash 3.2 behavior.
- 2026-12-28T16:44:58Z [Claude Code, anthropic/claude-sonnet-5-6] as the review-merger, merged the reviews of the unit
  at `73cd6e00bbdc564e973a6e48d1c767e60af68c72` into one. Returned `S1`, `S2`, `S3`, `S4`, `S5`, `P1`, `C1`, `C2` and
  `C3`. Blocking findings: `S1`, `S2`, `S3`, `S4`, `S5`, `C1`, `C2`, `C3`. The merged review is
  `.reviews/0212-the-kit-wraps-only-what-it-writes/merged-2026-12-28T164458Z-anthropic-claude-sonnet-5-6.md`, of the
  source reviews `review-2026-12-28T164204Z-openai-gpt-6.3-astra.md` and
  `review-2026-12-28T164343Z-openai-gpt-6.2-sol.md`; none was left out
- 2026-12-28T18:24:44Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, regression run of `S1`, `S2`, `S3`
  and `S5`: at `974184ee`, without the fix, `tests/agentrite-wrap.test.mjs` failed in 6 tests, 4 of `S1` and 2 of `S2`,
  and `tests/repository-pre-commit.test.mjs` in 2, one of `S3` and one of `S5`. The test of `S5` failed there because
  `CONTRIBUTING.md` did not yet hold its command; with the earlier command in the test and that check taken out, on the
  fixed tree, the commit with an overlong line went through.
- 2026-12-28T18:24:44Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, regression run of `C1`, `C2` and
  `C3`: none, since they are about the length of lines, the nesting of a function and an unused pattern, and change no
  behavior.
- 2026-12-28T18:24:44Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, fixed `S1`, `S2`, `S3`, `S4`,
  `S5`, `P1`, `C1`, `C2` and `C3`, each accepted by the definition of the orchestrator, which accepts from round 2 the
  findings the implementer agrees with. `S1`: a break is forbidden only before what opens an HTML block in a paragraph.
  `S2`: a backslash before a space ends a destination, and the openers outside an open image are kept. `S3` and `S5`:
  the hook joins the name to `--stdin-filename`, and the link holds the absolute path of the script. `S4`: C39 names its
  readers and where they are. `P1`: task 9 says what the `approve` case shows. `C1`, `C2` and `C3`: the lines are
  wrapped, the reading of the spaces of a span is a function of its own and the unused pattern is gone. The lines of
  the 4431 entries of `## Log` in `changes/`, broken at 100 and 120, are the same before and after the fixes.
- 2026-12-28T18:24:44Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, verified on `172088bb`.
  `npm test`, with ShellCheck on the `PATH`, reported 3606 tests, 3564 passed, 0 failed and 42 skipped, the same kinds
  as before: 39 need Docker, one a sandbox image with the `reference-transaction` hook of the working tree, and two are
  junie pre-release cases. `npm run check-changes` passed, `npx rumdl check` passed on every Markdown file the unit
  changed, `npm pack --dry-run` lists neither `.rumdl.toml` nor a `pre-commit` file, and the search for the removed
  names finds only the line of `SETUP.md` that R17 asks for.
- 2026-12-28T18:27:18Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at
  `4ab7f3d017c392ddd4e9963d29cf2adf8d67f81e` for merging as a delta review from
  `73cd6e00bbdc564e973a6e48d1c767e60af68c72`. Returned `S1`, `P2`, `C4` and `C5`. The findings are in
  `.reviews/0212-the-kit-wraps-only-what-it-writes/review-2026-12-28T182642Z-openai-gpt-6.3-astra.md`. Could not verify
  the skipped environments.
- 2026-12-28T18:27:47Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `4ab7f3d017c392ddd4e9963d29cf2adf8d67f81e` for merging as a delta review from
  `73cd6e00bbdc564e973a6e48d1c767e60af68c72`. Returned `S1`, `S6` and `P2`. The findings are in
  `.reviews/0212-the-kit-wraps-only-what-it-writes/review-2026-12-28T182715Z-openai-gpt-6.2-sol.md`. Did not
  independently rerun the full historical wrapping corpus or verify the skipped environments.
- 2026-12-28T18:28:12Z [Claude Code, anthropic/claude-sonnet-5-6] as the review-merger, merged the reviews of the unit
  at `4ab7f3d017c392ddd4e9963d29cf2adf8d67f81e` into one. Returned `S1`, `S6`, `P2`, `C4` and `C5`; `S2`, `S3`, `S4`,
  `S5`, `P1`, `C1`, `C2` and `C3` are corrected. Blocking findings: `S1`, `S6`, `C4`. The merged review is
  `.reviews/0212-the-kit-wraps-only-what-it-writes/merged-2026-12-28T182812Z-anthropic-claude-sonnet-5-6.md`, of the
  source reviews `review-2026-12-28T182642Z-openai-gpt-6.3-astra.md` and
  `review-2026-12-28T182715Z-openai-gpt-6.2-sol.md`; none was left out
- 2026-12-28T18:30:10Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, regression run of `S1` and `S6`:
  at `77c06d9d`, without the fix, `tests/agentrite-wrap.test.mjs` failed in 2 tests, one of each.
- 2026-12-28T18:30:10Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, regression run of `C4`: none,
  since a helper that returns the positions rather than adding them to its argument changes no behavior.
- 2026-12-28T18:30:10Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, fixed `S1`, `S6`, `P2`, `C4` and
  `C5`, each accepted by the definition of the orchestrator. `S1`: the tag names of an HTML block are read in either
  case and the other openers as written. `S6`: `![` is an image opener only where the scanner reads the `!`. `P2`: the
  plan gives the hook's argument and link as built. `C4`: the positions of the spaces of a span are returned. `C5`: the
  comparison of the entry of 2026-12-28T18:24:44Z was over 4,431 list items of all sections of the records, not over
  4,431 entries of `## Log`, of which `172088bb` holds 4,392. Over those 4,392 alone, at 100 and 120, the lines are the
  same before and after the fixes of this round.
- 2026-12-28T18:30:10Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, verified on `775c7cb0`.
  `npm test`, with ShellCheck on the `PATH`, reported 3608 tests, 3566 passed, 0 failed and 42 skipped: 39 need Docker,
  one a sandbox image with the `reference-transaction` hook of the working tree, and two are junie pre-release cases.
  `npm run check-changes` passed, `npx rumdl check` passed on every Markdown file the unit changed, `npm pack --dry-run`
  lists neither `.rumdl.toml` nor a `pre-commit` file, and the search for the removed names finds only the line of
  `SETUP.md` that R17 asks for.
- 2026-12-28T18:32:09Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `96fac2097f5b40d112eb453cbf9155443d4d834f` for merging as a delta review from
  `4ab7f3d017c392ddd4e9963d29cf2adf8d67f81e`. Returned no findings. The review is in
  `.reviews/0212-the-kit-wraps-only-what-it-writes/review-2026-12-28T183149Z-openai-gpt-6.2-sol.md`. Did not verify the
  skipped environments.
- 2026-12-28T18:32:12Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at
  `96fac2097f5b40d112eb453cbf9155443d4d834f` for merging as a delta review from
  `4ab7f3d017c392ddd4e9963d29cf2adf8d67f81e`. Returned `C6` and `C7`. The findings are in
  `.reviews/0212-the-kit-wraps-only-what-it-writes/review-2026-12-28T183145Z-openai-gpt-6.3-astra.md`. Could not verify
  the skipped environments.
- 2026-12-28T18:32:33Z [Claude Code, anthropic/claude-sonnet-5-6] as the review-merger, merged the reviews of the unit
  at `96fac2097f5b40d112eb453cbf9155443d4d834f` into one. Returned `C6` and `C7`; `S1`, `S6`, `P2`, `C4` and `C5` are
  corrected. Blocking findings: `C6`, `C7`. The merged review is
  `.reviews/0212-the-kit-wraps-only-what-it-writes/merged-2026-12-28T183233Z-anthropic-claude-sonnet-5-6.md`, of the
  source reviews `review-2026-12-28T183145Z-openai-gpt-6.3-astra.md` and
  `review-2026-12-28T183149Z-openai-gpt-6.2-sol.md`; none was left out
- 2026-12-28T19:00:38Z [human] recorded an exception for finding `C7` of the merged review of `96fac209`: commit
  `775c7cb0`, which holds the fixes of `S1` and `S6` of round 2 together with the refactoring of `C4`, stays as it is
  and is not rewritten, as an exception to the rule of the standards that a commit changes what the code does or how it
  is written and not both. The exception holds for that commit alone, and `C6` is still to be fixed
- 2026-12-28T19:02:03Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, regression run of `C6`: none,
  since the name of a parameter that a callback does not use changes no behavior.
- 2026-12-28T19:02:03Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, fixed `C6`, accepted by the
  definition of the orchestrator: the callback of `spacesIn` names the parameter it does not use, and so do the two
  callbacks of this unit's tests that bound `_`. `C7` needs no change, by the exception the human recorded for
  `775c7cb0`.
- 2026-12-28T19:02:04Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, verified on `4d84b8be`.
  `npm test`, with ShellCheck on the `PATH`, reported 3608 tests, 3566 passed, 0 failed and 42 skipped, the same as on
  `775c7cb0`. `npm run check-changes` passed, `npx rumdl check` passed on every Markdown file the unit changed,
  `npm pack --dry-run` lists neither `.rumdl.toml` nor a `pre-commit` file, and the search for the removed names finds
  only the line of `SETUP.md` that R17 asks for.
- 2026-12-28T19:03:52Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at
  `1dfadcad94ef39bf9e1a245fa55b89e887ee350e` for merging as a delta review from
  `96fac2097f5b40d112eb453cbf9155443d4d834f`. Returned no findings. The review is in
  `.reviews/0212-the-kit-wraps-only-what-it-writes/review-2026-12-28T190331Z-openai-gpt-6.3-astra.md`. Could not verify
  the skipped environments.
- 2026-12-28T19:04:02Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `1dfadcad94ef39bf9e1a245fa55b89e887ee350e` for merging as a delta review from
  `96fac2097f5b40d112eb453cbf9155443d4d834f`. Returned `P3`. The findings are in
  `.reviews/0212-the-kit-wraps-only-what-it-writes/review-2026-12-28T190344Z-openai-gpt-6.2-sol.md`. Did not verify the
  skipped environments.
- 2026-12-28T19:04:18Z [Claude Code, anthropic/claude-sonnet-5-6] as the review-merger, merged the reviews of the unit
  at `1dfadcad94ef39bf9e1a245fa55b89e887ee350e` into one. Returned `P3`; `C6` is corrected, and `C7` is settled by the
  exception the human recorded. Blocking findings: none. The merged review is
  `.reviews/0212-the-kit-wraps-only-what-it-writes/merged-2026-12-28T190417Z-anthropic-claude-sonnet-5-6.md`, of the
  source reviews `review-2026-12-28T190331Z-openai-gpt-6.3-astra.md` and
  `review-2026-12-28T190344Z-openai-gpt-6.2-sol.md`; none was left out
- 2026-12-28T19:04:58Z [human] set the unit to implemented, on the review at `1dfadcad94ef39bf9e1a245fa55b89e887ee350e`.
  The status is `implemented`

## Amendments
