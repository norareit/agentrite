---
kind: feature
status: in-progress
timestamp: 2026-12-12T11:07:40Z
---

# 0161 A document of the harnesses

## Log

- 2026-12-12T11:07:40Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, on `master` at `1a5b8f0e`, on the
  human's request for a document `HARNESSES.md` that says for each harness how its user configures it, which hosts it
  adds to the allowlist and what is particular to it. Read the sections of `README.md`, `SETUP.md` and `SANDBOX.md` that
  name the harnesses, the table of the documents in `AGENTS.md`, and the test of the package's files. Wrote `spec.md`,
  with moving the text that is about one harness alone, the same headings in every section, and this unit built before
  0160 as the specifier's choices, which the human has not decided. The status is `draft`
- 2026-12-12T11:17:37Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, the human decided that the text about
  one harness moves into `HARNESSES.md` and leaves the documents it was in, and that this unit is built before 0160.
  Revised `spec.md`: the two decisions name the human's choice, and requirement 18 of unit 0160 now asks for its
  section. The human has not decided BTR1 and BTR2. The status is `draft`
- 2026-12-12T11:36:20Z [Codex, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` in full at
  `3ad34502`. Returned `F1`, `F2`, `F3`, `F4` and `F5`. The findings are in
  `.reviews/0161-a-document-of-the-harnesses/spec-review-2026-12-12T113552Z-openai-gpt-6.3-astra.md`. Checked the
  recorded network observations of units 0129 and 0130 without repeating authenticated harness runs
- 2026-12-12T11:45:20Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, settled the spec review's findings
  with the human. F1: requirements 2 and 3 tell the hosts a section gives as admitted, which are the module's, from
  those it gives as not admitted, which are the ones a unit recorded, with a decision, and BTR1 reads the admitted ones
  alone. F2: a failure is described in `SANDBOX.md` alone, and requirement 6 excepts a statement that an entry of "When
  something goes wrong" makes already. F3: requirement 7 covers whatever sends a reader to a document for moved text, a
  reference by the document's name alone among it, and names the note of a start without Junie's token and the comment
  of the compose template. F4: the human decided that "OpenCode and the host's local providers" stays in `SANDBOX.md`,
  and the list of requirement 4 is complete. F5: the human decided to drop the pointer under "The harnesses" of
  `README.md`, and requirement 8 changes the map and "What is here" alone. The status is `draft`
- 2026-12-12T11:49:34Z [Codex, openai/gpt-6.3-astra] as the spec-reviewer, reviewed `spec.md` and `record.md` at
  `6a64682b` as a delta from `3ad34502`. No findings. The review is in
  `.reviews/0161-a-document-of-the-harnesses/spec-review-2026-12-12T114926Z-openai-gpt-6.3-astra.md`. Checked the
  recorded network observations without repeating authenticated harness runs
- 2026-12-12T11:52:03Z [human] approved the spec. The status is `approved`
- 2026-12-12T11:56:30Z [Claude Code, anthropic/claude-opus-5-5] as the planner, wrote `plan.md` against the tree at
  `48f45ced`, in three commit points: the tests, the new document with the moved text and the pointers to it, and the
  map of the documents. Read the harness modules, the sections of `SETUP.md`, `SANDBOX.md`, `COMMANDS.md`, `README.md`
  and `CONTRIBUTING.md` that the unit touches, the tests of the documents and the records that name the hosts a run
  asked for. Every requirement has a task, and BTR1 and BTR2, which the human has not decided, are not planned. The
  status stays `approved`
- 2026-12-12T11:56:50Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work. The status is
  `in-progress`

## Amendments
