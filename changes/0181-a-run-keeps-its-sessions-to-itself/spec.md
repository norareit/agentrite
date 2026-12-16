# 0181 A variant keeps its sessions to itself

## Context

Every run of a project in the sandbox shares two places with every other run of it: the project's log directory,
`<data>/agentrite/<project>/`, which the wrapper mounts over the directory of each harness's sessions in the agent's
home, and the home volume, `<project>_agent-home`, which is the rest of that home. Unit 0035 made the log directory so
that a tool on the host can read the harnesses' sessions, which a named volume hides from it. The logins of OpenCode,
Codex and Antigravity CLI came into it with them, since each keeps its login beside its sessions, so such a harness is
logged in once per project.

So a run can read the full sessions of every earlier run of its project, the reasoning of a model included. Every clone
is mounted at `/work`, so every unit run's sessions of Claude Code are in the one directory `~/.claude/projects/-work`.
For variants, which unit 0179 and unit 0180 keep apart in git and in `.reviews` and `.orchestrator`, this is the widest
way left for a later variant to read an earlier one's work.

For runs that are not variants, that sharing is wanted or harmless. The sandbox keeps a run from the host and the
network, and never from its project's earlier sessions. A search on 2026-12-16 of every sandboxed session kept on the
host found no run reading earlier sessions to learn what was decided. The runs that read them did so on purpose: the
runs of a project that reads harnesses' sessions used them as test data, and runs of this kit inspected the format of a
harness's sessions.

What is there, seen on 2026-12-15 in the log directory and the home volume of `agentrite-variants`:

| Harness         | Its login                                                       | Beside it, of the runs                                                  |
|-----------------|-----------------------------------------------------------------|-------------------------------------------------------------------------|
| Claude Code     | `~/.claude/.credentials.json`, in the home volume               | in the home volume: `history.jsonl`, `file-history`, `sessions`, `backups`, `shell-snapshots`, `session-env`; its sessions in the log directory |
| Codex           | `~/.codex/auth.json`, in the log directory                      | `sessions`, `memories_1.sqlite`, `logs_2.sqlite`, `shell_snapshots`     |
| OpenCode        | the tables `credential` and `account` of `opencode.db`, in the log directory | the tables of its sessions and messages in the same file, `snapshot` |
| Junie           | a token from the host, and `~/.junie/secure_credentials.json`, which holds a key `secrets`, in the log directory | `sessions`, `history.jsonl`                                |
| Antigravity CLI | `~/.gemini/antigravity-cli/antigravity-oauth-token`, in the log directory | its conversations in `~/.gemini`                              |
| Copilot CLI     | a token from the host                                           | its sessions in `~/.copilot`                                            |
| The kit         | none                                                            | `~/.local/state/agentrite/.orchestrator-runs` in the home volume, the session trace in the log directory, `~/.bash_history` in the home volume |

## Requirements

- R1: A run on a variant's branch has a directory of its own, `<data>/agentrite/<name>/variants/<branch>/`, with the
  branch's name, each `/` in it written as `~`, where `<data>/agentrite/<name>/` is the project's log directory, named
  after the project root's directory as before the change. Git takes no `~` in a branch's name, so the directory of
  every variant is one directory, inside no other's. It holds what R2 makes the variant's own, in the layout it has in a
  home
- R2: Of what is in the agent's home, a run on a variant's branch sees only what is shared with the other runs of the
  project: the logins of the harnesses, the settings of the harnesses that are not of one session, caches of downloaded
  content such as npm's, and the files the kit writes for the harnesses, such as `claude-cleanup-period-<n>.json`.
  Everything else it writes, sessions, prompt history, backups of edited files, memories, snapshots, shell history and
  the records of the orchestrator's runs among it, is its own, in its directory of R1, and it sees nothing of that kind
  that another run wrote
- R3: A harness logged in once in a project is logged in in every run of the project, also in a variant that has had no
  run before, as before the change. A login made in any run, a variant's or another, and the refresh of a login, hold
  for every later run of the project
- R4: A later run of a variant's branch finds what the earlier runs of that branch kept in its directory, whether it
  resumes their clone or makes a new one because the clone was removed. A harness resumes a session there, as Claude
  Code and Codex do, and `npx agentrite orchestrate <unit> --resume` resumes a run of the orchestrator
- R5: `--connect` sees what the run it joins sees
- R6: Before a harness's part is built, `record.md` holds, for that harness, which of its files are of R2's shared kinds
  and which are a run's own, and whether its login can be shared without its sessions. Where it cannot, as OpenCode's
  database holds both, the human has chosen how a variant's run meets R2 and R3 for that harness, and the choice is a
  decision in `spec.md`
- R7: `SANDBOX.md` says where a variant's sessions are, what it shares with the other runs of its project and how its
  directory is removed, in "Where things are kept on the host", and `HARNESSES.md` says how often each harness is logged
  in, for variants and for other runs
- R8: An end-to-end test starts a run on a unit's branch and two variants of the unit, each with a stand-in that writes
  a file at each place R2 makes a variant's own, and shows that the second variant sees neither the first's files nor
  those of the run on the unit's branch, that each sees the shared files, and that the second finds its own files again
  in a later run of its branch, once after its clone was kept and once after it was removed
- R9: The shared settings of a variant's run are those of the other runs of its project, so that what the developer
  set, as OpenCode's default model in `~/.config/opencode/opencode.json` of the home volume, holds in a variant without
  being set again
- R10: A project logged in before the change stays logged in after it, without a new login of any harness (was BTR1)

## Decisions

- The supported usage is runs of one project in the sandbox, on the same host, with the harnesses the kit has, among
  them variants of a unit. The unit keeps the agent in a variant's run from reading, through the agent's home, what
  another run of the project wrote there, above all the sessions of a model. It does not defend against what a run
  reads outside the home, which units 0179 and 0180 cover for git, `.reviews` and `.orchestrator`, nor against a
  harness's own service, which may keep a model's sessions in an account that every run logs in to, nor against two
  runs of one variant's branch, which share its directory
- Only variants are kept apart. A run that is not a variant's keeps the project's log directory and home volume, as
  before the change, and reads the earlier sessions of its project, the variants' made after the change excepted.
  Rejected: a directory per branch for every run, the version of this spec the human first approved. It would end what
  runs use the shared sessions for, as above, move the sessions a tool on the host reads, and bring the choice of R6 to
  every run that uses OpenCode, where it is needed only for variants, whose independence is what the sharing harms
- Only what every run needs is shared with a variant: the logins, the settings, which the developer sets once per
  project, and caches that hold nothing of a run. Everything else is the variant's own. Rejected: sharing everything but
  the sessions, which leaves each new kind of file a harness writes shared until someone notices
- The directory is named after the branch, as the clone is, and not after the unit's directory as in unit 0180, so that
  it also names a variant of a sandbox-only project and of a branch that names no unit. It is under `variants/` in the
  project's log directory, where a tool on the host finds it beside the project's other sessions, and where the
  directories the harnesses keep there, which all begin with `.`, cannot meet it
- Runs with `--in-place` and `--workdir` keep the project's directory, as other runs that are not variants do, since
  they run on no clone. Limitation: such a run on a variant's branch is not kept apart
- The log directory keeps the name unit 0035 gave it, after the project root's directory, and the home volume keeps
  that of the Compose project. Limitation: two Compose projects of one root, as this repository's `sandbox.sh` and
  `sandbox-dev.sh`, share the directory of a variant, though each has a clone of its own
- A variant's directory stays when its clone is removed and when the branch is deleted. Limitation: a new branch of the
  same name, as a variant made again, finds the earlier one's sessions, unless the developer removes the directory with
  `rm -rf`, as a clone is removed
- A tool on the host that reads the harnesses' sessions, which unit 0035 made the log directory for, finds the sessions
  of runs that are not variants where they were before the change, and those of each variant in its directory under
  `variants/`, in the layout of a home
- Which file of a harness is of which kind is established by the planner and not in this spec, since it is found by
  running each harness, and its layout changes between versions. R2 is the rule it is judged by
- A harness whose login and sessions are in one file, as OpenCode's are in its database, cannot meet both R2 and R3 by
  mounts alone. That choice needs the planner's evidence, so R6 brings it to the human rather than deciding it here
- By R6, the human chose that Claude Code's `~/.claude.json`, which holds its login state and onboarding beside an
  entry per working directory, is shared with a variant whole. Limitation: a variant sees the entry of `/work` that
  other runs wrote, as the id of the last session and its cost and tokens. It is not the content of a session, and the
  session it names is not in the variant's home. Rejected: a copy per variant without those entries, and an empty one,
  which keep apart only figures that leak no work
- By R6, the human chose that a variant's OpenCode database holds, of the project's, only the login, which it takes
  from the project's database again at every start of the variant, so that a login made or renewed in another run
  reaches it. Nothing of the project's sessions is copied into the variant's directory, not even for a moment, and a
  start copies no more than the login, however large the project's database grows. Whether OpenCode makes the empty
  database or the kit makes it from the project's definitions of the tables is the planner's. Rejected: a login per
  variant, which asks for a login in every variant, and the project's database shared with a warning, which leaves the
  sessions of OpenCode open to every variant
- A login that OpenCode renews in a variant stays in the variant's database. The human allows the planner to test,
  with the human's own login of ChatGPT in OpenCode, whether such a renewal ends the login in the project's database.
  Where it does, the planner records it in `record.md` and brings the choice of what to do to the human
- Limitation: the sessions of variants run before the change stay in the project's log directory, where runs that are
  not variants read them as before. Removing them is the developer's
- R10 holds since the logins stay where they were, in the project's log directory and home volume, which every run
  keeps using. No carrying over of logins is built, so task 0182, which was to remove it, has nothing to remove

## Non-goals

- Keeping runs that are not variants apart from one another, which share the project's sessions as before the change
- Moving the sessions of variants run before the change into the new directories
- Telling the developer which runs of a project could read which others' sessions before the change
- A harness's sessions on its own service, as in an account every run shares
- Runs on the host, outside the sandbox, which read the developer's own home

## Beyond the request

1. BTR1: taken, now R10
2. A command that lists, for a project, the directories of its variants under `variants/` with their size, and removes
   one. Cost: a command, its section of `COMMANDS.md` and its tests. Without it, the developer lists and removes them
   with `ls` and `rm -rf`, and the directories of variants long merged stay until then
