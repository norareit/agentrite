---
kind: task
status: draft
timestamp: 2026-12-06T19:55:13Z
---

# 0136 Give OpenCode its prompt at its start again

Unit 0123, which moves the kit to OpenCode 2, gives an interactive start of OpenCode no `--prompt`, since OpenCode 2's
terminal client sends a prompt given at its start on its own agent `build` before it has read the agents, and so not in
the role the kit chose. In its place `agentrite run` prints the prompt, says to give it as the first message, and waits
for Enter before it starts OpenCode. The decision of 0123's spec says that a later unit gives `--prompt` back once
OpenCode has released a fix. This is that unit.

OpenCode's issue is https://github.com/anomalyco/opencode/issues/63192, and the pull request that fixes it is
https://github.com/anomalyco/opencode/pull/63256, open and not reviewed on 2026-12-06. The task is not approved before a
release of OpenCode holds the fix.

The task, once a release holds the fix:

* Give an interactive start of OpenCode `--prompt` and the prompt again, after the options, as it was before 0123
  corrected its spec
* Take out the member `start.typedPrompt` of the harness contract, the notice and the wait for Enter of `agentrite run`,
  and their tests, since OpenCode is the only harness that has it
* Raise the lowest version of OpenCode that the sandbox takes to the release that holds the fix, so that a sandbox never
  starts a terminal client that sends the prompt on `build`
* Change `COMMANDS.md`, "agentrite run", and `CONTRIBUTING.md`, "Adding a harness", to match
* Check in a terminal, in the sandbox and on the host, that the prompt given by `--prompt` runs in the role, as
  OpenCode's
  database records it

## Log

- 2026-12-06T19:55:13Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, wrote the task on the human's request,
  as the unit that the decision of 0123's spec on the prompt of an interactive start of OpenCode names. The status is
  `draft`

## Amendments
