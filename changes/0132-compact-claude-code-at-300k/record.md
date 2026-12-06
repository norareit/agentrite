---
kind: task
status: implemented
timestamp: 2026-12-04T18:34:51Z
---

# Compact Claude Code at 300k

Claude Code runs Sonnet with a context window of a million tokens and compacts only near its end. The implementer runs
of 0127 and 0129 in the sandbox let the context grow to about 365k, and every call re-reads the whole context: the run
of 0127 processed 73M input tokens in 369 calls and that of 0129 42M in 234 calls. What the implementer needs to go on
is on disk, in the ticked tasks of `plan.md`, the commits and `record.md`, so a summary loses little that matters.

This task makes every Claude Code session in this repository, on the host and in a unit run of the sandbox, compact as
if its window held 300k tokens. Claude Code reads the variable `CLAUDE_CODE_AUTO_COMPACT_WINDOW` for that, which
version 2.1.336 was checked to hold. The sandbox restricts no source of settings, so the project's settings reach a
unit run through its clone. The setting is this repository's own and not the kit's: no project that installs the kit
gets it.

The work:

* add `.claude/settings.json`, holding `"CLAUDE_CODE_AUTO_COMPACT_WINDOW": "300000"` under `env` and nothing else
* change the row of `.claude/` in "What the repository holds besides the package" of `CONTRIBUTING.md` so that it
  names the project's settings of Claude Code beside the role wrappers and the `/release` skill

## Log

- 2026-12-04T18:34:51Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, wrote the record. The status is
  `draft`
- 2026-12-06T16:28:51Z [human] approved the record. The status is `approved`
- 2026-12-06T16:34:43Z [Claude Code, anthropic/claude-opus-5-5] as the planner, found that the task needs no plan: it is
  two changes the record describes in full, a new `.claude/settings.json` and the row of `.claude/` in "What the
  repository holds besides the package" of `CONTRIBUTING.md`, and both fit the tree. `.claude/settings.json` does not
  exist yet, is not ignored and is outside the package's `files`, and no script of the kit writes it. The status stays
  `approved`
- 2026-12-06T16:40:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work. The status is
  `in-progress`
- 2026-12-06T16:41:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, added `.claude/settings.json` with
  the one `env` entry and changed the row of `.claude/` in `CONTRIBUTING.md`. The task has no plan. The setting's effect
  on a running session was not checked
- 2026-12-06T16:38:15Z [OpenCode, openai/gpt-6.1-sol] as the reviewer, made a full review of 0132 at
  `0447b68971f68058655d84bc8bbb91f6e8c505a5`, returning non-blocking C1 in
  `.reviews/0132-compact-claude-code-at-300k/review-20261206T163815Z.md`. `npm test` passed with 2,545 tests passed,
  37 skipped and none failed; `npm run check-changes` and `git diff --check` passed. Docker-dependent tests and
  compaction in a live Claude Code session could not be verified. The status stays `in-progress`
- 2026-12-06T16:50:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted finding C1 of the review
  by the definition of the orchestrator: the earlier entry named no suite run. On the committed tree `0447b68`, with a
  clean working tree, `npm test` reported 2582 tests, 2545 passed, 0 failed, 37 skipped, and `npm run check-changes`
  passed. The status is `in-progress`
- 2026-12-06T16:41:48Z [OpenCode, openai/gpt-6.1-sol] as the reviewer, made a delta review of 0132 at
  `60d8b2fa93eb1c5482544c0d3507706bef585ce9` from `0447b68971f68058655d84bc8bbb91f6e8c505a5`, verifying the
  correction of C1 and returning no new findings in
  `.reviews/0132-compact-claude-code-at-300k/review-20261206T164148Z.md`. `npm test` passed with 2,545 passed,
  37 skipped and none failed; `npm run check-changes` and `git diff --check` passed. Docker-dependent tests and
  live Claude Code compaction remain unverified. The status stays `in-progress`
- 2026-12-06T16:49:05Z [Claude Code, anthropic/claude-opus-5-5] on the human's word, set the unit to `implemented` by
  hand, since `agentrite complete` refused: the last review's entry is not of the form it reads, which is a matter of
  form, as its review file returns no finding. Finding C1 is corrected and no blocking finding is open, and the task has
  no plan. The one commit after the last review, `da8e282`, only re-pads the table in `CONTRIBUTING.md`. The status is
  `implemented`

## Amendments
