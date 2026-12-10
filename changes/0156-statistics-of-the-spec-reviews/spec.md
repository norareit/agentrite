# 0156 Statistics of the spec reviews

## Context

Unit 0148 changed the spec-reviewer and the specifier so that spec reviews end sooner and specs grow less in review.
The spec-reviewer of this repository followed 0148 from 2026-12-10T11:11:09Z, when 0148 reached `master`. The
specifier did not until release 9.2.0, tagged at 2026-12-10T21:09:25Z, since this repository runs the specifier of
the installed release. The human wants to compare the spec reviews after that release with those before it.

A script run once for this gave the baseline below, over the units whose first spec review falls in each period. It
lives in a scratch directory and is lost when that is cleared, and it is in a language the repository has no other
code in.

| | Before 11:11:09Z | From 11:11:09Z to the release |
|---|---|---|
| Units | 19 | 5 |
| Spec reviews per unit | 2.5 | 3.0 |
| New findings per unit | 9.5 | 7.6 |
| New findings of the first review | 6.3 | 5.2 |
| New findings of a second review | 2.8, over 16 reviews | 2.4, over 5 reviews |
| New findings of a later review | 1.2, over 13 reviews | 0.0, over 5 reviews |
| Growth of the spec, first review to approval | +31%, from +11% to +62% | +33%, from +8% to +58% |
| Missing decisions among the new findings | 45% | 29% |

## Requirements

- R1: `npm run spec-review-stats` prints a line for each unit in `changes/` whose `record.md` holds an entry of
  `## Log` as the spec-reviewer, in the order of the units' numbers. The line gives the unit's directory name, the
  number of its spec reviews, the number of new findings of each review in their order, the number of findings
  reported again, the words of `spec.md` at its first review and at its approval with the growth between them in
  percent, and the unit's status
- R2: The numbers of R1 are taken as follows:
    - A spec review is an entry of `## Log` as the spec-reviewer
    - Its findings are the labels `F<n>` of the headings of its findings file, the file of `.reviews` the entry names.
      Where that file is not there, they are the labels the entry names, as `F1 to F8` or `F6 and F7`
    - A finding is new unless an earlier review of the unit has its label. A review after the first whose lowest label
      is `F1` numbered its findings afresh, and its findings are all new
    - The kind of a new finding is the first kind of finding of the spec-reviewer's role that its section of the
      findings file names, and `unlabelled` when it names none. A finding whose review has no findings file has no kind
    - The words of `spec.md` at the first review are those of the commit before the one that added the review's entry.
      The words at the approval are those of the commit that added the first entry of the approval after the first
      review. A unit not approved after its first review has no growth
- R3: The command takes `--split <instant>`, an instant in the form of an entry of `## Log`, any number of times. The
  instants divide the units into periods by the instant of their first spec review, a unit whose first review is at
  an instant belonging to the period that starts there. Without `--split` there is one period. For each period that
  holds a unit, the command prints after the lines of R1: the instants it runs from and to, the number of units, and
  the means per unit of the spec reviews, of the new findings and of the new findings of the first review, the mean
  of the new findings of a second review and that of a later review, each over the reviews of its kind there are and
  with their number, the mean, the least and the greatest growth with the number of units that have one, and the count
  and share of each kind among the new findings
- R4: The command reads `changes/`, `.reviews/` and git, and writes nothing. It exits `0` when it printed. It exits
  `2` with its usage for an option it does not take, `--split` without a value, and a value of `--split` not of the
  form of an instant. It exits `1` when it is not run at the root of a git repository that holds `changes/`, saying so
- R5: "What the repository holds besides the package" in `CONTRIBUTING.md` holds the command's file, and "Commands"
  of `CONTRIBUTING.md` gives the command, its option, what it prints and its exit statuses, with the instants that give
  the baseline of the Context as its example. The package does not hold the command
- R6: Unit tests cover the reading of R2, from findings files with headings in each form the reviews of this
  repository use, as `### F1. `, `## F1: ` and `### F1: `, a review that numbered afresh, a review without a findings
  file and a unit not approved, and the periods and means of R3. An end-to-end test runs the command on a git
  repository it makes, with units reviewed in two periods, and checks what it prints with `--split` and its refusals

## Decisions

- The supported usage: the kit's maintainer runs the command on the host, at the root of this repository, whose
  records hold entries in the form `process.md` gives. Only this repository's own `.reviews` holds the findings files,
  since `.reviews` is ignored by git
- Limitation: in a clone without the findings files, the findings are read from the entries and have no kind, so the
  kinds of R3 count only the reviews whose file is there
- Limitation: the kind of a finding is read from the words of its section, so a finding whose text names another
  kind before its own is counted under that one. The reviews give their kind in no form that a reader can rely on
- Limitation: a review that numbered afresh is told only by its lowest label being `F1`, so a later review that
  reports `F1` again and no other finding counts it as new
- The periods are given by `--split` rather than built into the command, since the human sets them by the units and
  releases they compare, and the next comparison has instants of its own
- The command is written in JavaScript for Node, as the rest of the repository is, and replaces the scratch script
- The baseline is in the Context and not in a file the command reads: the command gives it again from the records with
  the two instants as `--split`, on this machine, whose `.reviews` holds the findings files

## Non-goals

- Judging whether a finding was right, or counting the human's decisions on it
- Statistics of the reviews of code, the review-merger or the security reviewer
- Shipping the command in the package for other projects

## Beyond the request

1. `--json`, printing the data of R1 and R2 for each unit as JSON in place of the text. It costs an option and a
   test. Without it, a reader who wants other figures reads the text, or changes the command
2. Shipping the command in the package, so that every project can measure its spec reviews. It costs a section in
   `COMMANDS.md` and a command of the kit, and reading `.reviews` of any project. Without it, only this repository
   measures its reviews
