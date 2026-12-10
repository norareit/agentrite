---
kind: feature
status: implemented
timestamp: 2026-12-10T21:23:11Z
---

# 0156 Statistics of the spec reviews

## Log

- 2026-12-10T21:23:41Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master`, on the human's request to
  keep in this repository the script that measured the spec reviews before release 9.2.0, as the baseline to compare the
  reviews after it with. Made it a feature rather than a task, since the periods, the reading of the findings and the
  command need decisions. Ran the scratch script on the records and `.reviews` of this repository for the baseline in
  the Context, read "What the repository holds besides the package" and "Commands" of `CONTRIBUTING.md` and "Exit
  statuses" of `COMMANDS.md`, and stated the usage the unit supports, as the specifier of 9.2.0 asks. Wrote `spec.md`.
  The status is `draft`
- 2026-12-10T21:25:35Z [human] approved the spec. The status is `approved`
- 2026-12-10T21:29:45Z [Claude Code, anthropic/claude-opus-5-5] as the planner, wrote `plan.md` against the tree of the
  unit's branch. Read R2 as the only reading that works where git finds no commit that added an entry or cannot show
  `spec.md` at it: that count of words is unknown and the unit has no growth. The plan reads the kinds from a list in
  the command that a test holds equal to `roles/spec-reviewer.md`, and ends with a task that compares the command's
  output with the baseline of the Context
- 2026-12-10T21:30:09Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work. The status is
  `in-progress`
- 2026-12-10T21:36:09Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, ran
  `npm run spec-review-stats -- --split 2026-12-10T11:11:09Z --split 2026-12-10T21:09:25Z` on the host's repository and
  compared its first two periods with the baseline of the Context. Units (19 and 5), spec reviews per unit (2.5 and
  3.0), new findings per unit (9.5 and 7.6), new findings of the first review (6.3 and 5.2), later reviews (1.2 over 13
  and 0.0 over 5), growth (+31% from +11% to +62%, and +33% from +8% to +58%) and the share of missing decisions of the
  first period (45%) match. Three figures differ: the new findings of the second review of the first period are 2.4 and
  not 2.8, since R3 divides by all units and a unit without a second review adds 0, where the baseline divided by the 16
  units that have one (2.4 times 19 over 16 is 2.85); the second period's 2.4 matches; the share of missing decisions of
  the second period is 29% (11 of 38) and not 28%; and the growth of the first period is over 16 units. The spec is not
  changed for a difference
- 2026-12-10T21:36:09Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, ran `npm test` (2801 pass, 0
  fail) and `npm run check-changes` on the tree of the commit that described the command, and ran
  `npm run spec-review-stats -- --bogus` (exit 2 with the usage) and the command in `/tmp` (exit 1). The tests of the
  first commit were seen to fail with the command's file absent. The unit is left at `in-progress`
- 2026-12-10T21:41:31Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `801c87b4` for merging as a
  full review. Returned `S1`, `S2`, `S3`, `P1` and `C1`. The findings are in
  `.reviews/0156-statistics-of-the-spec-reviews/review-2026-12-10T214051Z-openai-gpt-6.2-sol.md`. `npm test` passed with
  2801 passes and 37 skips; the skipped cases were not verified. `npm run check-changes` passed.
- 2026-12-10T21:43:48Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at `801c87b4` for
  merging as a full review, the run holding no review before it. Returned `S1`, `S2`, `P1`, `P2`, `C1`, `C2`, `C3` and
  `C4`. The findings are in
  `.reviews/0156-statistics-of-the-spec-reviews/review-2026-12-10T214328Z-anthropic-claude-fable-5-2.md`. Did not verify
  the figures of the scratch script behind the baseline, which the repository does not hold, nor the command on the host
- 2026-12-10T21:46:46Z [Junie, google/gemini-4-neon] as the reviewer, reviewed the unit at `801c87b4` for merging as a
  full review. Returned `P1`, `P2`, `C1` and `C2`. The findings are in
  `.reviews/0156-statistics-of-the-spec-reviews/review-2026-12-10T214608Z-google-gemini-4-neon.md`. Did not verify the
  37 skipped Docker-dependent tests in `npm test`, since this container has no Docker
- 2026-12-10T21:47:55Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `801c87b4` into one. Returned `S1`, `S2`, `S3`, `S4`, `P1`, `P2`, `C1`, `C2`, `C3`, `C4` and `C5`. Blocking
  findings: `S1`, `S2`, `S3`, `C1`, `C2`. The merged review is
  `.reviews/0156-statistics-of-the-spec-reviews/merged-2026-12-10T214751Z-anthropic-claude-sonnet-5-5.md`, of the source
  reviews `review-2026-12-10T214051Z-openai-gpt-6.2-sol.md`, `review-2026-12-10T214328Z-anthropic-claude-fable-5-2.md`
  and `review-2026-12-10T214608Z-google-gemini-4-neon.md`. None was left out
- 2026-12-10T21:51:02Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted the findings `S1`, `S2`,
  `S3`, `C1`, `C2`, `C3`, `C4`, `C5`, `P1` and `P2` of the merged review of `801c87b4`, as the definition of the
  orchestrator accepts the findings the implementer agrees with, and not as a decision of the human, and fixed them on
  `e425e6e4`: ranges written with `through` and sentences that say which findings were checked in the fallback, the
  parts of the output that `CONTRIBUTING.md` left out, the name of the callback variable, tests for the sign and zero of
  the percent, a first count of 0 and a link above a findings file (seen to fail without the check), an end-to-end
  fixture with two reviews, a note and a statement of another author before the approval and a spec grown after it,
  whose whole output is compared, the singular of a count of one, the fixture variable that was misnamed, and a findings
  file read only where no link stands in the way of its path. `npm test` reports 2804 pass and 0 fail on `e425e6e4`
- 2026-12-10T21:51:02Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, proposed to decline `S4`: the two
  figures differ since the spec's R3 fixes the mean over all units and the share of the kinds, which the command
  follows, and the baseline of the Context came from a scratch script that divided differently, as the record already
  logs. The correction is to the baseline of the spec, which the implementer does not change
- 2026-12-10T21:56:52Z [human] decided finding S4 of the merged review of 801c87b4 to be fixed, so the proposed decline
  of it is not taken: R3 takes the mean of the new findings of a second review over the units that have one, with their
  number, as for a later review, and the table of the Context gives 29% for the missing decisions of the second period
- 2026-12-10T21:56:52Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, corrected `spec.md` on the human's
  decision on S4. R3 now gives the mean of the new findings of a second review, as of a later review, over the reviews
  of its kind there are and with their number, rather than per unit, so that a unit approved after one review does not
  lower it. The table of the Context gives the number of second reviews, and 29% for the missing decisions of the second
  period, the command's rounding of 11 of 38. The status stays `in-progress`
- 2026-12-10T21:59:23Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, followed R3 as the specifier
  corrected it on the human's decision to fix `S4`, on `ef2a0db8`: the command, its tests and `CONTRIBUTING.md` give the
  new findings of a second review as a mean over the second reviews, with their number, and `plan.md` says so.
  `npm test` reports 2804 pass and 0 fail.
  `npm run spec-review-stats -- --split 2026-12-10T11:11:09Z --split 2026-12-10T21:09:25Z` gives the table of the
  Context for the units, the reviews per unit, the new findings per unit, the first, second and later reviews (2.8 over
  16 and 2.4 over 5, 1.2 over 13 and 0.0 over 5), the growth and the share of missing decisions (45% and 29%)
- 2026-12-10T22:04:29Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at `1b99c327` for
  merging as a delta review from `801c87b4`, the commit of the merged review. Verified `S1` to `S4`, `P1`, `P2` and `C1`
  to `C5` of it. Returned `S2`, `P3`, `P4`, `C3` and `C6`. The findings are in
  `.reviews/0156-statistics-of-the-spec-reviews/review-2026-12-10T220423Z-anthropic-claude-fable-5-2.md`. Did not verify
  the command on the host, and took the decision of the human on `S4` from the record
- 2026-12-10T22:05:20Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `1b99c327` for merging as a
  delta review from `801c87b4`. Returned `S2`, `P3`, `C2` and `C3`. The findings are in
  `.reviews/0156-statistics-of-the-spec-reviews/review-2026-12-10T220437Z-openai-gpt-6.2-sol.md`. `npm test` passed with
  2804 passes and 37 skips; the skipped cases were not verified. `npm run check-changes` passed. Did not rerun the
  original scratch baseline script.
- 2026-12-10T22:09:40Z [Junie, google/gemini-4-neon] as the reviewer, reviewed the unit at `1b99c327` for merging as a
  delta review from `801c87b4`. Returned `S2`, `C2` and `C3`. The findings are in
  `.reviews/0156-statistics-of-the-spec-reviews/review-2026-12-10T220901Z-google-gemini-4-neon.md`. Did not verify the
  37 skipped Docker-dependent tests in `npm test`, since this container has no Docker
- 2026-12-10T22:10:52Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `1b99c327` into one. Returned `S2`, `P3`, `P4`, `C2`, `C3` and `C6`. Blocking findings: `S2`, `P3`, `C2`. The
  merged review is
  `.reviews/0156-statistics-of-the-spec-reviews/merged-2026-12-10T221052Z-anthropic-claude-sonnet-5-5.md`, of the source
  reviews `review-2026-12-10T220423Z-anthropic-claude-fable-5-2.md`, `review-2026-12-10T220437Z-openai-gpt-6.2-sol.md`
  and `review-2026-12-10T220901Z-google-gemini-4-neon.md`. None was left out
- 2026-12-10T22:13:52Z [human] decided the proposed decline of `S4`: to be fixed
- 2026-12-10T22:13:52Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted the findings `S2`, `P3`,
  `P4`, `C2`, `C3` and `C6` of the merged review of `1b99c327`, as the definition of the orchestrator accepts the
  findings the implementer agrees with, and not as a decision of the human, and fixed them on `ed9013d5`. `S2`: the
  fallback leaves out a sentence that opens with `The verification of` as with `Checked`, and of the 63 real entries
  with a findings file one still gives other labels, an entry of 0120 that names `F4` which its file does not hold.
  `P3`: wrote the human's decision on the proposed decline of `S4` in the form the kit reads, as an entry of `[human]`
  for the decision the human gave in the session. `P4`: `plan.md` now names the ranges with `through`, the sentence left
  out, the check of the whole path and the tests added. `C2`, `C3`: tests for a findings file that is a directory, and a
  fixture whose specs at the entries around the first review and the approval differ and whose splits fall between the
  reviews of a unit, each seen to fail when the guard, the parent commit, the author of the approval or the period of
  the first review is taken out. `C6`: `count` is `pluralized`, which `unitLine` uses too. `npm test` reports 2806 pass
  and 0 fail on `ed9013d5`
- 2026-12-10T22:16:15Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at `3ce7c48a` for
  merging as a delta review from `1b99c327`, the commit of the merged review. Verified `S2`, `P3`, `P4`, `C2`, `C3` and
  `C6` of it, and `S4` after the decision of the human. Returned `P4`. The findings are in
  `.reviews/0156-statistics-of-the-spec-reviews/review-2026-12-10T221615Z-anthropic-claude-fable-5-2.md`. Did not verify
  the command on the host, and took the decision of the human on `S4` from the record
- 2026-12-10T22:17:14Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `3ce7c48a` for merging as a
  delta review from `1b99c327`. Returned `P4`. The findings are in
  `.reviews/0156-statistics-of-the-spec-reviews/review-2026-12-10T221648Z-openai-gpt-6.2-sol.md`. `npm test` passed with
  2806 passes and 37 skips; the skipped cases were not verified. `npm run check-changes` passed. Did not rerun the
  original scratch baseline script.
- 2026-12-10T22:19:45Z [Junie, google/gemini-4-neon] as the reviewer, reviewed the unit at `3ce7c48a` for merging as a
  delta review from `1b99c327`. Returned `P4`. The findings are in
  `.reviews/0156-statistics-of-the-spec-reviews/review-2026-12-10T221904Z-google-gemini-4-neon.md`. Did not verify the
  37 skipped Docker-dependent tests in `npm test`, since this container has no Docker
- 2026-12-10T22:20:25Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `3ce7c48a` into one. Returned `P4`. Blocking findings: none. The merged review is
  `.reviews/0156-statistics-of-the-spec-reviews/merged-2026-12-10T222025Z-anthropic-claude-sonnet-5-5.md`, of the source
  reviews `review-2026-12-10T221615Z-anthropic-claude-fable-5-2.md`, `review-2026-12-10T221648Z-openai-gpt-6.2-sol.md`
  and `review-2026-12-10T221904Z-google-gemini-4-neon.md`. None was left out
- 2026-12-10T23:07:05Z [human] set the unit to implemented, on the review at `3ce7c48a`. The status is `implemented`

## Amendments
