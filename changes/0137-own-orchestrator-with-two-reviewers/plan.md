# 0137 An orchestrator definition of this repository's own, with two reviewers at once

## Approach

The unit adds a file and changes settings, with no code of the kit. The definition, `orchestrator.project.json`, is a
copy of the kit's default `orchestrator.json` in which the one reviewer step of the repeat is replaced by a group of two
reviewer steps followed by a step of the review-merger, in the form "The reviewers of a round can run at the same time"
of the installed release's `ORCHESTRATOR.md` gives. The installed release (9.0.0) takes it as it stands: its reviewer
role says `parallelizable: true`, `review-merger.md` is in the package, and Junie is among its harnesses.

`agentrite.json` then names the definition, the harness `junie` and the role `review-merger`. The files the installed
release writes for them are made by its own commands and committed as written: `npm run kit -- refresh` writes the
wrappers, and `npm run kit -- init` with no argument writes the missing `.junie/AGENTS.md`, which `refresh` never
writes, as "agentrite refresh" in the installed `SETUP.md` says.

The tests go in `tests/repository-own-files.test.mjs`, whose tests judge this repository's own files against the
installed release. One test there lists the roles of the installed release and pins the six of today, so it changes
with R4. Its test that the installed `refresh` finds every file up to date covers the committed wrappers of R4 without
change.

Item 1 of "Beyond the request", a test with the working tree's check of a definition, was not taken up with the
approval, and is not built. The test of R5 below runs the installed release's command, which R5 names.

## Files

- `orchestrator.project.json`: new, the definition of R2
- `agentrite.json`: `orchestrator` names `orchestrator.project.json`, `harnesses` gains `junie` after `codex`, and
  `roles` gains `review-merger` after `reviewer`, with `node_modules/agentrite/roles/review-merger.md`
- `.claude/agents/review-merger.md`, `.opencode/agents/review-merger.md`, `.codex/agents/review-merger.toml`: new,
  written by `npm run kit -- refresh`
- `.junie/agents/*.md`: new, a wrapper for each of the seven roles, written by `npm run kit -- refresh`
- `.junie/AGENTS.md`: new, written by `npm run kit -- init` with no argument
- `.agentrite/instructions.md`: the line of the review-merger, written by `npm run kit -- refresh`
- `tests/repository-own-files.test.mjs`: the test of the roles changed, and three tests added
- `CONTRIBUTING.md`: two rows in "What the repository holds besides the package", and what "The kit's own copy of the
  kit" says of the root's `agentrite.json`
- `changes/0137-own-orchestrator-with-two-reviewers/record.md`: the log entries of the work

## Tasks

- [x] In `tests/repository-own-files.test.mjs`, add beside the test "the root agentrite.json is not shipped" a test,
  headed `// Unit 0137, R1`, that `packageJson.files` holds no entry `orchestrator.project.json` (R1)
- [x] In the same file, add a test, headed `// Unit 0137, R3`, that `orchestrator` of the root `agentrite.json`, read
  and parsed as JSON, is `orchestrator.project.json` (R3)
- [x] In the same file, add a test, headed `// Unit 0137, R2 and R5`, that runs the installed release's
  `scripts/agentrite.mjs` with `orchestrate 0000 --definition orchestrator.project.json` from the root, as the test of
  the roles runs `roles --json`, through `spawnSync` with `encoding: 'utf-8'`. It asserts that the status is not `0`,
  that the standard error names `0000`, and that it does not name `orchestrator.project.json`: the installed command
  checks the definition against `agentrite.json` before it resolves the unit, in `prepareRun` of its
  `scripts/agentrite.mjs`, so a refusal for the unit that does not exist is one for no fault of the definition. Before
  committing, confirm that no directory of `changes/` is numbered `0000` and that the run writes nothing, as
  `git status --porcelain` shows (R2, R5)
- [x] In the same file, change the test "the roles of the installed release lists the spec reviewer and the security
  reviewer after the four": the expected names become `specifier`, `planner`, `implementer`, `reviewer`,
  `review-merger`, `spec-reviewer`, `security-reviewer`, it asserts that `roles[4].path` is
  `node_modules/agentrite/roles/review-merger.md`, and the assertion on the spec reviewer's path reads `roles[5]`. Add
  `unit 0137, R4` to its heading comment (R4)
- [x] Run `npm test`, and confirm that the only failures are the changed test of the roles and the new tests of R3 and
  R5. Commit these as the first commit point (R1, R2, R3, R4, R5)
- [x] Write `orchestrator.project.json` at the root, in the layout of `orchestrator.json`, two spaces of indentation and
  each step on one line where it fits in 120 characters: the planner step and the implementer step as in
  `orchestrator.json`, with the implementer's `prompt` copied byte for byte, and in the repeat's `steps` after the
  implementer, in place of the reviewer step, the group
  `{ "parallel": { "steps": [ <OpenCode step>, <Junie step> ] } }`, whose steps are
  `{ "role": "reviewer", "harness": "opencode", "model": "openai/gpt-6.2-sol", "effort": "high" }` and
  `{ "role": "reviewer", "harness": "junie", "model": "gemini-4-neon", "effort": "high" }`, followed by
  `{ "role": "review-merger", "harness": "claude", "model": "claude-sonnet-5-5", "effort": "medium" }`. The repeat keeps
  `"times": 3` and `"until": "no-findings"`. No step holds `stopWhen` or `timeoutMinutes` (R2)
- [x] Confirm that `orchestrator.project.json` differs from `orchestrator.json` only in the reviewer part, with
  `diff orchestrator.json orchestrator.project.json` (R2, R7)
- [x] In `agentrite.json`, set `orchestrator` to `orchestrator.project.json`, set `harnesses` to
  `["claude", "opencode", "codex", "junie"]`, and add `"review-merger": "node_modules/agentrite/roles/review-merger.md"`
  to `roles` directly after `reviewer`, leaving every other key as it is (R3, R4)
- [x] Run `npm run kit -- refresh`, then `npm run kit -- init` with no argument. With `git status --porcelain`, confirm
  that what is new or changed is the three `review-merger` wrappers of `.claude/`, `.opencode/` and `.codex/`, the seven
  wrappers under `.junie/agents/`, `.junie/AGENTS.md` and `.agentrite/instructions.md`, beside the files changed by hand
  above. Restore any other tracked file either command changed with `git restore`, and log in `record.md` which one and
  why. Read the notices both print, and log in `record.md` any notice that names a file of this unit (R4)
- [x] Confirm that `.junie/AGENTS.md` names `node_modules/agentrite/process.md` and
  `node_modules/agentrite/standards.md`, as the `.junie/AGENTS.md` that `init` writes in the installed `SETUP.md` does
  (R4)
- [x] In `CONTRIBUTING.md`, in the table "What the repository holds besides the package", add a row for
  `orchestrator.project.json`, as the definition of the orchestrator this repository runs its own units with, which
  `orchestrator` in `agentrite.json` names, and a row for `.junie/`, after `.codex/`, as the role wrappers for Junie and
  the file that loads the kit's instructions into Junie. Realign the columns of the whole table to the widest cell (R6)
- [x] In "The kit's own copy of the kit" of `CONTRIBUTING.md`, say of the root's `agentrite.json` also that `junie` is
  in `harnesses`, that `roles` holds the review-merger, as the default file does, and that `orchestrator` names the
  repository's own definition
  (R3, R4)
- [x] Confirm the Junie model id: where `junie` is on the `PATH` of the session, find Junie's list of models by its
  `--help` and confirm that it holds `gemini-4-neon`, and log in `record.md` the command run and what it showed. Where
  `junie` is not on the `PATH`, as in a sandbox started before `agentrite.json` named `junie`, log in `record.md` that
  the id could not be confirmed in this session and why, and give the confirmation to the human after the run. Where
  the list holds another id for Gemini 4 Neon, stop and log it in `record.md` for the specifier, since the spec names
  the id (R2)
- [x] Commit the code as the second commit point (R1, R2, R3, R4, R6)
- [x] After the review of `372bddf`: move `juniePrinted` and its session id from `tests/agentrite-orchestrate.test.mjs`
  to `tests/orchestrate-project.mjs`, and extract in `tests/repository-own-files.test.mjs` the copy of the tracked files
  with the installed release linked, so that two tests use each. Commit this refactoring alone (C1)
- [x] In `tests/repository-own-files.test.mjs`, add an end-to-end test that runs the installed release's `orchestrate`,
  with no `--definition`, in such a copy with an approved unit and a fake for Claude Code, OpenCode and Junie. It
  asserts the harness, model and effort of each step of two rounds, that the two reviewers run at the same time, and
  that the run ends at a merged review with no finding. See it fail with the kit's default in the place of the
  definition, and name R5 alone at the test of acceptance (C1)
- [x] Correct the comment of the helper of the installed release and the name of the test of the roles (C2)
- [x] After the review of `0910b99`: in the end-to-end test, give the reviewers of each round markers of their own, so
  that it checks that they run at the same time in both rounds, and let the first merged review hold a finding that does
  not block, so that it tells `no-findings` from `no-blocking-findings`. See it fail for each of the two (C3, C4)
- [x] In "The kit's own tests" of `CONTRIBUTING.md`, say which tests need the installed release without counting them
  (C5)

## Verification

- [x] `npm test` passes in full
- [x] `npm pack --dry-run` lists no `orchestrator.project.json` and no `.junie/` (R1)
- [x] `npm run kit -- orchestrate 0000` from the root is refused for the unit, and its message names neither
  `orchestrator.project.json` nor a fault of a definition, which shows that `agentrite.json` names a definition the
  installed release accepts (R3, R5)
- [x] `git diff master -- orchestrator.json ORCHESTRATOR.md README.md WORKFLOWS.md package.json` prints nothing (R1, R7)
- [x] `npx agentrite wrap` leaves `CONTRIBUTING.md` and the unit's Markdown files unchanged, and no line of
  `orchestrator.project.json` or of the test file exceeds 120 characters
- [x] `npm run check-changes` passes

## Commit Points

- [x] `feature-0137 Test the repository's own definition and its settings`: the changed and the three new tests of
  `tests/repository-own-files.test.mjs`, before the code they cover
- [x] `feature-0137 Run this repository's units with two reviewers at once`: `orchestrator.project.json`,
  `agentrite.json`, the wrappers and `.junie/AGENTS.md`, `CONTRIBUTING.md`, and the record's entries
