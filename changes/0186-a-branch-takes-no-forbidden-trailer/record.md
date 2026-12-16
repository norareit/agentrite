---
kind: feature
status: draft
timestamp: 2026-12-16T14:37:18Z
---

# 0186 A branch takes no commit with a forbidden trailer

## Log

- 2026-12-16T14:38:02Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master`, wrote `spec.md` on the
  human's request to keep a harness from committing a forbidden trailer past the `commit-msg` hook, after Junie did so
  with `--no-verify` in 22 commits of three projects. Made it a feature. Read Junie's sessions of 2026-12-11 and
  2026-12-12 and the prompt in its jar, "Git hooks" of `SETUP.md`, "Commit messages" and "Getting the work back" of
  `SANDBOX.md`, C16 of `CONTRACTS.md`, the hooks of the image and the bring-back of the wrapper, and tried the hook in a
  scratch repository. The human chose the rule in the standards, the refusal message and the `reference-transaction`
  hook in one unit, commits on a remote-tracking ref as known history, and the host's hook in place of a check of its
  own at the bring-back, and declined recording the commits elsewhere. The specifier's choices, which the human has not
  decided: the wording of R1, R2 and R6, the refs under `refs/remotes/sandbox/` as not known, and the commands R4 names.
  The status is `draft`
- 2026-12-16T15:09:03Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master`, added to the non-goals
  the check of wrapping where a branch moves, on the human's decision, after another session noted that `--no-verify`
  skips the `pre-commit` hook too. None of the 22 commits with Junie's trailer holds Markdown that `npx agentrite wrap`
  would change. The status is `draft`
- 2026-12-16T18:01:41Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master`, moved BTR2 into the
  requirements as R11 on the human's decision: `init` and `refresh` give a notice where git is older than 2.28. The
  status is `draft`
- 2026-12-16T18:07:01Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` in full
  at `4e342136e95e38023907d49d99630f8c7d203c15`. Findings F1, F2, F3, F4, F5 and F6 are in
  `.reviews/0186-a-branch-takes-no-forbidden-trailer/spec-review-2026-12-16T180557Z-openai-gpt-6.3-astra.md`. Could not
  verify that no Junie setting disables the trailer or that the hook was installed for each of the 22 commits.

## Amendments
