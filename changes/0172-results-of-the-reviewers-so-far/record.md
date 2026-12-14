---
kind: task
status: in-progress
timestamp: 2026-12-13T22:20:37Z
---

# 0172 Results of the reviewers so far

Since unit 0138 the orchestrator has run several reviewers per round, in changing combinations, in this repository and
in two sibling projects. What each reviewer found, and what it cost, is spread over ignored files and the telemetry of
one machine. This unit writes it down in its own directory, as the basis for choosing the reviewers. No code of the kit,
no document of it and no orchestrator definition changes.

The task adds three files to this directory:

* `results.md`, the results for a reader, which opens with the tables and holds in this order:
    * One table per project, of `agentrite`, `agentrite-website` and `harness-telemetry`, with a row per unit: the
      release of the kit that ran it, the set of reviewers, the rounds, the valid findings with the blocking ones beside
      them, and the same two numbers per reviewer
    * A table of the sets of reviewers, each with a letter the other tables use, its reviewers as harness, model and
      effort, its units, its rounds and the releases it ran in
    * One table per set, with a row per reviewer: what it found, what no other found, what was declined, the minutes a
      round waited on it alone, its score per round, and per review its new input, cache reads, output and cost
    * A table of Sol on OpenCode, Codex and Junie, over the rounds two of them shared
    * How the numbers are made, and their limits, as below
* `results.json`, the data the tables are made from, with per round the project, the unit, the release, the reviewers
  with their tokens, cost and minutes, and the findings by id with severity, outcome and who raised them
* `score-reviewers.mjs`, the script that collects `results.json` on the host and writes the tables from it. It starts
  from the one that made the earlier overviews, `.reviews/score-reviewers.mjs`

Every unit that ran in the orchestrator with more than one reviewer is in it, from 0138 up to and with 0171, and none
after.

What `results.md` says of its numbers:

* Scores compare only within a set, since a reviewer's score depends on who ran beside it
* Tokens and cost are those of the telemetry, at list prices, and not what a subscription was charged. A model without a
  price shows none, rather than zero
* Most of a total is cache reads, which cost least, so the kinds of tokens are shown apart
* The small models Junie calls beside its main one count as Junie's
* An outcome the record does not state clearly is counted as valid, and the number of those is given

Decided in writing the record:

* It is a task, on the human's decision, though it holds the choices below. It changes nothing a user of the kit meets
* Tokens are matched to a review by project, harness, model and the time of its step. The session trace of release 9.5.0
  ties them exactly, but only from 0171 on. Tried on 0171, the match gave the costs the trace gave for all four
  reviewers, $4.74, $2.62, $2.46 and $0.70, and token totals within 1%. A round whose steps have no times, or whose
  usage is not found, shows no tokens
* `results.json` is committed, since `.reviews`, `.orchestrator` and the telemetry are on one machine. The tables can
  then be made again, and checked by a reviewer, without them
* The unit is built in a session on the host and not in the sandbox, which has neither the sibling projects nor the
  telemetry
* The script has no unit tests, an exception to the standards: it reads past runs once and ships to nobody. It is
  checked by the figures of 0171 above and by making `results.md` again from `results.json` without a difference
* The results end at 0171. A later comparison, as of Sol on three harnesses at once, is a unit of its own that may use
  this script, so that this one can be finished and frozen
* No finding of the security reviewer is read or counted, and no text of any finding is copied, only its id

## Beyond the request

1. The script as a command of this repository, in `scripts/`, with tests and a section in `CONTRIBUTING.md`. It costs a
   feature of its own. Without it, a later comparison runs the script from this directory

## Log

- 2026-12-13T22:20:46Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master`, wrote the record on the
  human's request to keep the results of the reviewers in a unit. Its kind is the human's decision, as are a table per
  project in the directory of the unit, the sets of reviewers and the releases beside the results, and the tokens and
  cost per reviewer. Tried the match of the telemetry by time on every round so far, and checked it against the figures
  of the session trace for 0171. The specifier's choices, which the human has not decided: the three files and their
  form, the results ending at 0171, the comparison of Sol on three harnesses as a later unit, and no tests for the
  script. Open for the human: whether the results of `agentrite-website` go in, since this repository is public, and
  BTR1. The status is `draft`
- 2026-12-13T22:26:00Z [human] decided that the results of `agentrite-website` go in by its name
- 2026-12-14T00:32:52Z [human] decided that BTR1, the script as a command of this repository with tests, stays out of
  this unit
- 2026-12-14T00:32:53Z [human] approved the record. The status is `approved`
- 2026-12-14T00:33:33Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, began the work in a session on the
  host. The status is `in-progress`
- 2026-12-14T00:40:17Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, added `results.md`, `results.json`
  and `score-reviewers.mjs` in `a4c4bb96`: 31 units, 89 rounds and 297 findings. The script started from
  `.reviews/score-reviewers.mjs`, and differs from it in three ways. It takes whether a finding blocks from the merger's
  entry in the record, since the earlier script missed the forms some merged reviews use. It ties each review to its own
  step by the time it was saved, which also gives the times and tokens of the runs before 0142, whose steps `runs` does
  not list. It shows no price for Astra on Codex, to which the telemetry gives a cost of zero
- 2026-12-14T00:40:17Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, left out unit 0014 of
  `agentrite-website` and unit 0008 of `harness-telemetry`: their reviews were merged, but they have no run of the
  orchestrator. The release of a round is read from `package-lock.json` at the commit reviewed, as a run records none
- 2026-12-14T00:40:17Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, checked on `a4c4bb96`: the costs of
  0171 are $4.74, $2.62, $2.46 and $0.70, as the record gives them; every finding has the severity, the outcome and the
  reviewers that the earlier script gives once it reads the record for the severity; the tokens of 275 of the 295
  reviews equal those of the match made while the record was written, and the other 20 are of the runs that match did
  not cover; and `tables` makes `results.md` again from `results.json` without a difference. `npm test`, run before the
  last two lines of the script were rewrapped, reported 3223 tests, none failing and 4 skipped, and
  `npm run check-changes` passes
- 2026-12-14T00:40:17Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, noted a limit for a later use of the
  script: it ties a review to a step by harness and time, so it cannot tell apart two reviewers of one harness in the
  same round, which no round up to 0171 has

## Amendments
