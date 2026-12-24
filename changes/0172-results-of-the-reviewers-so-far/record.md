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

The three files hold every unit that ran in the orchestrator with more than one reviewer, from 0138 up to and with
0171. The results of later units are logged under `## Log`.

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
* The unit stays open as the log of the comparison of the reviewers, on the human's decision: the results of each later
  set are logged under `## Log` as they come, and not in a unit of their own
* No finding of the security reviewer is read or counted, and no text of any finding is copied, only its id

## Conditions of the comparison

Which reviewer does best can depend on the mistakes the specifier, planner and implementer leave for it to find. With
each new result, log the harness and model of those three roles from the units' records. A change of harness or model in
any role starts a separate comparison, even within the same set of reviewers. Name the units affected and, for a change
during a unit, the first round that reviewed the changed work.

Across the 45 units of sets A to H logged so far, all three roles ran on Claude Code:

* **Specifier:** `claude-opus-5-5` for 39 units. `claude-fable-5-2` wrote the specs of `agentrite` 0160, 0161, 0165 and
  0166 and `agentrite-website` 0020, and the task record of `agentrite` 0167
* **Planner:** `claude-opus-5-5` for all 45, including the decisions that `agentrite` 0139, 0146, 0167 and 0171 and
  `harness-telemetry` 0023 needed no plan
* **Implementer:** `claude-sonnet-5-5` for all 45 through the rounds compared here

Sets C, E and F each mix work specified by Opus with work specified by Fable. Their totals alone cannot show whether the
reviewers would rank the same under both specifiers.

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
- 2026-12-15T01:43:35Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, on the human's decision, keeps the
  unit open as the log of the comparison of the reviewers, so that the results of later sets are logged here rather than
  in units of their own. The decision replaces the line that ended the results at 0171, which was the specifier's choice
- 2026-12-15T01:43:35Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, logged the results of set G, Sol at
  high effort on OpenCode, Codex and Junie beside Astra at high effort on OpenCode, over 10 units, 37 rounds and 82
  blocking findings: 0175 and 0177 of this repository, 0022 to 0025 of `harness-telemetry`, 0010 of `agentrite-herdr`,
  0002 and 0004 of `kurk-club` and 0001 of `agentrite-variants`. Blocking found, found by no other and cost: Sol on
  OpenCode 52, 10, $12.05; Astra on OpenCode 52, 8, $46.49; Sol on Codex 49, 4, $18.17; Sol on Junie 47, 3, $12.30.
  Score per round, without waiting: Astra 5.84, Sol on OpenCode 5.30, Sol on Codex 4.86, Sol on Junie 4.73. Astra found
  5 of its 8 alone in 0022; over the other 9 units Sol on OpenCode led. Of the 82, a pair of Sol on OpenCode with Sol on
  Codex found 69, with Astra 68, with Sol on Junie 66, and all four 82. The rounds waited about 14 minutes in all on
  Codex, 9 on Junie, 1 on Sol on OpenCode and none on Astra. Counted by the script in `.reviews`, which tells two
  reviewers of one harness apart where this unit's script does not, and totalled by `.reviews/total-reviewers.py`. Costs
  are list prices from `harness-usage units`, without $0.91 of single reviews outside the rounds. The four blocking
  findings of 0010 that the human set aside as outside ordinary use count as valid. Without them, Sol on Junie and Sol
  on Codex change places, at 4.57 and 4.54 per round, Astra stays first at 5.76 and Sol on OpenCode second at 5.06, and
  the blocking found are Astra 51, Sol on OpenCode 50, Sol on Codex 46 and Sol on Junie 45
- 2026-12-15T01:43:35Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, noted the change of the set on the
  human's decision, from 2026-12-15 in the six projects with a definition of their own: Sol and Astra on OpenCode beside
  Fable at high effort on Claude Code, as set H. Codex goes as the costliest and slowest Sol. Junie goes so that the
  human's JetBrains credits are spared for trying other implementers in `agentrite-variants`. Set H tests Astra and
  Fable side by side
- 2026-12-15T01:44:59Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, on the human's decision, moves the
  unit to `master`: its branch is merged there, and its later entries and results are made on `master`, as an exception
  to the rule of `process.md` that the work after the approval is done on the unit's branch. The unit stays open for a
  long time while other units of this repository are built, and its log is kept where they all start from
- 2026-12-16T00:19:56Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, logged the first results of set H,
  Sol and Astra at high effort on OpenCode beside Fable at high effort on Claude Code, over 4 units, 15 rounds and 32
  blocking findings: 0179 and 0180 of this repository and 0005 and 0006 of `kurk-club`. Blocking found, found by no
  other, other findings and cost of the reviews of the rounds: Astra 22, 5, 17, $26.14; Sol 19, 5, 10, $6.30; Fable 16,
  4, 20, $38.35. Per blocking finding that is $1.19, $0.33 and $2.40. Score per round: Astra 6.73, Sol 5.30 and Fable
  4.40, Fable's lowered from 5.67 by the 38 minutes the rounds waited on it alone, against 1 on Sol and none on Astra.
  Of the 32, Sol with Astra found 28, Sol with Fable 27 and Astra with Fable 27. Fable was 44% of the units' Claude Code
  usage at list price, $42.81 of $96.26 with a review outside the rounds, and the reviewers 57% of the units' whole
  cost. Counted and totalled as set G was, by `.reviews/total-set-h.py`, without $7.53 of reviews outside the rounds
- 2026-12-16T12:44:50Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, on the human's request, measures the
  sets from now on by `.reviews/reviewer-stats.py`, in place of the score per round: the share of the pool of valid
  blocking findings each reviewer found, what it found alone, cost and minutes waited side by side, an estimate of the
  blocking findings there were from each pair (capture-recapture, Chapman), the order under blocking weights of 2, 3 and
  5 and declined penalties of 1, 2 and 3, and a bootstrap over the units of how often each reviewer comes first. Set G:
  Sol on OpenCode and Astra 63% each, Sol on Codex 60%, Sol on Junie 57%; Sol on OpenCode first in 48% of the resamples
  and Astra in 42%; the pairs estimate 66 to 79 blocking findings against the 82 found, so the estimates are too low to
  read as more than lower bounds; Astra, Sol on OpenCode, Sol on Codex and Sol on Junie under all weights. Set H, 4
  units: Astra 69%, Sol 59%, Fable 50%; Astra first in 83% of the resamples, Fable in 1%; the pairs estimate 32 to 37
  against 32 found; Astra first under all weights, Fable and Sol changing places between weights 3 and 5. No bugfix unit
  or amendment so far traces back to a unit of either set. Every set's findings are graded by the review-merger and by
  an implementer that accepts every finding of the first round, so 6 of 133 findings of set G and 3 of 63 of set H were
  declined or left as a note, and a share of the pool measures recall, not precision
- 2026-12-16T12:58:10Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, on the human's request, counts the
  accepted blocking findings that a test proves, one the implementer logged as failing before the fix, by
  `.reviews/regression-evidence.py`, in place of a check by hand, which needs a memory of each spec that the human does
  not keep. Set G: 27 of 82 are proven, and 4 more only by a batch of failing tests that names no finding per test; per
  reviewer Astra 17 of 52, Sol on OpenCode 15 of 52, Sol on Junie 15 of 47 and Sol on Codex 13 of 49, so 27% to 33%
  each. Set H: 1 of 32, since the implementers of its units seldom logged a test failing before the fix. A finding
  without such a test is not shown false: one on a document or on the process has no test, and the implementers log the
  failure in free words and not always, so the count is a lower bound and differs more between units than between
  reviewers
- 2026-12-16T23:49:58Z [OpenCode, openai/gpt-6.3-astra] as the specifier, recorded the harness and model of the
  specifier, planner and implementer as conditions of the comparison at the human's request. Checked the records of all
  45 units in sets A to H. In ten units Opus also logged work as the implementer, and in 0167 it revised the task as the
  specifier. All those entries came after the last merged review of their unit, so they do not change who produced the
  work compared here
- 2026-12-16T23:58:32Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, logged the results of set H over
  nine units, 32 rounds and 68 accepted blocking findings: agentrite 0179, 0180, 0181, 0185, 0186 and 0187,
  harness-telemetry 0026, and kurk-club 0005 and 0006. Astra found 52 (76%), 18 of them alone, for $55.49, $1.07 per
  blocking finding; Sol 36 (53%), 9 alone, $14.08, $0.39; Fable 30 (44%), 5 alone, $91.38, $3.05, and the human waited
  89 minutes on it against 1 for each of the others. Sol and Astra together found 63 of the 68. Of Fable's five found
  alone, three are missing tests, one a sentence of a role file left stale and one a comment line wrapped unlike the
  rest of its file, none a fault in what the code does. The order is Astra, Fable, Sol under every weight, and Astra is
  first in 98% of the resamples, Fable in none. A test that failed before the fix proves 12 of the 68: Sol 7 of 36,
  Astra 9 of 52, Fable 4 of 30. Fable's reviews took 47% of the units' cost on Claude Code, $95.84 of $205.66, more than
  the specifier, planner and implementer together. The conditions: Opus 5.5 specified and planned every unit, and Sonnet
  5.5 implemented the work the rounds reviewed; Opus also worked as the implementer in agentrite 0179 and 0181 and
  kurk-club 0005 and 0006, in entries all after the last merged review of the unit
- 2026-12-17T00:27:21Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, added agentrite 0189 and 0190 to set
  H, which makes it 11 units and 35 rounds. Neither unit had a blocking finding, so the counts of the last entry hold;
  Fable's rounds cost $93.86 and the human waited 92 minutes on it, without the reviews of 0190, which harness-usage had
  not synced yet. On the human's decision Fable is taken out for the usage of the Claude plan it took, which its five
  blocking findings found alone do not outweigh: set I reviews with Sol and Astra on OpenCode alone, in the six projects
  with a definition of their own, from `8d3f39c7` in this repository
- 2026-12-18T12:56:47Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, logged the first results of set I,
  Sol and Astra on OpenCode: 8 units, 21 rounds and 20 accepted blocking findings, agentrite 0192, 0193, 0196 and 0198,
  agentrite-variants 0003, 0004 and 0005, and kurk-club 0007, three of which had no blocking finding. Sol found 16
  (80%), 7 of them alone, for $6.07, $0.38 per blocking finding; Astra 13 (65%), 4 alone, for $24.33, $1.87. Sol is
  first under every weight and in 89% of the resamples, with the 90% interval of Astra's share from 43% to 79%, so the
  order is not settled on 20 findings. Together with sets G and H, where Astra found as many as Sol or more, Astra still
  finds more over all units, at three to five times the cost per blocking finding. A test that failed before the fix
  proves 11 of the 20: Sol 9 of 16, Astra 6 of 13, more than in set H, since the implementers now log their regression
  runs in the form of unit 0185. The conditions: Opus 5.5 planned every unit and Sonnet 5.5 implemented the work the
  rounds reviewed; Opus 5.5 specified five, Fable 5.2 specified agentrite 0198 and agentrite-variants 0005, and Astra
  specified agentrite 0192, which had no blocking finding. Sol is ahead in both the units Opus specified, 10 to 9 of 13,
  and those Fable specified, 6 to 4 of 7. Astra's work as the implementer of 0192 and Haiku's in kurk-club 0007 came
  after the last merged review or cost nothing
- 2026-12-20T18:43:10Z [Claude Code, anthropic/claude-sonnet-5-5] logged set I again, Sol and Astra on OpenCode: 20
  units and 56 rounds, the 8 units of the entry of 2026-12-18 among them, with agentrite 0199, 0200 and 0203,
  agentrite-variants 0007 to 0010 and marvintpa 0002 and 0004 to 0007 added. Of 76 accepted blocking findings Sol found
  46 (61%), 15 of them alone, for $15.88, $0.35 per blocking finding; Astra 61 (80%), 30 alone, for $68.56, $1.12; 31
  were found by both. Of 126 findings raised, 6 were declined or left as a note. The order of that entry is reversed:
  Astra is now first under every weight and in 98% of the resamples, with the 90% interval of its share from 71% to 87%
  and of the share of Sol from 52% to 70%. A test that failed before the fix proves 38 of the 76: Sol 23 of 46, Astra 29
  of 61. The costs are list prices of the rounds, without $2.77 of reviews outside them. The conditions of the added
  units, by their recorded usage: Fable 5.2 specified them but for agentrite 0203, which Opus 5.5 specified, Opus 5.5
  planned, Sonnet 5.5 implemented and merged the reviews
- 2026-12-24T13:34:58Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, logged set I, Sol and Astra on
  OpenCode, over 18 units, 46 rounds and 53 accepted blocking findings, the 8 of the last entry and agentrite 0199,
  0200, 0203, 0204, 0207 and 0211 and agentrite-variants 0007, 0008, 0009 and 0010. Astra found 42 (79%), 24 of them
  alone; Sol 29 (55%), 11 alone. Astra is first under every weight and in 98% of the resamples. Sol led in the units
  first reviewed on 2026-12-17 and 2026-12-18, 16 to 13 of 20, and Astra in every later unit that had a blocking
  finding, 29 to 13 of 33. Of the units Fable 5.2 specified, Astra found 25 and Sol 15 of 30, and of those Opus 5.5
  specified, Astra 12 and Sol 11 of 22. A test that failed before the fix proves 19 of the 53: Sol 11 of 29, Astra 13
  of 42. The blocking judge, a shadow since unit 0203, judged the rounds of 0204 and 0211: of 9 blocking findings it
  would keep 8, the six Astra raised alone among them, and demote one Sol raised alone. Costs are not given:
  `harness-usage units` stopped at its statement timeout for every period tried, down to one day. The conditions: since
  2026-12-22 the planner runs on Opus 5.6 and the implementer and the review-merger on Sonnet 5.6, which holds for 0204,
  0207 and 0211, where Astra found 8 and Sol 3 of 9; before that Opus 5.5 planned and Sonnet 5.5 implemented the work
  the rounds reviewed

## Amendments
