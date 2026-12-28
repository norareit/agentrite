---
kind: task
status: implemented
timestamp: 2026-12-22T12:46:55Z
---

# 0210 SANDBOX.md, SETUP.md and CONTRIBUTING.md say what is true

Correct `SANDBOX.md`, `SETUP.md` and `CONTRIBUTING.md` in fifteen places where they say something else than the code or
the repository holds, leave out part of it, or hold what a rule of `standards.project.md` keeps out. An audit of the
repository against its own rules found the places, and each was checked against the tree at `f955341d`. In each the code
does what is intended, so only the documents change.

Item 10 removes text from `SANDBOX.md`. Approving this record is the human's explicit approval, which `standards.md`
asks for, of removing the five passages that item names, and of no other removal.

## What will be true

Each item names the section it is about, and says what that section states once the task is done.

**`SETUP.md`**

1. **"Adding a role", who runs an extra role**. The kit does not read from a role file at which moment the role runs. An
   extra role is run at its moment in one of two ways: by the orchestrator, where the project's own definition holds a
   step of that role, at the place the step has there, or by the human, who dispatches it in a session of the harness or
   with `npx agentrite run <name> <harness> <unit>`. The section points to "With roles and a definition of the project's
   own" of `WORKFLOWS.md` for the first. It no longer says that the kit does not yet run an extra role at its moment
2. **"How the kit's instructions reach an agent", the number of files**. The introduction announces as many files as the
   list below it holds, which is six: `AGENTS.md`, `CLAUDE.md`, `opencode.json`, `.codex/config.toml`,
   `.junie/AGENTS.md` and `.agents/AGENTS.md`. The "five files" of the notice on the kit's `standards.md`, further down,
   are right and stay
3. **The same section, the import in `.agents/AGENTS.md`**. The example of an import that `init` writes is
   `@[process.md](../node_modules/agentrite/process.md)`: the label is the file's name with its extension
4. **"The project's settings", who reads `agentrite.json`**
   * In the table of the keys, "What reads it" names for `harnesses` also `orchestrate`, for `roles` also `log` and
     `orchestrate`, and for `wrapWidth` also `log`, `approve`, `cancel` and `complete`. The readers it names today stay
   * The bullet that lists the commands that read the file names `agentrite log` among those that read and judge the
     whole file. It says that `agentrite wrap`, and so the `pre-commit` hook, reads the file too, and judges `wrapWidth`
     and no other key
   * The bullet after it, by which a command refuses a file for a key it does not use, does not claim that of `wrap`

**`SANDBOX.md`**

5. **The contents list at the top**. It has an entry for every `##` heading of the document, in their order, each a link
   to its heading. Today two are missing: "Two implementations of one unit", which goes between "Two agents on one unit"
   and "Running on the tree as it is", and "The bell", between "The status line" and "The local model server"
6. **"What the sandbox defends against", the table of what of the host is reachable**. The table holds these five rows
   besides those it has:

   | Of the host | Mounted | In `SANDBOX.md` |
   |---|---|---|
   | Claude Code's token, in a project that names `claude`, when its file holds one | No | "Where things are kept on the host" |
   | Junie's token, in a project that names `junie`, when its file holds one | No | "Where things are kept on the host" |
   | Copilot CLI's token, in a project that names `copilot`, when its file holds one | No | "Where things are kept on the host" |
   | Of the developer's Claude Code settings, the number `cleanupPeriodDays` alone, in a project that names `claude`, when `~/.claude/settings.json` holds it | No | "Where things are kept on the host" |
   | The directories given with `--mount` | Read-write, or read-only with `:ro` | "Running on the tree as it is" |

   "No" means here what it means in the row of the OpenCode configuration: the host's own file is not mounted, and only
   the value reaches the container
7. **"Holding a harness version", where the latest version is learned**. The npm registry is named as the source for
   Claude Code, OpenCode, Codex and Copilot CLI, and no longer for "the other harnesses". Junie's source stays as the
   same bullet gives it, and Antigravity CLI's as "Antigravity CLI" below it gives it, the vendor's manifest
8. **"Adding software to the sandbox", what the project's Dockerfile must not do**
   * The bullet on installing or upgrading a harness holds for every harness of the kit, and not for Claude Code and
     OpenCode alone. Its reason and its remedy stay, and holding a version is for a harness other than Antigravity CLI
   * The bullet on variables names what keeps each harness from updating itself: `DISABLE_AUTOUPDATER` and
     `DISABLE_UPDATES` for Claude Code, `OPENCODE_CONFIG` for OpenCode, `JUNIE_SKIP_UPDATE_CHECK` for Junie,
     `AGY_CLI_DISABLE_AUTO_UPDATE` for Antigravity CLI and `COPILOT_AUTO_UPDATE` for Copilot CLI, and for Codex no
     variable but the kit's file mounted read-only at `/etc/codex/managed_config.toml`. Each is given to every run of a
     project that names the harness, and stands above what the file sets
9. **"Where things are kept on the host", what the log directory and a variant's home hold**
   * Where the section says what goes with the log directory when it is removed, and where "The home volume" says which
     logins are in the log directory and not in the volume, the logins named are those of OpenCode and Codex,
     Antigravity CLI's `.gemini/antigravity-cli/antigravity-oauth-token` and what Junie keeps in
     `.junie/secure_credentials.json`
   * In the table at the top of the section, the row of a variant's home gives both of its paths, the directory
     `<data>/agentrite/<name>/variants/<branch>` and the file `<data>/agentrite/<name>/variant-logins/<branch>`, the
     record of
     the logins and settings the variant was given, and says that `rm -rf` of both removes it, as "A variant's home"
     below says already
10. **Refusals whose message says why and what to do**. These five passages are gone, since a rule of
    `standards.project.md` keeps the description of such a refusal out of `SANDBOX.md`. What stands beside each stays,
    with no other change than joining the sentence needs:

    | Section | What goes | What stays |
    |---|---|---|
    | "Before the first run" | "The wrapper refuses to run with uid or gid 0, because the agent inside the sandbox would then be root too." | Never run it with `sudo`, and add the user to the `docker` group when Docker needs elevated permissions |
    | "Two implementations of one unit" | The bullet "Two runs of one variant are refused as two unit runs of one branch are, and the message names `--connect`" | That a variant is a unit run of its branch, for which "Running a unit" says that two runs never work on one branch, and the bullet on `--connect` with `--variant` |
    | "Reaching more hosts" | ", and a start refuses a file that sets one" | That a project's `sandbox/compose.project.yml` does not set `KIT_ALLOWLIST` nor the build arguments named there, which are the kit's to set |
    | "Holding a harness version", the paragraph after the example | "and whose argument, `AGY_VERSION`, a start refuses" | That a project holds a version for any of its harnesses but Antigravity CLI, which is always the latest release |
    | "Holding a harness version", "Antigravity CLI" | ", and a project's `sandbox/compose.project.yml` that gives `AGY_VERSION` is refused" | That its vendor publishes only the latest release, so neither a project nor the host chooses a version |

    Three other descriptions of a refusal stay as they are, since the specs of implemented units ask for them: that no
    branch is cut for a unit that is `draft` or `implemented`, in "Running a unit" (0116), that a start refuses an image
    that changes the entrypoint, the command, the user or the working directory, in "Adding software to the sandbox"
    (0059), and which values of `cleanupPeriodDays` refuse a start, in "How long Claude Code's sessions are kept" (0092)
11. **"When something goes wrong", "A version of a harness breaks something"**. The reason no longer speaks of "either
    harness" or "both harnesses". It says that the kit needs OpenCode 2 or later, and that otherwise it checks no
    version of any harness for what the list there names. The list stays, and holds for every harness: that each starts
    with the kit's allowlist alone, and that what a run is given does switch its self-update off. The entries on
    OpenCode's login command and on the status line stay as they are. Holding a version, among what to do, is for a
    harness other than Antigravity CLI
12. **"When something goes wrong", two projects whose root directories have one name**. What is seen is said of any
    harness, and not of "either": it continues or lists the other project's sessions. The two projects share every login
    that is in the log directory, those item 9 names, and not OpenCode's alone. The reason and the remedy stay

**`CONTRIBUTING.md`**

13. **"What the repository holds besides the package"**. The table has a row for `logo.svg`, the logo that `README.md`
    opens with
14. **"The kit's own copy of the kit", how the root's `agentrite.json` differs from the installed release's default
    file**. The differences given are all there are:
    * `codex`, `junie`, `agy` and `copilot` added to `harnesses` after the two
    * `modelServer` as `true`, where the default holds `false`
    * `orchestrator` naming this repository's `orchestrator.project.json`
    * in `roles`, the spec-reviewer, which the default holds too, with the path of the working tree's
      `roles/spec-reviewer.md`, and this repository's own roles added after those the default holds. It no longer says
      that the spec-reviewer is added after the kit's five
    * each required key that a unit added after that release, as the section says today
15. **"Trying the working copy's sandbox", the shared log directory**. The two sandboxes share every login that is in
    the log directory, those item 9 names, and not one OpenCode login alone. The section still says that they list and
    continue each other's sessions and share the home of a variant

## How it is checked

* Besides this unit's directory, the unit changes `SANDBOX.md`, `SETUP.md` and `CONTRIBUTING.md` alone
* Each item is compared with the code or the file it is about. For item 10, each message is read in
  `container/sandbox.sh`: that it runs as root, that a run for the branch is under way, that the project's file sets
  what is the kit's to set, and that no version of Antigravity CLI can be held
* But for the five passages of item 10, no statement of the three documents that is true today is removed or changed in
  meaning
* `npm test` and `npm run check-changes` pass. No test is added, since no logic is

## Decisions

* The code stays as it is in each of the fifteen
* **The contents list is held to the `##` headings.** No rule of `standards.project.md` names the list. It was added by
  an amendment of 0037, as links to the `##` headings, and a reader takes a section it leaves out for one that is not
  there. This unit adds no rule for it
* **The row of `--mount` in item 6 goes beyond the values the harnesses are given.** The sentence above the table says
  that nothing else of the host is reachable, and a directory of `--mount` is the widest exception to it, so the table
  would stay false without the row
* **Junie's `secure_credentials.json` is named in item 9** beside the three logins, since the table of what a variant
  shares gives it as a login of Junie's, and it lies in the log directory. Junie's token is not lost with the directory:
  its file is elsewhere on the host. Antigravity CLI's login is named by its file, since its other login file,
  `.config/antigravity/credential-user-scope`, is in the home volume
* **Item 10 takes out the refusal of `sudo` although the record of 0026 lists it.** That task wrote it into `README.md`,
  and 0094 moved it, with its wording, into `SANDBOX.md`. The rule on refusals is the one for `SANDBOX.md`, and the
  instruction, which is what a reader acts on, stays
* **Item 11 states that OpenCode 2 is needed, and not that another version is refused**, since that message says why and
  what to do
* The wording is the implementer's, but for the passages that item 10 quotes and the values the items give

## Beyond the request

Found while the fifteen were checked, and left out unless the human takes them. Each changes `SANDBOX.md` alone.

1. "Reaching more hosts" names three build arguments that are the kit's to set, and leaves out the fourth,
   `HARNESS_INSTALLS`, which item 2 of 0208 adds to `COMMANDS.md`. It costs a word. Without it, a project that sets the
   argument is told so by the refusal of the start
2. The table of item 6 names neither the kit's own files that a start mounts read-only from `node_modules`, as those of
   the bell, nor the `TERM` and `COLORTERM` of the developer's terminal. It costs two rows. Without them, the table says
   less than the sentence above it claims, of things that hold nothing of the developer's
3. "Two implementations of one unit" tells of three more refusals: `--variant` with `--in-place` or `--workdir`,
   `--variant` given twice, and a name of another form. Their messages say why, and what to do at least by the forms
   they print. It costs the removal of three clauses, which needs the human's approval as those of item 10 do. Without
   it, the document describes refusals that its rule may keep out

## Log

- 2026-12-22T12:46:55Z [Claude Code, anthropic/claude-opus-5-6] as the specifier, drafted the task after an audit of the
  repository against its own rules, with the fifteen places each confirmed in the tree at `f955341d`. The status is
  `draft`
- 2026-12-28T14:27:22Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `record.md` in full at
  `917cbd34`. Findings F1, F2, F3 and F4 in
  `.reviews/0210-sandbox-setup-and-contributing-say-what-is-true/spec-review-2026-12-28T142654Z-openai-gpt-6.3-astra.md`
  Could not verify live harness login, cross-project session listing or resumption, or whether each harness honors its
  update settings.
- 2026-12-28T14:35:46Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, revised the record on the spec
  review, the human having decided to fix all four findings. F1: item 6 holds a fifth row, for Claude Code's token,
  which 0211 added after the tree the items were checked at. F2: item 9 gives a variant's `variant-logins/<branch>` as a
  file. F3: item 8 keeps the remedy of holding a version for a harness other than Antigravity CLI. F4: item 9 names
  Antigravity CLI's login by its file, the other login file being in the home volume. The status is
  `draft`
- 2026-12-28T14:37:06Z [OpenCode, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `record.md` at `429d3289` as a
  delta from `917cbd34`. No findings. Review saved in
  `.reviews/0210-sandbox-setup-and-contributing-say-what-is-true/spec-review-2026-12-28T143651Z-openai-gpt-6.3-astra.md`
- 2026-12-28T14:41:47Z [human] approved the record. The status is `approved`
- 2026-12-28T15:47:12Z [Claude Code, anthropic/claude-opus-5-6] as the planner, found that the task needs no plan: it is
  fifteen independent corrections of `SETUP.md`, `SANDBOX.md` and `CONTRIBUTING.md`, and the record gives the section
  and the content of each, with the checks. All fifteen fit the tree at `b3581b7a`, compared with the code and the files
  they are about. The five passages of item 10 stand in `SANDBOX.md` as quoted, but for their line breaks, and
  `container/sandbox.sh` prints a message for each that says why and what to do. The introduction of item 2 says four
  files today. For item 14, the root's `agentrite.json` lacks no key of the default file of the installed release,
  9.7.0, and has none besides. The full suite and the change check passed before this entry, with the tests that need
  Docker skipped. The status stays `approved`
- 2026-12-28T15:48:17Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, began the work. The status is
  `in-progress`
- 2026-12-28T15:49:52Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, made the fifteen corrections in
  `SETUP.md`, `SANDBOX.md` and `CONTRIBUTING.md` in `fd04ad92`. For item 10, the refusals of a run as root, of a second
  run on a branch, of a kit-set `KIT_ALLOWLIST` or build argument and of `AGY_VERSION` were read in
  `container/sandbox.sh`, and each says why and what to do. On the tree of `fd04ad92`, `npm test` passed with 3573 tests
  passing, none failing and 42 skipped, and `npm run check-changes` passed. No test was added, as the record says. The
  status stays `in-progress`
- 2026-12-28T15:51:54Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at
  `606c1a332464d5f4b1c93852cf2f0a11c8995de7` for merging in a full review. No findings. The review is in
  `.reviews/0210-sandbox-setup-and-contributing-say-what-is-true/review-2026-12-28T155135Z-openai-gpt-6.3-astra.md`. The
  suite and change check passed, with 42 tests skipped. Did not verify live harness logins, session sharing or
  self-update behavior in Docker.
- 2026-12-28T15:52:20Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `606c1a332464d5f4b1c93852cf2f0a11c8995de7` for merging as a full review. Returned `C1`. The findings are in
  `.reviews/0210-sandbox-setup-and-contributing-say-what-is-true/review-2026-12-28T155220Z-openai-gpt-6.2-sol.md`. Did
  not verify Docker-dependent behavior or live harness login, session resumption or self-update.
- 2026-12-28T15:52:48Z [Claude Code, anthropic/claude-sonnet-5-6] as the review-merger, merged the reviews of the unit
  at `606c1a332464d5f4b1c93852cf2f0a11c8995de7` into one. Returned `C1`. Blocking findings: none. The merged review is
  `merged-2026-12-28T155248Z-anthropic-claude-sonnet-5-6.md`,
  of the source reviews `review-2026-12-28T155135Z-openai-gpt-6.3-astra.md` and
  `review-2026-12-28T155220Z-openai-gpt-6.2-sol.md`
- 2026-12-28T15:54:03Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, accepted `C1`, as accepted by the
  definition of the orchestrator, and fixed it in `388abbd6`: in "A version of a harness breaks something" of
  `SANDBOX.md` the exception for Antigravity CLI now stands with holding a version alone, and not after both remedies.
  The finding is settled in documentation, so it has no test. On the tree of `388abbd6`, `npm test` passed with 3573
  tests passing, none failing and 42 skipped, and `npm run check-changes` passed. The status stays `in-progress`
- 2026-12-28T15:55:41Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `c78282d4d2803f28a10193c5c7737a74ce008c11` for merging as a delta review from
  `606c1a332464d5f4b1c93852cf2f0a11c8995de7`. No findings. The review is in
  `.reviews/0210-sandbox-setup-and-contributing-say-what-is-true/review-2026-12-28T155457Z-openai-gpt-6.2-sol.md`. The
  suites passed with 42 tests skipped. Did not verify Docker-dependent behavior.
- 2026-12-28T15:55:52Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at
  `c78282d4d2803f28a10193c5c7737a74ce008c11` for merging as a delta review from
  `606c1a332464d5f4b1c93852cf2f0a11c8995de7`. Verified the correction of `C1`. Returned `C2`. The review is in
  `.reviews/0210-sandbox-setup-and-contributing-say-what-is-true/review-2026-12-28T155533Z-openai-gpt-6.3-astra.md`. The
  suite and change check passed, with 42 tests skipped. Did not run Docker.
- 2026-12-28T15:56:11Z [Claude Code, anthropic/claude-sonnet-5-6] as the review-merger, merged the reviews of the unit
  at `c78282d4d2803f28a10193c5c7737a74ce008c11` into one. Returned `C2`. Blocking findings: `C2`. The merged review is
  `merged-2026-12-28T155610Z-anthropic-claude-sonnet-5-6.md`, of the source reviews
  `review-2026-12-28T155457Z-openai-gpt-6.2-sol.md` and `review-2026-12-28T155533Z-openai-gpt-6.3-astra.md`
- 2026-12-28T15:57:51Z [Claude Code, anthropic/claude-sonnet-5-6] as the implementer, accepted `C2`, as accepted by the
  definition of the orchestrator, and fixed it in `59928ee0`: the entry of the first merge names its merged review by
  its file name. The two entries of the spec-reviewer, each of 121 characters and so over the same limit, lost the
  period after their path, which stays in full since `spec-review-stats.mjs` reads it. The finding is settled in the
  record, so it has no test. On the tree of `59928ee0`, `npm test` passed with 3573 tests passing, none failing and 42
  skipped, and `npm run check-changes` passed. The fix has had no review. The status stays `in-progress`
- 2026-12-28T15:59:27Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at
  `87866d1aad21d5d40d5046dcd8706096c508226a` for merging as a delta review from
  `c78282d4d2803f28a10193c5c7737a74ce008c11`. No findings. The review is in
  `.reviews/0210-sandbox-setup-and-contributing-say-what-is-true/review-2026-12-28T155901Z-openai-gpt-6.2-sol.md`. The
  suites passed with 42 tests skipped. Did not verify Docker-dependent behavior.
- 2026-12-28T15:59:36Z [OpenCode, openai/gpt-6.3-astra] as the reviewer, reviewed the unit at
  `87866d1aad21d5d40d5046dcd8706096c508226a` for merging as a delta review from
  `c78282d4d2803f28a10193c5c7737a74ce008c11`. Verified the correction of `C2`. No findings. The review is in
  `.reviews/0210-sandbox-setup-and-contributing-say-what-is-true/review-2026-12-28T155920Z-openai-gpt-6.3-astra.md`. The
  suite and change check passed, with 42 tests skipped. Did not run Docker.
- 2026-12-28T15:59:49Z [Claude Code, anthropic/claude-sonnet-5-6] as the review-merger, merged the reviews of the unit
  at `87866d1aad21d5d40d5046dcd8706096c508226a` into one. No open findings. Blocking findings: none. The merged review
  is `merged-2026-12-28T155949Z-anthropic-claude-sonnet-5-6.md`, of the source reviews
  `review-2026-12-28T155901Z-openai-gpt-6.2-sol.md` and `review-2026-12-28T155920Z-openai-gpt-6.3-astra.md`
- 2026-12-28T16:01:28Z [human] set the unit to implemented, on the review at `87866d1aad21d5d40d5046dcd8706096c508226a`.
  The status is `implemented`

