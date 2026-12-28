# CONTRACTS.md cites headings and not line numbers

## Approach

One file changes, `CONTRACTS.md`: each citation of a Markdown file with line numbers takes the heading the table below
gives, and one bullet of the opening says how a citation is read. No code, no test and no other document changes.

The planner looked up the lines of every citation on this branch, which holds unit 0202, and read the text there. Apart
from `C19`, each citation's lines hold the text it means, so `C19` is the only one corrected.

These points shape the work:

- A citation is written as the document already writes one of `COMMANDS.md`: the file in backticks and the heading in
  double quotes, without its `#` signs, as `process.md` "Changes"
- Text under the title of a file and before its first `##` stands under a heading, the title, so R1 and not R3 applies
  to it. This holds for `C12`, `C23` and `C26`, as "Reviewer" of `roles/reviewer.md`
- The one text above a first heading is the frontmatter of `templates/changes/record.md` in `C1`. Line 8, which that
  citation also covers, is the heading `[Change title]` itself
- A `#` line inside a fenced block is no heading, as the example `### F1. Serious. ...` of `roles/spec-reviewer.md`
- `AGENTS.md` in `C12` is cited today without lines. R1 has each citation of a Markdown file name a heading, so it gets
  "Security findings", the section that says who reads a file whose name opens with `security-`
- The citations of `ORCHESTRATOR.md` in `C10`, `COMMANDS.md` in `C32` and `EXTENSIONS.md` in `C33` name headings
  already, and stay as they are
- `templates/project/pre-commit` in `C30` is a script and no Markdown file, and keeps its line number
- No test is planned: the unit adds no logic, and the spec leaves a test of the headings to BTR2. The command under
  "Verification" is run by hand and is not added to the tree

### The headings

A file that is not in the row of an entry keeps its citation. Where a row gives two headings for one file, they are
joined by "and" where the citation joins its lines, and stand each in its own place where the entry cites the file
twice, as in `C12`.

| Entry | File | Cited as |
|---|---|---|
| `C1` | `process.md` | "Changes", once |
| `C1` | `templates/changes/record.md` | the frontmatter and "[Change title]" |
| `C2` | `process.md` | "Changes" |
| `C3` | `roles/reviewer.md` | "Record that you reviewed" |
| `C4` | `roles/reviewer.md` | "Reviewing for merging" |
| `C5` | `roles/review-merger.md` | "Record that you merged" |
| `C6`, `C7`, `C37` | `roles/implementer.md` | "Review findings" |
| `C8` | `roles/reviewer.md` | "Re-reviewing a unit" |
| `C8` | `roles/review-merger.md` | "How you merge" |
| `C9` | `roles/reviewer.md` | "Reporting" and "Reviewing for merging" |
| `C9` | `roles/review-merger.md` | "How you merge" |
| `C10` | `extra-roles/blocking-judge.md` | "What you report" |
| `C11` | `process.md` | "Messages to the human" |
| `C12`, writers | `process.md` | "Changes" |
| `C12`, writers | `roles/reviewer.md` | "Reporting" |
| `C12`, writers | `roles/review-merger.md` | "The merged review" |
| `C12`, writers | `roles/spec-reviewer.md` | "Reporting" |
| `C12`, writers | `extra-roles/security-reviewer.md` | "Reporting" |
| `C12`, writers | `extra-roles/blocking-judge.md` | "Your file" |
| `C12`, readers | `roles/implementer.md` | "Review findings" |
| `C12`, readers | `roles/reviewer.md` | "Re-reviewing a unit" |
| `C12`, readers | `roles/review-merger.md` | "Review-merger" |
| `C12`, readers | `AGENTS.md` | "Security findings" |
| `C13` | `process.md` | "Changes" |
| `C13` | `roles/specifier.md` | "Writing the spec" |
| `C13` | `templates/changes/spec.md` | "Beyond the request" |
| `C13` | `roles/spec-reviewer.md` | "What you look for" |
| `C14` | `SETUP.md` | "Replacing a role or the standards" |
| `C15`, `C30` | `process.md` | "Commits" |
| `C16` | `standards.md` | "Commits" |
| `C17` | `process.md` | "Changes", once |
| `C18` | `templates/changes/plan.md` | "Tasks", "Verification" and "Commit Points" |
| `C19` | `roles/reviewer.md` | "Reporting" |
| `C19` | `roles/planner.md` | "Writing the plan" |
| `C19` | `roles/specifier.md` | "Writing the spec" |
| `C19` | `templates/changes/spec.md` | "Requirements" |
| `C20` | `process.md` | "Changes", once |
| `C21` | `process.md` | "Changes" |
| `C21` | `roles/reviewer.md` | "Record that you reviewed" |
| `C22` | `process.md` | "Changes" |
| `C23` | `SETUP.md` | "Adding a role" |
| `C23` | `roles/reviewer.md` | "Reviewer" |
| `C23` | `extra-roles/blocking-judge.md` | "Blocking judge" |
| `C24` | `extra-roles/security-reviewer.md` | "Accepted risks" and "Accepted risks seen again" |
| `C25` | `roles/reviewer.md` | "Reviewing for merging" |
| `C25` | `SETUP.md` | "Replacing a role or the standards" |
| `C26` | `process.md` | "Process" |
| `C26` | `roles/reviewer.md` | "Reviewer" |
| `C26` | `templates/project/AGENTS.md` | "Development Guidelines" |
| `C27` | `roles/spec-reviewer.md` | "Reporting" for the heading, "A second review" for the delta and "Record that you reviewed" for the entry |
| `C28` | `extra-roles/security-reviewer.md` | "Reporting" and "Record that you reviewed" |
| `C29` | `roles/planner.md` | "Before starting" |
| `C29` | `roles/implementer.md` | "Before starting" |
| `C29` | `process.md` | "Changes" |
| `C31` | `changes/0150-the-context-the-kit-takes-at-start-up/spec.md` | "The contract with harness-telemetry" |
| `C34` | `roles/implementer.md` | "Working the plan" |
| `C36` | `roles/implementer.md` | "Review findings" |
| `C36` | `roles/reviewer.md` | "Re-reviewing a unit" |
| `C36` | `roles/review-merger.md` | "How you merge" |

## Files

- `CONTRACTS.md`: the bullet of the opening on line numbers, and the citations under "Stated at"
- `changes/0213-contracts-cite-headings-and-not-line-numbers/record.md`: the entries

## Tasks

- [ ] In the opening of `CONTRACTS.md`, replace the bullet that opens with `A line number is the one of the commit` by
  the following: A Markdown file is cited by the innermost heading its text stands under, and text above the first
  heading by words, as "the frontmatter" or "the opening". A code file is cited by its name, with line numbers where the
  citation gives them. A line number is the one of the commit this document was last written on. Search for the text
  where a line has moved (R3, R5)
- [ ] Under "Stated at" of `C1` to `C18`, replace the line numbers of each Markdown file by what the table gives, and
  add the heading to `AGENTS.md` in `C12` (R1, R2, R3, R7)
- [ ] In `C19`, do the same, with "Reporting" for `roles/reviewer.md`, where the text that opens
  `Label each finding by its axis` stands, and log in `record.md` that this citation was wrong and is corrected (R1, R2,
  R4)
- [ ] Under "Stated at" of `C20` to `C37`, replace the line numbers of each Markdown file by what the table gives (R1,
  R2, R7)
- [ ] Run `npx agentrite wrap CONTRACTS.md`, and read `git diff --word-diff CONTRACTS.md`: beside the opening, only
  citations of Markdown files change, and every line number of a code file stands as it was (R6)

## Verification

- [ ] Save this outside the repository, as `/tmp/check-citations.mjs`, and run `node /tmp/check-citations.mjs` at the
  root. It prints two lines, both of `C10`, and no other: that entry writes the heading before the file, as "What
  .orchestrator holds" of `ORCHESTRATOR.md`, which the command does not read and which is a heading of that file (R1,
  R2)

  ```js
  import { readFileSync } from 'node:fs';
  const text = readFileSync('CONTRACTS.md', 'utf-8');
  const headingsOf = (path) => [...readFileSync(path, 'utf-8').replace(/^ *```[^]*?^ *```/gm, '')
    .matchAll(/^#+ (.*)$/gm)].map((match) => match[1]);
  for (const entry of text.split(/^## /m).slice(1)) {
    const [id] = entry.split(' ');
    const stated = (/\*\*Stated at\*\*([^]*?)\n\* \*\*/.exec(entry)?.[1] ?? '').replace(/\s+/g, ' ');
    for (const [, path, words] of stated.matchAll(/`([^`]+\.md)`([^`;]*)/g)) {
      const cited = [...words.matchAll(/"([^"]+)"/g)].map((match) => match[1]);
      if (/\d/.test(words.replace(/"[^"]+"/g, ''))) console.log(`${id} ${path}: a line number`);
      if (cited.length === 0) console.log(`${id} ${path}: no heading`);
      for (const heading of cited.filter((name) => !headingsOf(path).includes(name))) {
        console.log(`${id} ${path}: no "${heading}"`);
      }
    }
  }
  ```

- [ ] `git diff --stat` against the commit before the implementation names `CONTRACTS.md` and the unit's documents alone
  (R6)
- [ ] `npx agentrite wrap --check CONTRACTS.md` passes
- [ ] `npm test` passes
- [ ] `npm run check-changes` passes, once the work is committed

## Commit Points

- [ ] `CONTRACTS.md`, whole, with the ticked tasks and the log entry on `C19`. No commit of tests comes before it, since
  none is planned
