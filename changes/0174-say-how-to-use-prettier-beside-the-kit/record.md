---
kind: task
status: draft
timestamp: 2026-12-14T11:09:07Z
---

# 0174 Say how to use Prettier beside the kit

A project that formats its code with Prettier has to keep it off the Markdown the kit writes and wraps, and no document
of the kit says so. Such a project finds out from a file that changes back, or from a commit the `pre-commit` hook
refuses.

What happens was tried with Prettier 3.10.3 on a project freshly set up with the kit's release 9.5.0:

* With `proseWrap` set to `always` or `never`, Prettier joins two or all three of the `@` lines of `CLAUDE.md`,
  by its `printWidth`. `refresh` then says that `CLAUDE.md` does not load the kit's instructions, and does not repair it
* With its default settings, Prettier changes `.agentrite/instructions.md`, `AGENTS.md` and `CLAUDE.md`, the last two in
  their list markers only. `refresh` writes the first back each time. The wrapping is not affected
* With `proseWrap` set to `never`, or to `always` with a `printWidth` of 140, above `wrapWidth`,
  `npx agentrite wrap --check` refuses what Prettier wrote
* With `*.md` in the `.prettierignore` at the root, none of this happens, unless Prettier is run from a subdirectory
  without `--ignore-path`
* Without plugins, no file of another kind was changed back by `refresh`. With one for shell or TOML and `endOfLine` set
  to `crlf`, `sandbox.sh` or the Codex wrappers were

IntelliJ and VS Code were not tried. The sources of their Prettier plugins, read on 2026-12-14, look for
`.prettierignore` from the file or the workspace folder, and not from a working directory.

The task adds this section to `SETUP.md`, directly after "Git hooks", and changes nothing else:

````markdown
## Using Prettier or another formatter

A project that uses Prettier keeps it off Markdown, with this line in the `.prettierignore` at its root:

```
*.md
```

The `prettier` command reads that file only from the directory it runs in, so run it at the root, as an npm script does,
or pass the file with `--ignore-path`. The Prettier plugins of IntelliJ and VS Code find the file at the root
themselves.

`npx agentrite wrap` wraps the Markdown of the project, and the `pre-commit` hook checks it. Without the line:

* Prettier with `proseWrap` set to `always` or `never` joins `@` lines of `CLAUDE.md`, which have to stand on a line
  each. `refresh` then says that `CLAUDE.md` does not load the kit's instructions, and the lines are put back by hand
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

## Amendments
