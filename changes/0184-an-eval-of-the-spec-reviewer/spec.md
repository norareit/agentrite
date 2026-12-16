# 0184 An eval of the spec-reviewer

## Context

A change to `roles/spec-reviewer.md`, and the choice of the model that takes the role, are judged today by impression.
`npm run spec-review-stats`, of unit 0156, counts the spec reviews as they happened, but each period it compares holds
other units, written by other specifiers and reviewed by other models, so a difference between two periods cannot be
told from a difference of the units. This unit adds an eval: a fixed set of draft units, each with the problems it
holds, that a spec-reviewer of the human's choice reviews several times, so that two runs differ only in what the human
changed between them.

What a spec review costs, from the 22 sessions of the spec-reviewer that harness-telemetry recorded on this machine
from 2026-12-13 to 2026-12-15, in this repository and others: 0.9 to 3.2 million tokens, most of them cache reads, and
$0.40 to $2.60 at list price, a session sometimes holding more than one review. In six units of this repository
reviewed by GPT-6.2 Sol and GPT-6.3 Astra in OpenCode, the findings file was saved 2 to 4 minutes after the session
started. Ten units of this repository were first spec-reviewed under the role file as unit 0162 left it, and have that
review's findings file in `.reviews`: 0165, 0166, 0171, 0174, 0175, 0176, 0177, 0179, 0180 and 0181.

The words used below:

* A **case** is a draft unit with its **key**: the **known problems** it holds, each with its kind, and the
  **non-problems**, which look like a finding and are none
* A **trial** is one full spec review of one case by the reviewer under test, and a **run** is the trials of one
  reviewer over a set of cases, each case a number of times
* The **judge** is the model that matches the findings of a trial to the key

## Requirements

- R1: A case is a directory of `spec-review/cases/`, which holds the unit's documents as the reviewer gets them: the
  `spec.md` and `record.md` of a feature or a bug, or the `record.md` of a task, at the status `draft`, with the request
  in the specifier's entry of `## Log` as in any unit and no entry as the spec-reviewer, so that a trial is a full
  review. The case gives besides, in a form `CONTRIBUTING.md` describes:
  its base commit, a commit of this repository; its type, `history`, `planted` or `clean`; whether it is in the quick
  set; and its key. The key gives each known problem an id, its kind, one of the kinds of "What you look for" of
  `roles/spec-reviewer.md`, where it is and what is wrong, and each non-problem an id, where it is and why it is no
  finding
- R2: The unit adds 20 cases:
    - 8 of the type `history`, from the ten units of the Context, a bug's spec and a task's record among them. The base
      commit is the parent of the commit that added the unit's first spec review to its record, and the documents are
      the unit's at that commit. The known problems are the findings of that review that the record shows were fixed or
      recorded as a limitation, each with the kind the finding named, and the case's maker gives one where it named
      none. The findings the human declined are its non-problems
    - 8 of the type `planted`, each an approved spec of this repository into which two to four known problems are put
      on purpose, at the commit that approved it as its base commit, with its record as it was before its first spec
      review.
      Each kind has at least two known problems among them
    - 4 of the type `clean`: two approved specs as they were approved, whose last spec review reported no serious
      finding, and two into which only non-problems are put. The non-problems of the four together hold each case that
      "What you look for" says is no finding: a case the spec places outside the usage it supports, a limitation that
      a decision records, readings that differ only in how the work is done, a form that others read, a requirement
      the human took from "Beyond the request", and a decision recorded with its rationale
    - Over the 20 cases each kind has at least three known problems. The quick set is six of them, two of `history`,
      three of `planted` and one of `clean`, holding each kind at least once
- R3: The reviewer under test can read no key, no other file of `spec-review/`, no file of this repository but those of
  the case's tree, no commit of its history, and no session of a run of this repository. Each trial works in a
  directory of its own outside this repository: a git repository whose one commit, on the default branch that
  `agentrite.json` of the tree names, holds the tree of the case's base commit without `spec-review/`, with the case's
  documents in place of what the tree holds in the unit's directory, and with the dependencies its lockfile pins
  installed. The trial runs in the sandbox, under a project of the eval's own, whose log directory and home volume are
  not those of this repository
- R4: In a trial the reviewer works under the role file the run is given, in place of the spec-reviewer's role file of
  the case's tree, and under every other instruction file as the tree holds it. It is started headless, without
  questions about permissions, with the prompt, the model and the effort that
  `npx agentrite run spec-reviewer <harness> <unit> --headless --skip-permissions --model <id> --effort <level>` of the
  working tree gives the harness. A trial that has not ended after 20 minutes is stopped and counts as failed, and so
  does one whose harness exits with a status other than `0` and one that leaves no findings file
- R5: The findings of a trial are those of its findings file, read by their labels `F<n>` and the kind their heading
  names, as "Reporting" of `roles/spec-reviewer.md` gives them. The judge matches each to the key: the ids of the known
  problems it describes, or the id of the non-problem it is raised on, or none, with a reason in one sentence. A known
  problem is found in a trial when a finding of the trial matches it. The judge gets the case's documents, its key and
  the findings, and nothing else of the trial
- R6: `npm run spec-review-eval -- run --harness <harness> --model <id> [--effort <level>] [--role-file <path>]
  [--quick] [--repetitions <n>] [--label <text>]` makes a run, one trial after another, and prints its report. The role
  file is `roles/spec-reviewer.md` of the working tree when `--role-file` is not given. The cases are all of
  `spec-review/cases/`, or the quick set with `--quick`, and each is reviewed three times, or once with `--quick`, or
  `<n>` times with `--repetitions`. A run holds at most 75 trials, and more is refused. After three failed trials in a
  row the run starts no more and reports what it has
- R7: The report of a run gives:
    - The reviewer's harness, the harness's version, the model and the effort, the role file's path and a digest of its
      content, the cases and the number of trials of each, the judge's harness, model, effort and a digest of its
      prompt, and the judge's agreement at its last calibration, or that it has none
    - For each kind, the known problems over the trials that did not fail, how many of them were found, the share found,
      and how many were found by a finding that names the key's kind
    - For each kind of finding a reviewer may name, the kinds of "What you look for" and `No kind`, the findings that
      match no known problem, and the findings raised on a non-problem
    - The same totals for each type of case
    - The share found and the findings that match no known problem per trial, for each repetition, as the least and the
      greatest over the repetitions, a repetition being the n-th trial of every case
    - The minutes of each trial, from the start of the harness to its end, as their mean and their total, and the
      tokens and the cost at list price, as harness-telemetry records them for the trial's session, as their mean and
      their total, or that they are unknown where harness-telemetry has no record of them. The judge's tokens and cost
      are given apart
    - The failed trials, each with its case and why it failed, which no other number counts
    - A line for each case, with the known problems found and the findings that match no known problem in each trial
- R8: A run keeps, in a directory of its own that git ignores, its settings, a copy of the role file, the report, and
  for each trial its findings file, the judge's matches with their reasons, its minutes, tokens and cost, or why it
  failed. A run is named by the instant it started, with its label after it where it has one, and its report opens with
  that name. `npm run spec-review-eval -- report <run>` prints the report of a run that is kept
- R9: `npm run spec-review-eval -- compare <run> <run>` prints, for each kind and in total, the numbers of R7 of both
  runs, the difference between them and the least and greatest over the repetitions of each, over the cases whose
  documents and key are the same in both runs. It names the cases it leaves out. It refuses two runs whose judges
  differ in harness, model, effort or prompt, naming both
- R10: A calibration item is the findings file of a trial with the human's matches, in the form in which a run keeps
  the judge's, so that the human makes one by copying a trial's matches and correcting them. The items are in
  `spec-review/calibration/`. `npm run spec-review-eval -- calibrate` has the judge match the findings of each item and
  prints: the share of the findings that the judge matched as the human did, the known problems found and the findings
  matching no known problem by the judge's matches and by the human's, and each finding they matched otherwise
- R11: `run` and `calibrate` start no reviewer and no judge until the human has typed, on a terminal, the number of
  trials or of items that the command prints with the reviewer, the role file and the cases. With no terminal on its
  standard input, the command refuses and starts nothing. No option, argument or environment variable starts one
  without it. Nothing else in the repository starts a run or a calibration: neither `npm test`, the change check,
  `npm publish` and what it checks, a git hook, a definition of the orchestrator, nor a step of `RELEASING.md`
- R12: The command runs on the host, at the root of this repository. `report` and `compare` read only what is kept. It
  exits `0` once it printed, and `2` with its usage for a subcommand or an option it does not take, an option without
  its value, a value not of its form and a run of more than 75 trials. It exits `1` when it is not at the root of this
  repository, has no terminal or no confirmation, the sandbox of the eval's project cannot start, a run completed no
  trial, `calibrate` finds no item, a run named to `report` or `compare` is not kept, and two runs to compare have
  different judges, saying which
- R13: The kinds of finding and the reading of a findings file, its labels and the kind each heading names, are in one
  place that `npm run spec-review-stats` and the eval both use, and the test that holds the kinds equal to those of
  `roles/spec-reviewer.md` covers both. The file of `npm run spec-review-stats` moves into `spec-review/`, and the
  command takes, prints and exits as before
- R14: "Commands" of `CONTRIBUTING.md` gives `npm run spec-review-eval` with each subcommand, option, what it prints
  and its exit statuses, the form of a case and of a calibration item, what the developer does once before the first
  run in the eval's project, and what a trial and a full run cost by the figures of the Context. "What the repository
  holds besides the package" holds `spec-review/` in place of `spec-review-stats.mjs`. The package holds neither
- R15: Unit tests cover the counts of R7 from matches given to them, failed trials and repetitions among them, the
  cases `compare` leaves out and its refusal, the agreement of R10, the refusal without a terminal, and what the
  directory of a trial holds and leaves out by R3. A test checks every case of `spec-review/cases/`: its form, that the
  kinds of its key are kinds of the role file, that its base commit exists, and the coverage of R2. An end-to-end test
  makes a run of two cases on a terminal it gives the command, with a stand-in reviewer and a stand-in judge, and checks
  the report, what is kept and `compare`. No test starts a harness or a model

## Decisions

- The supported usage: the kit's maintainer runs the eval on the host, at the root of this repository, with Docker, with
  the harnesses logged in once in the eval's project, and with harness-telemetry installed for the tokens and the cost,
  which are unknown without it. It measures a first, full spec review of a draft unit. The eval keeps the key from a
  reviewer that looks for it by reading files or running commands in its sandbox. It does not defend against a reviewer
  that sways the judge through the text of its findings, nor against a model that has seen the cases in training: this
  repository is public, and its records already give the outcome of every history case
- A script of this repository and not a command of the kit, as the human leans: the cases are this repository's units
  and their base commits its commits, so another project would have no cases to run. Rejected: a command of the kit,
  which needs a case set per project, a section in `COMMANDS.md` and the reading of any project's units
- The eval measures what a reviewer does under fixed conditions, and `npm run spec-review-stats` counts what reviews did
  in practice. The two share the kinds of finding and the reading of a findings file, which are the same knowledge, and
  the definition of the base commit of a history case is that of R2 of 0156 for the words at the first review. Both
  are kept in `spec-review/`, which takes one place at the root of the repository in place of the script that 0156 put
  there alone
- The keys are committed, in the cases. They are then reviewed with the unit that adds or changes them, and kept with
  the base commits they refer to. A clone of this repository in the sandbox holds them, but no reviewer under test works
  in one: R3 gives a trial a directory without them, and without the history, in which the reviewer would otherwise
  find the later versions of the spec it reviews. Rejected: keys outside the repository, which are lost with the
  machine and reviewed by nobody, and encrypted keys, which add a secret and keep out no one R3 does not already
- The reviewer checks statements against the tree of each case's base commit, and not one fixed commit or a fixture.
  The statements of a history draft were about the repository of its time, which a later commit makes true or false
  otherwise, and a later commit holds the unit's own approved spec. A fixture holds no history case, and an unfounded
  statement or an unrecorded exception of a planted case is about this repository's commands and rules
- The eval's project is its own because the sandbox keeps the sessions of every harness, and the logins of some, by the
  project, and every run of this repository's project can read the sessions of the others: a reviewer under test there
  could find the session of the very review a history case comes from. Unit 0181, approved but not built, gives each
  branch's runs their own sessions, but leaves the runs with `--workdir` sharing one directory. The developer logs each
  harness in once in the eval's project, as in any project
- Limitation: the trials of a run share the sessions of the eval's project, so a trial can read the session of an
  earlier trial, of the same case among them. A reviewer has no reason to look there, and nothing detects it if one
  does. See BTR6
- The judge matches, and the human calibrates it, rather than the human matching alone: a full run of 60 trials with
  about five findings each gives some 300 matches, too many to make by hand for every run, and a judge whose agreement
  with the human is never measured is an impression of its own. The calibration items are made by the human from the
  first runs, so the unit adds the command and the form and no items, and the reports say the judge is uncalibrated
  until then. A spot-check of every run is BTR4
- The judge is Claude Code with `claude-opus-5-5` at the harness's default effort, and changes only by a change to the
  eval's files, which `compare` then refuses to set against a run of before. It runs on the host without a tool that
  reads or writes a file or runs a program. It cannot run in the eval's sandbox, since it reads the key and later trials
  would read its sessions there. Limitation: a judge of the same family as the reviewer under test may favour its
  findings, which the calibration can show only where the items hold that reviewer's findings
- The eval reads what a trial leaves in its directory as `AGENTS.md` says code of the kit on the host reads what a unit
  run brings back, except that the findings reach the judge as the text it judges. That is an exception to the rule on
  free text that reaches a harness from such content: judging the findings is the point, the judge has no tool to act
  with, and an instruction in them can at most sway the matches of its own trial, which the supported usage does not
  defend against
- A known problem of a history case is a finding the human accepted, which says it was real. The key holds what the
  first reviewer found and not what it missed, so a finding that matches no known problem may be a real one: the human
  may add it to the key, which changes the case, and `compare` then leaves the case out of a comparison with runs of
  before. Limitation: the history keys favour the model that made the first review, GPT-6.2 Sol or GPT-6.3 Astra for
  all ten units, which is why R7 gives the totals per type of case
- A known problem counts by the kind of the key, whatever kind the finding names, and a finding that matches nothing
  counts by the kind it names, since the key has none for it. Whether the kinds agree is given beside
- The confirmation on a terminal is what keeps the eval from running unasked. A reviewer of this unit, or an agent that
  checks a change, runs the commands it reads of, and gets no terminal. Rejected: an option such as `--yes`, which an
  agent passes as readily as any other, and a rule in `AGENTS.md`, which every session reads and which still relies on
  the agent. So no agent runs the eval, even when asked: it gives the human the command to run
- The limits come from the figures of the Context: 20 cases three times are 60 trials, at most about $160 and some three
  to five hours, and the quick set once is 6 trials, at most about $16 and half an hour. The cap of 75 trials allows 25
  cases three times. The 20 minutes of a trial are five times the longest review observed, and three failures in a row
  stop a run in which the harness is not logged in, which would fail every trial
- The trials run one after another, so that their minutes are comparable and the limits of a provider do not slow some
  of them. Parallel trials are BTR3
- Limitation: the findings are read in the form "Reporting" gives them today. A change to the role file that changes
  the form of a finding's heading is measured once the reading follows it
- The eval reviews the documents as the case gives them, and the request through the record, since that is what a
  spec-reviewer is given. The specifier's role file the reviewer judges against is the tree's

## Non-goals

- Evals of the other roles, and the scoring of the reviewers of code
- Delta reviews, and whether a reviewer says rightly that the documents need no further review
- Measuring a change to the specifier's role file
- Whether the grade a reviewer gives a finding, serious or minor, is right. See BTR1
- Running the eval in a check, a hook, a release or the orchestrator, or by an agent

## Beyond the request

1. The share of serious findings among those that match a known problem and among those that match none, in the report
   and in `compare`. It costs a row of each and a test. Without it, the grades are in the findings files a run keeps
2. A subcommand that drafts a history case from a unit: its base commit, its documents and the findings of its first
   review as candidates for the key. It costs a subcommand and its tests. Without it, a case is made by hand, as the
   cases of this unit are
3. Trials in parallel, by an option. It costs the option and the handling of a provider's limits, and the minutes of
   parallel trials are not comparable with those of one after another. Without it, a full run takes some three to five
   hours
4. A spot-check of each run: the report names a sample of the judge's matches, which the human confirms or corrects,
   and the next report gives the agreement. It costs a subcommand and what it keeps. Without it, the agreement is
   measured only by `calibrate`
5. An estimate of a run's cost before the confirmation, from earlier runs of the same harness and model. It costs the
   reading of the kept runs. Without it, the human estimates from the figures in `CONTRIBUTING.md`
6. A directory of sessions for each trial, so that no trial reads another's. It costs much, since the logins of some
   harnesses are kept with their sessions, and it depends on how unit 0181 is built. Without it, the limitation on
   shared sessions stands
