# 0156 Statistics of the spec reviews

## Approach

The command is one file at the root of the repository, `spec-review-stats.mjs`, beside `publish-check.mjs` and in
its shape: pure functions that it exports for the tests, and an entry guarded by an `isMain()` as `publish-check.mjs`
has it, which reads `changes/`, `.reviews/` and git, and prints. `package.json` gains the script
`"spec-review-stats": "node spec-review-stats.mjs"`, and `files` does not name the file, so the package does not hold
it (R5).

**What it reuses.** The entries of `## Log` are read by `logEntries` of `scripts/agentrite-log-forms.mjs`, which gives
each entry's `timestamp`, `author`, `role`, `firstLine` and its joined `text`. A unit's directory is told by
`isUnitDirectory` of `scripts/agentrite-units.mjs`, and its status by `fieldFrom(record, 'status', recordFile)` of
`scripts/check-changes.mjs`. The arguments are parsed as `parseUnitsArgs` parses them, by `parseArgs` with
`strict: false` and `tokens: true`, and an option's problem is named by `optionError` of `scripts/agentrite-run.mjs`.
These are the working tree's modules, which the repository holds.

**The reading of a review (R2).** For each unit whose record holds an entry with `role === 'spec-reviewer'`, each such
entry, in the order of the log, is a review.

* The findings file is the path in the entry's text matching `` `\.reviews/<directory>/<name>.md` ``, where
  `<directory>` is the unit's own directory and `<name>` holds no `/`. A path of another form is taken as none. The
  entry reads the file only when `lstatSync` shows a regular file and its real path is the path under the working
  directory, so it follows no link in any part of the path, and takes it as missing otherwise
* From a file, `findingsOfFile(text)` gives the findings: each line matching `/^#{1,6} +F(\d+)(?=[.:\s]|$)/` is the
  heading of a finding, and its section runs from that line to the next heading whose level is the same or higher, or
  to the end. A label already given by an earlier heading of the file is skipped. The kind of a finding is the kind
  of `SPEC_REVIEW_KINDS` that its section, heading included, names first, matched case-insensitively as whole words,
  and `unlabelled` when it names none. `SPEC_REVIEW_KINDS` is the list of the kinds of "What you look for" of
  `roles/spec-reviewer.md` in their order: `Contradiction`, `Uncheckable requirement`, `Missing decision`,
  `Plan detail`, `Stale rationale`, `Unfounded statement`, `Unrecorded exception`, `Scope`. A test holds it equal to
  the role file
* Without a file, `labelsOfEntry(text)` gives the labels the entry names: each `F<a> to F<b>`, also written with
  `through`, gives `a` to `b`, and
  each other `\bF\d+\b` gives its number, leaving out a sentence that opens with `Checked` or `The verification of`
  and runs to its full stop or to ` and findings`, whose labels the review did not return. Its findings have no kind,
  `null`
* `countedReviews(reviews)` gives, for each review, its new findings and the number reported again. A finding is new
  unless a label of any earlier review of the unit is its label. A review after the first whose lowest label is `1`
  has all its findings new

**The words (R2).** The commit that added a review's entry is the oldest commit of
`git log --reverse --format=%H -S<needle> -- changes/<directory>/record.md`, with the needle
`- <timestamp> [<author>]` joined to `-S`, a prefix that rewrapping a record does not break. The words at the first
review are those of `git show <commit>^:changes/<directory>/spec.md`, and those at the approval are those of
`git show <commit>:changes/<directory>/spec.md` for the commit that added the approval. The approval is the first
entry after the first review, in the order of the log, whose `author` is `human` and whose text holds
``The status is `approved` ``, as `approve` writes it. `wordCount(text)` counts the runs of what is not white space.
A unit has a growth when both counts are known, in percent `(approval - first) / first * 100`. Where git finds no
such commit or cannot show `spec.md` at it, the count is unknown, and the unit has no growth, which is the only reading
of R2 that works for it.

**The arguments (R3, R4).** `parseStatsArgs(args)` takes `--split` of type `string`, `multiple: true`, and no
positional. It throws a line naming what is wrong and then `STATS_FORM`,
`usage: npm run spec-review-stats -- [--split <instant>]...`, for an option it does not take, a positional,
`--split` without a value, and a value that `isInstant` refuses. `isInstant(value)` holds for
`/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/` when `new Date(value).toISOString()` is the value with `.000` before the
`Z`, so a date that does not exist is refused. The splits are sorted and duplicates dropped.

**The periods (R3).** `periodsOf(units, splits)` gives one period more than there are splits: the first runs from
`null` to the first split, each next from a split to the next, the last from the last split to `null`. A unit belongs
to the period whose start is at or before the instant of its first review and whose end is after it. Instants of the
form of an entry compare as strings. A period that holds no unit is left out.

**The summary (R3).** `periodSummary(units)` gives, over the units of a period: their number; per unit, the means of
the spec reviews, of the new findings, of the new findings of the first review, each a sum
over the units divided by the number of units; the new findings of the second review, and of the reviews after the
second, each divided by the number of those reviews, with that number; the mean, least and greatest
growth over the units that have one, with their number; and for each kind of `SPEC_REVIEW_KINDS` and `unlabelled`
its count among the new findings that have a kind, with its share of them, and the number of new findings without a
kind.

**What it prints (R1, R3).** On standard output, first a line per unit by `unitLine`, in the order of the numbers,
then a blank line and the block of each period by `periodLines`, the blocks apart by a blank line. A mean is written
with one decimal, a growth as a whole percent with its sign, as `+31%`, `-4%` or `+0%`, and a share as a whole
percent. A unit's line, for a unit with three reviews:

```
0148-spec-reviews-that-converge: 3 spec reviews, new 6 2 0, again 1, words 1210 to 1585 (+31%), implemented
```

A count of words that is unknown, or at an approval that is not there, is written `?`, and a unit with no growth has
no part in brackets, as `words 1210 to ?`. A period's block:

```
Period from the start to 2026-12-10T11:11:09Z
  Units: 19
  Spec reviews per unit: 2.5
  New findings per unit: 9.5
  New findings of the first review per unit: 6.3
  New findings of a second review: 2.8, over 16 reviews
  New findings of a later review: 1.2, over 13 reviews
  Growth of the spec: +31%, from +11% to +62%, over 18 units
  Kinds of the 160 new findings that have a kind:
    Contradiction: 40, 25%
    Uncheckable requirement: 0, 0%
    ...
    unlabelled: 3, 2%
  New findings without a kind: 21
```

The heading is `Period from the start to <end>`, `Period from <start> to <end>` or `Period from <start> to now`, and
`Period from the start to now` without `--split`. Where a period has no later review, the line reads
`New findings of a later review: none, over 0 reviews`, where no unit has a growth,
`Growth of the spec: none, over 0 units`, and where no new finding has a kind, each share is `0%`.

**The refusals (R4).** The entry parses the arguments first: on a throw it prints the message on standard error and
exits `2`. It then runs `git rev-parse --show-toplevel` in the working directory, and exits `1` with
`spec-review-stats: run it at the root of a git repository that holds changes/, and <cwd> is not one` on standard
error when git fails, when the top level, resolved by `realpathSync`, is not `realpathSync(process.cwd())`, or when
`changes/` is not a directory there. It writes no file, and exits `0` once it printed.

**The documents (R5).** `CONTRIBUTING.md` gains a row of "What the repository holds besides the package" and a section
`### npm run spec-review-stats` of "Commands", after `### npm run diagrams`. No other document changes: the command is
not in the package, so neither `README.md`, `COMMANDS.md` nor `WORKFLOWS.md` describes it.

## Files

- `spec-review-stats.mjs`: new, the command
- `package.json`: the script `spec-review-stats`
- `tests/spec-review-stats.test.mjs`: new, the unit tests and the end-to-end test
- `tests/package-documents.test.mjs`: the script and that the package does not hold the file
- `CONTRIBUTING.md`: the row of the table and the section of the command
- `changes/0156-statistics-of-the-spec-reviews/record.md`: the log of the work and the comparison with the baseline

## Tasks

The tests:

- [x] In `tests/spec-review-stats.test.mjs`, test `findingsOfFile` on a file with a heading of each form `### F1. `,
  `## F1: `, `### F1: ` and `## F1 ` followed by text, giving their labels in order, a section that names
  `missing decision` in lower case after a heading that names no kind, giving `Missing decision`, a section that names
  `Contradiction and missing decision`, giving `Contradiction`, a section that names no kind, giving `unlabelled`, a
  sub-heading inside a finding's section that does not end it, a later heading of the same label that is skipped, a
  file with no heading of a finding, giving none, and that the next finding's text is not read into the section
  before it (R2, R6)
- [x] Test `labelsOfEntry` on `F1 to F8`, giving 1 to 8, `F6 and F7`, `F2, F4, F10 and F15`, and `no new findings`,
  giving none, on `F1` through `F4`, and on entries whose sentence of checked or verified findings is left out (R2,
  R6)
- [x] Test `findingsOfFile` on a section that names `Scope` before `Contradiction`, giving `Scope` (R2, R6)
- [x] Test `findingsFilePath` on an entry naming the unit's own findings file, on one naming a file of another unit's
  directory and on one naming a path with a further `/`, giving `null` for the last two (R2, R6)
- [x] Test `countedReviews` on reviews of labels 1 to 5, then 2 and 6, then none, giving new 5, 1, 0 and again 0, 1,
  0, and on reviews of 1 to 5, then 1 to 3, which numbered afresh, giving new 5 and 3 and again 0 (R2, R6)
- [x] Test `wordCount`, a growth from 100 to 131 words of `+31%`, and a unit whose record holds no approval after its
  first review, by the function that finds the approval, having no growth, as does a unit approved before its first
  review (R2, R6)
- [x] Test `isInstant` on `2026-12-10T11:11:09Z`, and its refusal of `2026-12-10`, `2026-12-10T11:11:09.000Z`,
  `2026-02-30T00:00:00Z` and `-2026-12-10T11:11:09Z` (R4, R6)
- [x] Test `parseStatsArgs`: no argument gives no split, two `--split` give both sorted, and an unknown option, a
  positional, `--split` without a value and a value not an instant each throw a message that ends in `STATS_FORM`
  (R4, R6)
- [x] Test `periodsOf` with two splits on units whose first reviews fall before the first, at the first and between
  the two, giving three periods with the unit at the first split in the second, and with no split, giving one period;
  an empty period left out (R3, R6)
- [x] Test `periodSummary` and `periodLines` on three units with a known number of reviews, new findings, growths and
  kinds, one without a second review and one without a growth, and a review without a findings file, checking each
  line of the block, the means to one decimal, the later reviews, the least and greatest growth and the shares (R3,
  R6)
- [x] Test `percentWithSign` on a rise, a fall and zero, and `growthOf` on a first count of 0 (R3, R6)
- [x] Test `unitLine` on a unit with a growth and on one not approved (R1, R6)
- [x] Test that `SPEC_REVIEW_KINDS` is the names in bold of the items of "What you look for" of
  `roles/spec-reviewer.md`, in their order (R2)
- [x] Add the end-to-end test: in a temporary directory from `temporaryDirectory`, a git repository on `master`, with
  git run by `withoutGitEnvironmentConfiguration` of `tests/git-environment.mjs` applied to the environment, holding
  `.gitignore` of `.reviews/`, and units committed in order: a spec, a spec-review entry, a grown spec, an approval
  entry. One unit's first review falls before a split and two after it, one of them with a findings file of headings
  in `.reviews/<directory>/` and one with none, its labels in the entry, and one not approved. Run
  `node spec-review-stats.mjs --split <instant>` there by `spawnSync(process.execPath, ...)` and check the exit `0`,
  every line printed, and that `git status --porcelain --ignored` is the same after as before (R1, R3, R4, R6)
- [x] In the same file, test the refusals end to end: `--bogus`, `--split` without a value and `--split 2026-12-10`
  exit `2` with `STATS_FORM` on standard error, and a directory that is no git repository, a subdirectory of the
  repository and the root of a repository without `changes/` each exit `1` with the message of the refusal (R4, R6)
- [x] In `tests/package-documents.test.mjs`, test that `packageJson.scripts['spec-review-stats']` is
  `node spec-review-stats.mjs` and that `files` does not hold `spec-review-stats.mjs` (R5)

The command:

- [x] Add `spec-review-stats.mjs` with the exported `SPEC_REVIEW_KINDS`, `STATS_FORM`, `isInstant`, `parseStatsArgs`,
  `findingsFilePath`, `findingsOfFile`, `labelsOfEntry`, `countedReviews`, `wordCount`, `approvalIndex`, `growthOf`,
  `periodsOf`, `periodSummary`, `percentWithSign`, `periodLines` and `unitLine`, as the approach gives them, each pure
  (R1, R2, R3, R4)
- [x] Add to it the entry, guarded by `isMain()`: parse the arguments, check the root, read each unit's record and its
  findings files, run git for the commits and the words, then print the units and the periods, as the approach gives
  it (R1, R2, R3, R4)
- [x] Add the script `spec-review-stats` to `package.json` (R5)

The documents:

- [x] In `CONTRIBUTING.md`, add the row `spec-review-stats.mjs` to "What the repository holds besides the package",
  as what prints the statistics of the spec reviews of `changes/`, which `npm run spec-review-stats` runs (R5)
- [x] In "Commands" of `CONTRIBUTING.md`, after `### npm run diagrams`, add `### npm run spec-review-stats`: its form,
  the table of `--split`, that it runs on the host at the root of the repository and reads `changes/`, `.reviews/` and
  git and writes nothing, what its lines of a unit and its blocks of a period give, that a review whose findings file
  is not there has its labels read from the entry and no kind, and its exit statuses by "Exit statuses" of
  `COMMANDS.md`, with the example
  `npm run spec-review-stats -- --split 2026-12-10T11:11:09Z --split 2026-12-10T21:09:25Z` (R5)

The baseline:

- [x] Run `npm run spec-review-stats -- --split 2026-12-10T11:11:09Z --split 2026-12-10T21:09:25Z` on the host's
  repository, whose `.reviews` holds the findings files, and log in `record.md` how its first two periods compare with
  the baseline of the Context, naming each figure that differs. The spec is not changed for a difference (R5)

## Verification

- [x] `npm test` passes
- [x] `npm run check-changes` passes
- [x] `npm run spec-review-stats -- --bogus` exits `2` with its usage, and the command run in `/tmp` exits `1`
- [x] `npx agentrite wrap` leaves `CONTRIBUTING.md` and the unit's documents unchanged

## Commit Points

- [x] `feature-0156 Test the statistics of the spec reviews`: the tests of `tests/spec-review-stats.test.mjs` and
  `tests/package-documents.test.mjs`, which fail for want of the command
- [x] `feature-0156 Print the statistics of the spec reviews`: `spec-review-stats.mjs` and `package.json`, with the
  tests passing
- [x] `feature-0156 Describe the statistics of the spec reviews`: `CONTRIBUTING.md`
- [x] `feature-0156 Compare with the baseline`: the entry of `record.md` of the comparison
