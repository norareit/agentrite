# Delegation to a role of an extension

## Approach

The settings and the manifest each learn `delegations`, the judging of the extensions ties the two together, and
`approve` and `complete` get a second way to write their entry. Without `--role` and `--author` neither command calls
anything new.

### Where each part goes

* `scripts/agentrite-settings.mjs` exports `DELEGATED_ACTIONS`, `['approve', 'complete']`, and judges `delegations`
  beside an extension's name in `parseExtensions`, which gets the parsed roles for it (R1). The sandbox's wrapper runs
  this module, so it gets no new import
* `scripts/agentrite-extensions.mjs` reads `delegations` of a manifest and judges the grants (R2, R3).
  `parseManifest` returns `{ commands, delegations }`, since the tests alone call it. `readExtensions(root, project,
  kitCommands)` takes `project` as `{ extensions, roles }` in place of the list of names, and still returns the
  commands. It exports the comparison of two files, which R12 needs too
* `scripts/agentrite-delegation.mjs`, new, holds what is pure of a delegated command: the two options and what is wrong
  with them, the lookup of the grant, the check of the last entry, the text of the entry and the end of the subject
* `scripts/agentrite-log-forms.mjs` gets `delegatedAction(entry)`, which gives `approve`, `complete` or `null` for an
  entry, and which `complete` and the statistics read
* `scripts/agentrite.mjs` holds what reads git and the files: `grantingExtension(root, prefix, settings, action,
  role)`, which `approve` and `complete` call only with the two options

### Points that are easy to get wrong

* **Same file.** R3 and R12 compare files and not strings. Both paths are resolved in the working tree as they are
  written, with `realpathSync.native` as `readExtensions` does for a command, so that a linked package and
  `./node_modules/...` hold. A path that names nothing is the same file as no other
* **Reading the default branch.** `defaultBranch` may hold any string, and `<name>~1` would be read as a revision. The
  branch is looked up with `git show-ref --verify --hash refs/heads/<defaultBranch>`, which takes an exact reference
  alone, and the file is then read with `git cat-file blob <hash>:<prefix>agentrite.json`, where `<prefix>` is that of
  `repositoryPrefix`, since a project may be a directory of a larger repository. The text goes through `parseSettings`
  and not `readSettings`: whether the other paths name files is a matter of the working tree's file, which the command
  has read already
* **The order of the refusals.** A delegated command first reads the settings of the working tree, the branch and the
  unit's directory, as today. Then, before the lock: the default branch and its file, the role in `roles`, an extension
  at fault, the grant, the file of the role in the working tree. Under the lock come all checks the command makes
  today, and the last entry of the log after them, from the text of the record the command has read
* **A role the working tree lacks.** When `roles` of the working tree does not hold the role at all, the command
  refuses as when `roles` of the default branch does not, naming which of the two lacks it
* **The message without a grant** always says that a delegation is granted in `agentrite.json` on the default branch,
  which it names. So a grant the working tree or the branch alone holds needs no case of its own (R12). The message
  for a role that `roles` of the default branch lacks says the same
* **A granted role may be named `reviewer`** or `review-merger`, when `roles` gives the extension's file for it. Its
  delegated approval is then an entry of the reviewer, and `isReviewing` of `scripts/agentrite-complete.mjs` must pass
  over it, or `complete` refuses the unit for a review not of the form (R8)
* **The variant.** `complete` names the variant of the run it read. `approve` names none, since it runs on the default
  branch alone. `approve` takes the last entry of the whole `## Log`, `complete` the last of `runEntries`
* **The entry** is written with `logEntry` of `scripts/agentrite-log.mjs`, which gives the form and the wrapping of an
  agent's entry. Neither command calls `appendToSessionTrace` (R8)

### What is refactored first

`approve`, `cancel`, `complete` and `log` each hold a function `tokensError`, all equal in what they do but for the
options they take. With two more options in two of them they would be four copies of one rule. They become one
`tokensError(options, values, tokens)` beside `optionError` in `scripts/agentrite-run.mjs`. The checks of `log` on a
line break and on a `]` in the author become two exported functions, called in the order they run in today, so that
the messages do not change.

The signatures of `parseManifest` and `readExtensions` change here too, with the tests that call them, so that the
commit of the tests breaks no test of existing behavior: `parseManifest` returns `{ commands }` and `readExtensions`
takes `{ extensions }`. What they gain, `delegations` and `roles`, comes with the code.

For the same reason a test file that exists already loads an export that is not there yet with `await import` inside the
test, as `C33` of `tests/contracts.test.mjs` does. A static import would fail the whole file.

## Files

- `scripts/agentrite-run.mjs`, `scripts/agentrite-log.mjs`, `scripts/agentrite-cancel.mjs`: the refactoring
- `scripts/agentrite-settings.mjs`: `DELEGATED_ACTIONS`, and `delegations` of `extensions`
- `scripts/agentrite-extensions.mjs`: `delegations` of the manifest, and the judging of the grants
- `scripts/agentrite-delegation.mjs`: new
- `scripts/agentrite-log-forms.mjs`: `delegatedAction`
- `scripts/agentrite-approve.mjs`, `scripts/agentrite-complete.mjs`: the options, the forms, and `isReviewing`
- `scripts/agentrite.mjs`: the calls of `readExtensions`, `grantingExtension`, `approve` and `complete`
- `spec-review-stats.mjs`: `approvalIndex`
- `package.json`: `scripts/agentrite-delegation.mjs` in `files`
- `process.md`: the rule on the commands and the meaning of `approved`
- `EXTENSIONS.md`, `CONTRACTS.md`, `COMMANDS.md`, `SETUP.md`, `README.md`: as R10 says
- `tests/agentrite-delegation.test.mjs`: new, the pure functions and the end-to-end tests
- `tests/agentrite-settings.test.mjs`, `tests/agentrite-extensions.test.mjs`, `tests/agentrite-refresh.test.mjs`,
  `tests/agentrite-approve.test.mjs`, `tests/agentrite-complete.test.mjs`, `tests/agentrite-cancel.test.mjs`,
  `tests/agentrite-log-forms.test.mjs`, `tests/agentrite-run.test.mjs`, `tests/agentrite-init.test.mjs`,
  `tests/spec-review-stats.test.mjs`, `tests/contracts.test.mjs`, `tests/process-rules.test.mjs`,
  `tests/package-documents.test.mjs`: the changed and added assertions

## Tasks

The refactoring:

- [x] Replace the four `tokensError` functions by one in `scripts/agentrite-run.mjs`, with a unit test in
  `tests/agentrite-run.test.mjs`, and export the two checks of the author from `scripts/agentrite-log.mjs`. No
  existing assertion changes (R4)
- [x] Have `parseManifest` return `{ commands }` and `readExtensions` take `{ extensions }` in place of the names, at
  their two calls in `scripts/agentrite.mjs` and in `tests/agentrite-extensions.test.mjs` and `C33` of
  `tests/contracts.test.mjs`. What the assertions check stays as it is (R2, R3)

Tests, which fail until the code is there:

- [x] In `tests/agentrite-settings.test.mjs`, test that `delegations` with either key, both or none is taken and kept as
  written, that another key beside the name is still ignored, and that `parseSettings` refuses one that is no object,
  one with another key, with the message that only approving a unit and setting it `implemented` can be delegated, and
  one whose value is no string or no role of `roles`, `constructor` among them (R1, R11)
- [x] In `tests/agentrite-extensions.test.mjs`, test `delegations` of a manifest: taken with either key, both or none,
  and at fault for no object, another key, a path that is no path of the package and one that names no regular file.
  Change the assertion that ignores `"delegations": 5` (R2, R11)
- [x] There, test the judging of a grant: it holds through a linked package and a path written with `./`. It is at
  fault when the manifest asks nothing, asks for the other action alone, or `roles` gives another file, a copy of the
  same text outside the package among them, with a message that names the extension, the action, the role and the file
  that must be there. An ask without a grant is no fault (R3, R11)
- [x] In `tests/agentrite-refresh.test.mjs`, test that `refresh` refuses a grant that does not hold, writes nothing and
  exits 1, and in `tests/agentrite-extensions.test.mjs` that a command of an extension refuses it too (R3, R11)
- [x] In `tests/agentrite-approve.test.mjs` and `tests/agentrite-complete.test.mjs`, test the parsing: both options in
  any order, one without the other, each twice, each without a value, an author with a line break, with a `]` and
  `human`, and `--force` with either or both of them, with its message. In `tests/agentrite-cancel.test.mjs`, test that
  `cancel` refuses `--role` and `--author` as unknown options (R4, R11)
- [x] Change the forms of the two commands in the usage that `tests/agentrite-init.test.mjs`,
  `tests/agentrite-run.test.mjs` and `tests/agentrite-complete.test.mjs` expect (R4)
- [x] In `tests/agentrite-log-forms.test.mjs`, test `delegatedAction` for both actions, a feature and a task, with and
  without a variant, wrapped over two lines, and that it is `null` for the entries of `[human]` and for an agent's entry
  that only mentions a delegation. There too, test that a delegated entry is no proposed decline, no decline and no
  decision (R8, R11)
- [x] In `tests/agentrite-complete.test.mjs`, test that `lastReview` passes over a delegated approval by a role named
  `reviewer`, both with a review after it and with none, where the message is that the run has no review (R8, R11)
- [x] In `tests/spec-review-stats.test.mjs`, test that `approvalIndex` finds a delegated approval, and no delegated
  setting to `implemented` (R8, R11)
- [x] Write the unit tests of `tests/agentrite-delegation.test.mjs`: the lookup of the grant, with the message that
  names the action, the role and the default branch, and with the other action where the role is granted that; the
  check of the last entry, by role, by author, for an empty log and for the run of a variant; and the entries and
  subjects of R7 for a feature, a bug and a task, with and without a variant, wrapped at 120 (R6, R7, R11)
- [x] There, write the end-to-end test on a git project with an extension made by `writeExtension`, which ships two role
  files, asks for both actions and has a command that runs the kit's command on the arguments it gets. The grant is
  committed on the default branch. The role logs, and the extension's command approves a feature. The unit's branch is
  cut, the work, the review and the entry of the second role are committed, and the command sets the unit to
  `implemented`. Test each entry, subject, printed line and commit of `record.md` alone, and that afterwards the change
  check passes and `units --json` gives the unit in the form it has after the human's commands (R6, R7, R8, R11)
- [x] There, test the same for a task's approval, and for a delegated `complete` on a variant's branch, where the last
  entry of the unit's own run is another's (R6, R7, R11)
- [x] There, test that no session trace line is written by either delegated command, with the environment of a session
  set (R8, R11)
- [x] There, test each refusal of R4 with status 2, and each of R6 with status 1, nothing written and nothing
  committed: a role `roles` lacks, no grant, the other action granted, an extension at fault with the message `refresh`
  prints for it, and a last entry of another role, of another author and of `[human]`. Test too that a delegated
  `complete` with a blocking finding open, with a proposed decline undecided and with code after the review refuses
  with the message it gives without the options (R4, R6, R11)
- [x] There, test R12: a grant in the working tree alone, a grant committed on the unit's branch alone, a role that
  `roles` of the branch gives another file, with both paths named, a role that the branch lacks, no local default
  branch while `origin/` holds one, a default branch whose head has no `agentrite.json` and one whose file is not
  valid, and a project in a subdirectory of its repository, which is taken (R12, R11)
- [x] There, test that `approve` and `complete` without the options write `[human]` and succeed while an extension is at
  fault and a grant does not hold (R5, R11)
- [x] In `tests/contracts.test.mjs`, extend `C2` by an entry each command writes by delegation, read back by
  `logEntries`, and `C33` by the `delegations` of the example of `EXTENSIONS.md`. Add `C40`: the example of a grant in
  `EXTENSIONS.md` is taken by `parseSettings` with its role in `roles`, and the two command lines the document shows
  are taken by the parsers of `approve` and `complete` (R10, R11)
- [x] In `tests/process-rules.test.mjs`, test that `process.md` names `--role` and `--author` in the paragraph on the
  three commands, and in no other (R9)
- [x] In `tests/package-documents.test.mjs`, add `scripts/agentrite-delegation.mjs` to the list of the package's files,
  after `scripts/agentrite-extensions.mjs` (R4)

The code:

- [x] Judge `delegations` in `parseExtensions` of `scripts/agentrite-settings.mjs` (R1)
- [x] Read `delegations` of a manifest in `scripts/agentrite-extensions.mjs`, with its paths judged as those of the
  commands are (R2)
- [x] Judge each grant there, after the extension's own faults and the clashes of its commands, and pass `extensions`
  and `roles` at the two calls in `scripts/agentrite.mjs`, those of `refresh` and `extensionCommand` (R3)
- [x] Write `delegatedAction`, and use it in `isReviewing` of `scripts/agentrite-complete.mjs` and in `approvalIndex` of
  `spec-review-stats.mjs` (R8)
- [x] Write `scripts/agentrite-delegation.mjs` and add it to `files` of `package.json` after
  `scripts/agentrite-extensions.mjs` (R4, R6, R7)
- [x] Take the two options in `parseApproveArgs` and `parseCompleteArgs`, each of which gives `delegate`, the role and
  the author, or `undefined`. The forms become `agentrite approve <unit> [--role <role> --author <author>]` and
  `agentrite complete <unit> [--force | --role <role> --author <author>]` (R4)
- [x] Write `grantingExtension` in `scripts/agentrite.mjs`, with the reading of the default branch, in the order under
  "Points that are easy to get wrong" (R6, R12)
- [x] Have `approve` and `completeUnit` check the last entry and write the delegated entry and subject when `delegate`
  is given, and leave their path without it as it is (R5, R6, R7)

The documents:

- [x] Find the commits that wrote the two passages of `process.md` with `git log -S`, `e4c9fc03` of unit 0121 among
  them, and the requirements of their units. Then change the paragraph on the three commands to say once that an agent
  approves a unit or sets it `implemented` without the human's decision only in a role that `agentrite.json` delegates
  that action to, by the command with `--role` and `--author`, and the sentence on `approved` to admit the approval by
  such a role. Change no condition for `implemented`, and name the units and commits checked in `record.md` (R9)
- [x] `EXTENSIONS.md`: in "What an extension may add", taking a delegation. In "What an extension never does", that it
  never cancels, never forces, never writes `[human]` and never sets a status but by the two commands, and in the
  paragraph on what the kit enforces, what it checks of a delegation and what it takes the caller's word for. In "The
  manifest", `delegations` in the example and the list, the grant that does not hold among the faults, and `^9.9.0` as
  the peer of an extension that asks (R10)
- [x] `EXTENSIONS.md`: a section "Taking a delegation" after "A role of an extension", with the lines the extension's
  documentation gives a project to grant, that the role logs its decision on the unit first, the two command lines, the
  entries they write, what they refuse, and that the grant is read from the local default branch (R10)
- [x] `COMMANDS.md`: the rows and the sections of `approve` and `complete`, with the two options in their tables, the
  delegated entry and subject, the refusals in the order the code makes them and the wrong arguments, and the grant that
  does not hold in the section of `refresh`. Correct the sentences there that the options make false, such as that
  `approve` takes no option and that the entry names the human whoever runs the command (R10)
- [x] `SETUP.md`: `delegations` in "The project's settings", in the item on `extensions` that says the kit ignores its
  keys, and `approve` and `complete` in the table's rows of `roles` and `extensions`. In what to run after a change,
  that a grant holds once it is on the default branch. In "Installing an extension", that installing grants nothing and
  how a project grants. In "Updating a project to a newer kit", that a project does nothing for this release, but one
  that holds a key `delegations` beside an extension's name already, which is now read (R10)
- [x] `README.md`: name the delegated role beside the human in the rows `approved` and `implemented` of the table of
  statuses, and change nothing else (R10)
- [x] `CONTRACTS.md`: the delegated entries in C2, `delegations` in C33, and a new C40 on the grant and the two
  delegated command lines, guarded by its test. Bring the line numbers it cites of every script this unit changed up to
  date, in the other entries too (R10)

## Verification

- [x] `npx rumdl fmt` was run on the Markdown files of each commit before it, and no line it leaves alone is over 120
  characters but the rows of tables
- [x] The requirements were read against the diff, and each refusal of R1, R3, R4, R6 and R12 has a test that fails
  without it
- [x] Every refusal `COMMANDS.md` and `EXTENSIONS.md` give was compared with the message the command prints
- [x] The diff touches nothing under `roles/`, `extra-roles/` or `templates/`, nor `CHANGELOG.md` or the version in
  `package.json`
- [x] `npm test` passes on the final tree
- [x] `npm run check-changes` passes on the final tree, committed

## Commit Points

- [x] The refactoring. The suite passes
- [x] The tests, before the code. Those of the new behavior and the changed assertions fail there, and every other
  passes
- [x] The code with `package.json`, and `process.md`, `EXTENSIONS.md` and `CONTRACTS.md`, whose text the tests read,
      with the entry of `record.md` on what `process.md` was checked against. The suite passes from here on
- [x] `COMMANDS.md`, `SETUP.md` and `README.md`

## Review findings

The findings of the merged review of `ea723914`, all accepted by the definition of the orchestrator.

- [x] Tests of `S1`, `S2`, `S6`, `S7`, `P1` and `C2`, before the code. Those of `S1`, `S2`, `S7` and `C2` fail there.
  Those of `S6` and `P1` pin what the code does already, and pass
- [x] `S1`: compare the files that `roles` names as the role loader resolves them, and name that file in the refusal
- [x] `S7`: know the author of the last entry where the wrapping broke a run of spaces
- [x] `S2` and `C2`: `spec-review-stats.mjs` finds the commit of a wrapped entry and counts no delegated entry as a
  spec review
- [x] `S3`, `S4` and `S5`: the documents on the role that takes a delegation, one manifest, peer range and grant that
  hold together, and the row of `refresh`
- [x] `C1` and `C3`: the type in the test, and one reading of the two options for `approve` and `complete`
- [x] `npm test` and `npm run check-changes` pass on the final tree

## Findings of the second review

The findings of the merged review of `bcc088ee`, all accepted by the definition of the orchestrator.

- [x] Tests of `S1`, `S2` and `S7`, before the code, which fail there
- [x] `S7`: break an entry inside the brackets of its author only where reading it gives the author back, and compare
  the author exactly
- [x] `S1`: name in the refusal of a grant only a path of `roles` that leads to the manifest's file
- [x] `S2`: `spec-review-stats.mjs` takes the first commit whose record holds the entry itself
- [x] `C4`: no line of code over 120 characters
- [x] `npm test` and `npm run check-changes` pass on the final tree

## Findings of the third review

The finding of the merged review of `cfeff354`, accepted by the definition of the orchestrator.

- [x] The test of `S1`, before the code, which fails there
- [x] `S1`: where neither path the refusal tries leads to the manifest's file, name that file and both ways out, in the
  message and in `COMMANDS.md`
- [ ] `npm test` and `npm run check-changes` pass on the final tree
