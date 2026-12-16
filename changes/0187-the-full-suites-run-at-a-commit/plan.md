# The full suites run before a commit, not after every edit

## Approach

The unit replaces one line of the kit's own `standards.md`, at the root of the repository, and changes nothing else
outside the unit's directory. The copy of the kit under `node_modules/agentrite`, which this project loads, is left to
a release, as the spec's non-goals say.

The new rule is the two lines R1 gives, a bullet of "Testing" with its continuation indented by two spaces. They are
written as R1 gives them and then passed through `npx agentrite wrap`, which must leave them as they are, since R1
gives them already wrapped at 120 characters. A difference between the two is a disagreement between the plan and the
tree, and stops the work rather than being corrected by hand.

The change adds no logic, so no test is added: no test of the repository pins the text of "Testing" in
`standards.md`, as a search of `tests/` for the rule and for the section shows. The plan so has one commit point, of
the change itself, gated by the full suites as the new rule asks.

## Files

- `standards.md`: the last bullet of "Testing", "After every change, run the end-to-end tests", is replaced by the
  rule of R1

## Tasks

- [x] In `standards.md`, under "Testing", replace the line `* After every change, run the end-to-end tests` with the
  two lines of R1, word for word, the second indented by two spaces. Leave the first line of the section and its two
  other bullets as they are (R1, R2)
- [x] Run `npx agentrite wrap standards.md`, and confirm by `git diff` that it changed nothing the task above wrote
  (R1)
- [x] Take two of the four spaces before the second line of the rule in `standards.md` off, so that it is indented as
  R1 gives it (R1, C1)

## Verification

- [x] `git diff "$(git merge-base HEAD origin/master)" --stat` lists `standards.md` and files under
  `changes/0187-the-full-suites-run-at-a-commit/` alone, so nothing under `roles/`, `extra-roles/` or `templates/`
  changes (R2)
- [x] `git diff "$(git merge-base HEAD origin/master)" -- standards.md` shows one line removed, the rule of before, and
  the two lines of R1 added, and no other line changed (R1, R2)
- [x] `grep -n "After every change" standards.md` finds nothing, and `grep -n "the full suites before each commit"
  standards.md` finds the new rule under "Testing" (R1)
- [x] `npm test` passes on the final tree
- [x] `npm run check-changes` passes after the last commit

## Commit Points

- [x] `feature-0187 Run the full suites before a commit rather than after every change`: `standards.md`, after
  `npm test` has run on it
