---
kind: feature
status: draft
timestamp: 2026-11-25T12:28:07Z
---

# 0122 Keep the kit's instructions short

## Log

- 2026-11-25T12:28:07Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master`, on the human's request
  to split the work on the kit's instructions in two: 0121 trims them, and this unit keeps them short afterwards, to be
  specified once 0121 is done. Numbered 0122: the highest number in `changes/` is 0121. Made it a feature, since it
  needs decisions. Wrote `spec.md` with what is known: the human wants a rule on writing short and a reminder to the
  maintainer, and no rule that asks the human about every unit. The requirements are provisional. The status is
  `draft`
- 2026-12-01T23:10:30Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master`, specified the unit now
  that 0121 is implemented, with what 0121 found and the human's decisions on it. The context gives the counts, where
  the growth came from, the five ways the text grew, and the rules 0121's own trim weakened that its review found. The
  requirements are no longer provisional: units no longer log `wc -w` and no unit asks the human about growth; the rule
  on saying each thing once without weakening it is in `standards.md`; the practices for the kit's own files, with the
  check of a shortened text against the units that wrote it, are in this repository's `AGENTS.md`; and step 3 of
  `RELEASING.md` gives the counts against the previous release. Beyond the request holds a command that prints the
  counts. The status stays `draft`
- 2026-12-01T23:16:08Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master`, on the human's decision
  made the count at step 3 of `RELEASING.md` a gate the human holds: where the total grew since the previous release,
  the agent asks whether to release or to trim first, and trimming first stops the release before anything is committed
  and discards the release notes of step 2. Where the total did not grow, it gives the counts and asks nothing. The
  non-goal now rules out code that refuses a unit or a release for growth. The status stays `draft`
- 2026-12-02T10:42:49Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, reviewed `spec.md` and `record.md` in full
  at `43b672638434`. Returned F1 to F9. The findings are in
  `.reviews/0122-keep-the-kits-instructions-short/spec-review-2026-12-02T104203Z.md`.
  Could not independently verify the private 0121 walkthrough, the original discussion of 0122 or a live release.

## Amendments
