# 0161 A document of the harnesses

## Approach

`HARNESSES.md` is a new document at the root, shipped in the package. It opens with a table of the harnesses and holds
one `##` section per harness, headed by the harness's `title` and in the order of `HARNESSES` of
`scripts/agentrite-harness.mjs`: Claude Code, OpenCode, Codex, Junie, Antigravity CLI. The table follows the same order.
Each section holds the six `###` headings of requirement 2, in this order and with these words:

1. `### The files in the project`
2. `### Logging in`
3. `### Hosts`
4. `### Its version in the sandbox`
5. `### Running it`
6. `### What is particular to it`

The document holds no other `##` heading, so that a test can read the sections as the `##` headings. A heading
repeated across sections gets GitHub's anchor with `-1`, `-2` and so on. Links into the document therefore go to the
harness's `##` section, as `HARNESSES.md#junie`, and name the heading in words, as "Logging in" of Junie's section.

The text of requirement 4 moves into the sections in one commit, together with the new document, so that it is never in
two places. In the same commit every pointer to the moved text is turned towards `HARNESSES.md` (R7). The junie note in
`scripts/harnesses/junie.mjs` names `HARNESSES.md`. The tests come first: a new document test, the document added to
the link test and the package test, and the note's new text in the harness test.

Two readings of the spec are built. Each is the only one that works, and the implementer logs each in one line of
`record.md`:

* The Junie entry of "Logging in" of `SANDBOX.md` on the question of importing the configuration of Claude Code or
  Codex does not say how Junie is logged in, so requirement 4 does not move it, and "No other text moves" keeps it
  there. Junie's section names the question under "What is particular to it" in its own words and points to the entry,
  as requirement 5 lets it
* This repository's own `sandbox/compose.project.yml` keeps its comment that names `SANDBOX.md`. The root is a project
  of the installed release, whose package holds no `HARNESSES.md`, and "The kit's own copy of the kit" of
  `CONTRIBUTING.md` has the root's files change only when the repository moves to the release that holds the change.
  The template `templates/project/sandbox/compose.project.yml`, which a project gets, changes (R7)

BTR1 and BTR2 are not decided and are not built.

### What each section is written from

Requirement 3 holds each statement to the kit as it is, so each section is written from these sources and from no
memory of the harness:

* **The files in the project**: `wrappers.directory` and `instructions.file` of the harness's module, and what
  `instructions.init` and `instructions.refresh` do there, as "How the kit's instructions reach an agent" of `SETUP.md`
  says it per file. The directories are `.claude/agents`, `.opencode/agents`, `.codex/agents`, `.junie/agents` and
  `.agents/agents`, and the files `CLAUDE.md`, `opencode.json`, `.codex/config.toml`, `.junie/AGENTS.md` and
  `.agents/AGENTS.md`. The section says it in a few lines and points to that section for the rest (R5)
* **Logging in**: on the host, what the kit depends on, as the trust that Codex and Junie need for the project's files,
  which "How the kit's instructions reach an agent" of `SETUP.md` gives; in the sandbox, the moved entry of "Logging
  in" of `SANDBOX.md`, and for Junie and Antigravity CLI the moved sections of `SETUP.md`. Where the login is kept is
  said in a few words, pointing to "Where things are kept on the host" of `SANDBOX.md` (R5)
* **Hosts**: the admitted hosts are `sandbox.hosts` of the module, each in a table of two columns, `Host` and `What it
  is for`, in the module's order, with the moved rows of "Reaching more hosts" as the text of the second column. The
  hosts the kit does not admit follow the table, each with what the unit recorded it was for, and the unit that
  recorded it. They are found as the task on hosts below says
* **Its version in the sandbox**: `sandbox.install` and `sandbox.versionArgument` of the module, as "Holding a
  harness version" of `SANDBOX.md` gives them: from the npm package for Claude Code, OpenCode and Codex, from the
  vendor's list of builds for Junie, and the latest release of the vendor's manifest for Antigravity CLI, whose
  `AGY_VERSION` a start refuses. The section points to that section for the rest (R5)
* **Running it**: `start.role`, `start.skipPermissions` and `start.effort` of the module, as the usage of `agentrite
  run` in `scripts/agentrite-run.mjs` and the options of `agentrite run` in `COMMANDS.md` give them, and a model id of
  the harness as that usage gives it: `claude-sonnet-5-5`, `openai/gpt-6.2-sol`, `gpt-6.2-sol`, `gemini-4-neon` and
  `gemini-4-hydrogen`, each under its harness. The section points to `agentrite run` of `COMMANDS.md` (R5)
* **What is particular to it**: the moved statements that fit no other heading, as Junie's anonymous statistics and
  its missing bell, and Antigravity CLI's terms and telemetry; the bell or status line a harness lacks, from "The
  status line" and "The bell" of `SANDBOX.md`; "OpenCode and the host's local providers" of `SANDBOX.md`, pointed to
  from OpenCode's section; Junie's question on importing a configuration; and the limits that a unit recorded and a
  developer meets, each as a pointer to its entry of "When something goes wrong" of `SANDBOX.md` where one exists. A
  heading with nothing under it reads "Nothing."

## Files

- `tests/harnesses-document.test.mjs`: new. The sections, their headings and the table of `HARNESSES.md`
- `tests/markdown.mjs`: new. The one reader the tests share of the fences, headings, sections and tables of a document
- `tests/markdown.test.mjs`: new. The tests of that reader
- `tests/document-links.mjs` and `tests/workflows-document.test.mjs`: read a document with `tests/markdown.mjs`
- `tests/document-links.test.mjs`: `HARNESSES.md` in `DOCUMENTS`
- `tests/package-documents.test.mjs`: `HARNESSES.md` in the list of the documents the package ships, and in the list
  that pins `files` of `package.json`
- `tests/agentrite-harness.test.mjs`: the note of a start without Junie's token names `HARNESSES.md`
- `HARNESSES.md`: new
- `CONTRACTS.md`: the line numbers of the entries that cite `SETUP.md`
- `package.json`: `HARNESSES.md` in `files`
- `scripts/harnesses/junie.mjs`: the note names `HARNESSES.md`
- `SETUP.md`: "Giving Junie its token" and "Logging in to Antigravity CLI" leave, and the two pointers on trust in "How
  the kit's instructions reach an agent" name `HARNESSES.md`
- `SANDBOX.md`: the five entries of "Logging in" and the paragraph on trust and updates leave, its opening points to
  `HARNESSES.md`; the thirteen rows of harnesses leave the table of "Reaching more hosts", which points to
  `HARNESSES.md`; the pointers of "Where things are kept on the host" and of three entries of "When something goes
  wrong" name `HARNESSES.md`
- `templates/project/sandbox/compose.project.yml`: the comment sends the reader of the hosts of each harness to
  `HARNESSES.md`
- `README.md`: a line in "The documents" and a row in "What is here"
- `AGENTS.md`: a row in the table of the documents and a line in the list under it
- `CONTRIBUTING.md`: "Adding a harness" names the section of `HARNESSES.md` with its headings
- `changes/0161-a-document-of-the-harnesses/record.md`: the readings, the hosts found, and the accounting of
  requirement 6

## Tasks

### The tests

- [x] Write `tests/harnesses-document.test.mjs`, which reads `HARNESSES.md` at the root and imports `HARNESSES` from
  `scripts/agentrite-harness.mjs`. Lines inside fenced code are not read as headings, as `headingAnchors` of
  `tests/document-links.mjs` does. Its tests:
    * the `##` headings are exactly the `title` of each harness of `HARNESSES`, in its order, with none left out, none
      repeated and none added (R1, R12)
    * each section, the text from its `##` heading to the next, holds exactly the six `###` headings of the approach,
      in their order, with no other `###` heading (R2, R12)
    * the document's first table stands before the first `##` heading, and its rows, header and separator left out,
      give in the first column the `title` and in the second the `name` in backticks, as `` `claude` ``, of each
      harness of `HARNESSES` in its order, with a third column that is not empty (R1)
  Each assertion's message names the harness or the heading it found wrong
- [x] Add `'HARNESSES.md'` to `DOCUMENTS` in `tests/document-links.test.mjs`, after `'SANDBOX.md'`, and name R12 of
  unit 0161 in the comment above the list (R12)
- [x] Add `'HARNESSES.md'` to the list of documents of the test `the package ships ${document}, as a file at the root`
  in `tests/package-documents.test.mjs`, in the list's alphabetical place, and name R9 of unit 0161 in the comment
  above it (R9)
- [x] In `tests/package-documents.test.mjs`, add `'HARNESSES.md'` after `'SANDBOX.md'` to the list of the test
  `package.json keeps the one command and the files the package holds`, with the change of `package.json` (R9)
- [x] In `tests/agentrite-harness.test.mjs`, the expected note near line 1443 reads
  `` `Junie will not be logged in: there is no token in ${TOKEN_FILE}. HARNESSES.md says how to make one and put it
  there` `` (R7)

### The document and the move

- [x] Find the hosts each harness asked for that the kit does not admit. Search every `changes/*/record.md` with
  `grep -n -i 'refused\|not allowlisted' changes/*/record.md` and read each hit that names a host a harness's run asked
  for. Leave out `example.com`, the entrypoint's canary, a host that a module now admits, as `models.opencode.ai` and
  `auth.openai.com` that unit 0015 saw refused, and a host the kit's own tooling asked for rather than the harness. The
  search on the planning tree found these, which the implementer checks against the records and completes:
    * Claude Code: `raw.githubusercontent.com`, `downloads.claude.ai`, `github.com` and
      `http-intake.logs.us5.datadoghq.com`, in unit 0028; `raw.githubusercontent.com` in unit 0027, if its record
      gives it as Claude Code's
    * OpenCode: none
    * Codex: `github.com`, `api.github.com`, `raw.githubusercontent.com`, `files.openai.com`, `ab.chatgpt.com` and
      hosts under `oaiusercontent.com`, as `sdmntprsouthcentralus.oaiusercontent.com`, in unit 0100
    * Junie: `resources.jetbrains.com`, in unit 0129
    * Antigravity CLI: `lh3.googleusercontent.com` and `play.googleapis.com`, in unit 0130
  Check each against the hosts of every module, `grep -rn "host: '" scripts/harnesses/`, so that none is admitted by
  any (R3). Log the hosts found per harness, and the units, in one entry of `record.md` (R2, R3)
- [x] Write `HARNESSES.md`: a title `# The harnesses`, a paragraph that says who it is for and what each section says,
  the table of the harnesses with the columns `Harness`, `Name` and `Logging in`, and the five sections of the approach,
  each with its six headings written from the sources the approach names (R1, R2, R3, R5)
- [x] Move "Giving Junie its token" of `SETUP.md`, its paragraph and its five entries, into Junie's section: the token's
  making, its file and its mode into "Logging in", the statistics and the bell into "What is particular to it". The
  statement that a start without the file goes on and the first run fails is made by the entry "A start prints that
  Junie will not be logged in, and goes on." of "When something goes wrong" of `SANDBOX.md`, so "Logging in" points to
  that entry and does not repeat it. Remove the section from `SETUP.md` (R4, R6)
- [x] Move "Logging in to Antigravity CLI" of `SETUP.md`, its paragraph and its two entries, into Antigravity CLI's
  section: the Google login into "Logging in", Google's terms and the telemetry into "What is particular to it".
  Remove the section from `SETUP.md` (R4, R6)
- [x] Move the five entries of "Logging in" of `SANDBOX.md` that each say how one harness is logged in, those of Claude
  Code, OpenCode, Codex, Junie and Antigravity CLI, into "Logging in" of their sections, each with its exact commands,
  as `codex login --device-auth`, `codex login --with-api-key` and `./sandbox.sh --in-place agy`. The entry of Junie's
  question on importing a configuration stays. Turn the opening sentence of the section into one that says a harness is
  logged in from the sandbox's shell, that the login is kept, and that each harness's section of `HARNESSES.md` says
  how, with a link to `HARNESSES.md` (R4, R6)
- [x] Move the paragraph after those entries, on what Codex and Junie load in every run with no question of trust and
  on their checks for an update, into "Logging in" of Codex's and of Junie's sections, each with its own statements
  (R4, R6)
- [x] Move the thirteen rows of harnesses of the table of "Reaching more hosts" of `SANDBOX.md` into the host tables of
  their sections. The row of the npm registry stays. The sentence before the table says that a harness's hosts are
  admitted only in a project that names it, and that the section of each harness in `HARNESSES.md` lists them, with a
  link (R3, R4, R6)
- [x] Turn every pointer to the moved text towards `HARNESSES.md` (R7):
    * `SETUP.md`, "How the kit's instructions reach an agent": the two places that say the project is trusted in the
      sandbox "as 'Logging in' in `SANDBOX.md` says", for Codex and for Junie, name "Logging in" of that harness's
      section of `HARNESSES.md`
    * `SANDBOX.md`, "Where things are kept on the host", the paragraph of **Junie's token**: "SETUP.md, in 'Giving Junie
      its token', says how it is made" names "Logging in" of Junie's section of `HARNESSES.md`
    * `SANDBOX.md`, "When something goes wrong": the entry of a login that sends the browser back to a port on
      `localhost` sends the reader of the two hosts the kit admits to OpenCode's section of `HARNESSES.md`, not to
      "Reaching more hosts"; the entry of Antigravity CLI's headless run that waits about a minute logs in as "Logging
      in" of Antigravity CLI's section of `HARNESSES.md` says; the entry of a start that prints that Junie will not be
      logged in sends the reader to "Logging in" of Junie's section of `HARNESSES.md`
    * `scripts/harnesses/junie.mjs`, `junieHost`: the note reads `HARNESSES.md says how to make one and put it there`
    * `templates/project/sandbox/compose.project.yml`: the comment above `ALLOWLIST` sends the reader to the kit's
      `HARNESSES.md` for the hosts of each harness, keeping `SANDBOX.md` for the boundary under "Reaching more hosts",
      with the comment's lines no longer than its others
- [x] Search for what still sends a reader to the moved text, and turn each hit that does towards `HARNESSES.md`. A
  hit that sends the reader to the text that stays, as the npm registry, the `ALLOWLIST` or the boundary of egress,
  stays. `CHANGELOG.md` and `changes/` are history and stay (R7):

  ```sh
  grep -rn -e 'Giving Junie' -e 'Logging in to Antigravity' -e '"Logging in"' -e 'logging-in' \
    -e 'Reaching more hosts' -e 'reaching-more-hosts' \
    --include='*.md' --include='*.mjs' --include='*.sh' --include='*.yml' --include='*.json' . \
    | grep -v -e '^\(\./\)\?node_modules/' -e '^\(\./\)\?changes/' -e '^\(\./\)\?CHANGELOG.md:'
  ```

- [x] Add `"HARNESSES.md"` to `files` of `package.json`, after `"SANDBOX.md"` (R9)
- [x] Log in `record.md` one entry that accounts for every paragraph, entry and row that left `SETUP.md` and
  `SANDBOX.md`, each by where it is now: the heading of `HARNESSES.md` it went under, or, for the statement that a
  start without Junie's token goes on and the first run fails, the entry of "When something goes wrong" of
  `SANDBOX.md` that makes it. The two readings of the approach are logged in the same commit (R6)

### The map of the documents

- [x] `README.md`: in "The documents", a line `` [`HARNESSES.md`](HARNESSES.md): what do I do to use a harness with the
  kit, and what is particular to it? `` after the line of `SANDBOX.md`; in "What is here", a row `` `HARNESSES.md` ``
  after that of `SANDBOX.md`, holding that it says for each harness how it is configured and logged in, the hosts it
  is admitted and what is particular to it, its column padded to the table's width. Nothing else of `README.md` changes
  (R8)
- [x] `AGENTS.md`: in the table of "The documents", a row `` `HARNESSES.md` `` after that of `SANDBOX.md`, with the
  reader's question "What do I do to use a harness with the kit, and what is particular to it?" and what goes in it: the
  table of the harnesses, and a section per harness under the same six headings. In the list under the table, a line
  that a unit that adds a harness, or changes what a developer does to use one, the hosts it is admitted or what is
  particular to it, changes `HARNESSES.md` in the same unit (R10)
- [x] `CONTRIBUTING.md`, "Adding a harness": in the list of the places outside the module, an entry
  `**Its section in HARNESSES.md**`, which names its row in the table that opens the document and the six headings of
  its section in their order, written as they are in the document, with "Nothing" where the harness has none. The entry
  "The documents" of
  that list names `HARNESSES.md` as well (R11)

### From the reviews

- [x] Put the reader of a document's fences, headings, sections and tables that the tests share in
  `tests/markdown.mjs`, and test it in `tests/markdown.test.mjs`. The check of `tests/workflows-document.test.mjs` for
  a subheading and the test of the form of the commands in `tests/document-links.test.mjs` go on scanning the text
  themselves (R12)
- [x] Point the line numbers of `CONTRACTS.md` that cite `SETUP.md` at the text each entry means (R7)

## Verification

- [x] `npm test` at the commit point of the tests: the three new tests of `tests/harnesses-document.test.mjs`, the
  package test of `HARNESSES.md` and the harness test of the note fail, and every other test passes
- [x] `npm test` on the final tree: every test passes
- [x] The hosts of each section's table are those of its module, none left out and none added, checked by printing
  them: `node -e "import('./scripts/agentrite-harness.mjs').then(({ HARNESSES }) => HARNESSES.forEach((harness) =>
  console.log(harness.title, harness.sandbox.hosts.map(({ host }) => host).join(' '))))"` and comparing each line with
  the table of its section. No host given as not admitted is printed (R3)
- [x] Every path, option, environment variable and command of `HARNESSES.md` is found in the module of its
  harness, in `SETUP.md`, `SANDBOX.md` or `COMMANDS.md` as they stand, or in the moved text: none is written from memory
  (R3)
- [x] The search of the task on pointers prints no hit that sends a reader to moved text (R7)
- [x] `npm pack --dry-run` lists `HARNESSES.md` (R9)
- [x] `git diff master -- README.md` shows only the line of "The documents" and the row of "What is here" (R8)
- [x] Each paragraph, entry and row removed from `SETUP.md` and `SANDBOX.md` by `git diff master -- SETUP.md
  SANDBOX.md` has its line in the accounting entry of `record.md` (R6)
- [x] `npx agentrite wrap` has run on every Markdown file of each commit before it, and `npm run check-changes` passes
  after the last commit

## Commit Points

- [x] `feature-0161 Test the document of the harnesses`: the four test files of "The tests"
- [x] `feature-0161 Move the text of each harness into HARNESSES.md`: `HARNESSES.md`, `package.json`,
  `scripts/harnesses/junie.mjs`, `SETUP.md`, `SANDBOX.md`, `templates/project/sandbox/compose.project.yml` and the
  entries of `record.md` on the hosts found, the readings and the accounting
- [x] `feature-0161 Name HARNESSES.md in the map of the documents`: `README.md`, `AGENTS.md` and `CONTRIBUTING.md`
