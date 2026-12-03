# 0127 Reviewers of a round at the same time

## Context

Unit 0125 lets a round of a definition hold several reviewer steps whose source reviews a review-merger step merges
into one review. The orchestrator runs the steps of a definition one at a time, so a round with two reviewers takes
about as long as both reviews together. The human wants the reviewers of a round to run at the same time. This was
item 1 of "Beyond the request" of 0125, taken as a unit of its own. The human also wants steps of different roles to
run at the same time, as a reviewer beside a project's own QA or security role, where the role allows it.

Two things keep steps from running at the same time today:

* The orchestrator has no way to run steps at the same time. It runs the items of a list in order, and its lines,
  its end report, `state.json` and a resume all assume one step running at a time
* A step's agent may write files and commit. Even a reviewer appends one entry to the unit's `record.md` by hand and
  commits it alone, and so does the review-merger. Two sessions doing so at the same time in one working tree edit
  the same file, can lose each other's entry, and take the same lock of git's index

Whether a role's work can share a working tree with other work is known to whoever wrote the role, and not to the
orchestrator, which knows a role by its name only. The front matter of a role file holds its description and nothing
else today. The kit already writes and commits entries of `record.md` itself, in `approve`, `cancel` and `complete`.
Every other entry is written by hand, by whoever makes it, as `process.md` and the role files say.

The human decided that writing an entry of `## Log` is always done with a command of the kit, by a rule of
`process.md`, so that no role file has to say how a log entry is written, and so that entries written at the same
time cannot collide. The command writes log entries and nothing else: the entries of `## Amendments`, the front
matter and the status among it, and the rest of `record.md` are still edited by hand.

This unit builds on 0125, and is built after it. 0125 keeps a session by role, harness and model, so the
steps of a group on different models never share a session.

## Requirements

### Writing an entry

1. A command `npx agentrite log <unit> --author <author> [--role <role>] --text <text> (--message <subject> |
   --no-commit)` appends one entry to the unit's `record.md`. The entry is the instant the command runs, in UTC,
   `[<author>]`, `as the <role>, ` when `--role` is given, ``on the variant `<name>`, `` when the branch checked out
   is a variant's, by the name `process.md` gives it, and the text, in the form of an entry that `process.md` gives,
   wrapped at 120 characters as `cancel` wraps its entry. It goes directly after the last entry of `## Log`, and
   directly after the heading when `## Log` holds no entry. The command changes nothing else of `record.md`, its
   front matter and `## Amendments` among it, and leaves whatever else the working tree or the index holds as it
   was.
2. With `--message`, the command commits `record.md` alone, on the branch checked out, with the prefix of the unit's
   commits, a space and `<subject>` as its message. With `--no-commit` it commits nothing, and leaves the entry to be
   committed by whoever called it, with other changes, as an edit of the status or of a spec.
3. When `record.md` holds an uncommitted change before the command appends, a command with `--message` appends its
   entry and commits nothing, and says so and why on standard output, since a commit would put that change under
   its message.
4. Calls of the command in one working tree run one after another: a call that finds another under way waits until
   it has ended, and then appends after the entry the other appended. No entry is lost and no call fails because
   another runs at the same time. A call that has waited 60 seconds refuses, and its message names the lock it waited
   for and says what to do when no other call of the command runs.
5. The command refuses, writes nothing and commits nothing, with a message that names what is wrong, when the unit is
   not found, its `record.md` has no `## Log` heading or no `kind` it has a prefix for, the unit's status is
   `implemented` or `cancelled`, in which case the message says that an entry of a frozen unit is an amendment, written
   by hand under `## Amendments`, no branch is checked out, both or neither of `--message` and `--no-commit` are given,
   or an argument is empty, holds a line break, or is an `--author` that holds `]` or a `--role` that names no role of
   `roles` in `agentrite.json`. When the commit fails, `record.md` and the index are as they were before the command.
6. `process.md` says that every entry of `## Log` is written with `npx agentrite log`, by an agent and by the human
   alike, but for those that `approve`, `cancel` and `complete` write, and that the command adds the variant's phrase
   to it. What `process.md` says of the entries of `## Amendments` stays as it is: they are written by hand, and name
   the variant as they do now.
7. No role file of the kit, and no role file under `extra-roles/` of this repository, says to append an entry of
   `## Log` by hand, to write the variant's phrase in one, or how to commit one apart from the subject of its commit.
   What each says its log entry holds, and the subject of its commit, stays as it is, and so does what it says of an
   entry of `## Amendments`. `## Log` of `templates/changes/record.md` holds no entry, so that a record made from it
   has an empty `## Log` that the command writes the first entry of.

### The role

8. The front matter of a role file may hold, after the description, a line `parallelizable: true` or
   `parallelizable: false`. A role whose front matter holds no such line is not parallelizable. A command that reads
   the front matter refuses another value of `parallelizable`, and names the file and the values it takes, as it
   refuses a description of another form.
9. By `parallelizable: true` a role says that it does its work without changing a file that git tracks, and without
   committing, except for the commits of entries of `record.md` that `npx agentrite log` makes. It may write in paths
   that git ignores, as its review under `.reviews`.
10. Every role file of the kit, and every role file under `extra-roles/` of this repository, holds the line. The
    reviewer's holds `parallelizable: true`, and the specifier's, the planner's, the implementer's, the review-merger's,
    the spec-reviewer's and the security-reviewer's hold `parallelizable: false`.

### The definition

11. A definition may hold a group, an item `{ "parallel": { "steps": [...] } }` whose `steps` is a list of two or more
   steps. A group stands in `steps` of the definition or in `steps` of a repeat, and holds no repeat and no group.
   The steps of a group may be of different roles.
12. Every step of a group has a role that is parallelizable, and a group that holds two or more steps of the role
    `reviewer` is directly followed, in its list, by a step of the review-merger. A definition that breaks this is
    refused before anything runs, in the form of the refusals of a definition that `ORCHESTRATOR.md` gives, as is a
    group of fewer than two steps, and, by 0125's R14, a reviewer step whose review the merger merges that holds
    `stopWhen`. The message of a step whose role is not parallelizable names the step's `role` and the role file, and
    says that its front matter holds no `parallelizable: true`. The message of a group without its merger names the
    group and says that its reviewers need a review-merger directly after it.

### Running a group

13. The steps of a group start at the same time, in the working tree of the run, and each is a step of the run as
    any step is: it has its own number, in the order of the group, its own lines before and after it, its own files
    in the run's directory, its own `timeoutMinutes` and its own outcome. The item after the group starts only once
    every step of the group has ended.
14. Every step of a group is told, in its prompt, that other steps run at the same time in the same working tree, and
    that it changes no file that git tracks and commits nothing, except for the commits of entries of `record.md` that
    `npx agentrite log` makes. A reviewer step of a group directly followed by a step of the review-merger is also told
    that the review-merger merges its review, as 0125's R13 tells the reviewer steps directly before one.
15. A step of a group that is to be asked again for its outcome, by the cases of "How a run ends", is asked again
    once every step of the group has ended, in the order of the group, each ask again numbered after the steps of the
    group. A step of a group that stops the run lets the other steps of the group end, and their asks again run, and
    the run stops once they have.
16. After every step of a group has ended, and its ask again where it had one, the steps are judged in the order of
    the group, each by the cases of "How a run ends", its `stopWhen` among them. The first that stops the run is the
    step that stopped it.
17. When a group is the last item of a round of a repeat with `until`, and no step of it stopped the run, `until`
    holds only when it holds for the outcome of every step of the group.

### The check of the working tree

18. When every step of a group has ended, and before any ask again of it, the command compares the working tree with
    the one the group started on. It differs when a commit made since changes a file other than the unit's
    `record.md`, or when a path that git does not ignore differs from the commit `HEAD` names. A tree that differs is
    a warning of the group. It stops no run, changes no exit status and no outcome, and the run goes on as it would
    without it.
19. A warning names the steps of the group, by their numbers and roles, says that their roles are parallelizable and
    the working tree changed while they ran, and gives each commit that changes another file than `record.md` and
    each path that differs, at most 20 in all, with how many more there are when there are more.
20. A warning is printed when the check finds it, with `--follow` and without, and again after the end report, in a
    frame of its own that the frames of the command's other lines cannot be mistaken for: an opening rule,
    `!!!! agentrite warning ` followed by `!` up to 80 characters in all, and a closing rule of 80 `!`. On a terminal
    the frame and the warning stand in bold yellow, and on a pipe they are plain characters.
21. `state.json` holds `warnings`, a list with one item per warning of the run, in the order they were found, each
    with the numbers of the steps of its group, the commits and the paths that it gives. A run with no warning holds
    an empty list, and a run from before `warnings` was written is read as one with none. A resume does not take the
    warnings of the run it resumes.

### What a run shows and keeps

22. While a group runs, every line the command prints of a step of the group names its step's number, and with
    `--follow` so does every message and tool call it prints of one, so that the steps can be told apart. A step's
    lines before and after it are printed when they happen.
23. `state.json` holds, while a group runs, which steps of it are running, and the end report lists every step of
    the group, in the order of its numbers.
24. A resume of a run that a step of a group stopped reruns the group, every step of it that did not end without
    stopping the run, with the same requirements as a first run of the group. A step of the group that ended without
    stopping the run is not rerun, and its outcome stands.

### The documents

25. `COMMANDS.md` gives `agentrite log` a row in its table and a section, with every argument, its refusals and its
    exit statuses by "Exit statuses".
26. `ORCHESTRATOR.md` says what R11 to R24 say, in its sections on the definition, the outcome of a step, how a run
    ends and what `.orchestrator` holds, and gives a definition that runs two reviewers in a group followed by the
    review-merger.
27. "Replacing a role or the standards" of `SETUP.md` says what R8 and R9 say: that the front matter may hold the
    line, what a role says by it, and that a role without it is not run in a group.

## Decisions

* **The kit makes writing an entry safe, rather than the run working around it.** The steps of a group share one
  working tree, and what two sessions cannot do there at once is append to `record.md` and commit. A command that
  appends and commits one entry under a lock lets every step do its work in one turn and write its own entry at its
  end, as it does when it runs alone. The alternatives were two turns per step, the second only to write the entry
  one step after another, which made every step of a group run differently from a step alone, and steps of a group
  writing no entry, which left the merger to record reviews it did not make and needed it to find its sources
  another way
* **Every entry is written with the command, by a rule of `process.md`.** A rule every role follows is stated once,
  in `process.md`, so no role file says how an entry is written, and a role that runs in a group needs no word of
  its own to stay out of the way of the others. The alternative was to have only the reviewer and the merger use the
  command, which put the same instruction in two role files and left every other role writing by hand. The check of
  an uncommitted `record.md` moves out of the reviewer's role file into the command. The front matter stays a hand
  edit, so that the command needs no rules on which status may follow which, which `approve`, `cancel` and
  `complete` keep
* **Only log entries.** Amendments are rare, written once a unit is frozen, and never by steps at the same time, so
  they gain nothing from a command and keep being written by hand. A frozen unit is refused by the command, so that a
  log entry cannot be written where an amendment belongs. A command for amendments can be added when one is needed
* **An entry may be left to its caller to commit.** An entry often belongs in a commit with other changes, as the
  specifier's with its spec, or the implementer's with the status it sets. `--no-commit` lets the caller make that
  commit. Nothing forbids it to a step of a group: no step has a reason to use it there, and one that did leaves
  `record.md` changed, which the check of the working tree shows as a warning
* **The command adds the variant's phrase.** It reads the branch checked out, as the roles do, so the phrase cannot
  be forgotten or misspelled, and no role file has to ask for it
* **The command takes the text whole.** The form of an entry's text belongs to the role file, and commands read some
  of those forms, as the `Blocking findings:` sentence. The command adds the instant, who made it and the role, which
  every entry has, and leaves the text and the subject of the commit to the role, so that no form moves out of the
  role files
* **The lock waits and then refuses.** Entries are written in seconds, so a call that waits 60 seconds has met a lock
  that a call left behind when it was killed, and a message that names the lock lets the human clear it
* **The role says whether it can run in a group.** Whether a role writes to the tree while it works is known to
  whoever wrote it, so the role file says so, in its front matter. The orchestrator checks the line of every step of a
  group before anything runs, and refuses a role that does not say it is parallelizable. That a role that says so
  keeps to it is checked after the group, as a later decision says. The alternatives were a list of roles the kit
  allows by name, which shuts out the roles of a project that could share a tree, and a list of roles the kit forbids
  by name, which lets a project's role that writes into a group without anyone having said it may. A role without
  the line is not parallelizable, so that no existing role runs in a group until its author says it can. The line
  stays optional for a project's own roles, so that none of them has to change for this unit, while every role of
  the kit and of this repository states its value, so that a reader of the file sees it rather than having to know
  the default. The line is in the role file rather than in `agentrite.json`, so that it travels with the file, and a
  project that replaces the kit's reviewer with a file of its own decides it for its own file
* **A merger is required only after two or more reviewers.** The kit wrote the reviewer and decided in 0125 that the
  reviews of a round are merged into one, so a group of reviewers without a merger is a mistake the kit knows of,
  and it is refused. How the results of the steps of other roles go together is for whoever wrote those roles to
  decide, and a group of them needs nothing after it. A group with one reviewer beside steps of other roles needs no
  merger either, since it leaves one review
* **A tree changed by a group is a warning, not a stop.** A role that says it is parallelizable and writes anyway is
  its author's to fix, so the run goes on, and the warning gives the author what to fix it from. Stopping the run
  would throw away the group's work for a change that may be harmless, as a file a suite generates. The warning
  names every step of the group and no single one, since the steps ran at the same time and git cannot tell which
  session wrote a path. It stands in a frame and a color of its own, and again after the end report, so that it is
  not lost among the lines of a long run. Commits of `record.md` alone are what `agentrite log` makes, and paths git
  ignores are where reviews and the run's own files are written, so neither is a change. The check runs before the
  asks again, so that it judges what the steps did while they ran at the same time
* **One working tree.** The steps of a group work on the same commit in the run's working tree. The alternative was a
  working tree of its own for each step. That needs the project's dependencies installed in each, `.reviews` of the
  project reachable from each, a stable path per step for a harness that keeps its sessions by directory, and the
  record entries of several trees brought together on the unit's branch, which git cannot merge without a conflict,
  since each appends to the end of the same section
* **`until` after a group holds for every step of it.** No step of a group is the last of the round, so `until` is
  judged on all of them, and a round ends only when none of the work done at the same time left what `until` asks
  to be gone. Judging only the last step of the group by its number would make the order of the group decide which
  findings end a round
* **A failed step lets the others end.** Stopping them at once would throw away work that is nearly done, which the
  resume would have to do again. They end, and the resume reruns only the steps that did not end without stopping
  the run

## Non-goals

* Setting the status, or any other field of the front matter, with `agentrite log`
* Writing an entry of `## Amendments` with `agentrite log`, or with a command at all
* Forbidding `--no-commit` to a step of a group
* Making git commands other than the calls of `agentrite log` wait for one another
* Editing or removing an entry with a command
* Stopping a run when a group changed the working tree, and telling which step of the group changed it
* Combining the results of steps of roles other than the reviewer, or requiring anything after a group of them
* Saying `parallelizable: true` in any role file of the kit but the reviewer's
* A working tree of its own for each step of a group
* A limit on how many steps of a group run at once, beyond the length of the group
* Making the project's suites safe to run twice at once in one working tree

## Beyond the request

1. A working tree of its own for each step of a group, so that suites that cannot run twice at once in one tree can
   still run in a group. It would cost installing the dependencies in each tree, making `.reviews` of the project
   reachable from each, keeping a path per step for the harnesses' sessions, and bringing the record entries of the
   trees together. Without it, a project whose suites interfere when two run at once keeps those steps in sequence,
   as 0125 runs them, and sees the interference as failing suites
2. Writing the entries of every role of the kit with `agentrite log`, so that every entry has its instant and its
   author's brackets from one place. The human took it, in a wider form: R6 and R7 make it a rule of `process.md`
   for every entry, by every role and by the human, and take how an entry is written out of every role file
3. A command that writes an entry of `## Amendments`, as `agentrite log` writes one of `## Log`, so that an amendment
   too gets its instant, its author's brackets and its variant's phrase from one place. It would cost a command and a
   section of `COMMANDS.md`, and a change to the rule of `process.md` and to what the reviewer's and the merger's role
   files say of an entry of a frozen unit. Without it, amendments are written by hand as they are now, and one of the
   wrong form is found by the change check or a review
