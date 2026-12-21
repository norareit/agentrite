# Declines and run-outs

How often does an orchestrator run stop because the implementer proposed to decline a finding, or because a repeat
ran out of rounds, over time and per unit delivered? And how many of those stops were about a finding that should have
been ignored, as an unlikely case, rather than a real problem?

The raw data and the labels are in the directory of the same name in the research repository, with the command that
made them. What may be committed here from them is in "Research material" of [`AGENTS.md`](../../AGENTS.md).

## The steps

Each script takes the directory of the piece, where it reads and writes, and the first two also take the folder that
holds the projects. A project is a directory of that folder with an `agentrite.json`, and a linked worktree is left
out.

| Step | Script            | Reads                                                                     | Writes                                                         |
|------|-------------------|---------------------------------------------------------------------------|----------------------------------------------------------------|
| 1    | `extract.mjs`     | `.orchestrator/` and the records of `changes/` on every local branch      | `data/runs.json`, `data/items.jsonl`, `data/delivered.json`    |
| 2    | `delivered.mjs`   | The records of `changes/` on every local branch                           | `data/delivered.json`, in the place of the one of step 1       |
| 3    | `aggregate.mjs`   | `data/runs.json`, `data/delivered.json`                                   | `data/daily.json`, and prints the series and a comparison      |
| 4    | `label-sheet.mjs` | `data/items.jsonl`                                                        | `label-these-20.md`, which it refuses to overwrite             |
| 5    | by hand           | `label-these-20.md`                                                       | The human's label after each item                              |
| 6    | `batches.mjs`     | `data/items.jsonl`                                                        | `data/items-with-ids.jsonl`, `batches/batch-<n>.md`            |
| 7    | by a model        | `rubric.md`, `batches/batch-<n>.md`                                       | `labels/batch-<n>.jsonl`                                       |
| 8    | `analyse.mjs`     | `data/items-with-ids.jsonl`, `labels/`, `label-these-20.md`               | `data/labelled-items.jsonl`, `data/weekly-labels.json`         |

```sh
node extract.mjs <folder of projects> <directory of the piece>
node delivered.mjs <folder of projects> <directory of the piece>
node aggregate.mjs <directory of the piece>
```

Steps 1 to 3 can be run again at any time. Steps 4 to 8 label one extraction: running step 6 again over new data
gives the items new ids, so that the labels of step 7 no longer match them.

## The labelling

In step 5 the human labels the 20 items of the sheet, spread over time, by the labels of the sheet. In step 7 a model
labels every item of a batch against `rubric.md`, one session or subagent per batch, reading only the rubric and its
batch and writing one JSON line per item. The first run used Opus, one subagent for each of four batches.
`analyse.mjs` then shows how the model's labels agree with the human's. On the first run they agreed on whether an
item was avoidable or real for 18 of the 20, and the model called both items avoidable that the human called real, so
the human's decisions on proposed declines are the better source for what was real.

## What it counts

* A run stopped for a decline or ran out by the line of its end in `state.json`, since the field `ranOut` is missing
  from older runs
* A unit is delivered at its first log entry that sets it to implemented, in either wording the kit has used, read
  across the lines the entry is wrapped on
* The human's decision on a proposed decline is matched by its label and variant, at or after the start of the run
* The final review of a round is the review-merger's outcome where the run has one, and otherwise the reviewer's
* `aggregate.mjs` compares one reviewer with several over the weeks from 2026-12-07 to 2026-12-20, when both ran
