# 0186 A branch takes no commit with a forbidden trailer

## Approach

The check runs where a branch moves, in a `reference-transaction` hook. Git runs that hook with the state of a
transaction as `$1`, `prepared` and then `committed` or `aborted`, and a line `<old> <new> <ref>` on stdin per ref. Only
`prepared` can refuse, by a nonzero exit, and git then prints `fatal: ref updates aborted by hook`, changes no ref and
fails the command. In a scratch repository with git 2.47 the planner saw it refuse `git commit --no-verify` with the
trailer, leaving the index as it was, and a `git fetch . <ref>:refs/heads/<branch>`. It also saw it refuse
`git merge --ff-only` of a checked-out branch only after the merge had written the new tree into the work tree and
index. A commit also gives a line for `HEAD`, and a git that reports symbolic refs gives a line whose `<new>` is
`ref:<name>` for one.

The hook is a shell script, so that a command that moves no branch to a commit that is not known starts no `node`
(R7). For each line of `prepared` whose ref is under `refs/heads/` and whose `<new>` is an object id other than the
null id, or `ref:<name>` with `<name>` outside `refs/heads/` naming a commit, it lists the commits that are not known
with `git rev-list --reverse <new> --not --branches --exclude='sandbox/*' --remotes`. A symbolic branch makes what it
reaches known, as any branch. In `prepared` no ref is changed yet, so the refs it reads are those before the change
(R4). `--exclude` takes the pattern without `refs/remotes/` when it comes before `--remotes`, as git's manual says, and
the scratch repository confirmed that it leaves out `refs/remotes/sandbox/*` alone. Where no line yields a commit, the
hook exits 0 having started no `node` (R5, R7). Otherwise it checks that the checker exists and that `node` is on the
`PATH`, as the `commit-msg` hook does, and refuses with `reference-transaction:` before the colon where either fails.
Then it pipes the lines `<branch> <commit>` to the checker. It takes the line `check-branch-commits: refused` of the
checker for a refusal, and prints a line of its own with its prefix where the checker ends otherwise than with 0 and
without that line.

The checker is a new module, `container/check-branch-commits.mjs`, which reads those lines on stdin. For each commit it
reads the message by `git cat-file commit <id>`, from the line after the first empty line, and judges it by
`offendingLines` of `container/check-commit-message.mjs`, so that the rule stays written once. It prints the refusal of
R6, prints `check-branch-commits: refused` on stdout and exits 1 when any commit offends, and prints nothing and exits 0
otherwise. Its refusal, for each branch that
offends, is:

```
<branch> would take commits whose messages hold a trailer the standards forbid:
  <abbreviated id> <subject>
    line <n>: <line>
The standards forbid the trailers Co-Authored-By and Claude-Session, even when a harness asks for them, so
<branch> was not moved. Make these commits again without those lines, a commit just made by running its command
again without them. Do not skip this check, as with --no-verify: the standards forbid that too.
```

with a `<abbreviated id> <subject>` line for each offending commit, oldest first, its offending lines below it, and
the closing text of R6 with the branch put in. A transaction that moves several branches, as a fetch into several,
gets one such block per branch that offends. The lines of a message are printed as they are, since BTR1, escaping
their control characters, was not taken into the requirements. The first part of the closing sentence and the last
sentence are shared with the refusal of R2, so `check-commit-message.mjs` exports them as constants and both refusals
are built from them.

One hook file serves the host and the image: `container/hooks/reference-transaction`, which the image build can read,
since it reads only `container/`. It carries the mark `# agentrite: reference-transaction hook` on its second line.
It takes the checker beside the image's hooks directory, `/usr/local/lib/agentrite/check-branch-commits.mjs`, when its
own directory is `/usr/local/lib/agentrite/hooks`. Otherwise it takes
`<top>/node_modules/agentrite/container/check-branch-commits.mjs`, `<top>` being `git rev-parse --show-toplevel`. Each
entry of `KIT_HOOKS` gets a `template` field, the path of its file in the package, which `readHookTemplate` reads in
place of `templates/project/<name>`. The entry of the new hook is in the image (`inImage: true`), so `plannedHooks`
writes and refreshes it as it does `commit-msg`, with the same lines and notices (R3). In the image its file is the
one `init` would write, so `refresh` there finds it up to date. A project's own hook calls the kit's hook file with its
argument and stdin, which is what its `calls` names and what SETUP.md says.

R11's notice is computed from the output of `git --version` by a pure function of `scripts/agentrite-hook.mjs`, and
`plannedHooks` adds it to the notices wherever it returns hooks, so `init` and `refresh` print it with their other
notices. A version it cannot parse gives no notice.

The bring-back in `container/unit-clone.sh` keeps its order. Where the branch is checked out, `move_branch`
merges only where `git status` shows no change to a tracked file, and otherwise sets
`held_back_by_changes`. It reads what the `git merge` and the `git fetch` print, and where that holds
`fatal: ref updates aborted by hook`, leaves it in `hook_refusal`, and after a failed merge sets the index and tracked
files back by `git read-tree -m -u <the tree of the index> HEAD`, in `restore_index`. `land_clone` then chooses its
advice. With changes it says that the commits are merged once those are committed or stashed, without `--ff-only` where
the
branch has commits of its own, and that an ignored file the commits add is moved aside first. A line of the refusal
that begins with `<branch> was not moved. Make these commits again` gives the advice to make the commits again before
the branch is moved to them. A line that begins with `reference-transaction:` gives the advice that the commits wait at
`sandbox/<branch>` and are merged once what the hook names is mended. Any other failure keeps the advice to merge it
gives today. That the wrapper reads these two lines is a contract between the hook and the wrapper, which gets an entry
in `CONTRACTS.md`, C35, and C16 adds the new hook to who refuses the trailer.

## Files

- `container/entry-point.mjs`: new, whether a module is the one node was started with, for both checkers and
  `scripts/agentrite.mjs`
- `standards.md`: the rule of R1 after the one on trailers in "Commits"
- `container/check-commit-message.mjs`: the closing text of R2, built from two exported constants that the new checker
  shares
- `container/check-branch-commits.mjs`: new, the checker of the commits a branch would take, as above
- `container/hooks/reference-transaction`: new, the hook of the host and the image
- `container/Dockerfile`: copies the new checker beside `check-commit-message.mjs` and the hook into
  `/usr/local/lib/agentrite/hooks/`, makes it executable, and says so in the comment above
- `container/compose.yml`: the comment on `core.hooksPath` names the new hook beside `commit-msg`
- `scripts/agentrite-hook.mjs`: the `template` field of `KIT_HOOKS`, the entry of `reference-transaction`, and the
  notice of R11
- `scripts/agentrite.mjs`: `readHookTemplate` reads `hook.template`, and `plannedHooks` runs `git --version` and adds
  the notice of R11
- `container/unit-clone.sh`: `fast_forward_branch` and `land_clone`, as above
- `SETUP.md`: "Git hooks", with the table of the generated files near its top
- `SANDBOX.md`: "Commit messages" and "Getting the work back"
- `COMMANDS.md`: a section and a row for `check-branch-commits`, and the refusal `check-commit-message` prints
- `CONTRACTS.md`: C16, and the new entry C35
- `CONTRIBUTING.md`: the list of the tests of the trailers
- `tests/check-commit-message.test.mjs`, `tests/commit-msg-hook.test.mjs`, `tests/sandbox-commit-msg.test.mjs` and any
  other test that matches the old closing sentence: the sentence of R2
- `tests/check-branch-commits.test.mjs`: new, unit tests of the checker
- `tests/reference-transaction-hook.test.mjs`: new, the hook end to end on the host
- `tests/agentrite-hook.test.mjs`, `tests/agentrite-init.test.mjs`, `tests/agentrite-refresh.test.mjs`: the new hook
  and the notice of R11
- `tests/sandbox-unit-run.test.mjs`: the refused bring-back
- `tests/contracts.test.mjs`: C16 and C35

## Tasks

### The refusals and the checker

- [x] In the tests that match the closing sentence of the `commit-msg` refusal, as `REFUSED` of
  `tests/commit-msg-hook.test.mjs`, the tests of `check-commit-message.mjs` and `tests/sandbox-commit-msg.test.mjs`,
  expect the two sentences of R2 in its place, and assert in one test that the refusal ends with them exactly. Find
  them all with `grep -rn "so remove these lines" tests` (R2, R10)
- [x] Add `tests/check-branch-commits.test.mjs`, which runs the checker in a scratch repository with lines on stdin.
  Cover: a commit without a forbidden trailer gives no output and status 0; a commit with `Co-authored-by` and one with
  `Claude-Session` give the refusal above, with the branch, the abbreviated id, the subject and each offending line
  with its number in the message, and status 1; a line beginning with `#` is not taken; two offending commits of one
  branch come oldest first under one block; two branches give two blocks; the refusal ends with the closing text of R6
  with the branch put in, word for word (R4, R6, R10)
- [x] Commit point 1
- [x] In `container/check-commit-message.mjs`, export the opening of the closing sentence, up to and with
  `even when a harness asks for them, so`, and the sentence
  `Do not skip this check, as with --no-verify: the standards forbid that too.`, and build the closing text of R2 from
  them, so that it reads as R2 gives it (R2)
- [x] Add `container/check-branch-commits.mjs`, with a comment at its top on what it checks, who runs it and its usage,
  as `check-commit-message.mjs` has. It reads `<branch> <commit>` lines on stdin, groups them by branch in the order
  they come, reads each message by `git cat-file commit`, judges it by `offendingLines`, builds the refusal as above
  from the exported constants, and ends by `exitAfterOutput`. It exits 2, with a usage line, when it is given an
  argument, and 1, naming the commit, when git cannot read one. Keep the building of the refusal a pure function of
  the commits and their messages, exported, and the reading of git at the entry point (R4, R6)
- [x] Commit point 2

### The hook

- [x] Add `tests/reference-transaction-hook.test.mjs`, built as `tests/commit-msg-hook.test.mjs` builds its
  repository with `init` and the kit installed, the checker and `check-branch-commits.mjs` copied in, and the
  environment's git configuration left out, so that it runs in the sandbox as well. Cover, each asserting the branch
  is where it was after a refusal and the refusal of R6 is printed:
    - `git commit --no-verify` and `git commit -n` with a forbidden trailer refused, and the same commit without it
      made (R4, R10)
    - `git commit --only <path> --no-verify` with a forbidden trailer refused, the index as it was, and the same command
      without the trailer making the commit (R4, R10)
    - a branch made by `git branch` at a known commit that holds the trailer, the commit made with the hook removed and
      the hook put back, and `git reset` of a branch to that commit (R5, R10)
    - a commit with the trailer made with `--no-verify` on a detached `HEAD`, then `git merge <commit>` and
      `git branch -f` onto it refused (R4, R5, R10)
    - a fast-forward by `git merge --ff-only` to commits under `refs/remotes/sandbox/` refused when one in the middle
      holds the trailer, naming that commit alone, and to the same commits under `refs/remotes/origin/` made (R4, R5,
      R10)
    - `git rebase` that replays a commit with the trailer refused with the branch unmoved, and `git cherry-pick` and
      `git update-ref refs/heads/<branch>` of one refused (R4, R10)
    - a tag, a branch's deletion and `git stash` let through (R5)
    - with a `PATH` that holds `git` and `sh` and no `node`, made of links in a directory of the test since `node` and
      `git` may share a directory: `git switch`, `git reset` to a known commit and `git stash` work, and a commit is
      refused with the `node` refusal of R7 (R7, R10)
    - with no kit under `node_modules`: `git switch` works, and a commit is refused with the refusal of R7 that names
      the checker's path (R7)
- [x] In `tests/agentrite-hook.test.mjs`, test that `KIT_HOOKS` holds `reference-transaction` with its mark, and that
  the notice function of R11 gives the notice for `git version 2.27.0`, and none for `git version 2.28.0`,
  `git version 2.39.3 (Apple Git-145)` and a text it cannot parse (R3, R11)
- [x] In `tests/agentrite-init.test.mjs` and `tests/agentrite-refresh.test.mjs`, test that `init` writes
  `.git/hooks/reference-transaction` as the kit's file and executable, skips a file there, and that `refresh` writes,
  refreshes, finds up to date and leaves a hook of the project's own at that path with the foreign notice. Run both
  with a `git` on the `PATH` that answers `--version` with `git version 2.27.0` and passes every other call to the
  real git, and assert the notice of R11 and the exit status of 0; and with one that answers `git version 2.28.0`, and
  assert no such notice. Update the assertions of these files on the notice without a repository, which now names
  what the new hook leaves unchecked (R3, R11)
- [x] Where `tests/sandbox-commit-msg.test.mjs` runs git in the image, test there that a commit with a forbidden
  trailer and `--no-verify` is refused by the image's `reference-transaction` hook, and that a sandbox-only project
  makes it (R3)
- [x] Commit point 3
- [x] Add `container/hooks/reference-transaction` as the Approach gives it, with the comment lines below the mark
  that `templates/project/commit-msg` has: what it refuses, that `refresh` rewrites it while it holds the mark, and
  where "Git hooks" is. It reads all of stdin, acts on `prepared` alone, and refuses where it cannot run the check
  with `reference-transaction:` before the colon and the advice of the `commit-msg` hook, in its two cases (R3, R4, R5,
  R7)
- [x] In `scripts/agentrite-hook.mjs`, give each entry of `KIT_HOOKS` its `template`, `templates/project/commit-msg`,
  `templates/project/pre-commit` and `container/hooks/reference-transaction`, and add the entry of the new hook with
  its mark, `inImage: true`, an `unchecked` saying that the commits a branch is moved to are not checked for the
  trailers the standards forbid, so that a commit made with `--no-verify` is not refused, and a `calls` naming
  `node_modules/agentrite/container/hooks/reference-transaction`. Update the comment above `KIT_HOOKS` for the new
  field (R3)
- [x] In `scripts/agentrite-hook.mjs`, add the exported function that takes the output of `git --version` and returns
  the notice of R11, wrapped by `notice`, for a version before 2.28, and nothing otherwise. The notice says that this
  git does not run the `reference-transaction` hook, so only the `commit-msg` hook checks the trailers, that a git of
  2.28 or later runs it, and points to "Git hooks" by `SECTION` (R11)
- [x] In `scripts/agentrite.mjs`, make `readHookTemplate` read `hook.template`, and make `plannedHooks` run
  `git --version` where it returns hooks and add the notice of R11 to its notices. Update the comments of
  `plannedHooks`, `writeHooks` and `refreshHooks` for the new notice (R3, R11)
- [x] In `container/Dockerfile`, copy `check-branch-commits.mjs` to `/usr/local/lib/agentrite/` and
  `hooks/reference-transaction` to `/usr/local/lib/agentrite/hooks/`, make the hook executable, and name both in the
  comment above. In `container/compose.yml`, name the new hook in the comment on `core.hooksPath` (R3)
- [x] In `plannedHooks`, in the image's hooks directory, write no hook of the image that the directory lacks, as an
  image built by an earlier kit does, and give a notice for it by a new exported function of
  `scripts/agentrite-hook.mjs`, tested in `tests/agentrite-hook.test.mjs` and in the in-image tests of `init` and
  `refresh`, so that neither fails on writing there (R3)
- [x] Commit point 4

### The bring-back

- [x] In `tests/sandbox-unit-run.test.mjs`, with the kit's `reference-transaction` hook and the checker installed in
  the host's repository of the test, as the wrapper's tests set the repository up, add tests:
    - an agent commit with a forbidden trailer, with the branch not checked out: the branch is where it was, the
      commit is at `sandbox/<branch>`, the wrapper's output holds the hook's refusal and the advice to make the commits
      again without those lines before the branch is moved, and not the advice to merge (R8, R10)
    - the same with the branch checked out, a staged change and an unstaged change of the developer's own in files the
      agent's commit does not touch, and a file the agent's commit adds: after the run the branch is unmoved, the
      added file is not in the work tree or the index, and `git diff` and `git diff --cached` are as before the run
      (R8, R10)
    - with the hook unable to run the check, its checker missing: the branch is where it was, the output holds the
      hook's refusal, and the wrapper says the commits wait at `sandbox/<branch>` and are merged once what the hook
      names is mended (R7, R8)
    - the test of the ignored file, at "What the review of 4da86cd found", keeps its advice to merge (R8)
- [x] In `tests/contracts.test.mjs`, extend C16 to the refusal of the checker of branch commits, and add C35, which
  checks that the lines `land_clone` looks for are the ones the hook and `check-branch-commits.mjs` print: the
  `<branch> was not moved. Make these commits again` line of the refusal built for a branch, and the prefix
  `reference-transaction:` of the hook's own refusals (R6, R7, R8)
- [x] Commit point 5
- [x] In `container/unit-clone.sh`, make `fast_forward_branch` capture what its `git merge` and its `git fetch` print,
  run with `LC_ALL=C`, leave it for `land_clone` where it holds `fatal: ref updates aborted by hook`, and print it, as
  it printed the merge's before. Where the branch is checked out, run the merge with `merge.autoStash=false`, take the
  index as a tree by `git write-tree` before it, and after the hook's refusal put the work tree and index back by
  `git read-tree -m -u <the tree git write-tree then gives> <the tree before>`. Where that fails, say that the work
  tree and index hold the run's files and name the command. Update its comment (R8)
- [x] In `land_clone`, choose the advice after a failed fast-forward from the captured output, as the Approach says,
  with `sandbox/<branch>` named in each, and keep the advice of today for any other failure (R8)
- [x] Commit point 6

### The rule and the documents

- [x] In `standards.md`, add the rule of R1, word for word, as the second bullet of "Commits", and run
  `npx agentrite wrap standards.md`, which must leave it as R1 gives it (R1)
- [x] In `SETUP.md`, "Git hooks": the three hooks in its table and its opening, the mark of the new hook, what it
  refuses and lets through, known commits, the refs under `refs/remotes/sandbox/`, that `--no-verify` still skips
  `commit-msg` and `pre-commit` but not it, its refusal, its two refusals when it cannot run the check, how a hook of
  the project's own calls it, the notice of R11, and that git before 2.28 does not run it. Add its row to the table of
  the generated files near the top. Read the section whole first, and keep each statement of `commit-msg` true (R3,
  R9, R11)
- [x] In `SANDBOX.md`, "Commit messages": the refusal example with the sentences of R2, the image's
  `reference-transaction` hook beside `commit-msg`, what it refuses and lets through, and what `--no-verify` still
  skips; "Getting the work back": that the host's hook checks the commits of a run as the branch is moved, and what a
  refusal leaves, as R8 says (R2, R3, R8, R9)
- [x] In `COMMANDS.md`, add the section `check-branch-commits` and its row in the table at the top, with its stdin,
  output, and exit statuses by "Exit statuses", and change the refusal `check-commit-message` gives to the sentences
  of R2 (R2, R6)
- [x] In `CONTRACTS.md`, update C16 for the new hook and checker, and add C35, "The refusal of the
  `reference-transaction` hook that the wrapper reads", with its form, writer and reader, where it is stated, what
  breaks, the roles it binds (none, as the wrapper and the hook are the kit's), and its test. In `CONTRIBUTING.md`,
  add the new test files to the list of the tests of the trailers (R6, R8)
- [x] Run `npx agentrite wrap` on the changed Markdown files (R9)
- [x] In `tests/commit-msg-hook.test.mjs` and `tests/pre-commit-hook.test.mjs`, remove the `reference-transaction`
  hook that `init` writes, as each removes the other hooks it does not test, and in `tests/settings-update.test.mjs`
  expect the line of the third hook and install its checker (R3)
- [x] Commit point 7

### The review findings accepted in round 2

- [x] Add the tests of the findings: in `tests/check-branch-commits.test.mjs`, status 3 for a refused message and the
  refusal of a malformed line (S2, C1); in `tests/reference-transaction-hook.test.mjs`, a symbolic branch and a linked
  kit (S4, S6); in `tests/sandbox-unit-run.test.mjs`, a refused bring-back with an unstaged deletion and a mode git
  ignores, an allowed one with autostash, and a check that cannot run (S1, S2, S3, S5); in
  `tests/agentrite-init.test.mjs`, a git before 2.31 (S7); in `tests/agentrite-hook.test.mjs`, the joined notice and
  `isWrittenHook` (C7, C8). Keep a plain commit and add a failing `reference-transaction` hook in the sandbox-only
  test (C2), rename `t` to `testContext` (C3) and drop the other outcome the `refresh` test accepted (C8)
- [x] Commit point 8
- [x] Add `container/entry-point.mjs`, which tells whether a module is the one node was started with, links resolved,
  use it in both checkers, copy it in the Dockerfile and wherever the tests copy the checkers (S4)
- [x] In `check-branch-commits.mjs`, exit 3 when it refuses a message and refuse a line that is not
  `<branch> <commit>`. In the hook, print a `reference-transaction:` line when the checker ends with a status other
  than 0 and 3 (S2, C1)
- [x] In the hook, check the commit a symbolic branch onto a ref outside `refs/heads/` resolves to, count no symbolic
  branch as making a commit known, and read no field into a one-character variable (S6, C3)
- [x] In `fast_forward_branch`, before the merge of a checked-out branch, ask the host's hooks about the move by a
  `git update-ref --stdin` transaction that is prepared and aborted, and merge only where they do not refuse, as git
  is configured to. Remove `restore_index` and the two levels of nesting (S1, S3, S5, C4)
- [x] In `scripts/agentrite.mjs`, find the hooks directory without `--path-format`, and write by `isWrittenHook` of
  `scripts/agentrite-hook.mjs`. Join the notice without a repository by full stops (S7, C7, C8)
- [x] Commit point 9
- [x] Use `isEntryPoint` in place of `isMain` in `scripts/agentrite.mjs`, as a commit of its own (S4)
- [x] Commit point 10
- [x] Correct `SANDBOX.md`, `SETUP.md`, `COMMANDS.md`, `CONTRACTS.md`, `README.md` and this plan's Approach (S8, C5,
  C6, P1)
- [x] Commit point 11

### The review findings accepted in round 3

- [x] Add the tests of the findings: in `tests/check-branch-commits.test.mjs`, a refusal that ends with status 1 and
  says so on standard output, a tab in a branch and an empty line (S2, C1, C10); in
  `tests/reference-transaction-hook.test.mjs`, a symbolic branch made with its target in one transaction and a commit
  a symbolic branch reaches (S6); in `tests/sandbox-unit-run.test.mjs`, a `node` that fails with the status of a
  refusal, a refusal during the merge alone, one with a stashed change and one through a link (S2, S9)
- [x] Commit point 12
- [x] In `check-branch-commits.mjs`, print `check-branch-commits: refused` on standard output with a refusal and end
  with 1, and validate the branch and an empty line. In the hook, take that line alone for a refusal (S2, C1, C10)
- [x] In the hook, count symbolic branches as making a commit known, and check a symbolic branch by what its target
  holds once the transaction is done (S6)
- [x] In `fast_forward_branch`, take out the transaction asked before the merge, and copy the index and the files the
  merge may write before it, to put them back after a hook's refusal, writing through no link (S9, S10)
- [x] Wrap the lines over 120 characters (C9)
- [x] Commit point 13
- [x] Correct `SANDBOX.md`, `SETUP.md`, `COMMANDS.md`, `CONTRACTS.md` and this plan's Approach (S6, S10, C10)
- [x] Commit point 14

Changes of tests made with the commits of round 2 (P2): commit point 9 changed the status the three tests of a
malformed line expect from 3 to 1, and commit point 11 added two assertions of C35 to `tests/contracts.test.mjs` and
one to `assertRefused` of `tests/reference-transaction-hook.test.mjs`. In round 3 (P3), commit point 14 changed the two
assertions of C35 that commit point 13 had made fail, and commit point 13 added `cp` and `rmdir` to
`tests/wrapper-fixture.mjs`, gave a test of the hook its environment and renamed two tests of
`tests/sandbox-unit-run.test.mjs`. In round 4 (P4), commit point 16 also retitled the test of a refused bring-back,
whose
apostrophe kept `tests/sandbox-unit-run.test.mjs` of commit point 15 from loading.

### The review findings accepted in round 4, and the corrected R8

- [x] Add the tests of the corrected R8, R10 and the findings: in `tests/sandbox-unit-run.test.mjs`, a refused
  bring-back to a checked-out branch with no change, a checked-out branch with a change not merged, a `git status` that
  fails and files that cannot be put back (C11), in place of the tests that had changes put back; in
  `tests/check-branch-commits.test.mjs`, names git takes for no branch (C1); drop the test of a symbolic branch made
  with its target in one transaction, which the corrected `spec.md` leaves outside the usage
- [x] Commit point 15
- [x] In `container/unit-clone.sh`, merge into a checked-out branch only when `git status` shows no change to a tracked
  file, say so otherwise, and after a refusal set the index and tracked files back by `git read-tree`. Remove the
  copying (R8, S11, S12)
- [x] In the hook, keep no line of the transaction and resolve no target the transaction proposes, since the corrected
  `spec.md` leaves that outside the usage (C12)
- [x] In `check-branch-commits.mjs`, ask `git check-ref-format` about each branch (C1)
- [x] Commit point 16
- [x] Correct `SANDBOX.md`, `SETUP.md`, `COMMANDS.md` and this plan's Approach (C13, S13, P3)
- [x] Take `cp` and `rmdir`, which nothing of the wrapper runs now, out of `tests/wrapper-fixture.mjs`
- [x] Commit point 17

### The review findings accepted in round 5

- [x] Add failing tests: a checked-out branch is not merged over a staged change where `git merge-base --is-ancestor`
  fails, nor where the branches diverged; the line on ignored files in the advice; `git check-ref-format` asked once per
  branch name (S15, C15, C16)
- [x] Install the kit's hook in the four tests of a checked-out branch with a change (S16)
- [x] Commit point 18
- [x] Look for a change to a tracked file before every merge into the checked-out branch (S15)
- [x] Say how to keep the manual merge from overwriting an ignored file (C15)
- [x] Ask `git check-ref-format` about each branch name once (C16)
- [x] Commit point 19
- [x] Correct what `SANDBOX.md` says of untracked files (C14). Name in the plan that commit point 16 also retitled the
  test of a refused bring-back, whose apostrophe kept `tests/sandbox-unit-run.test.mjs` of commit point 15 from
  loading (P4)
- [x] Commit point 20

### The review findings accepted in round 6

- [x] Change the tests of a checked-out branch with a change to ask for the two new lines of the advice (C15, C17)
- [x] Commit point 21
- [x] Say in the advice that a branch with commits of its own is merged without `--ff-only` (C17), and that an ignored
  file the commits add is moved aside before either merge (C15)
- [x] Commit point 22
- [ ] Say in `SANDBOX.md` that the merge stops where it would overwrite or remove an untracked file (C14)
- [ ] Commit point 23

## Verification

- [x] At commit point 1, `node --test tests/check-branch-commits.test.mjs` fails for the missing module, and the tests
  changed for R2 fail on the old sentence. The test of `tests/sandbox-git-environment.test.mjs` that runs changed tests
  nested fails with them
- [x] At commit point 3, the tests that commit adds or changes fail, three of its files as a whole since they import
  what commit point 4 adds, and the test that runs some of them nested
- [x] In a scratch repository where `npx agentrite init` wrote the hooks, `git commit --no-verify` of a message with
  `Co-authored-by` is refused, and its refusal, read by hand, is as R6 gives it
- [x] `grep -n "Skip no git hook" standards.md` finds the rule of R1 under "Commits"
- [x] `npm test` passes on the final tree, in the sandbox, where the tests that need Docker are skipped
- [x] `npm run check-changes` passes after the last commit
- [x] At commit point 8, the tests it adds for the findings fail
- [x] `npm test` passes on the tree of round 2
- [x] `npm run check-changes` passes after the last commit of round 2
- [x] `npm test` passes on the tree of round 3
- [x] `npm run check-changes` passes after the last commit of round 3
- [x] `npm test` passes on the tree of round 4
- [x] `npm run check-changes` passes after the last commit of round 4

## Commit Points

- [x] 1 `feature-0186 Test the refusals of the trailers on a commit and on a branch`: the tests of the first two tasks
- [x] 2 `feature-0186 Check the commits a branch would take`: `check-commit-message.mjs` and
  `check-branch-commits.mjs`
- [x] 3 `feature-0186 Test the reference-transaction hook`: the tests of the hook, of `KIT_HOOKS`, of `init` and
  `refresh`, and of the image
- [x] 4 `feature-0186 Refuse a branch moved to a commit with a forbidden trailer`: the hook, `agentrite-hook.mjs`,
  `agentrite.mjs`, the Dockerfile and `compose.yml`
- [x] 5 `feature-0186 Test a bring-back the hook refuses`: the tests of the wrapper and of the contracts
- [x] 6 `feature-0186 Put the work tree back and say why after a refused bring-back`: `container/unit-clone.sh`
- [x] 7 `feature-0186 Describe the reference-transaction hook and forbid skipping a hook`: `standards.md`, `SETUP.md`,
  `SANDBOX.md`, `COMMANDS.md`, `CONTRACTS.md` and `CONTRIBUTING.md`
- [x] 8 `feature-0186 Test the accepted findings of the review`: the tests of the findings
- [x] 9 `feature-0186 Fix the check of a branch's commits and the bring-back`: the code of the findings
- [x] 10 `feature-0186 Tell the entry point of the kit's command in one place`: `scripts/agentrite.mjs`
- [x] 11 `feature-0186 Correct the documents after the review`: the documents and the plan
- [x] 12 `feature-0186 Test the findings of the second review`: the tests of the findings
- [x] 13 `feature-0186 Put a refused merge's files back and prove a refusal`: the code of the findings
- [x] 14 `feature-0186 Correct the documents after the second review`: the documents and the plan
- [x] 15 `feature-0186 Test a bring-back that merges into no changed work tree`: the tests of round 4
- [x] 16 `feature-0186 Merge into a checked-out branch with no change alone`: the code of round 4
- [x] 17 `feature-0186 Correct the documents after the third review`: the documents, the plan and the two commands
  taken out of `tests/wrapper-fixture.mjs`
- [x] 18 `feature-0186 Test the findings of the fourth review`: the tests of round 5
- [x] 19 `feature-0186 Look for changes before every merge`: the code of round 5
- [x] 20 `feature-0186 Correct the documents after the fourth review`: the documents and the plan
- [x] 21 `feature-0186 Test the advice for a checked-out branch with a change`: the tests of round 6
- [x] 22 `feature-0186 Advise a merge that works and keeps ignored files`: the code of round 6
- [ ] 23 `feature-0186 Correct the documents after the fifth review`: the documents and the plan
