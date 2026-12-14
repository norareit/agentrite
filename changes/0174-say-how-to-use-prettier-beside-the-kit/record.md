---
kind: task
status: implemented
timestamp: 2026-12-14T11:09:07Z
---

# 0174 Say how to use Prettier beside the kit

A project that formats its code with Prettier has to keep it off the Markdown the kit writes and wraps, and no document
of the kit says so. Such a project finds out from a file that changes back, or from a commit the `pre-commit` hook
refuses.

What happens was tried with Prettier 3.10.3 on a project freshly set up with the kit's release 9.5.0:

* With `proseWrap` set to `never`, Prettier joins the three `@` lines of `CLAUDE.md`. Set to `always`, it joins none at
  a `printWidth` of 40, two at 60 and at its default of 80, and all three at 83. `refresh` then says that `CLAUDE.md`
  does not load the kit's instructions, and does not repair it
* With its default settings, Prettier changes `.agentrite/instructions.md`, `AGENTS.md` and `CLAUDE.md`, the last two in
  their list markers only. `refresh` writes the first back each time. The wrapping is not affected
* With `proseWrap` set to `never`, or to `always` with a `printWidth` of 140, above `wrapWidth`,
  `npx agentrite wrap --check` refuses what Prettier wrote
* With `*.md` in the `.prettierignore` at the root, none of this happens, unless Prettier is run from a subdirectory
  without `--ignore-path`, as by the npm script of a workspace package
* Without plugins, no file of another kind was changed back by `refresh`. With one for shell or TOML and `endOfLine` set
  to `crlf`, `sandbox.sh` or the Codex wrappers were

IntelliJ and VS Code were not tried. The sources of their Prettier plugins, read on 2026-12-14, look for
`.prettierignore` from the file or the workspace folder, and not from a working directory. Each uses the first it finds.

The task adds this section to `SETUP.md`, directly after "Git hooks", and changes nothing else:

````markdown
## Using Prettier or another formatter

A project that uses Prettier keeps it off Markdown, with this line in the `.prettierignore` at its root:

```
*.md
```

By default, Prettier uses one `.prettierignore` at a time: the `prettier` command takes the one in the directory it runs
in, and the plugins of IntelliJ and VS Code search for one. Run the command at the root, or pass the file with
`--ignore-path`. A project with more than one such file puts the line in each.

`npx agentrite wrap` wraps the Markdown of the project, and the `pre-commit` hook checks it. Without the line:

* Prettier with `proseWrap` set to `always` or `never` can join `@` lines of `CLAUDE.md`, which have to stand on a
  line each. `refresh` then says that `CLAUDE.md` does not load the kit's instructions, and the lines are put back by
  hand
* Prettier changes `.agentrite/instructions.md`, and with some settings the role wrappers too, and `refresh` writes them
  back
* Prettier with `proseWrap` set to `never`, or to `always` with a `printWidth` above `wrapWidth`, writes lines that the
  `pre-commit` hook refuses

Another formatter that changes Markdown is kept off it in the same way, by its own settings. Without plugins, Prettier
changes no other file that `refresh` writes back.

A sandbox-only project does not need the line: the kit writes no Markdown there and checks none.
````

Decided in writing the record:

* The section advises to ignore all Markdown, and not a list of the kit's files. One line stays true when the kit writes
  another file, and a project loses little by it, since the kit wraps its Markdown
* `init` does not write a `.prettierignore`. The kit does not know whether a project uses Prettier, and the line is
  added once
* Only Prettier was tried, so the section says of other formatters no more than that they are kept off Markdown too

## Log

- 2026-12-14T11:09:07Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on the human's request, after a
  project that is to use Prettier found nothing on it in the documents, wrote the record. The trials were made on
  scratch projects outside the repository. The status is `draft`
- 2026-12-14T11:33:56Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, Reviewed record.md in full at
  6735aa971a5ec998747c5d2fb188a103944ac241. Findings F1, F2 and F3 are in
  .reviews/0174-say-how-to-use-prettier-beside-the-kit/spec-review-2026-12-14T113326Z-openai-gpt-6.2-sol.md. Did not
  check instruction loading in Claude Code or Copilot CLI.
- 2026-12-14T11:40:05Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, revised the record on the human's
  decisions on the spec review at 6735aa97. F1 is fixed: the section says from where the `prettier` command reads
  `.prettierignore`, and that the plugins of IntelliJ and VS Code find it themselves, which the human asked to have
  checked. F2 is fixed by narrowing the sentence on the kit's other files to Prettier without plugins, and F3 by a
  sentence on sandbox-only projects. Two errors the specifier found are corrected: which `@` lines are joined, and that
  `proseWrap` set to `never` too writes lines the hook refuses. The status stays `draft`
- 2026-12-14T11:43:14Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, Reviewed record.md at
  54914e7d4828f4f54dc2c0478ccc92c7896b2281 as a delta from 6735aa971a5ec998747c5d2fb188a103944ac241. Findings F4, F5 and
  F6 are in .reviews/0174-say-how-to-use-prettier-beside-the-kit/spec-review-2026-12-14T114238Z-openai-gpt-6.2-sol.md.
  Checked IDE sources and documentation, without running either IDE. Did not check instruction loading in Claude Code or
  Copilot CLI.
- 2026-12-14T11:45:22Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, revised the record on the human's
  decisions on the delta spec review at 54914e7d. F4 and F5 are fixed by one claim in place of those on npm
  scripts and the root: Prettier uses one `.prettierignore` at a time, and a project with more than one puts the line in
  each. A parent folder outside the project that is opened in VS Code and has a `.prettierignore` of its own is left out
  as too rare to describe. F6 is fixed by saying that the `@` lines can be joined, with the widths in the trials. The
  status stays `draft`
- 2026-12-14T11:49:36Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, Reviewed record.md at
  a1ddf96371adde4fe8badbe0f3443da7a73dcfdf as a delta from 54914e7d4828f4f54dc2c0478ccc92c7896b2281. Finding F7 is in
  .reviews/0174-say-how-to-use-prettier-beside-the-kit/spec-review-2026-12-14T114911Z-openai-gpt-6.2-sol.md. Did not run
  either IDE or check instruction loading in Claude Code or Copilot CLI.
- 2026-12-14T11:52:06Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, revised the record on the human's
  decision on the second delta spec review at a1ddf963. F7 is fixed: the section says that Prettier uses one
  `.prettierignore` at a time by default, since `--ignore-path` can name several. The status stays `draft`
- 2026-12-14T11:52:13Z [human] approved the record. The status is `approved`
- 2026-12-14T11:53:34Z [Copilot, github/gpt-5.6-luna] as the implementer, began implementation on master
- 2026-12-14T11:55:22Z [Copilot, github/gpt-5.6-luna] as the implementer, added the Prettier guidance to SETUP.md; npx
  agentrite wrap SETUP.md --check, npm test (3219 passed, 4 skipped, 0 failed), and npm run check-changes pass
- 2026-12-14T12:08:14Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `05e0a453` in full. Returned
  `C1`. Blocking findings: `C1`. The findings are in
  `.reviews/0174-say-how-to-use-prettier-beside-the-kit/review-2026-12-14T120754Z-openai-gpt-6.2-sol.md`. Did not verify
  runtime behavior in IntelliJ, VS Code, Claude Code, or Copilot CLI.
- 2026-12-14T12:11:53Z [Copilot, github/gpt-5.6-luna] as the implementer, on review finding C1: the implementation was
  committed on master because the human explicitly asked for unit 0174 to be implemented straight on master and not on a
  branch, so this is an exception to the post-approval branch rule of process.md. The implementation commit is not
  rewritten. The status is in-progress
- 2026-12-14T12:15:08Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `0f26281c` as a delta review
  from `05e0a453`. Returned no new findings. Blocking findings: none. The findings are in
  `.reviews/0174-say-how-to-use-prettier-beside-the-kit/review-2026-12-14T121337Z-openai-gpt-6.2-sol.md`. The full suite
  and change check passed.
- 2026-12-14T12:20:03Z [human] set the unit to implemented by force on `master`, without the checks of the review. The
  status is `implemented`

## Amendments
