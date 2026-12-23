# Claude Code in the sandbox logs in by a token of the host

## Approach

The path a secret takes from a file of the host to the command of a run is there already: a harness's `sandbox.host`
returns it in `secrets`, `scripts/agentrite-sandbox.mjs` prints it, and `see_container_out` of `container/sandbox.sh`
gives it by name to every run it starts, a session, a unit run and a variant's alike. A command of `--connect` inherits
it from the container. So the entrypoint and the helper do not change, Claude Code's module only has to return the
secret, and the wrapper changes only in how it reads the start's lines: through a pipe, since a Bash before 5.1 puts a
here-string into a temporary file, and the lines hold the secrets.

### The token (R1, R2, R3)

`claudeHost` of `scripts/harnesses/claude.mjs` takes the third parameter `start`, as `junieHost` does, and asks
`tokenFileGiven` with the title `Claude Code`, the file `agentrite/claude-token` and the variable
`CLAUDE_CODE_OAUTH_TOKEN`. It takes only `secrets` of what that returns, beside the status line and the cleanup period
it gives today. The note of a missing file is dropped there, with a comment that says why: Claude Code has its saved
login, so the note would be false. `scripts/agentrite-token-file.mjs` does not change, and gets no parameter for the
note, which one caller would use.

### Keeping it from the other harnesses (R7)

`environmentOfStart` of `scripts/agentrite-run.mjs` drops the `session.variables` of every other harness. The token's
variable does not go into that list: it marks no session, and the test of contract C32 asks the section of
`agentrite log` in `COMMANDS.md` to name every variable of it. The contract of a harness gets the member
`start.ownVariables` instead, of the kind `strings`: the names of the variables that a start of another harness is not
given. It holds `CLAUDE_CODE_OAUTH_TOKEN` for Claude Code and is empty for the five others, so the tokens of Junie and
Copilot CLI stay as they are. `environmentOfStart` drops both lists and names no harness. The orchestrator starts every
step through `agentrite run`, so it needs no change.

### The documents (R5, R6)

No entry is added to "When something goes wrong" of `SANDBOX.md`. The refusals of the file say why and what to do, and
what Claude Code prints for a token it refuses is not known, as the spec's limitation says. How a token is replaced is
in `HARNESSES.md`.

## Files

- `scripts/harnesses/claude.mjs`: the token in `claudeHost`, and `start.ownVariables`
- `scripts/harnesses/opencode.mjs`, `codex.mjs`, `junie.mjs`, `agy.mjs`, `copilot.mjs`: an empty `start.ownVariables`
- `scripts/agentrite-harness.mjs`: `start.ownVariables` in the type `Harness` and in `HARNESS_CONTRACT`
- `scripts/agentrite-run.mjs`: `environmentOfStart` and its comment
- `container/sandbox.sh`: the start's lines read through a pipe
- `tests/agentrite-harness.test.mjs`: the member, Claude Code's `host` with a start, the tests of the token file
- `tests/agentrite-run.test.mjs`: the environment of a start
- `tests/wrapper-fixture.mjs`, `tests/wrapper-project.mjs`: a token file of Claude Code in the home of the wrapper's
  tests
- `tests/sandbox-wrapper-host-files.test.mjs`, `tests/sandbox-unit-run-variants.test.mjs`: the token through the wrapper
- `tests/sandbox-wrapper-start.test.mjs`: the variable in the run written out in full
- `HARNESSES.md`, `SANDBOX.md`, `COMMANDS.md`, `CONTRIBUTING.md`: the documents

## Tasks

Tests:

- [x] In `tests/agentrite-harness.test.mjs`, give every existing call of `claude.sandbox.host` a start whose
  `readPrivate` finds nothing. These tests pass before and after the code (R3)
- [x] There, run the tests of Junie's token file, under "0129 R12, R13: the token", for Claude Code too, from a table of
  the harness, its title, its file and its variable: the token with white space around it, the file others can read, the
  file that cannot be read, and the token with a tab or a line break, with no token in a message. The test of Junie's
  note stays Junie's alone (R2, R4)
- [x] There, test that Claude Code with a missing file, an empty one and one of white space is given exactly what it is
  given without the token, with no secret and no note, and that with a token it is given the status line and the
  cleanup period beside it (R1, R3, R4)
- [x] There, add `start.ownVariables` to the expected list of the contract's members, after `start.typedPrompt`, and
  test that it is `['CLAUDE_CODE_OAUTH_TOKEN']` for Claude Code and empty for every other harness (R7)
- [x] In `tests/agentrite-run.test.mjs`, extend the test of `environmentOfStart` for each harness: with
  `CLAUDE_CODE_OAUTH_TOKEN` in the environment, Claude Code keeps it and each other harness lacks it, while
  `JUNIE_API_KEY` and `COPILOT_GITHUB_TOKEN` stay for all. Extend "run starts each harness, in each mode, with its own
  session variable alone" the same way for the token, by the variable's name and never its value (R7)
- [x] In `tests/wrapper-fixture.mjs`, add `claudeToken` and `writeClaudeToken` beside Copilot CLI's, and correct the
  comment of `secretEnvironment`, which names Junie's file alone. Call `writeClaudeToken` in `setUp` of
  `tests/wrapper-project.mjs`, so that the exact calls the wrapper's tests expect hold the variable in the forms
  `--in-place` and `--workdir` (R1)
- [x] In `tests/sandbox-wrapper-host-files.test.mjs`, test for Claude Code, as for Copilot CLI: the variable is given by
  its name alone and the token is in no call and in nothing printed; a file others can read is refused and no container
  starts; with no file, and with one of white space, the start succeeds, gives no `CLAUDE_CODE_OAUTH_TOKEN` and prints
  nothing on standard error. Test too that with `XDG_CONFIG_HOME` set, in a project that names `claude` alone, the
  file under it is read and not the one under `~/.config` (R1, R2, R3)
- [x] In `tests/sandbox-unit-run-variants.test.mjs`, test that a unit run, a variant and a second run of the unit in its
  kept clone each give `--env CLAUDE_CODE_OAUTH_TOKEN `, with no token in a call. The other tests of that file have no
  token file and pass unchanged, which shows R3 for a unit run (R1, R3)

Code:

- [x] In `scripts/harnesses/claude.mjs`, give the token as "The token" above says, and say it in the comment of
  `claudeHost` (R1, R2, R3)
- [x] Add `start.ownVariables` to the type `Harness` and to `HARNESS_CONTRACT` in `scripts/agentrite-harness.mjs`, and
  to the six modules of `scripts/harnesses/`. The variable's name is one constant in `claude.mjs`, used by both (R7)
- [x] In `scripts/agentrite-run.mjs`, have `environmentOfStart` drop the `start.ownVariables` of the other harnesses
  too, and say so in its comment (R7)
- [x] In `tests/sandbox-wrapper-start.test.mjs`, the run written out in full holds `--env CLAUDE_CODE_OAUTH_TOKEN`,
  since
  its home holds the token file of `setUp` (R1)

Documents:

- [x] In "Logging in" of Claude Code's section of `HARNESSES.md`, say everything R5 lists: `claude setup-token` makes
  the
  token, the file and its `chmod 600`, that a new token is written over the old one and that removing the file ends its
  use, each from the next start, and the limits and the warning of R5. Keep the text on `/login`, as what holds without
  the file. Correct Claude Code's row in the table at the top of `HARNESSES.md`, which names only the shell (R5)
- [x] In `SANDBOX.md`, name the token in "Logging in", in the table and in a paragraph of its own of "Where things are
  kept on the host", before Junie's, and in Claude Code's row of the table of "A variant's home". Put R6's text on a
  harness started by hand in that paragraph, with what removing the file does not remove (R6)
- [x] In "agentrite run" of `COMMANDS.md`, beside the paragraph on the variables of the session trace, say that every
  harness but Claude Code is started without `CLAUDE_CODE_OAUTH_TOKEN`, on the host and in the sandbox alike (R7)
- [x] In `CONTRIBUTING.md`, describe `start.ownVariables` after `start.typedPrompt`, and name Claude Code's token where
  the member `host` names Junie's (R1, R7)

## Review findings

- [x] A test in `tests/sandbox-wrapper-host-files.test.mjs` that no file a shell of the wrapper reads from holds the
  token, then the start's lines read through a pipe in `container/sandbox.sh` (`S1`)
- [x] In `tests/sandbox-unit-run-variants.test.mjs`, the agent compares the token it is given (`C1`)
- [x] In `COMMANDS.md`, the row of `agentrite run` in the table at the top and `XDG_CONFIG_HOME` in the table of
  `sandbox.sh` (`C2`)
- [x] In "When something goes wrong" of `SANDBOX.md`, an entry for Claude Code's token file that cannot be read, which
  replaces what "The documents" above says of that section (`C3`)
- [x] In the table at the top of `COMMANDS.md`, the rows of the four forms of `sandbox.sh` that start a sandbox say that
  it is given tokens (`C2`)
- [x] In "Approach" and "Files" of this plan, the change of `container/sandbox.sh` (`P1`)

## Verification

- [x] `npm test` passes on the final tree. The tests that need Docker are skipped in the sandbox
- [x] `npm run check-changes` passes
- [x] `npx agentrite wrap` was run on the Markdown files changed, and no changed line of code is longer than 120
  characters
- [x] Each statement of R5 and of R6 is found in `HARNESSES.md` and `SANDBOX.md`, read against the spec

## Commit Points

- [x] The tests. Only those of the token, of `start.ownVariables` and of the environment of a start fail here
- [x] The code, with which the full suite passes
- [x] The documents
