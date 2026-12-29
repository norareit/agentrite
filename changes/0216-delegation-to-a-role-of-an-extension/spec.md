# Delegation to a role of an extension

## Context

`process.md` keeps the approval of a unit and its setting to `implemented` for the human. `approve` and `complete`
write `[human]` whoever runs them, and `EXTENSIONS.md` says an extension never contradicts `process.md`. An extension
that takes units through their specs unattended, as `agentrite-epic` does with its spec-approver, can therefore approve
only by a paragraph in the project's `AGENTS.md`, and the record then says that a human approved where an agent did.
The strongest gate of the process is removed without the record showing it.

The human wants to delegate these two actions to a role of an extension, by a grant of the project, with the record
naming who acted. 0166 left room for it: `extensions` is an object so that a grant fits beside a name, and the
manifest ignores a key it does not know. The human means to release the unit as 9.9.0.

## Requirements

The grant:

- R1: The object beside an extension's name in `extensions` of `agentrite.json` may hold `delegations`, an object with
  the key `approve`, the key `complete` or both, each holding the name of a role of `roles`:

  ```json
    "extensions": {
      "agentrite-epic": { "delegations": { "approve": "spec-approver" } }
    }
  ```

  Every command that reads the whole file refuses, as it refuses any file not of the form, a `delegations` that is no
  object, that holds another key, or whose value is not the name of a role that `roles` holds. For another key the
  message says that only approving a unit and setting it `implemented` can be delegated. An extension without
  `delegations`, or with an empty one, is granted nothing. Every other key beside a name is ignored as before
- R2: The manifest of an extension may hold `delegations`, an object with the key `approve`, the key `complete` or
  both, each the path of a role file of the package, under the rules of a command's path. It names the role the
  extension asks each action for. A `delegations` not of this form puts the extension at fault
- R3: A grant holds when the manifest of its extension asks for that action and the file that `roles` gives for the
  granted role is the file the manifest names for it, in the package at `node_modules/<name>`. A grant that does not
  hold puts the extension at fault as a fault of "The manifest" of `EXTENSIONS.md` does, so that `refresh` and every
  command of an extension refuse, naming the extension, the grant and what must be there. What a manifest asks for
  and the project does not grant is no fault, and grants nothing

The commands:

- R4: `approve` and `complete` take `--role <role>` and `--author <author>`, both or neither. `--author` is read as
  `log` reads it, and the author `human` is refused. One without the other, a wrong author, and `--force` given with
  them are wrong arguments: the command prints what is wrong and its usage and exits 2, and for `--force` says that
  setting a unit `implemented` by force is never delegated. `cancel` takes neither option, as today
- R5: Without the two options `approve` and `complete` read nothing of an extension and do, write, print and exit
  with what they do today, whatever `extensions` holds beyond the refusal of R1
- R6: With the two options a command makes every check and every refusal it makes without them, in particular
  `complete` every condition of `process.md` for `implemented`, and besides refuses, writing nothing and exiting 1,
  when:
    - `roles` holds no role of that name
    - no extension is granted this action for that role. The message names the action and the role, says that the
      project grants a delegation in `agentrite.json`, and where the role is granted the other action says so
    - an extension of the project is at fault, as `refresh` judges it. The message is that of `refresh`
    - the last entry of `## Log`, for `complete` the last of the run of the branch checked out, is not an entry of
      that role by that author. The message says that the role logs its decision on the unit before the command runs
- R12: With the two options a command reads the grant, and the line of the granted role in `roles`, from
  `agentrite.json` as the head of the default branch holds it, the branch that `defaultBranch` of the file in the
  working tree names. A grant that only the working tree or the branch checked out holds, committed or not, grants
  nothing, and the message of R6 then says that a delegation is granted on the default branch. R3 and the faults of R6
  are judged with `extensions` and `roles` of that file, against the package in the working tree. The command also
  refuses when `roles` of the working tree gives the granted role another file than that file does, naming both paths.
  The branch is the local one, and no remote-tracking branch stands in for it: the command refuses, naming the branch,
  when the repository holds no such local branch or its head holds no valid `agentrite.json` (was BTR2)
- R7: The entry a delegated command writes names the author, the role and the extension, in the place of `[human]`,
  and keeps the closing sentence of the entry it replaces. On a variant's branch it names the variant as an agent's
  entry does. A task has `approved the record`:

  ```text
  - 2026-12-29T11:40:02Z [OpenCode, openai/gpt-6.3-astra] as the spec-approver, approved the spec by the delegation of
    `agentrite-epic`. The status is `approved`
  - 2026-12-29T15:12:40Z [Claude Code, anthropic/claude-opus-5-6] as the lander, set the unit to implemented by the
    delegation of `agentrite-epic`, on the review at `ff437ce`. The status is `implemented`
  ```

  The subject of the commit ends with ` by delegation`, as `feature-0216 Approve the spec by delegation`. The status,
  the commit of `record.md` alone, the lock, the hooks and the line printed are those of the command without the
  options

What reads the entries:

- R8: A delegated entry is to `complete` no review, no decline and no decision, and a decision on a decline stays an
  entry of `[human]`. The change check accepts a delegated entry as any entry of an agent in a role and checks nothing
  of a grant. `units` lists a unit and prints its JSON as today. `spec-review-stats.mjs` finds a delegated approval
  as it finds the human's. `approve` and `complete` write no line of the session trace, as today

The documents:

- R9: `process.md` states, once and in the place where it keeps the three commands for the human, that an agent approves
  a unit or sets it `implemented` without the human's decision only in a role that `agentrite.json` delegates that
  action to, by the command with `--role` and `--author`. Where it says what `approved` means, it admits the delegated
  approval. It names no extension and no epic, and its conditions for `implemented` do not change
- R10: The reference documents are true of the unit:
    - `EXTENSIONS.md`: taking a delegation among what an extension may add; `delegations` in "The manifest"; what an
      extension's documentation gives a project to grant; how its command or role runs the two commands and what they
      refuse; that an extension never cancels, never forces, never writes `[human]` and never sets a status but by
      these commands; what the kit enforces; and that an extension that asks for a delegation names a kit of 9.9.0 or
      later as its peer
    - `CONTRACTS.md`: the entries of the log entry and of the manifest hold the new forms, and an entry of its own
      holds the grant and the two delegated command lines, with a test
    - `COMMANDS.md`: the sections and rows of `approve`, `complete` and `refresh`
    - `SETUP.md`: `delegations` in "The project's settings", that installing an extension grants nothing and how a
      project grants, and in "Updating a project to a newer kit" that a project does nothing to move to this release,
      but one that holds a key `delegations` beside an extension's name already, which was ignored and is now read by R1
    - `README.md`: the two rows of the table of statuses name the delegated role beside the human
- R11: Unit tests cover the new logic, and an end-to-end test takes a unit through a delegated approval and a
  delegated setting to `implemented` with an extension made for the tests, and through each refusal of R4 and R6

## Decisions

- **The usage supported, and what the delegation is no defence against.** A human who trusts an extension as the kit
  itself grants one of its roles an action, and the extension's command, or the session of that role, runs the
  delegated command on that role's decision. The requirements hold for such an extension. The kit checks that the
  grant is in `agentrite.json`, that the extension asks for it, that the role's file is the one the extension ships,
  and that the role logged in the unit last. It cannot check that the caller is that role, that the author given is
  the model that decided, or that the role decided to approve: it takes the caller's word for all three. An agent
  that can write in the repository can also write any entry by hand or run the command without the options, which
  writes `[human]`. So the delegation is no barrier against an agent that means to deceive. What it gives is a record
  that is true for an extension that follows the rule, and a refusal of what the human did not grant
- **The two actions are granted apart, each to one named role.** An extension may need one and not the other, and a
  human may grant the approval while keeping the setting to `implemented`. One list of actions without a role was
  rejected: the entry needs the role's name, and two names of `roles` may give one file
- **The extension asks in its manifest, and the grant must match the file it ships.** This is what "where an
  extension requires it" means to the kit, and it refuses a role the extension does not ship. A check of the path
  under `node_modules/<name>/` alone was rejected: any file of the package would do. A project that points the role
  at a file of its own loses the delegation, which is accepted: the grant is to the text the extension wrote
- **A grant covers every unit of the project.** Nothing in a record says which extension made a unit, so the kit
  cannot refuse a unit an extension did not make. The entry of the role, last in the log, is what ties the action to
  work of the role on that unit, and it also keeps a decision from being used after anything else was logged. A mark
  in the record is BTR1
- **The conditions for `implemented` do not change.** A delegated `complete` is the human's `complete` by another
  hand. The decision on a decline is not one of the two actions, so a unit with a proposed decline waits for the
  human, as does one whose last review lists a blocking finding
- **The rule does not cover the documents of an epic.** `process.md` rules on the documents of a unit, and a file an
  extension keeps in a directory of its own, outside `changes/`, is no unit's document. Nothing of the kit refuses
  its commit on the default branch, so no exception is needed
- **`extensions` and `roles` are read from the default branch**, on the human's decision, so that a unit whose own
  commits add a grant cannot be set `implemented` under it before the human merged it. With it a delegated command reads
  the whole of `extensions` and `roles` from there, as R12 says, so that the grant and the faults are judged on one
  file. Every other setting, `defaultBranch` and `wrapWidth` among them, is read from the working tree as before. A
  branch that also changes `defaultBranch` gets past this, which is left as a limitation: it is the agent that means to
  deceive, which the usage above does not cover
- **No role file and no template changes.** The spec-reviewer's file says that it runs before the human approves, and
  the planner's description that it is used once the human approved the spec. Both stay as they are, as a recorded
  exception: a planner dispatched on a unit approved by delegation reads the status `approved` and plans, so nothing
  goes wrong at runtime with that wording
- **A delegated command needs the local default branch.** In a clone that holds it only as a remote-tracking branch the
  command refuses, and it is run where the human's default branch is, as on the host. Reading `origin/<defaultBranch>`
  instead was rejected: what a remote holds need not be what the human has on their own branch
- **A role file the branch checked out changes loses the delegation there too.** The grant holds for the file the
  default branch names, and a branch that points the role elsewhere is refused by R12, so the role whose entry stands
  last in the log is the one the grant names
- **`process.md` does not say that cancelling and `complete --force` are never delegated.** The commands refuse it
  by R4, and the sentence `process.md` has already keeps both for the human when an agent runs them without the
  options. The words would be paid for at every reading and change nothing at runtime
- **Only a role of an extension takes a delegation**, as decided on 2026-12-13. A role of the project's own and a role
  of the kit get none

## Non-goals

- A landing command, anything about epics, and any change to `agentrite-epic`, which takes the delegation up in a
  unit of its own
- Delegating a cancellation, `complete --force`, or the decision on a decline
- A step of the kit's orchestrator that approves or completes
- The section of `CHANGELOG.md`, which is written at the release

## Beyond the request

1. A mark in the record of a unit an extension made, as a frontmatter field `extension: <name>`, with a delegated
   command refusing a unit without the mark of the granting extension. It costs a change to the frontmatter's form,
   the template, `process.md` and the entry of `CONTRACTS.md`, and the mark is written by the same extension that
   later acts. Without it an extension's command that names the wrong unit, after its role logged there, approves a
   draft the human wrote by hand, which shows in the record and is undone by a new unit
2. BTR2: taken, now R12
3. `units --json` giving for each unit who approved it and who set it `implemented`. It costs two fields of a stable
   form. Without it a script reads the entries of `record.md`, or `git log` for the subjects of R7
4. The change check refusing a delegated entry a branch adds for which `agentrite.json` holds no grant. It costs a new
   check that reads the settings and the extensions. Without it an entry written by hand in the delegated form passes,
   as one written by hand as `[human]` does today
