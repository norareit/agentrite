---
kind: feature
status: implemented
timestamp: 2026-12-10T12:43:33Z
---

# 0150 The context the kit takes at start-up

## Log

- 2026-12-10T12:44:57Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on the human's request to see at every
  release how much context the kit takes at start-up, per role, without blocking a developer who has no
  harness-telemetry, as decided with the human: the start-up per role and harness counted from the files, the observed
  first-call input and reads from harness-telemetry where it is installed, each read counted once, and a JSON command of
  harness-telemetry as the contract. Made it a feature, since the work needs decisions. Read how the harness modules
  describe the files a harness loads, the role wrappers, step 3 of `RELEASING.md` and the measurement logged in 0121.
  Wrote `spec.md`. The counterpart is harness-telemetry's unit 0012. The status is `draft`
- 2026-12-10T13:16:41Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on the human's decision on
  harness-telemetry's unit 0012, revised `spec.md`: the contract holds the runs of every harness and `reads_recorded`,
  the observed data shows runs and first calls of every harness and reads only where they are recorded. The status stays
  `draft`
- 2026-12-10T13:30:04Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, Reviewed `spec.md` and `record.md` at
  `ccc02f2f` as a full review. Returned `F1`, `F2`, `F3`, `F4`, `F5`, `F6` and `F7`. The findings are in
  `.reviews/0150-the-context-the-kit-takes-at-start-up/spec-review-2026-12-10T132911Z-openai-gpt-6.2-sol.md`. Could not
  verify live telemetry JSON, first-call payloads in the harnesses or the original discussion beyond the record.
- 2026-12-10T13:46:32Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, went over the spec review's findings
  with the human, who decided each, and revised `spec.md`. F1: the command counts a given revision's files, with the
  current kit deciding what a role loads, as a recorded limitation. F2: the counts are of what a session is expected to
  take in before its work, not of its first call, and both measures follow one harness over time and do not compare
  harnesses, which the output and the release step say. F3: a role's start is counted as `agentrite run` makes it, with
  a start as a subagent beside it where it differs. F4: a decision on the supported usage. F5: the seven roles of this
  repository's `agentrite.json`. F6: a run whose agent is none of those roles has no role. F7: the files are named as a
  fresh project gets them, and the decision on where the kit's lists come from is gone. The status stays `draft`
- 2026-12-10T13:51:27Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `77d28f7e` as a delta from `ccc02f2f`. Returned `F2`, `F8`, `F9`, `F10` and `F11`. The findings are in
  `.reviews/0150-the-context-the-kit-takes-at-start-up/spec-review-2026-12-10T135046Z-openai-gpt-6.2-sol.md`. Could not
  verify live telemetry JSON, observed role attribution or live first-call payloads.
- 2026-12-10T13:59:20Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, went over the delta spec review's
  findings with the human, who decided each, and revised `spec.md`. F2: the Context says what a session is meant to take
  in, by loading or by being told to read. F8: the opening of the output tells the estimates from the tokens a harness
  reported. F9: a role that a revision does not have is shown as not in the kit there. F10: the reason for the seven
  roles says that 0121 measured six. F11: the report marks the harnesses whose runs in a role are counted under no role.
  The status stays `draft`
- 2026-12-10T14:02:30Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `e65262cd` as a delta from `77d28f7e`. Returned `F11`. The findings are in
  `.reviews/0150-the-context-the-kit-takes-at-start-up/spec-review-2026-12-10T140202Z-openai-gpt-6.2-sol.md`. Could not
  verify live telemetry JSON or observed role attribution.
- 2026-12-10T14:05:42Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, revised `spec.md` on F11 of the second
  delta spec review: the note on Codex and Antigravity CLI names their main sessions started in a role as counted under
  no role, and their subagents count under the role the harness records. The status stays `draft`
- 2026-12-10T14:06:34Z [human] approved the spec. The status is `approved`
- 2026-12-11T10:41:30Z [Claude Code, anthropic/claude-opus-5-5] as the planner, wrote `plan.md` against the tree of the
  unit's branch. Read two things the spec leaves to the build as the only workable ones: without `--since` the command
  prints no observed data and says that `--since` gives it, since requirement 6 takes the time as given and names no
  default, and the fresh `AGENTS.md` of a harness is filled for a project of that one harness, so that a harness's
  figure does not move when another is added to the kit. The status stays `approved`
- 2026-12-11T10:42:08Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work. The status is
  `in-progress`
- 2026-12-11T10:49:19Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, built the unit. Read as the only
  workable ones, as the plan says: without `--since` the command prints no observed data and says that `--since` gives
  it, and the `AGENTS.md` of a harness is filled for a project of that harness alone. Also read the presence of a file
  by `git cat-file blob` failing, with no `cat-file -e` before it, since the text is wanted whenever the file is there.
  The tests were committed before the command in 'feature-0150 Test the start-up counts and the observed data', where
  the three test files failed with `ERR_MODULE_NOT_FOUND` for the missing `startup-context.mjs`
- 2026-12-11T10:49:19Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, verified on the final tree:
  `npm test` passed 2860 tests with none failing, including the 23 of `tests/startup-context.test.mjs`.
  `npm run startup-context` printed the counts at `HEAD`, with `process.md` at 3217 tokens, which is `wc -m` of
  `git show HEAD:process.md` plus 3, divided by 4. `npm run startup-context -- v9.2.0` showed `review-merger` with
  figures and `spec-reviewer` with figures, and `v9.1.0` showed `spec-reviewer` as not in the kit for the five
  harnesses. Not verified: a real `harness-usage`, which is not installed here, so the observed data was run only
  against stand-ins
- 2026-12-11T10:53:58Z [Codex, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `bf9bdc38` for merging as a
  full review. Returned `S1`, `S2`, `S3`, `S4`, `S5`, `P1` and `C1`. The findings are in
  `.reviews/0150-the-context-the-kit-takes-at-start-up/review-2026-12-11T105351Z-openai-gpt-6.2-sol.md`. The suite
  passed with 37 skips. Could not verify live harness-usage or the tests that require Docker.
- 2026-12-11T10:54:21Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `bf9bdc38` for merging as a
  full review. Returned `S1`, `S2`, `S3`, `S4`, `S5`, `P1`, `P2` and `C1`. The findings are in
  `.reviews/0150-the-context-the-kit-takes-at-start-up/review-2026-12-11T105334Z-openai-gpt-6.2-sol.md`. Did not verify
  live harness-telemetry.
- 2026-12-11T10:56:21Z [Antigravity CLI, google/gemini-4-neon-high] as the reviewer, reviewed the unit at `bf9bdc38` for
  merging as a full review. Returned `S1`, `S2`, `P1`, `P2`, `C1`, `C2`, `C3`, `C4` and `C5`. The findings are in
  `.reviews/0150-the-context-the-kit-takes-at-start-up/review-2026-12-11T105552Z-google-gemini-4-neon-high.md`. Did not
  verify against a real harness-usage installation, which is not installed here, or the 37 Docker-dependent tests
  skipped by npm test in the sandbox
- 2026-12-11T10:56:41Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at `bf9bdc38` for
  merging as a full review. Returned `S1`, `S2`, `S3`, `S4`, `P1`, `P2`, `C1`, `C2`, `C3`, `C4` and `C5`, and one note
  on tests changed in the commit of the code. The findings are in
  `.reviews/0150-the-context-the-kit-takes-at-start-up/review-2026-12-11T105549Z-anthropic-claude-fable-5-2.md`. Did not
  verify a real `harness-usage`, which is not installed here, what each harness sends to the model at the start of a
  session, or the 37 tests that need Docker
- 2026-12-11T11:00:46Z [Junie, google/gemini-4-neon] as the reviewer, reviewed the unit at `bf9bdc38` for merging as a
  full review. Returned `S1`, `P1`, `C1`, `C2` and `C3`. The findings are in
  `.reviews/0150-the-context-the-kit-takes-at-start-up/review-2026-12-11T110007Z-google-gemini-4-neon.md`. Did not
  verify a real `harness-usage` binary (not installed in this environment) or the Docker-dependent tests skipped in the
  sandbox
- 2026-12-11T11:02:22Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `bf9bdc38` into one. Returned `S1`, `S2`, `S3`, `S4`, `S5`, `S6`, `S7`, `S8`, `S9`, `P1`, `P2`, `P3`, `P4`, `C1`,
  `C2`, `C3`, `C4`, `C5` and `C6`. Blocking findings: `S1`, `S2`, `S3`, `S4`, `S5`, `S6`, `P1`, `C1`, `C2`. The merged
  review is
  `.reviews/0150-the-context-the-kit-takes-at-start-up/merged-2026-12-11T110157Z-anthropic-claude-sonnet-5-5.md`, of the
  source reviews `review-2026-12-11T105351Z-openai-gpt-6.2-sol.md`, `review-2026-12-11T105334Z-openai-gpt-6.2-sol.md`,
  `review-2026-12-11T105552Z-google-gemini-4-neon-high.md`, `review-2026-12-11T105549Z-anthropic-claude-fable-5-2.md`
  and `review-2026-12-11T110007Z-google-gemini-4-neon.md`. No source review was left out
- 2026-12-11T11:06:16Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted by the definition of the
  orchestrator, as the implementer, and applied, the findings of the merged review of `bf9bdc38`: `S1` (Codex counts the
  decoded `developer_instructions`), `S2` (`since` is required, and `reads` must be empty where `reads_recorded` is
  false, with `C31` naming `runFault` as well), `S3` (without `--since` the command looks for `harness-usage` on the
  `PATH` and says it is not installed), `S4` (a 1 GiB output buffer, and a signal is named), `S5` (step 3 of
  `RELEASING.md` takes the tag's own date by `git for-each-ref`), `S9`, `P1` (tokens of each harness's instruction file
  are tested), `P4` (true after `S3`), `C1` (a date the month lacks is refused), `C2` (`agentrite.json` and
  `package.json` are checked and exit 1 naming the key), `C3` (tests for the statement, `some` for `every`, a path
  ending in `AGENTS.md` and a harness of another name), `C4`, `C5` and `C6`
- 2026-12-11T11:06:16Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted by the definition of the
  orchestrator, as the implementer, the notes of the merged review. `P2`: the earlier entry that says the three test
  files failed on the missing module is corrected: `tests/startup-context.test.mjs` and `tests/contracts.test.mjs`
  failed with `ERR_MODULE_NOT_FOUND`, and `tests/package-documents.test.mjs` loaded and failed one assertion, on the
  script. `P3`: `plan.md` names `startupItems`, and the code has `startupCounts` and `sessionItems` for it. The planned
  tests of `f1513814` were changed in `0c5e58fe`: the fixtures for absent and valid telemetry, the OpenCode expectation,
  the role of the stand-in and the lookup of the instruction file's label
- 2026-12-11T11:06:16Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, proposed to decline `S6`: the spec
  decides that which files a harness loads, how a role starts and the roles themselves are those of the kit checked out,
  and that a role whose file is not at the revision is shown as not in the kit there, recorded as a limitation. Reading
  the roles from the revision's `agentrite.json` would be the other design, which the spec decided against, and the
  plan's own check expects `spec-reviewer` not in the kit at `v9.1.0`
- 2026-12-11T11:06:16Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, proposed to decline `S7`: the
  contract of `spec.md` names no harness names, so a run of a name the kit does not know is listed after the kit's
  harnesses without a mark, which shows it and claims nothing about it, and the finding does not block
- 2026-12-11T11:06:16Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, proposed to decline `S8`:
  `spec.md` records, among its decisions, that `package.json`, `README.md` and `LICENSE` are files of the package and
  that a project's own file of the same path counts as the kit's, accepted as a limitation of a trend
- 2026-12-11T11:06:17Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, verified on the final tree:
  `npm test` passed 2865 tests with none failing, the 28 of `tests/startup-context.test.mjs` among them. Not verified: a
  real `harness-usage`
- 2026-12-11T11:37:01Z [human] decided the proposed decline of `S7`: to be fixed
- 2026-12-11T11:37:01Z [human] decided the proposed decline of `S6`: to be fixed
- 2026-12-11T11:37:01Z [human] decided the proposed decline of `S8`: declined
- 2026-12-11T11:37:31Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, revised `spec.md` on the human's
  decisions on the proposed declines of the merged review of `bf9bdc38`. `S7`: the contract lists the names
  harness-telemetry records for each harness, `claude-code` and `antigravity` among them, as its implemented unit 0012
  and the installed `harness-usage` show, and requirement 6 shows a run under the kit's harness its name stands for,
  with a name the list does not hold shown as it is and with no mark. `S6`: requirement 1 and the decision on the
  revision take a role's file from the revision's `agentrite.json`, and from the one checked out at a revision that has
  none, so that `spec-reviewer` is in the kit at `v9.1.0`. The check of `plan.md` that expects the opposite is left to
  the implementer. The status stays `in-progress`
- 2026-12-11T11:40:12Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, applied `S6` and `S7`, decided to
  be fixed by the human, on the revised spec. `S6`: a role's file is the one the revision's `agentrite.json` names, the
  checked out one where the revision has none, and a role it does not name is not in the kit there. `S7`: a run of
  `claude-code` is shown under `claude` and one of `antigravity` under `agy`, any other name as it is with no mark. The
  check of `plan.md` for `v9.1.0` now expects `spec-reviewer` with figures, and one for `v9.0.0` expects `review-merger`
  not in the kit, which the command printed. `CONTRIBUTING.md` and the entry `C31` of `CONTRACTS.md`, with the harness
  names and new line numbers, are updated. The decision to decline `S8` stands, and nothing is changed for it
- 2026-12-11T11:41:41Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, verified on the final tree:
  `npm test` passed 2867 tests with none failing. Not verified: a real `harness-usage`
- 2026-12-11T11:45:38Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `a04ed07b` for merging as a
  delta review from `bf9bdc38`. Returned `S2`, `S6`, `S7`, `S10`, `P3`, `P5` and `C7`. The findings are in
  `.reviews/0150-the-context-the-kit-takes-at-start-up/review-2026-12-11T114444Z-openai-gpt-6.2-sol.md`. The suite
  passed with 37 skips. Did not verify live harness-telemetry.
- 2026-12-11T11:45:59Z [Antigravity CLI, google/gemini-4-neon-high] as the reviewer, reviewed the unit at `a04ed07b` for
  merging as a delta review from `bf9bdc38`. Returned `C7`. The findings are in
  `.reviews/0150-the-context-the-kit-takes-at-start-up/review-2026-12-11T114533Z-google-gemini-4-neon-high.md`. Did not
  verify against a real harness-usage installation, which is not installed here, or the 37 Docker-dependent tests
  skipped by npm test in the sandbox
- 2026-12-11T11:46:00Z [Codex, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `a04ed07b` for merging as a
  delta review from `bf9bdc38`. Returned `S2`, `S6`, `S7`, `S10`, `P3` and `P5`. The findings are in
  `.reviews/0150-the-context-the-kit-takes-at-start-up/review-2026-12-11T114552Z-openai-gpt-6.2-sol.md`. The suite
  passed with 37 skips. Could not verify live harness-usage or the tests that require Docker.
- 2026-12-11T11:46:40Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at `a04ed07b` for
  merging as a delta review from `bf9bdc38`. Verified every finding of the merged review of `bf9bdc38` and reported none
  of them again. Returned `S10`, `P5`, `C7`, `C8` and `C9`. The findings are in
  `.reviews/0150-the-context-the-kit-takes-at-start-up/review-2026-12-11T114542Z-anthropic-claude-fable-5-2.md`. Did not
  verify a real `harness-usage`, which is not installed here, the names it gives the harnesses, what each harness sends
  to the model at the start of a session, or the 37 tests that need Docker
- 2026-12-11T11:50:45Z [Junie, google/gemini-4-neon] as the reviewer, reviewed the unit at `a04ed07b` for merging as a
  delta review from `bf9bdc38`. Returned no findings. The findings are in
  `.reviews/0150-the-context-the-kit-takes-at-start-up/review-2026-12-11T114955Z-google-gemini-4-neon.md`. Did not
  verify a real `harness-usage` binary (not installed in this environment), what each harness sends to the model at
  start-up, or the 37 Docker-dependent tests skipped in the sandbox
- 2026-12-11T11:52:04Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `a04ed07b` into one. Returned `S2`, `S6`, `S7`, `S10`, `P3`, `P5`, `C7`, `C8`, `C9` and `C10`. Blocking findings:
  `S2`, `S6`, `S7`, `S10` and `C7`. The merged review is
  `.reviews/0150-the-context-the-kit-takes-at-start-up/merged-2026-12-11T115200Z-anthropic-claude-sonnet-5-5.md`, of the
  source reviews `review-2026-12-11T114444Z-openai-gpt-6.2-sol.md`,
  `review-2026-12-11T114533Z-google-gemini-4-neon-high.md`, `review-2026-12-11T114552Z-openai-gpt-6.2-sol.md`,
  `review-2026-12-11T114542Z-anthropic-claude-fable-5-2.md` and `review-2026-12-11T114955Z-google-gemini-4-neon.md`. No
  source review was left out
- 2026-12-11T11:53:52Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted by the definition of the
  orchestrator, as the implementer, and applied, the findings of the merged review of `a04ed07b`: `S2` (`since` must be
  a time, `started` a time at or after it), `S6` and `C7` (read as below, with a test), `S7` (runs are grouped by the
  name harness-telemetry recorded, so a raw `agy` stays apart from `antigravity`), `S10` (an empty entry of the `PATH`
  is the working directory), `P3` and `P5` (`plan.md` now names `startupCounts`, `sessionItems` and
  `developerInstructions`, and states the Codex value, the tag date, the check of `PATH` without `--since`, the buffer,
  the checks of the document, the harness names and the tests added), `C8` (years 0000 to 0099), `C9` (the comment of
  `INSTRUCTION_FILES` names `developer-instructions`, and `developerInstructions` says what it reads and returns a text
  with no string whole), and `C10` (tests for the `\\u` branch, the bounds of the time, the check of `standards`, the
  words "where it records one" and the status line with no reason). The test of the instruction files' tokens was added
  in `8cae99f9` with the Codex fix, which the review noted as a late planned test
- 2026-12-11T11:53:52Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, read, as the only workable
  reading, a revision whose `agentrite.json` has no `roles` or is not JSON as one with no `agentrite.json`: it names no
  path for a role, so the roles checked out stand, as `v7.0.0` to `v7.2.0` show
- 2026-12-11T11:55:21Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, verified on the final tree:
  `npm test` passed 2872 tests with none failing. Not verified: a real `harness-usage`
- 2026-12-11T11:59:19Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `d5dd328e` for merging as a
  delta review from `a04ed07b`. Returned `S2` and `S6`. The findings are in
  `.reviews/0150-the-context-the-kit-takes-at-start-up/review-2026-12-11T115708Z-openai-gpt-6.2-sol.md`. The suite
  passed with 37 skips. Did not verify live harness-telemetry.
- 2026-12-11T11:59:28Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at `d5dd328e` for
  merging as a delta review from `a04ed07b`. Verified every finding of the merged review of `a04ed07b`. Returned `S6`,
  reported again, and no new finding. The findings are in
  `.reviews/0150-the-context-the-kit-takes-at-start-up/review-2026-12-11T115904Z-anthropic-claude-fable-5-2.md`. Did not
  verify a real `harness-usage`, which is not installed here, the times it prints, what each harness sends to the model
  at the start of a session, or the 37 tests that need Docker
- 2026-12-11T11:59:32Z [Codex, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `d5dd328e` for merging as a
  delta review from `a04ed07b`. Returned `S2` and `S6`. The findings are in
  `.reviews/0150-the-context-the-kit-takes-at-start-up/review-2026-12-11T115926Z-openai-gpt-6.2-sol.md`. The suite
  passed with 37 skips. Could not verify live harness-usage or the tests that require Docker.
- 2026-12-11T11:59:32Z [Antigravity CLI, google/gemini-4-neon-high] as the reviewer, reviewed the unit at `d5dd328e` for
  merging as a delta review from `a04ed07b`. Returned no findings. The findings are in
  `.reviews/0150-the-context-the-kit-takes-at-start-up/review-2026-12-11T115908Z-google-gemini-4-neon-high.md`. Did not
  verify against a real harness-usage installation, which is not installed here, or the 37 Docker-dependent tests
  skipped by npm test in the sandbox
- 2026-12-11T12:02:50Z [Junie, google/gemini-4-neon] as the reviewer, reviewed the unit at `d5dd328e` for merging as a
  delta review from `a04ed07b`. Returned `C11`. The findings are in
  `.reviews/0150-the-context-the-kit-takes-at-start-up/review-2026-12-11T120149Z-google-gemini-4-neon.md`. Did not
  verify a real `harness-usage` binary (not installed in this environment), what each harness sends to the model at
  start-up, or the 37 Docker-dependent tests skipped in the sandbox
- 2026-12-11T12:03:30Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `d5dd328e` into one. Returned `S2`, `S6` and `C11`. Blocking findings: `S2`, `S6`. The merged review is
  `.reviews/0150-the-context-the-kit-takes-at-start-up/merged-2026-12-11T120330Z-anthropic-claude-sonnet-5-5.md`, of the
  source reviews `review-2026-12-11T115708Z-openai-gpt-6.2-sol.md`,
  `review-2026-12-11T115904Z-anthropic-claude-fable-5-2.md`, `review-2026-12-11T115926Z-openai-gpt-6.2-sol.md`,
  `review-2026-12-11T115908Z-google-gemini-4-neon-high.md` and `review-2026-12-11T120149Z-google-gemini-4-neon.md`. No
  source review was left out
- 2026-12-11T12:12:47Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, revised `spec.md` on `S6` of the
  merged review of `d5dd328e`: requirement 1 and the decision on the revision take the paths checked out also at a
  revision whose `agentrite.json` has no `roles`, as `v7.0.0` to `v7.2.0`, from before the kit let a project name its
  roles. This is the reading the implementer logged and tested, and the text of `CONTRIBUTING.md` that names only a
  revision with no `agentrite.json` is left to the implementer. `S2` and `C11` need no change of the spec. The status
  stays `in-progress`
- 2026-12-11T12:13:58Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted by the definition of the
  orchestrator, as the implementer, and applied, the findings of the merged review of `d5dd328e`: `S2` (`since` and
  `started` are checked for a date that exists, with a fraction of a second allowed, before they are compared), `S6`
  (the code already took the paths checked out for a manifest with no `roles`, as the revised spec says, and
  `CONTRIBUTING.md` now says the same as requirement 1) and `C11` (an unset `PATH` finds no `harness-usage`), with a
  test for each of `S2` and `C11`
- 2026-12-11T12:13:58Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, verified on the final tree:
  `npm test` passed 2874 tests with none failing. Not verified: a real `harness-usage`
- 2026-12-11T12:19:24Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `d2fcbc77` for merging as a
  delta review from `d5dd328e`. Returned `P6` and `C12`. The findings are in
  `.reviews/0150-the-context-the-kit-takes-at-start-up/review-2026-12-11T121726Z-openai-gpt-6.2-sol.md`. The suite
  passed with 37 skips. Did not verify live harness-telemetry.
- 2026-12-11T12:19:25Z [Antigravity CLI, google/gemini-4-neon-high] as the reviewer, reviewed the unit at `d2fcbc77` for
  merging as a delta review from `d5dd328e`. Returned no findings. The findings are in
  `.reviews/0150-the-context-the-kit-takes-at-start-up/review-2026-12-11T121911Z-google-gemini-4-neon-high.md`. Did not
  verify against a real harness-usage installation, which is not installed here, or the 37 Docker-dependent tests
  skipped by npm test in the sandbox
- 2026-12-11T12:19:39Z [Codex, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `d2fcbc77` for merging as a
  delta review from `d5dd328e`. Returned `S11` and `P6`. The findings are in
  `.reviews/0150-the-context-the-kit-takes-at-start-up/review-2026-12-11T121932Z-openai-gpt-6.2-sol.md`. The suite
  passed with 37 skips. Could not verify live harness-usage or the tests that require Docker.
- 2026-12-11T12:21:28Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at `d2fcbc77` for
  merging as a delta review from `d5dd328e`. Verified every finding of the merged review of `d5dd328e`: `S2`, `S6` and
  `C11` are corrected. Returned `P6`, `C12` and `C13`. The findings are in
  `.reviews/0150-the-context-the-kit-takes-at-start-up/review-2026-12-11T122046Z-anthropic-claude-fable-5-2.md`. Did not
  verify a real `harness-usage`, which is not installed here, the form of the times it prints, what each harness sends
  to the model at the start of a session, or the 37 tests that need Docker
- 2026-12-11T12:22:06Z [Junie, google/gemini-4-neon] as the reviewer, reviewed the unit at `d2fcbc77` for merging as a
  delta review from `d5dd328e`. Returned `P6`. The findings are in
  `.reviews/0150-the-context-the-kit-takes-at-start-up/review-2026-12-11T122121Z-google-gemini-4-neon.md`. Did not
  verify a real `harness-usage` binary (not installed in this environment), what each harness sends to the model at
  start-up, or the 37 Docker-dependent tests skipped in the sandbox
- 2026-12-11T12:22:47Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `d2fcbc77` into one. Returned `P6`, `C12`, `C13` and `C14`. Blocking findings: `C12`. The merged review is
  `.reviews/0150-the-context-the-kit-takes-at-start-up/merged-2026-12-11T122247Z-anthropic-claude-sonnet-5-5.md`, of the
  source reviews `review-2026-12-11T121726Z-openai-gpt-6.2-sol.md`,
  `review-2026-12-11T121911Z-google-gemini-4-neon-high.md`, `review-2026-12-11T121932Z-openai-gpt-6.2-sol.md`,
  `review-2026-12-11T122046Z-anthropic-claude-fable-5-2.md` and `review-2026-12-11T122121Z-google-gemini-4-neon.md`. No
  source review was left out
- 2026-12-11T12:24:52Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted by the definition of the
  orchestrator, as the implementer, and applied, the findings of the merged review of `d2fcbc77`: `P6` (`plan.md` gives
  the fallback for a manifest with no `roles`, the form of the times, the check of `started` and the added tests), `C12`
  (`since` and `started` are compared to the digit of the fraction of a second), `C13` (a fraction in `--since` is
  refused by a test) and `C14` (a `started` that is no time has its own message, and the check stays as strict as that
  of `since`, the spec showing the form by its example)
- 2026-12-11T12:24:52Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, verified on the final tree:
  `npm test` passed 2874 tests with none failing. Not verified: a real `harness-usage`
- 2026-12-11T12:28:56Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `4d2d716a` for merging as a
  delta review from `d2fcbc77`. Returned `C15`. The findings are in
  `.reviews/0150-the-context-the-kit-takes-at-start-up/review-2026-12-11T122621Z-openai-gpt-6.2-sol.md`. The suite
  passed with 37 skips. Did not verify live harness-telemetry.
- 2026-12-11T12:28:57Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at `4d2d716a` for
  merging as a delta review from `d2fcbc77`. Verified every finding of the merged review of `d2fcbc77`. Returned `C15`
  and `C16`. The findings are in
  `.reviews/0150-the-context-the-kit-takes-at-start-up/review-2026-12-11T122823Z-anthropic-claude-fable-5-2.md`. Did not
  verify a real `harness-usage`, which is not installed here, the form of the times it prints, what each harness sends
  to the model at the start of a session, or the 37 tests that need Docker
- 2026-12-11T12:29:08Z [Codex, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `4d2d716a` for merging as a
  delta review from `d2fcbc77`. Returned `C12`. The findings are in
  `.reviews/0150-the-context-the-kit-takes-at-start-up/review-2026-12-11T122900Z-openai-gpt-6.2-sol.md`. The suite
  passed with 37 skips. Could not verify live harness-usage or the tests that require Docker.
- 2026-12-11T12:29:12Z [Antigravity CLI, google/gemini-4-neon-high] as the reviewer, reviewed the unit at `4d2d716a` for
  merging as a delta review from `d2fcbc77`. Returned no findings. The findings are in
  `.reviews/0150-the-context-the-kit-takes-at-start-up/review-2026-12-11T122857Z-google-gemini-4-neon-high.md`. Did not
  verify against a real harness-usage installation, which is not installed here, or the 37 Docker-dependent tests
  skipped by npm test in the sandbox
- 2026-12-11T12:31:24Z [Junie, google/gemini-4-neon] as the reviewer, reviewed the unit at `4d2d716a` for merging as a
  delta review from `d2fcbc77`. Returned `C15`. The findings are in
  `.reviews/0150-the-context-the-kit-takes-at-start-up/review-2026-12-11T123056Z-google-gemini-4-neon.md`. Did not
  verify a real `harness-usage` binary (not installed in this environment), what each harness sends to the model at
  start-up, or the 37 Docker-dependent tests skipped in the sandbox
- 2026-12-11T12:32:01Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `4d2d716a` into one. Returned `C12`, `C15` and `C16`. Blocking findings: `C12`. The merged review is
  `.reviews/0150-the-context-the-kit-takes-at-start-up/merged-2026-12-11T123201Z-anthropic-claude-sonnet-5-5.md`, of the
  source reviews `review-2026-12-11T122621Z-openai-gpt-6.2-sol.md`,
  `review-2026-12-11T122823Z-anthropic-claude-fable-5-2.md`, `review-2026-12-11T122900Z-openai-gpt-6.2-sol.md`,
  `review-2026-12-11T122857Z-google-gemini-4-neon-high.md` and `review-2026-12-11T123056Z-google-gemini-4-neon.md`. No
  source review was left out
- 2026-12-11T12:41:24Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, recorded in `spec.md`, on `C12` of the
  merged review of `4d2d716a`, a decision that the times of the document are those `harness-usage` prints, whole seconds
  or with milliseconds, as the installed `harness-usage` printed them on the host, and that a time with more than 15
  digits after the seconds is outside the supported usage, accepted as a limitation. The status stays `in-progress`
- 2026-12-11T12:41:24Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, proposed to decline `C12`: it fails
  only for a time with more than 15 digits after the seconds, which `spec.md` records as outside the supported usage,
  and the installed `harness-usage` prints whole seconds or milliseconds. Verified on `5b81674b` on the host: `npm test`
  passed 2907 of 2911 tests with none failing and 4 skipped, and
  `node startup-context.mjs v9.1.0 --since 2026-12-01T00:00:00Z` against the installed `harness-usage` exited 0, showed
  Claude Code under `claude` and Antigravity CLI under `agy` with its mark, and gave `spec-reviewer` figures
- 2026-12-11T12:41:25Z [human] decided the proposed decline of `C12`: declined
- 2026-12-11T14:02:22Z [human] set the unit to implemented by force on
  `feature-0150-the-context-the-kit-takes-at-start-up`, without the checks of the review. The status is `implemented`
