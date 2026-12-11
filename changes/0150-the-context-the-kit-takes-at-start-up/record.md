---
kind: feature
status: in-progress
timestamp: 2026-12-10T12:43:33Z
---

# 0150 The context the kit takes at start-up

## Log

- 2026-12-10T12:44:57Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on the human's request to see at every
  release how much context the kit takes at start-up, per role, without blocking a developer who has no
  harness-telemetry, as decided with the human: the start-up per role and harness counted from the files, the observed
  first-call input and reads from harness-telemetry where it is installed, each read counted once, and a JSON command of
  harness-telemetry as the contract. Made it a feature, since the work needs decisions. Read how the harness modules
  describe the files a harness loads, the role wrappers, step 3 of `RELEASING.md` and the measurement logged in 0121.
  Wrote `spec.md`. The counterpart is harness-telemetry's unit 0012. The status is `draft`
- 2026-12-10T13:16:41Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on the human's decision on
  harness-telemetry's unit 0012, revised `spec.md`: the contract holds the runs of every harness and `reads_recorded`,
  the observed data shows runs and first calls of every harness and reads only where they are recorded. The status stays
  `draft`
- 2026-12-10T13:30:04Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, Reviewed `spec.md` and `record.md` at
  `ccc02f2f` as a full review. Returned `F1`, `F2`, `F3`, `F4`, `F5`, `F6` and `F7`. The findings are in
  `.reviews/0150-the-context-the-kit-takes-at-start-up/spec-review-2026-12-10T132911Z-openai-gpt-6.2-sol.md`. Could not
  verify live telemetry JSON, first-call payloads in the harnesses or the original discussion beyond the record.
- 2026-12-10T13:46:32Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, went over the spec review's findings
  with the human, who decided each, and revised `spec.md`. F1: the command counts a given revision's files, with the
  current kit deciding what a role loads, as a recorded limitation. F2: the counts are of what a session is expected to
  take in before its work, not of its first call, and both measures follow one harness over time and do not compare
  harnesses, which the output and the release step say. F3: a role's start is counted as `agentrite run` makes it, with
  a start as a subagent beside it where it differs. F4: a decision on the supported usage. F5: the seven roles of this
  repository's `agentrite.json`. F6: a run whose agent is none of those roles has no role. F7: the files are named as a
  fresh project gets them, and the decision on where the kit's lists come from is gone. The status stays `draft`
- 2026-12-10T13:51:27Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `77d28f7e` as a delta from `ccc02f2f`. Returned `F2`, `F8`, `F9`, `F10` and `F11`. The findings are in
  `.reviews/0150-the-context-the-kit-takes-at-start-up/spec-review-2026-12-10T135046Z-openai-gpt-6.2-sol.md`. Could not
  verify live telemetry JSON, observed role attribution or live first-call payloads.
- 2026-12-10T13:59:20Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, went over the delta spec review's
  findings with the human, who decided each, and revised `spec.md`. F2: the Context says what a session is meant to take
  in, by loading or by being told to read. F8: the opening of the output tells the estimates from the tokens a harness
  reported. F9: a role that a revision does not have is shown as not in the kit there. F10: the reason for the seven
  roles says that 0121 measured six. F11: the report marks the harnesses whose runs in a role are counted under no role.
  The status stays `draft`
- 2026-12-10T14:02:30Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `e65262cd` as a delta from `77d28f7e`. Returned `F11`. The findings are in
  `.reviews/0150-the-context-the-kit-takes-at-start-up/spec-review-2026-12-10T140202Z-openai-gpt-6.2-sol.md`. Could not
  verify live telemetry JSON or observed role attribution.
- 2026-12-10T14:05:42Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, revised `spec.md` on F11 of the second
  delta spec review: the note on Codex and Antigravity CLI names their main sessions started in a role as counted under
  no role, and their subagents count under the role the harness records. The status stays `draft`
- 2026-12-10T14:06:34Z [human] approved the spec. The status is `approved`
- 2026-12-11T10:41:30Z [Claude Code, anthropic/claude-opus-5-5] as the planner, wrote `plan.md` against the tree of the
  unit's branch. Read two things the spec leaves to the build as the only workable ones: without `--since` the command
  prints no observed data and says that `--since` gives it, since requirement 6 takes the time as given and names no
  default, and the fresh `AGENTS.md` of a harness is filled for a project of that one harness, so that a harness's
  figure does not move when another is added to the kit. The status stays `approved`
- 2026-12-11T10:42:08Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work. The status is
  `in-progress`
