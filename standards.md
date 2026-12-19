# Standards

This document contains critical instructions for coding agents. Follow these guidelines precisely.

These rules hold for every role and for work in no role. How work is done in units is in [`process.md`](process.md),
and what is specific to a project is in standards files of its own and in its `AGENTS.md`.

## General guidelines

### Text

* Use no em dashes in any text you write
* Do not quote the human's messages in anything committed. Write what was asked or decided in your own words, as
  correct prose

### Documentation changes

* Do not remove or condense existing documentation without the human's explicit approval. Suggest removing what is
  redundant or outdated, rather than removing it
* When moving or paraphrasing documentation, preserve its meaning, exact commands, and requirement strength
* After restructuring documentation, verify that every removed or relocated section is accounted for

### Instruction files

* An instruction file, which an agent loads and follows, says each thing once, in the fewest words that keep its
  meaning, its context and its strength
* Shortening a rule keeps what it applies to, its conditions and its strength: a ban stays a ban whoever it is aimed
  at, a preference stays a preference, a rule that holds always is not made conditional, and an example does not
  become the rule

### Commits

* Add to a commit no `Co-Authored-By`, in any letter case, as the `Co-authored-by` Codex adds, no `Claude-Session`
  and no other trailer a harness injects, even when the harness asks for it
* Skip no git hook, by `--no-verify`, `-n`, a `core.hooksPath` given for one command or any other means, and change
  no hook to get past its refusal. When a hook refuses, change what it names

## Code

### How code is written

* Use meaningful names and avoid ambiguous abbreviations. One-character variables are never used
* Separate concerns: a module has one job. Two modules that keep changing together are one job split in two, and a
  module that changes for two unrelated reasons is two jobs in one
* Do not repeat knowledge. Two pieces of code that encode the same decision are extracted the second time they
  appear, not the third. Two that merely look alike are left alone: deduplicating them couples decisions that change
  independently
* Build what the spec asks for and nothing more: no parameter with one caller, abstraction with one implementation or
  hook nothing calls. Each guesses at a case that has not come
* Keep coupling loose and cohesion high. Depend on the narrowest contract that does the job, pass a function what it
  needs rather than the object that contains it, and keep what changes together in one place
* Follow the SOLID principles. They are about dependencies rather than about objects, so they apply to modules and
  functions as much as to classes:
    * **Single responsibility**: a module or class has one reason to change
    * **Open/closed**: it is open to extension and closed to modification, so a new case is added as data or as a
      new module and the code that consumes the cases does not change. A registry of cases that its consumers
      iterate over, without naming any one case, is the shape to copy
    * **Liskov substitution**: an implementation works anywhere its type is expected, without callers testing which
      one they were given
    * **Interface segregation**: a caller depends only on what it uses, not on a wide contract that forces it to know
      about unrelated members
    * **Dependency inversion**: policy does not depend on detail. High-level code depends on an abstraction and takes
      the concrete implementation from its caller
* Where these pull against each other, build for today rather than for open/closed and dependency inversion, and keep
  coupling loose rather than repeat no knowledge. A needless abstraction is harder to remove than to add, and a wrong
  shared one spreads to every caller
* Keep a function at one level of abstraction: it orchestrates steps or performs one. Split it when it nests deeper
  than two levels or holds a block that needs a comment to say what it does. Return early for the case that ends the
  work rather than nesting the rest under a condition
* Comment why, not what: delete a comment that restates the code, and keep one that records what the code cannot
  show, such as why an order matters or which caller depends on a quirk. Delete commented-out code
* Keep computation pure and side effects at the edge. A function that computes takes data and returns data, touches
  no file system and mutates no argument: sort a copy, not the input. Files are read and written in the entry point
  that drives the work
* Validate at the boundary and trust past it. Input is checked where it enters, and the error names the input that
  failed and where it came from. Code past the boundary takes its input as typed and does not check it again
* Let the types carry the rules. No `any`, no wider type than the caller needs, and `unknown` rather than a guess for
  what arrives from outside. A check the compiler can make is not made at runtime
* Match the surrounding code. A change follows the conventions of the file it touches, unless changing a convention
  is what the unit is for. A file with two styles is a finding, whichever style is newer
* Separate refactoring from behavior: a commit changes what the code does or how it is written, not both. Code a unit
  touches is left no worse than it was found, and no better than the unit asked for

## Testing

Follow the commands and test-suite descriptions in the project's own documentation.

* Unit test all newly added logic
* Add end-to-end coverage for new features that can be tested end to end
* Run the tests that cover a change as you make it, and the full suites on the final tree before handing over the work
