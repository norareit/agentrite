# Delegate the decision on a proposed decline

## Approach

`decide` becomes the third action of `DELEGATED_ACTIONS`, a command of its own writes the entry, and `declineDecision`
reads that entry beside the human's, so that `complete` takes both by one reading. The instructions say once, in
`process.md`, that such a decision counts as the human's.

### Where each part goes

* `scripts/agentrite-settings.mjs`: `decide` in `DELEGATED_ACTIONS`, and the two messages of `checkDelegations`. The
  sandbox's wrapper runs this module, so it gets no new import
* `scripts/agentrite-extensions.mjs`: `DELEGATIONS_MUST`. The judging of a manifest and of a grant iterates the
  actions already and does not change
* `scripts/agentrite-decide.mjs`, new, pure: the form and the parser of the command, its refusals of a branch, a status
  and a label, the subject and the line printed
* `scripts/agentrite-delegation.mjs`: `delegatedDecisionEntry` beside the two entries it holds, and
  `delegateValueError`, what is wrong with the values of a role and an author that are both given, taken out of
  `delegationError`
* `scripts/agentrite-log-forms.mjs`: the form of R4, read by `declineDecision`
* `scripts/agentrite-complete.mjs`: the message for a decision `to be fixed` that no review follows
* `scripts/agentrite-run.mjs`: `tokensError` takes how many words the command takes, 1 when not given, since `decide`
  is the first of its callers to take two
* `scripts/agentrite-record.mjs`: `uncommittedRefusal` knows the act `decides`
* `scripts/agentrite.mjs`: the function `decide`, its entry in `COMMANDS` directly after `complete`, and the types of
  the action of `grantingExtension` and the act of `checkCommitted`

### Points that are easy to get wrong

* **The entry of R4 is read by `declineDecision` and not by `delegatedAction`.** `delegatedAction` keeps giving
  `approve`, `complete` or `null`. `isReviewing` and `spec-review-stats.mjs` read it, and a deciding role named as a
  reviewing one is outside the supported usage
* **Who may stand in which form.** `declineDecision` takes the form of today of `[human]` alone. It takes the form with
  ``by the delegation of `<extension>` `` only of an entry with a role whose author is not `human`. An agent's entry
  without the delegation decides nothing. What it returns keeps its two keys, since tests compare it whole.
  `implementerDeclineDecision` does not change
* **The message of `complete` for `to be fixed`.** Where every such decision after the last review is an entry of
  `[human]`, the message is that of today, to the letter. Where one is delegated, it is `the decision to fix S1, S2
  came after the last review, and the fix is reviewed first`, each label once. `decisionsRefusal` tells them apart by
  the author of the entry. A decision `to be fixed` counts also when a later one reversed it
* **The label.** The decline judged is the last entry of the run that proposes to decline that label, whoever made it,
  as `complete` reads it. A decision counts only when it stands after that entry, so a finding proposed again after a
  decision can be decided again
* **The order of the refusals.** First the settings, the branch checked out or none, and the unit's directory. Then,
  before the lock, `grantingExtension` with the action `decide`. Under the lock: the record, the branch by
  `runOfBranch`, the status, the files not committed, the label, and last the entry of the role by `lastEntryRefusal`
  with the run's name
* **Messages of its own.** `branchRefusal` and `statusRefusal` of `complete` speak of setting a unit to
  `implemented`, so `decide` has its own. The last line of `uncommittedRefusal` says what the human does, which is
  false here: for `decides` it opens `A decision is made on what is committed`, and the three others stay to the letter
* **Both options are required.** `readDelegation` passes when both are left out, and its message for one says "both or
  neither". `parseDecideArgs` therefore asks for each itself and shares only `delegateValueError`
* **The commit** is made with `commitRecordAlone`, as that of `approve`, on the text `appendedEntry` gives, and not
  with `loggedRecord`, which sets a status, nor with `commitEntryAlone` of `log`. Nothing calls
  `appendToSessionTrace`
* **What stays as it is**, on purpose: the message of a lock that is not free, which names `log`, `approve`, `cancel`
  and `complete` and which R8 keeps for them; the messages of `complete` and of the orchestrator that the human
  decides a decline, by the decisions of the spec; and `research/`, which reads records of the past
* **The messages for a `delegations` that is no object** name the keys too, in the settings and in the manifest. They
  name all three actions, as the message for an unknown key does, since either would else state a form that is not the
  one taken

### What the instructions say

`process.md` gets the rule in the paragraph on the commands, which `tests/process-rules.test.mjs` holds to be the one
that delegates. It says that a role that `agentrite.json` delegates it to may decide a proposed decline, by
`npx agentrite decide`, that its decision then counts wherever the process or a role file asks for or speaks of the
human's decision on a proposed decline, and that the last decision on a label in a run holds. Every role reads it, so
the role files change only where they say that the human alone decides, or give the form of a decision:

* `roles/implementer.md`: the bullet "Only the human turns a proposed decline into a decision" says instead that the
  implementer never decides its own proposal, and that the finding is open until the human or a delegated role decides
  it, with the rest of the bullet kept. The bullet on the form of the human's decision gains one sentence: a delegated
  role's is the entry `npx agentrite decide` writes, in which ``by the delegation of `<extension>` `` stands before the
  colon. That an agent writes a `[human]` decision only for one of the human stays
* `roles/reviewer.md`: the sentence of "Reporting" that the human decides a proposed decline, and the bullet of "Record
  that you reviewed" that calls it the human's to decide, admit the delegated role
* `roles/review-merger.md`: no change. Its two places speak of the human's decision, which the rule of `process.md`
  covers, and neither says that only the human can make one

## Files

- `tests/delegation-project.mjs`: new, the git project with an extension that `tests/agentrite-delegation.test.mjs`
  holds today, for that file and the tests of `decide`
- `scripts/agentrite-settings.mjs`, `scripts/agentrite-extensions.mjs`, `scripts/agentrite-delegation.mjs`,
  `scripts/agentrite-log-forms.mjs`, `scripts/agentrite-complete.mjs`, `scripts/agentrite-run.mjs`,
  `scripts/agentrite-record.mjs`, `scripts/agentrite.mjs`: as above
- `scripts/agentrite-decide.mjs`: new
- `package.json`: `scripts/agentrite-decide.mjs` in `files`
- `process.md`, `roles/implementer.md`, `roles/reviewer.md`: as above
- `EXTENSIONS.md`, `CONTRACTS.md`, `COMMANDS.md`, `SETUP.md`, `ROLES.md`, `ORCHESTRATOR.md`, `README.md`: as R9 says
- `tests/agentrite-decide.test.mjs`: new, the pure functions and the end-to-end tests
- `tests/agentrite-settings.test.mjs`, `tests/agentrite-extensions.test.mjs`, `tests/agentrite-delegation.test.mjs`,
  `tests/agentrite-log-forms.test.mjs`, `tests/agentrite-complete.test.mjs`, `tests/agentrite-run.test.mjs`,
  `tests/agentrite-init.test.mjs`, `tests/agentrite-record.test.mjs`, `tests/contracts.test.mjs`,
  `tests/process-rules.test.mjs`, `tests/package-documents.test.mjs`: the changed and added assertions

## Tasks

The refactoring, which changes no behavior and no assertion:

- [x] Move the project of `tests/agentrite-delegation.test.mjs`, from `settings` to `assertChecksPass`, with the
  constants these use, to `tests/delegation-project.mjs`, and import it there. Let the fixture take the delegations and
  the role files of the manifest, with those of today when not given (R10)
- [x] Take `delegateValueError(role, author)` out of `delegationError` in `scripts/agentrite-delegation.mjs`: a line
  break in either, a `]` in the author, and the author `human` (R2)

Tests, which fail until the code is there. A file that exists loads an export that is not there yet with
`await import` inside the test, so that its other tests still run:

- [x] In `tests/agentrite-settings.test.mjs` and `tests/agentrite-extensions.test.mjs`, test that `delegations` with
  `decide` alone and with all three keys is taken, that `decide` is judged as the other two are, by the role `roles`
  holds and by the file the manifest names, and that the messages for an unknown key and for no object name all three
  actions (R1, R10)
- [x] In `tests/agentrite-run.test.mjs`, test `tokensError` with two words: two pass, a third is refused, and without
  the number a second is refused as today. In `tests/agentrite-record.test.mjs`, test the last line of
  `uncommittedRefusal` for `decides` (R2, R3, R10)
- [x] Add the form of `decide` after that of `complete` in the usage that `tests/agentrite-init.test.mjs` and
  `tests/agentrite-run.test.mjs` expect (R2, R8)
- [x] In `tests/agentrite-log-forms.test.mjs`, test that `declineDecision` reads the entry of R4 for both decisions,
  with and without a variant and wrapped inside `to be fixed`. It gives `null` for that form by `[human]`, for it with
  no role, and for an agent's entry without the delegation. `delegatedAction`, `proposedDecline` and
  `implementerDeclineDecision` give `null` for the entry of R4 (R5, R10)
- [x] In `tests/agentrite-complete.test.mjs`, test `decisionsRefusal`: a delegated `declined` settles the decline, of
  its label and its run alone. A delegated `to be fixed` after the last review is refused with the message above, which
  does not hold `the human decided`, and passes once a review follows. With one decision of a role and one of the human
  after the review the message is the same, and with decisions of the human alone it is that of today. A role's
  `declined` that the human overrules by `to be fixed` is refused until a review, and so is a role's `to be fixed` that
  the human reverses (R5, R7, R10)
- [x] Write the unit tests of `tests/agentrite-decide.test.mjs`. `parseDecideArgs` takes the arguments in any order and
  refuses, with its usage: no unit, no label, a third word, an unknown option, each option twice, each option without
  its value, a value given to `--declined`, both decisions, none, no `--role`, no `--author`, neither, a label that is
  empty or holds a space, a tab or a backtick, a role or an author with a line break, an author with a `]` and the
  author `human`. Test the refusal of a label for no proposal, for one decided by the human and by a role, and for one
  proposed again after a decision, which passes. Test the entry and the subject of R4 for a feature, a bug and a task,
  with and without a variant, wrapped at 120 (R2, R3, R4, R10)
- [x] There, write the end-to-end test on the shared project, whose extension asks for `decide` by a role file of its
  own and is granted it on the default branch. A review lists `S1` as blocking, the implementer proposes to decline it,
  the role logs its reasons, and the extension's command runs `decide`. Test for `--declined` and `--to-be-fixed`, on
  the unit's branch and on a variant's: the entry, the subject, the line printed, the commit of `record.md` alone and
  the status `in-progress`. Then a delta review follows, after a commit of the fix for `to be fixed`, `complete` sets
  the unit `implemented`, and the change check passes. Before that review `complete` refuses (R4, R5, R10)
- [x] There, test that a role that logged its reasons once decides two declines one after the other (R3, R10)
- [x] There, test each refusal of R3 with status 1, nothing written and nothing committed: a role `roles` lacks, no
  grant, `approve` and `complete` granted to the role and not `decide`, a grant in the working tree alone and on the
  unit's branch alone, an extension at fault, the default branch checked out, another unit's branch, no branch, each
  status but `in-progress`, a changed and an untracked file of the unit's directory, a label with no proposal, one
  proposed only in another run, one decided already, and a last entry of another role and of another author. Test that a
  wrong argument exits 2 and writes nothing (R2, R3, R8, R10)
- [x] There, test that `decide` waits for the lock with `runAfterLock`, that a `commit-msg` hook that refuses leaves
  `record.md` as it was, and that no line of the session trace is written with the environment of a session set (R4,
  R10)
- [x] There, test that with the grant in place an entry of `[human]` written with `log` still decides a proposed
  decline, and that one made after the role's decision overrules it as `complete` reads it (R7, R8, R10)
- [x] In `tests/contracts.test.mjs`, extend `C2` by the entry of R4 read back by `logEntries`, and `C7` by the same
  entry as a decision, with the opening that `roles/implementer.md` gives. Extend `C33` by `decide` of the example
  manifest, and `C40` by `decide` in the grant and by its command line, taken by `parseDecideArgs` (R9, R10)
- [x] In `tests/process-rules.test.mjs`, test that the paragraph on the commands names `npx agentrite decide`, and that
  neither `process.md` nor a file of `roles/` says `Only the human turns` or `the human decides a proposed decline`
  (R6, R7)
- [x] In `tests/package-documents.test.mjs`, add `scripts/agentrite-decide.mjs` to the list of the package's files (R2)
- [x] Found by review: in `tests/agentrite-decide.test.mjs`, test that `decide` refuses without a local default
  branch, without a valid `agentrite.json` at its head, and when the working tree's `roles` lacks the role or gives it
  another file (R3, R10)

The code:

- [x] Add `decide` to `DELEGATED_ACTIONS` and change the messages in `scripts/agentrite-settings.mjs` and
  `scripts/agentrite-extensions.mjs` (R1)
- [x] Read the form of R4 in `declineDecision`, and choose the message in `decisionsRefusal` (R5)
- [x] Write `delegatedDecisionEntry`, the number of words of `tokensError` and the act `decides` of
  `uncommittedRefusal` (R2, R3, R4)
- [x] Write `scripts/agentrite-decide.mjs`, and add it to `files` of `package.json` (R2, R3, R4)
- [x] Write `decide` in `scripts/agentrite.mjs` and add it to `COMMANDS`, in the order under "Points that are easy to
  get wrong". On success it prints, on one line, ``changes/<directory>/: the proposed decline of <label> is decided on
  <branch>: <decision>, in <hash> <message>`` (R3, R4)

The instructions and the documents that the tests read:

- [x] Find with `git log -S` the commits that wrote each passage changed in `process.md`, `roles/implementer.md` and
  `roles/reviewer.md`, among them `3c005c41` of 0117, `885c4cd0` and `833dd3fe` of 0204, `c3ed1101` of 0127, `b92eb5b4`
  of 0216 and `03112fb7`, which has no unit. Check the change against the requirements of these units, and against the
  text as written for `03112fb7`, and name them in `record.md` (R6, R7)
- [x] `process.md`: the rule as "What the instructions say" gives it, and `decide` among the commands whose entries of
  `## Log` are not written with `log`. No condition for `implemented` changes (R6, R7)
- [x] `roles/implementer.md` and `roles/reviewer.md`: the changes "What the instructions say" gives (R7)
- [x] `EXTENSIONS.md`: deciding a proposed decline in "What an extension may add". In "What an extension never does",
  that it decides a proposed decline by `decide` alone, and `decide` where that section says what the kit enforces and
  takes the caller's word for. In "The manifest", the key in the example and in the text, and that an extension that
  asks for `decide` names `^9.10.0` or later as its peer, one that asks for the other two alone `^9.9.0`, with the
  example of the peer at `^9.10.0`. In "A role of an extension", the line of the third role, `epic-settler`, and that
  this delegation sets no status (R9)
- [x] `EXTENSIONS.md`, "Taking a delegation": `decide` in the grant, the command line and the entry it writes, that it
  runs on the unit's branch or a variant's and sets no status, that the role logs its reasons first and may then have
  several declines decided, and what `decide` refuses. Then how an extension goes on after a run stopped at a proposed
  decline: the role's entry, `decide`, and `npx agentrite orchestrate <unit> --resume`, whose `--prompt`, where given,
  says that the decision is in the record and does not give it as the human's (R9)
- [x] `CONTRACTS.md`: the form of R4 and its writer in C2, C6 and C7, whose heading becomes "The decision on a proposed
  decline", the delegated decision in C8 and C9, `decide` in C33 and C40, and the line numbers of the code these
  entries cite (R9)

The other documents:

- [x] `COMMANDS.md`: a row and a section of `agentrite decide` after those of `complete`, with its arguments, the entry,
  the commit, the line printed, the refusals in the order the code makes them, the wrong arguments and the exit
  statuses, pointing to `approve` for the refusals of a delegation. In `complete`, the form of R4 among the forms it
  reads and their number, and its refusals of an undecided decline and of a decision `to be fixed`. In `log`, `decide`
  among the commands that write entries, share the lock and write no trace line. In `refresh` and in `approve`, what
  they say of the actions that can be delegated, where it names two (R9)
- [x] `SETUP.md`: `decide` in the rows of `defaultBranch`, `roles`, `extensions` and `wrapWidth`, in the items on
  `extensions` and `wrapWidth`, in "Using Prettier or another formatter", in "Adding a role", where the file of a role
  that decides says that it sets no status, and in "Installing an extension". In "Updating a project to a newer kit",
  that a project does nothing to move to 9.10.0, but an extension with a command `decide` is at fault until it renames
  it (R9)
- [x] `ROLES.md`: in the implementer's "What it may change", a finding the human or a delegated role decided to be
  fixed. `ORCHESTRATOR.md`: the reason a run stops at `declines`, and in the passage on resuming, that a delegated role
  may decide with `npx agentrite decide` before the resume. `README.md`: the row of `implemented` in the table of
  statuses (R9)
- [x] Search the documents for `complete` beside `approve` and for the human's decision on a proposed decline, and
  correct what the unit made false (R9)

## Verification

- [x] `npm test` passes on the final tree
- [x] `npm run check-changes` passes
- [x] `npx rumdl check` passes on every Markdown file changed, and no line of code is over 120 characters
- [x] `git diff` of the branch shows no changed assertion on a message that a project without a grant sees, but for the
  usage and the messages on the form of `delegations` (R8)

## Commit Points

- [x] The refactoring. The suite passes
- [x] The tests, before the code. Those of the new behavior and the changed assertions fail there, and every other
  passes
- [x] The code with `package.json`, and `process.md`, `roles/`, `EXTENSIONS.md` and `CONTRACTS.md`, whose text the
  tests read, with the entry of `record.md` on what the instructions were checked against. The suite passes from here on
- [x] `COMMANDS.md`, `SETUP.md`, `ROLES.md`, `ORCHESTRATOR.md` and `README.md`
