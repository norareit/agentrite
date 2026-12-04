---
kind: feature
status: draft
timestamp: 2026-12-03T17:40:29Z
---

# 0130 Antigravity CLI as a harness

## Log

- 2026-12-03T17:40:29Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master` at `05d0006`, on the
  human's request to add Junie CLI and Antigravity CLI as harnesses, as two units, with 0129 for Junie CLI. Read the
  Antigravity FAQ, its Additional Terms, and its documentation of the CLI's installation, headless mode, rules,
  subagents, hooks and settings. Checked `agy` 1.5.23 on the host and in throwaway containers of `node:26-trixie` as a
  user who is not root, with a DNS resolver that logged the names looked up, logged in to a free Google account of the
  human's through the pasted code: the installer and its manifest, `--help`, runs without a login, a review run, runs
  with `play.googleapis.com` and `lh3.googleusercontent.com` blocked, a forced refresh of the token, a model and an
  effort together, a command and a write in the default mode and in `plan` mode, instructions in `AGENTS.md`,
  `.agents/AGENTS.md` and an imported file in an untrusted directory, a custom agent in `.agents/agents/` as the main
  session, an unknown agent, `stream-json`, and a continued conversation. The human decided the latest release,
  checked, and the role through the opening words. Wrote `spec.md`. The status is `draft`
- 2026-12-04T14:10:17Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on the human's request brought the
  spec in line with how the spec review of 0129 was settled: requirement 3 imports the process and the standards in use
  with the notices of the other harnesses, requirement 4 starts a session with `--prompt-interactive` and a headless run
  with `--print` and gives `--skip-permissions` for both, requirement 8 adds the label and that a project cannot hold a
  version, requirement 14 keeps the trailer check as it is, requirement 15 makes `agy`'s own agents an exception,
  requirement 18 is new for "Adding a harness", and requirement 19 tests what they add. The human decided that a version
  a project holds is a limit. The status is `draft`
- 2026-12-04T14:27:39Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on the human's request brought the
  spec in line with how the delta spec review of 0129 was settled: requirement 3 says what `init` and `refresh` each do
  with a missing file, requirement 5 allows a run with no `init` line and names the headless run `agy --print` as
  requirement 4 does, and the context says that `--dangerously-skip-permissions` was tried in a headless run only. The
  status is `draft`
- 2026-12-04T20:19:02Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, Reviewed `spec.md` and `record.md` in full
  at `7bf97fd`. Findings F1 to F9 are in
  `.reviews/0130-antigravity-cli-as-a-harness/spec-review-2026-12-04T201807Z-openai-gpt-6.2-sol.md`. Checked `agy`
  1.5.23 help, logged-out behavior and unknown-agent output, and read the vendor manifest and documentation. Did not
  verify the date of the terms change, effective telemetry, successful login or token refresh, sandbox egress, live
  rules or hooks, cross-container resume, interactive permissions, update suppression, trailers or an image build with
  the latest release

## Amendments
