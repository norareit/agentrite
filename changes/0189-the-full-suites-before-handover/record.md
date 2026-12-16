---
kind: task
status: approved
timestamp: 2026-12-16T19:28:23Z
supersedes: 0187-the-full-suites-run-at-a-commit
---

# 0189 Run the full suites on the final tree before handover

The first implementer of 0186 ran `npm test` eight times in about 22 minutes. Those runs took about 12 minutes. With the
same nine commits touching files outside `changes/`, the rule of 0187 would have required nine runs. Moving the full
suites from each edit to each commit can still leave the implementer waiting longer than before.

Replace the last bullet of "Testing" in `standards.md` with:

```markdown
* Run the tests that cover a change as you make it, and the full suites on the final tree before handing over the work
```

An intermediate commit alone no longer calls for a full run. Earlier runs are allowed, but a run before the last edit
does not count as the final run. The reviewer still runs the full suites independently.

## Log

- 2026-12-16T19:28:34Z [OpenCode, openai/gpt-6.3-astra] as the specifier, drafted the task to supersede 0187 at the
  human’s request. Checked R1 and R2 of 0187 and the commits found by `git log -S`, `ee50cbfb` and `23660f58`. The
  change replaces the timing in R1, keeps the tests during the work and preserves R2. The status is `draft`
- 2026-12-16T19:29:44Z [human] approved the record. The status is `approved`

## Amendments
