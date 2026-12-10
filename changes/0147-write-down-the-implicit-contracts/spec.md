# 0147 Write down the implicit contracts

## Context

Pieces of the kit rely on what other pieces write, in forms that the files of the two sides often do not name as a
contract, or name on one side only. An example: `npx agentrite complete` reads the reviewer's entry in `record.md`,
the commit reviewed and whether a finding still blocks. `roles/reviewer.md` gives the form and says that a command
reads it, but not which, and the other rules `complete` relies on, as a label never used for two findings within a
run, are not tied to it. A unit that rewords a role, as 0121 and 0122 did with many files, can then break a command
without anyone seeing it until it runs. Other forms have no code on either side and are relied on by the human or by
a role, as the numbers of "Beyond the request" that the human refers to as `BTR<n>`.

The epic, designed on 2026-12-09, will add roles that read what other roles write, a spec-approver and an
epic-reviewer, and a loop that reads them all. The human wants the contracts that exist today known before any of
them is specified, and wants them guarded so that breaking one is seen when it happens.

A project that replaces or adds a role meets the same contracts. "Replacing a role or the standards" of `SETUP.md`
tells such a project of some of them, in one paragraph: the forms of the reviewer's entry and of the implementer's
proposed decline that `complete` reads, that every review after the first accounts for every finding still open of
the review before it, and that a label is never used for two findings within a run.

## Requirements

1. `CONTRACTS.md` at the root of the repository holds one entry per contract. A contract is a form that one piece, a
   role, the human, a command or a template, writes in the course of the process, and that another piece, a command,
   a role, the orchestrator or the human, relies on. It is an entry whether its sides state it or not
2. Every entry has an id of the form `C<n>`, and holds:
    * what is written, and in what form
    * who writes it, and who relies on it
    * where each side is stated, by file and line, or that the side is only implied, by the file where it would be
      stated
    * what breaks when one side changes and the other does not
    * the roles it binds: the kit's roles it names, or every role that writes the form or relies on it, where a form
      is not one role's own, as an entry of `## Log` or a file of `.reviews`
    * the test that guards it, or that none does and why
3. The id of an entry never changes and is never given to another entry, also when an entry is removed
4. The entries cover every contract of the kit as it is when the unit is implemented, among them:
    * the entries of `record.md` that `complete` and the log forms read, the reviewer's and the implementer's entries
      among them
    * that every review after the first in a run accounts for every finding still open of the review before it, and
      that a label is never used for two findings within a run
    * the frontmatter of `record.md` and the form of an entry of `## Log` and `## Amendments` that `check-changes.mjs`
      reads
    * the block a role ends its work with, that the outcome reader and the orchestrator read
    * the names and the frontmatter of the files of `.reviews`, and who reads them
    * the numbering of "Beyond the request" and the `BTR<n>` form
    * the `**Needed from you**` list
    * the front matter of a role file
5. The inventory is complete when, and only when, two searches find no contract without an entry, and the record
   names what each searched, so that the reviewer can repeat them:
    * from the code: every place in the kit's code, under `scripts/`, `container/` and `templates/project/`, where it
      reads a document of a unit, a file of `.reviews`, a role file, a commit message or the response of an agent
    * from the text: every passage of `process.md`, `standards.md`, the files under `roles/` and `extra-roles/` and
      the templates under `templates/` that tells a piece to write something in a fixed form, or to rely on what
      another piece wrote. Each form this search finds is traced to every place in the kit's code that reads it
6. Every contract with code on one side has a test in `tests/`. The test fails when either side changes so that the
   other no longer holds, and its failure message names the entry by its id and `CONTRACTS.md`. The test checks the
   form as the entry gives it, and that the form reaches its reader once; a change to how the reading code acts on a
   form it has read is left to that code's own tests, whose failure need not name the entry. Where one side is the
   text of an instruction file, the test reads the form from that text, as the example entry a role file gives, and
   checks it against the code that reads or writes it. A contract with no code on either side, as one that only the
   human or a role relies on, has no test, and its entry says that no code reads or writes it
7. Where an example in an instruction file contradicts the rule it illustrates, the example is corrected to follow the
   rule, as the name of the review file in the example entry of `roles/reviewer.md`, which lacks the model that
   `process.md` requires in it. The correction adds no test where no code reads the form
8. `CONTRACTS.md` ships in the package. "What is here" of `README.md` lists it, and "The documents" of `README.md`
   gives the question it answers
9. "The documents" of `AGENTS.md` has a row for `CONTRACTS.md`. `AGENTS.md` holds no other text on when to read it
10. "Replacing a role or the standards" of `SETUP.md` no longer holds the paragraph on what a project's own reviewer
    and implementer write and do. Everything that paragraph requires is in entries of `CONTRACTS.md` that bind a
    project replacing a role. "Replacing a role or the standards" and "Adding a role" each say that a project's own
    role file follows the entries of `CONTRACTS.md` that bind it: a role that replaces one of the kit's, the entries
    that name the role it replaces, and both it and an added role, the entries that bind every role that writes or
    relies on a form, for each form it writes or relies on. The role file may point to an entry rather than restate
    it

## Decisions

- The kind is a feature and not a task. The work carries decisions and adds tests, where a task is a single obvious
  edit
- The document is at the root of the repository and not in the unit's directory, which is frozen once the unit is
  implemented, while the document has to follow every later change to a contract. The unit's record keeps the why
- It ships in the package, and `SETUP.md` points to it rather than listing forms itself, so that each contract is
  written in one place and a project that replaces or adds a role reads the same entries as the kit's maintainers. The
  field of requirement 2 on the roles an entry binds lets that reader find the entries of the role they replace, and
  of the forms the role they add writes or relies on, since the kit cannot name an added role in advance, and skip the
  entries between the kit's own pieces. The alternatives were a document outside the package, with `SETUP.md`
  keeping its own list, which writes those contracts twice, and a section of `CONTRIBUTING.md`, which answers another
  question
- A contract is an entry whether its sides state it or not. `SETUP.md` points a project to `CONTRACTS.md` for forms
  that the role files state, as the reviewer's entry, so those need entries too, and the field on where each side is
  stated shows which sides are implied
- The tests are what warns a change that breaks a contract, and `AGENTS.md` names no moment to read `CONTRACTS.md`. A
  sentence there that lists the changes that should send an agent to the document costs words in every session of
  this repository and grows with every new reader of a contract, while a test costs no words and speaks only when a
  contract breaks, and its message leads to the entry. A contract no test can check has no warning, and its entry is
  read by whoever designs a change to it, as the specifier of a new role
- The tests are in this unit and not in a second one, as the human decided
- A test needs code on one side. Two sides that are both text, as a role file and `process.md`, are not compared by a
  test, which would hold the wording of instruction files still rather than guard a reader
- A contract's test checks the form and its delivery once, and not every change to the code that reads it. Corrected
  on the unit's branch after five rounds of review, each of which found one more change to the reading code that no
  labelled test caught. Read as every such change, the requirement has no end a review can reach. A change to the
  reading code that the code's own tests catch without the entry's label is not a finding under it
- An example that contradicts its own rule is corrected in this unit, since it is a mistake of the example and not a
  second form, and it teaches a role that follows it the wrong form. Where no code reads the form, as the name of a
  review file, the correction comes with no test, under the decision above that a test needs code on one side.
  Correcting text in a role file is checked against the units that wrote it by `git log -S`, as "The length of the kit's
  instructions" of `AGENTS.md` requires
- `CONTRACTS.md` is not a file in scope of "The length of the kit's instructions" of `AGENTS.md`. It is a reference
  document that no session loads, read in the entries a change touches

## Non-goals

- Stating a side that is only implied in the instruction file of that side. The entry says where it is implied, and
  a test guards it where code is on the other side, without adding words to a file every session or every role loads
- The contracts of the roles and the loop the epic will add. Each unit of the epic that adds or changes a contract
  changes its entry, as every later unit does
- Forms that only the kit's code writes and only the kit's code reads, with no role, template or human on either side,
  as the run records of `.orchestrator` between `orchestrate` and `runs`. Their two sides are code that the kit's
  existing tests cover
- A command's output to the person who runs it, as its messages, its hints and the commands it prints, as the command
  to resume a run that `orchestrate` prints after a failed step. `COMMANDS.md` and `ORCHESTRATOR.md` describe it and
  the command's own tests cover it, and no role reads it
- Configuration a project writes, as `agentrite.json` and the orchestrator's definition. `SETUP.md` and
  `ORCHESTRATOR.md` describe it, and the commands that read it refuse an invalid one and name what is wrong
- Changing any form. Where two forms disagree and neither is an example of the other, the entry says so, has no test,
  and fixing it is a unit of its own

## Beyond the request

1. A check in `check-changes.mjs` or a test that every entry of `CONTRACTS.md` holds the fields of requirement 2 and
   that no id is used twice. It costs a parser of the document and its tests. Without it, an incomplete entry is seen
   by the reviewer of the unit that writes it, and fixed then
2. The forms between two pieces of the kit's code, left out by the non-goals. It costs a longer inventory and tests
   that the existing ones mostly duplicate. Without it, a change to such a form fails the tests of its two commands
