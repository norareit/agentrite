# 0147 Write down the implicit contracts

## Context

Pieces of the kit rely on what other pieces write, in forms that neither side's file names as a contract. An example:
`npx agentrite complete` reads the reviewer's entry in `record.md`, the commit reviewed and whether a finding still
blocks, while `roles/reviewer.md` does not say that a command depends on the wording of that entry. A unit that
rewords the role, as 0121 and 0122 did with many files, can then break the command without anyone seeing it until it
runs.

The epic, designed on 2026-12-09, will add roles that read what other roles write, a spec-approver and an
epic-reviewer, and a loop that reads them all. The human wants the contracts that exist today known before any of
them is specified, and wants them guarded so that breaking one is seen when it happens.

A project that replaces or adds a role meets the same contracts. "Replacing a role or the standards" of `SETUP.md`
tells such a project of two of them, the reviewer's entry and the implementer's proposed decline that `complete`
reads, and of no other.

## Requirements

1. `CONTRACTS.md` at the root of the repository holds one entry per contract. A contract is a form that one piece,
   a role, the human, a command or a template, writes, and that another piece, a command, a role or the orchestrator,
   relies on, where at least one of the two sides does not state it
2. Every entry has an id of the form `C<n>`, and holds:
    * what is written, and in what form
    * who writes it, and who relies on it
    * where each side is stated, by file and line, or that the side is only implied, by the file where it would be
      stated
    * what breaks when one side changes and the other does not
    * whether it binds a project that replaces or adds a role
    * the test that guards it, or that none does and why
3. The id of an entry never changes and is never given to another entry, also when an entry is removed
4. The entries cover every contract of the kit as it is when the unit is implemented, among them:
    * the entries of `record.md` that `complete` and the log forms read, and the reviewer's and the implementer's
      entries among them
    * the frontmatter of `record.md` and the form of an entry of `## Log` and `## Amendments` that `check-changes.mjs`
      reads
    * the block a role ends its work with, that the outcome reader and the orchestrator read
    * the names and the frontmatter of the files of `.reviews`, and who reads them
    * the numbering of "Beyond the request" and the `BTR<n>` form
    * the `**Needed from you**` list
    * the front matter of a role file, where a side of it is not stated
5. Every contract whose two sides can both be read by a test has a test in `tests/`. The test fails when either side
   changes so that the other no longer holds, and its failure message names the entry by its id and `CONTRACTS.md`.
   Where one side is the text of an instruction file, the test reads the form from that text, as the example entry a
   role file gives, and checks it against the code that reads it
6. `CONTRACTS.md` ships in the package. "What is here" of `README.md` lists it, and "The documents" of `README.md`
   gives the question it answers
7. "The documents" of `AGENTS.md` has a row for `CONTRACTS.md`. `AGENTS.md` holds no other text on when to read it
8. "Replacing a role or the standards" of `SETUP.md` no longer holds the paragraph on the forms that a project's own
   reviewer and implementer write. It and "Adding a role" each say that a project's own role file keeps the forms of
   the entries of `CONTRACTS.md` that bind a project replacing or adding a role

## Decisions

- The kind is a feature and not a task. The work carries decisions and adds tests, where a task is a single obvious
  edit
- The document is at the root of the repository and not in the unit's directory, which is frozen once the unit is
  implemented, while the document has to follow every later change to a contract. The unit's record keeps the why
- It ships in the package, and `SETUP.md` points to it rather than listing forms itself, so that each contract is
  written in one place and a project that replaces or adds a role reads the same entries as the kit's maintainers. The
  field of requirement 2 on whether an entry binds such a project lets that reader skip the entries between the kit's
  own pieces. The alternatives were a document outside the package, with `SETUP.md` keeping its own list, which
  writes those contracts twice, and a section of `CONTRIBUTING.md`, which answers another question
- The tests are what warns a change that breaks a contract, and `AGENTS.md` names no moment to read `CONTRACTS.md`. A
  sentence there that lists the changes that should send an agent to the document costs words in every session of
  this repository and grows with every new reader of a contract, while a test costs no words and speaks only when a
  contract breaks, and its message leads to the entry. A contract no test can check has no warning, and its entry is
  read by whoever designs a change to it, as the specifier of a new role
- The tests are in this unit and not in a second one, as the human decided
- `CONTRACTS.md` is not a file in scope of "The length of the kit's instructions" of `AGENTS.md`. It is a reference
  document that no session loads, read in the entries a change touches
- A contract that both sides state, and that a command enforces with a refusal naming the form, as the front matter of
  a role file that `refresh` refuses, is not an implicit one, and needs no entry. Requirement 4 names the front matter
  only for a side of it that is not stated

## Non-goals

- Stating a side that is only implied in the instruction file of that side. The entry says where it is implied, and
  the test guards it, without adding words to a file every session or every role loads
- The contracts of the roles and the loop the epic will add. Each unit of the epic that adds or changes a contract
  changes its entry, as every later unit does
- Forms that only the kit's code writes and only the kit's code reads, with no role, template or human on either side,
  as the run records of `.orchestrator` between `orchestrate` and `runs`. Their two sides are code that the kit's
  existing tests cover
- Changing any form. Where the inventory finds two sides that already disagree, the entry says so, and fixing it is a
  unit of its own

## Beyond the request

1. A check in `check-changes.mjs` or a test that every entry of `CONTRACTS.md` holds the fields of requirement 2 and
   that no id is used twice. It costs a parser of the document and its tests. Without it, an incomplete entry is seen
   by the reviewer of the unit that writes it, and fixed then
2. The forms between two pieces of the kit's code, left out by the non-goals. It costs a longer inventory and tests
   that the existing ones mostly duplicate. Without it, a change to such a form fails the tests of its two commands
