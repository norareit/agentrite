# 0157 Workflows addressed to the reader

## Approach

The unit changes one document's form and two documents' examples, and the tests that hold them.

`WORKFLOWS.md` is rewritten in place, section by section, keeping the order of its `##` sections, every command block,
every definition block and every link it holds, but for the reviewer of R9. Only the title, the section "How the ways
combine", the `###` subheadings of each way and the wording of the text change. Each way's section loses its
`### Combines with`, and what those subsections say moves into "How the ways combine" as prose, in place of the table.

The reviewer of the examples of several reviewers, in `WORKFLOWS.md` and `ORCHESTRATOR.md`, moves from
`"harness": "claude", "model": "claude-opus-5-5"` to `"harness": "agy", "model": "gemini-4-neon"`, keeping
`"effort": "high"`, and the command of the review by hand moves from `claude` to `agy`. The review-merger stays on
`claude` with `claude-opus-5-5`, as the spec decides. A test over every definition the two documents show checks that
no reviewer step runs on the harness of an implementer step of the same definition. It sits beside the test of unit
0149 in `tests/package-documents.test.mjs`, which already parses the JSON blocks of both documents, so that the
parsing is not written twice.

The test of R4 judges the first word of each numbered step against a fixed set of imperative verbs, the set the
rewritten steps below use. A step that opens with another verb is a finding: the implementer either rewords the step
to a verb of the set or adds the verb to the set, where it is the base form of a verb used as a command.

One reading of R4 is the only one that works, and the implementer logs it in one line of `record.md`, as `AGENTS.md`
asks: the steps that start the planner and the implementer tell the reader to start each with `claude --agent <role>`
or to ask any Claude Code session to act as it, as step 1 does for the specifier, while the step of the reviewer
keeps `npx agentrite run reviewer opencode 0007`, since the reviewer runs in another harness and model and
`claude --agent reviewer` would break the rule that it does.

## Files

- `tests/workflows-document.test.mjs`: the title, the prose of "How the ways combine" and its links, the subheadings
  of R3, the imperative opening of each numbered step, and the removal of the tests of the table and the four parts
- `tests/package-documents.test.mjs`: the test that no reviewer step shares the harness of an implementer step in a
  definition of `ORCHESTRATOR.md` or `WORKFLOWS.md`
- `WORKFLOWS.md`: the title, "How the ways combine", the subheadings and wording of every way, the steps of
  "Combinations", and the reviewer of "With several reviewers"
- `ORCHESTRATOR.md`: the reviewer of the two examples of several reviewers, lines 116 and 137 of the tree the plan was
  written against
- `AGENTS.md`: the row of `WORKFLOWS.md` in "The documents"
- `changes/0157-workflows-addressed-to-the-reader/record.md`: the log entries below

## Tasks

### The tests

- [x] In `tests/workflows-document.test.mjs`, replace `PARTS` with `['Use it when', 'Set up', 'Steps']`, and change
  the test "each way holds the same four parts, in order" to "each way holds the three subheadings, in order",
  commented as R3 of unit 0157, so that it fails while a way has any other `###` subheading, `Combines with` among
  them (R3, R7, R8)
- [x] Add the test "the title is Workflows", commented as R1 of unit 0157: the first line of `WORKFLOWS.md` is
  `# Workflows` (R1, R7)
- [x] Replace the test "the table of combinations has seven rows and columns, and a reason for each No" with "How the
  ways combine holds no table, and links to each way after the base flow", commented as R2 of unit 0157: no line of
  `section('How the ways combine')` outside fenced code starts with `|`, and the targets of `markdownLinks` of the
  section's text hold `#` and the anchor of each of the seven ways after `The base flow`, the anchor computed as the
  test of the table of the ways computes it, by `headingAnchors` (R2, R7)
- [x] Add the constant `IMPERATIVES`, a `Set` of `Approve`, `Compare`, `Connect`, `Continue`, `Cut`, `Do`, `End`,
  `Have`, `Leave`, `Merge`, `Move`, `Open`, `Replace`, `Resume`, `Run`, `Set`, `Start`, `Tell` and `Write`, with a
  comment that it holds the verbs, in the imperative, that the numbered steps open with. Add a pure function
  `numberedSteps(sectionLines)` that returns the lines outside fenced code that match `/^\d+\. /`, each without its
  number, using `lines()` for the fences. Add the test "each numbered step opens with a verb in the imperative",
  commented as R4 of unit 0157: for each way, the numbered steps of the part of its section after `### Steps`, and the
  numbered steps of `section('Combinations')`, are not empty, and the first word of each, up to the first space or
  comma, is in `IMPERATIVES`, the assertion message naming the section and the step (R4, R7)
- [x] Add a unit test of `numberedSteps` on a small array of lines: a numbered line inside a ```` ```sh ```` fence is
  not counted, a numbered line outside it is, and a nested line indented under a step is not counted (R7)
- [x] Keep the comments of the tests of unit 0126 that stay as they are, and change the comment of the test of the
  `##` headings, which names R3 of unit 0126, to name the sections it still checks, so that no comment names a
  requirement of unit 0126 that unit 0157 replaced (R7)
- [x] In `tests/package-documents.test.mjs`, after the loop of the test of unit 0149, add a pure function
  `stepsOf(items)` that returns the steps of a list of items, descending into `repeat.steps` and `parallel.steps`, and
  a loop over `['ORCHESTRATOR.md', 'WORKFLOWS.md']` with the test "no reviewer that ${document} shows runs on the
  harness of an implementer of its definition", commented as R9 and R10 of unit 0157. It takes the same blocks as the
  test of unit 0149, `jsonBlocks(document)` filtered to those that hold `steps` or `repeat`, wraps a block that holds
  no `steps` as that test does, and for each, asserts that no step of role `reviewer` has a `harness` that a step of
  role `implementer` of the same block has, the message naming the document and the step. It also asserts that at
  least one block holds both an implementer and a reviewer, so that the test cannot pass on no definitions (R9, R10)
- [x] Run `npm test`, and confirm that the new and changed tests above fail, and only those: the title, the table, the
  subheadings, the imperatives, and the reviewer of both documents

### The reviewer of several reviewers

- [x] In `WORKFLOWS.md`, "With several reviewers", change the second command of the review by hand from
  `npx agentrite run reviewer claude 0007 --prompt ...` to `npx agentrite run reviewer agy 0007 --prompt ...`, with
  the prompt unchanged, and in both definitions change the reviewer step
  `{ "role": "reviewer", "harness": "claude", "model": "claude-opus-5-5", "effort": "high" }` to
  `{ "role": "reviewer", "harness": "agy", "model": "gemini-4-neon", "effort": "high" }`, keeping the alignment of the
  block. The review-merger steps stay as they are (R9)
- [x] In `ORCHESTRATOR.md`, make the same change to the reviewer step of the two examples of several reviewers, the
  sequential one and the one with a group, and nothing else (R10)
- [x] Run `npm test`, and confirm that the test of R9 and R10 passes for both documents

### The form of `WORKFLOWS.md`

- [x] Change the title to `# Workflows`, and reword the opening paragraph to speak to the reader as "you", keeping its
  links to the four references and what it says of unit `0007`, `feature-0007-<name>` and `master` (R1, R4, R5)
- [x] Replace the text and table of "How the ways combine", keeping the heading and its place, with prose that says,
  linking each way it names to its section (R2, R8):
    - every way combines with every other, and every way adds to the base flow
    - [variants](#with-variants) need [the sandbox](#with-the-sandbox), since `./sandbox.sh --variant` runs them
    - [two agents on one unit](#two-agents-on-one-unit) need the sandbox, since the second command connects to a unit
      run, and `--connect` with `--variant` joins the container of a variant
    - [the sandbox without the change process](#the-sandbox-without-the-change-process) combines only with two agents
      on one unit, whose `--connect` takes its branch. It does not combine with the sandbox of a unit, since it runs a
      branch and the sandbox a unit, nor with [the orchestrator](#with-the-orchestrator),
      [several reviewers](#with-several-reviewers) or
      [roles and a definition of the project's own](#with-roles-and-a-definition-of-the-projects-own), since a project
      with no change process has no orchestrator and no roles, nor with variants, since it has no variants, but two
      branches
- [x] In each of the eight ways' sections, rename `### What it gives you` to `### Use it when`,
  `### What the project sets up` to `### Set up` and `### One unit, from approval to merge` to `### Steps`, and delete
  `### Combines with` with its text, which the task above carried into "How the ways combine". Before deleting each,
  check that every statement of it is in that section, as the reason of a pair, a need of the sandbox or a use of
  `--connect` (R3, R8)
- [x] Reword the text under each `### Use it when` to say when the reader uses the way, keeping what the way gives,
  such as "Use it for a first unit, or when you want to see each step. It takes a unit the whole path on your own
  machine, ...", and under each `### Set up` to say what the reader sets up, such as "Run `npx agentrite init` with
  the harnesses you use, ...", keeping every command, option, key and link (R3, R4, R5)
- [x] Reword the numbered steps of the base flow so that each opens with a verb of `IMPERATIVES` and speaks to the
  reader as "you", keeping each step's command blocks and links (R4, R5):
    1. Write the spec on the default branch with the specifier: start it with `claude --agent specifier`, or ask any
       Claude Code session to act as the specifier. The paragraph of the spec-reviewer under it keeps its two ways of
       starting it and its command, addressed to the reader
    2. Approve the spec, on the default branch
    3. Cut the unit's branch from the default branch, and stay on it
    4. Have the planner write the plan: start it with `claude --agent planner`, or ask any Claude Code session to act
       as the planner, for unit 0007
    5. Have the implementer build the unit, in a session of its own, started in the same manner with
       `claude --agent implementer`
    6. Have the reviewer review it, in a session of another harness and model, with its command unchanged
    7. Continue the implementer's session to have it take the reviewer's findings, and repeat steps 6 and 7 until no
       finding blocks
    8. Set the unit to `implemented` on its branch, and merge it, with the note on checking the branch out kept
- [x] Reword the paragraphs after the steps of the base flow, on a harness and a model per role and on
  `npx agentrite run`, to speak to the reader, keeping the command and the link to `agentrite run` (R4, R5)
- [x] Reword the numbered steps of the other ways in the same way, each opening with a verb of `IMPERATIVES` (R4, R5):
    - With the sandbox: "Write and approve the spec, as steps 1 and 2 of the base flow", "Start the unit run, ...",
      "Run the planner, the implementer and the reviewer in that shell, ...", "Leave the shell, ...", "Do step 8 of
      the base flow on the host, ..."
    - With the orchestrator: "Write and approve the spec, ...", "Cut the unit's branch on the host, ..., and run the
      orchestrator on it" with the paragraph of the sandbox kept, "Resume a run that stopped for you where it ran,
      ...", "Do step 8 of the base flow, ..."
    - With variants: "Write and approve the spec, ...", "Start one unit run for each variant, in two terminals, ...",
      "Compare the two results with git", "Set the variant that you take to `implemented`, on its branch", "Move the
      unit's branch to it, delete the other variant's branch, and merge, ..."
    - With several reviewers: "Write and approve the spec, ..., and cut the unit's branch ...", "Have the planner and
      the implementer work, as steps 4 and 5 of the base flow", "Tell each reviewer, when you run them by hand, that
      the review-merger merges its review, ...", "Have the review-merger merge them, ...", "Replace steps 3 and 4, by
      a definition, with a round of ...", "Run the reviewers of the round at the same time, by a definition, ...",
      "Do step 8 of the base flow"
    - With roles and a definition of the project's own: "Write and approve the spec, ..., and cut the unit's branch
      ...", "Run the role by hand at its moment, ...", "Run a definition instead, the project's own named in
      `orchestrator`, or one given for one run", "Do step 8 of the base flow"
    - Two agents on one unit: "Write and approve the spec, ...", "Start the unit run in one terminal, ...", "Connect a
      command to that run from another terminal, once the plan is committed, ...", "End the first command last, ...",
      "Do step 8 of the base flow"
    - The sandbox without the change process: "Run the `init` above, once", "Run the harness on a branch, ...",
      "Start a second command beside it, from another terminal", "Merge the branch with git". The paragraph before the
      steps no longer speaks of a unit only as a list that "runs from the `init` to the merge", and keeps its link
- [x] Reword the numbered steps of "Combinations": "Write and approve the spec, ...", "Write the project's
  definition, `orchestrator.json`, named in `orchestrator`, ...", "Start one orchestrator run in each variant, in two
  terminals, ...", "Open a shell beside the first variant in a third terminal, ...", "Compare the results, complete
  the variant you take, move the unit's branch, delete the other branch and merge, as steps 3 to 5 of variants", each
  keeping its commands and links (R4, R5)
- [x] Reword the remaining prose of the document, as the paragraphs after the steps of two agents and of several
  reviewers, to speak to the reader as "you" where it speaks of what the reader does (R4)
- [x] Check R5 against the version on `master`: every fenced block of `master:WORKFLOWS.md` is in the new file
  unchanged, but for the three lines of the reviewer of R9, and every link target of the old file is a link target of
  the new one, by a script in the scratchpad that compares the two, and log in `record.md` the check run and what it
  showed (R5)
- [x] Run `npx agentrite wrap WORKFLOWS.md`, and `npm test` (R1 to R5, R7, R8)

### The row of `AGENTS.md`

- [x] Change the third cell of the row of `WORKFLOWS.md` in "The documents" of `AGENTS.md` to "The table of the ways,
  the exceptions to how the ways combine, a section per way with when to use it, what to set up and its steps, and the
  section of combinations", keeping the question, and pad the third column of every row of the table to the width of
  its widest cell (R6)
- [x] Since `AGENTS.md` is in scope of "The length of the kit's instructions", check the rewording against the text
  as commit `f44aa645` of unit 0126 wrote it, which `git log -S "the table of how they combine" -- AGENTS.md` finds,
  and against R2 and R3 of unit 0126 and R2, R3 and R8 of unit 0157, and log in `record.md` the units and commit
  checked against (R6)
- [x] Log in `record.md` the reading of R4 that the approach gives, in one line (R4)

## Verification

- [x] `npm test` passes, the tests of `tests/workflows-document.test.mjs` and `tests/package-documents.test.mjs` among
  them, and `tests/document-links.test.mjs`, which judges the links of `WORKFLOWS.md`
- [x] `grep -n '^|' WORKFLOWS.md` shows only the table of the ways
- [x] `grep -n 'Combines with\|What it gives you\|What the project sets up\|One unit, from approval' WORKFLOWS.md`
  shows nothing
- [x] `grep -n '"harness": "claude", "model": "claude-opus-5-5", "effort": "high"' WORKFLOWS.md ORCHESTRATOR.md`
  shows nothing, and `grep -n 'review-merger.*claude-opus-5-5' WORKFLOWS.md ORCHESTRATOR.md` shows the four steps of
  the review-merger unchanged
- [x] The script of R5 in the scratchpad reports no command block and no link target lost
- [x] `npx agentrite wrap` leaves `WORKFLOWS.md`, `plan.md` and `record.md` unchanged
- [x] `npm run check-changes` passes

## Commit Points

- [x] `feature-0157 Test the form of WORKFLOWS.md and the harness of its reviewers`: the tests of "The tests", which
  fail as that task's last step confirms
- [x] `feature-0157 Run the second reviewer of several reviewers on agy`: the reviewer of `WORKFLOWS.md` and
  `ORCHESTRATOR.md`
- [x] `feature-0157 Address WORKFLOWS.md to the reader`: the title, "How the ways combine", the subheadings and the
  wording of `WORKFLOWS.md`, with the log entry of the check of R5
- [x] `feature-0157 Describe WORKFLOWS.md by its new form in AGENTS.md`: the row of `AGENTS.md`, with its log entries
  and that of the reading of R4
