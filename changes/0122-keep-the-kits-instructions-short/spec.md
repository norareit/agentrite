# 0122 Keep the kit's instructions short

## Context

Unit 0121 trimmed `process.md`, the standards, the role files, the templates and this repository's `AGENTS.md` and
`CLAUDE.md`, from 16707 words to 14387. The same files held 14672 words at `v8.5.0`, so the 2035 words they grew by
from that release to the start of 0121 were gone again. This unit keeps them short from now on.

What 0121 found about the growth:

- Most of it came from a few units that changed the rules of the record and the reviews: 0117 added 724 words, 0118
  398 and 0107 324. Each stated its rules in several role files at once, and 0117 in `process.md` too
- The text grew in five ways: a rule stated in `process.md` and again in each role file; a role file listing what
  `process.md` holds, a list that has to follow every change to it; reasons beyond the one that guides; examples
  longer than their form needs; and an instruction to read whole documents where a trigger, a change touching what
  a document covers, would do
- Shortening can weaken a rule. Four of the five blocking findings of 0121's review were rules its own trim weakened:
  a condition dropped, a ban narrowed to the case of its example, a ban turned into a description, a rule that held
  always made conditional, a preference turned into an order, and a precondition lost. The walk with the human part
  by part missed them. The reviewer found them by checking the text against the units that wrote it, found by
  `git log -S`
- The counts can be rebuilt from git at any time. 0121 counted every commit from `v8.5.0` to its start after the fact

Today "The length of the kit's instructions" of `AGENTS.md` asks every unit that changes `process.md`, `standards.md`
or a role file to log `wc -w` before and after, and the reviewer to put every growth to the human under
`**Needed from you**`. 0121 shows the cost: the rule asked its reviewer to put to the human a growth of 10 words of
`templates/changes/record.md` that the human had already decided. The human wants no question per unit. They want a
rule on writing these files short, and a look at their growth at each release, with the means to stop a release that
grew too much and trim first.

## Requirements

1. No unit logs `wc -w` of a file in scope for its length, and no unit asks the human to decide on the growth of one.
   The reviewer puts no growth under `**Needed from you**`, and the orchestrator gives no item for it
2. `standards.md` holds the rule that an instruction file says each thing once, in the fewest words that keep its
   meaning, its context and its strength. Shortening a rule keeps what it applies to, its conditions and its
   strength: a ban stays a ban whoever it is aimed at, a preference stays a preference, a rule that holds always is
   not made conditional, and an example does not become the rule
3. This repository's `AGENTS.md` holds the practices for the kit's own files in scope:
    * a rule every role follows is stated once, in `process.md`, and a role file points to it rather than restating it
    * a file does not list what a file every session loads holds. It may describe another file as the trigger to read
      it
    * a rule carries a reason only where the reason guides how it is applied
    * an example is no longer than its form needs
    * a file asks for the part of a document a change touches to be read, and not the whole document
    * a unit that shortens or rewords text in a file in scope checks the change against the requirements of the units
      that wrote the text, found by `git log -S`, and names those units in its record
4. "The length of the kit's instructions" of `AGENTS.md` keeps its rule that, before a finding is settled by text in a
   file in scope, the specifier says what goes wrong at runtime without it, and settles it in the unit's `spec.md`
   where nothing that matters goes wrong
5. At step 3 of `RELEASING.md` the agent gives the human, for each file in scope, `wc -w` at the release and at the
   previous release's tag, and the total of each. Where the total grew, it names the units that added the most words,
   by `wc -w` before and after each commit between the two, and asks the human whether to release or to trim first.
   Where the total did not grow, it gives the counts and asks nothing about them. When the human decides to trim
   first, the release stops at step 3: nothing of it is committed, and the section of `CHANGELOG.md` written in step
   2 is discarded, since the release made after the trim holds the trimming unit too

## Decisions

- The files in scope are those of 0121: `process.md`, `standards.md`, `AGENTS.md`, the files under `roles/` and
  `extra-roles/`, the templates under `templates/changes/`, `templates/project/AGENTS.md`,
  `templates/project/CLAUDE.md` and this repository's `CLAUDE.md`. `AGENTS.md` names them once, and step 3 of
  `RELEASING.md` points to it
- The rule of requirement 2 is in `standards.md`, since saying each thing once without weakening it holds for every
  project's instruction files, and it is short. The practices of requirement 3 are in this repository's `AGENTS.md`,
  since they name the kit's own files, as `process.md` against the role files, and would need rewording in another
  project. The words added to `standards.md` are paid for by every session of every project, which is why the rule
  there stays general and the detail goes to `AGENTS.md`, which only this repository loads
- The practices of requirement 3 are the five ways the files grew in 0121, turned around, and the check that found
  what 0121's own trim weakened. A general rule to write short invites shortening, and the check against the units
  that wrote the text is what kept 0121's shortening from losing rules
- Units no longer log `wc -w`. With no question attached the counts are noise in every record, and git holds them for
  any commit, as 0121 showed for `v8.5.0`
- The look at the growth is at the release, in step 3 of `RELEASING.md`, where the human already reads what changed
  since the last release and nothing is committed yet. The release is where growth can be stopped before it reaches
  every project that updates, and stopping it stops no orchestrator run. A count of units since the last look was the
  other candidate. It needs a record of when the human last looked, which the release tag already is
- The question is asked only when the total grew, since otherwise its answer is obvious. On "trim first" the release
  notes are discarded rather than kept uncommitted: the release after the trim holds one unit more, and step 1 asks
  for a clean working tree

## Non-goals

- A hard limit on the words of a file, or code that refuses a unit or a release for growth. The human decides at each
  release from the counts, and no unit or orchestrator run is stopped for growth
- Trimming the files. 0121 did that
- Rules on the length of the documents for readers, as `README.md` or `COMMANDS.md`. They are read when needed, not
  loaded by every session

## Beyond the request

1. A command of this repository, as `npm run words`, that prints the counts and the units of requirement 5. It costs a
   script and its tests. Without it the agent runs `git` and `wc -w` by hand at step 3, once per release, and a
   mistake there is seen by the human reading the counts and costs a recount
