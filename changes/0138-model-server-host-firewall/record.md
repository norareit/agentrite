---
kind: feature
status: implemented
timestamp: 2026-12-07T16:45:12Z
---

# 0138 Make it clear that a local model server needs the host's firewall opened to Docker's networks

## Log

- 2026-12-07T16:45:40Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, wrote the spec, and left the status at
  `draft` for the human to approve
- 2026-12-08T11:00:36Z [human] approved the spec. The status is `approved`
- 2026-12-08T11:13:44Z [Claude Code, anthropic/claude-opus-5-5] as the planner, wrote the plan
- 2026-12-08T11:14:49Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work. The status is
  `in-progress`
- 2026-12-08T11:21:06Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, chose 3 seconds as the timeout of
  the check of the local model server: a failed check adds at most that to a start, and a server on the host answers a
  connection well within it
- 2026-12-08T11:21:06Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, built the plan. `npm test` on
  `39eb044f` reported 2630 tests, 2593 passing, none failing and 37 skipped, and `bash -n container/entrypoint.sh`
  passed. This host has no Docker, so the tests that need it did not run, and no sandbox was started with the changed
  entrypoint. Run on this host outside the tests, `check_model_server` gave the refused warning for `127.0.0.1:1` and,
  after 3 seconds, the timed-out warning for `10.255.255.1:11434`, each naming the subnet of its network
- 2026-12-08T11:26:36Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `2c44aead` for merging as a
  full review. Returned `S1`, `S2`, `P1`, `P2` and `C1`. The findings are in
  `.reviews/0138-model-server-host-firewall/review-2026-12-08T112608Z-openai-gpt-6.2-sol.md`. Docker was unavailable, so
  Docker-dependent tests and an actual sandbox startup could not be verified.
- 2026-12-08T11:29:49Z [Junie, google/gemini-4-neon] as the reviewer, reviewed the unit at `2c44aead` for merging as a
  full review. Returned `C1` and `C2`. The findings are in
  `.reviews/0138-model-server-host-firewall/review-2026-12-08T112920Z-google-gemini-4-neon.md`. Did not verify the
  Docker-dependent tests or starting a sandbox built from the changed entrypoint on a host with Docker and a host
  firewall
- 2026-12-08T11:55:26Z [Junie, google/gemini-4-neon] as the reviewer, reviewed the unit at `a28d67fb` for merging as a
  full review. Returned `S1`, `C1` and `C2`. The findings are in
  `.reviews/0138-model-server-host-firewall/review-2026-12-08T115451Z-google-gemini-4-neon.md`. Did not verify
  Docker-dependent tests or starting a sandbox built from the changed entrypoint on a host with Docker and a host
  firewall
- 2026-12-08T11:56:28Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `a28d67fb` into one. Returned `S1`, `S2`, `S3`, `P1`, `P2`, `C1` and `C2`. Blocking findings: `S1`, `S2`, `S3`,
  `C1`. The merged review is
  `.reviews/0138-model-server-host-firewall/merged-2026-12-08T115627Z-anthropic-claude-sonnet-5-5.md`, of the source
  reviews `review-2026-12-08T112608Z-openai-gpt-6.2-sol.md`, `review-2026-12-08T112920Z-google-gemini-4-neon.md` and
  `review-2026-12-08T115451Z-google-gemini-4-neon.md`. None was left out
- 2026-12-08T11:56:58Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, added tasks 10 to 14 to the plan,
  for the findings of the merged review of `a28d67fb`, the test of a failing `ip` among them
- 2026-12-08T11:58:37Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, fixed `S1`, accepted by the
  definition of the orchestrator: in both places of `SANDBOX.md` the condition on the LAN stands directly before the
  `ufw` rule for `172.16.0.0/12`, and the rule by subnet is given for the other cases
- 2026-12-08T11:58:37Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, fixed `S2`, accepted by the
  definition of the orchestrator: the troubleshooting entry gives the causes of both warnings as likely ones
- 2026-12-08T11:58:37Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, fixed `S3`, accepted by the
  definition of the orchestrator: "The host's firewall" no longer describes the hang or its cause
- 2026-12-08T11:58:37Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, fixed `P1`, accepted by the
  definition of the orchestrator: `SANDBOX.md` names the `/20` ranges of `192.168.0.0/16`
- 2026-12-08T11:58:37Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, answered `P2`, accepted by the
  definition of the orchestrator: the entry that began the work was committed in `ee606c3b` without the change of the
  frontmatter, which stayed `approved` in the commits until `789c69aa` set it to `in-progress`. No commit is rewritten
- 2026-12-08T11:58:37Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, fixed `C1`, accepted by the
  definition of the orchestrator: the variable of the `awk` program in `sandbox_subnet` is `field`
- 2026-12-08T11:58:37Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, fixed `C2`, accepted by the
  definition of the orchestrator: both calls of `ip` discard standard error. The new test failed on `3e76f8c4`, with 15
  tests of its file passing and 1 failing on the `ip: failed` line before the warning, and passes on `9eb511d0`
- 2026-12-08T11:58:37Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, ran the suites on `7c0492a2`:
  `npm test` reported 2631 tests, 2594 passing, none failing and 37 skipped, and `bash -n container/entrypoint.sh`
  passed. This host has no Docker, so the tests that need it did not run
- 2026-12-08T12:02:15Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `53b42b9f` for merging as a
  delta review from `a28d67fb`. Returned no findings. The findings file is
  `.reviews/0138-model-server-host-firewall/review-2026-12-08T120154Z-openai-gpt-6.2-sol.md`. Docker was unavailable, so
  Docker-dependent tests and a live sandbox startup with the host firewall in place could not be verified.
- 2026-12-08T12:05:10Z [Junie, google/gemini-4-neon] as the reviewer, reviewed the unit at `53b42b9f` for merging as a
  delta review from `a28d67fb`. Returned no findings. The review is in
  `.reviews/0138-model-server-host-firewall/review-2026-12-08T120403Z-google-gemini-4-neon.md`. Did not verify
  Docker-dependent tests or starting a sandbox built from the changed entrypoint on a host with Docker and a host
  firewall
- 2026-12-08T12:05:44Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `53b42b9f` into one. Returned no findings: `S1`, `S2`, `S3`, `P1`, `P2`, `C1` and `C2` are corrected. Blocking
  findings: none. The merged review is
  `.reviews/0138-model-server-host-firewall/merged-2026-12-08T120544Z-anthropic-claude-sonnet-5-5.md`, of the source
  reviews `review-2026-12-08T120154Z-openai-gpt-6.2-sol.md` and `review-2026-12-08T120403Z-google-gemini-4-neon.md`.
  None was left out
- 2026-12-08T12:11:21Z [human] set the unit to implemented, on the review at `53b42b9f`. The status is `implemented`

## Amendments
