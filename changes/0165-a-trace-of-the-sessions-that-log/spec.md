# 0165 A trace of the sessions that log

## Context

The harness-telemetry project records what every harness session cost, by session id. It cannot tell which unit and
role a session worked for: Antigravity and Junie record no branch and OpenCode one only at times, the work before a
unit's approval is on the default
branch, and several harnesses record no role. `npx agentrite log` knows the unit and the role when a role runs it, and
it runs inside the session. When it writes down which session ran it, harness-telemetry can give tokens and cost by unit
and role, for the harnesses of R2, for sessions started by hand and by the orchestrator alike, the specifier's and the
spec-reviewer's among them. No role file and no prompt changes for it, since every role runs the command already.

## Requirements

- R1: Each run of `npx agentrite log` that leaves an entry in `record.md` appends one line to the trace of the home it
  runs in, when it finds the session of exactly one harness in its environment. A run that leaves no entry, as one that
  is refused or whose commit fails, appends none
- R2: The session is found as below. A variable that is not set or is empty gives none

  | Harness     | `harness` in the line | `session`                                                              |
  |-------------|-----------------------|------------------------------------------------------------------------|
  | Claude Code | `claude`              | the value of `CLAUDE_CODE_SESSION_ID`                                  |
  | OpenCode    | `opencode`            | the value of `OPENCODE_SESSION_ID`                                     |
  | Codex       | `codex`               | the value of `CODEX_THREAD_ID`                                         |
  | Antigravity | `agy`                 | the value of `ANTIGRAVITY_CONVERSATION_ID`                             |
  | Junie       | `junie`               | the last segment of `JUNIE_TMPDIR`, without the `junie-` it opens with |

- R3: Junie gives a session only when the last segment of `JUNIE_TMPDIR` opens with `junie-session-`, as
  `/tmp/junie-session-261213-020819-143b` gives `session-261213-020819-143b`
- R4: No line is written when no session is found, as for a human at a terminal or a harness not in the table, and
  none when the sessions of two or more harnesses are found
- R5: A line is one JSON object on one line, ended by a line feed, with these fields in this order:

  ```json
  {"version":1,"time":"2026-12-13T02:08:11Z","project":"/work","unit":"0123-export-to-csv","variant":null,"role":"reviewer","author":"OpenCode, openai/gpt-6.2","harness":"opencode","session":"ses_d930e9f23ffeyS1NAecHzZDAMJ"}
  ```

    - `version` is 1
    - `time` is the timestamp the command wrote into the entry
    - `project` is the absolute path of the project root as the command sees it, as `/work` in a unit run of the sandbox
    - `unit` is the name of the unit's directory, without `changes/`
    - `variant` is the variant's name on a variant's branch, and `null` on any other
    - `role` is the role given with `--role`, and `null` for an entry without one
    - `author` is that of R11
    - `harness` and `session` are those of R2
- R6: A line is written by one append of the whole line, so that two runs of the command that append at once do not mix
  their lines. The command reads nothing of the trace, changes and removes nothing in it, and holds no lock for it
- R7: A line that cannot be written changes nothing else of the run: the entry, the commit, what the command prints and
  its exit status are as they are when the line is written
- R8: The trace is the file `.local/state/agentrite/.session-trace/trace.jsonl` in the home of the user who runs the
  command, on the host and in the sandbox alike, whatever `XDG_STATE_HOME` holds. The command makes the file and its
  directory when they are missing
- R9: In every run of the sandbox, the directory of the trace in the container's home is a directory of the host: the
  directory `.local/state/agentrite/.session-trace` of the project's log directory, which the wrapper makes and mounts
  as it does the directories of the harnesses' logs, whichever harnesses the project names. The host's own trace is
  mounted into no container. Everything else of the container's `~/.local/state/agentrite`, the records that guard a
  resume among it, stays in the home volume
- R10: `COMMANDS.md` describes the trace in the section of `log`, with the variables of R2. `SANDBOX.md` names the
  directory of the trace in "Where things are kept on the host". `CONTRACTS.md` has an entry for the line and its path,
  written by `log` and relied on by harness-telemetry, guarded by a test
- R11: The field `author` of a line holds what `--author` gave, unchanged (was BTR2)
- R12: `npx agentrite run`, and with it every step of the orchestrator, starts a harness with none of the variables of
  R2 that belong to another harness in its environment, on the host and in the sandbox alike. The variable of the
  harness it starts is passed on as it is. `COMMANDS.md` says so in the section of `run` (was BTR1)

## Decisions

- The supported usage: a developer who runs harness-telemetry on their own machine, which reads the trace of their home
  and of each sandbox's log directory it is configured with, to label the sessions it has usage of. The kit reads no
  trace. harness-telemetry, and not this unit, builds the reading:
    - It applies a line from a home only to sessions whose usage came from that same home, and ignores the `project` of
      a sandbox's line
    - It reads the file as a regular file inside the home, never through a link, and skips a malformed line
    - It takes a session's model from the harness's own records where they hold one. `author` is what the agent
      typed of itself, and may be wrong
- What the unit defends against: nothing new. A sandbox's trace is written by an agent that may have been misled, as
  everything in the project's log directory is, and may hold any line. By the reading above such an agent mislabels only
  the sandboxed sessions of the projects that share its log directory, which are those whose root has the same name and
  whose runs have the same data directory. The host's trace is written by the developer's own sessions, which the kit
  trusts as it trusts the developer
- The version: a change to a field of R5 raises `version`, and a field added does not
- The path is fixed in the home and does not follow `XDG_STATE_HOME`, unlike the kit's other state, so that a reader
  that is given a home finds the trace without knowing that home's environment, and the path is one on the host and in
  the sandbox. The directory's name opens with a dot, which no Compose project's name does, so it meets no directory of
  a clone beside it. Rejected: the kit's state directory as it is found today, which moves with a variable the reader
  does not see
- The trace of a sandbox is a directory of its own under the log directory and not a file in the home volume, so that
  it is on the host with the harness logs it labels
- Two sessions found give no line (R4). It happens when a session of one harness starts another harness, which inherits
  the variable of the session around it. The command cannot tell which of the two ran it, and a missing label costs less
  than a wrong one. R12 keeps it from a harness the kit starts, as when the orchestrator is started from inside a
  session on the host. It remains for a harness started any other way, which is a limitation
- R12 removes `JUNIE_TMPDIR` like the other variables, from a harness that is not Junie. That such a harness needs no
  directory of Junie's was not tested
- R3 takes Junie's form from the one session checked. A directory of another form gives no line, which is seen as
  Junie's sessions lacking labels and is put right by a change to R3
- R6 asks for one append and no more, corrected after three rounds of review. As first written it promised a whole line
  in every case, and each fix of a write the host cuts short, a separator before the next line, then a lock and a
  rollback, brought a rarer case in which a line was damaged or removed. Rejected: a lock that proves its owner gone,
  which is much for a file whose reader skips a line that is no JSON
- A line that cannot be written is not reported (R7): a warning in the output of a command that every role runs would
  be read by the roles and not by the developer. A trace that stays empty is seen in harness-telemetry
- The sources of R2 were checked on a developer's machine on 2026-12-13, each against the id harness-telemetry stores
  for the session. Junie sets no variable that holds its id, and its `MATTERHORN_SESSION_ID` is another id, found
  nowhere in the session's files
- The table of R2 is in `COMMANDS.md` alone and not in `HARNESSES.md`, since a developer does nothing per harness for
  it
- Limitations, accepted for this version:
    - Copilot CLI was not checked, so its sessions have no line
    - A write the host cuts short, as on a full disk, leaves part of a line, and the line appended after it stands on
      the same line. The reader skips both, and the kit repairs neither
    - Cost by unit and role is supported for a session that logs for one unit in one role, as a session the orchestrator
      starts, and one `npx agentrite run` starts that continues no session of another unit or role. A session that logs
      for several units or in several roles, as one started by hand may, has a line for each with its time, and how its
      usage is divided among them is the reader's to decide
    - A role that runs as a subagent of another session most likely sees the main session's id, so its line labels the
      main session. This was not tested. A role started by the orchestrator or by `npx agentrite run` is a main session
    - A session that never runs `log` has no line
    - An entry that `approve`, `cancel` or `complete` writes has no line
    - The trace says which session logged, and not which step or round of the orchestrator it was in
    - The trace grows by a line of some 200 bytes for each entry, and nothing trims it

## Non-goals

- Reading the trace, or joining it with usage, in the kit
- A line from any command but `log`
- A change to a role file, a prompt or the form of an entry of `## Log`
- An option or a setting that turns the trace off or moves it

## Beyond the request

1. BTR1: taken, now R12
2. BTR2: taken, now R11
