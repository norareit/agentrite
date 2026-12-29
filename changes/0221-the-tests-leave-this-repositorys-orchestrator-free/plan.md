# The tests leave this repository's orchestrator free

## Approach

Four tests go, with the helpers and imports that only they used, and one test stays with its path taken away: "the
installed release accepts the definition of this repository". Only files under `tests/` change, and no code.

The planner ran the suite in a clone with the definition renamed, its models, harnesses, names, prompt and steps
changed, and `agentrite.json` naming the new file. Exactly five tests failed: the four of R2, and the one that stays,
since it holds the path. So no other test needs a change for R1.

### Points that are easy to get wrong

* **The test that stays gives no `--definition`.** The command then reads `orchestrator` of the root's
  `agentrite.json` itself, which is how R3 has the path taken from there
* **It asserts the refusal of the unit, and not the absence of a path.** The installed release checks the definition
  before the unit, and prints `agentrite: changes/ holds no directory for the unit 0000` with status 1 only when it
  accepts the definition. A definition that is not JSON, that names an unknown role, harness or key, or that is missing
  gives another message, and also status 1. Such a message quotes the values it refuses, which may hold that phrase, so
  the whole of standard error is compared with the one line, and the test needs no `doesNotMatch` on a file name
* **The tests of what the package leaves out stay as they are**, also "the definition of this repository is not
  shipped", which holds the name `orchestrator.project.json`: R4 asks for that name, and the test reads
  `package.json` alone
* **`parseDefinition` and `stepsOf` in `tests/package-documents.test.mjs` stay**, since the tests of `ORCHESTRATOR.md`
  and `WORKFLOWS.md` use them
* **`tests/orchestrate-project.mjs` is not changed.** Every export that `tests/repository-own-files.test.mjs` imports
  from it is used by other tests too
* **No document changes.** `CONTRIBUTING.md` describes the tests that run the installed release in words that stay
  true, and no document names a test that goes

## Files

- `tests/security-audit-scripts.test.mjs`: two fixtures reuse an existing `.reviews`, by finding `S2`
- `tests/repository-own-files.test.mjs`: the test that stays is rewritten, and two tests, three helpers and an import go
- `tests/package-documents.test.mjs`: two tests go

## Tasks

- [x] In `tests/repository-own-files.test.mjs`, rewrite "the installed release accepts the definition of this
  repository", keeping its title: run `orchestrate 0000` of the installed release at the root without `--definition`,
  and assert that standard error matches `/changes\/ holds no directory for the unit 0000/`, with `result.stderr` in
  view when it does not. Its comment says that the command takes the definition from `agentrite.json` and checks it
  before the unit, so that this refusal shows the definition was accepted, and names unit 0221, R3 beside unit 0137,
  R5 (R1, R3)
- [x] In the same file, remove the tests "the root agentrite.json names the definition of this repository" and "the
  installed release runs the units of this repository with three reviewers at once", each with its comment (R1, R2)
- [x] In the same file, remove what only the latter used: `reviewsBesideTheOthers`, `projectWithFakeHarnesses` and
  `startOf`, each with its comment, and the whole import from `./orchestrate-project.mjs`. `copyOfRepository`, and every
  name imported from `node:child_process`, `node:fs` and `node:path`, is still used and stays (R2)
- [x] In `tests/package-documents.test.mjs`, remove the tests "orchestrator.project.json parses and names no step", with
  its comment on unit 0198, and "the repeat of orchestrator.project.json is named review, and the definition is of the
  form" (R1, R2)
- [x] Leave the other tests of both files unchanged, among them "the root agentrite.json is not shipped", "the
  definition of this repository is not shipped" and those of `orchestrator.json`, `ORCHESTRATOR.md` and `WORKFLOWS.md`
  (R4, R5, R6)
- [x] In `tests/repository-own-files.test.mjs`, have "the installed release accepts the definition of this repository"
  compare the whole of standard error with the refusal of the unit, in place of the match above (R3, finding `S1`)
- [x] In the same file, have `copyOfRepository` copy the definition that `agentrite.json` names along with the tracked
  files, so that the refresh test passes on a definition that git does not track yet (R1, finding `S2`)
- [ ] In the same file, have `copyOfRepository` and the refresh test work wherever the named definition is: nothing is
  copied to the path the release link supplies, a definition under `node_modules/` is not listed among the files, and a
  directory the copy already made is reused (R1, findings `S2` and `S3`)
- [ ] In `tests/security-audit-scripts.test.mjs`, have the two tests that create `.reviews` in their fixture reuse the
  directory that the copy of a definition under `.reviews/` already made (R1, finding `S2`)

## Verification

`14e343e0` is the approval of the spec, the commit the unit's branch was cut from.

- [x] `git diff --stat 14e343e0 HEAD` names files under `tests/` and of the unit's directory, and no
  other file (R5, R6)
- [x] `git diff 14e343e0 HEAD -- tests/package-documents.test.mjs` shows removed lines alone (R5)
- [x] `git grep -n "orchestrator\.project" -- tests` finds the test "the definition of this repository is not shipped"
  alone (R2, R3)
- [x] In a clone of the branch in a temporary directory, with `node_modules` copied into it, rename the definition with
  `git mv`, name the new file in `agentrite.json`, give its steps names, and change a model, an effort, a prompt and
  the steps of the repeat, using only roles and harnesses that `agentrite.json` names. `npm test` passes there (R1)
- [x] In the same clone, `node --test tests/repository-own-files.test.mjs` fails in "the installed release accepts the
  definition of this repository" when a step of the definition names a role that `agentrite.json` does not, and when the
  file `agentrite.json` names is missing (R3)
- [x] In the same clone, with the definition valid again, that command fails in the test on each file when
  `agentrite.json` or `orchestrator.project.json` is added to `files` of `package.json` (R4)
- [x] `npm test` and `npm run check-changes` pass on the branch

## Commit Points

- [x] The changes of both test files, in one commit. No code changes, so there is no earlier commit of tests that fail
