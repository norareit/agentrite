# 0145 A command's output is cut off at 65536 bytes through a pipe

## Approach

One module, `container/exit-after-output.mjs`, holds the end of a command. It lives in `container/` and not in
`scripts/` because two of the scripts that end by `process.exit`, `container/check-commit-message.mjs` and
`container/egress-proxy.mjs`, are copied into the sandbox's image without `scripts/`, and import their neighbours by
`./`, as `egress-proxy.mjs` imports `./sni.mjs`. The scripts of `scripts/` import it as
`../container/exit-after-output.mjs`, which resolves in the package and in this repository alike, since the package
ships `container/` whole. `init` already lets every file of `container/` into the build context by its `.dockerignore`,
read from the directory, so the new file needs nothing there.

The module exports one function, `exitAfterOutput(status)`, which returns `Promise<never>`:

1. For each of `process.stdout` and `process.stderr`, it waits until the stream has taken what was written to it.
   The wait settles at once when `writableLength` is 0 or the stream is destroyed. Otherwise it settles on the first
   of: the callback of `stream.write('', callback)`, which Node calls once everything written before it is taken or
   the write failed, the stream's `close` and its `error`. The `error` listener also keeps a reader that went away,
   an `EPIPE`, from being thrown as an uncaught exception (R1, R2)
2. Once both waits have settled, it calls `process.exit(status)`, so that a handle still open, as a process a step
   left behind, does not keep the command running (R3)

There is no time limit on the wait, as the spec decides.

Every call of `process.exit` in the scripts of the package becomes `await exitAfterOutput(<the same status>)`, or
`return exitAfterOutput(...)` where the call is in a function that is not `async`. These are all of them in the tree:

- `scripts/agentrite.mjs`, the three in the guard of `isMain()` at the end of the file
- `scripts/check-changes.mjs`, the two in its entry
- `scripts/agentrite-sandbox.mjs`, the two in its entry
- `scripts/agentrite-settings.mjs`, the two in its entry
- `container/check-commit-message.mjs`, the three in its entry
- `container/egress-proxy.mjs`, the one of the usage in `main`, which returns there without starting the proxy

Out of scope, as they are not commands of the kit: `publish-check.mjs`, this repository's own, and
`pointers/agentrite-roles/pointer.mjs`, the separate package `agentrite-roles`, which cannot import from the kit.

`relayStandardError` in `scripts/agentrite.mjs` keeps its own wait: it also waits for a step's stream to close, which
the new wait does not, and this unit changes no behavior of it.

## Files

- `container/exit-after-output.mjs`: new, `exitAfterOutput`
- `container/Dockerfile`: copies `exit-after-output.mjs` beside `egress-proxy.mjs` in `/usr/local/lib/egress-proxy/`
  and beside `check-commit-message.mjs` in `/usr/local/lib/agentrite/`
- `scripts/agentrite.mjs`, `scripts/check-changes.mjs`, `scripts/agentrite-sandbox.mjs`,
  `scripts/agentrite-settings.mjs`, `container/check-commit-message.mjs`, `container/egress-proxy.mjs`: end by
  `exitAfterOutput`
- `tests/exit-after-output.test.mjs`: new, the tests of `exitAfterOutput` and the test that no script of the package
  calls `process.exit` but the module
- `tests/agentrite-runs.test.mjs`: the regression test of `runs --json` through a pipe
- `tests/pre-commit-hook.test.mjs`, `tests/sandbox-only-setup.test.mjs`, `tests/sandbox-only.test.mjs`: their stand-in
  installs, which copy `scripts/` or `check-commit-message.mjs` without the rest of `container/`, also copy
  `container/exit-after-output.mjs`

## Tasks

- [ ] Create `tests/exit-after-output.test.mjs`. Each test runs a short Node program, by
  `node --input-type=module --eval`, that imports `exitAfterOutput` from the module by its file URL, keeps a handle
  open by `setInterval` and by a `net` server listening on port 0, writes what the test says and ends with
  `await exitAfterOutput(3)`. The program is run by `spawnSync('bash', ['-c', ...])` with a time limit of 20 seconds,
  the pipeline followed by `exit ${PIPESTATUS[0]}`, so that the status of the shell is that of the program. Tests:
    - 200000 bytes on standard output, piped to `(sleep 1; wc -c)`: the reader counts 200000, the status is 3, and
      `spawnSync` did not reach its time limit (R1, R3)
    - 200000 bytes on standard error, run as `<program> 2>&1 >/dev/null | (sleep 1; wc -c)`: the same (R1, R3)
    - 200000 bytes on standard output, redirected to a file: the file holds 200000 bytes and the status is 3, which
      pins how a file is written now (R1)
    - 200000 bytes on standard output, piped to `head -c 10 >/dev/null`: the program ends before the time limit with
      status 3, and its standard error holds no uncaught `EPIPE` (R2)
- [ ] In the same file, add a test that reads every `.mjs` file under `scripts/` and `container/` and asserts that
  none but `container/exit-after-output.mjs` holds `process.exit(`, so that a script added later ends the same way
  (R1)
- [ ] In `tests/agentrite-runs.test.mjs`, beside the tests of the command under R26, add the regression test of this
  bug: write runs into a temporary project with the file's `writeRun`, enough that `runs --limit 0 --json` redirected to
  a file writes more than 131072 bytes, twice the pipe's buffer, which the test asserts first. Then run the same
  command in that project through `bash -c` piped to `(sleep 1; wc -c)`, and assert that the count equals the size
  of the file and that the command's status, by `exit ${PIPESTATUS[0]}` after the pipeline, is 0 (R4, R1)
- [ ] Run `npm test` and see that only the tests added above fail, the regression test with 65536 bytes or another
  short count
- [ ] Commit the tests
- [ ] Create `container/exit-after-output.mjs` with `exitAfterOutput` as the approach says, with a JSDoc that says
  why it waits and why it still ends by `process.exit`, and the wait for one stream in a helper of the module that is
  not exported (R1, R2, R3)
- [ ] Replace every `process.exit` listed in the approach by `exitAfterOutput` with the same status, importing it in
  each file. In `container/egress-proxy.mjs`, `main` returns after the call, so that the proxy is not started (R1, R3)
- [ ] In `container/Dockerfile`, add `${KIT_CONTAINER}/exit-after-output.mjs` to the `COPY` of `egress-proxy.mjs` and
  `sni.mjs`, and to that of `check-commit-message.mjs`, and say in the comment above the latter that the checker
  takes its end from the file beside it (R1)
- [ ] In the stand-in installs of `tests/pre-commit-hook.test.mjs`, `tests/sandbox-only-setup.test.mjs` and
  `tests/sandbox-only.test.mjs`, copy `container/exit-after-output.mjs` into the install's `container/` as well. Search
  `tests/` for other copies of `scripts/` or of a script of `container/` and do the same there
- [ ] Run `npm test` and see every test pass
- [ ] Commit the code

## Verification

- [ ] `npm test` passes
- [ ] `node scripts/agentrite.mjs runs --json | wc -c` in this repository prints the size that
  `node scripts/agentrite.mjs runs --json > <file>` writes, and so does `runs --limit 0 --json`
- [ ] `node scripts/agentrite.mjs runs --limit 0 --json | head -c 10` ends at once
- [ ] `npm run check-changes` passes
- [ ] `npx agentrite wrap --check changes/0145-output-cut-off-through-a-pipe/*.md` passes

## Commit Points

- [ ] `bugfix-0145 Test that a command's output through a pipe arrives whole`: `tests/exit-after-output.test.mjs` and
  `tests/agentrite-runs.test.mjs`, before the code
- [ ] `bugfix-0145 Wait for a command's output to be taken before it exits`: the module, the scripts that end by it,
  `container/Dockerfile` and the stand-in installs of the tests
