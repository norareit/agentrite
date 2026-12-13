---
kind: task
status: approved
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

## Amendments
