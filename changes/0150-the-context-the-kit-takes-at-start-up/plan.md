# 0150 The context the kit takes at start-up

## Approach

The command is `npm run startup-context -- [<revision>] [--since <time>]`, a file of this repository's own at the
root, `startup-context.mjs`, beside `spec-review-stats.mjs` and built as that file is: pure functions exported for the
tests, and an entry point guarded by `isMain()` that reads git, runs `harness-usage` and prints. It is no file of the
package, so `files` of `package.json` does not name it (R1).

### The arguments

`parseStartupArgs(args)` takes, by `parseArgs` of `node:util` and `optionError` of `scripts/agentrite-run.mjs` as
`parseStatsArgs` does, at most one positional, the revision, `HEAD` when none is given, and the option `--since` with
a value. A second positional, an option it does not take, `--since` without a value or given twice, and a value of
`--since` that is not ISO 8601 refuse with a line that names what is wrong and the form `STARTUP_FORM`, and exit `2`.
A time is ISO 8601 when it matches `YYYY-MM-DD` or `YYYY-MM-DDTHH:MM:SS` followed by `Z` or `±HH:MM`, with no
fraction of a second, and is a date and time that exist. The same form, with an optional fraction of a second, is the
form of a time in the document of `harness-usage`. The command passes it on as `new Date(value).toISOString()` without
its milliseconds, so the value given to
`harness-usage` opens with a digit (R6).

Without `--since` the command prints no observed data, and says in one line that the observed data is printed with
`--since <time>`, or that harness-telemetry is not installed where no executable `harness-usage` stands in a directory
of the `PATH`, an empty entry being the working directory. R6 speaks of a time the command is given and names no
default, and a default chosen by the command
would be a period the human did not ask for. This reading is logged in `record.md`.

The revision is resolved with `git rev-parse --verify --quiet --end-of-options <revision>^{commit}`. One that does
not resolve exits `1`, naming the revision. The command also exits `1` when not run at the root of a git repository
that holds `agentrite.json`.

### What a session takes in, counted from the files (R1, R2, R3, R4)

Which files a harness loads and how a role starts are those of the kit checked out. They come from three places:

* The roles, in their order, and the standards are those of this repository's `agentrite.json` in the working tree, read
  once. A role's path is the one the revision's `agentrite.json` names, or the checked out one where the revision has
  no `agentrite.json` or its `agentrite.json` has no `roles`, and a role the `roles` do not name is not in the kit
  there. Its `roles` hold the seven roles, in their order, and a
  session in no role comes after them
* How `agentrite run` starts a role is `harness.start.role(name, path).opening` of each harness of `HARNESSES` of
  `scripts/agentrite-harness.mjs`, in its order: a harness whose opening is `undefined` starts the role as its agent,
  with the wrapper, and one whose opening is a text starts it with those opening words and no wrapper
* What reaches the model of each harness's instruction file is a table of the command's own, `INSTRUCTION_FILES`,
  keyed by the harness's name, since no member of the harness contract says it:
    * `claude`: `CLAUDE.md`, as `processFiles` of `scripts/agentrite.mjs` fills the template
    * `opencode`: none, since `opencode.json` is configuration that does not reach the model
    * `junie` and `agy`: the `content` of `harness.instructions.init({ found: false }, standards)`, the text `init`
      writes into a project that has none
    * `codex`: the value of `developer_instructions` in that content, which `developerInstructions` reads, since the
      TOML around it does not reach the model

The files are read at the revision, with `git cat-file blob`, which fails for a path that is not there, each path after
`--end-of-options` or joined to the revision as `<commit>:<path>`. A path of `agentrite.json`
that opens with `node_modules/agentrite/` is read at the path that follows it, since this repository holds the kit at
its root, and any other path, as `roles/spec-reviewer.md`, is read as it is. The templates are
`templates/project/AGENTS.md` and `templates/project/CLAUDE.md` at the revision.

For each harness, the items of a start, in this order, each with its tokens:

1. The harness's instruction file, where `INSTRUCTION_FILES` gives one
2. `process.md`
3. The standards, by the path `agentrite.json` gives
4. `AGENTS.md`, as `processFiles` fills the template of the revision for a fresh project whose `harnesses` is the
   one harness counted, so that a harness's figure does not move when another harness is added to the kit. This
   reading is logged in `record.md`
5. For a role, the wrapper, `harness.wrappers.render(role)`, where the start gives one
6. For a role, the opening words, where the start gives them
7. For a role, the role file

The text the instruction file, the wrapper and the opening words need is rendered by the kit's own functions with the
paths as `agentrite.json` gives them. A role is a `Role` of `scripts/agentrite-roles.mjs`, whose description is that
of `parseRoleFrontMatter` of its file at the revision. Where its front matter is not of the form that function reads,
as in the role files of releases before 7.2.0, the wrapper is rendered with an empty description and the role's lines
say so, since how a role starts is that of the kit checked out.

A role whose file is not at the revision is shown under its name as not in the kit at that revision, with no figures
(R1). A template, `process.md` or the standards not at the revision, as the standards before release 7.1.0, is shown as
not
there, with 0 tokens.

For a harness whose start gives opening words, each role has a second total beside the first, as a subagent: the same
items with the wrapper in the place of the opening words, each item that differs shown with its tokens (R3).

`estimatedTokens(text)` is `Math.ceil(text.length / 4)`, the characters as JavaScript counts a string's length (R4).

### The opening of the output (R5)

Before any figure, `STATEMENT` says in a few lines: the counts from the files, and the tokens of the reads, are
estimates of the characters divided by 4, rounded up; the tokens of a first call are as the harness reported them;
every figure follows one harness over time and does not compare harnesses, since each harness loads and reads the
instructions in its own way, and Codex and Junie read `process.md` and the standards only after their first call.

### What was observed (R6, R7)

`observedRuns(stdout)` parses what `harness-usage reads --since <time>` printed and returns the runs, or throws an
`Error` whose message names what is not of the form of "The contract with harness-telemetry" of `spec.md`: text that is
not JSON, a value that is not an object, a `version` other than `1`, a `since` that is not a time that exists, a `runs`
that is not a list, a run that lacks a field the contract names or has one of another type, a run with `reads` where
`reads_recorded` is false, a run whose `started` is not a time that exists, and a run that started before `since`,
compared to the digit of the fraction. A field the contract does not name is
ignored.

A run's `harness` is the name harness-telemetry records, `claude-code` for `claude` and `antigravity` for `agy`, by
`KIT_HARNESS_NAMES`. Runs are grouped by that recorded name, so that a name outside the list is shown as it is, with no
mark, and never joins a harness of the kit.

`observedSummary(runs, roles, harnesses, packageFiles)` is pure and returns, per harness, in the order of `HARNESSES`
and then any other harness name in the order first met, and within it per role, the seven in their order and then no
role:

* The number of runs and the median of `first_call_input_tokens`, the mean of the two middle values rounded to a
  whole token where the number is even
* A run's role is its `role` when that is the name of one of the seven roles. Every other run has no role, and counts
  only when its `project` is the `project` of a run with one of the seven roles in the data
* For a harness whose runs all have `reads_recorded` true, the reads: one line for each file of the kit and one for
  `AGENTS.md`, each with the number of whole reads and its tokens and the number of partial reads and its tokens, in
  the order of the paths, and one line that sums the reads of every other file in the same way. A harness with a run
  whose `reads_recorded` is false is marked as one whose reads are not recorded, and shows no reads
* A path is of the kit when it is `node_modules/agentrite/<file>` or `<file>`, where `<file>` is an entry of `files`
  of the working tree's `package.json` or lies under one that is a directory, or is `package.json`, `README.md` or
  `LICENSE`, which npm puts in every package. `packageFiles` is that list, read once by the entry point. A path is
  `AGENTS.md` when it is exactly that. Both are counted under the path without `node_modules/agentrite/`
* A harness whose start by `agentrite run` gives opening words, as above, is marked as one whose main sessions started
  in a role are counted under no role, while its subagents count under their role where the harness records one

The entry point runs `harness-usage` with `spawnSync('harness-usage', ['reads', '--since', time])`, with a buffer
of 1 GiB for what it prints:

* An error whose code is `ENOENT` means it is not on the `PATH`: the line says that no observed data is available
  because harness-telemetry is not installed
* Any other error, a status other than `0`, a signal, or `observedRuns` throwing: the line names the failure, with the
  first line of what `harness-usage` printed to standard error where there is one, or the message of `observedRuns`

In each of these cases the counts from the files are printed and the command exits `0`. The counts from the files are
printed before the observed data, which follows the statement of R5 as the counts do.

### The release, the documents and the contract (R8, R9)

Step 3 of `RELEASING.md` gains a bullet after that of the words: the output of
`npm run startup-context -- HEAD --since "$(git for-each-ref --format='%(creatordate:iso-strict)' refs/tags/<tag>)"`
and of
`npm run startup-context -- <tag>`, with the tag of step 2, given to the human with the words that the figures follow a
harness over time and do not compare harnesses, and nothing asked of the human about them.

`CONTRIBUTING.md` gains the section `### npm run startup-context` in "Commands", after `npm run spec-review-stats`,
with the form, the argument, the option, where `harness-usage` is found, what it prints and its exit statuses by
"Exit statuses" of `COMMANDS.md`. Its table "What the repository holds besides the package" gains the row of
`startup-context.mjs`. "Adding a harness" gains, among the places outside the module, the entry of
`INSTRUCTION_FILES`, which a test ties to `HARNESSES`.

`CONTRACTS.md` gains `C31 The output of harness-usage`, with the form of "The contract with harness-telemetry", written
by harness-telemetry's `harness-usage` and relied on by `startup-context.mjs`, stated at `spec.md` of this unit and at
the lines of `observedRuns`, breaking as the observed data turning into a line of failure, binding no role, and
guarded by `C31` of `tests/contracts.test.mjs`.

## Files

- `startup-context.mjs`: new. `STARTUP_FORM`, `parseStartupArgs`, `INSTRUCTION_FILES`, `STATEMENT`,
  `estimatedTokens`, `kitPath`, `startupCounts`, `sessionItems`, `developerInstructions`, `startupLines`,
  `observedRuns`, `observedSummary`, `observedLines`,
  `median`, `KIT_HARNESS_NAMES`, `readKitSettings`, `harnessUsageInstalled`, the entry point
- `package.json`: the script `"startup-context": "node startup-context.mjs"`
- `tests/startup-context.test.mjs`: new. The unit tests of R10, with a temporary repository and a stand-in for
  `harness-usage`
- `tests/package-documents.test.mjs`: the script is there and the package does not ship its file, as for
  `spec-review-stats`
- `tests/contracts.test.mjs`: the test `C31`
- `RELEASING.md`: step 3
- `CONTRIBUTING.md`: the section of the command, the row of the table, the entry of "Adding a harness"
- `CONTRACTS.md`: `C31`
- `changes/0150-the-context-the-kit-takes-at-start-up/record.md`: the readings and the log

## Tasks

- [x] Write `tests/startup-context.test.mjs`. In a temporary git repository, with `withoutGitEnvironmentConfiguration`
  and `temporaryDirectory` as `tests/spec-review-stats.test.mjs` uses them, made of the files the command reads at a
  revision, with a first commit that lacks the file of one role and a second that holds it, and an `agentrite.json`
  that names roles under `node_modules/agentrite/` and at the root, these cases (R10):
    - `estimatedTokens` gives 0 for `''`, 1 for 1 to 4 characters and 2 for 5 (R4)
    - at `HEAD`, the items of each harness are those of the Approach in their order, a role of a harness that starts
      with `--agent` has the wrapper and no opening words, one of `codex` and `agy` has the opening words, and a second
      total as a subagent with the wrapper, `opencode` has no instruction file, and each item's tokens and the total
      are `estimatedTokens` of the texts the test builds by the kit's functions (R1, R2, R3)
    - at the first commit, the role whose file is missing is shown as not in the kit, with no figure, and the other
      roles have figures from that commit's files, which differ from `HEAD`'s (R1)
    - a role whose front matter is not of the form is counted with the empty description and said so
    - `INSTRUCTION_FILES` has an entry for each harness of `HARNESSES` and for no other
    - `parseStartupArgs` takes no argument as `HEAD`, a revision, `--since` with a date and with a time, and refuses a
      second revision, an unknown option, `--since` without a value or twice, and a time that is not ISO 8601, with
      the form
    - `observedRuns` takes the document of the contract, ignores a field it does not name, and refuses text that is
      not JSON, a `version` of `2`, a `runs` that is not a list and a run without each named field, naming it (R6, R7)
    - `observedSummary`: a run in one of the seven roles counts under it, a run with `role` `null` and one with
      `build` count under no role, a run with no role in a project with no run in a role is left out, the median of an
      odd and of an even number of runs, whole and partial reads of a kit file under both path forms counted on one
      line, `AGENTS.md` on its own line, other files and an absolute path summed in one line, a harness with
      `reads_recorded` false marked and without reads, and `codex` marked as counting its main sessions in a role
      under no role (R6)
    - the command run in the repository, with `PATH` holding no `harness-usage`, prints the statement, the counts and
      the line that harness-telemetry is not installed, and exits `0` (R5, R7)
    - with a stand-in `harness-usage` on `PATH`, a shell script in a directory of its own that prints a document of
      the contract, it prints the statement, the counts and the observed data, and the stand-in was given
      `reads --since <time>` (R6)
    - with a stand-in that exits `1` with a reason, and one that prints a document of `version` `2`, it prints the
      counts and a line that names the failure, and exits `0` (R7)
    - without `--since`, it prints the counts and the line that observed data needs `--since`, and runs no
      `harness-usage`
    - a revision that does not resolve exits `1`, and wrong arguments exit `2`
- [x] Add to `tests/package-documents.test.mjs` that `package.json` has the script `startup-context` as
  `node startup-context.mjs` and that `files` does not hold `startup-context.mjs` (R1)
- [x] Add to `tests/contracts.test.mjs` the test `C31`, whose messages open with `C31 of CONTRACTS.md`: `observedRuns`
  takes a document with every field of the contract and refuses one whose `version` it does not know (R9)
- [x] Write `startup-context.mjs` with the functions of "Files", as the Approach gives them, and add the script to
  `package.json` (R1 to R7)
- [x] Run `npm run startup-context` and `npm run startup-context -- v9.2.0` in this repository, and check by hand that
  `process.md` at `HEAD` is counted as `Math.ceil` of `git show HEAD:process.md | wc -m` divided by 4, for a file
  with only ASCII, and that the totals add up (R1, R4)
- [x] Add the bullet to step 3 of `RELEASING.md` (R8)
- [x] Add the tests the reviews of the unit asked for: the tokens of each instruction file, the revision's role paths,
  the manifest without `roles`, the harness names, the checks of `since` and of the settings, a document of more than a
  mebibyte, a signal, an empty and an unset `PATH`, a fraction of a second in a time of the document and not in
  `--since`, and a `started` that is no time (R7, R10)
- [x] Write the section `### npm run startup-context` of `CONTRIBUTING.md`, its row in "What the repository holds
  besides the package", and the entry of `INSTRUCTION_FILES` in "Adding a harness" (R9)
- [x] Add `C31` to `CONTRACTS.md`, with the line numbers of `observedRuns` in `startup-context.mjs` and of "The
  contract with harness-telemetry" in `spec.md` (R9)

## Verification

- [x] `npm test` passes
- [x] `npm run startup-context` exits `0` and prints the statement before the counts, and the line that
  harness-telemetry is not installed where `harness-usage` is not on `PATH`
- [x] `npm run startup-context -- v9.2.0` shows `review-merger` with figures and every role of `agentrite.json`,
  `npm run startup-context -- v9.1.0` shows `spec-reviewer` with figures, since the `agentrite.json` of that tag names
  its file under `extra-roles/`, and `npm run startup-context -- v9.0.0` shows `review-merger` as not in the kit
- [x] `npx agentrite wrap --check` passes on the Markdown of the unit's commits
- [x] `npm run check-changes` passes

## Commit Points

- [x] `feature-0150 Test the start-up counts and the observed data`: `tests/startup-context.test.mjs`, the additions
  to `tests/package-documents.test.mjs` and `tests/contracts.test.mjs`, which fail here for the command that is not
  there yet
- [x] `feature-0150 Count the context the kit takes at start-up`: `startup-context.mjs` and `package.json`
- [x] `feature-0150 Document the start-up counts`: `RELEASING.md`, `CONTRIBUTING.md`, `CONTRACTS.md`
