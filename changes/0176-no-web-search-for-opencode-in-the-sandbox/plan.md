# 0176 No web search for OpenCode in the sandbox

## Approach

The fix is one key in `container/harnesses/opencode/opencode.json`. That file reaches OpenCode in both ways a start has:
mounted as it is at `/etc/opencode/opencode.json`, and, with local providers, as the base of the copy that
`opencodeConfiguration` of `scripts/agentrite-opencode-providers.mjs` writes, which spreads the kit's file and adds
`provider` alone. So no code changes, and the setting is written once.

**The tests.** A new `tests/opencode-configuration.test.mjs` reads the kit's real file, as
`tests/claude-managed-settings.test.mjs` does for Claude Code, and holds two tests:

* without local providers: the parsed file has `websearch` equal to `false`
* with local providers: `opencode.sandbox.host`, called with `modelServer: true`, a host file that holds a local
  provider and a `readKit` that reads the real directory `container/harnesses/opencode/`, gives one file whose parsed
  content has `websearch` equal to `false`, and still holds the provider

Two existing files compare the whole configuration a start gives with the real file as its base, and break with the new
key. They get `websearch: false` beside `update: 'disable'`:

* `tests/sandbox-wrapper.test.mjs`, "a start with ... gives OpenCode the host's local providers alone, in the place of
  the kit's file", for `--in-place` and `--workdir`
* `tests/agentrite-sandbox.test.mjs`, "start gives OpenCode the kit's configuration with the host's local providers, in
  the place of the kit's mount"

A full `npm test` with the key added, on `0300135d`, failed in these three cases and nowhere else. `KIT` of
`tests/agentrite-opencode-providers.test.mjs` and `KIT_OPENCODE` of `tests/agentrite-harness.test.mjs` are made-up
inputs of tests on the copying, and stay as they are.

**The documents.** The texts below are the plan's, and are wrapped by `npx agentrite wrap`.

In `SANDBOX.md`, "Reaching more hosts", where a developer who wants a search provider's host admitted looks, a paragraph
before "For a connection that is refused":

```markdown
OpenCode has no web search in the sandbox, in a headless run and in a session: the kit's configuration of OpenCode holds
`"websearch": false`. From OpenCode 2.0.29 on, neither a project nor a developer can turn it on, whatever the allowlist
admits. Below 2.0.29, a provider chosen for it in OpenCode's configuration, the project's or the home volume's, can
bring it back, and the search then reaches only a host the allowlist admits.
```

In `SANDBOX.md`, "The local model server", the sentence that names what the kit's configuration holds becomes "The local
providers are in the kit's configuration of OpenCode, `/etc/opencode/opencode.json`, beside `"update": "disable"` and
`"websearch": false`, for which see "Reaching more hosts"." The rest of the paragraph stays.

In `HARNESSES.md`, two bullets at the end of "What is particular to it" of OpenCode:

```markdown
* It has no web search in the sandbox, where the kit's configuration of it holds `"websearch": false`. From OpenCode
  2.0.29 on, neither a project nor a developer can turn it on. Below 2.0.29, a provider chosen for it in OpenCode's
  configuration can bring it back. See ["Reaching more hosts"](SANDBOX.md#reaching-more-hosts) of `SANDBOX.md`
* On the host, a headless run can fail over a web search. OpenCode asks for consent at the first one, which nobody can
  answer there, and the run ends with 1, also when the model gave its answer. `"websearch": false` in your own
  configuration of OpenCode, `~/.config/opencode/opencode.json`, prevents it
```

`COMMANDS.md` does not name what the kit's configuration of OpenCode holds, and no command, harness, host or form of
`CONTRACTS.md` changes, so the other documents stay. `CHANGELOG.md` is written at the release.

**The check in the sandbox.** R1 and R2 are checked with a stand-in for the model, which needs no network and no Docker.
The planner ran it with OpenCode 2.4.5 in the sandbox, headless and in a session, with and without the key, and it
showed the bug and the fix. The container's own `/etc/opencode/opencode.json` is the installed release's and read-only,
so the changed configuration is given by `OPENCODE_CONFIG`. This does not show that the setting stands above a provider
that a project chooses: that rests on the runs the spec records under "Fix", since it takes the file at its place in
`/etc/opencode`. The stand-in is made in a directory under `/tmp` and not committed:

* A Node HTTP server on `127.0.0.1` that answers `POST /v1/chat/completions` as an event stream and logs, of each
  request, the names in `tools` and the messages of the role `tool`. To a request that has tools and no message of the
  role `tool` it answers with a call of `websearch` with `{"query":"agentrite"}` and the finish reason `tool_calls`, and
  to any other with a text and `stop`
* A configuration made by `opencodeConfiguration` from the text of the kit's file and a provider `stub` with `npm` as
  `@ai-sdk/openai-compatible`, `options` of `baseURL` and any `apiKey`, and one model `m`
* A run with an empty `HOME`, in an empty git repository, with `OPENCODE_CONFIG_CONTENT`, `XDG_DATA_HOME` and
  `XDG_CONFIG_HOME` unset, as `opencode run --standalone --auto --model stub/m "search the web" </dev/null`
* A session in the same surroundings, with `"model": "stub/m"` added to the configuration, as
  `script -qfc "stty rows 40 cols 120; opencode --standalone" <file>`, with the prompt and, a second later, a carriage
  return piped into it some twelve seconds after its start, and a `timeout` around it

## Files

- `tests/opencode-configuration.test.mjs`: new, the regression test on the kit's real file (R3)
- `tests/sandbox-wrapper.test.mjs`, `tests/agentrite-sandbox.test.mjs`: the expected configuration (R3)
- `container/harnesses/opencode/opencode.json`: `"websearch": false` (R1, R2)
- `scripts/harnesses/opencode.mjs`: the comment of `KIT_CONFIGURATION` (R1)
- `SANDBOX.md`: "Reaching more hosts" and "The local model server" (R4)
- `HARNESSES.md`: "What is particular to it" of OpenCode (R4, R5)

## Tasks

- [x] Write `tests/opencode-configuration.test.mjs` with the two tests of "Approach", and see both fail on the
  configuration as it is (R3)
- [x] Add `websearch: false` to the expected configuration in `tests/sandbox-wrapper.test.mjs` and
  `tests/agentrite-sandbox.test.mjs`, and see the three cases fail (R3)
- [x] Add `"websearch": false` after `"update": "disable"` in `container/harnesses/opencode/opencode.json` (R1, R2)
- [x] Say in the comment of `KIT_CONFIGURATION` in `scripts/harnesses/opencode.mjs` why the file turns web search off,
  which the JSON cannot hold: OpenCode asks for consent at the first search, and a headless run, which cannot answer,
  fails (R1)
- [x] Put the two texts of "Approach" into `SANDBOX.md` (R4)
- [x] Put the two bullets of "Approach" into `HARNESSES.md` (R4, R5)

## Verification

- [x] `npm test` passes (R3)
- [x] The headless run of "The check in the sandbox" with the changed configuration: no request offers `websearch`, the
  model is told there is no such tool, and the run prints the answer and ends with 0. With the key taken out it ends
  with 1 and the error of the spec (R1, R2)
- [x] The session of "The check in the sandbox" with the changed configuration: no request offers `websearch` (R1)
- [x] The outcome of both, with the version of OpenCode, is logged in `record.md` (R1, R2)
- [x] `npm run check-changes` passes once the work is committed

## Commit Points

- [x] The new test file and the updated assertions, which fail at this commit: the two new tests and the three cases,
  and nothing else
- [x] The key in `container/harnesses/opencode/opencode.json` and the comment, with which `npm test` passes
- [x] `SANDBOX.md` and `HARNESSES.md`
