---
kind: task
status: draft
timestamp: 2026-12-29T13:57:48Z
supersedes: 0217-agrt-as-a-short-name
---

# Remove the pointer agrt

Unit 0217 gave the kit the second command `agrt` and wrote a pointer package to hold that name on the npm registry. The
registry refused the pointer on 2026-12-29 with status 403, as a name too similar to the existing packages `arg`,
`dagre` and `got`. The pointer cannot be published, while `RELEASING.md` has the human publish it at every release for
as long as the registry does not have it.

The human decided, as 0217 left to them, that the command ships with the name unclaimed. The refusal rests on the name,
so another account that tries to publish it is expected to be refused too. npm documents neither that nor its rule in
full, so it is an accepted risk that someone gets the name after all. Who runs `npx agrt` where no installed package has
the command gets npm's error that the package is not found.

The task:

* Remove `pointers/agrt/`
* Remove the tests of that pointer from `tests/pointers.test.mjs` and `tests/package-install.test.mjs`, with what in
  the two files is there only for a second pointer. Every check of `agentrite-roles` stays
* Have `RELEASING.md`, in steps 4 and 5, and the row of `pointers/` in `CONTRIBUTING.md` speak of the one pointer
  `agentrite-roles`, as they did before 0217
* Leave the command as it is: `agrt` in `bin`, the test that compares `npx agrt` with `npx agentrite`, and the
  sentences on `npx agrt` in `SETUP.md` and `COMMANDS.md`, which speak only of a project with the kit

Not in the task: asking npm to allow the name, which is the human's. When npm allows it, a new unit brings the pointer
back.

## Beyond the request

None

## Log

- 2026-12-29T13:57:48Z [Claude Code, anthropic/claude-opus-5-6] as the specifier, wrote the record, on the human's
  decision to keep the command and remove the pointer after npm refused its name. Made it a task, since what is left to
  do is a removal with nothing to decide. The status is `draft`
- 2026-12-29T14:02:16Z [Claude Code, anthropic/claude-opus-5-6] as the specifier, noted the human's decision that the
  unit waits as a draft while npm is asked to allow the name `agrt`: it is cancelled when npm allows the name, and
  approved and built when npm refuses. The status stays `draft`

## Amendments
