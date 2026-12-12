---
kind: feature
status: draft
timestamp: 2026-12-12T10:46:43Z
---

# 0160 Copilot CLI as a harness

## Log

- 2026-12-12T10:46:43Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, on `master` at `bbf7c136`, on the
  human's request to add GitHub Copilot CLI as a harness. Read GitHub's documentation of the CLI's installation,
  authentication, programmatic use, custom agents, custom instructions, hooks and the allowlist. Checked `copilot`
  1.0.125 in a throwaway container of `node:26-trixie` as a user who is not root, with no login, since no licence was at
  hand: the install from npm, `--version`, `--help` and every help topic, the help of `login`, `update`, `sessions` and
  `instruction`, `copilot instruction list` in a project with `AGENTS.md` and `CLAUDE.md`, headless runs without a login
  in text and in JSON, a prompt joined to `--prompt=` that opens with a dash, an unknown option, an effort that is no
  level, the files it leaves in its home, and the schema of the session events the release holds. No run with a login
  was made, and the spec lists what is checked with a licence before the approval. Wrote `spec.md`, with a token file as
  for Junie, `CLAUDE.md` as the instruction file and the install from npm as the specifier's choices, which the human
  has not decided. The status is `draft`
- 2026-12-12T11:00:51Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, after the human took a licence of a
  personal account and installed `copilot` 1.0.125 on the host, made three headless runs there in a project made for it,
  through a proxy that logged the hosts asked for: a run as a custom agent with imports in `CLAUDE.md` and a shell
  command, a resumed run with all hosts but `api.github.com` and `api.individual.githubcopilot.com` refused, and a run
  with a subagent and client telemetry off. The human decided the token file, `CLAUDE.md` as the instruction file, and
  that the allowlist admits only hosts a run was seen to need. Revised `spec.md`: the context gives what the runs
  showed, requirement 5 tells the main agent's lines from a subagent's by `agentId`, requirement 13 admits the two hosts
  seen and no host of another licence, and the decisions record the two hosts, the second reading of `AGENTS.md` as a
  limit and the human's choices. The token file with `COPILOT_GITHUB_TOKEN` is not checked yet. The human has not
  decided BTR1 to BTR4. The status is `draft`
- 2026-12-12T11:17:37Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, after the human made the token and
  put it in the file, made two runs in a throwaway container with no other login: one with the token of the file, which
  answered, and one with a token GitHub does not accept, which exited `1` with its message on stderr. The human decided
  that unit 0161 is built first. Revised `spec.md`: the context gives the two runs and that a kept login on the host
  passes over a token GitHub does not accept, requirement 18 asks for Copilot CLI's section of `HARNESSES.md` in place
  of text in `SETUP.md`, and a decision records the order. The human has not decided BTR1 to BTR4. The status is `draft`
- 2026-12-12T16:59:21Z [Junie, openai/gpt-6.2-sol] as the spec-reviewer, Reviewed `spec.md` and `record.md` in full at
  `b12b571d` on `master`. Findings F1 to F10 are in
  `.reviews/0160-copilot-cli-as-a-harness/spec-review-2026-12-12T165842Z-openai-gpt-6.2-sol.md`. Did not independently
  verify authenticated runs or their behavior, Copilot in the kit's sandbox, updates, telemetry, account sync or the
  original request beyond the unit documents.

## Amendments
