---
kind: bug
status: draft
timestamp: 2026-12-17T00:34:22Z
---

# The suite runs the same git hooks in the sandbox as on the host

## Log

- 2026-12-17T00:35:03Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master`, wrote `spec.md` on the
  human's request for a bug unit on two tests that fail on the host and pass in the sandbox, and on the difference that
  let every unit run since 0186 miss them. Reproduced the failure on the host and its passing with `core.hooksPath`
  given by the environment, as the sandbox gives it, and read the hook, `container/compose.yml` and
  `container/sandbox.sh`. Did not run the suite in the sandbox: that the tests pass there is taken from the records of
  0186, 0189 and 0190. The specifier's choices, which the human has not decided: R2 and R3 beside the two tests, the fix
  on the side of the tests and not of the hook, and the readings left to the plan. The status is `draft`
- 2026-12-17T00:39:21Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` in full
  at `4c50a3f4a24eace08e1e5a4644f6b4c367da5403`. Findings F1 to F5 are in
  `.reviews/0193-the-suite-runs-the-same-git-hooks-in-the-sandbox/spec-review-2026-12-17T003831Z-openai-gpt-6.3-astra.md`.
  Could not verify every historical sandbox run individually

## Amendments
