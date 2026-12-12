# 0162 Spec reviews that know when to stop

## Context

Unit 0148 made the rounds of a spec review find less each time, but a spec can still grow far past its problem:

* A short spec can draw as many findings from a full review as a long one: 6 for the 4,705 words of 0117, 10 for the
  3,955 of 0160, 5 for the 1,595 of 0161, and 8 for a spec of 1,211 words in another project. Nothing in a review tells
  a finding that would build the wrong thing from one on a loose sentence, so a human who waits for a review without
  findings keeps going
* Accepting a finding is the easy answer, and each accepted one adds text that the next review finds something in. In
  0160 the settlement of F7 drew F11 to F14
* No role weighs the whole. In that other project a spec grew from 363 to 4,637 words over five revisions, each
  reasonable alone, and much of it was on moving ten stored records. One decision caused it, and changing that decision
  made a spec of 1,211 words

The human chose three changes: a grade on each finding, a recommendation on each that does not default to fixing, and an
alarm on the length of a spec. They asked that the roles do not grow for it.

## Requirements

- R1: The spec-reviewer's role grades each finding. It is serious when the unit, built as a planner would most likely
  read the documents, would do the wrong thing or lose something for those who use it, and nobody would see that and put
  it right cheaply, or when the unit could not be built or checked. Every other finding is minor
- R2: Each finding has a heading of one form, as `### F1. Serious. Contradiction.` followed by what is wrong and where,
  with `No kind` for a finding of none of the kinds. The serious ones come first. A minor finding is that heading alone,
  and a serious one is reported as a finding is today
- R3: A review, full or delta, without a serious finding says that the documents need no further review
- R4: The specifier's role has the specifier recommend to the human, for each finding of a spec review, to fix it, to
  record it as a limitation or to decline it, and say what that adds to the spec. It says that fixing is no default, and
  keeps what 0148 has it do with a case the request does not need
- R5: The specifier's role has the specifier stop before a revision that makes the spec more than 50% longer, in words,
  than its first version, or than it was when the human last accepted its length. The specifier names the decision or
  the requirements the growth comes from, and offers the human a cheaper alternative with what it gives up. The human
  decides, and the specifier logs the length they accept
- R6: By `wc -w`, the spec-reviewer's role holds at most the 1,571 words it holds today, and it and the specifier's role
  together at most the 2,477 they hold today
- R7: The entry C27 of `CONTRACTS.md` gives the form of that heading and names `npm run spec-review-stats` as a reader
  of the labels and kinds. A test guards it, as `CONTRACTS.md` asks of a form that code reads: the statistics read the
  label and the kind from the heading the role gives. The lines `CONTRACTS.md` names of the two role files are right

## Decisions

- The supported usage: a human who has the spec-reviewer review a unit's documents and decides each finding with the
  specifier, in any project on the kit. R5 holds also where no spec-reviewer runs. That specs stay smaller is the
  purpose and cannot be checked here. It is seen in the units after this one
- A finding is graded, which 0148 rejected because a grade leaves the cost of each finding in place. The units since
  show that the human lacks a sign to stop at, which R3 gives, and R2 takes most of the cost of a minor finding away
- A finding is graded by the most likely reading and not by a possible one, since a missing decision always has a
  possible reading that goes wrong, and all of them would be serious
- The grade blocks nothing, as no finding of a spec review does. The human may approve over a serious finding and ask
  for a review after a minor one
- The length is an alarm and no limit, since some units need a long spec. The 50% is above the 32% that specs grew on
  average in review before release 9.2.0. Accepting the length sets it anew, so that a first version that is a stub
  raises the alarm once and not at every revision
- The room for the new text comes from text that guides no action or is said twice, which the human approves removing
  with this spec. In the spec-reviewer's role: why a statement about what exists is checked, why a review without
  findings says so, what the prefix of the file is for, why the findings are saved as well as reported, that the
  directory is made when missing, the second statement that it changes neither the spec nor the decision, and the
  sentence on tool restrictions. In the specifier's role: the example of a taken item, and the second statement that the
  number of an item never changes
- The heading has one form, for a minor finding too, because `npm run spec-review-stats` finds a finding by its heading
  and takes the first kind it names
- The test of C27 is the only one added, since the unit changes no code

## Non-goals

- A change to the kinds of finding, to what a delta review looks at, or to the review of code
- A command or a check that measures the length of a spec or counts rounds

## Beyond the request

1. Have `npm run spec-review-stats` count the serious findings apart. It costs a field in the parser, a line per period,
   and their tests. Without it the statistics count all findings as today, and the grades are read in the findings files
