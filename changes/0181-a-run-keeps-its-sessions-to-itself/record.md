---
kind: feature
status: draft
timestamp: 2026-12-15T17:39:33Z
---

# 0181 A run keeps its sessions to itself

## Log

- 2026-12-15T17:40:19Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, wrote `spec.md` on the human's
  request, by the rule the human chose: every run shares only the logins, settings and caches, and keeps everything else
  in a directory of its own under `logs/`, the home volume included. Listed read-only what the log directory and the
  home volume of `agentrite-variants` hold, and found that OpenCode keeps its login and its sessions in one database, so
  R6 has the planner establish each harness's files first and bring a harness that cannot be split to the human. Named
  the directory after the branch rather than the unit, as the clone is, so that it also serves runs that name no unit.
  Left at `draft` for the human
- 2026-12-15T18:12:27Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` fully
  at `5a6132e6ea80615398e0725cfb91518480d1b87f`. Findings F1 to F8 are in
  `.reviews/0181-a-run-keeps-its-sessions-to-itself/spec-review-2026-12-15T181137Z-openai-gpt-6.3-astra.md`. Could not
  confirm the Antigravity login and conversations or Copilot sessions in the example project. Checked file and table
  names, not credential or session contents, model reasoning, live login, refresh or session resume. Checked 0179 and
  0180 against their specs only.

## Amendments
