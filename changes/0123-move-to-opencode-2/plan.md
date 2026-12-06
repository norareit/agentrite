# 0123 The kit moves to OpenCode 2

## Approach

What the kit knows of OpenCode stays in its module, `scripts/harnesses/opencode.mjs`. Where OpenCode 2 needs something
that the harness contract cannot yet express, the contract gains a member that every harness implements, and the
code that consumes the harnesses names none of them. Three members are added, which takes the contract from
thirty-three members to thirty-six, and one changes its signature:

* `start.effort` becomes `(model: string, level: string) => { model: string, options: string[] }`: the model as the
  harness is to be given it, and the options beside it. Claude Code, Junie and Antigravity CLI give the model as it is
  and `--effort=<level>`, Codex the model as it is and `-c`, `model_reasoning_effort=<level>`, and OpenCode
  `<model>#<level>` and no option (R5)
* `start.effortRefusal: (model: string) => string | undefined`: why an effort cannot be given with this model, or
  `undefined`. OpenCode refuses a model that names a variant after a `#`, and the other four refuse none.
  `parseRunArgs` calls it when both `--model` and `--effort` are given, so that the refusal is a usage error, with
  exit 2 (R5)
* `start.interactiveConfiguration: (choice: { role: string, model: string | undefined }, environment:
  Record<string, string | undefined>) => Record<string, string> | undefined`: for a harness whose interactive start
  takes its role and model in its configuration rather than as options, the entries of the environment that give them,
  computed from the environment of the start; `undefined` for a harness that takes them as options. OpenCode reads
  `OPENCODE_CONFIG_CONTENT` from the environment it is given, an empty one as none, with `parseJsonc` of
  `scripts/agentrite-json.mjs`, throws a refusal that names the variable and what is wrong for one that is no JSON
  object once read, and returns `OPENCODE_CONFIG_CONTENT` with `default_agent` and, when a model is chosen, `model` set
  over what it held. The other four return `undefined` (R5)
* `sandbox.versionRefusal: (version: string, origin: string) => string | undefined`: why the sandbox cannot hold this
  version of the harness, from its origin as the message names it, or `undefined`. OpenCode refuses a version whose
  major number is below 2, unless it has the shape `0.0.0-<tag>`. The other four refuse none (R3)

`harnessCommand` of `scripts/agentrite-run.mjs` takes the environment of the start as a new field, and returns
`{ command, args, environment }`, where `environment` holds the entries to set over the environment the harness
inherits, empty for every harness but OpenCode in a session. It calls `start.effort` for the model when an effort is
given, and gives `--model=<model as the harness takes it>` as today. For an interactive start whose
`interactiveConfiguration` gives entries, it leaves out the role's options and the model's option and passes the
entries on. The command `run` of `scripts/agentrite.mjs` passes `process.env` in and spawns the harness with
`{ ...process.env, ...environment }`. A refusal thrown there is one of `run`'s own, with exit 1. `harnessCommand`
stays pure: it reads no environment of its own (R5).

`--standalone` is given by OpenCode's `start.interactive` and `start.headless`, before the options, as the contract
says an option given at every start is (R4). The orchestrator's steps go through `agentrite run --headless`, so they
need no change of their own.

`sandbox.readVersion` of OpenCode takes, of the first line, the first word that has the shape of a version once a
leading `v` is taken off, and gives it without the `v`: `opencode v2.4.2` gives `2.4.2`, `2.4.2` gives `2.4.2`, and
`opencode v0.0.0-dev-202611270456` gives `0.0.0-dev-202611270456` (R2). The wrapper `container/sandbox.sh` asks
`scripts/agentrite-sandbox.mjs` for the refusal of each wanted version that has an origin, through a new form,
`refusal <harness> <origin> <version>`, in the loop that settles the wanted versions, before anything is built or the
registry asked. The form prints the refusal and exits 0, or prints nothing, and the wrapper prints what it was given
on standard error and exits 1 (R3).

The bell's plugin becomes a directory, `container/harnesses/opencode/bell-plugin/`, with a module whose default export
is `{ id, setup(ctx) }`, subscribing to `session.execution.succeeded`, `session.execution.failed` and
`permission.asked` and running `ring-bell.sh` from the directory above its own, where the mount puts it, as the
plugin of OpenCode 1 ran it from beside itself (R10).

## Files

- `scripts/agentrite-harness.mjs`: the JSDoc type `Harness` and `HARNESS_CONTRACT`, for `start.effort`,
  `start.effortRefusal`, `start.interactiveConfiguration` and `sandbox.versionRefusal`
- `scripts/harnesses/opencode.mjs`: every member the requirements change, and its comments
- `scripts/harnesses/claude.mjs`, `scripts/harnesses/codex.mjs`, `scripts/harnesses/junie.mjs`,
  `scripts/harnesses/agy.mjs`: `start.effort` in its new signature, and the three new members, each giving `undefined`
- `scripts/agentrite-run.mjs`: `runUsage`, `parseRunArgs`, `harnessCommand` and their JSDoc
- `scripts/agentrite.mjs`: the command `run`, which passes the environment in and spawns with the entries
- `scripts/agentrite-sandbox.mjs`: `USAGE` and the form `refusal`
- `container/sandbox.sh`: the call of the form `refusal` in the loop of the wanted versions, and its comment
- `container/harnesses/opencode/bell-plugin.js`: removed, replaced by `container/harnesses/opencode/bell-plugin/`
- `container/harnesses/opencode/opencode.json`: `"update": "disable"` in the place of `"autoupdate": false`
- `container/Dockerfile`: `ripgrep` among the packages of the base stage, and its comment
- `tests/agentrite-harness.test.mjs`, `tests/agentrite-run.test.mjs`, `tests/agentrite-outcome.test.mjs`,
  `tests/agentrite-orchestrate.test.mjs`, `tests/agentrite-sandbox.test.mjs`, `tests/sandbox-wrapper.test.mjs`,
  `tests/bell.test.mjs`, `tests/harness-versions.test.mjs`, and those of `tests/` that fail for a value this unit
  changes, as the configuration of OpenCode in the sandbox or the name of its package
- `COMMANDS.md`, `SANDBOX.md`, `SETUP.md`, `CONTRIBUTING.md`, `ORCHESTRATOR.md`, `WORKFLOWS.md`: R13
- `changes/0123-move-to-opencode-2/record.md`: the log of the work and of the checks of R14

## Tasks

### Reading a headless run

- [x] In `tests/agentrite-outcome.test.mjs`, change the events of OpenCode that the tests of `follow` and `refused`
  build to OpenCode 2's: the shell as `shell`, the path of a tool of files as `path`, and the error of a refusal as
  `This non-interactive run cannot ask the user for permission, so the request was rejected. Continue without this
  action.` Add that a `tool_use` of `shell` with a `description` is followed with that description, that a `read`
  with `path` is followed with the path, and that a call whose `state.error` is OpenCode 1's text is not a refused
  call (R7, R8)
- [x] In the same file, add the cases of `errors` for an `error` event with `error.message` and `error.type`, which
  gives the message; with `error.type` alone, which gives the type; and with neither, which gives the JSON of the
  error. An event of OpenCode 1's shape, `error.data.message` and `error.name`, gives its JSON (R9)
- [x] In `tests/agentrite-orchestrate.test.mjs`, change the events of OpenCode that the tests of a run write, the
  fake harness's among them, to the shell as `shell`, the path as `path` and the refusal as OpenCode 2's, and the
  lines they expect to match (R7, R8)
- [x] In `scripts/harnesses/opencode.mjs`, set `OPENCODE_TOOLS` to `{ shell: 'shell', paths: ['path'] }`,
  `OPENCODE_REFUSAL` to OpenCode 2's text, and `errorText` to the rule of R9, with their comments (R7, R8, R9)
- [x] Run `npm test`

Commit point 1: `feature-0123 Read the events of OpenCode 2`.

### Starting OpenCode

- [x] In `tests/agentrite-harness.test.mjs`, add `start.effortRefusal` and `start.interactiveConfiguration` after
  `start.effort` and `sandbox.versionRefusal` after `sandbox.readVersion` in the test of the members of the contract,
  renamed from thirty-three to thirty-six members (R3, R5)
- [x] In the same file, add tests of OpenCode's members: `start.effort('m', 'high')` gives
  `{ model: 'm#high', options: [] }` and every other harness's gives the model unchanged with its options of today;
  `start.effortRefusal` gives a message for `openai/gpt-6.2-sol#high` that names the model and the variant, and
  `undefined` for `openai/gpt-6.2-sol`, and every other harness's gives `undefined` for both;
  `wrappers.ownAgents` is `build`, `plan`, `general`, `explore`, `compaction`, `title` and `summary` (R5, R6)
- [x] In the same file, add tests of OpenCode's `start.interactiveConfiguration`: with no `OPENCODE_CONFIG_CONTENT`
  and with an empty one it gives `{"default_agent":"<role>"}`, and with a model `"model"` too; a content that holds
  the bell's `plugins`, a `model` and a `default_agent` keeps `plugins`, and has the kit's role, and the kit's model
  when one is chosen and its own `model` when none is; a content with comments and trailing commas is read; a content
  of `not json`, `[]`, `"x"` and `null` throws a message that names `OPENCODE_CONFIG_CONTENT` and what is wrong; and
  every other harness's gives `undefined` (R5)
- [x] In `tests/agentrite-run.test.mjs`, change the rows of OpenCode in "the argument list of each harness in each
  mode": headless as `run`, `--standalone`, the role, `--model=<model>#<level>` with an effort and `--model=<model>`
  without one, the permission flag, the caller's arguments, `--` and the prompt; interactive as `--standalone`,
  `--auto` with `--skip-permissions`, the caller's arguments, `--prompt` and the prompt, with no `--agent` and no
  `--model`, and `OPENCODE_CONFIG_CONTENT` in the returned environment. The `--prompt` and the prompt of the
  interactive row were taken out again by "The prompt of an interactive start of OpenCode". Change `EFFORTS` to say the
  model and the
  options of each harness, and the written-out rows of OpenCode in "the four rows with nothing of the caller". Every
  other harness's rows are unchanged and return an empty environment (R4, R5)
- [x] In the same file, add to "each argument run does not take is named" that `opencode` with
  `--model openai/gpt-6.2-sol#high --effort low` is refused with the message of `effortRefusal` and the usage, and
  that the same arguments for `claude` are taken. Change `RUN_USAGE` to the new text of `--effort` (R5)
- [x] In the same file, change the end-to-end tests that run `agentrite run` with a fake `opencode` so that the fake
  prints its environment's `OPENCODE_CONFIG_CONTENT` beside its arguments, and expect OpenCode 2's arguments. Add an
  end-to-end test that an interactive start with `OPENCODE_CONFIG_CONTENT` of `[]` exits 1, prints the refusal and
  starts no harness, that a headless start with the same exits as the fake does and gives it the content unchanged,
  and that `--model m#high --effort low` exits 2 and starts no harness (R4, R5)
- [x] In `scripts/agentrite-harness.mjs`, change `start.effort` and add the three members to the type `Harness` and
  to `HARNESS_CONTRACT`, each of kind `function` with its purpose (R3, R5)
- [x] In each module of `scripts/harnesses/`, change `start.effort` to its new signature, and add
  `start.effortRefusal`, `start.interactiveConfiguration` and `sandbox.versionRefusal` as the approach gives them.
  `sandbox.versionRefusal` of OpenCode is written in the next section's tasks, and gives `undefined` until then
  (R3, R5)
- [x] In `scripts/harnesses/opencode.mjs`, add `--standalone` to `start.interactive` and `start.headless` before the
  options, implement `start.effort`, `start.effortRefusal` and `start.interactiveConfiguration`, and drop `scout` from
  `wrappers.ownAgents`, with the comment naming the date of OpenCode 2's list of agents (R4, R5, R6)
- [x] In `scripts/agentrite-run.mjs`, have `parseRunArgs` call `start.effortRefusal` of the harness named when an
  effort and a model are given and the harness is known, and refuse with its message and the usage. Have
  `harnessCommand` take `environment`, give the model through `start.effort`, and leave out the role and the model
  for an interactive start whose `interactiveConfiguration` gives entries, returning them. Change the text of
  `--effort` in `runUsage` to say that OpenCode gets the level joined to its model as `<model>#<level>` and that a
  model which names a variant is not given an effort, wrapped as the other options are. Update the JSDoc (R5, R13)
- [x] In `scripts/agentrite.mjs`, have the command `run` pass `process.env` to `harnessCommand` and spawn with the
  entries it returns over `process.env` (R5)
- [x] In `SETUP.md`, change the row of OpenCode in the table of the harnesses' own agents to OpenCode 2's list (R6)
- [x] Run `npm test`

Commit point 2: `feature-0123 Start OpenCode 2 with its role, model and effort`.

### The version

- [x] In `tests/agentrite-harness.test.mjs`, change the test of OpenCode's `readVersion` to `opencode v2.4.2`,
  `2.4.2`, `opencode v0.0.0-dev-202611270456` and `0.0.0-dev-202611270456`, each with a line after it, which give the
  version, and an empty text and `opencode` alone, which give `undefined`. Add tests of OpenCode's
  `sandbox.versionRefusal`: `1.19.6` and `1.0.0-beta.1` are refused, with a message that names the version, the
  origin, that the kit needs OpenCode 2, and the three ways out of R3; `2.0.0`, `2.4.2` and `0.0.0-dev-202611270456`
  are not. Add that every other harness's refuses none, and that OpenCode's `sandbox.install` is
  `{ from: 'npm', package: '@opencode/cli' }` (R1, R2, R3)
- [x] In `tests/agentrite-sandbox.test.mjs`, add tests of the form `refusal`: it prints OpenCode's refusal of
  `1.19.6` from each origin and exits 0, prints nothing for `2.4.2`, and prints the usage and exits 2 for an unknown
  harness, an unknown origin or a missing argument (R3)
- [x] In `tests/sandbox-wrapper.test.mjs`, add tests that a start whose project's `sandbox/compose.project.yml` gives
  `OPENCODE_VERSION: 1.19.6`, and one whose host's `opencode --version` prints `opencode v1.19.6`, are refused with
  exit 1 and the message on standard error before any build, run or `npm view`; that a host printing
  `opencode v2.4.2` is taken as `2.4.2`; and that a project whose `agentrite.json` does not name `opencode` starts
  with a host `opencode` of 1.19.6. Change the package `opencode-ai` to `@opencode/cli` in what the tests expect, and
  every fake `opencode` that prints a version below 2 to one of 2 (R1, R2, R3)
- [x] In `scripts/harnesses/opencode.mjs`, set `sandbox.install` to `@opencode/cli`, change `readVersion` as the
  approach gives, and implement `sandbox.versionRefusal`. The message names the version, its origin as
  `sandbox/compose.project.yml` or the host's `opencode`, that the kit needs OpenCode 2, and that one installs
  OpenCode 2, `@opencode/cli`, on the host, gives a version of 2 in `sandbox/compose.project.yml`, or keeps the release
  of the kit before the one that holds OpenCode 2 (R1, R2, R3)
- [x] In `scripts/agentrite-sandbox.mjs`, add the form `refusal <harness> <origin> <version>`, where the origin is
  `project` or `host`, to `USAGE` and to the entry point (R3)
- [x] In `container/sandbox.sh`, in the loop that settles each harness's wanted version, after the version is settled
  and when it has an origin, run the form `refusal` and, when it prints, print that on standard error and exit 1. Say
  so in the comment above the loop (R3)
- [x] In `tests/harness-versions.test.mjs`, change the samples that name `opencode-ai` to `@opencode/cli`, keeping one
  of each form (R1)
- [x] Run `npm test`

Commit point 3: `feature-0123 Install OpenCode 2 in the sandbox and refuse OpenCode 1`.

### The sandbox

- [x] In `tests/bell.test.mjs`, change the tests of the plugin to the directory: its module's default export has an
  `id` and a `setup`, and `setup` given a `ctx` whose `event.subscribe({ types })` yields fake events subscribes to
  `session.execution.succeeded`, `session.execution.failed` and `permission.asked`, runs the stand-in script of the
  directory above it once for each, and resolves and prints nothing when the script fails. Change the test of the
  mounts and the environment of the bell to the directory's mount and to `OPENCODE_CONFIG_CONTENT` naming it under
  `plugins` (R10)
- [x] In `tests/agentrite-harness.test.mjs`, change the test that `container/harnesses/` holds the files each harness
  mounts so that a mount of a directory accounts for every file under it (R10)
- [x] Find which file of the plugin's directory OpenCode 2.4.5, the latest then, loads, and in which form `plugins`
  names the
  directory, a path or a `file://` address, by loading the plugin in `./sandbox-dev.sh` with the pin of R14 and
  reading OpenCode's log. The choice has to be one under which OpenCode logs no failure to load the plugin, and under
  which the bell rings at the end of a turn. Record the finding in `record.md` (R10)
- [x] Remove `container/harnesses/opencode/bell-plugin.js` and write `container/harnesses/opencode/bell-plugin/` with
  the module, and a `package.json` only when the previous task found that OpenCode needs one. Its comment says what
  the old file's said, with the events of OpenCode 2. In `scripts/harnesses/opencode.mjs`, change `sandbox.bell` to
  mount the directory at `/etc/agentrite/bell/opencode-plugin` and to name it in `OPENCODE_CONFIG_CONTENT` under
  `plugins`, in the form the previous task found (R10)
- [x] In `tests/sandbox-wrapper.test.mjs` and `tests/agentrite-sandbox.test.mjs`, change what the tests expect of the
  bell's mount and environment and of the kit's configuration of OpenCode, `"update": "disable"` in the place of
  `"autoupdate": false`, in the file that holds the host's local providers too (R10, R11)
- [x] In `container/harnesses/opencode/opencode.json`, replace `"autoupdate": false` with `"update": "disable"`, and
  change the comment of `sandbox.updates` in `scripts/harnesses/opencode.mjs` to the new key (R11)
- [x] In `container/Dockerfile`, add `ripgrep` to the packages of the base stage and say in the comment above them that
  it is there for OpenCode's `grep` tool, which would download it otherwise. Add to a test of the Dockerfile, in
  `tests/bell.test.mjs` or the test that reads the Dockerfile already, that the base stage installs `ripgrep`, and to
  the allowlist's tests that `github.com` is not among the hosts of OpenCode (R12)
- [x] Run `npm test`

Commit point 4: `feature-0123 Ring the bell, turn updating off and give rg to OpenCode 2 in the sandbox`.

### The documents

- [x] `COMMANDS.md`, "agentrite run": `--effort` gives OpenCode the level joined to its model, `--model=<id>#<level>`,
  and a model that names a variant after a `#`, given with `--effort`, is refused with exit 2; every start of OpenCode
  gets `--standalone`; an interactive start of OpenCode gives the role and the model in `OPENCODE_CONFIG_CONTENT` as
  `default_agent` and `model`, keeping what the variable holds, and is refused with exit 1 when the variable is no JSON
  object once its comments and trailing commas are taken out, while a headless one passes it on as it is; "What the
  harness is given" says the same; an interactive session of OpenCode that the command resumes keeps the role, the
  model and the effort it was saved with, whatever the run gives (R4, R5, R13)
- [x] `COMMANDS.md`, "sandbox.sh": the refusal of a version of OpenCode below 2 among the refusals that exit 1 (R3,
  R13)
- [x] `SANDBOX.md`: the versions of OpenCode in "Holding a harness version" and in the label to versions of 2; that
  of what `opencode --version` prints, as `opencode v2.4.2`, the version is the word after the `v`; the bell of
  OpenCode at each turn that ends or fails and each permission asked; the kit's configuration of OpenCode holding
  `"update": "disable"`; OpenCode's login kept in `<logs>/.local/share/opencode/opencode.db`; the login without a
  callback as a command that OpenCode 2.4.2's `opencode auth login` takes, found from its `--help` in the sandbox and
  checked to print an address and a code; and, beside `./sandbox.sh --connect 0029 opencode`, that a command of
  OpenCode the developer starts, as that one or `opencode session list`, is not given `--standalone` by the kit and
  works through OpenCode's shared background server. The refusal of OpenCode 1 is not described there, since its
  message names why and what to do (R13)
- [x] `CONTRIBUTING.md`, "Adding a harness": `start.effort` in its new signature, with OpenCode's model joined to its
  level; `start.effortRefusal`, `start.interactiveConfiguration` and `sandbox.versionRefusal`; `start.role` saying that
  OpenCode takes `--agent` headless and its configuration in a session; and, among what the kit knows of a harness
  outside its module, that a program a harness needs in the sandbox is a package of the image, which names no harness,
  as `ripgrep` for OpenCode (R13)
- [x] `ORCHESTRATOR.md`: OpenCode 2's error of a refused call (R8, R13)
- [x] `WORKFLOWS.md`: `opencode --agent reviewer` and `opencode --agent security-reviewer`, which OpenCode 2's
  terminal client refuses, become `npx agentrite run reviewer opencode 0007` and
  `npx agentrite run security-reviewer opencode 0007`, and the sentence after the base flow that says its steps do not
  use `agentrite run` says that step 6 does. Log this reading in `record.md` (R13)
- [x] Search the documents, the help texts of the commands and the comments of the code for `--variant=`,
  `opencode-ai`, `autoupdate`, `session.idle`, `auth.json` of OpenCode, `bell-plugin.js` and versions of OpenCode
  below 2, and change each that gives them as what the kit uses. The records of `changes/` and `CHANGELOG.md` are left
  as they are (R13)
- [x] Run `npx agentrite wrap` on the Markdown changed, and `npm test`

Commit point 5: `feature-0123 Describe OpenCode 2 in the documents`.

### The prompt of an interactive start of OpenCode

Added after the spec was corrected on the human's decision, since OpenCode 2's terminal client sends a `--prompt` on
`build` before it has read the agents (R5). A member of the contract says which harness takes no prompt at the start of
a session, and the command `run` prints the prompt and waits for Enter before it starts such a harness.

- [x] In `tests/agentrite-harness.test.mjs`, add `start.typedPrompt` after `start.interactiveConfiguration` in the test
  of the members of the contract, renamed to thirty-seven members, with the kind `boolean`, which the test's reading
  of a kind gives for `true` and `false`; and a test that OpenCode's `start.typedPrompt` is `true` and every other
  harness's `false`, and that OpenCode's `start.interactive(['--auto'], 'p')` is `['--standalone', '--auto']` (R5)
- [x] In `tests/agentrite-run.test.mjs`, change OpenCode's interactive rows, `STARTED` and the expected arguments of
  "run specifier" to give no `--prompt` and no prompt; have `harnessCommand` return `typed`, the prompt as the harness
  would have been given it, for an interactive start of OpenCode, and `undefined` for a headless one and for every
  other harness; change "every harness the kit has holds a row for each mode" to find the prompt in `typed` where it
  is not the last argument; and have the end-to-end tests expect, before what the fake prints, the lines that give the
  prompt and ask for Enter, with the fake started once standard input ends (R5)
- [x] In `scripts/agentrite-harness.mjs`, add `start.typedPrompt` to the type `Harness` and to `HARNESS_CONTRACT`
  with the kind `boolean` and its purpose, and `boolean` to the kinds the contract names (R5)
- [x] In each module of `scripts/harnesses/`, add `start.typedPrompt`: `true` for OpenCode, whose
  `start.interactive` gives no `--prompt`, with a comment that names OpenCode's issue 63192, and `false` for the
  others (R5)
- [x] In `scripts/agentrite-run.mjs`, have `harnessCommand` return `typed` and update its JSDoc; in
  `scripts/agentrite.mjs`, have the command `run` print, when `typed` is given, that the harness is not given the
  prompt at its start, the prompt, and that Enter starts it, and read standard input up to a line break or its end
  before it starts the harness (R5)
- [x] `COMMANDS.md`, "agentrite run", and `CONTRIBUTING.md`, "Adding a harness": an interactive start of OpenCode
  gives no `--prompt`, the command prints the prompt and waits for Enter, and the prompt is given as the first
  message; and `start.typedPrompt` (R5, R13)
- [x] Run `npx agentrite wrap` on the Markdown changed, and `npm test`

Commit point 6: `feature-0123 Have the developer give an interactive start of OpenCode its prompt`.

## Verification

Done with OpenCode 2.4.2, or the latest of `@opencode/cli` then, given to `./sandbox-dev.sh` by
`OPENCODE_VERSION: <version>` in the working copy's `sandbox/compose.project.yml`, which is not committed and is taken
out once the checks are done, and with a log directory of the sandbox of its own and not the developer's, by
`XDG_DATA_HOME` pointed at a scratch directory for the starts of `./sandbox-dev.sh`, since the wrapper puts the log
directory under it. Each check is logged in `record.md` with the versions it ran with (R14).

- [x] Before the pin, a start of `./sandbox-dev.sh` with `OPENCODE_VERSION: 1.19.6` in `sandbox/compose.project.yml`
  is refused before anything is built, with the message of R3
- [x] `npx agentrite orchestrate` with a definition of one step in OpenCode on a model with an effort, whose prompt has
  it call the shell and read a file, run with `--follow`: the followed output shows the call of the shell and the path
  of the file
- [x] A run whose step is stopped for the human and resumed: the step is resumed with its session, as OpenCode's
  database records it
- [x] A run without `--skip-permissions` whose step makes a call that OpenCode refuses: the run ends, and its stop
  reports the call
- [x] A run whose step names an unknown model: the run reports OpenCode's error, `Model unavailable: ...`
- [x] `agentrite run` with `--model <model>#high --effort low` exits 2; an interactive start with
  `OPENCODE_CONFIG_CONTENT=[]` exits 1 and starts no OpenCode; a headless start with it starts OpenCode
- [x] The terminal client started by `npx agentrite run` in a role of the project's, with a model, an effort and
  `--skip-permissions`, in the sandbox: the session runs in that role, on that model and variant, as OpenCode's
  database records them; the prompt the command prints, given as the first message, runs in that role; the colours are
  right; the bell rings when a turn ends; a login holds into a new container. The human makes the checks of the colours
  and the bell, or the record says who made them
- [x] The terminal client started by `npx agentrite run` on the host, with OpenCode 2 installed in a scratch
  directory and the home and the XDG directories of its runs pointed at a scratch directory, in a role, with a model
  and an effort, as OpenCode's database records them
- [x] The pin is taken out of `sandbox/compose.project.yml`, and `git status` shows the file unchanged
- [x] `npm test` and `npm run check-changes` pass

## Commit Points

- [x] `feature-0123 Read the events of OpenCode 2`
- [x] `feature-0123 Start OpenCode 2 with its role, model and effort`
- [x] `feature-0123 Install OpenCode 2 in the sandbox and refuse OpenCode 1`
- [x] `feature-0123 Ring the bell, turn updating off and give rg to OpenCode 2 in the sandbox`
- [x] `feature-0123 Describe OpenCode 2 in the documents`
- [x] `feature-0123 Have the developer give an interactive start of OpenCode its prompt`
- [x] `feature-0123 Record the checks of OpenCode 2`
