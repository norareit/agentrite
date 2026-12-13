---
kind: feature
status: implemented
timestamp: 2026-12-13T12:32:22Z
---

# 0166 Extensions of the kit

## Log

- 2026-12-13T12:33:31Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, on `master`, on the human's request
  for extensions of the kit as a general feature, the first of two units, the second being delegation. Read the human's
  notes on the change of direction, how the kit's command finds a command and reads `agentrite.json` and the role files,
  what a unit run brings back and what the sandbox defends against, and the entries C14, C23 and C26 of `CONTRACTS.md`.
  Wrote `spec.md`. The specifier's choices, which the human has not decided: `extensions` as an object from a package's
  name to an object, the manifest as the file `agentrite-extension.json`, a command as a file run with Node.js, a clash
  of names as a fault, an extension at fault stopping only the commands that use extensions, the range of the peer
  dependency left to npm, a role of an extension usable with `run` and in the orchestrator's definition, and a sandbox
  that does not change. Commands and roles are kept in one unit, and whether the roles become a unit of their own is put
  to the human. The human has not decided BTR1 to BTR4. The spec holds 2,961 words. The status is `draft`
- 2026-12-13T13:32:46Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, revised R1 on the human's decisions:
  `extensions` is a required key, written as `{}` by `init` and `config`, and a file that lacks it is refused with the
  line to add. It stays an object and not a list. Recorded among the decisions why it is required, that a project set up
  before the unit adds the key at the update, and that the release is then a major one. R16 says `SETUP.md` names it as
  required. The human has not read the rest of the spec yet. The status is `draft`
- 2026-12-13T14:06:36Z [Junie, openai/gpt-6.2-sol] as the spec-reviewer, reviewed `spec.md` and `record.md` in full at
  `b1826c599bd28392db44dc2f7e666d4e43e933f9`. Findings: F1, F2, F3, F4 and F5, in
  `.reviews/0166-extensions-of-the-kit/spec-review-2026-12-13T140616Z-openai-gpt-6.2-sol.md`. Checked scope against the
  request as recorded in the unit; the original notes were unavailable.
- 2026-12-13T14:16:04Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, revised the spec on the human's
  decisions after the spec review. A role of an extension is named in `roles` by hand and taken from no manifest, so the
  manifest holds `commands` alone, R11 says so, R12 and R13 are removed, and R4, R6, R15, R16 and R17 lose what they
  said of a manifest's roles. That settles F1, since `log` reads `roles` as before, and F3, since a role file is judged
  as any of the project's own. F2: the decision on the sandbox says that a new clone with a `package-lock.json` is
  installed. F4: R8 prints one line for a command a signal ended. F5: R10 says `agentrite.json` is read only for a first
  word of the form of a command's name that is no command of the kit. BTR2 is no longer an item, since a project names
  the file of every role itself. The specifier's choice, which the human has not decided: `refresh` judges the
  extensions, so that a fault shows after a change of the settings. A command that writes an extension's lines into
  `agentrite.json` is to be a unit of its own. The spec holds 3,067 words. The human has not decided BTR1, BTR3 and
  BTR4. The status is `draft`
- 2026-12-13T14:17:28Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, recorded the human's decision that
  `refresh` judges the extensions, as R6 has it. The spec did not change. The status is `draft`
- 2026-12-13T14:19:43Z [Junie, openai/gpt-6.2-sol] as the spec-reviewer, reviewed `spec.md` and `record.md` in full at
  `e395ceef4633b39dab186dbca9d71f98e4ef9d41`. Findings: F1, F2 and F3, in
  `.reviews/0166-extensions-of-the-kit/spec-review-2026-12-13T141914Z-openai-gpt-6.2-sol.md`. Checked scope against the
  recorded request and decisions; the original notes were unavailable. Checked sandbox behavior against the wrapper and
  documentation, without running a container.
- 2026-12-13T14:22:44Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, revised the spec on the human's
  decisions on the second spec review. F1: recorded as a known limitation among the decisions that a role line whose
  file is missing stops every command, as it does today, so an extension that is not installed while `roles` names its
  role files does so too, and the two decisions that said otherwise are reworded. No behavior is added. F2, the order of
  extensions whose names are whole numbers, is declined on the human's decision: with two extensions at fault another
  one is named first, and nothing else differs. F3: R16 has `SETUP.md` say in "Adding a role" that the file of a role
  from a package is installed and not committed. The spec holds 3,248 words. The human has not decided BTR1, BTR3 and
  BTR4. The status is `draft`
- 2026-12-13T14:24:41Z [Junie, openai/gpt-6.2-sol] as the spec-reviewer, reviewed `spec.md` and `record.md` as a delta
  from `e395ceef4633b39dab186dbca9d71f98e4ef9d41` at `aca2d786d396959af71280cce821464ebe05f4e7`. Findings: F6, in
  `.reviews/0166-extensions-of-the-kit/spec-review-2026-12-13T142423Z-openai-gpt-6.2-sol.md`. Checked sandbox settings
  validation without starting a container.
- 2026-12-13T14:25:37Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, fixed F6 of the delta review on the
  human's decision: the limitation of a missing role file names the commands that read the whole file, and says that
  `wrap` and a start of `./sandbox.sh` that cuts no branch are not stopped. The spec holds 3,277 words. The human has
  not decided BTR1, BTR3 and BTR4. The status is `draft`
- 2026-12-13T14:27:21Z [human] approved the spec. The status is `approved`
- 2026-12-13T14:59:48Z [Claude Code, anthropic/claude-opus-5-5] as the planner, wrote `plan.md` against `0285dc6b`.
  Tried the required key in a copy of the tree: only tests of `agentrite-settings` and one of `agentrite-config` fail
  for it. One reading of R8 is built: the kit waits for an extension's command through `SIGINT` and passes `SIGTERM` and
  `SIGHUP` on, since its status could not be passed on otherwise. BTR1, BTR3 and BTR4 are not decided and are not in the
  plan. The status stays `approved`
- 2026-12-13T15:00:04Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work. The status is
  `in-progress`
- 2026-12-13T15:14:01Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, added to the signals task of
  `plan.md` the tests of `SIGHUP` and of a command that handles a signal passed on. `contract` of
  `tests/contracts.test.mjs` now hands a test its context, which the test of C33 needs for its temporary directory, and
  the test that a command of the kit wins was given a `changes/` directory after the tests' commit, since `units` needs
  one
- 2026-12-13T15:14:01Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, the failures seen without the
  code: on `e0fcb252`, the commit of the tests, `npm test` reported 32 failures, of tests added or changed for the unit
  and of the test that runs the `init` and `refresh` tests again. `tests/agentrite-extensions.test.mjs` failed there as
  a whole, for the module that was missing, so it was run again on that commit with a stub of the module that returns
  nothing: 34 tests failed and 5 passed, those of an unknown word, of a subdirectory, of the other commands beside an
  extension at fault and the two of a role of an extension, which hold today
- 2026-12-13T15:14:01Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, built the plan. On `8c7fdf62`,
  `npm test` passes with 3172 tests passed, none failed and 38 skipped, and `npm run check-changes` and
  `npx agentrite wrap --check` pass. `npm run kit -- refresh` and `npx agentrite refresh` printed `up to date` for every
  file. In a scratch project with the tarball of `npm pack` installed and a small extension linked into it,
  `npx agentrite epic --help 'a b'` ran the extension's command with both arguments and exited with its status 5. The
  example of a peer dependency in `EXTENSIONS.md` names `^10.0.0`, the major release the spec says ships the unit. No
  review finding was given to this step
- 2026-12-13T15:22:15Z [Junie, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `3d9c5e75` for merging, as a
  full review. Returned `S1`, `S2`, `C1`, `C2` and `C3`. The findings are in
  `.reviews/0166-extensions-of-the-kit/review-2026-12-13T152151Z-openai-gpt-6.2-sol.md`. The full available suite
  passed. Did not verify Docker or another operating system.
- 2026-12-13T15:23:15Z [Antigravity CLI, google/gemini-4-neon-high] as the reviewer, reviewed the unit at `3d9c5e75` for
  merging as a full review. Returned `P1`, `C1`, `C2` and `C3`. The findings are in
  `.reviews/0166-extensions-of-the-kit/review-2026-12-13T152249Z-google-gemini-4-neon-high.md`. Did not verify the 38
  skipped tests that require Docker, nor running `npx agentrite refresh` directly against the live repository root
- 2026-12-13T15:24:46Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at `3d9c5e75` for
  merging, as a full review. Returned `S1`, `C1`, `C2`, `C3`, `C4`, `C5` and `C6`. The findings are in
  `.reviews/0166-extensions-of-the-kit/review-2026-12-13T152412Z-anthropic-claude-fable-5-2.md`. Did not verify the run
  in a scratch project with the tarball of `npm pack`, the 38 skipped tests, of which 36 need Docker, nor that every
  test outside the eight files the unit changed passes on `e0fcb252`
- 2026-12-13T16:49:20Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at `970419f6` for merging, as
  a full review. Returned `S1`, `S2`, `P1`, `P2`, `P3`, `C1`, `C2`, `C3`, `C4`, `C5` and `C6`. The findings are in
  `.reviews/0166-extensions-of-the-kit/review-2026-12-13T164820Z-openai-gpt-6.3-astra.md`. Did not verify the 38 skipped
  tests, another operating system or the full historical test count at `e0fcb252`.
- 2026-12-13T16:50:26Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `970419f6` into one. Returned `S1`, `S2`, `S3`, `S4`, `P1`, `P2`, `P3`, `C1`, `C2`, `C3`, `C4`, `C5`, `C6`, `C7`,
  `C8` and `C9`. Blocking findings: `S1`, `S2`, `S4`, `C1`, `C2`, `C3`, `C5`, `C7`. The merged review is
  `.reviews/0166-extensions-of-the-kit/merged-2026-12-13T165026Z-anthropic-claude-sonnet-5-5.md`, of the source reviews
  `review-2026-12-13T152151Z-openai-gpt-6.2-sol.md`, `review-2026-12-13T152249Z-google-gemini-4-neon-high.md`,
  `review-2026-12-13T152412Z-anthropic-claude-fable-5-2.md` and `review-2026-12-13T164820Z-openai-gpt-6.3-astra.md`.
  None is left out
- 2026-12-13T16:51:40Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted by the definition of the
  orchestrator the findings `S1`, `S2`, `S4`, `P1`, `P2`, `P3` and `C1` to `C9` of the merged review of `970419f6`, and
  added the tasks of their fixes to `plan.md`. For `P1` the first task of `plan.md` now says what was built
- 2026-12-13T16:57:44Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, fixed `S2` and `S4`. On
  `4238784e`, the commit of their tests, `tests/agentrite-extensions.test.mjs` reported 4 failures, of those tests, and
  42 passes. The fix is `e843f6f6`
- 2026-12-13T16:57:44Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, fixed `C1` to `C3`, `C5` to `C9`,
  `C4`, `P1` and `P2`. `scripts/agentrite-settings.mjs` has a predicate of its own for a JSON object, used at its three
  places, since the plan gives it no new import for the sandbox's wrapper's sake, and the extensions module imports the
  one of `agentrite-json.mjs`. The log call with `--message` of the comparison of `P2` comes before `init`, whose hooks
  need more of the kit than the fixture installs
- 2026-12-13T16:57:44Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, for `P3`, the plan's first commit
  point claims more than `e0fcb252` showed: `tests/agentrite-extensions.test.mjs` failed there as a whole at its import,
  and the fixture of the test of a command of the kit's name lacked the `changes/` directory, which `06d83c69` added.
  The run with a stub logged above is what showed the tests of that file one by one
- 2026-12-13T16:57:44Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, fixed `S1` by the second way the
  review gives, a limitation of R8 and its documentation: under `npx`, Ctrl-C ends `npx` by `SIGINT` whatever the
  command exits with, so R8 holds of the kit's command and not of `npx` around it. Seen on Linux with npm 11.21.3, where
  `node_modules/.bin/x` gave its status 3 and `npx x` gave the signal, npm raising on itself the signal its child ended
  by. The kit cannot change that. A test sends `SIGINT` to the process group of a link to the kit's command
- 2026-12-13T16:57:44Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, proposed to decline `S3`: a
  terminal's Ctrl-C reaches the extension's command already, so passing on a `SIGINT` would give it two, and the kit
  cannot tell one sent to its process alone from that of a terminal. The behavior is the one `plan.md` gives, and
  `COMMANDS.md` and `EXTENSIONS.md` state it
- 2026-12-13T16:59:23Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, on `83d0da63`, `npm test` passes
  with 3179 tests passed, none failed and 38 skipped, `npm run check-changes` and `npx agentrite wrap --check` pass, and
  `npm run kit -- refresh` wrote and changed no file. The run in a scratch project was not repeated after the fixes
- 2026-12-13T17:22:38Z [human] decided the proposed decline of `S3`: declined
- 2026-12-13T17:22:39Z [human] accepted the limitation of R8 found as `S1`, that under `npx` Ctrl-C ends `npx` by
  `SIGINT`, and asked for it to be added to the decisions of `spec.md` as a known limitation
- 2026-12-13T17:22:39Z [human] decided that `BTR1`, `BTR3` and `BTR4` of `spec.md` are left out
- 2026-12-13T17:22:39Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, added the known limitation of R8
  to the decisions of `spec.md` on the human's decision above, and changed nothing else of the spec
- 2026-12-13T17:28:24Z [Antigravity CLI, google/gemini-4-neon-high] as the reviewer, reviewed the unit at `c2b864df` for
  merging as a delta review from `970419f6`. Returned no findings. The findings are in
  `.reviews/0166-extensions-of-the-kit/review-2026-12-13T172756Z-google-gemini-4-neon-high.md`. Did not verify the 38
  skipped tests that require Docker, nor running `npx agentrite refresh` directly against the live repository root
- 2026-12-13T17:29:05Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at `c2b864df` for merging, as
  a delta review from `970419f6`. Returned `P3`. The findings are in
  `.reviews/0166-extensions-of-the-kit/review-2026-12-13T172706Z-openai-gpt-6.3-astra.md`. Did not verify the 38 skipped
  tests or another operating system.
- 2026-12-13T17:29:44Z [Junie, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `c2b864df` for merging, as a
  delta review from `970419f6`. Returned `P3` and `C8`. The findings are in
  `.reviews/0166-extensions-of-the-kit/review-2026-12-13T172929Z-openai-gpt-6.2-sol.md`. The full available suite
  passed. Did not verify Docker or another operating system.
- 2026-12-13T17:30:30Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at `c2b864df` for
  merging, as a delta review from `970419f6`. Returned no finding. The review is in
  `.reviews/0166-extensions-of-the-kit/review-2026-12-13T172953Z-anthropic-claude-fable-5-2.md`. A probe of this review
  changed `agentrite.json` in the working tree for about a minute, until 17:26:19Z, when it was restored, and nothing of
  it was committed. Did not verify the 38 skipped tests, of which 36 need Docker, another operating system, nor the run
  in a scratch project with the tarball of `npm pack`
- 2026-12-13T17:31:06Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `c2b864df` into one. Returned `P3` and `C8`. Blocking findings: none. The merged review is
  `.reviews/0166-extensions-of-the-kit/merged-2026-12-13T173106Z-anthropic-claude-sonnet-5-5.md`, of the source reviews
  `review-2026-12-13T172756Z-google-gemini-4-neon-high.md`, `review-2026-12-13T172706Z-openai-gpt-6.3-astra.md`,
  `review-2026-12-13T172929Z-openai-gpt-6.2-sol.md` and `review-2026-12-13T172953Z-anthropic-claude-fable-5-2.md`. None
  is left out
- 2026-12-13T17:31:26Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted by the definition of the
  orchestrator the findings `P3` and `C8` of the merged review of `c2b864df`, and fixed them: the first commit point of
  `plan.md` now says what `e0fcb252` showed, and `SETUP.md` says to leave out the comma where no key follows `roles`
- 2026-12-13T17:37:33Z [Antigravity CLI, google/gemini-4-neon-high] as the reviewer, reviewed the unit at `03e0c144` for
  merging as a delta review from `c2b864df`. Returned no findings. The findings are in
  `.reviews/0166-extensions-of-the-kit/review-2026-12-13T173721Z-google-gemini-4-neon-high.md`. Did not verify the 38
  skipped tests that require Docker, nor running `npx agentrite refresh` directly against the live repository root
- 2026-12-13T17:37:40Z [Junie, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `03e0c144` for merging, as a
  delta review from `c2b864df`. Returned no findings. The review is in
  `.reviews/0166-extensions-of-the-kit/review-2026-12-13T173730Z-openai-gpt-6.2-sol.md`. The full available suite
  passed. Did not verify Docker or another operating system.
- 2026-12-13T17:37:50Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at `03e0c144` for merging, as
  a delta review from `c2b864df`. Returned no findings. The review is in
  `.reviews/0166-extensions-of-the-kit/review-2026-12-13T173733Z-openai-gpt-6.3-astra.md`. Did not verify the 38 skipped
  tests or another operating system.
- 2026-12-13T18:03:02Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at `03e0c144` for
  merging, as a delta review from `c2b864df`. Returned `P4`. The review is in
  `.reviews/0166-extensions-of-the-kit/review-2026-12-13T180247Z-anthropic-claude-fable-5-2.md`. Did not verify the 38
  skipped tests, of which 36 need Docker, another operating system, nor the run in a scratch project with the tarball of
  `npm pack`
- 2026-12-13T18:03:25Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `03e0c144` into one. Returned `P4`. Blocking findings: none. The merged review is
  `.reviews/0166-extensions-of-the-kit/merged-2026-12-13T180325Z-anthropic-claude-sonnet-5-5.md`, of the source reviews
  `review-2026-12-13T173721Z-google-gemini-4-neon-high.md`, `review-2026-12-13T173730Z-openai-gpt-6.2-sol.md`,
  `review-2026-12-13T173733Z-openai-gpt-6.3-astra.md` and `review-2026-12-13T180247Z-anthropic-claude-fable-5-2.md`.
  None is left out
- 2026-12-13T18:19:10Z [human] set the unit to implemented, on the review at `03e0c144`. The status is `implemented`

## Amendments

- 2026-12-13T20:38:08Z [Claude Code, anthropic/claude-opus-5-5] changed the example of a peer dependency in
  `EXTENSIONS.md` from `^10.0.0` to `^9.5.0`. The human decided that the release that ships the unit is 9.5.0 and not a
  major one, as the spec has it, and npm would refuse an extension with the old range beside that release
