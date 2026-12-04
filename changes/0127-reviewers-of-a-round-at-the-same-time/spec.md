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
3. With `--message`, the command adds the entry to each of the three versions of the unit's `record.md` and to
   nothing else of them: the commit holds `record.md` as the commit checked out holds it, with the entry added; the
   index holds it as the index held it, with the entry added; and the working tree holds it as the working tree held
   it, with the entry added. A change of `record.md` that was staged before the command stays staged, and one that
   was only in the working tree stays there, and neither is in the commit. With `--no-commit` the command adds the
   entry to the working tree's `record.md` alone.
4. Calls of the command in one working tree, and calls there of `approve`, `cancel` and `complete`, run one after
   another under one lock: a call that finds another under way waits until it has ended, and then reads `record.md`
   as the other left it, so that no change of one call is lost to another. A call waits at most 60 seconds: one that
   has waited so long refuses, writes nothing and commits nothing, and its message names the lock it waited for and
   says what to do when no other call runs. An edit of `record.md` by hand while a call runs is outside the usage
   this supports.
5. The command refuses, writes nothing and commits nothing, with a message that names what is wrong, when the unit is
   not found, its `record.md` has no `## Log` heading or no `kind` it has a prefix for, the unit's status is
   `implemented` or `cancelled`, in which case the message says that an entry of a frozen unit is an amendment, written
   by hand under `## Amendments`, no branch is checked out, both or neither of `--message` and `--no-commit` are given,
   or an argument is empty, holds a line break, or is an `--author` that holds `]` or a `--role` that names no role of
   `roles` in `agentrite.json`. With `--message` it also refuses so when `record.md` with a `## Log` heading is missing
   from any of the three versions R3 adds the entry to, as for a unit whose record is staged and not yet committed,
   and the message names the version. With `--no-commit` only the working tree's version is read. When the commit
   fails, `record.md` and the index are as they were before the command.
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
   committing, except for the commits of entries of `record.md` that `npx agentrite log` makes with `--message`. It
   may write in paths that git ignores, as its review under `.reviews`. The command takes `--no-commit` from a step
   of a group as from any caller, and an entry it leaves uncommitted there is a change of a tracked file that the
   role said it would not make, which R18 shows as a warning.
10. Every role file of the kit, and every role file under `extra-roles/` of this repository, holds the line. The
    reviewer's holds `parallelizable: true`, and the specifier's, the planner's, the implementer's, the review-merger's,
    the spec-reviewer's and the security-reviewer's hold `parallelizable: false`.

### The definition

11. A definition may hold a group, an item `{ "parallel": { "steps": [...] } }` whose `steps` is a list of two or
    more steps. A group stands in `steps` of the definition or in `steps` of a repeat, and holds no repeat and no
    group. The steps of a group may be of different roles.
12. Every step of a group has a role that is parallelizable, no two steps of a group have the same role, harness and
    model, and a group that holds two or more steps of the role `reviewer` is directly followed, in its list, by a
    step of the review-merger. The reviewer steps a review-merger merges are those of the items directly before it,
    a group counting as its reviewer steps, back to the first item that is neither a reviewer step nor a group that
    holds one. A step of the review-merger with no such reviewer step directly before it is refused, as 0125 refuses
    one. A definition that breaks this is refused before anything runs, in the form of the refusals of a definition
    that `ORCHESTRATOR.md` gives, as is a group of fewer than two steps, and, by 0125's R14, a reviewer step whose
    review the merger merges that holds `stopWhen`. The message of a step whose role is not parallelizable names the
    step's `role` and the role file, and says that its front matter holds no `parallelizable: true`. The message of
    two steps of a group of the same role, harness and model names both, and says that they would share one session.
    The message of a group without its merger names the group and says that its reviewers need a review-merger
    directly after it.

### Running a group

13. The steps of a group start at the same time, in the working tree of the run, and each is a step of the run as
    any step is: it has its own number, in the order of the group, its own lines before and after it, its own files
    in the run's directory, its own `timeoutMinutes` and its own outcome. The item after the group starts only once
    every step of the group has ended.
14. Every step of a group is told, in its prompt, that other steps run at the same time in the same working tree, and
    that it changes no file that git tracks and commits nothing, except for the commits of entries of `record.md` that
    `npx agentrite log` makes. A reviewer step of a group that a review-merger merges, by R12, is also told that the
    review-merger merges its review, as 0125's R13 tells the reviewer steps directly before one.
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
    the one the group started on, as it was when the group started. It differs when a commit made since changes a
    file other than the unit's `record.md`, or when the uncommitted change of a path that git does not ignore,
    between the working tree and the commit `HEAD` names, is another than the uncommitted change of that path when
    the group started. An entry that `log` committed leaves no uncommitted change, and a path that was changed before
    the group started, and that the group left as it was, keeps the change it had, so neither is a change of the
    tree. A tree that differs is a warning of the group. It stops no run, changes no exit status and no outcome, and
    the run goes on as it would without it.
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
    the group, in the order of its numbers. When a step of a group stopped the run, the end report gives, in place of
    those of the step that ran last, the summary, the questions, the proposed declines and the blocking findings
    still open of every step of the group that stops the run by the cases of "How a run ends", each under its step's
    number. When a repeat ran out after a group, it gives the blocking findings still open of every step of the group
    whose outcome kept `until` from holding, each under its step's number.
24. A resume of a run that a step of a group stopped, or that a repeat stopped by running out after a group, reruns
    steps of the group, with the same requirements as a first run of the group, and keeps the outcomes of the others,
    which stand as their steps' outcomes. After a stop by a step, it reruns every step that did not end without
    stopping the run. After a repeat that ran out, it reruns every step whose outcome kept `until` from holding. When
    the commit checked out when the resume starts has another tree outside the unit's directory under `changes/` than
    the commit the group started on, the resume reruns every step of the group and keeps no outcome. A reviewer step
    before the group that a review-merger merges with it, by R12, is not rerun. The `--prompt` of the resume goes to
    every step it reruns. A step of a group has, through every resume of the run, the number it had in the run that
    first ran the group: a rerun step runs under that number, and a kept step, which runs under none, is listed by
    it in the resume's end report, as kept. A resume of a resume takes the numbers of its group's steps from there
    too, whether the run it resumes ran a step or kept it. The asks again of the
    rerun steps, and the steps after the group, are numbered after the highest number of the group.

### The documents

25. `COMMANDS.md` gives `agentrite log` a row in its table and a section, with every argument, its refusals and its
    exit statuses by "Exit statuses". Its sections and rows of `approve`, `cancel` and `complete` say that they wait
    for the lock and refuse as R4 gives, and the row of `--prompt` of `orchestrate` and its section say that the
    words go to every step a resume reruns. The rows of `log`, `approve`, `cancel`, `complete` and `orchestrate` in
    the table at the top of `COMMANDS.md` are true of what this unit makes them do.
26. `ORCHESTRATOR.md` says what R11 to R24 say, in its sections on the definition, the outcome of a step, how a run
    ends and what `.orchestrator` holds, and gives a definition that runs two reviewers in a group followed by the
    review-merger.
27. "Replacing a role or the standards" of `SETUP.md` says what R8 and R9 say: that the front matter may hold the
    line, what a role says by it, and that a role without it is not run in a group.
28. "With several reviewers" of `WORKFLOWS.md` gives the reviewers of a round in a group followed by the
    review-merger, and says that they run at the same time.

## Decisions

* **The two roles of `extra-roles/` leave out the `parallelizable` line until the release, which departs from R10.**
  This repository reads its built-in roles from the installed release and its two extra roles from its own files. The
  installed release does not read the line and refuses a role file that holds it, so the line in the extra roles made
  two tests that run the installed release against this repository fail, and the release that reads it cannot be
  published before they pass. The line is optional and a role without it is read as `parallelizable: false`, which is
  what both roles say, so leaving it out changes no behavior. A task adds the line back right before the next release.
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
  an uncommitted `record.md` leaves the reviewer's role file, since the command commits its entry alone whatever else
  `record.md` holds. The front matter stays a hand
  edit, so that the command needs no rules on which status may follow which, which `approve`, `cancel` and
  `complete` keep
* **Only log entries.** Amendments are rare, written once a unit is frozen, and never by steps at the same time, so
  they gain nothing from a command and keep being written by hand. A frozen unit is refused by the command, so that a
  log entry cannot be written where an amendment belongs. A command for amendments can be added when one is needed
* **An entry may be left to its caller to commit.** An entry often belongs in a commit with other changes, as the
  specifier's with its spec, or the implementer's with the status it sets. `--no-commit` lets the caller make that
  commit. The command does not refuse it to a step of a group: no step has a reason to use it there, and one that
  did breaks what its role says by `parallelizable: true`, by leaving `record.md` changed, which the check of the
  working tree shows as a warning
* **The command adds the variant's phrase.** It reads the branch checked out, as the roles do, so the phrase cannot
  be forgotten or misspelled, and no role file has to ask for it
* **The command takes the text whole.** The form of an entry's text belongs to the role file, and commands read some
  of those forms, as the `Blocking findings:` sentence. The command adds the instant, who made it and the role, which
  every entry has, and leaves the text and the subject of the commit to the role, so that no form moves out of the
  role files
* **An entry goes into every version of the record, and nothing else does.** Adding the entry to the commit, the
  index and the working tree alike keeps a staged change staged and an unstaged one unstaged, and a later commit of
  either keeps the entry. The alternative was to refuse while `record.md` had a staged change, as `approve`, `cancel`
  and `complete` refuse while the unit's directory has any uncommitted change. They can, since the human runs them on
  committed documents, but `log` is called while work is under way
* **A commit of an entry holds that entry alone.** A call that found `record.md` changed could have appended and
  committed nothing, but in a group one uncommitted change would then leave the entry of every later step
  uncommitted, against the roles that require it committed. Committing the record as the commit checked out holds it,
  with the entry added, commits every entry whatever else is uncommitted, and puts no change of another under it
* **One lock for every command that writes `record.md`.** `approve`, `cancel` and `complete` read, change and commit
  `record.md` as `log` does, and a cancellation may come on a unit's branch while the unit is in progress, so a lock
  that only `log` took could let one of them overwrite an entry. They share their code with `log`, so taking the same
  lock costs little. An edit by hand cannot take a lock, and is left outside the supported usage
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
* **A group counts as its reviewers for the merger.** 0125 merges the reviewer steps directly before a merger, back
  to the first item that is not one. A group of reviewers before a merger is the same round of reviews, so the
  look-back takes its reviewer steps and goes on past it, and a reviewer step before the group is merged with them,
  as it would be in sequence. The alternative was to merge the group alone and refuse a reviewer step before it,
  which made the two forms of a round mean different things
* **No two steps of a group share a role, harness and model.** 0125 keeps one session per role, harness and model,
  and two steps that ran at the same time cannot continue one session, nor can an ask again or a resume tell which of
  them to continue. Running one model twice in one round adds little, so the definition is refused rather than the
  sessions kept apart by the step's place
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
  asks again, so that it judges what the steps did while they ran at the same time. A commit that changes
  `record.md` alone is taken as one of `log` whatever it changes there, so that a step that edits the status by hand
  and commits it alone is not warned of. Telling the two apart would take reading what each such commit changed, for
  a case no role has a reason to make. The check reads the working tree and not the index: an edit a step makes
  changes the working tree, staged or not, and is warned of, so what escapes is only the staging of a change that
  was there before the group started, which loses nothing
* **One working tree.** The steps of a group work on the same commit in the run's working tree. The alternative was a
  working tree of its own for each step. That needs the project's dependencies installed in each, `.reviews` of the
  project reachable from each, a stable path per step for a harness that keeps its sessions by directory, and the
  record entries of several trees brought together on the unit's branch, which git cannot merge without a conflict,
  since each appends to the end of the same section
* **`until` after a group holds for every step of it.** No step of a group is the last of the round, so `until` is
  judged on all of them, and a round ends only when none of the work done at the same time left what `until` asks
  to be gone. Judging only the last step of the group by its number would make the order of the group decide which
  findings end a round
* **A stop of a group shows and resumes every step it concerns.** A run stopped by one step of a group may hold
  questions, declines and findings of several, and the end report shows them all, each by its step, rather than
  those of the step that ran last, which may have ended well. A resume reruns the steps that stopped the run, or that
  kept `until` from holding when a repeat ran out, so that it always has work to clear the stop, and gives its
  `--prompt` to each. A kept outcome is of the code the group saw, so when the code outside the unit's documents
  changed before the resume, the whole group runs again. A rerun step keeps its number, so that its files and its
  row in the end report are found by the number it had, and the gap a kept step leaves is shown as that step, kept
* **A resume does not reach past the group.** A reviewer step before the group whose review the merger merges with
  the group's is not rerun when the code changed before the resume, and the merger then leaves its review out, as a
  review of other code, and names it, as 0125's merger does. Rerunning from the first merged reviewer would make a
  resume start before the step that stopped, which no resume does today, for a definition that puts a reviewer both
  before and in a group, which nothing needs
* **A failed step lets the others end.** Stopping them at once would throw away work that is nearly done, which the
  resume would have to do again. They end, and the resume reruns only the steps that did not end without stopping
  the run

## Non-goals

* Setting the status, or any other field of the front matter, with `agentrite log`
* Writing an entry of `## Amendments` with `agentrite log`, or with a command at all
* Forbidding `--no-commit` to a step of a group
* Making git commands, or edits by hand of `record.md`, wait for the calls of `log`, `approve`, `cancel` and
  `complete`
* Editing or removing an entry with a command
* Stopping a run when a group changed the working tree, and telling which step of the group changed it
* Warning of a commit of a group that changes `record.md` alone but is not an entry of `log`
* Warning of a step that only stages a change the working tree held before the group started
* Rerunning, on a resume, a reviewer step before a group whose review the merger merges with the group's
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
