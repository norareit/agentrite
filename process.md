# Process

This document contains critical instructions for coding agents. Follow these guidelines precisely.

How text, documentation, commits, code and tests are written is in the project's standards, the files
`.agentrite/instructions.md` names. What is specific to a project is in standards files of its own and in its
`AGENTS.md`.

## General guidelines

### Where instructions belong

Agent memory stays on the machine it was written on. Record what would help on another machine, such as a
preference, a convention, a correction or a lesson from debugging, in a committed instruction file. Keep in memory
only what holds for one machine, such as a local preview URL or a locally broken tool. Move a memory that turns out
to hold everywhere into the committed files, and delete it from memory. When in doubt, commit it.

A project's `AGENTS.md` repeats nothing the kit's files state.

A project's rule on what the committed result must look like, which the diff and the commits show, goes in a
standards file. Where things are, which command to run and how an agent acts go in its `AGENTS.md`.

### Verifying reported problems

The agent's shell may run in a sandbox, not on the developer's machine: servers started there are out of reach of
the developer's browser, and commands the developer runs with a `!` prefix run there too. What the agent measures
there, such as a `curl` returning 200, says nothing about what the developer sees.

* When a reported problem does not reproduce, do not answer with measurements from the agent's own environment
* Observe the developer's own browser or ask for the exact error text before forming a theory about the cause
* When the developer repeats that it is broken after it was declared fine, the evidence came from the wrong place: do
  not restate it
* Prefer asking for one decisive detail over running more checks that cannot see the developer's machine

### Messages to the human

* A message to the human that needs something of them, a decision, an approval, an answer, or an action only they can
  take, ends with a numbered list of what it needs, under a line that reads `**Needed from you**`. Nothing of the
  message comes after the list
    * Each item names one thing and can be understood without the prose above it: what is to be decided, approved,
      answered or done, and where a choice is asked for, the options, with the one the agent recommends marked
    * The prose above the list explains, and neither asks nor restates what the list asks
    * A message that needs nothing of the human has neither
    * The rule is on messages, in a session and in the last message of a run without a session, and not on the
      documents an agent writes, such as a spec or a record

### Commits

* Prefix a unit's commits by its kind: `feature-<number>`, `bugfix-<number>` or `task-<number>`
* Leave a commit's author and committer dates to git, setting neither by an option such as `--date` nor by
  `GIT_AUTHOR_DATE` or `GIT_COMMITTER_DATE`

## Changes

Each unit has a directory of its own in `changes/`, named `<number>-<kebab-name>`, whatever harness drives the work.
The number has four digits and is one more than the highest number in the name of any directory there, of any kind.
Directories under an older naming are left as they are, so that references to them still resolve.

An agent asked which units are open, or a unit's status, runs `npx agentrite units --open` or
`npx agentrite units <number>` rather than reading the records.

The human's approval of a unit, its cancellation and its setting to `implemented` are recorded by
`npx agentrite approve <unit>`, `npx agentrite cancel <unit> --reason <text>`, with `--by <unit>` when another unit
did the work or made it moot, and `npx agentrite complete <unit>`. An agent runs one only when the human made that
decision, for a cancellation on the branch they chose, and asked for it to be recorded, and never on its own
judgement. It writes the reason of a cancellation in its own words. The one exception: an agent approves a unit or
sets it `implemented` without the human's decision only in a role that `agentrite.json` delegates that action to, by
the command with `--role` and `--author`. A role that `agentrite.json` delegates it to may also decide a proposed
decline, by `npx agentrite decide`. Its decision then counts wherever this file or a role file asks for or speaks of
the human's decision on a proposed decline, and the last decision on a label in a run holds.

Each unit has a `record.md`, started like its other documents from the kit's `templates/changes/`. A feature
**requires** a `spec.md` and a `plan.md` before it is implemented, a bug **requires** a `spec.md` and has a `plan.md`
only when the fix takes more than a couple of steps, and a task may have only the record.

* `spec.md` states what should be true, and holds no file paths or task order
    * The human may refer to item *n* of a spec's "Beyond the request" as `BTR<n>`, such as `BTR2`: an item of the
      spec of the unit under discussion, never one of a `**Needed from you**` list
* `plan.md` states how the work is done
* `record.md` states what happened

The frontmatter of `record.md` is that of its template: `kind`, `status` and `timestamp` are required, and
`supersedes` names the older unit a unit replaces.

Every entry under `## Log` and under `## Amendments` of `record.md` is a list item, written as these two are:

```markdown
- 2026-10-07T11:51:06Z [human] approved the spec. The status is `approved`
- 2026-10-07T11:52:40Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, began the work. The status is
  `in-progress`
```

* It opens with the timestamp, written bare
* The timestamp of an entry, and the `timestamp` of a record's frontmatter, is the output of
  `date -u +%Y-%m-%dT%H:%M:%SZ` run when the entry or the record is written. It is never estimated, carried over from
  another entry or taken from a local clock
* Then comes who made it, in square brackets: `[<harness>, <provider>/<model>]` for an agent, and `[human]` for a
  human-only action
* Then, for an agent acting in a role, comes `as the <role>`. A human's entry has none
* Then comes the text. On a variant's branch, defined below, an agent's entry and the human's decision on a decline
  name the variant, as "on the variant `opus`". An entry on the unit's branch names none
* In `templates/changes/record.md` the brackets around who made the entry are written as they are, and its other
  brackets mark what is to be filled in

The entries of a section follow one another with no blank line between them, and a new one goes directly after the
last of its section.

Every entry of `## Log` is written with `npx agentrite log <unit> --author <author> [--role <role>] --text <text>`, with
`--message <subject>` to commit it alone or `--no-commit` to commit it with other changes, by an agent and by the human
alike, but for those that `approve`, `cancel`, `complete` and `decide` write. `<author>` is what goes in the square
brackets. The command adds the timestamp, `as the <role>` and, on a variant's branch, the variant's phrase, so the text
holds none of them. An entry of `## Amendments` is written by hand, and names the variant as above.

A unit that is built goes through `draft`, `approved`, `in-progress` and `implemented`, in that order, and may instead
end as `cancelled` from any of the first three. `approved` says the human, or a role delegated the approval, approved
the spec, or for a task its record. An approved unit may be built: a task always, a bug with a `plan.md` or a log entry
that it needs no plan, and a feature with a `plan.md`. Nobody approves a plan.

A unit may be set to `implemented`, whether built by hand or by the orchestrator, once:

* The last review of the run, the last review entry in `## Log` of the run of the branch checked out that is not a
  source review, a review made for merging, was of the work as it stands: neither the commit that added the entry nor
  any since touches a file outside the unit's directory under `changes/`. The entries of a variant's run name the
  variant, and those of the unit's branch name none
* That review lists no blocking finding still open
* Every proposed decline of the run has the human's decision
* Every decline of the run made without the human is of a finding that the last review before
  it did not list as blocking, or is followed by the human's decision on it
* A finding the human decided to be fixed was reviewed after the decision
* Every task in `plan.md` is ticked, where the unit has one

The role files give the forms of the entries of a review, a decline, proposed or not, and the human's decision on it. A
finding accepted and fixed needs no decision of the human, since the review after the fix verifies it. A finding
blocks in exactly two cases:

* A requirement in `spec.md` is false, under the usage the spec says the unit supports and the threat model it
  states. One that fails only outside that usage is not false
* A rule in `process.md` or in the project's standards is broken, and no decision in `spec.md` or `record.md`
  records an exception to it

Every other finding does not block, and neither does a limitation recorded as a decision. A rule of a project's
`AGENTS.md` is neither case, so a finding that rests on one alone does not block. Remove a task that will
not be done, recording the reason in `record.md`, rather than leaving its box open. Once implemented, `spec.md` and
`plan.md` are frozen. Log later small corrections under `## Amendments` in `record.md`, with the timestamp, change,
and reason. For a correction that would make the original record misleading, create a new unit and set
`supersedes:` to the old directory.

An `implemented` unit is never cancelled: undoing its work is a new unit whose `supersedes` names it. A cancelled
unit is frozen as an implemented one is, and what is recorded after the cancellation goes under `## Amendments`. It is
never set back to an earlier status, and taking its idea up again is a new unit whose `supersedes` names it.

Before submitting work, commit it and run the change check, the kit's `scripts/check-changes.mjs`, by the command the
project gives it. A frozen unit is never deleted. The default branch is the one `agentrite.json` at the project's
root names as `defaultBranch`.

A review's findings are saved in full in the ignored `.reviews/<unit-directory>/`, and on a variant's branch in
`.reviews/<unit-directory>--<name>/`, where `<unit-directory>` is the name of the unit's directory without `changes/`
and `<name>` the variant's name, as `.reviews/0012-export-to-csv/` and `.reviews/0012-export-to-csv--opus/`.
`record.md` holds the outcome of each finding, not the review: as log entries while the unit is not frozen, and as
amendments once it is.

Every file of a review there, whichever role saves it, opens with YAML frontmatter that holds `harness`, `model`,
`variant`, empty on the unit's branch and in a review of no unit, `commit`, the commit reviewed, and `kind`, which is
`full`, `delta` or `merged`. A delta review holds `from`, the commit it was compared against, a source review
`merging: true`, and a merged review `sources`, the names of the files of its source reviews, with the commit its
record entry names as `commit`. The file is named `<prefix>-<instant>-<model>.md`. `<prefix>` is the one the role's file
gives, `<instant>` is the output of
`date -u +%Y-%m-%dT%H%M%SZ` run when the file is saved, and `<model>` is the id of the model that wrote the review,
with each `/` and each run of `-` written as one `-`.

A unit may be worked on in more than one variant, each a run of the unit on a branch of its own. A branch whose name
holds `--` is a variant's, and the variant's name is what follows the last `--`, as `opus` for
`feature-0012-export-to-csv--opus`. A role reads its variant from the branch it is on, on the host as in the sandbox.

A role on a variant takes findings only from the files of its variant, and a role on the unit's branch only from
those of the unit's branch.

The spec is written when the human wants the unit described, and any number of units may be `draft` or `approved` at
once. The plan is written only when the unit is next to be built.

Up to and with the approval, the unit's `spec.md` and `record.md` are committed on the default branch, in commits that
hold nothing but that unit's documents. Everything after the approval is done on the unit's branch and never on the
default branch: the plan, the implementation, the record's further entries and a correction of the spec. The one
exception is a cancellation, which is made on the branch the developer is on, the unit's branch, the default branch or
both, at any status a unit is cancelled from. The developer merges or deletes the unit's branch with git, and the
cancellation does neither.

The unit's branch is cut from the head of the default branch when work starts after the approval: with the planning
of a feature or a bug, and with the work of a task. Its name is the prefix of the unit's commits and its directory
name, as `feature-0012-export-to-csv`. A unit run of the sandbox cuts it, and a session on the host cuts it itself.
Commit the change documents first, then the implementation.

## Roles

The work in `changes/` is done in roles, whose files `.agentrite/instructions.md` names. A role's file is read when
the role is taken on, also when the session cannot delegate to a separate agent, and a session taking on several roles
reads each one's file as it takes it on. Work in no role follows this document, the project's standards and the
project's `AGENTS.md` alone.
