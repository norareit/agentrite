# 0148 Spec reviews that converge

## Context

The spec reviews of the last weeks took many rounds. The ten units from 0120 to 0147 that had a spec review went
through 29 rounds, with about 130 findings, and most units through three or four. Between their first review and
their approval, the spec of 0127 grew from 3,979 to 5,558 words and that of 0123 from 2,763 to 4,486. The
spec-reviewer's role already makes every
review after the first a delta review, which verifies the accepted findings and reviews what changed since, and the
rounds kept coming.

The findings of the later rounds show why:

* Almost every new finding of a delta review is about text that settled a finding of the round before, since that is
  most of what changed. In 0127 the settlement of the first resume (F13) raised the second resume (F15), the three-way
  append to the record (F11) raised a version that cannot take the entry (F16), and the new comparison of the warning
  (F10) raised changes that are only staged (F17). In 0125 the settlement of F15 raised F16, and F2 was reported in all
  three rounds. In 0147 the completeness criterion that settled F5 raised F8
* "Missing decision" is the most frequent kind, about two findings in five. The role defines it as a behavior the
  requirements leave open, which every spec has without end, and nothing in the role asks whether the open behavior
  matters to anyone. The human decides every finding, and most were accepted
* Many settlements answered with mechanism: how a command appends to the commit, the index and the working tree, how
  numbers follow a step through resumes. `process.md` gives the spec what should be true and the plan how, and
  `AGENTS.md` already has the planner build the only reading of a spec that works and log it, without putting it to
  the human. Mechanism in a spec is reviewed for open behaviors of its own
* `process.md` already judges a requirement under the usage the spec says the unit supports, and lets a limitation
  recorded as a decision block nothing. Only the specifier's bullet on a unit that claims to be safe asks for that
  usage, so most specs do not state it, and a case outside any intended use is settled by a new requirement

The human chose four changes out of that analysis: a threshold for a missing decision, a stated supported usage with
cases outside it settled by a limitation, a narrower review after a delta, and a finding for plan detail in a spec.

The spec-reviewer's role, `extra-roles/spec-reviewer.md`, is this repository's own and not in the package. The
specifier's role, `roles/specifier.md`, is the kit's and ships to every project.

## Requirements

- R1: The spec-reviewer's role reports a behavior the documents leave open as a missing decision only when the
  readings a planner could build of it differ in what the unit does for those who use it, a developer, a reader of a
  document or a role: what they see, type, must do or are refused, or what is written, kept or lost. The finding names
  the readings and what differs between them. A behavior left open whose readings differ only in how the work is done,
  or that has one reading that works, is no finding, since the planner settles it
- R2: The specifier's role has the spec of a feature or a bug state the usage the unit supports, as a decision: who
  uses what the unit builds, for what, and under which conditions its requirements hold. The role keeps asking a unit
  that claims to be safe, isolated or secure to name who or what it defends against and what it does not
- R3: The specifier's role has a revision of a spec on a finding, where the human's decision leaves to the specifier
  how the finding is settled, settle a case that the request does not need by recording it as outside the supported
  usage, as a limitation among the decisions, rather than by a requirement for it
- R4: The specifier's role has a revision state what will be true and not how the work is done, and leave to the plan
  a case whose readings differ only in how
- R5: The spec-reviewer's role reports no missing decision for a case that the spec places outside the usage it
  supports or that a decision records as a limitation. A spec of a feature or a bug that does not state the usage it
  supports is a finding, of the kind missing decision
- R6: The spec-reviewer's role has a kind of finding **Plan detail**: a requirement or a decision that states how the
  work is done rather than what will be true, as a file path, an order of tasks, or a mechanism that no one who uses
  the unit sees. A form that others read, as a file the kit writes or the JSON of a command, is what will be true and
  no plan detail
- R7: A delta review of the spec-reviewer whose comparison commit is that of a delta review verifies each accepted
  finding of the review before it, as a delta review does today, and reviews what changed since for contradictions
  and unfounded statements alone. It reports no finding of any other kind, the missing statement of the supported
  usage of R5 among them. An accepted finding that the verification shows is not corrected is reported again under
  its label. A delta review whose comparison commit is that of a full review stays as it is: it verifies the accepted
  findings and reviews what changed for every kind, R1 and R5 applying to it as to any review
- R8: The spec-reviewer's role makes a full review when the human asks for one, also when `record.md` already holds
  an entry `as the spec-reviewer` (was BTR1)
- R9: The spec-reviewer's role no longer gives the reason why a second review is a delta, which opens its section on
  a second review today. The human approved removing it

## Decisions

- The supported usage of this unit: the kit's specifier writing or revising the spec of a feature or a bug in any
  project, whether or not a spec-reviewer runs there (R2 to R4), and, in this repository, a human who has the
  spec-reviewer review a unit's documents, decides each finding and has the specifier settle it (R1 and R5 to R7).
  What this unit makes true is what the two role files say. Whether the rounds become fewer is its purpose and cannot
  be checked by a requirement, and is seen in the units after it
- A missing decision is filtered by what its readings change for those who use the unit (R1), rather than graded as
  blocking or not as a code finding is. A spec finding blocks nothing already, and its cost is the human's attention
  and the specifier's text per accepted finding, which a grade leaves in place. Naming the readings in the finding
  lets the human judge the threshold rather than trust it
- A case the request does not need is settled by a limitation (R3) because `process.md` already judges requirements
  under the supported usage and lets a recorded limitation block nothing, and because a requirement written for a
  corner has corners of its own, as 0127 and 0125 show. The human still decides each finding, and a decision that the
  case be covered is followed
- The supported usage is stated by every spec of a feature or a bug (R2), not only by one that claims safety, since
  R3, R5 and the blocking rule of `process.md` all judge a case against it. It is a decision of the spec rather than a
  section of the template, which keeps the template as it is. Making it a section is "Beyond the request" item 2
- The review after a delta is narrowed to contradictions and unfounded statements (R7), which are errors in text that
  the next reader would meet, rather than ended by a cap on the number of rounds. A settlement that was not made still
  needs verifying, and whether to run that review stays the human's choice
- A delta review compared with a full review keeps every kind, so that the settlements of the full review, the largest
  change a spec
  takes in review, are reviewed as any text is
- Plan detail is a kind of its own (R6) because `process.md` already keeps file paths and the order of tasks out of a
  spec, and mechanism in a spec draws missing decisions of its own, as the three-way append of 0127 drew F16
- The planner's role is not changed. It already decides how the work is done. It stops where the spec is unclear,
  contradicts itself, leaves open something the plan needs, or no longer fits the tree, and a case whose readings
  differ only in how is none of these, since the plan is where how is decided
- The kit's specifier changes (R2 to R4) ship to every project, since they hold for a spec settled on any review, also
  where no spec-reviewer runs
- The growth of the two role files is held by the rules of `AGENTS.md` on the length of the kit's instructions, and
  this unit sets no number of words for it. R9 removes a reason that does not guide how the rule is applied, which
  offsets part of what R1 to R8 add
- No test is added: the unit changes the text of two role files and no code. The end-to-end tests are run as after
  every change
- The unit rewords the specifier's bullet on a unit that claims safety (R2). Its record names the units and commits
  that `git log -S` finds for the text it changes, as `AGENTS.md` requires of a file in scope

## Non-goals

- A question in the full review on what would make the unit's approach fail once built. The human left it out
- A grade of blocking or not for a spec finding, or a command or a check that counts or caps the rounds of a spec
  review
- A change to the reviewer's delta review of code, to the review-merger or to the security reviewer
- A change to `process.md`, the standards, the planner's role or the template of the spec
- Settling again the specs of units already approved or implemented
- Whether a spec may name a path that someone who uses the unit types or reads, as the directory where a human finds
  the reviews. `process.md` keeps every file path out of a spec, and the specs of this repository name such paths. R6
  leaves that rule as it is, and the tension is left to a unit of its own

## Beyond the request

1. BTR1: taken, now R8
2. Give the template of the spec a section for the supported usage. It costs a heading and a line in a template every
   project's specs start from. Without it, the specifier states the usage as a decision, as R2 says, and a reader
   finds it among the decisions
