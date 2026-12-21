---
kind: task
status: implemented
timestamp: 2026-12-21T13:42:10Z
---

# 0206 Research code in the repository

Research into how the kit behaves in use gets a home in two places: its code in a folder `research/` of this
repository, and its raw data in the private research repository, cloned from
`git@ssh.bitbucket.org:ritenoar/agentrite-research.git`. The number 0206 was used before by a unit that the human
removed from `master` with its history, and this unit is not that one.

## The task

* `research/` at the root of the repository holds a subfolder for each piece of research, named as the piece's
  directory in the research repository is: the date it started and a kebab-case name
* The first piece is `research/2026-12-21-declines-and-run-outs/`, which counts the orchestrator runs that stopped for a
  proposed decline or ran out of rounds, and labels those stops. It holds the six scripts of `prototype/` of the
  research repository's directory of the same name, as commit `53c146e` of the research repository has them:
  `extract.mjs`, `delivered.mjs`, `aggregate.mjs`, `batches.mjs`, `label-sheet.mjs` and `analyse.mjs`, and the
  directory's `rubric.md`. `probe.mjs` and `probe2.mjs` are first counts that `extract.mjs` replaced, and stay out
* The scripts change in two ways, and compute what the prototype computes otherwise:
    * The folder of the projects to read and the directory to write in are arguments, of the scripts that use them. No
      path of a machine is written into them
    * They name no project other than AgentRite. The prototype leaves out one project by name, a linked worktree of
      another. It leaves out instead every project whose `.git` is a file, as a linked worktree's is, since its
      branches are those of the repository it belongs to
* The subfolder has a `README.md` that says what the piece asks, the order in which its scripts are run, what each one
  reads and writes, and which steps are done by hand: the human's labels on the sheet `label-sheet.mjs` writes, and the
  labelling of the batches by a model, one session or subagent per batch, against `rubric.md`
* `AGENTS.md` has a section "Research material" after "Security findings":
    * Research into how the kit behaves in use keeps its code in `research/` and its raw material in the private
      research repository, never in this one, since everything committed here is public. Where it is kept is in
      `CONTRIBUTING.md`
    * The raw material of research into projects other than AgentRite, as their finding texts, their unit names and
      the items labelled, is not committed here
    * Committed text, the files of `research/` among it, holds only aggregates of it, as counts, rates, label shares,
      dates and charts, or an example described without its project, its unit and quoted text. A spec, a record and
      release notes drawn from the research are such text
    * AgentRite's own committed records may be quoted, since they are public. What its own runs and reviews hold under
      `.orchestrator` and `.reviews`, which git ignores, is not public either, so committed text holds only aggregates
      of it or an example described without quoted text
* `CONTRIBUTING.md` has a row for `research/` in "What the repository holds besides the package", and a section
  "Research into the kit in use", in its list of sections, that says: the code of research is in `research/`, a
  subfolder per piece; its raw data is in the research repository, with where that is cloned from, in a directory of
  the same name; the package does not ship `research/`; and what may be committed here from the research is in
  `AGENTS.md`. It does not describe the scripts or their arguments, which the piece's `README.md` does
* In step 2 of `RELEASING.md`, a unit that changes only `research/` and its own directory under `changes/` is on
  neither line of `### What changed`, and is not named in the release notes at all
* `README.md`, `COMMANDS.md` and every other document stay as they are

## Decisions

* **The standards that `research/` is exempt from.** The code of `research/` is exempt from "Code" and "Testing" of
  `standards.md`, and from "Line limit" for code, "Exit statuses" and "Code on the host and what a unit run brings back"
  of `standards.project.md`, and from the rule of `standards.project.md` that `CONTRIBUTING.md` describes every command
  of this repository's own with every argument. The scripts are run by hand, on the developer's own machine, to answer
  one question, and are kept so that the method can be read and run again. Held to those standards, an earlier unit for
  this home grew into a product the human did not want. What still holds for `research/`: "Text" and "Commits" of
  `standards.md`, the wrapping of Markdown that `process.md` asks for, and the rule of "Research material" in
  `AGENTS.md`
* **No unit tests.** The human wanted unit tests where they come cheap. They do not: the scripts read and compute in
  one pass, and making them testable is a restructuring that would be most of the work. Neither mistake made while the
  prototype was built, a field older runs lack and an older wording of a unit's delivery, was in the logic. Both were
  readings of the data, found by checking the counts against the data, which a unit test would not have caught
* **The package.** `files` of `package.json` lists what the package holds, so `research/` stays out of it with no
  change. `npm pack --dry-run` shows no file of it
* **The kind.** A task, since the human made every decision the unit needs
* **Outside this unit.** Once this unit is implemented, `prototype/` is removed from the research repository, so that
  the scripts are kept in one place. That is a commit of the research repository, not of this one

## Log

- 2026-12-21T13:42:37Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, wrote the task record: the code of
  research in research/, a subfolder per piece, starting with the six scripts and the rubric of the research into
  declines and run-outs, changed only to take their paths as arguments and to name no other project; the raw data in the
  research repository; the rule of "Research material" in AGENTS.md; CONTRIBUTING.md describing the arrangement; and
  research-only units left out of the release notes. research/ is exempt from the code and testing standards, with no
  unit tests, as the decisions say. The status is `draft`
- 2026-12-21T14:16:54Z [human] approved the record. The status is `approved`
- 2026-12-21T14:18:58Z [human] decided that the unit is built on master and not on a branch of its own
- 2026-12-21T14:18:58Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, began the work on master, as the
  human decided. The status is `in-progress`
- 2026-12-21T14:21:23Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, built the task in `34c01b9b`. Run
  over the projects of the developer's machine into a scratch directory, `extract.mjs`, `delivered.mjs` and
  `aggregate.mjs` gave the same 416 runs, 143 items with their decisions and 471 deliveries as the prototype's committed
  data, and `batches.mjs` and `analyse.mjs` gave identical files from the same labels. `label-sheet.mjs` gave the same
  sheet but for the labels, and refuses to overwrite one. The worktree rule leaves out the one linked worktree there,
  the project the prototype left out by name. `npm pack --dry-run` lists no file of `research/`. On `34c01b9b`,
  `npm test` passed 3567 of 3571 with 4 skipped and 0 failed, and `npm run check-changes` passed. The status stays
  `in-progress` for the review
- 2026-12-21T14:34:05Z [human] set the unit to implemented by force on `master`, without the checks of the review. The
  status is `implemented`

## Amendments
