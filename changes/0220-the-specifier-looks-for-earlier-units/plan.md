# The specifier looks for earlier units

## Approach

Two insertions of text, one in the specifier's role file and one in `ROLES.md`, with no code. The section is copied from
R1 of `spec.md` and not retyped, and its wording is not changed.

### Points that are easy to get wrong

* **The section is indented by two spaces in `spec.md`**, since it stands in a list item. The indentation is taken off
  in the role file. Without it the lines are within 120 characters, and `npx rumdl fmt` leaves their breaks as they are
* **The copy the harnesses load is not this file.** The wrappers in `.claude/agents/` and those of the other harnesses
  point to `node_modules/agentrite/roles/specifier.md`, of the installed release. Neither that file nor a wrapper is
  changed: the description in the frontmatter of the role file, which they repeat, stays as it is (R2)
* **No test is written**, as the spec decides, so there is no commit point of tests. The suite passes with the tree as
  it is before the work, and no test names the headings of `roles/specifier.md`
* **A finding against the wording of the section** is put to the human and not fixed, as the spec decides

## Files

- `roles/specifier.md`: the section "Earlier units"
- `ROLES.md`: "What it is given and what it produces" of the section "specifier"

## Tasks

- [ ] In `roles/specifier.md`, insert the section "Earlier units" of R1 between "Writing a task record" and "Writing the
  spec", with one blank line before and after it, and change nothing else in the file (R1, R2, R4)
- [ ] In `ROLES.md`, add this paragraph at the end of "What it is given and what it produces" of the section
  "specifier" (R3, R4):

  ```markdown
  Before it writes a spec, it looks once among the specs under `changes/` for earlier units whose decisions bear on the
  request. The spec names such a unit, and follows its decision or records why it departs from it.
  ```

## Verification

`6bf06d06` is the approval of the spec, the commit the unit's branch was cut from.

- [ ] This command, run at the root of the repository, prints `true`: the role file holds the text of R1, compared with
  every run of white space as one space, directly before "Writing the spec" (R1)

  ```sh
  node -e '
  const { readFileSync } = require("node:fs");
  const words = (text) => text.trim().split(/\s+/).join(" ");
  const spec = readFileSync("changes/0220-the-specifier-looks-for-earlier-units/spec.md", "utf8");
  const section = spec.split("```markdown\n")[1].split("```")[0];
  const role = readFileSync("roles/specifier.md", "utf8");
  console.log(words(role).includes(`${words(section)} ## Writing the spec `));
  '
  ```

- [ ] `git diff 6bf06d06 HEAD -- roles/specifier.md` shows added lines alone, with each list item on a line of its own
  (R1, R2)
- [ ] `git diff --stat 6bf06d06 HEAD` names `roles/specifier.md`, `ROLES.md` and files of the unit's directory, and no
  other file (R2, R4)
- [ ] `npx rumdl check roles/specifier.md ROLES.md changes/0220-the-specifier-looks-for-earlier-units/*.md` finds
  nothing
- [ ] `npm test` and `npm run check-changes` pass

## Commit Points

- [ ] The section in `roles/specifier.md` and the paragraph in `ROLES.md`, in one commit, since `standards.project.md`
  asks for both in the same unit and neither is true without the other
