---
kind: task
status: implemented
timestamp: 2026-12-13T22:29:03Z
---

# 0173 Name the test commands in AGENTS.md

A reviewer runs the suites, and the standards send it to the project's own documentation for the commands. This
repository's `AGENTS.md` does not name them, so a reviewer looks for them in `CONTRIBUTING.md`, a document of 44 kB. Of
the ten sessions in which Antigravity CLI reviewed a unit here, from 0150 to 0171, eight read that document whole and
two read parts of it. What a session has read is sent again with every later call: in the review of 0171 it came to
roughly 0.7 million of the 6.7 million tokens of that session.

The task adds this section to `AGENTS.md`, directly after "The kit's command", and changes nothing else:

```markdown
## The suites

The full suite is `npm test`, and the change check is `npm run check-changes`. In the sandbox, which has no Docker, the
tests that need it are skipped. Running them takes nothing more from [CONTRIBUTING.md](CONTRIBUTING.md).
```

Decided in writing the record:

* The section names the commands and does not forbid reading `CONTRIBUTING.md`. A reviewer told only not to read it
  would still lack the commands, and a unit that changes what the document covers needs its parts read
* It is for this repository alone. The kit's files and templates do not change
* Nothing makes a harness leave the document unread. Whether the section has its effect shows in the sessions of
  Antigravity CLI after it, against the eight of ten above

## Log

- 2026-12-13T22:29:03Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on the human's request, after a
  comparison of what the reviewers of 0171 used, wrote the record. The reads of `CONTRIBUTING.md` were counted in the
  sessions kept on the host, and the tokens are an estimate from the growth of the context. The status is `draft`
- 2026-12-13T23:46:52Z [human] approved the record. The status is `approved`
- 2026-12-13T23:47:28Z [Antigravity CLI, google/claude-sonnet-5-5] as the implementer, began the work. The status is
  `in-progress`
- 2026-12-13T23:50:32Z [Antigravity CLI, google/claude-sonnet-5-5] as the implementer, added the section "The suites" to
  AGENTS.md, as the record gives it. On the final tree, `npm run check-changes` reported nothing, and `npm test` ended
  with 2 failures in tests/agentrite-orchestrate-group.test.mjs, both of which check that a process is gone after a
  signal (`a signal to the command ends both steps of a group`,
  `a step of a group past its time limit is ended while the other ends on its own`); a rerun of that file alone gave the
  same 2 failures, 46 of 48 passing. They were not run without the change, and the change is to a Markdown file those
  tests do not read, so they are most likely the sandbox of this session. The status is `in-progress`
- 2026-12-13T23:54:15Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `284961fa` as a full review.
  Returned `C1`. Blocking findings: `C1`. The findings are in
  `.reviews/0173-name-the-test-commands-in-agents-md/review-2026-12-13T235337Z-openai-gpt-6.2-sol.md`. The full suite
  and change check passed. Did not verify the historical session counts or measure later sessions.
- 2026-12-13T23:56:26Z [Antigravity CLI, google/claude-sonnet-5-5] as the implementer, on review finding `C1`: the
  implementation was committed on `master` because the human asked for the unit to be implemented straight on `master`
  and not on a branch, so the exception to the rule of `process.md` on the unit's branch is the human's request. The
  commit is not rewritten. The review also reports that the 2 orchestrator process-exit tests that failed in the
  implementer's sandbox pass on `284961fa`, so that failure was of that sandbox. The status is `in-progress`
- 2026-12-14T00:06:03Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `8079732e` as a delta review
  from `284961fa`. Returned no new findings. Blocking findings: none. The findings are in
  `.reviews/0173-name-the-test-commands-in-agents-md/review-2026-12-14T000505Z-openai-gpt-6.2-sol.md`. The full suite
  and change check passed. Did not verify the cause of the earlier test failures.
- 2026-12-14T00:06:53Z [human] set the unit to implemented by force on `master`, without the checks of the review. The
  status is `implemented`

## Amendments

- 2026-12-14T12:23:03Z [Claude Code, anthropic/claude-sonnet-5-5] added to the log the entry of the first review, of
  `284961fa`, by merging the unit's branch, which alone held it, on the human's request.
