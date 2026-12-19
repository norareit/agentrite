---
kind: feature
status: draft
timestamp: 2026-12-19T12:37:39Z
---

# The project's standards are a list of files, and a rule of AGENTS.md does not block

## Log

- 2026-12-19T12:39:03Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, wrote `spec.md` on the human's
  request, from the contradiction between the second blocking case of `process.md`, the one standards file
  `.agentrite/instructions.md` names and the rules a project keeps in its `AGENTS.md`. The human decided the dividing
  line between the files, `standards` as a list of files, the move of this repository's rules on the committed result
  into a standards file of its own, no check for overlong lines of code, and the review-merger's rule left as it is.
  Read the reviews of 0145, 0149, 0158 and 0180 in `.reviews/` and corrected the summary given by them: in 0158 and 0180
  a source blocked by "Match the surrounding code" of the standards. Chose that a `standards` written as a string stays
  valid as the list of one path, one item per file in the list of the instruction files, the two sentences in
  `process.md`, the sections moved whole into `standards.project.md`, and that the root's `agentrite.json` names that
  file only after the release, since the installed release refuses a list. Left at `draft` for the human
- 2026-12-19T13:20:56Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` in full
  at `50310adfab742900c9ccfcb0e986eec301761e3b`. Findings F1 to F9 are in
  `.reviews/0200-standards-as-a-list-of-files/spec-review-2026-12-19T132020Z-openai-gpt-6.3-astra.md`. Checked the
  request as recorded in the unit. Could not independently verify the original conversation, live harness loading or
  truncation by `agy`.

## Amendments
