# CONTRACTS.md cites headings and not line numbers

## Context

Each entry of `CONTRACTS.md` says under "Stated at" where the sides of its contract are stated, by a file and line
numbers, as `roles/reviewer.md` 95 to 99. The document holds about 60 such citations of Markdown files and about 50 of
code files.

A line number goes stale with every line added above it. The document allows for that: it says a line number is the one
of the commit the document was last written on, and to search for the text where a line has moved. In practice it
costs more than that:

* A unit that adds lines to a role file moves the line numbers of every citation below them, by hand. Unit 0202 moved 14
  such lines for one added paragraph
* A citation that was already stale is moved along with the rest and stays wrong. The entry `C19` cites lines of
  `roles/reviewer.md` that hold the section on recorded decisions, where it means the lines on the labels of findings,
  five lines further down. The implementer of unit 0202 noticed it and left it, as outside that unit
* A reader who follows a stale citation lands in unrelated text, with nothing to say what to search for

A heading says what to search for and moves with its text.

## Requirements

- R1: No citation of a Markdown file in `CONTRACTS.md` holds a line number. Each names, in place of the lines, the
  heading of the section of that file that holds the text cited: the innermost heading the text stands under
- R2: Every heading that R1 names is a heading of the file named, word for word, on the tree the unit is built on
- R3: A citation of text that stands above the first heading of its file, as the frontmatter of a template, names that
  part in words, as "the frontmatter" or "the opening", and holds no line number
- R4: The citation of `roles/reviewer.md` in the entry `C19` names the section that states how a finding is labelled
- R5: The opening of `CONTRACTS.md` says how a citation is read: a Markdown file is cited by a heading, and a code file
  by its name, with line numbers where the citation gives them, for which what the document says today of a line number
  that has moved still holds
- R6: Nothing else of an entry changes: its id, its form, who writes and relies on it, what breaks, what it binds, its
  test, and its citations of code files with their line numbers as they stand
- R7: Where two citations of one entry name the same section of one file after R1, the entry names that section once

## Decisions

- The usage this unit supports: a human or an agent who reads an entry of `CONTRACTS.md` and opens the file named to
  find where a side of the contract is stated, on the tree the document was last written on or a later one
- The unit is a feature and not a task: what stands in place of a line number, for a file without headings and for
  code, are decisions
- The innermost heading is named, and not the lines within its section. A section of a role file is a screen or two,
  and the entry's "Form" says what to look for in it. Rejected: a heading with line numbers beside it, which keeps the
  cost this unit removes
- Citations of code keep their line numbers. Code has no headings, and the wish is on headings. Naming the function is
  BTR1
- The wrong citation of `C19` is corrected here and not in unit 0202, by the human's decision, since this unit rewrites
  the citation anyway
- The unit is built on a tree that holds unit 0202, which changes the same lines of `CONTRACTS.md`. Built before it,
  the two would conflict on every line 0202 moves
- R2 is checked by the review, by hand or by a command of its own, and not by a test of the suite. A test is BTR2
- Recorded as a limitation: a heading that is renamed later leaves its citation stale, as a moved line does today. It
  is rarer, a search for the old words finds nothing and so shows it, and BTR2 would catch it

## Non-goals

- Line numbers in other documents, as in the plans and records of units, which are frozen or describe one commit
- Checking whether each citation names the right text beyond `C19`. A citation whose lines hold the text it means is
  moved to its heading, and one found wrong on the way is corrected and logged in the record
- Any change to a role file, to `process.md` or to another file cited

## Beyond the request

1. Citations of code name the function or the constant that holds the lines, in place of line numbers. It would end
   the same staleness for the about 50 citations of code. Cost: each is read and named by hand, some cite a line
   outside any function, and the unit about doubles. Without it they go stale as today, and the document already says
   to search where a line has moved
2. A test, among those of the contracts, that every heading cited in `CONTRACTS.md` is a heading of the file named.
   Cost: a parser of the citations and a fixed form for them, perhaps 60 lines of test, and a little rigidity in how an
   entry may word a citation. Without it a renamed heading leaves a citation stale until a reader notices, which costs
   that reader a search
