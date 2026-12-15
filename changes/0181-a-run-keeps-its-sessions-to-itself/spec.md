# 0181 A run keeps its sessions to itself

## Context

Every run of a project in the sandbox shares two places with every other run of it: the project's log directory,
`<data>/agentrite/<project>/`, which the wrapper mounts over the directory of each harness's sessions in the agent's
home, and the home volume, `<project>_agent-home`, which is the rest of that home. The log directory was made to keep
the harnesses' logins, so that a harness is logged in once per project, and the sessions came into it with them.

So a run can read the full sessions of every earlier run of its project, the reasoning of a model included. Every clone
is mounted at `/work`, so every unit run's sessions of Claude Code are in the one directory `~/.claude/projects/-work`.
For variants, which unit 0179 and unit 0180 keep apart in git and in `.reviews` and `.orchestrator`, this is the widest
way left for a later variant to read an earlier one's work.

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

- R1: A run on a branch, a unit's, a variant's or one of a sandbox-only project, has a directory of its own,
  `<data>/agentrite/<project>/logs/<branch>/`, with the branch's name. A run with `--in-place` or `--workdir` has
  `<data>/agentrite/<project>/logs/working-tree/`, which those runs share. The wrapper mounts the directories of each
  harness's sessions and of the session trace from the run's directory, in the layout they have in a home, as it
  mounts them from the log directory before the change
- R2: Of what a run writes in the agent's home, a run on another branch can read only what is shared: the logins of
  the harnesses, the settings of the harnesses that are not of one session, caches of downloaded content such as
  npm's, and the files the kit writes for the harnesses, such as `claude-cleanup-period-<n>.json`. Everything else,
  sessions, prompt history, backups of edited files, memories, snapshots, shell history and the records of the
  orchestrator's runs among it, is the run's own, in its directory of R1 or in another place of its own
- R3: A harness logged in once in a project is logged in in every run of the project, also a run on a branch that has
  had no run before, as before the change. A login made in one run, and the refresh of a login, hold for every later
  run of the project
- R4: A run that resumes the clone of a branch finds the sessions of the earlier runs of that branch, so a harness that
  resumes a session, as Claude Code and Codex do, resumes it in a later container of the same branch
- R5: `--connect` sees what the run it joins sees
- R6: The planner's first task establishes, for each harness the kit has, which of its files are of R2's shared kinds
  and which are a run's own, and whether its login can be shared without its sessions. Where a harness's login cannot
  be shared without its sessions, as OpenCode's database holds both, the planner stops before any other task and puts
  the choice to the human: a login of that harness per run, or its sessions left shared, with a warning at each start
  that names it. The choice is recorded in `spec.md` as a decision before the work goes on
- R7: `SANDBOX.md` says where a run's sessions are, what every run shares and how each is removed, in "Where things are
  kept on the host", and `HARNESSES.md` says how often each harness is logged in
- R8: An end-to-end test starts two variants of one unit, each with a stand-in that writes a file at each place R2
  makes a run's own, and shows that the second does not see the first's files, sees the shared files, and finds its
  own files again when its clone is resumed

## Decisions

- The supported usage is runs of one project in the sandbox, on the same host, with the harnesses the kit has. The unit
  keeps the agent in a run from reading, through the agent's home, what an earlier run on another branch wrote there,
  above all the sessions of a model. It does not defend against what a run reads outside the home, which units 0179 and
  0180 cover for git, `.reviews` and `.orchestrator`, nor against a harness's own service, which may keep a model's
  sessions in an account that every run logs in to, nor against two runs of one branch, which share its directory
- Only what every run needs is shared: the logins, which are why the log directory was made, the settings, which the
  developer sets once per project, and caches that hold nothing of a run. Everything else is a run's own. Rejected:
  sharing everything but the sessions, which leaves each new kind of file a harness writes shared until someone notices
- The directory is named after the branch, as the clone is, and not after the unit's directory as in unit 0180. It
  keeps a variant's sessions apart in the same way, and also names the runs of a sandbox-only project and of a branch
  that names no unit, which have a log directory but no `.reviews`
- Runs with `--in-place` and `--workdir` share one directory, since they work on one tree, the developer's, and have no
  branch of their own to tell them apart by
- Which file of a harness is of which kind is established by the planner and not in this spec, since it is found by
  running each harness, and its layout changes between versions. R2 is the rule it is judged by
- A harness whose login and sessions are in one file, as OpenCode's are in its database, cannot meet both R2 and R3 by
  mounts alone. That choice needs the planner's evidence, so R6 brings it to the human rather than deciding it here
- Limitation: the sessions of runs made before the change stay where they are, at the root of the log directory, and no
  run reads them any longer. Removing them is the developer's, with `rm -rf` of each harness's directory there, once
  its logins are no longer needed. See BTR1

## Non-goals

- Moving the sessions of runs made before the change into the new directories
- Telling the developer which runs of a project could read which others' sessions before the change
- A harness's sessions on its own service, as in an account every run shares
- Runs on the host, outside the sandbox, which read the developer's own home

## Beyond the request

1. A project logged in before the change stays logged in after it, without a new login of any harness: the wrapper
   takes each login from where it was kept before the change. Cost: a step per harness whose login moves, and its tests.
   Without it, a harness that was logged in once per log directory asks for one new login per project after the update,
   which its start says and which takes a minute
2. A command that lists, for a project, the directories of its runs under `logs/` with their size, and removes one.
   Cost: a command, its section of `COMMANDS.md` and its tests. Without it, the developer lists and removes them with
   `ls` and `rm -rf`, and the directories of branches long merged stay until then
