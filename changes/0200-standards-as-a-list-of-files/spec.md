# The project's standards are a list of files, and a rule of AGENTS.md does not block

## Context

The kit's texts do not agree on which rules hold a unit back from `implemented`:

* `process.md` gives two cases in which a finding blocks. The second is a broken rule of `process.md` or of the
  project's standards, with no exception recorded in `spec.md` or `record.md`
* `.agentrite/instructions.md` calls the standards the project's whole set of rules on how text, documentation,
  commits, code and tests are written, and names one file for them, the one `standards` in `agentrite.json` gives
* `templates/project/AGENTS.md` invites a project to put its house style and the rules its code follows under
  "Specific to this project", so in `AGENTS.md`, which the blocking case does not name
* `standards` is one path. A project that names a file of its own loses the kit's `standards.md`, so a project has no
  place for a rule of its own beside the kit's
* `roles/review-merger.md` makes a merged finding blocking when any source review that reports it open blocks, so a
  disagreement between source reviews on this question ends as a blocking finding

This repository states its line limit in `AGENTS.md`. In four units the source reviews disagreed on whether a line
over 120 characters blocks, and the merged review blocked each time. Read in `.reviews/` and the records of the units:

* 0145 `C2`: one line of 124 characters. One source did not block, one blocked under the second case, naming
  `AGENTS.md`
* 0149 `C3`: two test lines of 133 characters and one of 123 in a fenced block. One source did not block, one blocked,
  naming `AGENTS.md`
* 0158 `C1`: four test lines of 122 to 145 characters. Two sources did not block. Two blocked naming `AGENTS.md`, and
  one blocked by "Match the surrounding code" of the standards
* 0180 `C5`: two lines of 121 characters. One source blocked by "Match the surrounding code" and wrote that
  `AGENTS.md` is neither `process.md` nor the standards, and another did not block

The same question came up outside the line limit. In the 0192 experiments of `agentrite-evals`, under "Other
controls" of `evals/decisions-ar0192/README.md`, the reviewers blocked on a project instruction about the command
index without naming a broken rule of the spec, the process or the standards.

The human decided the dividing line between the files, that `standards` becomes a list of files, and that this
repository moves its own checkable rules into a standards file of its own. This unit specifies those decisions.

## Requirements

### The setting

- R1: `standards` in `agentrite.json` holds a list of one or more paths, each of the form a path of `standards` has
  before this unit. The project's standards are the files the list names, in the order of the list. The file
  `config` and `init` write, and `templates/project/agentrite.json`, hold the list with the one path
  `node_modules/agentrite/standards.md`
- R2: A `standards` that holds one path as a string stays valid, and every command treats it as the list of that one
  path. No command rewrites it, and no command prints a notice for it
- R3: Every command that reads the whole file refuses, as it refuses a `standards` at fault before this unit, a
  `standards` that is neither a string nor a list, a list that is empty, and a list with an entry that is no path of
  the form. It names the file, the key, what is wrong and what the key must hold. It refuses a path of the list that
  names no file as it refuses the one path before this unit, naming the key and the path, the paths taken in the
  order of the list before `orchestrator` and `roles`
- R4: The list `.agentrite/instructions.md` holds one item `* Standards: ...` for each file of `standards`, in the
  order of the list, each in the form the one item has before this unit. It still says that the standards are the
  project's whole set of rules on how text, documentation, commits, code and tests are written

### The files that load the standards

- R5: `init` writes a missing `CLAUDE.md`, `opencode.json`, `.codex/config.toml`, `.junie/AGENTS.md` and
  `.agents/AGENTS.md`, each for the harnesses it is written for before this unit, so that it names
  `node_modules/agentrite/process.md` and then every file of `standards`, in the order of the list, each in the form
  the file gives the one standards path before this unit. For a `standards` of the kit's one file, the import lines
  or the paths each holds are those `init` writes before this unit
- R6: An `opencode.json` that `init` amends gains each of those paths its `instructions` list lacks, at the end of
  the list, in that order
- R7: Where `init` or `refresh` judges whether one of the five files loads the kit's instructions, which it does
  for the files of the project's harnesses as before this unit, the file loads them when it names `process.md` and
  every file of `standards`, and holds what else it had to hold before this unit, as the line `@AGENTS.md` of
  `CLAUDE.md`. A notice for a file that does not names every line or path it lacks, and a line
  `skipped <file>, which loads ...` names every path. A file names a path only where the path stands whole, and not
  where it is the end of a longer path, so a file that names `node_modules/agentrite/standards.md` alone does not
  name a `standards.md` at the project's root. A `.agents/AGENTS.md` names a path where it holds it as the target
  of a link from the file, as before this unit, whether the link is an import or stands in a sentence. The decision on
  the paths R7 supports gives the paths this
  holds for
- R8: The notice that a file loads the kit's `standards.md` beside the project's own is printed, by `init` and by
  `refresh`, for each of the five files, of the project's harnesses as before this unit, that names
  `node_modules/agentrite/standards.md` while no path of the list is the kit's file, and names the files of the list.
  It is not printed in a project whose list holds the kit's file. Whether a path of the list is the kit's file is
  judged as before this unit, so `./node_modules/agentrite/standards.md` is
- R9: Tests cover R1 to R8: a list of one, of two and a string; each refusal of R3; the list of R4; each of the five
  files as `init` writes it for a list of two; an `opencode.json` amended that lacks one of two; the notices of R7
  for each of the five files lacking one of two, and for each lacking a `standards.md` at the root while it names the
  kit's; a `CLAUDE.md` that lacks `@AGENTS.md` alone; a file of a harness the project does not use, neither written
  nor judged; and the notice of R8 printed, and not printed for a list that holds the kit's file, written with and
  without `./`

### What the kit's instructions say

- R10: `process.md` says, once, that a rule of a project's `AGENTS.md` is neither of the two cases, so that a finding
  that rests on one alone does not block. The second case keeps its meaning: a broken rule of `process.md` or of the
  project's standards, with no exception recorded
- R11: `process.md` says, once, which rule of a project goes where: one on what the committed result must look like,
  which the diff and the commits show, in a standards file, and where things are, which command to run and how an
  agent acts in `AGENTS.md`
- R12: No file of the kit that an agent loads calls the project's standards one file, or says that all that is
  specific to a project is in its `AGENTS.md`: `process.md`, `standards.md`, the six files under `roles/`,
  `templates/project/AGENTS.md` and `templates/project/CLAUDE.md`. Each says the files `.agentrite/instructions.md`
  names where it said the file. In `templates/project/CLAUDE.md` the sentence that gives `AGENTS.md` as the place
  for anything specific to the project is the one that changes, by R11. This repository's
  `extra-roles/security-reviewer.md` says the files where it said the file
- R13: The comment under "Specific to this project" of `templates/project/AGENTS.md` no longer gives house style and
  the rules the code follows as what goes there. It says what goes there by R11, and that a rule on the committed
  result goes in a standards file that `standards` names
- R14: `templates/project/CLAUDE.md` imports every file of `standards`, each on a line of its own
- R15: `roles/review-merger.md` is changed by nothing but R12, and its rule on when a merged finding blocks stays as
  it is
- R16: Apart from R10 to R14, the unit changes no rule of `process.md`, `standards.md` or a role file

### The documents

- R17: `SETUP.md` describes it:
    - "The project's settings" gives `standards` as a list in its table, its default file and its text on the form of
      a path, says that a string is read as the list of one path, and gives what to run after a change of the list
    - "Replacing a role or the standards" says that the list expresses the kit's standards as shipped, standards of
      the project's own in their place, and the kit's with the project's own beside them. It gives the dividing line
      of R11, says that a broken rule of any file of the list blocks and a rule of `AGENTS.md` does not, that the
      kit merges no files and overrides no single rule, so that a project that disagrees with a rule of the kit's
      file replaces that file, and that the kit settles no contradiction between two files of the list. Its
      sentence that with a standards file of the project's own the kit's no longer holds is true only of a list
      without the kit's file, and says so
    - "Installing it into a project" and "How the kit's instructions reach an agent" give what each of the five
      files holds for a list of more than one file, and the notices of R7 and R8. The first no longer gives house
      style and code rules as what the marked section of `AGENTS.md` is for
    - "Updating a project to a newer kit" says that a `standards` written as a string stays valid and asks nothing,
      and that a project that keeps rules on the committed result in its `AGENTS.md` moves them into a standards
      file of its own, adds it to the list, whatever the list holds, adds it to the files that load the standards,
      and runs `npx agentrite refresh`
- R18: "agentrite init", "agentrite refresh" and "agentrite config" of `COMMANDS.md` give R1 to R8 where they
  describe `standards`, the files written, the lines printed and the notices
- R19: `CONTRACTS.md` gives the form of R4 in the entry of the list of the instruction files, and every entry that
  cites a line this unit moves cites the line it is at
- R20: `README.md` says, where it says that a project can replace the standards, that a project names its standards
  files in `agentrite.json`, the kit's, its own or both. The line of `HARNESSES.md` on the limit `agy` documents for
  an instruction file stays true of a list of files. It says how many bytes the kit's instructions, as this unit
  ships them, leave under the limit for standards of a project's own, and that a project past it names the file in
  `.agents/AGENTS.md` in a sentence that says to read it and follow it, with a link and no import

### This repository

- R21: This repository has a standards file of its own, `standards.project.md` at its root, which is not in the
  package. It holds these sections of `AGENTS.md`, each whole, under its heading: "Line limit", "The documents",
  "Exit statuses", "Code on the host and what a unit run brings back" and "The length of the kit's instructions".
  The heading "General guidelines", which holds "Line limit" alone, goes with it
- R22: `AGENTS.md` no longer holds those sections. It keeps its opening, "The kit's command", "The suites", "Ways of
  working", "Security findings" and "Releasing", each as it is but for what R23 allows
- R23: Nothing is removed or condensed in the move. Each sentence, table row, list item, command and link of a moved
  section is in `standards.project.md` with its meaning and its strength, and every link in it resolves from where
  the file is. The words change only where a sentence names the file it is in, as "this `AGENTS.md`" in the files in
  scope, or points at a section that is now in the other file, as "Check files, as for the line limit" of "Ways of
  working"
- R24: The files in scope of "The length of the kit's instructions" hold `standards.project.md` and still hold
  `AGENTS.md`
- R25: `CLAUDE.md`, `opencode.json`, `.codex/config.toml` and `.junie/AGENTS.md` of this repository each name
  `standards.project.md` after the kit's `standards.md`, in the form R5 gives for that file. `.agents/AGENTS.md`
  keeps its two imports and does not import the file: after them it names it in a sentence that says to read it and
  follow it, as `.junie/AGENTS.md` says of its files, by a link that R7 takes as naming it. So a session of every
  harness loads the file or is told to read it. `CLAUDE.md` says where instructions live with the new file among
  them
- R26: The root's `agentrite.json` and `.agentrite/instructions.md` are not changed by this unit, and the suite's
  check that the `refresh` of the installed release finds every file up to date still passes
- R27: "What the repository holds besides the package" of `CONTRIBUTING.md` holds a row for `standards.project.md`,
  and "The kit's own copy of the kit" there says that the file is named in `standards` of the root's
  `agentrite.json` once the repository moves to the release that holds this unit
- R28: `record.md` accounts for the move, section by section: where each moved section is, and each sentence whose
  words changed with why. It names the units and commits that the reworded text of each file in scope was checked
  against, as "The length of the kit's instructions" asks
- R29: Every pointer in a document of this repository to a moved section names the file the section is in, as the
  one of `RELEASING.md` to the files in scope of "The length of the kit's instructions". What `CONTRIBUTING.md` says
  `CLAUDE.md` imports stays true. A pointer to a section that stays, as those to "Security findings", is not changed

## Decisions

- **The usage the unit supports.** A project on the kit that uses the kit's standards as shipped, standards of its
  own in their place, or both, and whose `CLAUDE.md`, `opencode.json`, `.codex/config.toml`, `.junie/AGENTS.md` and
  `.agents/AGENTS.md` are kept by hand once they exist, as before this unit. Its roles, the reviewer first, read
  from `process.md` what blocks. The requirements on the setting hold for a file a developer edits by hand, for a
  list in the order they wrote it, and for projects set up by any release that had `standards`
- **The paths R7 supports.** The human decided it, on a stop of the unit's run. R7, and R8 where it judges whether
  a file names a path, hold where neither the path of the list nor a longer path a file holds, of which it is the
  end, holds a space or begins with `@` or `-`. Where either does, whether the file names the path is judged as a
  best effort, and a wrong judgement is a limitation and no failure of R7 or R8: a notice that is missing, or one
  too many. So a file that holds `Team Standards.md` or `@team/standards.md` may be taken to name `Standards.md` or
  `team/standards.md`, and a list that holds `- rules.md`, the dash and the space being of the name, may be judged
  wrongly, beside `rules.md` and as the only path of the list alike. A file of prose kept by hand cannot show
  where such a path begins or ends, as the list item `- Team Standards.md` has the form of `- Read Standards.md`,
  and each fix of one such case in review opened another. This limits what R7 and R8 promise and not what R1 and
  R3 accept: the form of a path of `standards` stays what it is. Rejected: refusing such a path in
  `agentrite.json`, which would refuse a file a project may have for the sake of a notice, and going on fixing each
  case
- **The dividing line is by what a rule is on.** The human decided it. The standards hold what the committed result
  must look like, rules that the diff and the commits show kept or broken, and a broken one blocks. `AGENTS.md`
  holds orientation and behaviour: where things are, which command to run, how an agent acts. A rule there never
  blocks, and a finding on one is reported without blocking. `process.md` stays how a unit moves through its life,
  and a broken rule of it blocks as before. Rejected: making every rule of `AGENTS.md` block, since an `AGENTS.md`
  holds things that should not, and folding the process into the standards, since a project replaces its standards
  and never the process
- **One list, and no second way.** The human decided it. The contents of the list say whether a project uses the
  kit's standards, its own or both. Rejected: a second key for files beside the kit's, which would give a way to
  replace and another to extend, and merging within a file or overriding one rule, which needs a form for rules
  that a Markdown file does not have. A project that disagrees with one rule of the kit's file replaces the file,
  and then gets none of the kit's later changes to it, as before this unit
- **A string stays valid, for good.** Other projects are on the kit, and an update must not break them: a list
  alone would have every command that reads the file refuse it until the project edits it. This repository needs
  it too, since its root is a project of the installed release, which takes only a string, and is read by the
  working tree, which takes either. Rejected: `refresh` rewriting the string as a list, since no command writes an
  `agentrite.json` that exists, and the edit would change a file the project owns for no change in what it means;
  and a notice for the string, which would be printed in every project for as long as it stays. See BTR3
- **The kit settles no contradiction between two files of the list.** Both are the project's standards, and a rule
  of either that is broken blocks. A project whose files contradict each other changes one of them. The order of
  the list is the order the kit names the files in where it writes them, and gives no file precedence
- **An amended `opencode.json` may hold the paths in another order than the list.** A path it lacks is added at
  the end, as before this unit, so a file that held the second path of the list gets the first after it. The order
  gives no precedence, so nothing follows from it, and `init` reorders nothing in a file the project keeps
- **One item per file in the list of the instruction files.** The item of a standards file keeps the form it has,
  so a reader of the list that finds the one item finds each. Rejected: one item that names several files, which
  changes the form for every project
- **The two sentences of R10 and R11 are in `process.md`.** Every role and every session reads it, and the cases
  that block are there. Without R10, source reviews keep disagreeing on a rule of `AGENTS.md`, and the review-merger
  makes each disagreement blocking, as in the four units. Without R11, an agent that records a convention, as
  "Where instructions belong" asks, puts a rule on the result into `AGENTS.md`, where it never blocks and nothing
  says so. They are stated in no role file
- **A finding that rests on a rule of the standards still blocks when `AGENTS.md` states the same.** The reviews of
  0158 and 0180 that blocked an overlong line by "Match the surrounding code" named a rule of the standards. This
  unit changes nothing of that rule
- **Overlong lines of code get no mechanical check.** The human decided it. The `pre-commit` hook checks Markdown,
  as unit 0134 built it, and code stays with the reviewers: at worst a reviewer reports a line and the implementer
  wraps it. With the limit in a standards file, such a finding blocks under one reading. Nobody adds a check for it
- **The review-merger's rule is not changed.** The human decided it. The rule turned a disagreement on what the
  texts mean into a blocking finding. With the texts reading one way, the sources have nothing to disagree on here
- **In this repository the sections move whole.** Each of the five is on the committed result. Two hold a sentence
  on behaviour: "The documents" asks that the parts a change touches are read first, and "The length of the kit's
  instructions" says what the specifier does before a finding is settled by text in a file in scope. Each stays
  with its section, since taking it out would reword both files and leave a rule apart from what it refers to. The
  file reaches every session, by R25: loaded as `AGENTS.md` is, but under Codex and Junie, which read it on the
  instruction of their file as they read the kit's, and under `agy`, which reads it on the sentence of R25
- **`agy` is told to read `standards.project.md`, and does not import it.** The human decided it on the spec
  review. `agy` reads the root `AGENTS.md` and `.agents/AGENTS.md` as rules files of their own, cuts each at 24,000
  bytes and inlines an import into the file that names it. This repository's `.agents/AGENTS.md` with `process.md`
  and the kit's `standards.md` is 18,736 bytes, and the five sections are about 10,128, so an import would have
  the end of the file cut. Told to read it, `agy` reads it whole, and whether it does is the model's, as it is for
  Codex and Junie. `agy` has run roles in this repository, the reviewer and the implementer, so an import that is
  cut would reach a role. Rejected for that: importing the file and recording the cut
- **For every other project the limit of `agy` stays a limitation.** `init` writes `.agents/AGENTS.md` with an
  import for every file of the list, by R5, and the kit does not check the sum, as before this unit. Rejected: the
  kit writing a sentence to read in place of an import, and a check of the bytes. Nobody but this repository has
  met the limit, `HARNESSES.md` describes the failure, and a project mends it by hand in a file it keeps by hand,
  as R20 has that line say
- **"Security findings" and "Releasing" stay in `AGENTS.md`.** The human named them as behaviour. Some of their
  rules can be seen in the commits. See BTR2
- **The file is `standards.project.md`.** The root holds the kit's `standards.md`, which ships, so the repository's
  own file needs another name, and `orchestrator.project.json` is the name of the repository's own definition
- **The root's `agentrite.json` names the file only after the release.** The root is a project of the installed
  release, which refuses a list, and its files are judged against that release. Until the repository moves to the
  release that holds this unit, every session gets `standards.project.md` by R25, and the list
  `.agentrite/instructions.md` does not name it. In that time the roles work under the installed release's
  `process.md` too, so the contradiction this unit removes holds here until that move, whatever this unit did.
  Naming the file in `standards`, and the `refresh` that follows, is a unit of its own after the release, since
  step 6 of `RELEASING.md` carries out only a line to add or a command to run
- **`CHANGELOG.md` is not changed.** Its section is written at the release. What a project does at the update is in
  `SETUP.md`, by R17

## Non-goals

- A check of the length of a line of code, in a hook, in the change check or in a command
- A change to how the review-merger decides whether a merged finding blocks
- Merging standards files, overriding a single rule of one, or a precedence between the files of the list
- Replacing or extending `process.md`, which stays the same in every project
- A file for what a project adds to one role. That stays in `AGENTS.md`, as "Replacing a role or the standards" says
- Moving rules out of the `AGENTS.md` of any other project. `SETUP.md` says what such a project does
- Finding a file that still loads a standards file the project took out of the list, other than the kit's
- Naming `standards.project.md` in the root's `agentrite.json`, which waits for the release

## Beyond the request

1. Refusing a list that names one path twice. It costs a check, its message, a test and a sentence in `SETUP.md`.
   Without it the file is listed twice in `.agentrite/instructions.md` and named twice in the files `init` writes,
   which the developer sees in the diff and mends by removing a line
2. Moving the rules of "Security findings" and "Releasing" that the commits show into `standards.project.md`: that a
   security finding, its decision and its outcome are in nothing committed, that a fix is described by what it
   changes and not by the attack it stops, that such a fix is specified as a feature or a task with no observed
   behavior, and that no unit writes a section of `CHANGELOG.md`. It costs splitting two sections over two files.
   Without it a break of one of them is reported without blocking
3. A notice of `refresh` for a `standards` written as a string, or a command that rewrites it as a list. It costs
   the notice or the command, tests and text in `COMMANDS.md`. Without it projects keep either form, which mean the
   same, and `SETUP.md` describes both
4. A check, by a test of this repository, that `AGENTS.md` and `standards.project.md` together hold every sentence
   `AGENTS.md` held before the move. It costs a test that is of use once. Without it the reviewer checks the move
   against the account of R28
