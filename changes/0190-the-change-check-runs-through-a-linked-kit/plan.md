# 0190 The change check runs through a linked kit

## Approach

`scripts/check-changes.mjs` decides whether to run by `import.meta.url === pathToFileURL(process.argv[1]).href`, which
fails whenever a directory on `process.argv[1]` is a symbolic link. Unit 0186 added `isEntryPoint(moduleUrl)` in
`container/entry-point.mjs`, which compares the real paths of both sides. The fix replaces the comparison of the change
check with `isEntryPoint(import.meta.url)`, imported from `../container/entry-point.mjs`, as `scripts/agentrite.mjs`
already imports it. `container/` ships whole in the package, and the change check already imports
`../container/exit-after-output.mjs` from there, so the import resolves in an installed, a linked and a copied kit
alike, and every test that copies the kit's `scripts/` into a directory already copies `entry-point.mjs` with
`copySharedModules` of `tests/installed-kit.mjs`.

The five other scripts each hold a function `isMain()` that already resolves links, with the same comparison written
again. Each drops its `isMain()` and its doc comment, calls `isEntryPoint(import.meta.url)` in its place and drops the
imports only `isMain()` used. The scripts at the root import `./container/entry-point.mjs`, those under `scripts/`
import `../container/entry-point.mjs`. Where the doc comment of `isMain()` says why the script is run as a command, as
in `scripts/agentrite-sandbox.mjs` and `scripts/agentrite-settings.mjs`, that reason is kept as a comment above the
`if`, since the code cannot show it. `container/egress-proxy.mjs` is left as it is (non-goal).

The regression tests run the change check as a project runs it: `node node_modules/agentrite/scripts/check-changes.mjs`
with the project as the working directory, by that relative path, in two layouts:

* `node_modules` is a symbolic link to a directory outside the project whose `agentrite` holds a copy of the kit, as a
  git worktree sharing the main checkout's `node_modules`
* `node_modules` is a directory and `node_modules/agentrite` is a symbolic link to a copy of the kit outside the
  project, as `npm link` makes it

The copy of the kit is the working tree's `scripts/` with `cpSync`, the shared modules with `copySharedModules`, and
the instruction files with `copyKitInstructions`, both from `tests/installed-kit.mjs`, so that `readSettings` finds
the kit's files that `agentrite.json` names. The copy lives in a directory of its own made with `temporaryDirectory`,
so that no test writes under the kit itself. The project is `repositoryWithFrozenUnit` of the test file, whose
`node_modules` is ignored by git, with its `node_modules` removed and replaced by the layout.

Before the fix, the tests of a fault and of two arguments fail in both layouts, since the check exits 0 having done
nothing. The tests of a branch with no fault pass before and after.

## Files

- `tests/check-changes.test.mjs`: the regression tests of R2 and the helpers that build the two layouts
- `scripts/check-changes.mjs`: the check of the entry point by `isEntryPoint`, and the import of `pathToFileURL` dropped
- `scripts/agentrite-settings.mjs`: `isMain()` replaced by `isEntryPoint`, the imports of `realpathSync`,
  `pathToFileURL`
  and `fileURLToPath` dropped
- `scripts/agentrite-sandbox.mjs`: `isMain()` replaced by `isEntryPoint`, the imports of `realpathSync` and
  `pathToFileURL` dropped, `fileURLToPath` kept for its use at line 22
- `publish-check.mjs`: `isMain()` replaced by `isEntryPoint`, the imports of `realpathSync`, `pathToFileURL` and
  `fileURLToPath` dropped, together with the `node:url` import that is then empty
- `startup-context.mjs`: `isMain()` replaced by `isEntryPoint`, the imports of `pathToFileURL` and `fileURLToPath`
  dropped, together with the `node:url` import that is then empty, `realpathSync` kept for its use at line 629
- `spec-review-stats.mjs`: `isMain()` replaced by `isEntryPoint`, the imports of `pathToFileURL` and `fileURLToPath`
  dropped, together with the `node:url` import that is then empty, `realpathSync` kept for its uses at lines 357
  and 410

## Tasks

- [x] In `tests/check-changes.test.mjs`, add a helper that makes a copy of the kit in a new directory from
  `temporaryDirectory`: the working tree's `scripts/` copied whole with `cpSync`, `copySharedModules` and
  `copyKitInstructions` of `tests/installed-kit.mjs`. Add a helper that takes `repositoryWithFrozenUnit`, removes its
  `node_modules`, and lays out the kit in one of the two layouts of the approach, given by name, as `'node_modules'` and
  `'agentrite'`. Add a helper that runs `node node_modules/agentrite/scripts/check-changes.mjs` with the given
  arguments, with the project as `cwd` and by that relative path, by `spawnSync(process.execPath, ...)` (R2)
- [x] For each of the two layouts, add three tests, each with the layout in its name: a branch that changes the
  `spec.md` of the implemented unit, by `changeFrozenSpec`, makes the check exit 1 and print `- 0001-example: spec.md`
  on a line of stderr; a branch that adds `notes.md` and touches no unit makes it exit 0 with empty stderr; two
  arguments, the project twice, make it exit 2, print `takes one argument, the repository root` and the line
  `usage: node check-changes.mjs [<repository root>]` on stderr, and print nothing on stdout. Run the file and see that
  the tests of a fault and of two arguments fail in both layouts, and those of no fault pass (R2)
- [x] In `scripts/check-changes.mjs`, import `isEntryPoint` from `../container/entry-point.mjs`, replace the condition
  of the `if` at the end with `isEntryPoint(import.meta.url)`, and drop the import of `pathToFileURL`. Run the file of
  tests and see every test of it pass (R1, R2)
- [ ] In each of `scripts/agentrite-settings.mjs`, `scripts/agentrite-sandbox.mjs`, `publish-check.mjs`,
  `startup-context.mjs` and `spec-review-stats.mjs`, import `isEntryPoint` from the `container/entry-point.mjs` of the
  repository by the relative path that reaches it, remove `isMain()` and its doc comment, call
  `isEntryPoint(import.meta.url)` where `isMain()` was called, and remove the imports the Files section names. In
  `scripts/agentrite-settings.mjs` and `scripts/agentrite-sandbox.mjs`, keep what the doc comment says of why the
  sandbox's wrapper runs the file with `node` as a comment above the `if`. Check with
  `grep -n "argv\[1\]" publish-check.mjs startup-context.mjs spec-review-stats.mjs scripts/*.mjs` that none of them
  but `container/entry-point.mjs` compares `process.argv[1]` any more (R3)

## Verification

- [ ] `node --test tests/check-changes.test.mjs` passes, after the fix, with the six new tests among it
- [ ] `node --test tests/publish-check.test.mjs tests/startup-context.test.mjs tests/spec-review-stats.test.mjs
  tests/agentrite-settings.test.mjs tests/agentrite-sandbox.test.mjs` passes, which shows that the five scripts still
  run as commands (R3)
- [ ] Through a directory link to the repository, as `ln -s "$PWD" /tmp/linked-kit`, each of
  `node /tmp/linked-kit/scripts/agentrite-settings.mjs .`, `node /tmp/linked-kit/spec-review-stats.mjs`,
  `node /tmp/linked-kit/startup-context.mjs --help` and `node /tmp/linked-kit/publish-check.mjs` prints what it prints
  when started by `node <script>` from the repository, and `node /tmp/linked-kit/scripts/agentrite-sandbox.mjs` with no
  arguments exits with the status it exits with when started without the link. Remove the link afterwards (R3)
- [ ] `npm test` passes, the tests that need Docker apart in the sandbox
- [ ] `npm run check-changes` exits 0

## Commit Points

- [x] `bugfix-0190 Test the change check through a linked kit`: the first two tasks, at which the tests of a fault and
  of two arguments fail
- [x] `bugfix-0190 Tell the entry point of the change check through links`: the third task
- [ ] `bugfix-0190 Have the scripts tell their entry point by the shared check`: the fourth task, a change of how the
  five scripts are written and not of what they do
