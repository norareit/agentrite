# 0150 The context the kit takes at start-up

## Context

Every session of a project that uses the kit starts with the kit's instructions in its context, and a session in a
role starts with its role's file as well. Unit 0121 found out what sessions read by having a subagent search the
transcripts on the host. The counts were per document, not in tokens, nobody checked them by hand, and the search
costs a model run each time. The human wants to know at every release how much context the kit takes, above all when
a session starts and per role, since each role loads different files.

Most of what a session loads at start-up is never a tool call. The harness puts `CLAUDE.md` and its imports, or the
instructions `opencode.json` names, into the context itself, so a count of reads misses it. Two measures cover
start-up:

* What a session of each role loads, counted from the files. This is exact, needs nothing but the repository, and is
  known before a release rather than after sessions have paid for it
* What sessions were observed to take: the input of each run's first call to the model, and the files it read while
  it worked. harness-telemetry, a separate project of the human's that collects the usage of the harnesses on a
  server of their own, is to record this, in its unit 0012

The observed measure exists only on the human's machines. Another developer of the kit has no harness-telemetry, and
for them the release goes on as before, with the counts from the files.

## Requirements

1. A command of this repository, not in the package, prints for each role of the kit, and for a session in no role,
   and for each harness the kit supports, the estimated tokens that such a session loads at start-up: each file with
   its tokens, and the total.
2. What a session loads at start-up is the instruction file of its harness, the files that file makes the harness
   load, which are `process.md`, the standards and the project's `AGENTS.md`, and, for a role, its wrapper and its
   role file. The project's `AGENTS.md` and the harness's instruction file are counted as a project starts with them:
   `templates/project/AGENTS.md`, and the instruction file as `init` writes it.
3. Tokens are estimated as the characters of a file divided by 4, rounded up. The output says that the counts are
   estimates and by which rule.
4. When harness-telemetry's command `harness-usage` is on the `PATH`, the command also prints what was observed since
   a time it is given: per role, with no role as one of them, and per harness, the number of runs, the median of the
   input tokens of a run's first call, and, for a harness whose reads are recorded, for each file of the kit and for
   the project's `AGENTS.md`, the number of whole and of partial reads and their estimated tokens, with the reads of
   every other file summed in one line. A harness whose reads are not recorded is marked so, and shows no reads. It
   takes the data from `harness-usage reads --since <time>`, in the form of "The contract with harness-telemetry"
   below.
5. When `harness-usage` is not on the `PATH`, the command prints the counts of requirement 1, says in one line that
   no observed data is available because harness-telemetry is not installed, and exits with the status of success.
   When `harness-usage` fails or prints what is not of the contract's form, it prints the counts of requirement 1, a
   line that names the failure, and exits with the status of success as well. No step of the kit's process and no
   step of a release waits on harness-telemetry.
6. Step 3 of `RELEASING.md` gives the human, beside the words of the instructions, the output of the command for
   `HEAD` and for the last version tag, with the observed data since that tag's date where it is available.
7. `CONTRIBUTING.md` describes the command in "Commands", with every argument and option and how it finds
   harness-telemetry, and `CONTRACTS.md` holds an entry for the form of "The contract with harness-telemetry".
8. Unit tests cover the counts from the files and the summary of the observed data, with a stand-in for
   `harness-usage`, and the cases of requirement 5.

## The contract with harness-telemetry

`harness-usage reads --since <time>`, with an ISO 8601 time, prints one JSON document to standard output and exits
with 0, or prints the reason to standard error and exits with another status. The document is:

```json
{
  "version": 1,
  "since": "2026-11-01T00:00:00Z",
  "runs": [
    {
      "harness": "claude",
      "project": "/home/someone/projects/example",
      "role": "implementer",
      "started": "2026-11-02T09:15:00Z",
      "first_call_input_tokens": 41200,
      "reads_recorded": true,
      "reads": [
        { "path": "node_modules/agentrite/roles/implementer.md", "whole": true, "tokens": 2210 }
      ]
    }
  ]
}
```

* A run is one main session or one subagent of it, and `runs` holds the runs of every harness that started at or
  after `since`
* `role` is the name of the agent the run was started as, where the harness records one, and `null` otherwise
* `reads_recorded` is false for a harness whose reads harness-telemetry does not record, and its `reads` is then
  empty
* `first_call_input_tokens` is the input, cache read and cache write tokens of the run's first call to the model
* `path` is relative to `project` when the file lies inside it, and absolute otherwise. `whole` is true when the read
  returned the whole file. `tokens` is estimated by the rule of requirement 3
* A field this document does not name may be added without a new `version`. A change to a field it names raises
  `version`, and the command refuses a `version` it does not know, as a failure of requirement 5

## Decisions

- Which files a harness loads, and which files are a role's wrapper and role file, are taken from the kit's own
  description of its harnesses and roles, which `init` and `refresh` use, and are not listed a second time. A list of
  its own would go stale the first time a harness changes how it loads the kit
- The counts from the files are of the tree checked out, so the command run at a tag, by checking it out or from a
  worktree, gives that tag's counts. Step 3 already reads the instructions at `HEAD` and at the tag, and this follows
  it
- The project's `AGENTS.md` is counted as the template and not as this repository's own `AGENTS.md`, since what a
  release changes is what the kit costs a project that starts from it. This repository's own sessions load a longer
  `AGENTS.md`, which the observed data shows
- Files a role file tells the role to read at its start, as the reviewer reads the files of the other roles, are not
  in the counts from the files. Telling them from the prose would be guesswork. They show in the observed reads
- The estimate of 4 characters per token is the same rule harness-telemetry uses, so that the two measures can be
  compared. A tokenizer per model would be more exact, but there is none for every model the harnesses use, and the
  human wants the trend, not the exact count
- A run counts toward the observed data of a role when its `role` is the name of a role of the kit. The runs with no
  role are taken only from projects where a run in the same period had a role of the kit, so that sessions in
  projects that do not use the kit are left out
- A read is of a file of the kit when its `path` is `node_modules/agentrite/<file>` or `<file>`, for a file that the
  package holds. The second form is how this repository reads the kit. Another project with a file of the same path
  at its root, as a `process.md` of its own, would be counted as the kit, which is accepted as a limitation: the
  observed data is a trend, and such a project shows in the counts as a file read far more than in the others
- harness-telemetry is found as `harness-usage` on the `PATH`, with no setting of the kit's own, since the human
  installs it there and another developer has nothing to configure
- The contract is a command's JSON output and not the tables of harness-telemetry's database, so that the database
  can change without the kit, and the kit needs no access to it. harness-telemetry owns the command, and this unit
  states the form the kit relies on
- The command and the release step ask nothing of the human about the counts. The words of the instructions already
  lead to a question when they grow, and a second question on a related number would ask the same thing twice
- This unit can be built before harness-telemetry's unit 0012, with a stand-in for `harness-usage` in the tests. Until
  0012 is implemented, the command takes the branch of requirement 5

## Non-goals

- The cost of a read on the later turns of a session, which pay for it again from the cache. The human chose to count
  each read once to start with
- Reads made with a shell command, as `cat` or `sed -n`. harness-telemetry does not record them in its unit 0012
- Observed reads in harnesses other than Claude Code and OpenCode, which harness-telemetry's unit 0012 does not
  record. Their runs and first calls are in the observed data
- A dashboard. harness-telemetry's unit 0012 adds one
- Counting the context of the harness itself, its system prompt and its tools. It shows in the first call's input,
  and the kit cannot change it

## Beyond the request

1. Make the command one of the kit's, `npx agentrite startup`, so that a project can see what the kit and its own
   standards and `AGENTS.md` cost its sessions. It would cost a section in `COMMANDS.md`, a row in its table and
   tests of the command in a project. Without it, only this repository measures, which is what the request asks
