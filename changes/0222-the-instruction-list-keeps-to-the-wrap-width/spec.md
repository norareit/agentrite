# The list of the instruction files keeps to the wrap width

## Context

`refresh` and `init` write `.agentrite/instructions.md`, the list of the instruction files in use, with one line for
each file. The line holds the path twice, as text and as a link, so a path of some length makes it longer than the
`wrapWidth` of `agentrite.json`. A role that an extension ships has such a path. `SETUP.md` gives a project that wants
its Markdown wrapped the configuration of rumdl for it, and with a hook that checks it, as this repository has, the file
the kit wrote is refused.

## Observed behavior

With `wrapWidth` 120 and the role `blocking-judge` at `node_modules/agentrite-noar/roles/blocking-judge.md`, the kit
9.9.0 writes this line of 129 characters:

```markdown
* blocking-judge: [`node_modules/agentrite-noar/roles/blocking-judge.md`](../node_modules/agentrite-noar/roles/blocking-judge.md)
```

`npx rumdl check` reports it by MD013. `npx rumdl fmt` breaks it after the colon, and the next `refresh` reports
`refreshed .agentrite/instructions.md` and writes the long line back, so the file has to be formatted after every
refresh.

## Expected behavior

An item too long for `wrapWidth` is written broken after its colon, as rumdl breaks it, and a refresh leaves it so:

```markdown
* blocking-judge:
  [`node_modules/agentrite-noar/roles/blocking-judge.md`](../node_modules/agentrite-noar/roles/blocking-judge.md)
```

## Steps to reproduce

1. In a project with the kit 9.9.0, `wrapWidth` 120 and the `.rumdl.toml` of "Using Prettier or another formatter" in
   `SETUP.md`, run `npm install --save-dev agentrite-noar`
2. In `agentrite.json`, name `agentrite-noar` in `extensions`, and in `roles` the role `blocking-judge` at the path
   above
3. Run `npx agentrite refresh` and `npx rumdl check .agentrite/instructions.md`: it reports the line of the role
4. Run `npx rumdl fmt .agentrite/instructions.md` and `npx agentrite refresh`: the line is long again

## Root cause

Reproduced by the steps above, and by calling `instructionsList` of the working tree with that role. `listItem` in
`scripts/agentrite-instructions.mjs` writes each item on one line whatever its length, and `instructionsList` is not
given `wrapWidth`. The tests hold the lines to 120 characters only for the default paths and short ones, the longest
of which gives 116.

## Fix description

The list is written with the project's `wrapWidth`, and an item that does not fit on one line at that width is broken
after its colon, its link on a second line indented by two spaces.

## Requirements

- R1: An item of the list, of the process, the standards or a role, whose one line is longer than `wrapWidth` is
  written on two: `* <name>:` with no space after the colon, and the link, indented by two spaces
- R2: An item whose one line is no longer than `wrapWidth` is written as it is today. The list of a project with the
  default paths and `wrapWidth` 120 does not change by a byte
- R3: With `wrapWidth` `null`, every item is on one line
- R4: `init` and `refresh` alike write the list so. A `refresh` after a `refresh`, or after `rumdl fmt` with the
  configuration of `SETUP.md` ran on the list, reports the file as up to date and does not change it, for the example of
  the Observed behavior
- R5: C26 of `CONTRACTS.md` gives the form with the broken item and names `wrapWidth`, and the documents that say what
  `wrapWidth` is for, `SETUP.md` and `COMMANDS.md`, say that it holds for the items of the list too
- R6: Regression tests: one of R1 with the example of the Observed behavior, seen failing without the fix, one of an
  item of exactly `wrapWidth` characters and one a character longer, one of R3, and one of R4 through the command
  `refresh`, run twice

## Decisions

- The usage this unit supports: a project with a role or a standards file at a path long enough to pass its `wrapWidth`,
  as a role of an extension under `node_modules`, that may wrap its Markdown by the configuration `SETUP.md` gives
- The form is the one rumdl gives the line, so that neither tool undoes the other. The meaning of the Markdown is the
  same, an item with a name and a link
- The kit breaks the line and does not ask projects to leave the file out of their formatter, since it already writes
  the entries of `record.md` at `wrapWidth`, and a file it writes should pass the configuration it recommends
- A link that is itself longer than `wrapWidth` stays whole on its second line, since a path cannot be broken. That is a
  limitation: a check of line length may still report it

## Non-goals

- The width of the role wrappers and of the other text the kit writes
- Another formatter than rumdl, and another configuration of it than that of `SETUP.md`

## Beyond the request

1. The two fixed paragraphs of the list, whose longest line has 116 characters, broken at `wrapWidth` too. It costs
   wrapping them by the function the kit has for it, and tests at another width. Without it, a project with a
   `wrapWidth` from 100 to 115 that checks the file is still refused, sees it at once from the message, and has to
   format the file after each refresh
