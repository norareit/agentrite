---
kind: feature
status: approved
timestamp: 2026-12-09T23:39:59Z
---

# 0147 Write down the implicit contracts

## Log

- 2026-12-09T23:40:03Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, wrote the spec from the human's
  request and their decisions of this session, the kind promoted from a task to a feature since the work carries
  decisions and adds tests. The status is `draft`
- 2026-12-09T23:44:51Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, Reviewed the spec and record in full at
  `b56702ab52a9fb255d59b5c1fa86092831b023e3`. Returned `F1`, `F2`, `F3` and `F4` in
  `.reviews/0147-write-down-the-implicit-contracts/spec-review-2026-12-09T234351Z-openai-gpt-6.2-sol.md`. Could not
  check the original request or the epic design against the tracked material.
- 2026-12-09T23:50:26Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, revised the spec for `F1` to `F4` of
  the spec review, as the human accepted: a contract is an entry whether stated or not, the human and the roles are
  readers and a test needs code on one side, an example that contradicts its rule is corrected, and the rules of the
  removed paragraph of `SETUP.md` move to entries. Added the two searches that make the inventory complete, at the
  human's question, and left configuration out of it
- 2026-12-09T23:53:17Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, Reviewed the spec and record at
  `064fe6a79e63ca85ebf997176bcc851fe77186e8` as a delta from `b56702ab52a9fb255d59b5c1fa86092831b023e3`. Returned `F5`,
  `F6` and `F7` in
  `.reviews/0147-write-down-the-implicit-contracts/spec-review-2026-12-09T235244Z-openai-gpt-6.2-sol.md`. Could not
  check the original request or the epic design against the tracked material.
- 2026-12-09T23:58:36Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, revised the spec for `F5`, `F6` and
  `F7` of the delta spec review, as the human accepted: the code search covers all the kit's code and traces each form
  to its readers, the two searches define completeness, the correction of the example adds no test where no code reads
  the form, and an entry names the roles it binds, which a project's own role file follows
- 2026-12-10T00:01:27Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, Reviewed the spec and record at
  `7a42f171fc105dae65181dc63580e75e8ce441d9` as a delta from `064fe6a79e63ca85ebf997176bcc851fe77186e8`. Returned `F7`
  and `F8` in `.reviews/0147-write-down-the-implicit-contracts/spec-review-2026-12-10T000102Z-openai-gpt-6.2-sol.md`.
  Could not check the original request or the epic design against the tracked material.
- 2026-12-10T00:04:12Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, revised the spec for `F7` and `F8` of
  the second delta spec review, as the human accepted: an entry binds named roles of the kit or every role that writes
  or relies on its form, which is how an added role finds its entries, and a command's output to the person who runs it
  is a non-goal
- 2026-12-10T00:05:41Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, Reviewed the spec and record at
  `a10f8807d9dbc709f99917e5aaf0d3295b0eb132` as a delta from `7a42f171fc105dae65181dc63580e75e8ce441d9`. Returned `F9`
  in `.reviews/0147-write-down-the-implicit-contracts/spec-review-2026-12-10T000519Z-openai-gpt-6.2-sol.md`. Could not
  check the original request or the epic design against the tracked material.
- 2026-12-10T00:07:56Z [human] approved the spec. The status is `approved`
- 2026-12-10T00:13:04Z [Claude Code, anthropic/claude-opus-5-5] as the planner, wrote the plan. Read the non-goal on a
  command's output to the person who runs it as covering only output no role relies on, by the reason it gives, so the
  listing of `npx agentrite units`, which `process.md` tells an agent to read, is an entry: `F9` of the last spec
  review, left open at the approval

## Amendments
