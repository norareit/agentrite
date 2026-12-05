---
kind: feature
status: draft
timestamp: 2026-12-04T21:10:00Z
---

# Wrap Markdown prose with a command

## Log

- 2026-12-04T21:10:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the specifier, on `master` at `ac13c2a`, on the
  human's request for a `wrap` command that rewraps Markdown prose to a configured width, a git hook that checks it and
  a rule in `process.md`, wrote the spec. Read `SETUP.md` "Git hooks" and "The project's settings", `COMMANDS.md` and
  its exit statuses, and `AGENTS.md`. The spec decides the setting `wrapWidth`, the `pre-commit` hook, the reading of
  the index by `--check`, and how `AGENTS.md` points to the rule. The status is `draft`
- 2026-12-05T00:26:57Z [human] approved the spec. The status is `approved`
- 2026-12-05T08:00:00Z [Claude Code, anthropic/claude-sonnet-5-5] on the human's request, returned the unit to `draft`
  so that the spec is reviewed before it is approved. A planner run that stopped before writing a plan found two gaps
  that the spec must settle. First, `log`, `cancel` and `complete` wrap the entry they write by a rule of their own, so
  an entry that the `pre-commit` hook of requirement 16 would refuse could be written and then refused at its own
  commit, and the spec has to say whether they wrap by the module of requirement 24 at the project's `wrapWidth`, or
  commit without running the hooks. Second, in the sandbox git's hooks directory is the image's, which belongs to root,
  so the spec has to say what `init` and `refresh` do there for the `pre-commit` hook. The status is `draft`
- 2026-12-05T00:55:14Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, Reviewed `spec.md` and `record.md` in full
  at `ee4458c`. Findings F1 to F9 are in
  `.reviews/0134-wrap-markdown-prose/spec-review-2026-12-05T005413Z-openai-gpt-6.2-sol.md`. Could not check the original
  request beyond the summary in the record.

## Amendments
