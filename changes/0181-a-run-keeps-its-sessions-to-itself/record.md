---
kind: feature
status: approved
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
- 2026-12-15T18:29:34Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, revised `spec.md` on the spec review,
  at 1664 words from 1398. F1 fixed: a branch's directory is under `logs/branches/`, so no branch is named as the
  directory of `--in-place` and `--workdir`. F2 fixed: the log directory keeps unit 0035's name after the project root,
  with the limitation that two Compose projects of one root share a branch's directory. F3 fixed: R2 keeps a run's own
  files in its directory alone. F4 fixed: R4 and R8 hold whether the clone was kept or removed, and `--resume` of the
  orchestrator is in R4, with the limitation that a branch made again of the same name finds the earlier one's sessions.
  F5 fixed: R9 keeps a project's shared settings over the update. F6 fixed: R6 states what `record.md` holds before a
  harness's part is built, not the planner's tasks. F7 fixed: the context says unit 0035 made the log directory for a
  tool on the host, the logins coming with the sessions, and a decision says such a tool reads each run's directory. F8
  fixed: the decision on `--in-place` and `--workdir` no longer says they share one tree, and records that two such runs
  read each other's sessions
- 2026-12-15T18:36:12Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, revised `spec.md` on the human's
  decisions: the log directory keeps its name after the project root, R9 stays, and the run directories are named after
  the branch, all as recommended. BTR1 is taken as R10, and a decision makes R10 temporary, for the human's own
  projects, with task 0182 to remove it once they have run on a release that holds this unit. BTR2 is left out
- 2026-12-15T18:38:05Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `f6e5d21b38c76ba8b3a320efb5f8050e3e60f3cf` as a delta from `5a6132e6ea80615398e0725cfb91518480d1b87f`. Findings F9 and
  F10 are in `.reviews/0181-a-run-keeps-its-sessions-to-itself/spec-review-2026-12-15T183724Z-openai-gpt-6.3-astra.md`.
  Could not verify each harness’s startup behavior after skipping the migration release.
- 2026-12-15T18:39:22Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, revised `spec.md` on the delta spec
  review. F9 fixed: R1 writes each `/` of a branch's name as `~`, which git takes in no branch's name, so no branch's
  directory is inside another's and removing one removes no other. F10 fixed: R4 gives the command as
  `npx agentrite orchestrate <unit> --resume`
- 2026-12-15T18:42:18Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `e6116ec73dc300f6214d361f2ce87d489d923e30` as a delta from `f6e5d21b38c76ba8b3a320efb5f8050e3e60f3cf`, with no
  findings. Saved the review in
  `.reviews/0181-a-run-keeps-its-sessions-to-itself/spec-review-2026-12-15T184149Z-openai-gpt-6.3-astra.md`.
- 2026-12-15T18:43:53Z [human] approved the spec. The status is `approved`

## Amendments
