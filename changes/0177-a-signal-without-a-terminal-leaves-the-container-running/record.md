---
kind: bug
status: implemented
timestamp: 2026-12-14T22:05:54Z
---

# 0177 A signal without a terminal leaves the container running

## Log

- 2026-12-14T22:06:05Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, wrote `spec.md` on the human's
  request, from the report of a session that builds `agentrite-variants`. Reproduced it for each of the three signals
  with the real sandbox, in a throwaway project with a stand-in for the harness, and tried the fix there. The fix
  differs from the reported one in that it does not depend on whether there is a terminal. Confirmed in the container
  that npm holds the `SIGINT`, which the report had inferred. Not established: what happens when the window of a
  terminal is closed. Not tried: a real model, macOS, and a project with `--sandbox-only`. The fix is a few lines of the
  wrapper with a test and a passage of `SANDBOX.md`, and needs no `plan.md`. Open for the human: the three items of
  "Beyond the request". The spec holds 1412 words. The status is `draft`
- 2026-12-14T22:58:13Z [human] decided that BTR1, the same fix for `--in-place` and `--workdir`, goes into the unit, and
  that BTR2 and BTR3 stay out
- 2026-12-14T22:58:13Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, took BTR1 into the requirements as R8,
  on the human's decision, and tried the fix with `--in-place` in the real sandbox, for the three signals, Ctrl-C at a
  terminal and the exit status. `--workdir`, which takes the same path in the wrapper, was not tried apart. A signal to
  the wrapper's process alone left the container of such a run behind before the fix, so the wrapper that now stays
  takes away nothing that worked, and the spec holds it as a limitation. With both ways to run, the name of the
  container, the tests and two sections of `SANDBOX.md`, the fix is now more than a couple of steps and needs a
  `plan.md`, other than the entry above says. The spec holds 1624 words. The status stays `draft`
- 2026-12-14T23:05:04Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` in full
  at `e3d6814d66e2fc1572843de13cf64a41be462046`. Checked signal handling in isolated Compose runs. Could not
  independently verify the external `agentrite-variants` report or the full sandbox trials with the orchestrator and
  harness, startup and second-signal timing and commit recovery. Findings F1, F2, F3 and F4 are in
  .reviews/0177-a-signal-without-a-terminal-leaves-the-container-running/spec-review-2026-12-14T230436Z-gpt-6.3-astra.md
- 2026-12-14T23:11:21Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, settled the findings of the spec
  review, on the human's request to process them. F1: confirmed in the real sandbox and fixed. A run that a script
  started in the background left its container running after `SIGINT` with the fix as it was. The fix now goes by the
  status of `docker compose run`, and R1 and R6 name such a start. Tried in the real sandbox with the orchestrator, for
  the three signals, started directly and in the background, with `--in-place`, with `nohup`, and for Ctrl-C, `SIGHUP`
  and Docker's detach keys at a terminal. The trials with a command that ignores `SIGTERM` and with a signal during the
  start were made with the earlier form of the fix and not repeated: `docker compose run` gave 130 in them, so the stop
  is the same. F2: fixed, R3 no longer names R2. F3: the limitation now says that BTR2 speaks of a unit run. The item
  itself stays as it was written. F4: fixed, R2 names `sandbox/<branch>`. No finding needs a decision of the human
  beyond the approval. The spec holds 1797 words. The status stays `draft`
- 2026-12-14T23:24:33Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `073a163c3ff917c11bfa1792287b4ee08e249a28` as a delta from `e3d6814d66e2fc1572843de13cf64a41be462046`. No findings.
  Checked the revised stop rule in isolated Compose runs. Could not independently verify the full sandbox trials with
  the orchestrator and commit recovery. Review in
  .reviews/0177-a-signal-without-a-terminal-leaves-the-container-running/spec-review-2026-12-14T232413Z-gpt-6.3-astra.md
- 2026-12-14T23:25:26Z [human] approved the spec. The status is `approved`
- 2026-12-14T23:33:45Z [Claude Code, anthropic/claude-opus-5-5] as the planner, wrote `plan.md`. Tried the approach in a
  copy of the tree at `bbf4f547`, with a stand-in for Docker: the signal cases of R6, and the same for `--workdir`,
  failed before the fix and passed with it, and the whole suite passed with the assertions on the runs in place updated.
  Not tried: a real Docker, which the sandbox lacks. The status stays `approved`
- 2026-12-14T23:37:30Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work. The status is
  `in-progress`
- 2026-12-14T23:46:13Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, built the plan. Regression run:
  with the tests of `b55b90b2` and the wrapper of its parent, which behaves as before the fix, `npm test` reported 222
  failures: 16 in `tests/sandbox-unit-run.test.mjs`, which are the 12 signal cases of a unit run, `--in-place` and
  `--workdir`, the three tests of R2 and the test of the two names, and 206 in the three files whose assertions on runs
  in place got the name. The tests of no stop call and of the exit status 7 passed there, as they pin behavior that
  stays. On `90931cfe`, `npm test` passes with 3214 tests and 38 skipped, `bash -n container/sandbox.sh` and
  `npm run check-changes` pass, and `grep` finds neither old name. Not tried: a real Docker, which this sandbox lacks.
  The status stays `in-progress`
- 2026-12-14T23:51:24Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `cd28360d58181cc8fb3b62c601c11653ee5deaed` for merging as a full review. Returned `S1`, `S2`, `S3`, `C1`, `C2` and
  `C3`. The findings are in
  `.reviews/0177-a-signal-without-a-terminal-leaves-the-container-running/review-2026-12-14T235024Z-openai-gpt-6.2-sol.md`.
  Did not verify real Docker shutdown, terminal behavior or the forced-stop timeout.
- 2026-12-14T23:51:31Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at `cd28360d` for merging as
  a full review. Returned `S1`, `S2`, `C1`, `C2` and `C3`. The findings are in
  `.reviews/0177-a-signal-without-a-terminal-leaves-the-container-running/`, file
  `review-2026-12-14T235033Z-openai-gpt-6.3-astra.md`. Reproduced the 222 failures at `b55b90b2`. Could not repeat the
  external report, the planner’s trial or live Docker and harness trials.
- 2026-12-14T23:52:13Z [Codex, openai/gpt-6] as the reviewer, reviewed the unit at
  `cd28360d58181cc8fb3b62c601c11653ee5deaed` for merging in full. Returned `S1`, `S2`, `S3`, `P1`, `C1`, `C2` and `C3`.
  The findings are in
  `.reviews/0177-a-signal-without-a-terminal-leaves-the-container-running/review-2026-12-14T235203Z-openai-gpt-6.md`.
  The full suite reported 3214 passing tests and 38 skips. The change check passed. Did not verify real Docker or macOS
  behavior
- 2026-12-14T23:52:53Z [Junie, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `cd28360d58181cc8fb3b62c601c11653ee5deaed` for merging in full. Returned `S1`, `S2`, `P1` and `C1`. The findings are
  in
  `.reviews/0177-a-signal-without-a-terminal-leaves-the-container-running/review-2026-12-14T235223Z-openai-gpt-6.2-sol.md`.
  Could not independently verify real Docker signal delivery, terminal behavior or the 30-second kill.
- 2026-12-14T23:53:36Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `cd28360d` into one. Returned `S1`, `S2`, `S3`, `S4`, `P1`, `C1`, `C2`, `C3`, `C4` and `C5`. Blocking findings:
  `S1`, `S2`, `S3`, `S4`, `C1`, `C2`. The merged review is
  `.reviews/0177-a-signal-without-a-terminal-leaves-the-container-running/merged-2026-12-14T235336Z-anthropic-claude-sonnet-5-5.md`,
  of the source reviews `review-2026-12-14T235024Z-openai-gpt-6.2-sol.md`,
  `review-2026-12-14T235033Z-openai-gpt-6.3-astra.md`, `review-2026-12-14T235203Z-openai-gpt-6.md` and
  `review-2026-12-14T235223Z-openai-gpt-6.2-sol.md`. None was left out
- 2026-12-15T00:00:01Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, `S1` accepted by the definition of
  the orchestrator. Fixed: `export_secrets` now comes before the `trap`, so a signal before that ends the wrapper and
  nothing is started. A window stays that bash cannot close: a signal between the `trap` and the start of
  `docker compose run` is lost, and so is a `SIGINT` that reaches a wrapper started with it ignored before Compose takes
  it. The tests send the signal as the wrapper comes to `export_secrets`, not inside that window
- 2026-12-15T00:00:01Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, `S2` accepted by the definition of
  the orchestrator. Fixed: the stop is `docker stop --signal SIGTERM -t 30`. `--signal` needs Docker 23.0 or later. Not
  tried with a real Docker
- 2026-12-15T00:00:01Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, `S3` accepted by the definition of
  the orchestrator. Fixed in the header of `container/sandbox.sh`, which now says that a run detached from goes on
  without the wrapper
- 2026-12-15T00:00:01Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, `S4` accepted by the definition of
  the orchestrator. Fixed: both passages of `SANDBOX.md` give `SIGTERM` and the 30 seconds for a container that still
  runs after the signal
- 2026-12-15T00:00:01Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, `P1` accepted by the definition of
  the orchestrator. Fixed: the tasks of `plan.md` now give the tests as they are
- 2026-12-15T00:00:01Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, `C1` accepted by the definition of
  the orchestrator. Fixed: the test context is `testContext`
- 2026-12-15T00:00:01Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, `C2` accepted by the definition of
  the orchestrator. Fixed: a case for the three ways to run has the stand-in give 143 for `SIGTERM`. With 143 taken out
  of the wrapper, those three tests failed
- 2026-12-15T00:00:01Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, `C3` accepted by the definition of
  the orchestrator. Fixed: the wait has a deadline of 30 seconds and fails on an exit by status or signal
- 2026-12-15T00:00:02Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, `C4` accepted by the definition of
  the orchestrator. Fixed: the state of the container is read when the wrapper's process exits, and the stop takes 300
  ms. With the stop started in the background, 18 tests failed
- 2026-12-15T00:00:02Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, `C5` accepted by the definition of
  the orchestrator. Fixed: the loop waits with `node` in place of a fractional `read -t`. Not run on Bash 3.2
- 2026-12-15T00:00:02Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, regression run of the findings: at
  `443f8962`, with the new tests and the wrapper of `cd28360d`, `tests/sandbox-unit-run.test.mjs` failed in 24 tests,
  the 15 stop cases and the 9 of a signal before the run. On `57001c8c`, `npm test` passes with 3226 tests and 38
  skipped, and `bash -n container/sandbox.sh` and `npm run check-changes` pass. The status stays `in-progress`
- 2026-12-15T00:04:26Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `ee8888000e4ecc995c3b6ebc9f0d3077ddc1cbad` for merging as a delta review from
  `cd28360d58181cc8fb3b62c601c11653ee5deaed`. Returned `S1`, `S5` and `C6`. The findings are in
  `.reviews/0177-a-signal-without-a-terminal-leaves-the-container-running/review-2026-12-15T000242Z-openai-gpt-6.2-sol.md`.
  Did not verify real Docker shutdown, terminal behavior, the forced-stop timeout or Bash 3.2.
- 2026-12-15T00:04:28Z [Codex, openai/gpt-6] as the reviewer, reviewed the unit at
  `ee8888000e4ecc995c3b6ebc9f0d3077ddc1cbad` for merging as a delta review from
  `cd28360d58181cc8fb3b62c601c11653ee5deaed`. Returned `S1`, `S5` and `P2`. The findings are in
  `.reviews/0177-a-signal-without-a-terminal-leaves-the-container-running/review-2026-12-15T000420Z-openai-gpt-6.md`.
  The full suite reported 3226 passing tests and 38 skips. The change check passed. Did not verify live Docker or macOS
  behavior
- 2026-12-15T00:04:31Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at `ee888800` for merging as
  a delta review from `cd28360d`. Returned `S1` and `S5`. The findings are in
  `.reviews/0177-a-signal-without-a-terminal-leaves-the-container-running/`, file
  `review-2026-12-15T000348Z-openai-gpt-6.3-astra.md`. Reproduced the 24 failures at `443f8962`. Could not verify live
  Docker or macOS with Bash 3.2.
- 2026-12-15T00:05:50Z [Junie, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `ee8888000e4ecc995c3b6ebc9f0d3077ddc1cbad` for merging as a delta review from
  `cd28360d58181cc8fb3b62c601c11653ee5deaed`. Returned `S1` and `S5`. The findings are in
  `.reviews/0177-a-signal-without-a-terminal-leaves-the-container-running/review-2026-12-15T000530Z-openai-gpt-6.2-sol.md`.
  Did not verify live Docker shutdown, terminal behavior, the 30-second kill or macOS Bash 3.2.
- 2026-12-15T00:06:23Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `ee888800` into one. Returned `S1`, `S5`, `P2` and `C6`. Blocking findings: `S1`, `S5`, `C6`. The merged review is
  `.reviews/0177-a-signal-without-a-terminal-leaves-the-container-running/merged-2026-12-15T000623Z-anthropic-claude-sonnet-5-5.md`,
  of the source reviews `review-2026-12-15T000242Z-openai-gpt-6.2-sol.md`,
  `review-2026-12-15T000348Z-openai-gpt-6.3-astra.md`, `review-2026-12-15T000420Z-openai-gpt-6.md` and
  `review-2026-12-15T000530Z-openai-gpt-6.2-sol.md`. None was left out
- 2026-12-15T00:13:03Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, proposed to decline `S1`: what is
  left of it cannot be fixed in bash. A trapped signal that arrives between the last command boundary and the fork of
  `docker compose run` is lost wherever the trap stands, and a signal that was ignored when the wrapper started cannot
  be trapped or noticed. Closing it takes another way of starting the run, which the spec does not cover. The comment of
  `container/sandbox.sh` that claimed more is corrected. The other way is a limitation in the spec that names this
  timing, which only the human can approve. This takes the place of the entry that accepted `S1` as far as what is left
  of it goes
- 2026-12-15T00:13:04Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, `S5` accepted by the definition of
  the orchestrator. Fixed: the wrapper gives `--signal SIGTERM` only where `docker stop --help` names it, and otherwise
  stops with `docker stop -t 30`, so the container is stopped with a Docker before 23.0 too. Such a Docker sends the
  stop signal that the image or the compose file names, which `SANDBOX.md` now says. Not tried with a real older Docker
- 2026-12-15T00:13:04Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, `P2` accepted by the definition of
  the orchestrator. Fixed: `plan.md` lists the move of `export_secrets` with the fix
- 2026-12-15T00:13:04Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, `C6` accepted by the definition of
  the orchestrator. Fixed: the field is `titleQualifier`
- 2026-12-15T00:13:04Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, regression run of `S5`: at
  `417d95dc`, with the new test and the wrapper before the fix, `tests/sandbox-unit-run.test.mjs` failed in that test
  alone. On `6e52b689`, `npm test` passes with 3227 tests and 38 skipped, and `bash -n container/sandbox.sh` and
  `npm run check-changes` pass. No review has seen the changes made for `S5`, `P2`, `C6` and the comment of `S1`. The
  status stays `in-progress`
- 2026-12-15T00:14:48Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, corrects the entry above on the
  regression run of `S5`: `npm test` did not pass on `6e52b689`, which lacked the changed expectation of the stop's
  options in `tests/sandbox-unit-run.test.mjs`; the run it reports was of the working tree, which held that change. The
  change is committed in `44978348`, and on that commit, with a clean tree, `npm test` passes with 3227 tests and 38
  skipped, and `bash -n container/sandbox.sh` and `npm run check-changes` pass
- 2026-12-15T00:22:34Z [human] decided the proposed decline of `S1`: declined
- 2026-12-15T00:22:35Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, corrected `spec.md` by the human's
  decision on `S1` of the merged review of `ee888800`: the two moments at which a signal is still lost are a limitation
  among the decisions. This changes no behavior. The spec holds 1942 words. The status stays `in-progress`
- 2026-12-15T00:24:47Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, resumed after the human's decision
  that `S1` is declined, and changed no code. The comment of `container/sandbox.sh` names the two moments that the
  limitation in `spec.md` names. On `eaa15adb`, with a clean tree, `npm test` passes with 3227 tests and 38 skipped, and
  `bash -n container/sandbox.sh` and `npm run check-changes` pass. The status stays `in-progress`
- 2026-12-15T00:29:12Z [Codex, openai/gpt-6] as the reviewer, reviewed the unit at
  `0b9175caab558cc5e4a5676eaf789183256da760` for merging as a delta review from
  `ee8888000e4ecc995c3b6ebc9f0d3077ddc1cbad`. Returned `S5`, `S6`, `S7` and `P3`. The findings are in
  `.reviews/0177-a-signal-without-a-terminal-leaves-the-container-running/review-2026-12-15T002905Z-openai-gpt-6.md`.
  The full suite reported 3227 passing tests and 38 skips. The change check passed. Did not verify live Docker or macOS
  behavior
- 2026-12-15T00:29:15Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at `0b9175ca` for merging as
  a delta review from `ee888800`. Returned `S5` and `S6`. The findings are in
  `.reviews/0177-a-signal-without-a-terminal-leaves-the-container-running/`, file
  `review-2026-12-15T002729Z-openai-gpt-6.3-astra.md`. Reproduced the regression at `417d95dc`. Could not verify live
  Docker signal delivery, the 30-second timeout, terminal behavior or real-container recovery.
- 2026-12-15T00:29:19Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `0b9175caab558cc5e4a5676eaf789183256da760` for merging as a delta review from
  `ee8888000e4ecc995c3b6ebc9f0d3077ddc1cbad`. Returned `S5` and `S6`. The findings are in
  `.reviews/0177-a-signal-without-a-terminal-leaves-the-container-running/review-2026-12-15T002651Z-openai-gpt-6.2-sol.md`.
  Did not verify live Docker signal delivery, actual pre-23 behavior, terminal behavior or the forced-stop timeout.
- 2026-12-15T00:29:52Z [Junie, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `0b9175caab558cc5e4a5676eaf789183256da760` for merging as a delta review from
  `ee8888000e4ecc995c3b6ebc9f0d3077ddc1cbad`. Returned `S5` and `S6`. The findings are in
  `.reviews/0177-a-signal-without-a-terminal-leaves-the-container-running/review-2026-12-15T002931Z-openai-gpt-6.2-sol.md`.
  Did not verify live Docker shutdown, terminal behavior, the 30-second kill, legacy Docker behavior or macOS Bash 3.2.
- 2026-12-15T00:30:24Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `0b9175ca` into one. Returned `S5`, `S6`, `S7` and `P3`. Blocking findings: `S5`, `S6`. The merged review is
  `.reviews/0177-a-signal-without-a-terminal-leaves-the-container-running/merged-2026-12-15T003024Z-anthropic-claude-sonnet-5-5.md`,
  of the source reviews `review-2026-12-15T002651Z-openai-gpt-6.2-sol.md`,
  `review-2026-12-15T002729Z-openai-gpt-6.3-astra.md`, `review-2026-12-15T002905Z-openai-gpt-6.md` and
  `review-2026-12-15T002931Z-openai-gpt-6.2-sol.md`. None was left out
- 2026-12-15T00:43:26Z [human] decided, on `S5` and `S6` of the merged review of `0b9175ca`, that the stop always sends
  `SIGTERM`, that Docker 23.0 is the least version the host needs, and that the wrapper does not check it
- 2026-12-15T00:43:26Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, corrected `spec.md` by the human's
  decision on `S5` and `S6`: a decision says that the stop names `SIGTERM` and needs Docker 23.0, which the wrapper does
  not check, and R7 asks `SANDBOX.md` to name that version. The fallback for an older Docker is no longer wanted.
  Settled `S7` too: the limitation on the two moments no longer says that `SIGTERM` ends such a run at the first of
  them. `P3` is left to the implementer. The spec holds 2097 words. The status stays `in-progress`
- 2026-12-15T00:48:38Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, `S5` fixed by the human's
  decision: the wrapper stops with `docker stop --signal SIGTERM -t 30` alone, the fallback for an older Docker is gone,
  and `SANDBOX.md` names Docker 23.0 under what a run needs. An entry of "When something goes wrong" says what a reader
  does with an older one. Not tried with a real Docker
- 2026-12-15T00:48:38Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, `S6` fixed by the human's
  decision: with the fallback gone, `SANDBOX.md` gives `SIGTERM` for all three ways to run and names no other signal
- 2026-12-15T00:48:38Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, `P3` accepted by the definition of
  the orchestrator. Fixed: `plan.md` now excepts a `SIGINT` that was ignored when the wrapper started
- 2026-12-15T00:48:38Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, regression run of `S5`: at
  `d81b0745`, with the changed tests and the wrapper that still had the fallback, `tests/sandbox-unit-run.test.mjs`
  failed in 16 tests, the 15 stop cases and that of a Docker that refuses the stop. On `ec038935`, with a clean tree,
  `npm test` passes with 3227 tests and 38 skipped, and `bash -n container/sandbox.sh` and `npm run check-changes` pass.
  No review has seen these changes. The status stays `in-progress`
- 2026-12-15T00:52:51Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at `d0eda91c` for merging as
  a delta review from `0b9175ca`. Returned `P4` and `C7`. The findings are in
  `.reviews/0177-a-signal-without-a-terminal-leaves-the-container-running/`, file
  `review-2026-12-15T005149Z-openai-gpt-6.3-astra.md`. Reproduced the 16 failures at `d81b0745`. Could not verify live
  Docker signal delivery, the 30-second timeout or real-container recovery.
- 2026-12-15T00:53:05Z [Codex, openai/gpt-6] as the reviewer, reviewed the unit at
  `d0eda91c85513b55a7092c94912c2b0da200ad65` for merging as a delta review from
  `0b9175caab558cc5e4a5676eaf789183256da760`. Returned `S8` and `P4`. The findings are in
  `.reviews/0177-a-signal-without-a-terminal-leaves-the-container-running/review-2026-12-15T005256Z-openai-gpt-6.md`.
  The full suite reported 3227 passing tests and 38 skips. The change check passed. Did not verify live Docker or macOS
  behavior
- 2026-12-15T00:53:09Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `d0eda91c85513b55a7092c94912c2b0da200ad65` for merging as a delta review from
  `0b9175caab558cc5e4a5676eaf789183256da760`. Returned `S8` and `P4`. The findings are in
  `.reviews/0177-a-signal-without-a-terminal-leaves-the-container-running/review-2026-12-15T005011Z-openai-gpt-6.2-sol.md`.
  Did not verify live Docker signal delivery, the forced-stop timeout, terminal behavior or real-container recovery.
- 2026-12-15T00:54:19Z [Junie, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `d0eda91c85513b55a7092c94912c2b0da200ad65` for merging as a delta review from
  `0b9175caab558cc5e4a5676eaf789183256da760`. Returned `S8` and `P4`. The findings are in
  `.reviews/0177-a-signal-without-a-terminal-leaves-the-container-running/review-2026-12-15T005401Z-openai-gpt-6.2-sol.md`.
  Did not verify live Docker signal delivery, the 30-second kill, terminal behavior or macOS Bash 3.2.
- 2026-12-15T00:54:45Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `d0eda91c` into one. Returned `S8`, `P4` and `C7`. Blocking findings: none. The merged review is
  `.reviews/0177-a-signal-without-a-terminal-leaves-the-container-running/merged-2026-12-15T005445Z-anthropic-claude-sonnet-5-5.md`,
  of the source reviews `review-2026-12-15T005011Z-openai-gpt-6.2-sol.md`,
  `review-2026-12-15T005149Z-openai-gpt-6.3-astra.md`, `review-2026-12-15T005256Z-openai-gpt-6.md` and
  `review-2026-12-15T005401Z-openai-gpt-6.2-sol.md`. None was left out
- 2026-12-15T01:31:46Z [human] set the unit to implemented, on the review at `d0eda91c`. The status is `implemented`

## Amendments
