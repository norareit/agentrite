# 0137 An orchestrator definition of this repository's own, with two reviewers at once

## Context

This repository runs its units through the kit's default definition, which `orchestrator` in `agentrite.json` names
from the installed release: one review per round, in OpenCode on GPT Sol. The human wants this repository's own units
reviewed by two models of two providers in each round, at the same time, and merged into one review, without changing
the default that the kit ships to every project. The definition is therefore this repository's alone and is not
published.

The installed release takes everything this needs: a group of steps run at the same time, the review-merger after it,
and Junie as a harness.

## Requirements

- R1: The repository holds a definition of its own at its root, `orchestrator.project.json`, which is not in the
  package: `files` of `package.json` does not name it, and `npm pack --dry-run` lists it not
- R2: The definition runs the planner in Claude Code on `claude-opus-5-5` at the effort `medium`, and then a repeat of
  at most three rounds, until `no-findings`, of:
    - the implementer in Claude Code on `claude-sonnet-5-5` at the effort `medium`, with the `prompt` of the kit's
      default implementer step
    - a group of two reviewer steps run at the same time: one in OpenCode on `openai/gpt-6.2-sol`, and one in Junie on
      `gemini-4-neon`, each at the effort `high`
    - the review-merger in Claude Code on `claude-sonnet-5-5` at the effort `medium`, directly after the group
- R3: `orchestrator` in this repository's `agentrite.json` names `orchestrator.project.json`, so that
  `npm run kit -- orchestrate <unit>` runs it without `--definition`
- R4: `harnesses` in `agentrite.json` holds `junie`, and `roles` holds `review-merger` with the installed release's
  role file, `node_modules/agentrite/roles/review-merger.md`. The files that `npm run kit -- refresh` writes for them,
  the wrappers of every harness for the review-merger and Junie's wrappers and `.junie/AGENTS.md`, are committed
- R5: The installed release's check of a definition accepts `orchestrator.project.json`: a run of
  `npm run kit -- orchestrate` with it is refused for no fault of the definition
- R6: The table "What the repository holds besides the package" of `CONTRIBUTING.md` lists `orchestrator.project.json`
  and `.junie/`
- R7: The kit's default definition, `orchestrator.json`, and the documents that describe it are unchanged

## Decisions

- The file is `orchestrator.project.json`, named as `sandbox/compose.project.yml` is: the project's own half of what the
  kit otherwise gives. Rejected: changing the root `orchestrator.json`, which is the default the package ships; a file
  under `.agentrite/`, which `refresh` writes and which holds no file a human edits
- The definition becomes this repository's default (R3) rather than a file passed with `--definition` at each run,
  since the request is for the definition this repository runs its units with. A run of the kit's default stays
  possible with `--definition node_modules/agentrite/orchestrator.json`
- The planner and the implementer, their models, efforts and the implementer's `prompt`, and the repeat's `times` and
  `until`, are those of the kit's default, since the request changes only the review. A later change of the default
  does not reach this file, which is the cost of a copy, as for any project that has its own
- The review-merger runs in Claude Code on `claude-sonnet-5-5` at the effort `medium`, as the human chose. It judges no
  finding, so it needs care rather than depth: telling when two reviewers report one problem, keeping the labels and
  the numbering across rounds, and writing its record entry in the form a command reads. Rejected: Opus at `high`, the
  merger of the examples of `ORCHESTRATOR.md`, which costs more than the work needs; a smaller model, whose missed
  duplicate or malformed entry costs a round or stops the run. It shares its model with the implementer, which does no
  harm, since a step of another role has a session of its own
- The id of Gemini 4 Neon in Junie is `gemini-4-neon`, the id the kit's own tests of the Junie wrappers use. Junie
  takes the ids of its own list, and a run with an unknown model exits `0`, as the Junie module of the kit records. The
  implementer therefore confirms the id against Junie's list in the sandbox before the unit is handed over, and records
  that it did
- Junie runs only with a token, which the developer puts in `agentrite/junie-token` under their configuration
  directory, as "Giving Junie its token" of `SETUP.md` gives. Making it is the human's, and outside the unit
- `opencode` stays in `harnesses` and `codex` too: neither is removed, since the default's planner and implementer and
  other uses of the repository still name them

## Non-goals

- No change to the kit's default definition or to what `ORCHESTRATOR.md`, `README.md` or `WORKFLOWS.md` say of it
- No security reviewer and no spec reviewer in the definition: the security reviewer runs only in its own audits, and
  the spec reviewer before the approval, where the orchestrator does not run
- No change to the code of the kit: everything the definition needs is in the installed release

## Beyond the request

1. A test in `npm test` that checks `orchestrator.project.json` with the working tree's check of a definition, so that
   a change of the definition's form that breaks the file fails in the tests rather than at the start of a run. Cost:
   one small test. Without it a broken file is refused at the start of a run, with a message that names the path and
   the fault, and is fixed then
