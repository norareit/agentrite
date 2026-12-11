# 0150 The context the kit takes at start-up

## Context

Every session of a project that uses the kit is meant to take in the kit's instructions before it starts its work,
because its harness loads them or because what the harness loads tells it to read them, and a session in a role its
role's file as well. Unit 0121 found out what sessions read by having a subagent search the
transcripts on the host. The counts were per document, not in tokens, nobody checked them by hand, and the search
costs a model run each time. The human wants to know at every release how much context the kit takes, above all when
a session starts and per role, since each role loads different files.

Most of what a session takes in at start-up is never a call of a read tool. Claude Code puts `CLAUDE.md` and its
imports into the context itself, and OpenCode the files `opencode.json` names. Codex and Junie load instructions that
tell the agent to read `process.md` and the standards, which it then does with a command of its own. Two measures
cover start-up:

* What a session of each role is expected to take in before it starts its work, counted from the files. It needs
  nothing but the repository, and is known before a release rather than after sessions have paid for it
* What sessions were observed to take: the input of each run's first call to the model, and the files it read while
  it worked. harness-telemetry, a separate project of the human's that collects the usage of the harnesses on a
  server of their own, is to record this, in its unit 0012

Both measures are for following one harness over time, so that a change to the kit that makes its sessions take in
more shows as a step in that harness's figures. They are not for comparing harnesses: each loads and reads the
instructions in its own way, and Codex and Junie read `process.md` and the standards only after their first call, so
the first call of their runs holds less of the kit than that of Claude Code or OpenCode for the same instructions.

The observed measure exists only on the human's machines. Another developer of the kit has no harness-telemetry, and
for them the release goes on as before, with the counts from the files.

## Requirements

1. A command of this repository, not in the package, prints for a revision it is given, `HEAD` when it is given
   none, for each of the roles that this repository's `agentrite.json` names, for a session in no role, and for each
   harness the kit supports, the estimated tokens that such a session is expected to take in before it starts its
   work: each file or text with its tokens, and the total. The files are read as they stand at that revision. A
   role's file is the one that the revision's `agentrite.json` names for the role, or, at a revision whose
   `agentrite.json` has no `roles` or that has no `agentrite.json`, the one that the `agentrite.json` checked out
   names. A role that the `roles` of the revision's `agentrite.json` do not name, or whose file is not there, is shown
   as not in the kit at that revision, with no figures.
2. What a session is expected to take in before it starts its work is the text its harness loads into the context
   and the files that text tells the agent to read before anything else: the text of the harness's instruction file,
   as the `developer_instructions` of Codex or `.junie/AGENTS.md`, `process.md`, the standards, the project's
   `AGENTS.md` and, for a role, the role file, with the wrapper and the opening words of the prompt where the start
   gives them. Configuration that does not reach the model, as `opencode.json`, is not counted. The project's
   `AGENTS.md` and the harness's instruction file are counted as a fresh project gets them from `init`.
3. A role's start is counted as `agentrite run` makes it. Where a start of the role as a subagent takes in other
   text, as the wrapper of Codex and Antigravity CLI, which `agentrite run` does not load, that text and the total of
   such a start are given beside it.
4. Tokens are estimated as the characters of a text divided by 4, rounded up.
5. Before any figure, the output says in a few lines that the counts from the files and the tokens of reads are
   estimates by the rule of requirement 4, that the tokens of a first call are as the harness reported them, and
   that all of them are for following one harness over time and not for comparing harnesses, and why.
6. When harness-telemetry's command `harness-usage` is on the `PATH`, the command also prints, under the statement of
   requirement 5, what was observed since a time it is given: per role, with no role as one of them, and per harness,
   the number of runs, the median of the input tokens of a run's first call, and, for a harness whose reads are
   recorded, for each file of the kit and for the project's `AGENTS.md`, the number of whole and of partial reads and
   their estimated tokens, with the reads of every other file summed in one line. A harness whose reads are not
   recorded is marked so, and shows no reads. A harness whose start by `agentrite run` names the role only in the
   prompt, as Codex and Antigravity CLI, is marked as one whose main sessions started in a role are counted under no
   role, while its subagents count under their role where the harness records one. A run is of the kit's harness
   that its `harness` names by the list of "The contract with harness-telemetry", so that a harness's observed data
   and its counts from the files are under one name, and a run of a name the list does not hold is shown under that
   name, with no mark. It takes the data from
   `harness-usage reads --since <time>`, in the form of "The contract with harness-telemetry" below.
7. When `harness-usage` is not on the `PATH`, the command prints the counts of requirement 1, says in one line that
   no observed data is available because harness-telemetry is not installed, and exits with the status of success.
   When `harness-usage` fails or prints what is not of the contract's form, it prints the counts of requirement 1, a
   line that names the failure, and exits with the status of success as well. No step of the kit's process and no
   step of a release waits on harness-telemetry.
8. Step 3 of `RELEASING.md` gives the human, beside the words of the instructions, the output of the command for
   `HEAD` and for the last version tag, with the observed data since that tag's date where it is available, and the
   agent that gives it says, as the output does, that the figures follow a harness over time and do not compare
   harnesses.
9. `CONTRIBUTING.md` describes the command in "Commands", with every argument and option and how it finds
   harness-telemetry, and `CONTRACTS.md` holds an entry for the form of "The contract with harness-telemetry".
10. Unit tests cover the counts from the files, at `HEAD` and at an earlier revision, the summary of the observed
    data, with a stand-in for `harness-usage`, and the cases of requirement 7.

## The contract with harness-telemetry

`harness-usage reads --since <time>`, with an ISO 8601 time, prints one JSON document to standard output and exits
with 0, or prints the reason to standard error and exits with another status. The document is:

```json
{
  "version": 1,
  "since": "2026-11-01T00:00:00Z",
  "runs": [
    {
      "harness": "claude-code",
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

* `harness` is `claude-code` for Claude Code, `opencode` for OpenCode, `codex` for Codex, `junie` for Junie and
  `antigravity` for Antigravity CLI, the names harness-telemetry's unit 0012 records
* A run is one main session or one subagent of it, and `runs` holds the runs of every harness that started at or
  after `since`
* `role` is the name of the agent the run was started as, where the harness records one, and `null` otherwise
* `reads_recorded` is false for a harness whose reads harness-telemetry does not record, and its `reads` is then
  empty
* `first_call_input_tokens` is the input, cache read and cache write tokens of the run's first call to the model
* `path` is relative to `project` when the file lies inside it, and absolute otherwise. `whole` is true when the read
  returned the whole file. `tokens` is estimated by the rule of requirement 4
* A field this document does not name may be added without a new `version`. A change to a field it names raises
  `version`, and the command refuses a `version` it does not know, as a failure of requirement 7

## Decisions

- The supported usage: the kit's maintainer runs the command on the host, in this repository, at a release and
  whenever they want the figures in between. harness-telemetry is optional, and without it the command gives the
  counts from the files alone. Other projects are not served, which `BTR1` would change
- The files are read at the revision given, as step 3 reads the words at `HEAD` and at the tag, so that a tag made
  before the command existed can still be counted. Which files a harness loads and how a role starts are those of the
  kit checked out, not of the revision. A role's file is the one the revision's `agentrite.json` names, since a role
  whose file moved, as `spec-reviewer` from `extra-roles/` to `roles/`, is still in the kit at a revision before the
  move, and the comparison of step 3 would otherwise show it missing at the tag of every release after such a move.
  A revision before the kit let a project name its roles, whose `agentrite.json` has no `roles` or which has no
  `agentrite.json`, as `v7.0.0` to `v7.2.0`, takes the paths checked out, since its roles were the kit's own then.
  Where a harness changed how it loads the kit since the revision, the count at
  the revision follows the newer way, which is accepted as a limitation, since the figures compare the instructions
  and such a change is rare and shows in the observed data. A role that the revision does not have is shown as such
  rather than left out, which would read as a total that went down, or the revision refused, which would lose the
  other roles
- The counts from the files are of the text a session is expected to take in, not of its first call. They count what
  a harness loads and what the loaded text has the agent read before its work, whether or not that happens before
  the first call, because what the kit can change is that text. The first call holds the harness's own context as
  well, and in Codex and Junie less of the kit, which is why it is a trend within a harness and nothing more
- A role's start is the one `agentrite run` makes, since that is how the kit's orchestrator and its unit runs start a
  role. A start as a subagent is shown where it differs, as for Codex and Antigravity CLI, whose subagents load the
  wrapper while `agentrite run` names the role in the opening words of the prompt
- The roles are the seven of this repository's `agentrite.json`, the five the package ships and `spec-reviewer` and
  `security-reviewer`, since the release is of this repository, unit 0121 measured six of them, all but
  `review-merger`, which came after it, and other projects of the human's use `spec-reviewer` too
- The project's `AGENTS.md` is counted as a fresh project gets it and not as this repository's own `AGENTS.md`, since
  what a
  release changes is what the kit costs a project that starts from it. This repository's own sessions load a longer
  `AGENTS.md`, which the observed data shows
- Files a role file tells the role to read at its start, as the reviewer reads the files of the other roles, are not
  in the counts from the files. Telling them from the prose would be guesswork. They show in the observed reads
- The estimate of 4 characters per token is the same rule harness-telemetry uses, so that the two measures can be
  compared. A tokenizer per model would be more exact, but there is none for every model the harnesses use, and the
  human wants the trend, not the exact count
- A run counts toward the observed data of a role when its `role` is the name of one of the seven roles. Every other
  run has no role, whether its `role` is `null` or the name of an agent of the harness's own, as OpenCode's `build`
  or Junie's `main`. The runs with no role are taken only from projects where a run in the same period had one of the
  seven roles, so that sessions in
  projects that do not use the kit are left out
- A read is of a file of the kit when its `path` is `node_modules/agentrite/<file>` or `<file>`, for a file that the
  package holds. The second form is how this repository reads the kit. Another project with a file of the same path
  at its root, as a `process.md` of its own, would be counted as the kit, which is accepted as a limitation: the
  observed data is a trend, and such a project shows in the counts as a file read far more than in the others
- The harnesses whose runs in a role are counted under no role are told from the kit's own description of how
  `agentrite run` starts a role in each, and not from harness-telemetry, which records only what the harness does
- The times of the document are those `harness-usage` prints, whole seconds or seconds with milliseconds. A time with
  more digits after the seconds than a clock gives, as more than 15, is outside the supported usage, and two such
  times of one instant may compare as different, which is accepted as a limitation: no producer prints them, and the
  figures are a trend
- harness-telemetry is found as `harness-usage` on the `PATH`, with no setting of the kit's own, since the human
  installs it there and another developer has nothing to configure
- The contract is a command's JSON output and not the tables of harness-telemetry's database, so that the database
  can change without the kit, and the kit needs no access to it. harness-telemetry owns the command, and this unit
  states the form the kit relies on
- The command and the release step ask nothing of the human about the counts. The words of the instructions already
  lead to a question when they grow, and a second question on a related number would ask the same thing twice
- This unit can be built before harness-telemetry's unit 0012, with a stand-in for `harness-usage` in the tests. Until
  0012 is implemented, the command takes the branch of requirement 7

## Non-goals

- The cost of a read on the later turns of a session, which pay for it again from the cache. The human chose to count
  each read once to start with
- Comparing harnesses with each other, by either measure. The output says so, by requirement 5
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
