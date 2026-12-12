---
kind: feature
status: implemented
timestamp: 2026-12-12T11:07:40Z
---

# 0161 A document of the harnesses

## Log

- 2026-12-12T11:07:40Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, on `master` at `1a5b8f0e`, on the
  human's request for a document `HARNESSES.md` that says for each harness how its user configures it, which hosts it
  adds to the allowlist and what is particular to it. Read the sections of `README.md`, `SETUP.md` and `SANDBOX.md` that
  name the harnesses, the table of the documents in `AGENTS.md`, and the test of the package's files. Wrote `spec.md`,
  with moving the text that is about one harness alone, the same headings in every section, and this unit built before
  0160 as the specifier's choices, which the human has not decided. The status is `draft`
- 2026-12-12T11:17:37Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, the human decided that the text about
  one harness moves into `HARNESSES.md` and leaves the documents it was in, and that this unit is built before 0160.
  Revised `spec.md`: the two decisions name the human's choice, and requirement 18 of unit 0160 now asks for its
  section. The human has not decided BTR1 and BTR2. The status is `draft`
- 2026-12-12T11:36:20Z [Codex, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` in full at
  `3ad34502`. Returned `F1`, `F2`, `F3`, `F4` and `F5`. The findings are in
  `.reviews/0161-a-document-of-the-harnesses/spec-review-2026-12-12T113552Z-openai-gpt-6.3-astra.md`. Checked the
  recorded network observations of units 0129 and 0130 without repeating authenticated harness runs
- 2026-12-12T11:45:20Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, settled the spec review's findings
  with the human. F1: requirements 2 and 3 tell the hosts a section gives as admitted, which are the module's, from
  those it gives as not admitted, which are the ones a unit recorded, with a decision, and BTR1 reads the admitted ones
  alone. F2: a failure is described in `SANDBOX.md` alone, and requirement 6 excepts a statement that an entry of "When
  something goes wrong" makes already. F3: requirement 7 covers whatever sends a reader to a document for moved text, a
  reference by the document's name alone among it, and names the note of a start without Junie's token and the comment
  of the compose template. F4: the human decided that "OpenCode and the host's local providers" stays in `SANDBOX.md`,
  and the list of requirement 4 is complete. F5: the human decided to drop the pointer under "The harnesses" of
  `README.md`, and requirement 8 changes the map and "What is here" alone. The status is `draft`
- 2026-12-12T11:49:34Z [Codex, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `6a64682b` as a delta from `3ad34502`. No findings. The review is in
  `.reviews/0161-a-document-of-the-harnesses/spec-review-2026-12-12T114926Z-openai-gpt-6.3-astra.md`. Checked the
  recorded network observations without repeating authenticated harness runs
- 2026-12-12T11:52:03Z [human] approved the spec. The status is `approved`
- 2026-12-12T11:56:30Z [Claude Code, anthropic/claude-opus-5-5] as the planner, wrote `plan.md` against the tree at
  `48f45ced`, in three commit points: the tests, the new document with the moved text and the pointers to it, and the
  map of the documents. Read the harness modules, the sections of `SETUP.md`, `SANDBOX.md`, `COMMANDS.md`, `README.md`
  and `CONTRIBUTING.md` that the unit touches, the tests of the documents and the records that name the hosts a run
  asked for. Every requirement has a task, and BTR1 and BTR2, which the human has not decided, are not planned. The
  status stays `approved`
- 2026-12-12T11:56:50Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work. The status is
  `in-progress`
- 2026-12-12T12:04:14Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, saw the tests of `5bd41082`'s
  content fail before the document was written: `npm test` reported 5 failures, the three tests of
  `tests/harnesses-document.test.mjs`, the package test of `HARNESSES.md` and the harness test of the note, and 2883
  passes and 37 skipped
- 2026-12-12T12:04:15Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, added to `plan.md` the list in
  `tests/package-documents.test.mjs` that pins `files` of `package.json`, which the plan missed and which failed once
  `package.json` named `HARNESSES.md`. It changes in the commit of the move and not in that of the tests
- 2026-12-12T12:04:15Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, found the hosts asked for and not
  admitted: Claude Code `raw.githubusercontent.com`, `downloads.claude.ai`, `github.com` and
  `http-intake.logs.us5.datadoghq.com` (unit 0028); Codex `github.com`, `api.github.com`, `raw.githubusercontent.com`,
  `files.openai.com`, `ab.chatgpt.com` and hosts under `oaiusercontent.com` (unit 0100); Junie `resources.jetbrains.com`
  (unit 0129); Antigravity CLI `play.googleapis.com` and `lh3.googleusercontent.com` (unit 0130); OpenCode none. Left
  out, as no record says which harness asked: `mcp-proxy.anthropic.com` (units 0015 and 0023). Left out for OpenCode:
  `models.dev`, which unit 0036 saw the OpenCode then in use not ask for
- 2026-12-12T12:04:15Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, built the reading that Junie's
  question on importing a configuration does not say how Junie is logged in, so its entry stays in "Logging in" of
  `SANDBOX.md` and Junie's section points to it
- 2026-12-12T12:04:15Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, built the reading that this
  repository's `sandbox/compose.project.yml` keeps its comment naming `SANDBOX.md`, since the root is a project of the
  installed release, which holds no `HARNESSES.md`
- 2026-12-12T12:04:15Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accounts for what left the
  documents, by where it is in `HARNESSES.md`. From `SETUP.md`, "Giving Junie its token": the opening paragraph, the
  token's making and the token's file and mode are in "Logging in" of Junie; the statement that a start without the file
  goes on and the first run fails is made by the entry "A start prints that Junie will not be logged in, and goes on."
  of "When something goes wrong" of `SANDBOX.md`; the statistics and the bell are in "What is particular to it" of
  Junie. From `SETUP.md`, "Logging in to Antigravity CLI": the Google login is in "Logging in" of Antigravity CLI, the
  terms and the telemetry in its "What is particular to it". From "Logging in" of `SANDBOX.md`: the entries of Claude
  Code, OpenCode, Codex, Junie and Antigravity CLI are in "Logging in" of each, and the paragraph on trust and updates
  is split between "Logging in" of Codex and of Junie. From the table of "Reaching more hosts": the two rows of
  `claude`, three of `opencode`, three of `codex`, one of `junie` and four of `agy` are in "Hosts" of each, and the
  column that said when a host is admitted is the sentence above each table
- 2026-12-12T12:07:24Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, finished the implementation. On
  `9cab4e2e`, `npm test` reported 2888 passes, no failure and 37 skipped, and `npm run check-changes` passed. On the
  tree of `8edcd138`, the admitted hosts printed from `HARNESSES` matched the host table of each section,
  `npm pack --dry-run` listed `HARNESSES.md`, `agentrite wrap --check` passed on the Markdown files changed since
  `origin/master`, and `README.md` differed from `origin/master` by the line of the map and the row of "What is here".
  The statements of `HARNESSES.md` were written from the modules, the documents and unit records; no test checks them
  against those, and no harness was run. Every task of `plan.md` is ticked. The status is `in-progress`
- 2026-12-12T12:11:42Z [Codex, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `ed04ceba` for merging as a
  full review. Returned `S1`, `S2`, `S3`, `S4` and `P1`. The findings are in
  `.reviews/0161-a-document-of-the-harnesses/review-2026-12-12T121136Z-openai-gpt-6.2-sol.md`. The full suite reported
  2888 passes and 37 skips. Checked the login instructions against repository sources and prior unit records without
  repeating authenticated logins.
- 2026-12-12T12:12:46Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `ed04ceba` for merging as a
  full review. Returned `S1`, `S2`, `S3`, `S4`, `S5`, `C1` and `C2`. The findings are in
  `.reviews/0161-a-document-of-the-harnesses/review-2026-12-12T121234Z-openai-gpt-6.2-sol.md`. Did not verify
  authenticated harness logins or tests needing Docker.
- 2026-12-12T12:13:34Z [Antigravity CLI, google/gemini-4-neon-high] as the reviewer, reviewed the unit at `ed04ceba` for
  merging as a full review. Returned `P1`, `C1` and `C2`. The findings are in
  `.reviews/0161-a-document-of-the-harnesses/review-2026-12-12T121306Z-google-gemini-4-neon-high.md`. Did not run the 37
  Docker-dependent tests skipped in the sandbox, live authenticated harness runs, or the historical failing-test run at
  `5bd41082`
- 2026-12-12T12:14:00Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at `ed04ceba` for
  merging as a full review. Returned `S1`, `S2`, `P1`, `C1`, `C2` and `C3`. The findings are in
  `.reviews/0161-a-document-of-the-harnesses/review-2026-12-12T121348Z-anthropic-claude-fable-5-2.md`. Ran `npm test`,
  with 2888 passes, no failure and 37 skipped, and the unit's tests at `5bd41082`, which failed as the record says. Did
  not verify the 37 skipped tests, of which 35 need Docker, or the behavior of the harnesses that `HARNESSES.md` states
  from the records of earlier units
- 2026-12-12T12:18:05Z [Junie, google/gemini-4-neon] as the reviewer, reviewed the unit at `ed04ceba` for merging as a
  full review. Returned `P1`, `C1` and `C2`. The findings are in
  `.reviews/0161-a-document-of-the-harnesses/review-2026-12-12T121735Z-google-gemini-4-neon.md`. Did not verify the 37
  Docker-dependent tests, live harness runs, or re-running the suite on the pre-move test commit `5bd41082`
- 2026-12-12T12:19:06Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `ed04ceba` into one. Returned `S1`, `S2`, `S3`, `S4`, `S5`, `S6`, `S7`, `P1`, `P2`, `C1`, `C2` and `C3`. Blocking
  findings: `S1`, `S2`, `S3`, `S4`, `S5`, `S6`, `C1`, `C2`. The merged review is
  `.reviews/0161-a-document-of-the-harnesses/merged-2026-12-12T121845Z-anthropic-claude-sonnet-5-5.md`, of the source
  reviews `review-2026-12-12T121136Z-openai-gpt-6.2-sol.md`, `review-2026-12-12T121234Z-openai-gpt-6.2-sol.md`,
  `review-2026-12-12T121306Z-google-gemini-4-neon-high.md`, `review-2026-12-12T121348Z-anthropic-claude-fable-5-2.md`
  and `review-2026-12-12T121735Z-google-gemini-4-neon.md`. None was left out
- 2026-12-12T12:25:07Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, applied the findings of the merged
  review of `ed04ceba`, all of them accepted by the definition of the orchestrator. `S1`: Claude Code's "Logging in"
  gives `/login`, as unit 0035 records it working, and OpenCode's gives `opencode auth login` for another provider.
  `S2`: the three pointers name what the reader does and no longer describe the failure. `S3`: the limit on all rules is
  there. `S5`: the status line and the session period name the host's files they come from. `S6`: `SETUP.md` points to
  Antigravity CLI's section. `S7`: "Logging in" of `SANDBOX.md` no longer says of every harness that it is logged in
  from the sandbox's shell. `P2`: the row of "What is here" is padded and the assertion has a message. `C2`: the quote
  and the wrapping of the accounting entry are corrected. `C3`: corrected
- 2026-12-12T12:25:08Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, applied `S4`, `P1` and `C1`,
  accepted by the definition of the orchestrator: the tests' readers of fenced code, headings, sections and first tables
  are in `tests/markdown.mjs`, which the link, workflows and harnesses tests use. On `b8c8307a`, `npm test` reported two
  failures, the tests of an indented heading and of a table without a delimiter row, with 2890 passes and 37 skipped,
  and none after the fix. With `## Extra` added to `HARNESSES.md` indented by one space, or with a tab after its hashes,
  two tests of `tests/harnesses-document.test.mjs` fail. Setext headings are not read, which was not asked
- 2026-12-12T12:25:08Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, added `tests/markdown.mjs` and
  `tests/markdown.test.mjs`, which `plan.md` does not name, for `C1` and `S4`
- 2026-12-12T12:25:08Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, corrected the line numbers of
  `SETUP.md` that `CONTRACTS.md` gives, which the removal of the two sections had shifted. No review found it
- 2026-12-12T12:26:38Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, on `46a23845`, after the findings
  of the merged review, `npm test` reported 2892 passes, no failure and 37 skipped, `npm run check-changes` passed, and
  `agentrite wrap --check` passed on the Markdown files changed since `origin/master`. No harness was run, so the login
  commands added for `S1` rest on unit 0035's record and on the help of `opencode auth`. The status is `in-progress`
- 2026-12-12T12:30:55Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at `a6fa6264` for
  merging as a delta review from `ed04ceba`. Verified the findings of the merged review of `ed04ceba` and reported none
  again. Returned `P3` and `C4`. The findings are in
  `.reviews/0161-a-document-of-the-harnesses/review-2026-12-12T123051Z-anthropic-claude-fable-5-2.md`. Ran `npm test`,
  with 2892 passes, no failure and 37 skipped, and `tests/markdown.test.mjs` at `b8c8307a`, which failed as the record
  says. Did not verify the 37 skipped tests, of which 35 need Docker, or that the logins added to `HARNESSES.md`
  complete in the sandbox
- 2026-12-12T12:30:56Z [Codex, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `a6fa6264` for merging as a
  delta review from `ed04ceba`. Returned `S1`, `S4`, `S5`, `S8`, `P1`, `P3`, `C1` and `C4`. The findings are in
  `.reviews/0161-a-document-of-the-harnesses/review-2026-12-12T123049Z-openai-gpt-6.2-sol.md`. The full suite reported
  2892 passes and 37 skips. Checked the login changes against repository sources and the installed OpenCode help without
  repeating authenticated logins.
- 2026-12-12T12:30:59Z [Antigravity CLI, google/gemini-4-neon-high] as the reviewer, reviewed the unit at `a6fa6264` for
  merging as a delta review from `ed04ceba`. Returned `P3`, `C4` and `C5`. The findings are in
  `.reviews/0161-a-document-of-the-harnesses/review-2026-12-12T123035Z-google-gemini-4-neon-high.md`. Did not run the 37
  Docker-dependent tests skipped in the sandbox, live authenticated harness runs, or the historical failing-test run at
  `b8c8307a`
- 2026-12-12T12:31:20Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `a6fa6264` for merging as a
  delta review from `ed04ceba`. Returned `S1`, `S4`, `S5`, `S8`, `P1`, `P2`, `P3`, `C1` and `C4`. The findings are in
  `.reviews/0161-a-document-of-the-harnesses/review-2026-12-12T123109Z-openai-gpt-6.2-sol.md`. Did not verify
  authenticated harness logins or tests needing Docker.
- 2026-12-12T12:31:47Z [Junie, google/gemini-4-neon] as the reviewer, reviewed the unit at `a6fa6264` for merging as a
  delta review from `ed04ceba`. Returned `P3`, `C4` and `C5`. The findings are in
  `.reviews/0161-a-document-of-the-harnesses/review-2026-12-12T123054Z-google-gemini-4-neon.md`. Did not verify the 37
  Docker-dependent tests skipped in this environment, or live authenticated logins for Claude Code `/login` and OpenCode
  `opencode auth login`
- 2026-12-12T12:32:45Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `a6fa6264` into one. Returned `S1`, `S4`, `S5`, `S8`, `P1`, `P2`, `P3`, `C1`, `C4` and `C5`. Blocking findings:
  `S1`, `S4`, `S5`, `S8`, `C1`, `C4`. The merged review is
  `.reviews/0161-a-document-of-the-harnesses/merged-2026-12-12T123245Z-anthropic-claude-sonnet-5-5.md`, of the source
  reviews `review-2026-12-12T123051Z-anthropic-claude-fable-5-2.md`, `review-2026-12-12T123049Z-openai-gpt-6.2-sol.md`,
  `review-2026-12-12T123035Z-google-gemini-4-neon-high.md`, `review-2026-12-12T123109Z-openai-gpt-6.2-sol.md` and
  `review-2026-12-12T123054Z-google-gemini-4-neon.md`. None was left out
- 2026-12-12T12:40:25Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted by the definition of the
  orchestrator the findings of the merged review of a6fa6264, and applied them: S1, S5 and S8 in the logins and the
  status line of HARNESSES.md; S4, P1 and C1 in tests/markdown.mjs, which workflows-document.test.mjs now reads fences
  with; P2 in the messages of the table test; P3 in plan.md; C4 by removing the comment; C5 in the line numbers of C14,
  C23 and C25 of CONTRACTS.md. No decline is proposed. For S1, `opencode auth login openai --method key` was run with
  OpenCode 2.4.5 and a made-up key in a scratch home: it asked for the key, printed that it connected, and
  `opencode auth list` showed the login. No request with a real key was made
- 2026-12-12T12:40:25Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, the six tests added to
  tests/markdown.test.mjs for S4 and P1 were run by `npm test` on cca3aa73, before the fix: 2892 pass, those six fail,
  37 skip. On 86fbb3fd `npm test` gives 2898 pass, 0 fail, 37 skip, and `npm run check-changes` and
  `npx agentrite wrap --check` on the Markdown files changed since 01d17f52 exit 0
- 2026-12-12T12:44:25Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at `c718b4a3` for
  merging as a delta review from `a6fa6264`. Verified the findings of the merged review of `a6fa6264` and reported none
  again. Returned no findings. The review is in
  `.reviews/0161-a-document-of-the-harnesses/review-2026-12-12T124424Z-anthropic-claude-fable-5-2.md`. Ran `npm test`,
  with 2898 passes, no failure and 37 skipped, and `tests/markdown.test.mjs` at `cca3aa73`, where six tests failed as
  the record says. Did not verify the 37 skipped tests, of which 35 need Docker, or that the logins `HARNESSES.md` gives
  complete in the sandbox
- 2026-12-12T12:44:33Z [Antigravity CLI, google/gemini-4-neon-high] as the reviewer, reviewed the unit at `c718b4a3` for
  merging as a delta review from `a6fa6264`. Verified all findings of the merged review of `a6fa6264` corrected and
  returned no findings. The review is in
  `.reviews/0161-a-document-of-the-harnesses/review-2026-12-12T124409Z-google-gemini-4-neon-high.md`. Did not run the 37
  Docker-dependent tests skipped in the sandbox, live authenticated harness runs with real credentials, or the
  historical failing-test run at `cca3aa73`
- 2026-12-12T12:44:37Z [Codex, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `c718b4a3` for merging as a
  delta review from `a6fa6264`. Returned `S4` and `P4`. The findings are in
  `.reviews/0161-a-document-of-the-harnesses/review-2026-12-12T124432Z-openai-gpt-6.2-sol.md`. The full suite reported
  2898 passes and 37 skips. Did not complete an independent OpenCode login in a scratch home.
- 2026-12-12T12:44:52Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `c718b4a3` for merging as a
  delta review from `a6fa6264`. Returned `S4` and `P4`. The findings are in
  `.reviews/0161-a-document-of-the-harnesses/review-2026-12-12T124451Z-openai-gpt-6.2-sol.md`. Did not verify
  authenticated harness logins or tests needing Docker.
- 2026-12-12T12:46:45Z [Junie, google/gemini-4-neon] as the reviewer, reviewed the unit at `c718b4a3` for merging as a
  delta review from `a6fa6264`. No findings. The review is in
  `.reviews/0161-a-document-of-the-harnesses/review-2026-12-12T124616Z-google-gemini-4-neon.md`. Did not verify the 37
  Docker-dependent tests skipped in this environment, or live authenticated logins with real credentials in an
  interactive terminal
- 2026-12-12T12:47:23Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `c718b4a3` into one. Returned `S4`, `P4` and `P5`. Blocking findings: `S4`. The merged review is
  `.reviews/0161-a-document-of-the-harnesses/merged-2026-12-12T124723Z-anthropic-claude-sonnet-5-5.md`, of the source
  reviews `review-2026-12-12T124424Z-anthropic-claude-fable-5-2.md`,
  `review-2026-12-12T124409Z-google-gemini-4-neon-high.md`, `review-2026-12-12T124432Z-openai-gpt-6.2-sol.md`,
  `review-2026-12-12T124451Z-openai-gpt-6.2-sol.md` and `review-2026-12-12T124616Z-google-gemini-4-neon.md`. None was
  left out
- 2026-12-12T16:25:18Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, the run stopped after its third round
  on `S4` of the merged review of `c718b4a3`, which two of five reviewers returned again: the tests' reader of headings
  misses forms that Markdown renders. Requirement 12 did not say what the tests take for a section. The human decided
  that it is recorded as a limit: added to `spec.md` the decision that the tests read a section as a line that starts
  with `## ` outside fenced code, in the forms the repository's documents are written in, and that a form outside them
  is not a failure of requirement 12. No requirement changed, and nothing outside the unit's directory. `S4` is to be
  judged against that decision at the next review. The status is `in-progress`
- 2026-12-12T16:27:37Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, for the merged review of c718b4a3:
  `S4` is settled by the decision 'What the tests take for a section' of spec.md at 1851da79, and no test was changed
  for it. accepted by the definition of the orchestrator `P4` and `P5`, and applied both in plan.md at 363b211b: its
  task now claims only what tests/markdown.mjs reads and names the two checks that scan the text themselves, and the two
  tasks from the reviews end with their requirements. No test or code changed, and no decline is proposed. On 363b211b
  `npm test` gives 2898 pass, 0 fail, 37 skip, and `npm run check-changes` exits 0
- 2026-12-12T16:31:14Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `162d23ad` for merging as a
  delta review from `c718b4a3`. Verified the findings of the previous merged review and returned none. The review is in
  `.reviews/0161-a-document-of-the-harnesses/review-2026-12-12T162903Z-openai-gpt-6.2-sol.md`. Ran npm test, with 2898
  passes, no failures and 37 skipped. Did not verify authenticated harness logins or tests needing Docker.
- 2026-12-12T16:31:28Z [Antigravity CLI, google/gemini-4-neon-high] as the reviewer, reviewed the unit at `162d23ad` for
  merging as a delta review from `c718b4a3`. Verified `S4` settled by the decision in `spec.md` and `P4` and `P5`
  corrected, and returned no findings. The review is in
  `.reviews/0161-a-document-of-the-harnesses/review-2026-12-12T163111Z-google-gemini-4-neon-high.md`. Did not run the 37
  Docker-dependent tests skipped in the sandbox or live authenticated harness runs
- 2026-12-12T16:32:03Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at `162d23ad` for
  merging as a delta review from `c718b4a3`. Returned `S9`. The findings are in
  `.reviews/0161-a-document-of-the-harnesses/review-2026-12-12T163155Z-anthropic-claude-fable-5-2.md`. Did not verify
  the 37 tests skipped in this environment, 35 of which need Docker, that the logins `HARNESSES.md` gives complete with
  real credentials, or that the human made the decision the specifier's entry of 2026-12-12T16:25:18Z records
- 2026-12-12T16:32:36Z [Junie, google/gemini-4-neon] as the reviewer, reviewed the unit at `162d23ad` for merging as a
  delta review from `c718b4a3`. No findings. The review is in
  `.reviews/0161-a-document-of-the-harnesses/review-2026-12-12T163203Z-google-gemini-4-neon.md`. Did not verify the 37
  Docker-dependent tests skipped in this environment
- 2026-12-12T16:39:22Z [Codex, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `162d23ad` for merging as a
  delta review from `c718b4a3`. Returned `P5`. The findings are in
  `.reviews/0161-a-document-of-the-harnesses/review-2026-12-12T163903Z-openai-gpt-6.2-sol.md`. The full suite reported
  2898 passes and 37 skips.
- 2026-12-12T16:41:23Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `162d23ad` into one. Returned `S9` and `P5`. Blocking findings: none. The merged review is
  `.reviews/0161-a-document-of-the-harnesses/merged-2026-12-12T164123Z-anthropic-claude-sonnet-5-5.md`, of the source
  reviews `review-2026-12-12T162903Z-openai-gpt-6.2-sol.md`, `review-2026-12-12T163111Z-google-gemini-4-neon-high.md`,
  `review-2026-12-12T163155Z-anthropic-claude-fable-5-2.md`, `review-2026-12-12T163203Z-google-gemini-4-neon.md` and
  `review-2026-12-12T163903Z-openai-gpt-6.2-sol.md`. None was left out
- 2026-12-12T16:43:00Z [human] set the unit to implemented, on the review at `162d23ad`. The status is `implemented`

## Amendments
