---
kind: feature
status: implemented
timestamp: 2026-12-15T17:39:33Z
---

# 0181 A run keeps its sessions to itself

## The harnesses' files

R6's evidence, taken by the planner on 2026-12-16 in a run of this repository's sandbox, by the names, kinds and
key names of the files in the agent's home and none of their values. The versions are Claude Code 2.1.348, Codex
0.177.4, OpenCode 2.4.5, Junie 26.12.1 (4289.3), Antigravity CLI 1.5.31 and Copilot CLI 1.0.125. No login was made,
refreshed or resumed, so that no token of the human's was rotated.

| Harness         | Shared, by R2's kinds                                                                                                                                                                                                 | A run's own                                                                                                                                                                                                       | Login shared without the sessions                                                                                                                                                       |
|-----------------|-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Claude Code     | login `~/.claude/.credentials.json`; settings `~/.claude/settings.json`, `plugins/`, `skills/`; cache `~/.claude/cache/`                                                                                              | `~/.claude/projects/`, `sessions/`, `session-env/`, `file-history/`, `backups/`, `shell-snapshots/`, `history.jsonl`, `rm-guard/`, `.last-cleanup`; `~/.cache/claude-cli-nodejs/`                                 | Yes, the login is a file of its own. `~/.claude.json` is of both kinds: its `oauthAccount`, `hasCompletedOnboarding` and flags beside `projects["/work"]`, which holds the last run's `lastSessionId`, cost, token counts and `exampleFiles`, and every run is `/work` |
| Codex           | login `~/.codex/auth.json` with `auth.json.lock` and `auth.lock`; settings `config.toml` when there is one, `skills/`; cache `cache/`, `models_cache.json`, `installation_id`                                       | `sessions/`, `shell_snapshots/`, `tmp/`, `thread-writer-locks/`, `log/`, and the SQLite files `state_5`, `logs_2`, `memories_1`, `goals_1`, `queue_1`, `thread_history_1`, `turn_metadata_1`                      | Yes, `auth.json` holds the login alone                                                                                                                                                  |
| OpenCode        | settings `~/.config/opencode/` (`opencode.json`, the plugins' `package.json` and `node_modules`), the favorites of `~/.local/state/opencode/model.json`; cache `~/.cache/opencode/`, `~/.local/share/opentui/`      | in `~/.local/share/opencode/` `log/`, `snapshot/`, `tool-output/`, `shell/`, `repos/`; `~/.local/state/opencode/prompt-history.jsonl`, `service.json`, `locks/`, `pty/`                                           | No. `opencode.db` holds the login, in the tables `credential`, `account`, `account_state` and `control_account`, beside the sessions, in `session`, `session_v2`, `message`, `part`, `session_message`, `session_part` and others. `OPENCODE_DB` moves the whole file, and no setting moves the login alone. `auth.json` beside it is the old login, which a migration of the database imports once |
| Junie           | login `~/.junie/secure_credentials.json` with its key `secrets`, and the token from the host; settings `~/.junie/settings.json`; cache `versions/`                                                                     | `sessions/`, `history.jsonl`, `logs/`, `processes/`, `instances/`, `misc/`                                                                                                                                        | Yes, the login is a file of its own                                                                                                                                                     |
| Antigravity CLI | login `~/.gemini/antigravity-cli/antigravity-oauth-token`, and `~/.config/antigravity/credential-user-scope` in the home volume, by its name; settings `antigravity-cli/settings.json`, `~/.gemini/config/` (`config.json`, `mcp_config.json`); cache `antigravity-cli/bin/`, `builtin/`, `cache/`, `installation_id` | in `~/.gemini/antigravity-cli/` `conversations/`, `conversation_summaries.db`, `brain/`, `implicit/`, `history.jsonl`, `jetski_state.pbtxt`, `jetbox_summaries_proto.pb`, `log/`, `cli.log`, `crashes/`, `presence/`; `~/.gemini/config/projects/` | Yes, the login is in files of their own                                                                                                                                                 |
| Copilot CLI     | login: the token from the host, in no file; settings `~/.copilot/config.json` when there is one; cache `~/.cache/copilot/`                                                                                           | `~/.copilot/logs/`, and its sessions there once it has made any                                                                                                                                                   | Yes, the login comes from the host                                                                                                                                                      |
| The kit, shell  | the kit's files for the harnesses, as `claude-cleanup-period-<n>.json` and the bell's files; cache `~/.npm/`, `~/.cache/puppeteer/`                                                                                   | `~/.local/state/agentrite/.orchestrator-runs/`, the session trace, `~/.bash_history`                                                                                                                              | Has no login                                                                                                                                                                            |

## Log

- 2026-12-15T17:40:19Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, wrote `spec.md` on the human's
  request, by the rule the human chose: every run shares only the logins, settings and caches, and keeps everything else
  in a directory of its own under `logs/`, the home volume included. Listed read-only what the log directory and the
  home volume of `agentrite-variants` hold, and found that OpenCode keeps its login and its sessions in one database, so
  R6 has the planner establish each harness's files first and bring a harness that cannot be split to the human. Named
  the directory after the branch rather than the unit, as the clone is, so that it also serves runs that name no unit.
  Left at `draft` for the human
- 2026-12-15T18:12:27Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` fully
  at `5a6132e6ea80615398e0725cfb91518480d1b87f`. Findings F1 to F8 are in
  `.reviews/0181-a-run-keeps-its-sessions-to-itself/spec-review-2026-12-15T181137Z-openai-gpt-6.3-astra.md`. Could not
  confirm the Antigravity login and conversations or Copilot sessions in the example project. Checked file and table
  names, not credential or session contents, model reasoning, live login, refresh or session resume. Checked 0179 and
  0180 against their specs only.
- 2026-12-15T18:29:34Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, revised `spec.md` on the spec review,
  at 1664 words from 1398. F1 fixed: a branch's directory is under `logs/branches/`, so no branch is named as the
  directory of `--in-place` and `--workdir`. F2 fixed: the log directory keeps unit 0035's name after the project root,
  with the limitation that two Compose projects of one root share a branch's directory. F3 fixed: R2 keeps a run's own
  files in its directory alone. F4 fixed: R4 and R8 hold whether the clone was kept or removed, and `--resume` of the
  orchestrator is in R4, with the limitation that a branch made again of the same name finds the earlier one's sessions.
  F5 fixed: R9 keeps a project's shared settings over the update. F6 fixed: R6 states what `record.md` holds before a
  harness's part is built, not the planner's tasks. F7 fixed: the context says unit 0035 made the log directory for a
  tool on the host, the logins coming with the sessions, and a decision says such a tool reads each run's directory. F8
  fixed: the decision on `--in-place` and `--workdir` no longer says they share one tree, and records that two such runs
  read each other's sessions
- 2026-12-15T18:36:12Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, revised `spec.md` on the human's
  decisions: the log directory keeps its name after the project root, R9 stays, and the run directories are named after
  the branch, all as recommended. BTR1 is taken as R10, and a decision makes R10 temporary, for the human's own
  projects, with task 0182 to remove it once they have run on a release that holds this unit. BTR2 is left out
- 2026-12-15T18:38:05Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `f6e5d21b38c76ba8b3a320efb5f8050e3e60f3cf` as a delta from `5a6132e6ea80615398e0725cfb91518480d1b87f`. Findings F9 and
  F10 are in `.reviews/0181-a-run-keeps-its-sessions-to-itself/spec-review-2026-12-15T183724Z-openai-gpt-6.3-astra.md`.
  Could not verify each harness’s startup behavior after skipping the migration release.
- 2026-12-15T18:39:22Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, revised `spec.md` on the delta spec
  review. F9 fixed: R1 writes each `/` of a branch's name as `~`, which git takes in no branch's name, so no branch's
  directory is inside another's and removing one removes no other. F10 fixed: R4 gives the command as
  `npx agentrite orchestrate <unit> --resume`
- 2026-12-15T18:42:18Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `e6116ec73dc300f6214d361f2ce87d489d923e30` as a delta from `f6e5d21b38c76ba8b3a320efb5f8050e3e60f3cf`, with no
  findings. Saved the review in
  `.reviews/0181-a-run-keeps-its-sessions-to-itself/spec-review-2026-12-15T184149Z-openai-gpt-6.3-astra.md`.
- 2026-12-15T18:43:53Z [human] approved the spec. The status is `approved`
- 2026-12-16T11:24:48Z [Claude Code, anthropic/claude-opus-5-5] as the planner, established, by R6, which files of each
  harness are of R2's shared kinds and which are a run's own, in the section "The harnesses' files", and wrote no plan.
  Two harnesses keep one file of both kinds, and the plan depends on what the human chooses for each. OpenCode keeps its
  login and its sessions in one database, `opencode.db`, which no setting splits, so R6 needs the human's choice between
  a login of OpenCode per run and its sessions left shared with a warning at each start. Claude Code keeps its account
  and onboarding in `~/.claude.json` beside the last run's session id, cost, token counts and example file names, which
  R2 makes a run's own and the spec decides nothing on. The unit goes back to the specifier and the human
- 2026-12-16T12:10:10Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, revised `spec.md` on the human's
  decision to keep only variants apart, after a search of the kept sessions found no run reading earlier sessions to
  learn what was decided: R1, R2, R4, R7, R8 and R9 are now of a variant's run, under `variants/<branch>/` of the
  project's log directory, runs that are not variants keep the project's log directory and home volume, and R10 holds
  with no carrying over of logins, which leaves task 0182 nothing to remove. The spec has 1883 words, 9% more than the
  1725 of the version the human approved
- 2026-12-16T12:15:55Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, recorded in `spec.md`, by R6, the
  human's choice that Claude Code's `~/.claude.json` is shared with a variant whole, with the entry of `/work` that
  other runs wrote as a limitation. The spec has 1976 words
- 2026-12-16T12:34:25Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, recorded in `spec.md`, by R6, the
  human's choice that a variant's OpenCode database holds only the project's login, taken again at every start, and
  their permission for the planner to test with their own ChatGPT login whether a renewal in a variant ends the
  project's login. The spec has 2164 words
- 2026-12-16T12:59:07Z [Claude Code, anthropic/claude-opus-5-5] as the planner, tested, as the spec allows, with the
  human's ChatGPT login of OpenCode 2.4.5, whether a renewal in a variant ends the project's login. In scratch data
  directories under `/tmp`, OpenCode made an empty database itself, the rows of `credential` alone were copied into it
  from the project's `opencode.db` and marked expired, and a prompt renewed them, with a new refresh token. A second
  copy of the project's rows, with the refresh token the first had already used, then renewed as well, and the first
  copy's renewed token renewed again after that, so the reuse revoked nothing. A renewal in a variant leaves the
  project's login usable, at least for the minutes the test took. The project's database was only read, the scratch
  copies were removed, and the model calls themselves failed for the model chosen, after the renewals. OpenCode 2.4 also
  leaves a service, `opencode serve --service`, running after a run, with its state in
  `~/.local/state/opencode/service.json`, which is a run's own
- 2026-12-16T12:59:07Z [Claude Code, anthropic/claude-opus-5-5] as the planner, built three readings of the spec. Caches
  are not shared with a variant, since R2 allows it to see them and requires it of none, and copying them at each start
  costs more than filling them again. Settings, Claude Code's `~/.claude.json` among them, are copied into a variant at
  each start and never back, since R9 gives a variant the project's settings and nothing makes its changes the
  project's. OpenCode's login is never copied back from a variant, by the decision on OpenCode's login, so an OpenCode
  login made in a variant is replaced by the project's at its next start, where the project has one
- 2026-12-16T12:59:07Z [Claude Code, anthropic/claude-opus-5-5] as the planner, wrote `plan.md`. A variant's run mounts
  its directory under `variants/` at `/home/agent`, and a helper container of the image copies in the shared logins and
  settings that each harness's module lists, from the home volume and the log directory, before each start, and copies
  the changed logins back after it. OpenCode gets only the rows of its login's tables, in a database the kit makes from
  the project's definitions. The home volume leaves `compose.yml` for a `--volume` of the wrapper, so that a Compose
  older than 2.35.0 cannot mount it over a variant's home
- 2026-12-16T12:59:42Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work. The status is
  `in-progress`
- 2026-12-16T13:35:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, built the tasks of `plan.md`:
  `sandbox.shared` in each harness module and the lines `shared` of `start`, `container/variant-home.mjs`, the variant's
  home and the two copies in `container/sandbox.sh`, the home volume moved from `compose.yml` to a `--volume` of the
  wrapper, and the documents. The tests are in 98ab328f, before the code of 5b311713. `npm test` on 98ab328f reported
  3337 tests, 485 failures and 33 skipped, against 3300 tests, 0 failures and 39 skipped on 8509eee3, the commit before.
  5b311713 also changes two of those tests: the fake harness of `tests/agentrite-sandbox.test.mjs` gets `shared`, and
  the variant test of `tests/sandbox-dev.test.mjs` takes the copy-back as the last call to Docker
- 2026-12-16T13:35:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, departed from the plan as first
  written, and corrected it to match. The helper takes its roots as `home=`, `logs=` and `variant=` and the hashes as
  `state=` under the log directory, so that it has three mounts, and it mounts the home volume at `/home/agent`, so that
  Docker fills a new volume from the image. The tests of a variant's mounts are in `tests/sandbox-unit-run.test.mjs` and
  `tests/sandbox-only.test.mjs`, which have git projects, and `tests/entrypoint-home-owner.test.mjs` needed no change.
  The wrapper makes the mount point of everything under `/home/agent` in the variant's directory. `ORCHESTRATOR.md`
  changed too. A test that `container/Dockerfile` copies the helper was added
- 2026-12-16T13:35:01Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, chose where the plan leaves it
  open: a link inside a shared directory is copied as a link, the rows of OpenCode's login in a variant are replaced
  only when the project has some, so that a project without a login leaves the variant's, and the hash of a login file
  that the project no longer has is kept, so that an unchanged copy does not bring it back
- 2026-12-16T13:35:01Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, ran, on the tree committed as
  06837221, `npm test`: 3346 tests, 3306 passed, 0 failed, 40 skipped, those that need Docker among them; and
  `npm run check-changes`, which exited 0. Docker was not available. The new end-to-end test of
  `tests/sandbox-variant.test.mjs` passed once against a stand-in for `docker` written for the purpose, which runs
  containers as host processes and so shows nothing of the image, the mounts or Compose. Three older tests of that file
  that were tried against it failed there, on 8509eee3 as well. Not verified on Docker: the end-to-end test, the helper
  in the real image, and that `--volume` reuses the home volume that Compose made
- 2026-12-16T13:35:01Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, concerns, none verified against a
  harness. R3 is not met for one case: a new login made in OpenCode inside a variant stays in the variant, by the
  planner's reading of the decision on a renewed login, and `HARNESSES.md` says to log in from a run that is not a
  variant's. `~/.claude.json` is never copied back, so after a first login of Claude Code made in a variant, other runs
  may show the onboarding again. Of two runs that renew one login at once, the later copy wins. A variant's home starts
  without the files of `/etc/skel`, as `.bashrc`
- 2026-12-16T13:38:58Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `f5b3dbb82b5f4339fe8d8dc114cbb860217e2444` for merging as a full review. Returned `S1`, `S2` and `S3`. The findings
  are in `.reviews/0181-a-run-keeps-its-sessions-to-itself/review-2026-12-16T133832Z-openai-gpt-6.2-sol.md`. Both suites
  passed with 40 tests skipped. Could not verify the real Docker image, reuse of an existing volume, or live harness
  login and session resume
- 2026-12-16T13:40:24Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at
  `f5b3dbb82b5f4339fe8d8dc114cbb860217e2444` for merging as a full review. Returned `S1`, `S2`, `S3`, `S4`, `S5`, `P1`,
  `P2`, `C1`, `C2`, `C3` and `C4`. The findings are in
  `.reviews/0181-a-run-keeps-its-sessions-to-itself/review-2026-12-16T133907Z-openai-gpt-6.3-astra.md`. Ran `npm test`:
  3306 passed, 40 skipped, 0 failed. The change check passed. Could not verify the Docker runs, image, Compose volume
  reuse, macOS behavior or live harness login, renewal and resume. Did not repeat the historical or stand-in runs.
- 2026-12-16T13:47:38Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at
  `f5b3dbb82b5f4339fe8d8dc114cbb860217e2444` for merging, as a full review. Returned `S1` to `S7`, `C1` and `C2`, and no
  finding on plan fidelity. The findings are in
  `.reviews/0181-a-run-keeps-its-sessions-to-itself/review-2026-12-16T134738Z-anthropic-claude-fable-5-2.md`. Ran
  `npm test`, `npm run check-changes` and the suite of `98ab328f` in a copy outside the tree. Did not verify what needs
  Docker, the end-to-end test of R8 and Compose's mount of the home volume among it, the behavior on macOS, or the
  login, the renewal and the resume of any harness
- 2026-12-16T13:48:52Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `f5b3dbb82b5f4339fe8d8dc114cbb860217e2444` into one. Returned `S1` to `S8`, `P1`, `P2` and `C1` to `C5`. Blocking
  findings: `S1`, `S2`, `S3`, `S4`, `S5`, `P1`, `C1`, `C4`. The merged review is
  `.reviews/0181-a-run-keeps-its-sessions-to-itself/merged-2026-12-16T134852Z-anthropic-claude-sonnet-5-5.md`, of the
  source reviews `review-2026-12-16T133832Z-openai-gpt-6.2-sol.md`, `review-2026-12-16T133907Z-openai-gpt-6.3-astra.md`
  and `review-2026-12-16T134738Z-anthropic-claude-fable-5-2.md`. None was left out
- 2026-12-16T13:52:26Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted, by the definition of the
  orchestrator, `S1` to `S5`, `S7`, `P1`, `P2` and `C1` to `C5` of the merged review of f5b3dbb8, and added their tasks
  to `plan.md`
- 2026-12-16T13:52:26Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, proposed to decline `S6`: the
  stale write it names is fixed with `S4`. What is left, whether two variants that renew one login at once log one of
  them out, needs a login with each provider, which no run of this step has, and the finding does not show it
- 2026-12-16T13:52:27Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, proposed to decline `S8`: what
  would show it is a run of the real Compose on a host with Docker, which this step and the Docker tests, which stand in
  for `docker compose`, do not have. The wrapper tests pin the name `<project>_agent-home`, the one Compose gave the
  declared volume, and the check on a host is the human's
- 2026-12-16T14:15:28Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, applied `S1`: a new login of
  OpenCode made in a variant now goes to the project's database, told apart by the key of its row, and a renewal stays
  in the variant, as the spec decides. Two logins with made-up API keys in a scratch directory, with OpenCode 2.4.5,
  each added a row of its own. A login by OAuth, one of the tables `account` and `control_account`, and that a renewal
  keeps its row's key were not checked against OpenCode
- 2026-12-16T14:15:28Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, applied `S2`, `S4`, `S5` and `S7`:
  the entrypoint takes a variant's home that shows as root's, every run of a project with a variant copies the variants'
  logins back first and a later login of the project is kept, a setting the project removed is removed from a variant it
  was given to, and `oauthAccount`, `hasCompletedOnboarding` and `lastOnboardingVersion` go with Claude Code's login
  file. Not verified: `S2` on macOS, and that these three keys, whose names were read from a `.claude.json` of 2.x,
  spare a run the onboarding
- 2026-12-16T14:15:29Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, applied `S3`, `P1`, `P2` and `C1`
  to `C5`: the end-to-end test now asks of the second variant what R8 says, with sessions, histories, backups, memories,
  snapshots and the session trace; a database that fails is named; the state file is refused as a link; staged names are
  random; the Bash of macOS can run the test's stand-in, which was not tried there; `containerProject` removes the home
  volume; the Antigravity CLI login path is written once; and the databases the helper makes have mode 600
- 2026-12-16T14:15:29Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, showed the tests of the findings
  failing: `npm test` on 603aad36, the tests alone, reported 254 failures of 3365. Many of those come from the new
  arguments, so the tests of `tests/variant-home.test.mjs` on 603aad36 were also run against the helper of f5b3dbb8
  behind a scratch script that drops them, where 14 of 42 failed. The fix in 311faeb8 also updates the list of the
  contract's members and kinds in `tests/agentrite-harness.test.mjs`, which 603aad36 missed
- 2026-12-16T14:15:29Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, found two more during the work,
  and added them to `plan.md`. A pipe at a variant's database would hang every run of the project now that all copy
  back: refused in 311faeb8, and its test failed with the check taken out of the working tree. A `~/.claude.json` that
  is no JSON failed the whole copy back, which a run of the end-to-end test on 311faeb8 against the stand-in showed:
  fixed in 2f9f612b with its test
- 2026-12-16T14:15:29Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, ran, on fd2085ea, `npm test`: 3368
  tests, 3328 passed, 0 failed, 40 skipped, and `npm run check-changes`, which exited 0. Docker was not available. The
  end-to-end test of a variant's home passed on the tree of 2f9f612b against the stand-in for `docker`, alone and after
  another test of its file, and failed in one run of three test files at once against the one stand-in, which was not
  examined
- 2026-12-16T14:15:29Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, concerns: a logout made in a
  variant does not reach the project. Where the project has no database of OpenCode, the one made for it takes its
  tables from the variant's. `R3` rests for OpenCode on a new login adding a row, as seen for API keys alone
- 2026-12-16T14:30:19Z [human] decided the proposed decline of `S6`: declined
- 2026-12-16T14:30:19Z [human] decided the proposed decline of `S8`: declined
- 2026-12-16T14:36:54Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at
  `ca6b1bef4feb42e04026cb2ebca8c7adb7b7969d` for merging as a delta review from
  `f5b3dbb82b5f4339fe8d8dc114cbb860217e2444`. Returned `S7`, `S9`, `C6`, `C7`, `C8` and `C9`. The findings are in
  `.reviews/0181-a-run-keeps-its-sessions-to-itself/review-2026-12-16T143555Z-openai-gpt-6.3-astra.md`. Ran `npm test`:
  3328 passed, 40 skipped, 0 failed. The change check passed. Could not verify Docker, Compose, macOS or live harness
  login, renewal and resume. Did not repeat the historical or stand-in runs.
- 2026-12-16T14:36:55Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `ca6b1bef4feb42e04026cb2ebca8c7adb7b7969d` for merging as a delta review from
  `f5b3dbb82b5f4339fe8d8dc114cbb860217e2444`. Returned `S4`, `S9` and `C6`. The findings are in
  `.reviews/0181-a-run-keeps-its-sessions-to-itself/review-2026-12-16T143616Z-openai-gpt-6.2-sol.md`. Both suites passed
  with 40 tests skipped. Could not verify the Docker end-to-end test, volume reuse, startup on macOS, or live harness
  login, renewal and resume
- 2026-12-16T14:45:42Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at
  `ca6b1bef4feb42e04026cb2ebca8c7adb7b7969d` for merging as a delta review from
  `f5b3dbb82b5f4339fe8d8dc114cbb860217e2444`. Returned `C6`, `C7` and `C8`. The findings are in
  `.reviews/0181-a-run-keeps-its-sessions-to-itself/review-2026-12-16T144529Z-anthropic-claude-fable-5-2.md`. Ran
  `npm test`: 3368 tests, 3328 passed, 0 failed, 40 skipped, and `npm run check-changes`, which exited 0. Ran the helper
  with OpenCode 2.4.5 and made-up API keys, and on login files and settings in scratch directories. Could not verify the
  end-to-end test of R8 and the removal of the home volume, which need Docker, the start of a variant on macOS, a login
  of OpenCode by OAuth or of the tables `account` and `control_account`, that a renewal by OpenCode keeps its row's key,
  and that the keys of `~/.claude.json` spare Claude Code the onboarding
- 2026-12-16T14:46:36Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `ca6b1bef4feb42e04026cb2ebca8c7adb7b7969d` into one. Returned `S4`, `S7`, `S9` and `C6` to `C12`. Blocking
  findings: `S4`, `S9`, `C6`, `C7`, `C9`, `C10`. The merged review is
  `.reviews/0181-a-run-keeps-its-sessions-to-itself/merged-2026-12-16T144636Z-anthropic-claude-sonnet-5-5.md`, of the
  source reviews `review-2026-12-16T143555Z-openai-gpt-6.3-astra.md`, `review-2026-12-16T143616Z-openai-gpt-6.2-sol.md`
  and `review-2026-12-16T144529Z-anthropic-claude-fable-5-2.md`. None of this round was left out
- 2026-12-16T14:49:44Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted `S7`, `S9` and `C6` to
  `C12` of the merged review of `ca6b1bef`, by the definition of the orchestrator and not by a decision of the human.
  Their tasks are in `plan.md`
- 2026-12-16T14:49:44Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, proposed to decline `S4`: what is
  left is a change of the project's login file between the check of the helper and its rename. The check and the rename
  cannot be made one step against a harness that writes the file itself: a file system replaces a file without saying
  what it replaced, and no lock that the harnesses would honour is known. The window is the writing of one small file,
  and a lock between helpers alone would leave it open for a harness. Unlike a database that is made for the first time
  (`C6`), a file that exists cannot be published by a link that replaces nothing
- 2026-12-16T15:00:18Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, fixed `S7`, `S9` and `C6` to
  `C12`. An account that follows its login late is kept in the variant's state as awaited (`S7`). A new database is
  published by a hard link, and a file left beside a database that is gone is refused rather than removed (`C6`). The
  tests of the findings were committed first, at 2f7d6877 with a line wrapped at 247433e3, where `npm test` had 9
  failures of 3380, those of `S7`, `S9`, `C6`, `C11` and `C12`. The tests of `C9` and of the first part of `C10` cover
  code that held already
- 2026-12-16T15:00:18Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, at 12948596 `npm test` passed with
  3380 tests, 3340 passed, 40 skipped and none failed, and `npm run check-changes` exited 0. Without Docker here, the
  end-to-end test of R8 was run alone against a scratch stand-in for `docker` and passed; the other tests of its file
  fail against the stand-in, as they did before, and need the run on a host with Docker
- 2026-12-16T15:00:18Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, concern: publishing a database by
  a hard link (`C6`) needs a file system that has hard links under the log directory and a variant's directory. It was
  run on the sandbox's own file system and not on a bind mount of Docker Desktop on macOS, which the run on macOS that
  `S2` calls for covers where the project has a login of OpenCode
- 2026-12-16T15:33:51Z [human] decided the proposed decline of `S4`: declined
- 2026-12-16T15:37:56Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at
  `41c0c575b61fd3197f7983e9e3ba957c228cf886` for merging as a delta review from
  `ca6b1bef4feb42e04026cb2ebca8c7adb7b7969d`. Returned `S7` and `C13`. The findings are in
  `.reviews/0181-a-run-keeps-its-sessions-to-itself/review-2026-12-16T153749Z-anthropic-claude-fable-5-2.md`. Ran
  `npm test`: 3380 tests, 3340 passed, 0 failed, 40 skipped, and `npm run check-changes`, which exited 0. Ran the tests
  of the helper with its coverage, which left no line out, and the helper on login files in a scratch directory. Could
  not verify the end-to-end test of R8 and the removal of the home volume, which need Docker, the start of a variant and
  the hard link of a new database on macOS, a login of OpenCode by OAuth or of the tables `account` and
  `control_account`, that a renewal by OpenCode keeps its row's key, the order in which Claude Code writes its
  credentials and its account, and that the keys of `~/.claude.json` spare it the onboarding
- 2026-12-16T15:38:06Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `41c0c575b61fd3197f7983e9e3ba957c228cf886` for merging as a delta review from
  `ca6b1bef4feb42e04026cb2ebca8c7adb7b7969d`. Returned `S7` and `S10`. The findings are in
  `.reviews/0181-a-run-keeps-its-sessions-to-itself/review-2026-12-16T153725Z-openai-gpt-6.2-sol.md`. Both suites passed
  with 40 tests skipped. Could not verify the Docker end-to-end test, volume reuse, hard link publication on Docker
  Desktop for macOS, or live harness login, renewal and resume
- 2026-12-16T15:38:37Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at
  `41c0c575b61fd3197f7983e9e3ba957c228cf886` for merging as a delta review from
  `ca6b1bef4feb42e04026cb2ebca8c7adb7b7969d`. Returned `S7`, `C13`, `C14` and `C15`. The findings are in
  `.reviews/0181-a-run-keeps-its-sessions-to-itself/review-2026-12-16T153747Z-openai-gpt-6.3-astra.md`. Ran `npm test`:
  3340 passed, 40 skipped, 0 failed. The change check passed. Could not verify Docker, Compose volume reuse, hard links
  on Docker Desktop bind mounts, macOS startup or live harness login, renewal, onboarding and resume. Did not repeat the
  stand-in Docker run.
- 2026-12-16T15:39:22Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `41c0c575b61fd3197f7983e9e3ba957c228cf886` into one. Returned `S7`, `S10` and `C13` to `C16`. Blocking findings:
  `S10`, `C14`, `C16`. The merged review is
  `.reviews/0181-a-run-keeps-its-sessions-to-itself/merged-2026-12-16T153922Z-anthropic-claude-sonnet-5-5.md`, of the
  source reviews `review-2026-12-16T153749Z-anthropic-claude-fable-5-2.md`,
  `review-2026-12-16T153725Z-openai-gpt-6.2-sol.md` and `review-2026-12-16T153747Z-openai-gpt-6.3-astra.md`. None of
  this round was left out
- 2026-12-16T15:46:08Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted `S10`, `C14` and `C16` of
  the merged review of `41c0c575`, by the definition of the orchestrator and not by a decision of the human. Their tasks
  are in `plan.md`. `S7`, `C13` and `C15` stay open as findings that do not block, neither fixed nor proposed for
  declining, as the prompt of this step directs
- 2026-12-16T15:48:56Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, fixed `S10`, `C14` and `C16`. The
  tests were committed first, at faf81765, where the tests of the helper had 27 failures of 57: the ones of `S10` and
  `C14`, and those that now name the state file without `.json`. The test of `C16` covers code that held already, and
  was seen to fail with the throw of that code disabled. A variant run by an earlier commit of this branch, which no
  release holds, has its record under the old name, which is read no more
- 2026-12-16T15:48:56Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, at 6c8a1626 `npm test` passed with
  3382 tests, 3342 passed, 40 skipped and none failed, and `npm run check-changes` exited 0. Without Docker here, the
  end-to-end test of R8 was run alone against a scratch stand-in for `docker` and passed; the run on a host with Docker
  is still to be made
- 2026-12-16T15:52:21Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at
  `f17b50d74701a1c6ea3ed49919c1e14e83fe0b56` for merging as a delta review from
  `41c0c575b61fd3197f7983e9e3ba957c228cf886`. Returned `S7`, `C13` and `C15`. The findings are in
  `.reviews/0181-a-run-keeps-its-sessions-to-itself/review-2026-12-16T155136Z-openai-gpt-6.3-astra.md`. Ran `npm test`:
  3342 passed, 40 skipped, 0 failed. The change check passed. Could not verify Docker, Compose volume reuse, hard links
  on Docker Desktop bind mounts, macOS startup or live harness login, renewal, onboarding and resume. Did not repeat the
  stand-in Docker run.
- 2026-12-16T15:52:25Z [Claude Code, anthropic/claude-fable-5-2] as the reviewer, reviewed the unit at
  `f17b50d74701a1c6ea3ed49919c1e14e83fe0b56` for merging as a delta review from
  `41c0c575b61fd3197f7983e9e3ba957c228cf886`. Returned `S7`, `C13` and `C15`. The findings are in
  `.reviews/0181-a-run-keeps-its-sessions-to-itself/review-2026-12-16T155218Z-anthropic-claude-fable-5-2.md`. Ran
  `npm test`: 3382 tests, 3342 passed, 0 failed, 40 skipped, and `npm run check-changes`, which exited 0. Ran the tests
  of the helper with its coverage, which left no line out, and the helper in a scratch directory with a variant of 255
  bytes and an awaited account. Could not verify the end-to-end test of R8 and the removal of the home volume, which
  need Docker, the start of a variant and the hard link of a new database on macOS, a login of OpenCode by OAuth or of
  the tables `account` and `control_account`, that a renewal by OpenCode keeps its row's key, the order in which Claude
  Code writes its credentials and its account, and that the keys of `~/.claude.json` spare it the onboarding
- 2026-12-16T15:52:30Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `f17b50d74701a1c6ea3ed49919c1e14e83fe0b56` for merging as a delta review from
  `41c0c575b61fd3197f7983e9e3ba957c228cf886`. Returned `S7`, `C13` and `C15`. The findings are in
  `.reviews/0181-a-run-keeps-its-sessions-to-itself/review-2026-12-16T155152Z-openai-gpt-6.2-sol.md`. Both suites passed
  with 40 tests skipped. Could not verify the Docker end-to-end test, volume reuse, hard link publication on Docker
  Desktop for macOS, or live harness login, renewal, onboarding and resume
- 2026-12-16T15:53:00Z [Claude Code, anthropic/claude-sonnet-5-5] as the review-merger, merged the reviews of the unit
  at `f17b50d74701a1c6ea3ed49919c1e14e83fe0b56` into one. Returned `S7`, `C13` and `C15`. Blocking findings: none. The
  merged review is
  `.reviews/0181-a-run-keeps-its-sessions-to-itself/merged-2026-12-16T155300Z-anthropic-claude-sonnet-5-5.md`, of the
  source reviews `review-2026-12-16T155136Z-openai-gpt-6.3-astra.md`,
  `review-2026-12-16T155218Z-anthropic-claude-fable-5-2.md` and `review-2026-12-16T155152Z-openai-gpt-6.2-sol.md`. None
  of this round was left out
- 2026-12-16T16:59:23Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, added to `plan.md` the task of the
  run on a host with Docker: on 5cf45152, `node --test tests/sandbox-variant.test.mjs` on the human's host, which has
  Docker, failed its test of a variant's home in the removal of its temporary directory, with `EACCES`, and left the
  test's home volume behind. Its assertions passed, as a run with the error of the removal logged rather than thrown
  showed on 2fb07bfb. The project of `containerProject` held no `container/harnesses/`, so Docker made OpenCode's
  `opencode.json` and Codex's `managed_config.toml`, which the wrapper mounts, as directories owned by root
- 2026-12-16T17:01:17Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, ran, on 51a152dc on the human's
  host, which has Docker, `node --test tests/sandbox-variant.test.mjs`: 10 tests, all passed, and no temporary
  directory, container or volume of the tests was left. `npm test` on the same tree: 3382 tests, 3378 passed, 0 failed,
  4 skipped, the tests that need Docker among those that ran. `npm run check-changes` exited 0. The task of R8 under
  Verification is ticked on this run, which was made on the human's host at their request, and not by the human
- 2026-12-16T17:04:36Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at
  `95e03c3d68c2c60eb5df42885611b4c5d1990863` as a delta review from `f17b50d74701a1c6ea3ed49919c1e14e83fe0b56`. Returned
  `S7`, `P3`, `C13` and `C15`. Blocking findings: none. The findings are in
  `.reviews/0181-a-run-keeps-its-sessions-to-itself/review-2026-12-16T170359Z-openai-gpt-6.3-astra.md`. Ran `npm test`:
  3342 passed, 40 skipped, 0 failed. The change check passed. Checked the fixture files and ran the helper on synthetic
  logins. Could not verify the Docker runs, cleanup or suite totals on the host, or live Claude Code login, write order
  and onboarding.
- 2026-12-16T17:05:26Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, applied `P3` of the review of
  95e03c3d: the task of R8 under Verification in `plan.md` now says that the test passes on a host with Docker, and no
  longer names who ran it
- 2026-12-16T17:06:05Z [human] set the unit to implemented, on the review at `95e03c3d68c2c60eb5df42885611b4c5d1990863`.
  The status is `implemented`

## Amendments
