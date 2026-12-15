---
kind: task
status: draft
timestamp: 2026-12-15T18:36:04Z
---

# 0182 Remove the carrying over of logins

Unit 0181 gives every run of the sandbox a directory of its own and shares only the logins, the settings and the caches.
Its R10 has the wrapper take each harness's login from where it was kept before 0181, so that a project logged in before
the update stays logged in after it. R10 is temporary, there for the human's own projects only.

This task removes that carrying over from the wrapper, with its tests and what the documents say of it, so that a login
is taken only from where 0181 keeps it. It is done once the human's projects have each run on a release that holds 0181,
and not before, so 0181 is to be implemented and released first.

## Log

- 2026-12-15T18:36:12Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, wrote the record on the human's
  request, as the task that removes the carrying over of logins of R10 of unit 0181 once the human's projects have run
  on a release that holds 0181. Left at `draft` for the human

## Amendments
