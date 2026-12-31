# Changelog

What each release of AgentRite changed, newest first, and what is worth knowing before a project updates to it.
The numbers in parentheses are change units. Each is a directory under `changes/` in the kit's own repository, which
holds the reasoning and is not in the package. The changelog begins at 2.3.0, and first shipped in the release after
it.

## 9.10.0

### What changed

* A project can delegate the decision on a proposed decline to a role of an extension, by the key `decide` in
  `delegations`, beside `approve` and `complete`. The role logs its reasons, and the new command
  `npx agentrite decide <unit> <label> (--declined | --to-be-fixed) --role <role> --author <author>` records the
  decision in `record.md` in an entry that names the agent, the role and the extension. `complete` takes such a decision
  as it takes the human's. The human can still decide any decline, and overrules the role by a later entry. "agentrite
  decide" of `COMMANDS.md` and "Taking a delegation" of `EXTENSIONS.md` describe it (0224)
* `process.md` and the role files of the implementer and the reviewer say that a delegated role may decide a proposed
  decline, and that the last decision on a finding in a run holds (0224)
* Before it writes a spec, the specifier looks once among the specs under `changes/` for earlier units whose decisions
  bear on the request. The spec names such a unit, and follows its decision or records why it departs from it (0220)
* `npx agentrite log --message` no longer commits the unit's prefix twice when the subject opens with it in another
  spelling, as `feature-0001: Record`, `feature-0001, Record` or `Feature-0001 Record`. Each is committed as
  `feature-0001 Record` (0223)
* The rumdl configuration that `SETUP.md` gives as an example has `exclude = [".agentrite/instructions.md"]`, which
  keeps rumdl off a file that `refresh` writes and whose lines may be longer than the width
* Not in the package: the tests of the kit no longer hold the definition by which its own repository runs its units
  (0221)

### Worth knowing when you update

* Nothing is delegated until a project grants it. Without a grant for `decide`, a proposed decline waits for the human
  as before
* `decide` is now a command of the kit. An extension that has a command of that name is at fault until it renames it,
  and `refresh` says so
* Kit 9.9.0 refuses the key `decide`, in `agentrite.json` and in the manifest of an extension. Grant it only once
  everyone who works on the project has this release, and name `^9.10.0` or later as the peer of an extension that asks
  for it
* With a grant, a run of the orchestrator still stops at a proposed decline. The extension records the decision by
  `decide` and resumes the run. The command was tested with an extension made for the tests. Resuming a stopped run
  after it was not tested
* Grant `decide` to no role named `reviewer` or `review-merger`: `complete` takes an entry of such a role for a review
* `log --message` now refuses, with exit status 2, a subject that opens with the prefix of another unit in one of those
  spellings, as `feature-0002: Record` on the feature 0001. It was committed before
* The specifier's search was tried with Claude Code and one model, on requests for a spec, and not in another harness. A
  project that replaced the role file of the specifier by one of its own does not get it
* A project that took the rumdl configuration from `SETUP.md` adds the line `exclude` to it if rumdl is to leave
  `.agentrite/instructions.md` as `refresh` writes it
* The first start of the sandbox after the update builds the image again, as after every update of the kit

## 9.9.0

### What changed

* A project can delegate approving a unit, setting it `implemented` or both to a role of an extension. It grants this by
  `delegations` beside the extension's name in `extensions` of `agentrite.json`, and the extension asks for it by
  `delegations` in its manifest. `approve` and `complete` then take `--role` and `--author`, make every check they make
  without them, and write an entry that names the agent, the role and the extension in the place of `[human]`. The grant
  is read from the local default branch, so one that a unit's own branch adds holds only once it is merged. Cancelling,
  `complete --force` and the decision on a decline are never delegated. "Taking a delegation" of `EXTENSIONS.md`
  describes it, and `C40`, new in `CONTRACTS.md`, gives its form (0216)
* `process.md` names the delegation as the one exception to the rule that an agent approves a unit or sets it
  `implemented` only on the human's decision (0216)
* `ROLES.md` is new. It says of each role the kit ships when it runs, what it is given and produces, what it may change,
  which status it sets and which kind of model suits it. The documents now call the specifier, the planner, the
  implementer and the reviewer the core roles, and the spec-reviewer and the review-merger optional roles (0215)
* `npx agrt` is short for `npx agentrite` in a project with the kit installed, with the same arguments, output and exit
  status (0217)
* An entry that the kit writes in `record.md` is no longer broken inside the brackets of its author where the break
  would change the author that is read, as at two spaces in a row (0216)
* The rumdl configuration that `SETUP.md` gives as an example has `code-blocks = false`, with which `rumdl check` passes
  a long line in a code block, which `rumdl fmt` does not break
* Not in the package: nothing

### Worth knowing when you update

* Nothing is delegated until a project grants it. Without a grant the human approves a unit and sets it `implemented` as
  before, and `approve` and `complete` without the two options do what they did
* A key `delegations` beside the name of an extension in `agentrite.json` was ignored and is now read. It grants what it
  holds, and one that is not of the form is refused by every command that reads the whole file. An earlier release still
  ignores the key
* A grant covers every unit of the project, not only those the extension made. The kit checks the grant, the role's file
  and that the role logged last in the unit. It cannot check that the caller is that role or that the role decided as
  the command records, so grant a delegation only to an extension you trust as you trust the kit
* A delegated command needs the default branch as a local branch. The clone of a unit run in the sandbox holds it only
  as `origin/<branch>`, so a delegated `complete` refuses there and is run on the host
* The delegation was tested with an extension made for the tests, and not with a published one
* Run `npx agrt` only in a project whose installed kit is 9.9.0 or later. Elsewhere npx looks for a package named `agrt`
  on the npm registry, a name that the kit does not hold. `npx agentrite` stays the name the documents use, and a shell
  alias `agrt` made after `SETUP.md` keeps working
* A project that took the rumdl configuration from `SETUP.md` adds `code-blocks = false` to it if `rumdl check` is to
  pass long lines in code blocks
* The first start of the sandbox after the update builds the image again, as after every update of the kit

## 9.8.0

### What changed

* The kit no longer wraps or checks a project's Markdown. The command `npx agentrite wrap`, the `pre-commit` hook that
  ran it and the rule of `process.md` to run it before a commit are gone. How a project wraps its Markdown is its own
  choice, and "Using Prettier or another formatter" of `SETUP.md` gives rumdl, with a configuration, as an example
  (0212)
* `wrapWidth` of `agentrite.json` is now the width of the entries the kit itself writes in `record.md`, by `log`,
  `approve`, `cancel` and `complete`. It stays required and takes a whole number of 100 or more, as before, or `null`,
  with which each entry is one line. An entry whose text holds a pipe, a tab or two spaces between words is now broken
  as any other. `C39`, new in `CONTRACTS.md`, says what a project's formatter must leave as it is in a record (0212)
* `standards` of `agentrite.json` takes a list of files, so a project can keep the kit's `standards.md` and add rules of
  its own beside it. `init` and `config` write a list. A single path as a string stays valid.
  `.agentrite/instructions.md`, the files `init` writes for each harness and the notices of `init` and `refresh` follow
  every file of the list (0200)
* `process.md` says where a rule of the project's own goes: one on what the committed result must look like in a
  standards file, and where things are, which command to run and how an agent acts in `AGENTS.md`. A broken rule of a
  standards file blocks `implemented`, and a finding that rests on a rule of `AGENTS.md` alone does not (0200)
* The implementer may decline a finding that does not block without the human, with its reason in an entry of the
  record. Such a decline does not stop a run of the orchestrator, and the end report names it. The human may still
  decide it, by an entry that opens with ``decided the decline of `<label>`: ``. A later review reports the finding
  again only on evidence that the reason does not answer. A blocking finding still needs the human's decision, and
  `complete` refuses a decline made this way of a finding that the review before it did not show as not blocking (0204)
* `npx agentrite orchestrate <unit> --resume --stale` resumes a run that ended without writing its end, as by a crash, a
  power cut or a kill. It reruns the step the run was at, or every step of its group. "A stale run" of `ORCHESTRATOR.md`
  says what to make sure of first (0199)
* Claude Code in the sandbox can log in by a token of `claude setup-token`, which the kit reads at each start from
  `agentrite/claude-token` under `$XDG_CONFIG_HOME` or `~/.config`. No run renews the token, so runs at the same time do
  not depend on renewing one saved login. Without the file nothing changes. `run` and `orchestrate` start every other
  harness without `CLAUDE_CODE_OAUTH_TOKEN`, on the host too. The sandbox's wrapper hands the tokens it reads on without
  a temporary file, also in a Bash before 5.1 (0211)
* The reviewer looks for a mark that its harness cut the output of a diff, reads a cut diff again in parts, and says in
  the review that it read the diff whole or which files it did not. `HARNESSES.md` says where Antigravity CLI cuts a
  command's output (0202)
* The kit's default definition of the orchestrator runs the planner on `claude-opus-5-6`, in the place of
  `claude-opus-5-5`, and the implementer on `claude-sonnet-5-6`, in the place of `claude-sonnet-5-5`
* `COMMANDS.md`, `SANDBOX.md`, `SETUP.md` and `CONTRACTS.md` are corrected where they said something else than the kit
  does, or left out part of it. `CONTRACTS.md` cites the kit's Markdown files by heading and no longer by line number
  (0208, 0209, 0210, 0213)
* The kit's shell scripts pass ShellCheck. What they do is unchanged (0183)
* Not in the package: 0203 and 0214, a role that judges blocking findings as a shadow and decides nothing, of which the
  package holds only what `CONTRACTS.md` says of it, and 0206, a place for research into the kit in its repository

### Worth knowing when you update

* Run `npx agentrite refresh` after the update and before the next commit. It removes the kit's `pre-commit` hook, which
  until then refuses every commit with `unknown command: wrap`. Git's hooks are not committed, so each clone of the
  project needs its own `refresh`. It also rewrites `sandbox.sh` and the `reference-transaction` hook, in which only
  comments and blank lines changed
* The worktrees of one repository share their hooks. A `refresh` in a work tree that still holds an earlier release
  writes the `pre-commit` hook back, and the updated work trees then refuse every commit until `refresh` is run in one
  of them
* A `pre-commit` hook of the project's own that calls `wrap --check` refuses every commit until that call is removed. A
  script or an instruction of the project that runs `npx agentrite wrap` fails in the same way
* Nothing checks the wrapping of Markdown after the update. A project that wants it kept sets up a formatter, at the
  width of `wrapWidth`, as "Using Prettier or another formatter" of `SETUP.md` says
* An `agentrite.json` that is valid today stays valid. Once `standards` holds a list or `wrapWidth` holds `null`, an
  earlier release refuses the file, as in a work tree whose `node_modules` was not updated
* A project that keeps rules on its code or its text in `AGENTS.md` moves them into a standards file of its own if a
  broken one is to block. "Updating a project to a newer kit" of `SETUP.md` gives the steps
* `init` and `refresh` now take a file as naming a standards file only where its path stands whole, so a
  `.codex/config.toml` or a `.junie/AGENTS.md` that passed before may get a notice. For a path that holds a space or
  begins with `@` or `-` the notice is a best effort
* A project with an orchestrator definition of its own whose prompt tells the implementer to propose declining the
  findings it disagrees with, as the kit's default did with "Propose declining others.", takes that sentence out. With
  it, such a finding still stops the run
* A project with its own file for the implementer, the reviewer or the review-merger gets nothing of the new declines or
  of the reading of a cut diff until it takes them over from the kit's files
* Fewer findings reach the human before a run ends. In a trial of the new texts, reviewers mostly left a decline whose
  reason held on the evidence, also where the human had once decided that the finding be fixed. Read the declines the
  end report names. A decline decided `to be fixed` after a later review took it as settled is not taken up by itself:
  "agentrite complete" of `COMMANDS.md` says what to do
* A project on the kit's default definition that holds a version of Claude Code checks that the version takes the two
  new models. `--role` runs a step on another model for one run
* The token of Claude Code lasts a year, and the agent in the sandbox can read it, as it can read the saved login. No
  login with it was tried in the sandbox, and what Claude Code does with a token it refuses is not known
* `--resume --stale` cannot check that the earlier run is dead. Given while its harness still works, two agents work on
  one tree. It was tested with a stand-in for a harness, and not after a real crash or with what a live harness keeps of
  a turn that was cut off
* The reading of a cut diff was tried on Antigravity CLI, where every review then read the whole diff. That reviews find
  more by it was not shown
* The first start of the sandbox after the update builds the image again, as after every update of the kit

## 9.7.0

### What changed

* `npx agentrite orchestrate` takes `--role <name>=<harness>/<model>[,<effort>]` with a new run, once for each step.
  The step of that name runs on that harness, model and effort for that run alone, in every round when it stands in a
  repeat. With no effort given, it runs at no effort, not at the step's own. Its `prompt`, `stopWhen` and
  `timeoutMinutes` stay as the definition gives them, and so does every other step. The definition is not altered. The
  run's `state.json` keeps the overrides as `overrides`, and a resume runs with them. `--role` with `--resume` is
  refused. The command refuses, before anything runs, a name that is no step's, also when it is a repeat's, a harness
  that `harnesses` in `agentrite.json` does not name, and overrides that break a rule of the definition, as two steps of
  a group on one role, harness and model. So one definition serves variants that differ only in the model of one step,
  as "With variants" of `WORKFLOWS.md` now shows (0198)
* A step of a definition may hold `name`, of the form a repeat's `name` takes. Names are optional, and only a named
  step can be given to `--role`. The names of a definition's steps and repeats must all differ. The steps of the kit's
  default definition are named `planner`, `implementer` and `reviewer` (0198)
* Not in the package: 0196, which splits the five slowest test files of the kit's suite, and in the package changes
  only the names of test files in two comments of `container/sandbox.sh` and in `CONTRACTS.md`, and 0197, which raises
  the CPU limit of the kit's own sandbox from 6 to 15

### Worth knowing when you update

* A project's own definition, the one `agentrite.json` names, has no step names until the project adds them, so
  `--role` refuses every name for it and lists no step it can take. A project that runs the kit's default can use
  `--role planner=...`, `--role implementer=...` and `--role reviewer=...` at once
* A run started before the update resumes as before: a `state.json` without `overrides` is read as a run with none,
  and `npx agentrite runs` lists runs with and without it. A program that reads `state.json` of a new run finds the new
  key `overrides`, and one that reads `definition.json` of a run of the default finds `name` on its steps
* What a live harness does with an effort given to `--role` that it does not know is the harness's own. The kit passes
  it on as it does the `effort` of a definition. No live harness was run with `--role`: its tests use stand-ins for
  `claude` and `opencode`

## 9.6.0

### What changed

* A third git hook, `reference-transaction`, refuses to move or create a local branch so that it takes a commit whose
  message holds `Co-Authored-By` or `Claude-Session`. Git runs it for every command that moves a branch, as `commit`,
  `merge`, `rebase`, `cherry-pick` and a fetch into a branch, and `--no-verify` does not skip it, as it skips
  `commit-msg`. A commit that a local branch or a remote-tracking ref reaches already is let through, so a pull of a
  colleague's commit with such a trailer is not refused. `init` and `refresh` write the hook beside the two others, and
  the sandbox's image holds it. `check-branch-commits`, new in `COMMANDS.md`, is the checker it runs, and "Git hooks" of
  `SETUP.md` says what it refuses and how to call it from a hook of the project's own (0186)
* The standards forbid skipping a git hook, by `--no-verify` or any other means, and changing a hook to get past its
  refusal. The refusal of `commit-msg` says so too (0186)
* When a unit run ends, the host's `reference-transaction` hook checks its commits as the branch is moved to them. When
  it refuses, the branch stays where it was, the commits wait at `sandbox/<branch>`, and the wrapper says what to do.
  Where the branch is checked out with a change to a tracked file, staged or not, the wrapper no longer merges the run's
  commits into it. They wait at `sandbox/<branch>` too, with the commands that merge them once the change is committed
  or stashed (0186, 0191)
* The clone of a unit run holds its own branch and the host's local default branch, and no other branch, no tag and no
  object that only those reach. Before, it held every branch of the host, so that a variant could read the work of
  another (0179)
* A unit run mounts, of the host's `.reviews` and `.orchestrator`, only the directories of its own branch, and
  `.reviews/security-accepted.md` read-only where the host has it. A variant's are now directories of their own,
  `.reviews/<unit-directory>--<name>/` and `.orchestrator/<unit-directory>--<name>/`, and the names of its review files
  and of its runs no longer end in `--<name>`. `npx agentrite runs` on the host still lists the runs of all of them. Git
  in a unit run no longer shows `.reviews/.gitignore` as deleted where the host's checkout lacks it (0180)
* A variant has a home of its own in the sandbox, `variants/<branch>` in the project's log directory, so that it does
  not see the sessions, the prompt history or the memories of other runs, and they do not see its own. It shares the
  project's logins and settings: they are copied in at each start, and a login made in a variant is copied back. A run
  that is not a variant's keeps the home volume and the log directory as before. "A variant's home" of `SANDBOX.md` says
  what is shared and how the home is removed (0181)
* The implementer gives each review finding it fixes in code a test that is seen to fail without the fix, and logs that
  run in one form, which opens with ``regression run of `<label>`: ``, or says there why no test can show it (0185)
* The implementer weighs the smallest fix of a finding before it acts. Where a marginal benefit needs new machinery on
  every run, it stops and puts a cheaper limitation to the human and the specifier (0195)
* The standards ask for the tests that cover a change as it is made, and for the full suites on the final tree before
  the work is handed over, in the place of the end-to-end tests after every change (0187, 0189)
* The change check runs where `node_modules` or `node_modules/agentrite` is a symbolic link, as `npm link` makes one.
  Before, it checked nothing there, printed nothing and exited 0 (0190)
* Not in the package: the tests of this repository run the same git hooks in the sandbox as on the host (0193)

### Worth knowing when you update

* Run `npx agentrite refresh` after the update. It writes the `reference-transaction` hook. Git's hooks are not
  committed, so each clone of the project needs its own `refresh`
* Once the hook is written, a work tree whose `node_modules` holds an earlier release of the kit, as on a branch cut
  before the update after `npm ci`, refuses every new commit, with `--no-verify` too. The hook says that the checker is
  not there and advises `npm ci`, which does not help while that branch's `package-lock.json` names the earlier release.
  Merging the branch that holds the update brings commits that are known, and is let through where it is a fast-forward.
  Otherwise install this release in that work tree first, and then merge. The worktrees of one repository share their
  hooks, so this holds for each of them. A project that goes back to an earlier release removes `reference-transaction`
  from its hooks directory
* A fetch that writes straight into a local branch, as `git fetch origin pull/<number>/head:<branch>`, is refused when
  it brings a commit with such a trailer that no remote-tracking ref reaches yet. Fetch into a remote-tracking ref
  first, as with `git fetch origin pull/<number>/head:refs/remotes/origin/pull/<number>`, and make the branch from that
* A git older than 2.28 does not run the hook, and `init` and `refresh` then print a notice. With one, only `commit-msg`
  checks the trailers. The hook was not run with a git older than 2.47
* A hook of the project's own at `reference-transaction` is left as it is, with a notice
* A project with variants under way finishes them before it updates. A variant's earlier reviews and runs of the
  orchestrator stay where they are, where a run of the variant does not see them, `npx agentrite runs` does not list
  them and `--resume` does not find them. A variant whose branch holds the earlier release writes its reviews and runs
  into its clone alone, where they are lost with the clone
* A unit run on a branch that is not named `<kind>-<unit-directory>`, with `--<name>` for a variant, gets neither
  `.reviews` nor `.orchestrator`, and says so as it starts. What it writes there is lost when its clone is removed.
  Before, such a run got both whole
* A build or a script that reads tags or another branch, as `git describe` does, no longer finds them in the clone of a
  unit run. A clone that an earlier release left is resumed with all it holds
* A unit run that makes a new clone now reads the whole `agentrite.json`, also where the branch exists already, and is
  refused where the file lacks a required key
* A tool on the host that reads the harnesses' sessions from the project's log directory finds those of a variant under
  `variants/<branch>/` there, in the layout of a home. The sessions of variants run before the update stay where they
  were, and runs that are not variants still see them
* A variant's home stays when its clone and its branch are removed, so that a variant made again under the same name
  finds the earlier one's sessions. No cache is shared with it, so that each variant downloads its own, as npm's
* A login that OpenCode renews in a variant stays in that variant. A logout in a variant does not reach the project
* The homes of variants were tested with Docker on Linux, with stand-ins for the harnesses and for Compose. Not tested:
  macOS, the login, the renewal and the resumed session of a real harness in a variant, two variants that renew one
  login at once, and that the home volume an earlier release made is taken up with the real Compose. The volume keeps
  its name, `<project>_agent-home`
* A project whose change check runs through a linked kit may now see faults that the check passed over before
* How well a harness follows the new text of the implementer was not established. A trial of the text on the smallest
  fix, without tools, gave 33 of 48 intended decisions, and did not show that it does better than a plainer wording. A
  project whose `roles` names a file of its own for the implementer, or whose `standards` is its own, keeps working by
  that file
* The first start of the sandbox after the update builds the image again, as after every update of the kit

## 9.5.1

### What changed

* `npx agentrite init` and `npx agentrite refresh` write a new file of the kit's own, `.reviews/.gitignore`, which holds
  `*` and `!.gitignore`, so that git ignores the review findings the roles save in `.reviews/` and tracks that file
  alone. `init` writes it where nothing is at its path. `refresh` writes it when it is missing and rewrites it when it
  holds anything else, and exits 1, naming it, where a directory or a symbolic link is at its path. Neither command
  writes it in a sandbox-only project, or reads or writes the project's own `.gitignore`. The project commits it, unless
  its own `.gitignore` ignores `.reviews/` already (0175)
* OpenCode has no web search in the sandbox: the kit's configuration of OpenCode holds `"websearch": false`. A headless
  run of OpenCode, as a step of the orchestrator is, no longer ends with 1 after a web search that asked for a consent
  nobody could give, which stopped the run. From OpenCode 2.0.29 on, neither a project nor a developer can turn it on in
  the sandbox. Below 2.0.29, a provider chosen in OpenCode's configuration can bring it back. `HARNESSES.md` says that a
  headless run of OpenCode on the host can fail in the same way, and that `"websearch": false` in the developer's own
  configuration of OpenCode prevents it (0176)
* A run of the sandbox without a terminal, as a script or another program starts it, is ended properly by `SIGINT`,
  `SIGTERM` or `SIGHUP` sent to the wrapper's process group. When the container still runs after the signal, the
  wrapper stops it: the command gets `SIGTERM`, and is killed when it has not ended after 30 seconds. The wrapper waits
  until the container has ended, and for a unit run then brings the work back as after any other end. Before, it ended
  at once and left the work in the clone, and after `SIGINT` the container went on running. A run with `--in-place` or
  `--workdir` now keeps its wrapper until the container has ended, and its container has a name the wrapper gives it,
  `<project>-run-<pid>-<number>`, in the place of one Compose made up. A run that gets no signal, Ctrl-C typed at a
  terminal and a run the developer detached from work as before (0177)
* `SETUP.md` says how to use Prettier beside the kit: with `*.md` in the `.prettierignore` at the root, and what goes
  wrong without it (0174)
* Not in the package: a test of this repository no longer writes to the session trace of the developer who runs it
  (0171), and this repository's `AGENTS.md` names its test commands (0173)

### Worth knowing when you update

* `npx agentrite refresh` writes `.reviews/.gitignore` in a project with the process. Commit it with the wrappers. In a
  project whose own `.gitignore` ignores `.reviews/`, git does not show it and there is nothing to commit
* A branch cut before that commit does not have the file. On it, git shows the findings in `.reviews/` as untracked
  when nothing else ignores them. Merging the default branch into it, or running `npx agentrite refresh` on it, gives it
  the file. While the host's checkout and a unit's branch differ in having it, a unit run shows it in the sandbox as
  untracked or as deleted, and git on the host may refuse to overwrite it. "When something goes wrong" of `SANDBOX.md`
  says what to do in each case. Those recoveries were not tried
* The stop after a signal needs Docker 23.0 or later on the host, which `SANDBOX.md` now names as the least version.
  With an older Docker, a run without a terminal that gets a signal prints Docker's error on `--signal` and the
  container goes on, as before this release. The stop was not tried with a Docker before 23.0, nor on macOS, nor in a
  sandbox-only project, and what happens when the window of a run's terminal is closed was not established
* A script that looked for the container of a run with `--in-place` or `--workdir` by the name Compose gave it finds it
  under the wrapper's name now
* A project that holds OpenCode below 2.0.29 and chooses a provider of web search in OpenCode's configuration keeps web
  search in the sandbox. That was not tried with the kit's configuration. The kit's configuration of OpenCode is
  mounted at each start, so no rebuild of the image is needed for it

## 9.5.0

### What changed

* A project can extend the kit with npm packages of its choice. `agentrite.json` has a new required key, `extensions`,
  an object from the name of an installed package to an object, and `{}` in a project without one. A package named there
  adds commands that run as `npx agentrite <command>`, which its file `agentrite-extension.json` names, and may ship
  role files, which a project names in `roles` as it names a role of its own. `npx agentrite refresh` judges the
  extensions before it writes anything and refuses at one at fault, as one that is not installed or that has a command
  of the kit's name. A package that `extensions` does not name is never read and nothing of it is run. `EXTENSIONS.md`,
  new in the package, is for who writes an extension, and "Installing an extension" of `SETUP.md` for who uses one
  (0166)
* `wrapWidth` of `agentrite.json` is required, where a missing key stood for 120. A file that lacks it is refused by
  every command that reads the whole file and by `npx agentrite wrap`, and so by the `pre-commit` hook, with the line to
  add in the message. `wrap` and the hook also refuse where there is no `agentrite.json`, in the place of wrapping at
  120 (0168)
* `npx agentrite log`, run inside a session of Claude Code, OpenCode, Codex, Junie or Antigravity CLI, appends a line to
  a session trace, `~/.local/state/agentrite/.session-trace/trace.jsonl`, on the host and in the sandbox. The line holds
  the time, the project's path, the unit, the variant, the role, the author, the harness and the id of the session, so
  that harness-telemetry can give usage by unit and role. The kit does not read the trace. "The session trace" of
  `COMMANDS.md` gives its form (0165)
* `npx agentrite run`, and with it each step of the orchestrator, starts a harness without the variables that name a
  session of another harness, so that its entries are not traced to the session it was started from (0165)
* The reviewer reports as a note, and not as a finding, what only a rewrite of a commit could settle, as a status set
  late or a planned test that could not run at its commit. A note asks nothing of the implementer, so such a case no
  longer stops a run of the orchestrator for a decision. What breaks a rule of `process.md` or of the standards, or
  makes a requirement false, stays a finding. The review-merger carries every note into the merged review (0169)
* `SETUP.md` gives two optional shorthands for the shell, `agrt` for `npx agentrite` and `orch <unit>` for a run of the
  orchestrator in the sandbox (0167)
* Not in the package: this repository names Copilot CLI among its own harnesses (0164), and the pointer package
  `agentrite-roles` has a new version, 2.0.3, whose text names all six harnesses (0163)

### Worth knowing when you update

* A project whose `agentrite.json` lacks `extensions` adds it before anything else of the kit runs,
  `npx agentrite refresh` among it. Until then every command that reads the whole file refuses it, and so does a start
  of the sandbox that cuts a branch. The line, after the `}` that closes `roles`:

  ```json
    "extensions": {},
  ```

* A project whose `agentrite.json` lacks `wrapWidth` adds it at the same time. Until then every command that reads the
  whole file refuses it, and the `pre-commit` hook refuses every commit, also one without Markdown. The line, after that
  of `extensions`, as the last key of the file:

  ```json
    "wrapWidth": 120
  ```

* In both, the line before an added one ends with a comma, and the last key of the file has none. Both keys are required
  in a sandbox-only project too. An older release takes a file that holds them, so they may be added before the update
* A branch cut before the update holds `agentrite.json` without the keys. With this release installed, the commands and
  the `pre-commit` hook refuse on that branch too, until it has them, as by merging the default branch into it
* The sandbox may refuse to start on a home volume made by an earlier release, with `/home/agent/.local/state` or a
  directory in it owned by uid 0. This holds for a volume that lacks `~/.local/state/agentrite`, as that of a project
  whose sandbox never ran the orchestrator. The refusal gives the way on, which removes the volume, and with it the
  logins kept there, such as Claude Code's. Neither this refusal nor a line of the trace written in a sandbox was tested
  on a host with Docker
* Every run of the sandbox, whatever harnesses the project names, mounts one more directory of the host, the trace's
  directory in the project's log directory, `~/.local/share/agentrite/<name>/.local/state/agentrite/.session-trace`. The
  agent can write it. The host's own trace is mounted into no container
* The trace cannot be turned off and nothing trims it. It grows by some 200 bytes for each entry, and it may be removed
  at any time. A line that cannot be written is not reported. Copilot CLI's sessions are not traced, and neither is an
  entry of `approve`, `cancel` or `complete`
* A harness that `run` starts from inside a session of Junie is started without `JUNIE_TMPDIR`. That no other harness
  needs that variable was not tested
* `npx agentrite wrap <file>` is run from the project's root. From a subdirectory it used to wrap at 120, and it now
  refuses, with a message that the project has no `agentrite.json`
* Naming a package in `extensions` is trusting it as the kit itself is trusted: its commands run with the rights of
  whoever runs them, and the kit confines them in nothing
* A word that is no command of the kit, as a mistyped one, now has `agentrite.json` read. Where that file is not valid
  or an extension is at fault, the answer is that fault and the status 1, in the place of the usage and the status 2
* Extensions were tried with a small one made for it, on Linux, and not in a running sandbox or on macOS. Under `npx`,
  Ctrl-C ends `npx` by `SIGINT`, whatever status the extension's command gives
* How well a harness follows the reviewer's new text on notes was not tested. A project whose `roles` names a file of
  its own for the reviewer or the review-merger keeps working by that file
* The first start of the sandbox after the update builds the image again, as after every update of the kit

## 9.4.0

### What changed

* GitHub's Copilot CLI is a sixth harness, named `copilot`, optional and changing nothing for a project that does not
  name it, but for the names of its own agents. A project can name it in `harnesses`, in `init`, in `agentrite run` and
  in a step of the orchestrator (0160):
    * Its role wrappers are custom agents, `.github/agents/<role>.agent.md`, which a run starts as with
      `--agent=<role>`. It reads the kit's instructions from `CLAUDE.md`, as Claude Code does, so `init` writes no file
      of its own for it. The notices of `init` and `refresh` on `CLAUDE.md` name each harness of the project that reads
      it, once for both
    * `--skip-permissions` gives it `--allow-all`, and `--effort <level>` gives it `--reasoning-effort=<level>`.
      `--follow` shows its messages, its tool calls and its subagents. A step of it never reports a refused permission
    * The image installs `@github/copilot` at the version that `COPILOT_VERSION` in `sandbox/compose.project.yml` gives,
      else the host's, else the latest, and it does not update itself there. The whole of `~/.copilot` is kept in the
      project's log directory, and with `"bell": true` it rings the bell when a turn ends and when it asks for a
      permission
    * Its token is read from `agentrite/copilot-token` under `$XDG_CONFIG_HOME` or `~/.config`, and given to every
      sandbox run as `COPILOT_GITHUB_TOKEN`. A start refuses a token file that others can read. The sandbox admits
      `api.github.com` and `api.individual.githubcopilot.com` for it
* `HARNESSES.md` ships in the package: a section per harness, under the same six headings, with its files in the
  project, how it is logged in, the hosts it opens, where its version in the sandbox comes from, how it is run and what
  is particular to it. The text on one harness alone moved there from `SETUP.md`, "Giving Junie its token" and "Logging
  in to Antigravity CLI", and from `SANDBOX.md`, the logins and the hosts of each harness. The note of a start without
  Junie's token now names `HARNESSES.md` (0161)
* The spec-reviewer grades each finding as serious or minor, in a heading of one form, as
  `### F1. Serious. Contradiction.` and then what is wrong and where. The serious ones come first, a minor one is its
  heading alone, and a review without a serious finding says that the documents need no further review. The grade
  blocks nothing (0162)
* The specifier recommends, for each finding of a spec review, to fix it, to record it as a limitation or to decline
  it, and says what that adds to the spec. It stops before a revision that makes a spec over 50% longer, in words, than
  its first version or than the length the human last accepted, names what the growth comes from and offers a cheaper
  alternative. The human decides, and the specifier logs the length they accept (0162)
* Not in the package: nothing

### Worth knowing when you update

* `task`, `code-review`, `rubber-duck`, `security-review` and `rem-agent`, the names of Copilot CLI's own agents that
  were not refused already, are refused as the name of a role in every project, whatever harnesses it names. A project
  with a role of one of those names renames it
* A project that wants Copilot CLI adds `copilot` to `harnesses` and runs `npx agentrite refresh`, which writes its
  wrappers. The next start of the sandbox builds the image with it. "Copilot CLI" of `HARNESSES.md` says how to make
  the token and where to put it. On the host the kit gives `copilot` no token, and it uses its own login
* In a project that names `copilot`, the agent in the sandbox reaches GitHub's API, with a token that should hold the
  permission "Copilot Requests" alone, and can read that token
* Where a repository is on `github.com`, GitHub's cloud agent offers the wrappers in `.github/agents/` as custom agents
  too, in a checkout that does not hold the kit's package
* Copilot CLI was tested with version 1.0.125 and a licence of a personal account: headless runs, a step of the
  orchestrator resumed in a new container, the check of a commit's trailers, and the bell. A seat of an organization was
  not tested, and may send its requests to a host the sandbox does not admit, which the project then adds to its
  `ALLOWLIST`. That Copilot CLI may send a session's history to the GitHub account, and how to turn that off, is from
  GitHub's documentation and was not tested
* The specifier's alarm on the length of a spec holds in every project that uses the kit's specifier, with or without a
  spec-reviewer, and for a spec that is a draft at the update, which is measured against its first version
* How well a harness follows the new text of the specifier and the spec-reviewer, and that specs stay smaller for it,
  was not tested. A project whose `roles` names a file of its own for either keeps working by that file
* A link to "Giving Junie its token" or "Logging in to Antigravity CLI" of `SETUP.md` no longer finds its heading. The
  text is in the sections of `HARNESSES.md`
* The first start of the sandbox after the update builds the image again, as after every update of the kit

## 9.3.0

### What changed

* `npx agentrite complete` takes `--force`, before or after the unit, for a unit the human judges done whose record
  holds no review the command reads, or whose branch is not checked out. It sets the unit to `implemented` on whatever
  branch is checked out, without the checks of the branch, the reviews, the proposed declines and the decisions of the
  run. It still refuses a unit that is not `in-progress`, a feature without a `plan.md`, a plan with a task not ticked,
  a file of the unit's directory that is not committed, a failing change check and a detached `HEAD`. Its entry in
  `## Log` says that the unit was set to `implemented` by force, on which branch, and without the checks of the review.
  Without `--force` the command does what it did (0155)
* The reviewer starts the full suites before it reads the code, in the background where its harness can run a command
  so, with their output in a file outside the working tree, and goes on with the review while they run. It takes their
  result from that file and runs them again only when the tree under review changes (0159)
* A step of Junie in a run of the orchestrator is now followed with the instant Junie gives for each message and call,
  in the followed file and with `--follow`, in the place of the instant the command read it. A step that continues a
  session, as a reviewer's in a second round, no longer opens with the events of the session's earlier tasks, which
  Junie prints again (0158)
* `WORKFLOWS.md` is titled "Workflows" and speaks to the reader. Each way has the parts "Use it when", "Set up" and
  "Steps", and the table of how the ways combine is now the few exceptions in prose. Its example of several reviewers,
  and those of `ORCHESTRATOR.md`, run the second reviewer on `agy` with `gemini-4-neon` in the place of Claude Code, the
  harness of their implementer (0157)
* Not in the package: `npm run startup-context`, which prints the context the kit takes at the start of a session, and
  which each release now reports. `CONTRACTS.md` gains the entry C31 for the output it reads, which binds no role
  (0150). And `npm run spec-review-stats`, which prints the statistics of this repository's spec reviews (0156)

### Worth knowing when you update

* The reviewer's new way of running the suites was tried before the change in two reviews, by Junie on a Gemini model
  given the same instruction in its prompt. It was not tried with the role file as it ships, nor in Claude Code,
  OpenCode, Codex or Antigravity CLI
* Reviewers that run at the same time, as a group of the orchestrator, now each start the suites at the outset, so their
  suites are more likely to run at once. A suite that cannot run twice at the same time in one container, as one that
  takes a fixed port or writes to a fixed file, may fail in a review for that reason. This was not tested
* A project whose `roles` names a reviewer file of its own keeps that file, and its reviewer runs the suites as that
  file says
* An agent may run `complete`, so it may also pass `--force`. `process.md` lets it run the command only on the human's
  decision, and no new rule was added for the option. A unit completed by force shows it in the entry in its `record.md`
* Which events of a resumed session of Junie are left out is read from Junie's own list of the session's tasks,
  `.junie/sessions/<session>/tasks.json` in the home directory, as seen with Junie 26.12.1. Where that file cannot be
  read, the earlier events are followed as before. The change was tested with a stand-in for Junie and not in a run with
  Junie itself. The followed files of earlier runs are not corrected
* A link to the old title of `WORKFLOWS.md` or to a part of a way, as `#what-it-gives-you`, no longer finds its heading.
  The headings of the ways and "How the ways combine" are unchanged
* The first start of the sandbox after the update builds the image again, as after every update of the kit

## 9.2.0

### What changed

* Every repeat of a definition of the orchestrator holds `name`, one or more words of lowercase letters and digits
  joined by single hyphens, and no two repeats of a definition share one. A definition read for a new run with a
  repeat without `name`, with a `name` not of that form or with two repeats of one name is refused before anything
  runs, the message naming the place, as `steps[1].repeat.name`. The repeat of the default `orchestrator.json` is
  named `review`. `npx agentrite orchestrate` takes `--rounds <name>=<count>`, once per repeat, with a new run and with
  `--resume`: for that run the repeat runs at most `<count>` rounds in the place of its `times`, and the count must be
  greater than its current limit. The definition is never altered: the limits are kept as `rounds` in the run's
  `state.json` and hold through every later resume. A resume given `--rounds` for a repeat that ran out reruns no step
  and goes on with that repeat's next round, the words of `--prompt` going to its first step, or to every step of a
  group the round opens with. A name that is no repeat's, or a count not greater than the limit, is refused with exit
  status 1. A run made by an earlier release, whose repeats have no name, is listed and resumed as before, but cannot
  be given `--rounds` (0149)
* A step whose final response holds one block marked `json` that is not an outcome of the form asked for, as a decline
  with `label` in the place of `finding`, is now asked again in its session, as a step without a block is, when its
  harness ended well and its session is known. The prompt of the ask again gives the fault the command found, cut to
  2000 characters and with its control characters written as `\x` and two hexadecimal digits. The ask again's outcome
  stands for the step's. An ask again whose block is again not of the form stops the run as such a step did before
  (0152)
* `npx agentrite orchestrate`, when its standard output is a terminal, sets the terminal's title by OSC 2 directly
  before each report of `working`, to the unit's directory, with `--` and the variant on a variant's branch, then ` · `
  and the role of the step, as `0081-export--opus · reviewer`. In a group it names the role of the step that started
  last. It writes no title on a pipe or a file, and neither clears nor restores the title when it ends (0151)
* Every command of the kit, the change check, the sandbox's scripts and the commit message check among them, now gives
  the whole of its output through a pipe. A command whose output was larger than 65536 bytes, as `runs --json` or
  `units --json` in a project with many runs or units, gave a reader on a pipe only its first 65536 bytes and exited 0.
  A command whose reader closes the pipe still ends (0145)
* The spec-reviewer ships in the package, as `roles/spec-reviewer.md`, an optional role as the review-merger is. It
  reviews the spec of a draft unit, or the record of a draft task, before the human approves it, and is dispatched by
  the human in a session or with `npx agentrite run`. `init` and `config` write it into `roles` after the
  review-merger. No command requires it. `WORKFLOWS.md` places it after the specifier and before the approval (0153)
* The spec-reviewer reports a behavior left open as a missing decision only when the readings a planner could build of
  it differ in what the unit does for those who use it, and names the readings. It has a kind of finding "Plan
  detail", for a requirement that states how the work is done rather than what will be true. A spec of a feature or a
  bug that does not state the usage it supports is a finding. A delta review after a delta review checks the accepted
  findings and reports only contradictions and unfounded statements. It makes a full review when the human asks for
  one (0148)
* The specifier states in the spec of every feature and bug, as a decision, the usage the unit supports. A revision
  on a finding settles a case the request does not need as a limitation outside that usage rather than by a
  requirement, where the human's decision leaves the how to it, and states what will be true, leaving how to the plan
  (0148)
* The reviewer no longer reports when a box of `plan.md` was ticked, as in one sweep at the end, as a finding or a
  note (0154)
* `CONTRACTS.md` ships in the package: one entry per form that one piece of the kit, a role, the human, a command or a
  template, writes and another relies on, with who writes and relies on it, where each side is stated, what breaks,
  the roles it binds and the test that guards it. "Replacing a role or the standards" and "Adding a role" of `SETUP.md`
  now point a project's own role file to the entries that bind it, in the place of the paragraph that listed what a
  project's reviewer and implementer write. The example entry of `roles/reviewer.md` now names the review file with
  the model, as `process.md` requires (0147)
* Not in the package: a test that `units --json` arrives whole through a pipe (0146), and this repository reviewing
  its specs with the spec-reviewer of its working tree (0153)

### Worth knowing when you update

* A definition of the orchestrator of the project's own, one that `orchestrator` of `agentrite.json` or
  `--definition` names, whose repeat has no `name` is refused at the next run. Add `"name"` to each repeat, as
  `"name": "review",` before its `times`. A project that names `node_modules/agentrite/orchestrator.json` needs
  nothing
* 9.1.0 refuses a definition whose repeat holds `name`, as was tried, so a project that names a definition of its own
  cannot go back to 9.1.0 without taking the names out again. What 9.1.0's `runs` and resume make of a run made by
  this release was not tried
* The update adds no role. A project whose `agentrite.json` lacks the spec-reviewer adds it to `roles` if it wants
  it, after the four roles, and after the review-merger where `roles` holds it, commits the file and runs
  `npx agentrite refresh`, as "Updating a project to a newer kit" of `SETUP.md` gives:

  ```json
      "spec-reviewer": "node_modules/agentrite/roles/spec-reviewer.md"
  ```

  A project whose `roles` names a spec-reviewer file of its own keeps reviewing with that file. The package's file is
  of the same release as its specifier, which a copy taken from an earlier release is not: a copy from before this
  release does not know that the specifier now states the usage a unit supports
* The specifier now writes the usage a unit supports into every spec of a feature or a bug, so specs written after the
  update hold one decision more than before
* A run of the orchestrator that stopped at an outcome not of the form before the update is resumed as before. After
  it, such a step costs one more step in its session in the place of the stop
* With its output on a terminal, a run now changes the terminal's title, and leaves it changed when it ends until
  something else sets it, as a shell that sets its title at each prompt does. The title was tested under a
  pseudo-terminal only, and not in a live row of the Herdr desktop app or in any other terminal
* That a live harness corrects its outcome block when the ask again tells it the fault was not tried
* The first start of the sandbox after the update builds the image again, as after every update of the kit

## 9.1.0

### What changed

* `npx agentrite orchestrate`, a run and a resume alike, reports the status of its run to its terminal by OSC 7501,
  the Program Status Protocol of herdr-core, so that a terminal that shows a program's status, such as the Herdr
  desktop app, shows the run's. It reports only when its standard output is a terminal, never to a pipe or a file, and
  has no setting to turn it off. A report holds `state`, `app=agentrite`, `title`, the unit's directory with `--` and
  the variant on a variant's branch, and `msg`, both in base64. `working` is reported as each step starts, with the
  step's line as `msg`; `done` when the run ran to its end; `blocked` when it stopped for the human's judgement, as an
  outcome `needs-human` or `failed`, questions, proposed declines, a blocking finding or a repeat that ran out; and
  `error` when it stopped for a reason outside the work, as a harness that failed, a time limit or a final response
  without an outcome, or by an error of the command itself. A signal reports `clear` before the command passes it on.
  A run refused before it starts reports nothing. `ORCHESTRATOR.md` gives the reports under "How a run ends".
  Every text a harness or an agent gave that `orchestrate` prints, with `--follow` and in the end report, on a
  terminal and on a pipe alike, now has each control character but the line break and the tab written as `\x` and two
  hexadecimal digits, as `\x1b`. The files of the run keep the text as the harness gave it (0140)
* The harness of each step of the orchestrator gets a standard error of its own, a pipe, whose text the orchestrator
  writes to its own standard error as it arrives, unchanged, and whole lines at a time for the steps of a group. A
  step of Junie in a run started from a terminal, as every run in `./sandbox.sh` is, is now read: Junie printed its
  output to the terminal and not to the orchestrator when its standard error was one, and the run stopped at its step.
  A step whose harness gave no final response now stops the run with `Step <n> stopped the run: the harness gave no
  final response.`, and the line that its final response holds no block marked `json` stands only for a response
  without one (0141)
* `npx agentrite runs --json` gives for each run `steps`, every step the run started in the order they started, with
  its number, round, role, harness, model, effort, whether it was an ask again, and the paths of its followed file,
  `response.md` and `error.txt` and its outcome, each `null` when missing, and `resumes`, the directory of the run it
  resumes. The orchestrator records the steps in a new list `steps` of `state.json`. A run from before this release
  gives `steps: null`. A run whose files cannot be read or are not of the form no longer makes `runs` refuse the whole
  listing: it is listed in its place with the state `faulty` and a line `fault` that names the file and what is wrong,
  and the command exits 0. "The JSON documents" of `COMMANDS.md` promises the form of the JSON of `runs` and `units`:
  within a major version a release only adds keys, keeps each key's name and meaning, and may add a word to a key of
  several words, as `state` (0142)
* `npx agentrite runs` follows no symbolic link at the name of a file of a run and reads only regular files, as a
  resume does, without blocking on a named pipe. A link or another kind of file at `state.json` or `definition.json`
  makes the run `faulty`, and one at `heartbeat`, a followed file or another file of a step reads as missing. A file
  name made from a role that holds `/` or `..` reads as missing too. No message quotes the text of a file a link names
  (0143)
* `npx agentrite log --message` takes a subject that opens with the unit's own prefix, as `feature-0140 Record ...`,
  and commits it with the prefix once. A subject that opens with another unit's prefix, or with the unit's digits under
  another kind, or that holds nothing or a prefix again after the unit's own, is refused with exit status 2, and
  nothing is written or committed (0144)
* At each start of the sandbox with `"modelServer": true`, the entrypoint tries a connection to the local model
  server, for at most 3 seconds. When it fails it logs a warning that names the address and port, the subnet of the
  sandbox's network and the entry of `SANDBOX.md` that covers it, and tells a connection that timed out, as a host's
  firewall that drops gives, from one refused, as a server that is not running gives. The start goes on either way.
  `SANDBOX.md` says where it describes the local model server that a host whose firewall denies incoming traffic must
  admit the sandbox's Docker networks to the server's port, which ranges Docker gives those networks, how to read a
  project's subnet, and that a rule covering the host's own LAN opens the server to the LAN. `SETUP.md` points there
  from `modelServer` (0138)
* Not in the package: this repository's own definition of the orchestrator, which reviews each round with two
  reviewers at once, in OpenCode and Junie, and merges their reviews (0137); Antigravity CLI among this repository's
  harnesses (0139); and the line `parallelizable: false` in this repository's extra roles (0131)

### Worth knowing when you update

* The first start of the sandbox after the update builds the image again, as after every update of the kit
* With `"modelServer": true`, a start whose check of the server fails takes up to 3 seconds longer and logs the
  warning, also when the server is simply not started yet. Nothing is refused
* A harness's standard error is no longer a terminal in a step of the orchestrator. A harness that colours or shapes
  what it prints there by whether it is a terminal now prints it as it does to a pipe. Only Junie was seen to change
  its output by it, and Codex and Antigravity CLI were not tried
* A terminal that does not know OSC 7501 shows nothing of the reports. Running the orchestrator with its output on a
  pipe or a file writes none. In the Herdr desktop app the status was seen to show while the run works and to leave
  the agents tab when the orchestrator ends, so `done`, `blocked` and `error` do not stay in the pane: a run that
  ended is seen in `npx agentrite runs`. The reports were not tried in any other terminal
* A script that took exit status 1 of `npx agentrite runs` as a sign of a faulty run now finds the state `faulty` in
  the listing, and exit status 0
* The `state.json` of a run made by this release holds `steps`, which 9.0.0 does not take as of the form. Going back
  to 9.0.0 after a run, its `runs` refuses the listing and its resume refuses such a run
* A `log --message` subject that opened with another unit's prefix was committed before and is refused now

## 9.0.0

### What changed

* The kit moves to OpenCode 2 and drops OpenCode 1. The sandbox installs OpenCode from `@opencode/cli`, at the
  version the project's `sandbox/compose.project.yml` gives, else the host's, else the latest. It refuses a start
  whose chosen version is below 2, naming the version, where it came from and what to do. Every start of OpenCode
  the kit makes, on the host and in the sandbox, passes `--standalone`. An effort reaches OpenCode as part of the
  model, `<model>#<level>`, since OpenCode 2 has no `--variant`, and a `--model` that already names a variant is
  refused together with `--effort`. An interactive start gives the role and the model through
  `OPENCODE_CONFIG_CONTENT`, keeping what that variable already holds, and refuses a value that is no JSON object. It
  no longer passes the prompt: the kit prints it, says to give it as the first message, and waits for Enter before
  OpenCode starts, since OpenCode 2 sends a `--prompt` before it has read the agents. The readings of a headless run
  follow OpenCode 2: the tool `shell`, the `path` of a tool of files, its refusal text and its `error` events. The
  bell is a plugin of OpenCode 2 and rings when a turn ends, when it fails and when OpenCode asks for a permission.
  The sandbox's configuration of OpenCode turns updating off with `"update": "disable"`, and the image holds Debian's
  `ripgrep`, so OpenCode's `grep` tool needs no download (0123)
* Two more harnesses, each optional and changing nothing for a project that does not name it, but for the names of
  their own agents:
    * JetBrains' Junie CLI, `junie`. The image installs it with the vendor's installer, at the build that
      `JUNIE_VERSION` in `sandbox/compose.project.yml` gives, else the host's, else the latest. Wrappers in
      `.junie/agents/`, and `init` writes `.junie/AGENTS.md`, which points Junie to the process and the standards.
      Its token is read from `agentrite/junie-token` under `$XDG_CONFIG_HOME` or `~/.config` and given to every
      sandbox run as `JUNIE_API_KEY`. A start refuses a token file that others can read. The sandbox admits
      `ingrazzio-cloud-prod.labs.jb.gg`, and every run the kit starts passes `--share-anonymous-statistics=false`.
      Junie has no bell (0129)
    * Google's Antigravity CLI, `agy`. The image holds the latest release when it is built, checked against the
      vendor's SHA-512, and no project or host version chooses it. Wrappers in `.agents/agents/`, and `init` writes
      `.agents/AGENTS.md`, which imports the process and the standards. It is logged in inside the sandbox by pasting
      the code its login prints, and keeps the login in its log directory. The sandbox admits its four Google hosts,
      and with `"bell": true` it rings the bell (0130)
* `npx agentrite complete <unit>` sets a unit to `implemented` on its branch when the record shows that the last
  review saw the work as it stands and lists no blocking finding still open, that the human decided every proposed
  decline, and that the plan is ticked. It commits `record.md` alone and needs no terminal. The rule for
  `implemented` in `process.md` is that rule: a finding the implementer accepted and fixed needs no decision of the
  human. The reviewer's entry, a proposed decline and the human's decision on one now have fixed forms, every review
  after the first of a run accounts for every finding of the review before it, and a label is never used twice in a
  run (0117). Whether the work changed since the review is read from the commits since the one that added the
  review's entry, so a clean rebase on the default branch needs no new review, and any merge commit after the review
  is refused (0120)
* `npx agentrite log <unit>` writes an entry of `## Log`, with its instant, its author, its role and the variant's
  phrase, and commits it alone with `--message` or leaves it with `--no-commit`. `process.md` has every entry of
  `## Log` written with it, and `log`, `approve`, `cancel` and `complete` take one lock per working tree, waiting at
  most 60 seconds. A definition of the orchestrator may hold a group, `{ "parallel": { "steps": [...] } }`, whose
  steps run at the same time in the run's working tree. Every step of a group has a role whose role file says
  `parallelizable: true`, a new optional line of a role's front matter that only the reviewer holds as `true`. A
  group that changed the working tree gives a framed warning, which stops nothing and is kept in `warnings` of
  `state.json` (0127)
* A new role, the review-merger, merges the reviews of several reviewers of a round into one review, so that a round
  can run reviewers on different models. A reviewer step directly before it is told that its review is merged. `init`
  writes it to `roles`, and no command requires it there. Every review file saved under `.reviews` by any role now
  opens with front matter, `harness`, `model`, `variant`, `commit` and `kind` among it, and is named
  `<prefix>-<instant>-<model>.md`. A step of the orchestrator continues the session of the step of the same role,
  harness and model, where it was the same role and harness (0125)
* `npx agentrite wrap [--check] [<file>...]` breaks the lines of Markdown prose that are longer than `wrapWidth`, a
  new optional key of `agentrite.json`, at least 100 and 120 when absent, which `config` and `init` write. It never
  joins lines and leaves code, tables, headings, HTML and every line it cannot read as prose as they are. `init` and
  `refresh` write a `pre-commit` hook that refuses a commit while a staged Markdown file would be changed by `wrap`,
  but not in a sandbox-only project or in the sandbox. `process.md` says to run `wrap` before a commit rather than
  wrap by hand. `log`, `approve`, `cancel` and `complete` wrap their entries the same way, at `wrapWidth` (0134)
* `npx agentrite run` and a step of the orchestrator's definition take an effort, `--effort <level>` and `effort`,
  given to the harness in its own form, and only with a model. The default definition gives the planner and the
  implementer `medium` and the reviewer `high` (0112), and its reviewer runs on `openai/gpt-6.2-sol` (0114)
* A step whose harness ends it with an error of its own, exits with a status other than 0 or is ended by a signal,
  stops the run without being asked again. The end report gives the harness's error, which the run's directory keeps
  as `<number>-<role>.error.txt`, and the command that resumes the run. `state.json` keeps its first line as `error`,
  which `npx agentrite runs` shows (0110)
* `./sandbox.sh` cuts no branch for a unit that is `draft` or `implemented` on the default branch, and says why and
  what to do. The orchestrator's refusal of a `draft` unit says how to bring in an approval that the branch of the run
  does not hold (0116)
* The sandbox image is built on Debian 13, `node:26-trixie`, whose OpenSSL 3.5 lets curl negotiate the post-quantum
  hybrid key exchange `X25519MLKEM768` with a server that offers it. git's HTTPS stays classical (0128)
* The agent's command, and a command run with `--connect`, get the `PATH` that the project's `sandbox/Dockerfile`
  sets, where the entrypoint used to replace it. The entrypoint still runs its own commands with a fixed `PATH` (0109)
* `process.md` says that `<unit-directory>` under `.reviews` is the name of the unit's directory without `changes/`,
  that an entry's timestamp is the output of `date -u` when it is written, and that an agent sets no date of a
  commit (0108)
* The planned tests get a commit point of their own, before the code they cover, where they may fail. A planned test
  written late is a note of the review and not a finding, a test found needed during the work is welcome, and a
  regression test is judged by a run that shows it failing without the fix (0118). An item of "Beyond the request"
  keeps its number: a taken item leaves a line naming the requirement it became (0119)
* `process.md`, the standards, the role files and the templates are trimmed, keeping every rule, its conditions and
  its strength (0121). The standards add that an instruction file says each thing once, in the fewest words that keep
  its meaning, and that shortening a rule keeps what it applies to, its conditions and its strength (0122)
* `WORKFLOWS.md`, a new document in the package, describes the ways of using the kit, what each sets up and runs, and
  how they combine (0126)
* The package's homepage is `https://agentrite.dev`, and its npm keywords are new
* Not in the package: step 8 of `RELEASING.md` creates the advisories at the release, from findings the security
  reviewer writes with the fields of GitHub's form (0107); a test expects the new homepage (0111); this repository's
  sandbox holds Codex (0113); `ANOMALIES.md` counts the anomalies seen of harnesses and models (0115); `AGENTS.md`
  says that a command given to `./sandbox.sh` here runs the installed kit as `npm run kit --` (0124); and this
  repository's Claude Code sessions compact at 300k tokens (0132)

### Worth knowing when you update

* This is a major release: a project that names `opencode` needs OpenCode 2. Until the host has it, every start of
  the sandbox is refused, unless `sandbox/compose.project.yml` gives a version of 2. `@opencode/cli` and
  `opencode-ai` both install `opencode`, so the host holds one of them. A version of 1 that
  `sandbox/compose.project.yml` gives is refused as well. A project that wants to stay on OpenCode 1 stays on 8.5.0
* On the host the kit does not check the version of OpenCode, and what OpenCode 1 does with `--standalone` and with
  an effort in the model was not tested
* Whether a login made under OpenCode 1 holds under OpenCode 2 was not tested: log in again where it does not.
  OpenCode 2 converts the sessions of OpenCode 1 by itself. Going back to 8.5.0 after OpenCode 2 has run in a
  project's sandbox is not supported
* An interactive start of OpenCode prints the prompt and waits for Enter. Give the prompt as the first message once
  OpenCode is open. An interactive session of OpenCode that the kit resumes keeps the role, model and effort it was
  saved with, whatever the start gives
* The host's local model providers are still read in OpenCode 1's shape, `provider` with `options.baseURL`. A host
  file moved to OpenCode 2's shape gives the sandbox no local provider
* The first start of the sandbox after the update builds the image again, now on Debian 13. A project's
  `sandbox/Dockerfile` that installs a package Debian 13 lacks, as `openjdk-17-jdk-headless`, fails to build with
  apt's error, and names another, as `openjdk-21-jdk-headless` or `openjdk-25-jdk-headless`. With
  `PLAYWRIGHT_VERSION`, a Playwright older than its support of Debian 13 may fail to install its system libraries:
  1.59.1 was tested and builds. Committed screenshots of Playwright tests may differ by pixels, since fonts and
  libraries come from Debian 13
* An `ENV PATH` in the project's `sandbox/Dockerfile` now reaches the agent's commands, so a project that set one
  without effect now gets it
* `npx agentrite refresh` writes the `pre-commit` hook. From then on, a commit that stages a Markdown file with a line
  of prose over 120 characters, or over `wrapWidth`, is refused until `npx agentrite wrap` has wrapped it and it is
  staged again. A file that was committed with longer lines is refused at the first commit that touches it. A
  project that does not want the hook puts a file of its own at its path. `agentrite.json` needs no change
* The names of the new harnesses' own agents, `junie-cli-docs`, `research`, `browser` and `self`, are refused as the
  name of a role in every project, whatever harnesses it names. A project with a role of one of those names renames
  it
* A role file of the project's own whose front matter holds `parallelizable` with a value other than `true` or
  `false` is refused
* A project whose `agentrite.json` lacks the review-merger adds it to `roles` if it wants to merge reviews, as
  "Updating a project to a newer kit" of `SETUP.md` gives, and runs `npx agentrite refresh`. Nothing requires it
* For a unit in progress at the update: `npx agentrite complete` refuses a last review written in the old words, and
  a delta review of the commit checked out, in the new form, lets it go on. A proposed decline written in the old
  words is not seen by the command, so check those before running it. A run of the orchestrator stopped before the
  update and resumed after it starts new sessions for its steps
* A project that uses the default definition of the orchestrator now runs its steps with an effort, `high` for the
  reviewer on `openai/gpt-6.2-sol`, and its reviews are saved under the new names, with front matter. Reviews saved
  before are not renamed
* `./sandbox.sh <unit>` now refuses a unit that is `draft` or `implemented` on the default branch, where it cut a
  branch before. Approve the unit first, or work on a draft with `--in-place` or `--workdir`

## 8.5.0

### What changed

* Security fix: `agentrite.json` has a new required key, `modelServer`, `true` or `false`. The sandbox's firewall
  admits the port of the local model server on the host only with `"modelServer": true`; with `false` nothing of the
  host is reachable from the container, and the entrypoint logs that the server is not admitted. `config` and `init`
  write `false`. Every start of the sandbox but `--connect` judges the key beside `bell` and `harnesses`, after
  `bell` and before `harnesses`, and is read at each start, with no rebuild. A `sandbox/compose.project.yml` that
  sets `MODEL_SERVER_ADMITTED` is refused. `SANDBOX.md` says that an admitted container reaches the server's whole
  API, and its entry on a model server that cannot be reached now names a missing `"modelServer": true` first, and
  gives the `ufw` rule for the networks Compose makes, `172.16.0.0/12` (0104)
* Security fix: the kit's commands on the host treat what a unit run brings back as written by an adversary.
  `agentrite orchestrate` refuses, with status 1, a `.orchestrator`, `.orchestrator/.gitignore` or
  `.orchestrator/<unit-directory>` that is a symbolic link or not what it makes there; creates every file of a run
  anew, removing what stands at its name and never what a link names; and stops a step, as its time limit does, when
  the run's directory no longer resolves to its place. It keeps a record of each run outside `.orchestrator`, in
  `<state>/agentrite/.orchestrator-runs/` with `<state>` from `XDG_STATE_HOME` or `~/.local/state`, holding the
  digests of the run's `definition.json` and `state.json`, and a resume takes only a run whose files match its
  record. A resume also checks the definition's roles and harnesses against the project's and refuses a session id
  not of the form `^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$`; such an id given during a run is not passed to a later step.
  `agentrite run` gives the harness the model as `--model=<model>`. When it lands a unit run, `./sandbox.sh` compares
  the clone's files with the branch by their bytes, running no filter of git, and still lists a change of the
  executable bit unless `core.fileMode` is `false` (0103)
* With `"modelServer": true` and `opencode` among `harnesses`, each start but `--connect` reads the host's
  `~/.config/opencode/opencode.json` or `opencode.jsonc` and gives OpenCode in the sandbox the local providers of it,
  those whose `options.baseURL` is an `http` URL on `localhost`, `127.0.0.1` or `[::1]` at port `11434`, with the
  host replaced by `host.docker.internal`. Of a provider only `npm`, `name`, `options.baseURL` and `models` cross,
  and of each model only `name`, `limit`, `options` and `variants`; API keys, headers and every other key of the file
  stay on the host. The providers are in the kit's `/etc/opencode/opencode.json`, which the agent cannot write, and a
  start prints a line naming the providers it gave. A file that cannot be read, is not a JSON object, sits beside
  the other name, or has a local provider whose `models` or a model of it is not an object refuses the start (0106)
* Not in the package: the security reviewer of this repository forbids a proof of concept against the network
  controls, names its findings files by commit and instant, names the scope of a limited audit, reads a list of
  accepted risks, and gains `setup-security-audit.sh` and `finish-security-audit.sh` (0101); how a security fix is
  specified, kept unpushed and released, with the step of the advisories in `RELEASING.md` (0102); and the rule in
  `CONTRIBUTING.md` that a unit adding a required key adds it to the root's `agentrite.json` (0105)

### Worth knowing when you update

* The first start of the sandbox after the update builds the image again, as after every update of the kit
* Every command that reads `agentrite.json` refuses a file without `modelServer`, and every start of the sandbox but
  `--connect` is refused, until the project adds the key, after `bell`, as `SETUP.md` gives it:

  ```json
    "modelServer": false,
  ```

* A project that uses a local model server through the sandbox sets `"modelServer": true`. Until then the container
  reaches nothing of the host, and a harness's request to the server hangs with no error. On a Linux host whose
  firewall denies incoming traffic by default, the port also needs allowing to the networks Compose makes, as "When
  something goes wrong" of `SANDBOX.md` says
* With `"modelServer": true` and `opencode` among `harnesses`, a start is refused for a host OpenCode file at fault,
  as above, or for both `opencode.json` and `opencode.jsonc` in `~/.config/opencode/`. A model's `options` and
  `variants` cross whole, so a secret written there is readable by the agent. OpenCode reading the written
  configuration in a running sandbox, and a request through it to a local model server, were not tested
* A run of `agentrite orchestrate` that stopped before the update has no record and is not resumed; start it anew
  with `npx agentrite orchestrate <unit>`. Neither is a run whose project root moved, nor one made in a unit run once
  the project's home volume is removed. The records are never removed by the kit, and
  `rm -rf ~/.local/state/agentrite/.orchestrator-runs` removes them when no run is to be resumed
* A project whose files git converts on checkout, as Git LFS or an end-of-line attribute does, finds a landed unit
  run's clone kept, listing files the agent did not change. Make sure nothing else is listed and remove the clone
  with `rm -rf <clone>`
* A run of a real harness with `--model=<model>`, and the landing of a clone on macOS with its bash 3.2, were not
  tested

## 8.4.0

### What changed

* Codex is a third harness, named `codex`. A project can name it in `harnesses`, in `init` and in a step of the
  orchestrator. Its role wrappers are Codex custom agents, `.codex/agents/<role>.toml`, which `refresh` writes and
  keeps a pinned `model` key in. Since Codex cannot start a session as a custom agent, `agentrite run` and the
  orchestrator tell a run of Codex its role in its prompt, and a model pinned in a Codex wrapper holds only for a
  subagent Codex spawns. The kit's instructions reach Codex through `developer_instructions` in
  `.codex/config.toml`, which `init` writes when it is missing and `init` and `refresh` otherwise only check, with a
  notice for what it lacks. Codex loads that file and the wrappers only in a project the developer marked trusted in
  their own Codex configuration, and the project's `developer_instructions` replaces the developer's own. A headless
  run reads Codex's JSONL, resumes a session with `codex exec resume`, and is started with
  `--dangerously-bypass-approvals-and-sandbox` under `--skip-permissions`. `--follow` shows Codex's messages and no
  tool calls, and a step of Codex never reports a refused permission, since Codex prints neither. A role named
  `default`, `worker` or `explorer` is refused in every project, as those are Codex's own agents. In the sandbox, the
  image installs `@openai/codex`, whose version a project can hold with the build argument `CODEX_VERSION`; Codex
  trusts `/work` in every run, its update check is off where neither the project nor the home can turn it on, the
  whole of `~/.codex` is kept in the project's log directory on the host, its login among it, so a session resumes in
  a later container, the allowlist admits `api.openai.com`, `chatgpt.com` and `auth.openai.com` for it, and with
  `"bell": true` it rings the bell when a turn ends. `SANDBOX.md` says how to log in to Codex in the sandbox (0100)
* `npx agentrite cancel <unit> --reason <text> [--by <unit>]` cancels a unit from `draft`, `approved` or
  `in-progress` on the branch checked out: it sets `status` to `cancelled`, adds the human's entry with the reason
  and, with `--by`, the unit that did the work or made it moot, and commits `record.md` alone. It touches no other
  branch. `process.md` changes with it: a unit is cancelled on the branch the developer is on, the unit's branch, the
  default branch or both, and the developer merges or deletes the unit's branch with git. The rule that a unit with
  a branch is cancelled on the default branch with its documents copied from the branch, and its branch not merged,
  is gone. `process.md` says an agent runs `cancel` only on the human's decision and request (0099)
* The sandbox holds only the harnesses the project's `agentrite.json` names under `harnesses`: the image installs
  those alone, the egress allowlist admits only their hosts besides the kit's and the project's, and a run gets only
  their log directories, mounts and bell. A change of `harnesses` builds the image again at the next start, which
  says which harnesses the image holds and which the file names. Every start but `--connect` now reads and judges
  `harnesses` beside `bell`, and refuses a file without a valid one. The image records its harnesses in one label,
  `com.ritenoar.agentrite.harnesses`, in place of a label per harness. The firewall's self-check probes the npm
  registry rather than `api.anthropic.com`. A project's `sandbox/compose.project.yml` that sets `KIT_ALLOWLIST`, or
  the build arguments `HARNESS_PACKAGES`, `HARNESS_RECORD` or `HARNESS_DIRECTORIES`, is refused. The variables that
  keep the harnesses from updating themselves are given to every run and stand above what a project's file sets. What
  the sandbox knows of each harness is in that harness's module, and the files it mounts for one are under
  `container/harnesses/<name>/` (0097)
* `standards.md` says that the rule against `Co-Authored-By` holds in any case, for the `Co-authored-by` that Codex
  adds too, which the sandbox's check of a commit message already refused (0100)
* `README.md` opens with the kit's logo, names the memory, the units under `changes/`, and the orchestrator among the
  parts of the kit, and lists the harnesses the kit runs with the name `init` takes for each
* Not in the package: a security reviewer, a role of this repository's own that reviews a unit's diff, or audits the
  code base, for security in the sandbox, and keeps its findings out of everything committed (0086)

### Worth knowing when you update

* The first start of the sandbox after the update builds the image again, as after every update of the kit
* The image now holds only the harnesses `harnesses` names. A project that names one harness and ran another in the
  sandbox finds that harness's command missing there, and its hosts no longer admitted: a project that names only
  `claude` no longer admits `models.opencode.ai`, `auth.openai.com` or `chatgpt.com`. Name the harness in
  `agentrite.json`, or a host the project needs for itself in its `ALLOWLIST`
* A project's `sandbox/compose.project.yml` that sets `KIT_ALLOWLIST` or one of the build arguments `HARNESS_PACKAGES`,
  `HARNESS_RECORD` and `HARNESS_DIRECTORIES` stops the sandbox from starting. Move the project's own hosts to
  `ALLOWLIST` and remove the setting. A file that gives `CLAUDE_CODE_VERSION` or `OPENCODE_VERSION` keeps working,
  and the version of a harness the project does not name is ignored
* Anything of the project's own that reads the image's labels `com.ritenoar.agentrite.claude-code-version` or
  `com.ritenoar.agentrite.opencode-version` reads `com.ritenoar.agentrite.harnesses` instead
* A project that adds `codex` to `harnesses` runs `npx agentrite refresh`, which writes the Codex wrappers, and
  `npx agentrite init`, which writes a missing `.codex/config.toml`. On the host, Codex reads that file and the
  wrappers only once the developer trusts the project in Codex, and the project's `developer_instructions` then
  replace any the developer's own Codex configuration sets
* Codex was tested with version 0.167.0 and a ChatGPT login: a turn, a session resumed in a new container, two
  orchestrator steps with `--follow`, commits through the hook, and the bell. A login with an API key was not tested;
  that `api.openai.com` is reached through the proxy was seen only by the 401 it gave a turn without a login. The
  proxy refuses `ab.chatgpt.com`, which Codex sends metrics to, and the hosts of `oaiusercontent.com` it downloads an
  account's remote plugins from; a turn needed neither. Codex prints `Reading additional input from stdin...` at the
  start of each headless step and goes on
* A project's own instructions or roles that state the old rule on cancelling a unit with a branch, on the default
  branch with its documents copied from the branch, are out of date with `process.md`

## 8.3.0

### What changed

* A project can use the sandbox without the change process, the roles or the orchestrator.
  `npx agentrite init --sandbox-only <harness>...` writes `agentrite.json` with `process` `false`, `sandbox` `true`
  and `orchestrator` `false`, and of the other files only `sandbox.sh`, `sandbox/compose.project.yml` and
  `.dockerignore`: no role wrappers, no `.agentrite/instructions.md`, `AGENTS.md`, `CLAUDE.md` or `opencode.json`, no
  `check-changes` script and no `commit-msg` hook. `refresh` writes `sandbox.sh` alone there. In such a project
  `./sandbox.sh <branch>` runs on a clone of the local branch of that name, or cuts it from the default branch when
  there is none, and reads nothing of `changes/`; `--variant` is refused, the clone mounts no `.reviews` or
  `.orchestrator`, and git in the container runs no `commit-msg` hook. `--sandbox-only` with `--no-sandbox` is
  refused. A project switches by editing `process` and running `refresh`, and `init` with no argument when it moves
  to the process. `SETUP.md`, `COMMANDS.md` and `SANDBOX.md` describe it (0095)
* `agentrite.json` has a new required key, `process`, written after `harnesses`: `true` for a project with the
  process, `false` for a sandbox-only one. A file without it, or with `process` and `sandbox` both `false`, is refused
  by every command that reads the whole file. The default file holds `"process": true` (0095)
* `npx agentrite orchestrate <unit> --resume` resumes the latest run of the unit on the variant of the checked-out
  branch, when it stopped for the human with status `3`. It reruns the step that stopped the run, in its round and its
  session, and goes on by the rerun's outcome, with the definition of the stopped run. `--prompt <text>` gives the
  rerun step the human's words, and is taken only with `--resume`. A resume is a run of its own whose `state.json`
  names the run it resumes under the new key `resumes`, which is `null` for a run that resumes none, and whose step
  files go on from that run's numbers. A resume that stops can be resumed in turn. It refuses a unit with no run,
  a latest run that has not ended or did not end with `3`, a run of another branch, a unit `implemented` or
  `cancelled`, and `--definition` (0089)
* A step whose harness exits 0 with a final response without a block marked `json`, or with none, is asked once
  more for its outcome in its own session, as a step of its own, and the run goes on by that answer. It shows in the
  step lines, the files of the run and the end report as an ask again. The request for the outcome in every step's
  prompt now also says that the final response is the step's last and that a command started in the background must
  have ended before it. The numbers of a run's step files leave room for an ask again after every step (0088)
* When the step that stopped a run had tool calls refused for lack of permission, the end report says how many and
  lists each with its tool and the label `--follow` gives it: for Claude Code from `permission_denials` of its
  `result` events, for OpenCode from the calls rejected with OpenCode's own error text. For a run without
  `--skip-permissions` it adds that a headless step had nobody to ask, the command that resumes the run with the
  option in the sandbox, and that on the host the harness's settings are to allow the calls. A tool that OpenCode's
  settings deny outright is not offered to the agent and is not reported (0090)
* With `--follow`, the orchestrator's own lines and its end report stand in frames of plain `=` rules, 80 characters
  wide, the opening one starting with `==== agentrite `, so that they stand out among the agent's messages. Without
  `--follow` the output is unchanged (0085)
* The sandbox keeps Claude Code's sessions as long as the host says: at each start but `--connect` the wrapper reads
  `cleanupPeriodDays` from the host's `~/.claude/settings.json`, from no other file, and gives the sandbox only that
  number, as managed settings that stand above the home volume's. A start is refused when that file cannot be read,
  is not a JSON object, or holds a `cleanupPeriodDays` that is not a whole number of 1 or more. `SANDBOX.md` describes
  it in place of the paragraph that said to set the key in the home volume (0092)
* `README.md` is a landing page: what the kit is, a diagram of its components, a quick start, how it works with a
  diagram of the workflow, and a map of the documents. Its reference moved, with its wording kept, into
  `COMMANDS.md`, which opens with a table of every command, `ORCHESTRATOR.md` and `SETUP.md`, which ship in the
  package; what it said of the sandbox is in `SANDBOX.md`. "Running a role" is merged into "agentrite run". The
  kit's messages, the `commit-msg` hook it writes and the `sandbox.sh` shim now name the document a section is in
  (0094)
* What the kit's code knows of each harness is in one module per harness, `scripts/harnesses/claude.mjs` and
  `scripts/harnesses/opencode.mjs`, each implementing one contract that `scripts/agentrite-harness.mjs` defines.
  No command behaves differently (0091)
* "When something goes wrong" of `SANDBOX.md` says that an image pasted into Claude Code in the sandbox with Ctrl+V
  pastes nothing, and to save the image where the container sees it and name its path instead
* Not in the package: the tests of the `commit-msg` hook now pass in the sandbox as on the host (0093); this
  repository no longer checks its own `agentrite.json` against the installed release's default file (0096)

### Worth knowing when you update

* A project whose `agentrite.json` lacks `process` adds it before any command that reads the file runs again: until
  then every such command refuses the file. A start of the sandbox that cuts no branch judges `bell` alone and is not
  refused for it. The line, after `harnesses`:

  ```json
    "process": true,
  ```

* Run `npx agentrite refresh` and commit what it changes. It rewrites `sandbox.sh` and the `commit-msg` hook with the
  kit's mark, in each of which one comment line now names `COMMANDS.md` or `SETUP.md` in place of `README.md`. The
  role wrappers and `.agentrite/instructions.md` are as 8.2.0 wrote them. A `sandbox.sh` not yet refreshed still
  starts the sandbox as before
* The first start of the sandbox after the update builds its image again, which can take minutes, as after every
  update of the kit. The image now also holds the empty hooks directory of a sandbox-only project
* A developer whose host's `~/.claude/settings.json` holds `cleanupPeriodDays` now has it in the sandbox of every
  project, above a value set in the home volume's settings. A number smaller than the one the sandbox kept sessions
  by removes the older sessions at the next start, and removed sessions do not come back. A host file that is not
  valid JSON, or a `cleanupPeriodDays` that is not a whole number of 1 or more, refuses every start but `--connect`
  until it is corrected. The wrapper keeps `claude-cleanup-period-<n>.json` in the project's log directory on the
  host, as "Where things are kept on the host" of `SANDBOX.md` says
* A run of the orchestrator can take one step more than before for a step that gave no outcome, with its time and
  cost. A run made before the update of a definition that can reach 51 to 100 steps, or 501 to 1000, numbered its
  files narrower than now, and `npx agentrite runs` finds no followed file for it. The kit's default definition
  reaches 7 steps and is not affected
* A link of a project's own to a section of `node_modules/agentrite/README.md` that moved now lands at the top of
  the README. The sections are in `COMMANDS.md`, `ORCHESTRATOR.md` and `SETUP.md`
* Not tested: the ask again, the resume and the report of refused calls against real Claude Code or OpenCode
  sessions, which the suite stands in for with fake harnesses; a resume through `./sandbox.sh`; a sandbox-only
  project run in a real container. The reading of refused calls was built on what Claude Code 2.1.316 and OpenCode
  1.19.3 printed, and a later OpenCode that changes its error text has its refused calls no longer reported

## 8.2.0

### What changed

* `until` of a repeat in an orchestrator definition takes a second value, `"no-findings"`, which ends the repeat only
  when the outcome of the last step of a round has no finding, blocking or not, so that the rounds are used to fix
  non-blocking findings too. When a blocking finding is still open after the last round, the repeat ran out and the
  run stops with status `3`, as with `"no-blocking-findings"`. When only non-blocking findings are open after the last
  round, the run goes on with the item after the repeat, and the end report lists them under
  `Non-blocking findings still open after step <number>:`, after the lines of the last step and before
  `After the run:`. A definition whose `until` holds any other value is refused, and the message names both values.
  `"no-blocking-findings"` behaves as before. "The definition" and "How a run ends" of the README describe both (0087)
* The kit's default definition, `orchestrator.json`, now runs its rounds of the implementer and the review
  `until` `"no-findings"`, and is otherwise unchanged (0087)
* Not in the package: a test of this repository's suite that started variant runs in Docker now waits until Docker
  lists a run's container before it reads which containers run, so that it no longer fails now and then on a loaded
  host (0084)

### Worth knowing when you update

* A project whose `orchestrator` in `agentrite.json` names the kit's default,
  `node_modules/agentrite/orchestrator.json`, gets the new `until` without asking for it. A review with only
  non-blocking findings no longer ends the repeat, so a run can take up to all three rounds of the implementer and the
  review where it took one before, with the time and the cost of those steps. A third review with only non-blocking
  findings ends the repeat without stopping the run, which exits `0` when it runs to its end, and those findings are
  listed in the end report rather than taken up by the run. A project that wants the earlier behavior copies the
  default, sets `until` to `"no-blocking-findings"` and names the copy in `orchestrator`. A definition of the
  project's own is not changed
* The new `until` was checked by the suite, with fake steps and with the fake harness of the command's tests. A whole
  run of the default definition on real harnesses with it was not checked
* The first start of the sandbox after the update builds its image again, which can take minutes, as after every
  update of the kit
* No edit to `agentrite.json` is needed, and no `refresh`

## 8.1.0

### What changed

* A unit can be cancelled. `cancelled` is a fifth status and, with `implemented`, one of the two end statuses. Only
  the human cancels a unit, from `draft`, `approved` or `in-progress`, never one that is `implemented`, and the log
  entry that cancels it gives the reason and names the unit that did the work or made it moot, when there is one. A
  cancelled unit is frozen as an implemented one is, and its idea is taken up again by a new unit that names it in
  `supersedes`. A unit with a branch is cancelled on the default branch with its documents only, and its branch is
  not merged. `process.md` and the record template say so, and the reviewer no longer ties the freeze to
  `implemented` alone (0074)
* The change check rejects a change to the `spec.md` or `plan.md` of a unit `cancelled` on the merge base, and its
  deletion, as for an implemented one. A cancelled unit may keep unticked tasks in its plan (0074)
* `./sandbox.sh` refuses to cut a branch for a unit given by its number that is `cancelled` on the default branch,
  and exits `1`. A cancelled unit whose branch exists is started as before (0074)
* The new command `npx agentrite units [<number>] [--open | --status <status>] [--kind <kind>] [--limit <count>]
  [--json]` lists the units in `changes/` of the working tree, the newest first, one line each with its number,
  status, kind and title, or as one JSON document. It lists at most 50 by default, and `--limit 0` lists all. It
  needs no `agentrite.json`, and refuses a record without `status`, `kind` or a `#` heading. `process.md` tells agents
  to run it rather than read the records (0077)
* The new command `npx agentrite approve <unit>` approves a `draft` unit: it sets `status` to `approved`, adds the
  human's entry to `## Log`, and commits `record.md` alone on the default branch, as `<prefix>-<number> Approve the
  spec`, or `Approve the record` for a task. It refuses off the default branch, for a status other than `draft`, for
  a feature or bug without `spec.md`, and while a file of the unit differs from what is committed. A commit that
  fails leaves the record and the index as they were. `process.md` says an agent runs it only on the human's word
  (0082)
* The new command `npx agentrite runs [<number>] [--limit <count>] [--json]` lists the runs of the orchestrator under
  `.orchestrator/`, the latest first, each as `running`, `stale` or `ended`, with the step a running or stale run is
  at, or the line of its end. With `--json` it also gives each run's branch, heartbeat and the path of its step's
  followed output. A project with no `.orchestrator/` prints `no runs` and exits `0` (0081)
* `npx agentrite orchestrate` takes `--follow`, which prints each step's text messages in full and its tool calls as
  one dimmed line each, with their time in UTC, while the step runs, in Claude Code and OpenCode alike. Without it a
  run prints what it printed before (0075)
* Every step of a run, with `--follow` or without it, has its messages and tool calls kept as JSON Lines in
  `<number>-<role>.followed.jsonl` of the run's directory, added to as the step runs and left after it (0080)
* A run's directory holds `heartbeat`, an instant in UTC that the command rewrites every 10 seconds while the run
  lasts. A run without an end whose heartbeat is over 60 seconds old is stale. Every other file of the directory is
  now written whole, under a name that opens with `.` until it takes its own (0079)
* A run records its branch as `branch` in `state.json`. A run on a variant's branch has its directory named
  `<instant>--<variant>`, so two variants started in the same second each run, and a variant not of the form
  `--variant` takes is refused before anything is written (0081)
* An outcome of a step holds a new required key, `afterwards`: what the human does, checks or decides after the run,
  which the run goes on without. `questions` now holds only what the run cannot go on without. The request the
  command adds to every step says which belongs where, and that both together are the step's `**Needed from you**`
  list. The end report lists the `afterwards` of every step that ran, grouped by step, under `After the run:` (0076)
* A `done` outcome whose `questions` is not empty now stops the run, with status `3`, where it went on (0076)
* `agentrite init` and `refresh` write a `commit-msg` hook into the hooks directory git uses for the project,
  `core.hooksPath` honored. It refuses a commit message with a `Co-Authored-By` or `Claude-Session` trailer, by the
  new checker `node_modules/agentrite/container/check-commit-message.mjs`, and refuses the commit too when it cannot
  find the checker under the work tree's `node_modules` or `node` on git's `PATH`. `refresh` rewrites a hook that
  carries the kit's mark and leaves any other file there as it is, with a notice that says how to call the checker
  from it. "Git hooks" of the README describes it (0078)
* In the sandbox, git runs the image's `commit-msg` hook, which applies the same check in every run mode, a unit
  run's clone before its install included (0078)
* `./sandbox.sh` builds the image again when it was built from another release of the kit, or records none, and says
  so before it builds. It refuses to start when it cannot read the installed kit's version (0078)
* A unit run whose clone is new installs its dependencies with `npm ci` in the container, as the agent and after the
  firewall, when the clone holds a `package-lock.json`, before the command or the shell starts. What npm prints goes
  to standard error. An install that fails starts no command, and the wrapper exits with npm's status. A resumed
  clone, `--in-place`, `--workdir` and `--connect` do not install. The examples no longer start with `npm ci` (0083)
* Not in the package: this repository moved to 8.0.0 (0072), and step 6 of its release instructions settles the
  release's own instructions before `refresh`, so that a release that adds a required key no longer stops there
  (0073)

### Worth knowing when you update

* The first start of the sandbox after the update builds its image again, which can take minutes, and every start
  after an update of the kit will
* Run `refresh`, which writes the `commit-msg` hook, and commit anything else it wrote:

  ```sh
  npx agentrite refresh
  ```

  The hook is not committed, since it lives under `.git`, so every clone and every developer runs `refresh` once to
  have it, as "On a fresh clone" of the README says. A project with a `commit-msg` hook of its own, or a hook manager
  that owns the path, keeps it and gets a notice; it adds the line "Git hooks" gives to its own hook to have the check
* On the host, a commit whose message holds `Co-Authored-By` or `Claude-Session` is now refused, and so is every
  commit from a linked worktree without its own `node_modules`, or from a git client that does not have `node` on its
  `PATH`
* In the sandbox, git runs the image's hooks only. The hooks of a repository mounted with `--in-place` or `--workdir`,
  and those of a hooks directory that `npm ci` sets up in a unit run's clone, as a hook manager does, no longer run
  there. Run their checks as commands
* A unit run of a new clone now runs `npm ci`, and so the project's install scripts, before its command. A command
  that still starts with `npm ci` installs twice, and works. An install that fails now ends the run with npm's status
* A run of the orchestrator whose step gives `done` with questions now stops with status `3`. A step whose outcome
  lacks `afterwards`, as one that follows instructions of its own rather than the command's request, stops the run as
  an outcome not of the form
* A run on a branch whose name holds `--` now writes its directory as `<instant>--<variant>`, and one whose variant
  is not lowercase letters, digits and single hyphens is refused. Runs from before this release are listed by `runs`
  as they are
* Steps in Claude Code are now run with `--output-format stream-json --verbose`, with `--follow` and without it. The
  following of a step was checked against Claude Code 2.1.308 and OpenCode 1.19.3, by single headless calls of each
  and by the suite; a whole run of the default definition with `--follow` on real harnesses was not checked
* The change check now refuses a `record.md` whose `status:` line holds no value, which it read before as the first
  word of the next line. No test covers that case
* The hook was checked on a Linux host and in the sandbox. A host other than Linux, and a graphical git client, were
  not checked
* No edit to `agentrite.json` is needed

## 8.0.0

### What changed

* The new command `npx agentrite orchestrate <unit> [--definition <file>] [--skip-permissions]` takes an approved
  unit through its roles without the human starting each one. It runs the steps of a definition one at a time, each
  as `agentrite run --headless`, continues a step's session when the same role and harness run again in the run, and
  reads each step's outcome from a fenced `json` block in its final response, which the command asks every step for.
  It prints a line before and after each step and, at the end, every step that ran with its time, how the run ended,
  and the last step's summary, open blocking findings, questions and proposed declines. It exits `0` for a run that
  ran every step, `3` for one that stopped for the human, and `1` for a refusal, such as a unit that is not
  `approved`. "The orchestrator" of the README describes it (0065)
* A definition is a JSON file of steps, each a role, a harness and a model with an optional `prompt` and `stopWhen`,
  and of repeats, which run their steps for up to `times` rounds, `until` a round's last step has no blocking
  finding. The kit ships a default, `orchestrator.json`: the planner in Claude Code on Opus, then up to three rounds
  of the implementer in Claude Code on Sonnet and a review in OpenCode on GPT Sol. A run stops for a harness that
  fails, an outcome that is missing, doubled or malformed, an outcome of `needs-human` or `failed`, a proposed
  decline, a `stopWhen` that holds, and a repeat that ran out (0065)
* `agentrite.json` has a new required key, `orchestrator`: the path of the project's definition, or `false` for a
  project that does not use the orchestrator. `config` and `init` write the kit's default, and
  `init --no-orchestrator` writes `false` (0065)
* A run is kept in `.orchestrator/<unit-directory>/<run>/` of the project root, with its state, a copy of its
  definition, each step's outcome and the final response of a step without one. The command writes
  `.orchestrator/.gitignore` holding `*`, so the directory is ignored without a line in the project's `.gitignore`.
  Every unit run of `./sandbox.sh` mounts the host's `.orchestrator` at `/work/.orchestrator`, as it mounts
  `.reviews` (0065)
* A step of a definition may hold `timeoutMinutes`, a number greater than 0 and at most 1440. When a step's time runs
  out, the command sends `SIGTERM` to the step's process group, and `SIGKILL` 10 seconds later to what is left, and
  stops the run by a case of its own. Every step runs in a process group of its own, and the command passes
  `SIGINT`, `SIGTERM` and `SIGHUP` on to it, so Ctrl-C and a `kill` of the command end the harness too (0069)
* The request the command adds to every step says that a finding the step's prompt accepts is recorded as accepted
  by the orchestrator's definition, not by the human, and that a step sets no status later than `in-progress`. The
  default implementer's prompt says that the definition accepts the review findings it agrees with (0068)
* The reviewer commits its record entry, alone, as `<prefix> Record the review of <commit>`, on the branch it
  reviewed, where it left it uncommitted before. When `record.md` already holds an uncommitted change of another, it
  appends its entry, commits nothing and says so (0068)
* `./sandbox.sh` takes `--variant <name>` with a unit: a variant is a run of the unit on a branch of its own,
  `<unit's branch>--<name>`, cut from the unit's branch, in a container and clone of its own, which runs beside the
  unit's run and the other variants'. Its commits come back to the variant's branch alone. `--connect` takes
  `--variant` too, and a variant's branch may be given by its full name. A unit's number names the unit's branch
  alone, never a branch whose name holds `--` (0047)
* `process.md`, the reviewer and the implementer keep the reviews of the runs of a unit apart: a review of a variant
  is saved in a file whose name ends in `--<name>.md`, one of the unit's branch in a file whose name holds no `--`,
  and a role takes findings only from the files of its own run. An entry made on a variant's branch names the
  variant (0047)
* The README defines the exit statuses of every command of the kit in "Exit statuses": `0` success, `1` a refusal or
  a failure, `2` wrong arguments, with the usage, and `3` and up a command's own. Each command's section names its
  statuses (0066)
* `./sandbox.sh` exits `2` only for wrong arguments, and prints its forms with each such refusal. Every other
  refusal before the container starts exits `1`, where it exited `2`: an `agentrite.json` at fault, a unit that names
  no branch, a run already under way, a clone not brought back, Docker that cannot be reached, and the like. A
  failing Docker command before the start passes on Docker's status (0066)
* The change check refuses a second argument, prints its usage and exits `2` (0066)
* `process.md` says that the human may name item *n* of a spec's "Beyond the request" as `BTR<n>` (0070)
* Not in the package: this repository has a spec reviewer of its own, a role that reviews a draft spec before the
  human approves it (0067); its `AGENTS.md` holds its ways of working (0071)

### Worth knowing when you update

* Every command that reads `agentrite.json` refuses a file without `orchestrator`, and so does a start of
  `./sandbox.sh` that cuts a branch. Add this line after `standards`, with `false` for a project that does not use
  the orchestrator:

  ```json
    "orchestrator": "node_modules/agentrite/orchestrator.json",
  ```

* A script that told the refusals of `./sandbox.sh` apart by status `2` now gets `1` for every refusal but wrong
  arguments
* A unit run now makes an `.orchestrator` directory in the project root, empty until the orchestrator runs, and
  mounts it read-write into the container
* The reviewer now makes a commit of its own on the unit's branch. A project that committed the reviewer's entry
  with the implementer's next commit finds it committed already
* A branch whose name holds `--` is now a variant's: a unit's number no longer names it, and a role on it keeps its
  reviews apart by the variant's name
* The orchestrator was checked by hand on a Linux host and in the sandbox, with Claude Code 2.1.306 and OpenCode
  1.19.3, through a second round of the default definition and with a step that ran out of time. It was not checked
  on macOS, nor with other versions of the harnesses, whose headless JSON output it reads
* The reviewer's description changed, so its wrappers differ from what this release writes, and `agentrite run`,
  and so the orchestrator, refuses the reviewer until they are rewritten. Run `refresh` and commit what it wrote:

  ```sh
  npx agentrite refresh
  ```

* No rebuild of the sandbox image is needed: the files the image is built from did not change

## 7.3.0

### What changed

* `process.md` says that the entries of `## Log` and `## Amendments` of a `record.md` follow one another with no
  blank line between them, and that a new entry goes directly after the last entry of its section, above the blank
  line before the next heading (0064)
* The change check rejects an entry of `## Log` or `## Amendments` that the branch adds after a blank line separating
  it from an entry before it in the same section, and names the unit and the entry's first line. A blank line that
  already stood before an entry on the default branch is not rejected, also when the branch rewraps that entry or
  changes the record's line endings (0064)
* The `opencode.json` that `init` writes when nothing is at its path names OpenCode's schema,
  `"$schema": "https://opencode.ai/config.json"`, as its first key, before the `instructions` list. An existing
  `opencode.json` is amended as before, and gets no `$schema` (0063)
* Not in the package: the kit's own suite passes in a checkout whose path holds a space, and runs every test that
  uses a temporary directory from a path with a space (0061); this repository depends on AgentRite 7.2.0 (0062)

### Worth knowing when you update

* A branch that already adds an entry after a blank line to a `record.md` fails `npm run check-changes` once the
  project is on 7.3.0, with `<unit>: entry after a blank line: <first line of the entry>`. Remove the blank line
  before that entry and commit
* Changing the text of an entry that stands after a blank line on the default branch makes the check report that
  entry as well, and removing the blank line before it clears it
* The blank lines between entries that a project's records already hold on its default branch are left as they are
  and pass the check. The check was tested on this repository's records and in the kit's suite, and not on the
  records of another project
* An `opencode.json` that `init` writes now holds the key OpenCode would add itself. That OpenCode leaves the written
  file unchanged when it starts was not checked
* No `refresh` and no rebuild of the sandbox image are needed

## 7.2.0

### What changed

* `agentrite.json` has two more required keys: `standards`, the path of the standards file the project uses, and
  `roles`, an object from each of the four roles to the path of its file. A project uses the kit's files by naming
  their paths, and a file of its own by naming its path instead. A path must name a regular file in the project, and
  a file that lacks a key, lacks one of the four roles or names a path with no file is refused by every command that
  reads it, naming the key and what is wrong. `config` and `init` write both keys with the kit's paths (0054)
* A role's description is in the front matter of its file, in the kit's four role files as well, and no longer in
  the kit's code. A role file of the project's own opens with front matter of one key, `description`, on one line or
  in the folded form `>-`, and a file without it is refused. The kit's wrappers are byte for byte what 7.1.0 writes
  (0054)
* `init` and `refresh` write the wrappers from the role files `agentrite.json` names, and write a new file,
  `.agentrite/instructions.md`, which lists the files whose instructions hold in the project: the kit's
  `process.md`, the standards and each role's file. It is written from `agentrite.json`, committed with the
  wrappers, and not edited by hand (0054)
* `CLAUDE.md` and `opencode.json`, as `init` writes them, load the standards `agentrite.json` names. With standards
  of the project's own, `init` and `refresh` print a notice for a `CLAUDE.md` or an `opencode.json` that still loads
  the kit's `standards.md`, naming the line or entry to remove, and remove nothing (0054)
* The `AGENTS.md` that `init` writes calls the files `.agentrite/instructions.md` names required reading, and lists
  no role or standards file itself. `init` and `refresh` print a notice for an `AGENTS.md` that does not name
  `.agentrite/instructions.md` (0054)
* `process.md` and the kit's role files say the rules on text, documentation, commits, code and tests are in the
  project's standards, which `.agentrite/instructions.md` names, and a broken rule of the project's standards blocks
  `implemented`. The kit's reviewer reads the specifier's, planner's and implementer's files that the list names
  (0054)
* `agentrite roles` and `agentrite run` read `agentrite.json`, and refuse in a project that has none or whose file
  is not valid. `roles` lists the descriptions of the files the settings name (0054)
* A project can add roles of its own in `roles`, besides the four. An extra role runs just before or just after one
  of the four, within its stage, sets no status, and its findings do not block `implemented`. Its name is lowercase
  words joined by hyphens, and a name of an agent that Claude Code or OpenCode has of its own, such as `plan` or
  `explore`, is refused. `init` and `refresh` write its wrappers, `.agentrite/instructions.md` names it, and
  `agentrite run` takes it as a role. The kit does not run it at its moment: the human dispatches it (0056)
* `refresh` removes a wrapper of the kit's whose role `roles` no longer names, and prints `removed <path>`. A file of
  another body in the same directory, such as an agent of the project's own, is left (0056)
* `agentrite roles --json` gives each role's `path` beside its `name` and `description`, and `agentrite run` names
  the roles `agentrite.json` names when it is given one the file does not name (0056)
* The kit's reviewer also reads the file of each extra role that has an entry in the unit's `record.md`, and judges
  the work against it (0056)
* The sandbox no longer stops when a signal reaches it, as a resize of the host's terminal sends one. Before, Docker's
  init failed to pass the signal to the agent's command, printed
  `[FATAL tini (1)] Unexpected error when forwarding signal: 'Operation not permitted'` and exited (0057)
* The sandbox rings the terminal's bell when Claude Code needs the developer or stops, and when OpenCode's session
  goes idle or it asks for a permission. The bell reaches the host's terminal, and through it tmux. It needs nothing
  in the home volume or on the host, and is set by a new required key of `agentrite.json`, `bell`, `true` or `false`,
  which `config` and `init` write as `true`. Every start of the sandbox but `--connect` reads `bell`, and refuses a
  file that lacks it or holds anything else. A bell set in the home volume rings besides. `SANDBOX.md` has a section
  "The bell" (0058)
* A project can add software to the sandbox's image with a file `sandbox/Dockerfile`, built on the kit's image, which
  it names by the argument `AGENTRITE_IMAGE`. A start builds it when its content changed, was added or removed, and
  whenever the kit's image is built, and refuses an image whose entrypoint, command, user or working directory
  differs from the kit's. The kit's own image is kept beside it, under the project's image name followed by `-base`.
  `SANDBOX.md` has a section "Adding software to the sandbox", with an example that installs a JDK (0059)
* `standards.md` has a rule on messages to the human: a message that needs something of the human, a decision, an
  approval, an answer or an action, ends with a numbered list of it under the line `**Needed from you**`, and its
  prose asks nothing (0060)
* `standards.md` has a rule not to quote the human's messages in anything committed to the project
* The specifier writes the items of "Beyond the request" as a numbered list, and `templates/changes/spec.md` numbers
  them
* Not in the package: `npm run kit` runs the installed release's command in this repository, and a release's step 6
  carries out what "Worth knowing when you update" asks when it is exact (0055); unit 0004 is set `implemented`, its
  work being done by unit 0012 (0004)

### Worth knowing when you update

* **Every command that reads `agentrite.json`, and every start of the sandbox but `--connect`, refuses a file that
  lacks `bell`, `standards` or `roles`.** Add them before anything else runs, as the default file gives them, after
  the line of `sandbox`, which then ends with a comma. With `false` for a project that wants no bell:

  ```json
    "bell": true,
    "standards": "node_modules/agentrite/standards.md",
    "roles": {
      "specifier": "node_modules/agentrite/roles/specifier.md",
      "planner": "node_modules/agentrite/roles/planner.md",
      "implementer": "node_modules/agentrite/roles/implementer.md",
      "reviewer": "node_modules/agentrite/roles/reviewer.md"
    }
  ```

  Then run `npx agentrite refresh`, which writes `.agentrite/instructions.md`, and commit `agentrite.json` and the
  list with `package.json` and `package-lock.json` (0054, 0058)
* An `AGENTS.md` that an earlier `init` wrote lists the kit's `standards.md` and role files itself, and gets a notice
  on every `refresh` until it names `.agentrite/instructions.md`. No command changes it. Replace its sections
  Development Guidelines and Roles by those that `npx agentrite init` with no argument prints (0054)
* **The sandbox's image is built again once, by hand**, for Claude Code in the sandbox to ring: the agent is now a
  member of the group `tty`, which the wrapper does not build for a new kit. Until then OpenCode rings and Claude Code
  does not. From the project root: `./sandbox.sh --in-place --rebuild` (0058)
* What the sandbox newly admits. The agent is a member of the group `tty`, and so may write, and not read, to a
  terminal of the container that is of that group with mode `0620`, as the session's own is. The container holds the
  capability `KILL`, which only what runs as root in it uses, Docker's init among them. The agent's processes still
  hold no capability, and `no-new-privileges` holds as before (0057, 0058)
* The sandbox rings by default, in every project whose `agentrite.json` says `"bell": true`. `"bell": false` turns it
  off from the next start. A bell that the host's hooks or plugins ring does not hold in the sandbox (0058)
* A project that already holds a file `sandbox/Dockerfile`, for another purpose, now has it built on the sandbox's
  image at the next start, and a start fails when it does not build (0059)
* The kit's wrappers do not change for a project that names the kit's role files, so `refresh` rewrites none of them
* Checked by hand on a Linux host only: the bell, with Claude Code 2.1.304 and OpenCode 1.19.3 in tmux; the signal,
  in each form of the sandbox; and a JDK added with `sandbox/Dockerfile`, on amd64. Not tested: macOS and arm64 for
  these three, whether either harness follows `.agentrite/instructions.md` in a live session, and a project with the
  kit installed from the registry rather than linked (0054, 0057, 0058, 0059)

## 7.1.0

### What changed

* The rules on how text, documentation, commit messages, code and tests are written moved out of `process.md` into a
  new file, `standards.md`, which is in the package. `process.md` keeps where instructions belong, how reported
  problems are verified, the commit prefixes, the changes process and the roles. The rules moved word for word, and
  a broken rule of `standards.md` blocks `implemented` as one of `process.md` does (0052)
* `process.md` names no role. It says who does what by the document, the status or the human, its section Roles no
  longer lists the role files, which the project's `AGENTS.md` does, and what blocks `implemented` is defined in
  `process.md` and no longer in `roles/reviewer.md` (0052)
* The status `planned` is gone. Every kind of unit goes from `draft` to `approved` to `in-progress` to
  `implemented`. An approved unit may be built when it is a task, a bug with a `plan.md` or a log entry that it
  "needs no plan", or a feature with a `plan.md`. The planner no longer changes the status, and the implementer
  stops at a unit that may not be built yet. `templates/changes/record.md` lists the four statuses (0052)
* Claude Code and OpenCode load `standards.md` into every session beside `process.md`. The `CLAUDE.md` that `init`
  writes imports `@node_modules/agentrite/standards.md` between `@node_modules/agentrite/process.md` and
  `@AGENTS.md`, and the `opencode.json` it writes lists both paths. `init` adds the path that an `opencode.json` it
  can amend lacks, and the notices of `init` and `refresh` name what a `CLAUDE.md` or an `opencode.json` lacks of
  the two (0052)
* Each role file says to read `process.md` and `standards.md` first, and the `AGENTS.md` that `init` writes calls
  both required reading. The implementer's description, which its wrappers carry, no longer names `planned`, so
  `refresh` rewrites the implementer's wrappers (0052)
* Not in the package: this repository installs release 7.0.0 (0053)

### Worth knowing when you update

* **The update needs these steps for the harnesses to load `standards.md`.** From the project root:

  ```sh
  npm install --save-dev agentrite@latest
  npx agentrite refresh
  npx agentrite init
  ```

  `refresh` rewrites the implementer's wrappers, and prints a notice for a `CLAUDE.md` or an `opencode.json` that
  does not load `standards.md`. Add the line `@node_modules/agentrite/standards.md` to `CLAUDE.md` by hand, on a
  line of its own between `@node_modules/agentrite/process.md` and `@AGENTS.md`: no command adds it, and the notice
  comes on every `refresh` until it is there. With `opencode`, `init` with no argument adds the path to
  `opencode.json`. Commit `package.json`, `package-lock.json`, `CLAUDE.md`, `opencode.json` and the wrappers in one
  commit (0052)
* A unit whose status is `planned` when the project updates is set to `approved`: change `status: planned` to
  `status: approved` in its `record.md`. It has been planned, so it may be built. Its log entries that say
  `planned` are history and stay. Whatever of the project's own reads a unit's status, such as a script, no longer
  sees `planned` (0052)
* An `AGENTS.md` that an earlier `init` wrote says that `process.md` holds the code and testing standards, and names
  no `standards.md`. No command changes it. `init` prints its sections as they are now written, and the project
  pastes in what it wants of them. The harnesses load `standards.md` whatever it says, once `CLAUDE.md` and
  `opencode.json` are as above (0052)
* That Claude Code and OpenCode load `standards.md` in a live session was not tested for this release. It is loaded
  the way `process.md` is, which was tested in both harnesses when unit 0048 was specified (0052)
* Nothing of the sandbox changed, and its image needs no rebuild

## 7.0.0

### What changed

* A project keeps its settings in `agentrite.json` at its root: `defaultBranch`, the branch units are cut from and
  compared with, `harnesses`, the harnesses it uses, and `sandbox`, `true` with the sandbox and `false` without it.
  All three keys are required, and a command that reads a file that is missing or not valid refuses, says what is
  wrong and changes nothing. "The project's settings" of the README describes the file (0045)
* The new command `npx agentrite config` writes the default file, `master`, both harnesses and the sandbox, without
  looking at the project, prints it and asks for it to be checked. It leaves a file that exists as it is (0045)
* `init` writes `agentrite.json` from its arguments and prints it, and takes the new option
  `--default-branch <name>`, `master` when it is not given. In a project that has the file, `init` takes no
  argument: it reads the harnesses and the sandbox setting from the file and writes what is missing for them. Given
  a harness, `--no-sandbox` or `--default-branch` there, it refuses and exits 1 (0045)
* `refresh` takes no argument and reads the harnesses and the sandbox setting from `agentrite.json`. Given any, a
  harness or `--no-sandbox` among them, it refuses and exits 2. It never writes `agentrite.json` (0045)
* The change check compares with the branch `defaultBranch` names, and with `origin/<default branch>` when the local
  one gives no common ancestor, where it compared with `master`. A unit run cuts a unit's branch from that branch,
  reading `agentrite.json` from the checkout it is run from, and says so. `process.md` and the role files say "the
  default branch" where they said `master` (0045)
* The README installs the kit as a development dependency, `npm install --save-dev agentrite`, and updates it with
  `npm install --save-dev agentrite@latest`. "On a fresh clone" says that an install without development
  dependencies, as `npm ci --omit=dev`, installs no kit (0045)
* Claude Code and OpenCode load `process.md` into every session themselves, where an agent read it only when it
  followed the link in `AGENTS.md`, which stays. The `CLAUDE.md` that `init` writes imports
  `@node_modules/agentrite/process.md` above `@AGENTS.md`. With `opencode`, `init` writes an `opencode.json` at the
  project root whose `instructions` list holds that path, or adds the path to one that exists and that it can amend.
  `init` and `refresh` print a notice for a `CLAUDE.md` or an `opencode.json` that does not load the file, and never
  change either. The README's new section "How the kit's instructions reach an agent" says what each file must hold
  (0048)
* A command in the sandbox, of a run and of `--connect`, has the `TERM` and `COLORTERM` of the terminal the wrapper
  was run from, where it had `TERM=xterm` and no `COLORTERM`, so a harness draws in the colours it draws in on the
  host. A `TERM` the image holds no description of becomes `xterm-256color`. A command of `--connect` gets those of
  its own shell, not the first command's (0049)
* On a Docker Compose older than 2.35.0, a unit run mounts the clone of the unit's branch at `/work`, and a run with
  `--workdir DIR` mounts `DIR`. Both mounted the project root there, so a unit's agent worked in the developer's own
  checkout. The kit's base Compose file declares no volume at `/work` any more (0050)
* The sandbox starts on a Docker that gives the local model server's host an IPv6 address besides an IPv4 one, as
  Docker Desktop 4.95.0 does for `host.docker.internal`. The entrypoint stopped with iptables'
  "host/network ... not found". The firewall admits the model server at its IPv4 address alone (0051)
* Not in the package: this repository installs the kit from the npm registry (0044); the suite passes on a macOS
  host, and a test skipped for what the host lacks names `./sandbox.sh --in-place npm test` (0046); this
  repository's own `agentrite.json`, and the pointer package `agentrite-roles` at 2.0.2, which gives the commands as
  this release takes them (0045)

### Worth knowing when you update

* **The update needs these steps. Until `agentrite.json` is there, `refresh`, the change check and a unit run that
  cuts a branch refuse, each naming `npx agentrite config`.** From the project root:

  ```sh
  npm install --save-dev agentrite@latest
  npx agentrite config
  npx agentrite refresh
  npx agentrite init
  ./sandbox.sh --in-place --rebuild true
  ```

  After `config`, read what it printed and edit `agentrite.json` where the project differs: a default branch other
  than `master`, a harness it does not use, no sandbox. `refresh` then writes and prints what `refresh` given those
  harnesses, and `--no-sandbox` without the sandbox, did before. `init` with no argument writes or amends
  `opencode.json` with `opencode`, and writes any other file of the kit's that is missing for the settings. Add the
  line `@node_modules/agentrite/process.md` to `CLAUDE.md` by hand, on a line of its own above `@AGENTS.md`: no
  command adds it, and `init` and `refresh` print a notice until it is there. A project without the sandbox has no
  last command. Commit `agentrite.json` with `package.json`, `package-lock.json`, `CLAUDE.md`, `opencode.json` and
  what `refresh` changed, in one commit on the default branch (0045, 0048)
* A project whose CI runs the change check fails there from a commit that updates the kit until `agentrite.json` is
  committed, which is why the steps commit them together. The check reads the file of the working tree, so one that
  is not committed passes on the developer's machine and refuses in CI and in a unit run's clone (0045)
* A project whose default branch is not `master` must change `defaultBranch`. Left at `master`, a unit run refuses
  to cut a branch from a local branch that is not there, and the change check fails naming it, or, where a branch
  `master` exists too, compares with that one (0045)
* Whatever of the project's own runs `npx agentrite refresh` with harnesses or `--no-sandbox`, such as a script or
  its documents, now fails with exit 2 and has to drop them. So does `npx agentrite init` with arguments in a project
  that has `agentrite.json`, with exit 1 (0045)
* The update command with `--save-dev` moves a kit that an earlier `npm install agentrite` put under `dependencies`
  to `devDependencies`. A job that installs with `npm ci --omit=dev`, or with `NODE_ENV=production`, then has no kit,
  and `npm run check-changes` does not run there. Such a job installs with a plain `npm ci` (0045)
* **The image is to be rebuilt, with the last command above.** The wrapper does not rebuild it by itself for this
  release. With an image built by an earlier one, `--connect` fails with Docker's
  "known-terminal.sh: no such file or directory" and exit 127, a `TERM` the image does not describe reaches the
  command as it is, and on a Docker that gives the model server's host an IPv6 address the sandbox still does not
  start (0049, 0051)
* `process.md` is in every session's context from its start, about 220 lines more for a session that did not read
  it. A project that leaves the import or the `opencode.json` entry out on purpose gets the notice on every
  `refresh`. A project that keeps OpenCode's configuration in an `opencode.jsonc` or under `.opencode/` gets a new
  `opencode.json` at its root from `init`, beside its own, and folds the two together by hand (0048)
* A harness in the sandbox may look different, which is the repair: it now draws for the developer's terminal. The
  colours were checked in the Terminal app of macOS 15. tmux on Linux, where the bug was seen too, was not checked
  (0049)
* On a Compose older than 2.35.0, unit runs of earlier releases worked in the developer's checkout: the agent
  switched its branch and committed on the unit's branch there. That work is on the unit's branch, and is the
  project's to keep or undo. A project's own `sandbox/compose.project.yml` that declares a volume at `/work` brings
  the bug back on such a Compose, and nothing checks for it. The repair was shown through the wrapper on macOS with
  Compose 2.23.3-desktop.2 and 2.39.2, and not on a Linux host (0050)
* A model server's host with only IPv6 addresses, or a `MODEL_SERVER_HOST` set to an IPv6 address, is not admitted:
  the entrypoint warns that the host did not resolve, and the sandbox starts without the model server. Shown on
  Docker Desktop 4.95.0 on macOS, not on a Linux host (0051)
* The steps of the first item without `init` and the line of `CLAUDE.md` are tested by the suite, in a temporary
  project. All of them together, the rebuild among them, were not tried in a project (0045, 0048)

## 6.0.0

### What changed

* The kit is the package `agentrite` on the npm registry, and no longer `@ritenoar/agentrite` from a URL on
  `agentrite.ritenoar.com`. A project installs it with `npm install agentrite` and updates it with
  `npm install agentrite@latest`, and `npm outdated` reports when a newer release exists. This is the first version
  on the registry: the releases before it are not there (0043)
* The kit's files are in a project at `node_modules/agentrite/`, where they were at
  `node_modules/@ritenoar/agentrite/`. Everything the kit writes or reads names the new path: the role wrappers that
  `init` and `refresh` write, the `AGENTS.md`, `CLAUDE.md`, `sandbox.sh` and `sandbox/compose.project.yml` that
  `init` writes, the `check-changes` script it adds to `package.json`, and the exception it writes into
  `.dockerignore` and looks for in one that exists. What a command does is otherwise unchanged. No old path keeps
  working (0043)
* The kit is open source under the MIT License, and `LICENSE` is in the package. Its repository is
  `https://github.com/norareit/agentrite`, which `package.json` names together with a description, keywords and
  where issues go (0043)
* The sandbox no longer admits `agentrite.ritenoar.com` by itself. The hosts the kit admits are the Anthropic API,
  `platform.claude.com`, `models.opencode.ai`, `auth.openai.com`, `chatgpt.com` and the npm registry, and the table
  in `SANDBOX.md` and the comment in the compose file `init` writes say so (0043)
* "Installing it into a project" and "Updating a project to a newer kit" of the README give the two commands above,
  and no command in the README names a version of the kit (0043)
* Not in the package: `npm publish` in the place of `deploy.sh`, with its checks of the release notes, the working
  tree and the suite, the removal of `infra/` and of the package that held the name `agentrite` on the registry,
  the reworded package that holds the name `agentrite-roles`, and `RELEASING.md` and `CONTRIBUTING.md` (0043)

### Worth knowing when you update

* **The update needs these steps, and without them the roles are not found, the change check does not run and the
  sandbox does not start.** From the project root, naming the harnesses the project uses in the third:

  ```sh
  npm uninstall @ritenoar/agentrite
  npm install agentrite
  npx agentrite refresh claude opencode
  sed -i 's#node_modules/@ritenoar/agentrite#node_modules/agentrite#g' \
    AGENTS.md CLAUDE.md .dockerignore sandbox/compose.project.yml package.json
  sed -i 's#@ritenoar/agentrite#agentrite#g' AGENTS.md
  ./sandbox.sh --in-place --rebuild true
  ```

  A project that holds the kit as a devDependency installs it with `npm install --save-dev agentrite`. `refresh`
  prints the role wrappers and `sandbox.sh` as refreshed. The two `sed` commands change the path in the files that
  are the project's own, which `refresh` never touches, and the name of the package where `AGENTS.md` gives it. A
  project without the sandbox gives `--no-sandbox` to `refresh`, leaves `.dockerignore` and
  `sandbox/compose.project.yml` out of the first `sed`, and has no last command. Commit the changes with
  `package.json` and `package-lock.json` (0043)
* These are the steps from 5.0.0. A project on an older release reads the sections between first: the steps of
  5.0.0, which rename `agent.sh` to `sandbox.sh`, are not among the ones above (0043)
* What happens when the `sed` commands are left out. The `check-changes` script runs a file that is not there, and
  node says that it cannot find the module. The links in `AGENTS.md` and `CLAUDE.md` lead nowhere, so an agent does
  not find `process.md`. The build of the image fails on a file it cannot copy, because `.dockerignore` still lets
  back in the old directory and keeps the new one out. Nothing of the kit names the step that was skipped. None of
  the three was tried (0043)
* Whatever else of the project's own names `node_modules/@ritenoar/agentrite` or `@ritenoar/agentrite` is the
  project's to change: its other documents, its scripts, its CI. Nothing of the kit finds these (0043)
* npm writes a range into `package.json`, `^6.0.0`, where it wrote the URL of one release. `package-lock.json`
  still pins one version with its integrity hash, and `npm ci` installs exactly that. `npm install agentrite@latest`
  is what moves a project to a newer major version (0043)
* The releases up to 5.0.0 are installed from `agentrite.ritenoar.com`, and that host is taken down once the
  projects that use the kit have moved. After that `npm ci` fails on every commit of a project from before its
  move, and those releases cannot be installed any more (0043)
* A project that still needs `agentrite.ritenoar.com` inside its sandbox, for as long as the host answers, lists it
  in the `ALLOWLIST` of its `sandbox/compose.project.yml` (0043)
* `npx agentrite` in a project that has not installed the kit now fetches the kit from the registry and runs its
  command, where it fetched a package that said the kit was not installed and exited with an error. So
  `npx agentrite init` there writes files that name `node_modules/agentrite/`, which the project does not have, and
  exits 0. The first thing that then fails is `./sandbox.sh`, with the shell's "No such file or directory".
  `npm install agentrite` repairs it. Install first, as the README says (0043)
* The registry holds one older version under this name, `agentrite@1.0.0`. It is not a release of the kit: it is
  the package that held the name, and it is marked as deprecated (0043)
* The steps were tried once, by hand, in a project that `init` of 5.0.0 set up with both harnesses and no
  Playwright, with Docker on Linux: the role files were found, `npm run check-changes` ran and the sandbox was
  built and started. The kit was installed there from the packed tarball and not from the registry. Not tested: the
  install from the registry, a harness or a unit run in the sandbox after the move, a project with Playwright, a
  project without the sandbox, a project set up by a release before 5.0.0, and anything on macOS (0043)

## 5.0.0

### What changed

* What starts the sandbox is `sandbox.sh`, and no longer `agent.sh`. Everything that named the sandbox `agent` is
  named `sandbox`: the shim at the project root, the kit's `container/sandbox.sh` that it runs, the project's half of
  the configuration at `sandbox/compose.project.yml`, and the Compose service in both compose files. `sandbox.sh`
  takes every form, option and environment variable `agent.sh` took and does the same with each. Its messages open
  with `sandbox.sh:`. No old name keeps working (0041)
* `init` writes `sandbox.sh` and `sandbox/compose.project.yml`. The compose file it writes configures the service
  `sandbox`, names the Compose project and the image `<name>-sandbox` where it wrote `<name>-agent`, and reads the
  limits from `SANDBOX_MEM_LIMIT` and `SANDBOX_CPUS` where it wrote `AGENT_MEM_LIMIT` and `AGENT_CPUS`. `refresh`
  writes and refreshes `sandbox.sh` (0041)
* `sandbox.sh` refuses a project whose compose file still configures a service named `agent`. It builds and starts
  nothing, says which line to rename and exits with 2 (0041)
* What names the agent keeps its name: the account `agent` in the container, its home `/home/agent`, the home
  volume `<project>_agent-home`, and the build arguments `AGENT_UID` and `AGENT_GID`. The clones of unit runs and
  the project's log directory are where they were (0041)
* The package has one command, `agentrite`. `agentrite-roles` is gone, and nothing in the package does what it did
  (0038)
* `init` and `refresh` take `--no-sandbox`, at any place among the harnesses, for a project that wants the process
  and the roles without the sandbox. `init --no-sandbox` writes the role wrappers, `AGENTS.md`, `CLAUDE.md` and the
  `check-changes` script, and leaves out `sandbox.sh`, `sandbox/compose.project.yml` and `.dockerignore`. It runs
  when `package.json` has no `name`, and does not read `package-lock.json`. `refresh --no-sandbox` refreshes the
  role wrappers and leaves `sandbox.sh` out. The usage of both commands names the option (0038)
* The README is rebuilt, and is one of three documents. `README.md` says what the kit is, what the four roles are,
  and has a part "Commands" with a section for each command a project runs, each with a table of every argument,
  option and environment variable, then "Running a role", installing, updating and the sandbox in brief. The
  reference of the sandbox is `SANDBOX.md`, which is new in the package, at
  `node_modules/@ritenoar/agentrite/SANDBOX.md`. Working on the kit itself is in `CONTRIBUTING.md`, which is not in
  the package. The documents say what there is and how to use it, and no longer why it is so (0037)
* `SANDBOX.md` is ordered by what a reader does: "Running a unit", "Getting the work back", "Two agents on one
  unit", "Running on the tree as it is", "Logging in", "Reaching more hosts", "Holding a harness version", "The
  status line", "The local model server". "Where things are kept on the host" is the one place for the clone of a
  unit run, the project's log directory, the home volume and the image, with where each is and how it is removed.
  "What the sandbox defends against" is the one place for that. "When something goes wrong" has an entry for every
  failure a reader recovers from, each with what is seen, why and what to do (0039)
* The README names `SANDBOX_MEM_LIMIT` and `SANDBOX_CPUS`, the two limits a project's compose file reads from the
  environment, which the README before did not name under either name (0037, 0041)
* The message of the entrypoint for a home volume it refuses says that removing the volume discards Claude Code's
  saved login, where it said the harnesses' saved logins. OpenCode's login is in the project's log directory since
  4.1.0 (0039)
* `process.md` says how an entry of a record is written, with an example: the timestamp written bare, who made it
  in square brackets, as `[human]` or `[Claude Code, anthropic/claude-opus-5-5]`, then `as the <role>` for an agent
  that acts in a role, then the text. `templates/changes/record.md` has the role in its two entry lines (0040)
* `process.md` says under "How code is written" that one-character variables are never used
* Not in the package: `CONTRIBUTING.md`, the rules on the three documents in this repository's `AGENTS.md`, and the
  reworded package that holds the name `agentrite-roles` on the npm registry (0037, 0038, 0039). This repository's
  own `sandbox-dev.sh`, which was `agent-dev.sh`, and its own compose file and names (0041)

### Worth knowing when you update

* **The update needs these steps in a project that has the sandbox, and its sandbox does not start without them.**
  From the project root, after the install:

  ```sh
  npx agentrite refresh claude opencode
  git rm agent.sh
  git mv agent sandbox
  ```

  Name the harnesses the project uses in the first. It prints `wrote sandbox.sh`, and leaves `agent.sh` where it
  is, which is why the second removes it. Then, in `sandbox/compose.project.yml`, rename the service: the line
  `agent:` under `services:` becomes `sandbox:`. Everything under it stays as it is, a held harness version under
  `build:` and `args:` among it. Commit the four changes with `package.json` and `package-lock.json` (0041)
* What happens when a step is left out. An `agent.sh` that was left fails with the shell's "No such file or
  directory", since the script it ran is gone. Without `sandbox/compose.project.yml`, `sandbox.sh` names that path
  as missing and exits with 2. With the service still named `agent`, `sandbox.sh` refuses as above (0041)
* Whatever of the project's own names `./agent.sh` or `agent/compose.project.yml` is the project's to change: its
  `AGENTS.md` and other documents, its scripts, its CI, an alias in a shell. Nothing of the kit finds these. The
  comments in the project's compose file name the old paths too, and harm nothing (0041)
* Leave `name:` and `image:` in the project's compose file as they are, `<name>-agent` in a project that `init`
  set up before this release. The home volume, with Claude Code's login in it, the image and the clones of unit
  runs are found by that name, so they are the ones the project had. The name is seen in `docker` listings and
  nowhere else. Changing it to `<name>-sandbox` is allowed and costs this: a new and empty home volume, so Claude
  Code is logged in again, an image built anew, a clone that an earlier unit run left is no longer found, and the
  old volume, image and network stay until removed by hand, as "Where things are kept on the host" in `SANDBOX.md`
  gives for the first two (0041)
* The limits are read from the variables the project's compose file names. A file that says `AGENT_MEM_LIMIT` and
  `AGENT_CPUS` goes on reading those, and the README now describes `SANDBOX_MEM_LIMIT` and `SANDBOX_CPUS`. To have
  the names the README gives, rename the two in the file, and wherever the project sets them (0041)
* Build the image once after the steps, with `./sandbox.sh --in-place --rebuild true`. The wrapper does not build
  by itself for this update: the image's name and the harness versions are unchanged. An image built before this
  release holds an entrypoint whose messages name `agent/compose.project.yml` and the harnesses' saved logins.
  Starting this release on such an image, without the build, was not tried (0041, 0039)
* The steps were tested in the kit's suite on the two files as `init` of 4.2.0 writes them, with Docker replaced
  by a stand-in, and the refusal and the renamed service were tried with Docker Compose 2.39.2 on Linux. Not
  tested: the steps in a real project with Docker, a project set up by a release before 4.2.0, an update while a
  unit run is under way or while a clone of one is kept, and anything on macOS (0041)
* A project that runs `agentrite-roles` runs `agentrite init` or `agentrite refresh` in its place, each with
  `--no-sandbox` when it has no sandbox. After the update `npx agentrite-roles` finds no command in the project and
  asks the npm registry, where the name is held by a package that installs nothing of the kit and exits with 1
  (0038)
* A project without the sandbox gives `--no-sandbox` on every `refresh`. The option is not remembered, and a
  `refresh` without it prints `wrote sandbox.sh` and writes the file, which is then deleted by hand. The remedy
  `agentrite run` prints for a wrapper that is missing or out of date, `npx agentrite refresh <harness>`, does not
  name the option (0038)
* What the README held on the sandbox is in `SANDBOX.md`, under other titles, and the notes of earlier releases
  below name sections of the README as they were. "Working on a clone" is "Running a unit" and "Getting the work
  back", "Egress" is "Reaching more hosts", "The home volume" and "The harness logs" are in "Where things are kept
  on the host", and `--connect` is in "Two agents on one unit" (0037, 0039)
* Some of what the README said is in no document any more: why a behavior was chosen, how the egress proxy works
  inside, on which system something was tried, the lists of what a command does not do, and every refusal whose
  own message says both why it refused and what to do. The command that copies the harness logs out of a home
  volume from a release up to 4.0.0, which the notes of 4.1.0 below point to, is among what went. The tarball of
  4.2.0 still holds it in its README (0037, 0039)
* "When something goes wrong" in `SANDBOX.md` gives a recovery for failures the README gave none for. Not tried
  among them: what to do when the entrypoint's canary is reached or its hostname is not refused, a host without
  network, and connecting to a unit whose branch a run cut, from the cutting run to the connected command, with
  Docker. How the project's log directory and the image are removed is new too, and was tried on Linux with no
  sandbox running and no container of the image (0039)
* How the three documents render on Bitbucket, GitHub or npm was not checked (0037, 0039)
* The form of a record's entries is an instruction to agents. Nothing checks it, and records that exist are not
  changed (0040)

## 4.2.0

### What changed

* `./agent.sh --connect <unit> [COMMAND...]` runs a command in the container of the unit run that is under way for
  the unit, beside what runs there, and with no command it opens the shell a unit run opens. It is the way to two
  harnesses on one unit at the same time, such as the implementer in one terminal and the reviewer in another:
  `./agent.sh 0029 claude` in the first, and `./agent.sh --connect 0029 opencode` in the second while that runs.
  The unit is given as a unit run takes it, by its branch's name or by a number that one local branch's name
  holds. Any number of commands may be connected to one run (0034)
* A connected command is in that container and not in one like it: the same `/work`, the same home, the same
  processes, and the firewall and the egress proxy between it and the network. It runs as the agent, as the first
  command does: the same user and groups, no capability and no way to gain one, the same `HOME`, `USER`, `LOGNAME`
  and `PATH`, and `/work` as its working directory. It is given a terminal when `--connect` is run from one and
  none when it is not, and the wrapper exits with the status the command exited with (0034)
* `--connect` starts no container and stops none, builds no image, asks npm nothing, makes no clone, cuts no
  branch and fetches nothing. It runs nothing, says why and exits with 2 when no unit is given, when the unit
  names no local branch or several, when no run is under way for the unit, in which case it names the command
  that starts one, when Docker could not be asked, and when it is given together with `--in-place`, `--workdir`,
  `--mount` or `--rebuild`. A number that no branch holds is refused although `master` holds a unit of that
  number: only a unit run cuts the branch. A run with `--in-place` or `--workdir` cannot be connected to (0034)
* The refusal of a second unit run for a branch whose container is running names `--connect`, and so do the forms
  the wrapper lists when nothing to mount was given (0034)
* `init` no longer writes `models.dev` into the `ALLOWLIST` of a project that uses OpenCode. OpenCode takes its
  model catalog from `models.opencode.ai`, which the kit admits itself, so the `ALLOWLIST` that `init` writes
  holds its comment and no host, for either harness (0036)
* The README describes `--connect` under "Working on a clone", with what ends with the first command, what is
  refused, and why `docker exec` with no user named is not the way to a second shell (0034)
* Not in the package: nothing

### Worth knowing when you update

* The update asks for no rebuild of the image and no `refresh`. `--connect` is in the wrapper, which the install
  brings, and nothing in the image, the entrypoint or the compose file changed (0034)
* The first command of a unit run owns the container. When it ends the container stops and every connected
  command ends with it: its wrapper prints nothing and exits with 137. So end the first shell last. A session of
  a harness in a connected shell that had not saved what it held is lost. A commit is not: what was committed in
  the clone is brought back as after every unit run (0034)
* Two harnesses in one clone write the same files and commit on the same branch. Nothing keeps them out of each
  other's way (0034)
* A second shell opened with `docker exec <container> bash`, with no user named, is root and holds `NET_ADMIN`,
  `SETUID` and `SETGID`, which is what changing the firewall takes. Whoever opened a second shell that way before
  this release uses `--connect` now (0034)
* A project that `init` set up for OpenCode before this release keeps `models.dev` in the `ALLOWLIST` of its
  `agent/compose.project.yml`, with a comment that is no longer true. `init` wrote the file once and `refresh`
  does not touch it. The entry harms nothing while the host answers, but the entrypoint refuses to start when a
  listed host is unreachable, so the project depends on a host it does not use. Remove the line and its comment
  by hand. It is read when a container starts, and asks for no rebuild (0036)
* That OpenCode leaves `models.dev` alone was seen with OpenCode 1.18.35, logged in with a ChatGPT account, for a
  prompt sent with `opencode run`. It was not checked for another version or provider, for the interactive
  session, or with a home volume that holds no catalog yet (0036)
* A run given `--workdir` or `--mount` with a directory that is not there still ends with the shell's error and
  1, but only after all options are read. An option after it that lacks its argument is now reported in its
  place (0034)
* Shown on Linux, on Docker 28.4.0: the user, the groups, the environment, the working directory and the
  capability sets of a connected command, that it could not become root or read the firewall's rules, and that it
  was refused a host that is not on the allowlist. Not tried: a harness in each of two shells, so nothing is
  known of how two of them share a clone and the size of each terminal, `--connect` from a developer's own
  terminal, which was seen only under `script`, and anything on macOS (0034)

## 4.1.1

### What changed

* The sandbox starts again on a home volume in which `.local`, `.local/share` or `.claude` admits its owner alone.
  In 4.1.0 the entrypoint looked at those three directories as the container's root, which holds no capability to
  pass a file's permissions and so could not enter such a directory, and every start ended in the one line
  `stat: cannot statx '/home/agent/.local/share': Permission denied`, with no refusal of the entrypoint's own and
  nothing saying how to go on. Tools that follow the XDG convention make `.local` that way, so a volume in which
  one ran has it. The entrypoint now looks at the three as the agent. What it refuses is what it refused in 4.1.0,
  a directory among the three that is not the agent's, with the same words (0042)
* A directory among the three that even the agent cannot read is refused by the entrypoint, before the command
  runs: `FATAL: <directory> could not be examined as the agent`, with what the read said and the command that
  removes the home volume (0042)
* The README's "The harness logs" says who examines the directories (0042)
* Not in the package: nothing

### Worth knowing when you update

* Build the image again after the install, with `./agent.sh --in-place --rebuild true`. The entrypoint is in the
  image, and nothing else builds it: the wrapper builds only when there is no image or a harness version is due.
  Until then a project has the entrypoint of the release its image was built with, and a start that failed with
  the line above fails the same way. The update asks for no `refresh` (0042)
* A project whose sandbox did not start on 4.1.0 with that line needs nothing done to its home volume. The failed
  starts changed nothing in it, and it starts on this release as it is, once the image is built again (0042)
* Shown on Linux, on Docker Engine 28.4.0: a start through the wrapper with the three directories closed to all
  but their owner, the refusal of a directory Docker made as root, and the refusal of a directory the agent cannot
  read. Nothing of this release was tried on macOS (0042)

## 4.1.0

### What changed

* The harnesses' logs are on the host and no longer in the home volume. In every run of the sandbox, a unit run,
  `--in-place` and `--workdir` alike, the wrapper mounts two directories of the host in the agent's home:
  `/home/agent/.claude/projects`, which holds Claude Code's sessions, and `/home/agent/.local/share/opencode`,
  which holds OpenCode's database and its login. On the host they are in the project's log directory,
  `<data>/agentrite/<name>/`, as `.claude/projects` and `.local/share/opencode`. `<data>` is `$XDG_DATA_HOME` when
  that is set and `~/.local/share` when it is not, and `<name>` is the name of the project root's directory, so a
  project at `~/projects/norareit` has `~/.local/share/agentrite/norareit/`. The wrapper makes the directories, as
  the developer, before the container starts, and what a harness writes there is the developer's. A tool on the
  host that reads the harnesses' logs is given that one path and reads the sandboxed sessions as plain files,
  without Docker. There is no option for another place, and none that turns the mounts off (0035)
* The image holds `.claude/projects` and `.local/share/opencode` in the agent's home, with every directory above
  them, as the agent's, so that a home volume filled from it has both mount points (0035)
* The entrypoint refuses to start, before the command runs, when `.claude`, `.local` or `.local/share` in the home
  is not the agent's. The refusal names the directory and gives the command that removes the home volume, as the
  refusal of a home with another owner does (0035)
* The README has a new section, "The harness logs", and says in "The home volume", "Logging in to a model
  provider" and the list of what a unit run does not defend against where each login is now (0035)
* The README's table of what the repository holds lists its rows in another order
* Not in the package: nothing

### Worth knowing when you update

* Build the image again after the install, with `./agent.sh --in-place --rebuild true`. Nothing else does it: the
  wrapper builds only when there is no image or a harness version is due. The wrapper of this release mounts the
  two directories from its first run, and an image that an earlier release built holds neither the mount points
  nor the new refusal, so a new home volume made from it gets `.claude` and `.local` as root's and nothing says
  so. A start of this release on an image of an earlier one was not tried. The update asks for no `refresh` (0035)
* The sandbox writes one more directory of the host in every run: the project's log directory. What is in it was
  written by an agent that may have been misled, which can put anything there, a false record of usage and a link
  to a file elsewhere among it. Whatever reads the directory treats what it finds as data. A container reaches
  its own project's log directory and no other, no directory above it, and none of the host's own `~/.claude` or
  OpenCode directories (0035)
* OpenCode's login is now a file of the host, `<logs>/.local/share/opencode/auth.json`, and is no longer in the
  home volume. OpenCode asks for its login once more in each project, and after that a new home volume of the
  project needs none. Claude Code's login and settings stay in the home volume (0035)
* The sessions a home volume holds are no longer listed or continued, because the harnesses now look in the log
  directory. Nothing is deleted, and the kit moves nothing. "The harness logs" in the README gives a command that
  copies a volume's logs, OpenCode's login among them, to the log directory by hand. Run it before the first start
  with this release, while no sandbox of the project runs: it copies nothing of OpenCode once the log directory
  holds a database, and it overwrites nothing. The command was tried with Claude Code's real sessions and with a
  made-up OpenCode database, on Linux. It was not tried with a real OpenCode database, or on macOS (0035)
* A home volume in which a harness was never started may be refused at the first start. Such a volume lacks
  `.claude` or `.local/share`, Docker makes them as root when it mounts the logs, and the entrypoint stops with
  `FATAL: /home/agent/.claude is owned by uid 0`. The way on is the one the refusal gives,
  `docker volume rm <project>_agent-home`, which discards the logins saved in the volume. The next start makes a
  new volume from the image, which is one more reason for the rebuild above. The kit does not repair such a
  volume, and the copy command still reads one that is refused (0035)
* Two projects whose root directories have one name share a log directory, wherever on the host they are. Either
  harness may then list or continue the other project's sessions, a reader cannot tell them apart, and the two
  share one OpenCode login. Renaming one of the roots ends it. Two sandboxes run from one project root under two
  Compose project names share it in the same way (0035)
* Found after the release: the sandbox of 4.1.0 does not start on a home volume in which `.local`, `.local/share`
  or `.claude` admits its owner alone, which is how tools that follow the XDG convention make `.local`. The start
  ends in `stat: cannot statx '/home/agent/.local/share': Permission denied`. The volume is sound and needs
  nothing done to it. 4.1.1 holds the fix (0042)
* Nothing removes a log directory. It stays when the home volume is removed and when the project is gone (0035)
* What was tried, and what was not. On Linux, with Docker Engine 28.4.0, Claude Code 2.1.292 and OpenCode 1.18.35,
  through the wrapper: both harnesses logged in and holding a session, a second container continuing Claude
  Code's and listing OpenCode's, and two containers writing at the same time, on a home volume this release made
  and on one of 4.0.0 in which both harnesses had been started, and the refusal of one in which neither had. On
  macOS 15.1.1, with Docker Desktop 4.26.0 and VirtioFS as its file sharing, the same was tried with the image of
  4.0.0, the two mounts given by hand and a home volume prepared for it, and not with this release's wrapper and
  image. Not tried: gRPC FUSE and osxfs, the other file sharing of Docker Desktop for macOS (0035)

## 4.0.0

### What changed

* There are four roles where there were three. A new role, the specifier, writes what a unit must make true: the
  spec of a feature or a bug, or the record of a task. Its file, `roles/specifier.md`, holds what the planner's
  held on choosing the kind, writing a task record and writing the spec. The planner keeps its name and writes
  the plan only, for a unit the human approved, against the tree as it is on the unit's branch. It never changes
  the spec: where the spec is unclear or no longer fits the tree, it stops and the unit goes back to the specifier
  and to the human (0033)
* A status `planned` stands between `approved` and `in-progress`. `approved` says that the human approved what
  the specifier wrote, and `planned` that the planner is done: the plan is written, or the planner logged that a
  bug needs none. Nobody approves the plan. A task has no plan, is never `planned`, and goes from `approved` to
  `in-progress`. The implementer builds a planned unit, and stops at a feature or a bug that is `approved` and
  not yet `planned` (0033)
* `process.md` says when each document is written and where it is committed. A spec is written when the human
  wants the unit described, and any number of units may wait as `draft` or `approved`. A plan is written when
  the unit is next to be built and not before. What the specifier writes, and the approval, are committed on
  `master`, in commits that hold nothing but that unit's own documents. Everything after the approval is done on
  the unit's branch, which is cut from the head of `master` when the planner starts, or the implementer for a
  task, and is named `feature-`, `bugfix-` or `task-` and the unit's directory name (0033)
* `./agent.sh <number>` cuts that branch. Given a number that no local branch holds, the wrapper looks at
  `changes/` as `master` holds it, cuts a local branch for the one unit there whose directory opens with the
  number and a dash, says on standard error what it cut and at which commit, and goes on as for a unit whose
  branch was there. Nothing is checked out and no branch that exists is moved. The README's "Working on a clone"
  says what it refuses (0033)
* `agentrite roles` lists the roles the kit has, each with the description its wrappers hold, and
  `agentrite roles --json` prints the same for a script, as an object with one key, `roles` (0032)
* `agentrite run <role> <harness> <unit>` starts Claude Code or OpenCode as a role, for one unit of `changes/`
  given by its name or its four digits, from the project root. `--prompt <text>` adds text to the prompt,
  `--model <id>` passes the harness's own id of a model on, `--headless` runs the harness without a session, for
  a script, and `--skip-permissions` gives Claude Code `--dangerously-skip-permissions` and OpenCode `--auto`.
  What follows a `--` is given to the harness as written, before the prompt, which is how a session is resumed.
  The command exits with the harness's status. It starts no sandbox: it runs the harness where it is run, on the
  host or inside the sandbox. The README has a new section, "Running a role" (0032)
* The OpenCode wrappers are written with `mode: all` where they held `mode: subagent`, so that a role is both a
  primary agent, which is what OpenCode takes on its command line, and a subagent (0032)
* The wrappers of the planner and the implementer hold new descriptions, for what the two roles do now, and the
  template of a project's `AGENTS.md` and the two change templates name the specifier and `planned` (0033)
* The package holds 27 files, two more than 3.0.0: `roles/specifier.md` (0033) and `scripts/agentrite-run.mjs`
  (0032)
* Not in the package: the step of `RELEASING.md` by which a release moves the kit repository's own dependency to
  itself, and that repository's dependency on release 3.0.0 (0031)

### Worth knowing when you update

* Run `npx agentrite refresh claude opencode` after the install. It writes the specifier's wrapper for each
  harness, and refreshes the planner's and the implementer's for both and the reviewer's for OpenCode. A pinned
  model is kept, and a key a project added to a wrapper by hand is removed, as before. This was tested with
  wrappers the kit's suite builds as 3.0.0 wrote them, not in a project that holds them (0032, 0033)
* The planner no longer writes a spec. Whoever dispatched the planner with a request now dispatches the
  specifier, and the planner, given a unit that is not `approved`, has nothing to plan from (0033)
* A unit that is under way needs a look. A feature or a bug that is `approved`, with a plan the human approved
  with it, is refused by the implementer as not planned: set its status to `planned` in its `record.md`, with a
  log entry that says so. A unit that is `in-progress` goes on as it was, and a unit that is `implemented` is not
  touched. A draft that waits on a branch of its own stays where it is: nothing moves it to `master` (0033)
* No human reads a plan before the work begins. Every plan the kit's own repository had so far was read and
  corrected by its human first, so that an agent writes a usable plan from a spec alone was not established. What
  the approval is meant to approve has to be in the spec (0033)
* The specifier commits on `master`, which the process forbade before for every commit. A project whose `master`
  takes no direct commit cannot follow that as written. Nothing checks that such a commit holds only the unit's
  own documents: the change check compares a branch with `master`, and does not see `master` itself (0033)
* `./agent.sh <number>` now makes a local branch where it refused before, when `master` holds a unit of that
  number and no branch does. It is cut from the local `master`, so a `master` that is behind its remote gives a
  branch that is behind too. A run that cut the branch and committed nothing leaves it where it was cut, and a
  later run plans on that older tree without saying so: remove such a branch by hand, with `git branch -d`. A unit
  given by a branch's name that does not exist is refused as before. The cutting was tested against a real git
  repository and a fake Docker, on Linux. A first unit run of a real unit, on a real Docker, was not made (0033)
* The image is as it was: no file that goes into it changed, so the update asks for no rebuild (0032, 0033)
* A project's own `AGENTS.md` is not touched, and still names three roles and links three files. The specifier
  reaches the project through `process.md` and through its wrapper. Add the fourth link by hand where the file
  should name it (0033)
* In OpenCode the roles are now also offered among the primary agents of its own interface. They were seen as
  subagents and as agents of the command line with OpenCode 1.18.34, and what the interface lists was not looked
  at (0032)
* `agentrite run` starts nothing when the role's wrapper is missing or is not what `refresh` would leave, a
  pinned model aside, and names the file and the `refresh` that repairs it. So `refresh` comes before the first
  `run`, as the first line above has it (0032)
* `agentrite run` passes no signal on. A signal sent to the command alone, as `kill <pid>` does, ends the command
  and leaves the harness running. A caller that stops a run signals the command's process group. That was tried
  with a stand-in for the harness, not with a real one (0032)
* What was tried of `agentrite run`, and what was not. Both harnesses were run as a role, headless and in a
  session, with a pinned model, with `--model` over the pin, and with a session resumed after a `--`, with Claude
  Code 2.1.289 and OpenCode 1.18.34, on the host, on Linux, the sessions on a terminal a script drove. Not tried:
  any run inside the sandbox, `--skip-permissions` on a real harness, the specifier and the planner as the role,
  and macOS. In a directory Claude Code was never trusted in, a session opens on its question about trust and
  ends with status 1 when that is declined. Whether it asks in the new clone of a unit run was not tried. A
  session of OpenCode that is resumed opens on what was said before and does not send the new prompt (0032)

## 3.0.0

### What changed

* A run of the sandbox says what it mounts at `/work`, and there is no default. `./agent.sh <unit>` mounts a clone
  of the unit's branch, `./agent.sh --in-place` mounts the project as it is on the host, which is what every run
  did before, and `./agent.sh --workdir DIR` mounts `DIR` as before. A command that says none of the three starts
  nothing and names the forms (0029)
* A unit run, `./agent.sh 0029 claude`, is the way to implement and to review a unit. The unit is a local branch,
  by its name or by the number its name holds. The wrapper clones the repository under
  `~/.local/state/agentrite/<Compose project>/<branch>`, mounts the clone and the host's `.reviews`, and names the
  container after the branch, so that two units run side by side and two runs never work on one branch. When the
  container exits it fetches the branch back as `sandbox/<branch>`, fast-forwards the host's branch when it can,
  and removes the clone unless it holds work the host lacks. A new file of the kit's, `container/unit-clone.sh`,
  holds the git work, and the README's "Working on a clone" says what the clone protects and what it does not
  (0029)
* The kit names no version of Claude Code or OpenCode any more. For each harness on its own, the image holds the
  version the project's `agent/compose.project.yml` gives as `CLAUDE_CODE_VERSION` or `OPENCODE_VERSION` under
  `services.agent.build.args`, or else the version installed on the host, or else the latest published at the time
  the image is built, which the wrapper names in a line. Release 2.3.0 gave 2.1.266 and 1.18.30 to every sandbox
  (0027, 0030)
* The wrapper compares, at each start, the versions it wants with those the image was built with, which the image
  holds as two labels, and builds the image again by itself when they differ, saying which harness and why. No
  flag is needed after a harness is updated on the host (0027)
* The README has new sections on running the sandbox: "Starting it", "Working on a clone", "Another working
  directory", "Extra directories", "The harness versions" and "The local model server" (0026, 0027, 0029, 0030)
* `CHANGELOG.md`, this file, is in the package, at `node_modules/@ritenoar/agentrite/CHANGELOG.md` after the
  install, and the README's part on updating the kit points at it (0025)
* The package holds 25 files, two more than 2.3.0: `CHANGELOG.md` (0025) and `container/unit-clone.sh` (0029)
* Not in the package: `RELEASING.md` and the `/release` skill, by which a release of the kit is made, and the
  refusal of `deploy.sh` to release a version that has no section here (0025, 0028), and the kit repository's own
  dependency on release 2.3.0 (0024)

### Worth knowing when you update

* `./agent.sh` with no argument, and `./agent.sh <command>` such as `./agent.sh claude`, `./agent.sh npm test` and
  `./agent.sh -- npm ci`, no longer start a sandbox. The first word that is not an option is now taken as a unit,
  so a command is refused with `'<command>' names no local branch, by its name or as a unit's number`. Add
  `--in-place` for what these did before: `./agent.sh --in-place claude`. A script, an alias or a line of the
  project's own documents that runs the sandbox needs that edit. `./agent.sh --workdir DIR` and `--mount` work as
  they did, and `--rebuild` needs one of the three forms beside it (0029)
* No file of the project's needs an edit, and `refresh` writes what it wrote in 2.3.0 (0027, 0029, 0030)
* The first start after the update builds the image again, by itself, because the image of 2.3.0 records no
  harness versions. That start needs the network, and when the build fails the sandbox does not start, although
  an image exists (0027, 0030)
* The harnesses in the sandbox are no longer 2.1.266 and 1.18.30. On a host that has a harness, the sandbox gets
  the host's version, and follows it at the first start after each update on the host. The host's version is what
  `claude --version` and `opencode --version` print for the command on the `PATH` of whoever runs `./agent.sh`: a
  harness reached only through a shell alias counts as not installed. Two developers on one project so run what
  their own hosts have, until the project holds a version in its `agent/compose.project.yml` (0027)
* On a host without a harness, that harness in the sandbox is the latest published version of the day the image
  is built, and stays until the image is built again: `./agent.sh --in-place --rebuild` brings a newer one. Such a
  build runs `npm view <package> version` on the host, so it needs `npm` on the `PATH` and the registry in reach.
  With neither, the start stops with two lines that say how to get past it, and does not fall back to the image
  that exists. No time limit is set on that question: on a network that swallows the connection the start hangs
  until it is interrupted, which was not tried (0030)
* The kit checks no version of either harness. That both harnesses start with the kit's allowlist alone, that
  OpenCode's login method for a ChatGPT account has the name the README gives, that the status line shows and
  that self-update is switched off were checked for the versions 2.3.0 pinned, and are promised for no version
  now. The confinement depends on no harness's version. When a version breaks one of these, add the refused host
  to the project's `ALLOWLIST` or hold a version that works in `agent/compose.project.yml`; the README's "The
  harness versions" says what a developer sees then (0027, 0030)
* The wrapper now runs `node` on the host at every start, to read the configuration Compose merges, and `git` on
  the host for a unit run (0027, 0029)
* Each rebuild leaves the image it replaced behind, untagged, at about 0.6 GB. `docker image prune` removes them
  (0027)
* A clone holds what is committed and nothing else: no uncommitted work, no ignored file such as a `.env`, and no
  `node_modules`. The first command in a new clone is `npm ci`, which needs the registry on the project's
  `ALLOWLIST`, and a project whose suite reads an ignored file does not find it in a unit run (0029)
* A unit run writes outside the sandbox, which no run did before: the clone under `~/.local/state/agentrite`, or
  under `$XDG_STATE_HOME`; a `.reviews` directory in the project root, made when it is not there; and the host's
  repository, where the unit's branch is fast-forwarded, whether or not it is checked out, or the commits are
  left at `sandbox/<branch>`. The files of a checked-out branch change with it (0029)
* The image, the allowlist, the limits and the harness versions of a unit run are those of the checkout the
  command is run from, not those of the unit's branch. A unit that changes `agent/compose.project.yml` runs
  without its own change until its branch is checked out on the host (0029)
* A unit run does not defend the host against what a commit contains once it is checked out and run, against
  what a review file says, or against a flaw in git's handling of a fetch from a hostile repository. A run with
  `--in-place` or `--workdir` is as exposed as every run was before (0029)
* Not tested, for any of this: Docker Desktop for macOS, and the bash 3.2 that macOS ships, on which the wrapper's
  additions were not run. The wrapper was tried on Linux with bash 5.2 and Docker Engine only. Not tried either: a
  unit run at an interactive terminal and an interrupt typed into one; a stopped container left under a unit's
  name by a crash; two starts for one branch in the same moment; a project with Playwright under the new wrapper;
  and a project's file that gives an empty value for a harness version (0027, 0029, 0030)
* The README says that on a Linux host whose firewall denies incoming traffic, `ufw` for example, the Docker
  bridge subnets have to be allowed to the local model server's port. That the container cannot reach the model
  on such a host was seen; that `ufw` is the cause, and that the rule repairs it, was not established (0026)

## 2.3.0

### What changed

* The sandbox admits four more hosts itself, through the kit's own allowlist, with no change to a file of the
  project's: `platform.claude.com`, without which Claude Code does not start in a sandbox that holds no saved login,
  and `models.opencode.ai`, from which OpenCode fetches its model catalog (0015); `auth.openai.com` and
  `chatgpt.com`, which OpenCode needs to log in with a ChatGPT account and to send its prompts (0023)
* A developer's own Claude Code status line is shown in the sandbox. When `~/.claude/statusline-command.sh` is a
  file on the host, the wrapper mounts it read-only, together with a new file of the kit's,
  `container/claude-managed-settings.json`, whose one setting runs it. With no such file on the host, nothing is
  mounted (0022)
* The README has a new section, "Logging in to a model provider": a login that sends the browser back to
  `localhost` cannot complete in the sandbox, and OpenCode's login with a ChatGPT account is
  `opencode auth login -p openai -m "ChatGPT Pro/Plus (headless)"` (0023)
* A spec has a new section, "Beyond the request", for what the planner would add and the request does not need. It
  is in `process.md`, `roles/planner.md` and the spec template (0019)
* The comment above `ALLOWLIST` in the compose file `init` writes for a project names the four new hosts among the
  kit's own (0015, 0023)
* The package holds 23 files, one more than 2.2.1: `container/claude-managed-settings.json` (0022)
* Not in the package: `./agent-dev.sh`, which runs the sandbox from the kit's working copy and which the README
  describes (0021), and the kit repository's own sandbox files and its dependency on a released kit (0016, 0018)

### Worth knowing when you update

* The update needs nothing but the install. No command or option changed, `refresh` writes what it wrote in 2.2.1,
  and the image needs no rebuild: the changes take effect when the sandbox next starts
* Every sandbox now admits `auth.openai.com` and `chatgpt.com`, whether or not the project uses OpenAI. `chatgpt.com`
  serves the whole of ChatGPT, not only what OpenCode uses, and data can leave a sandbox through any host it admits
  (0023)
* The sandbox checks at start-up that every host it admits can be reached, the kit's own among them, and refuses to
  start when one cannot. On a network that blocks one of the four new hosts, a sandbox that started under 2.2.1
  therefore stops with `allowlisted host <host> is not reachable`. This was read from the entrypoint and not tried
  on such a network (0015, 0023)
* For a developer who has `~/.claude/statusline-command.sh` on the host, that script now runs inside the sandbox,
  where it finds only the tools of the image, `jq` and `git` among them. While the host file exists it replaces a
  status line set inside the sandbox (0022)
* A project's own `agent/compose.project.yml` is never rewritten, so the comment above its `ALLOWLIST` still lists
  the kit's hosts as they were when `init` wrote it (0015, 0023)
* A spec written before this release has no "Beyond the request" section and needs none. The change check does not
  look for it (0019)
