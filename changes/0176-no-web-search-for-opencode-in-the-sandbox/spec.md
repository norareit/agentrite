# 0176 No web search for OpenCode in the sandbox

## Context

A step of an orchestrator run in which OpenCode tries a web search does its work, returns its outcome and then exits
with 1, so the orchestrator stops the run. The human has to resume it, which runs the step again. A session of another
project reported it. This unit turns web search off for OpenCode in the sandbox for good, rather than until OpenCode
changes.

## Observed behavior

* A headless run of OpenCode in the sandbox whose model calls the tool `websearch` ends with the status 1 and the error
  `Cancelled a request for input this run cannot answer: Web Search`, also when the model went on and gave its answer
* It stopped three orchestrator runs, each in a step of the reviewer that had returned the outcome `done`: 0160 of this
  repository on 2026-12-12, 0009 of agentrite-herdr on 2026-12-11 and 0024 of harness-telemetry on 2026-12-14. In the
  `.orchestrator` directories of the three projects these are the only steps in which OpenCode called `websearch`

## Expected behavior

OpenCode in the sandbox has no web search, and a headless run of it does not fail over one.

## Steps to reproduce

1. In the sandbox, with a home in which OpenCode was never asked about web search, start a headless run of OpenCode with
   `--auto` and a prompt that makes the model search the web
2. The run prints the model's answer and then the error above, and its exit status is 1

## Root cause

OpenCode asks for consent with a form at the first web search, and a headless run has nobody to answer it. OpenCode then
cancels the form and sets the run as failed. `--auto`, which the kit's `--skip-permissions` gives, answers permissions
and not this form. The kit's configuration of OpenCode in the sandbox says nothing of web search, so OpenCode offers the
tool to the model.

Reproduced on 2026-12-14 with OpenCode 2.4.5 and with 2.5.1, the newest release, in a container of this repository's
sandbox image without a network, with a stand-in for the model that calls `websearch` and then answers.

## Fix

The kit's configuration of OpenCode in the sandbox holds `"websearch": false`. Tried in the same container with both
versions: OpenCode did not offer `websearch` to the model, and a model that called it all the same was told there is no
such tool, went on and answered, and the run ended with 0. With 2.4.5 the setting also held against a provider chosen in
the home's and the project's configuration together, and against one chosen in `OPENCODE_CONFIG_CONTENT`.

## Requirements

- R1: OpenCode in the sandbox offers the model no `websearch`, in a headless run and in a session, with and without the
  local providers of the host, and also when the configuration of the home or of the project chooses a provider for it
- R2: A headless run of OpenCode in the sandbox whose model calls `websearch` all the same goes on, and ends with 0 when
  nothing else fails
- R3: A regression test fails when the configuration that OpenCode is given in the sandbox, with local providers or
  without, does not turn web search off. It fails on the configuration as it was before the fix
- R4: The documents on OpenCode and on the sandbox say that OpenCode has no web search there and that a project or a
  developer cannot turn it on, and name the setting where they name what else the kit's configuration of OpenCode holds

## Decisions

- The supported usage: a developer or the orchestrator runs OpenCode 2 in the sandbox, headless or in a session. R1 and
  R2 are checked by a run in the sandbox, and R3 guards the setting, since the tests run no harness
- Web search is turned off for good, and no unit waits to turn it on again. A fix in OpenCode would only keep the run
  from failing: the form would still be cancelled, and so the search refused. A search that works needs a provider,
  which gets the queries, and that provider's host in the allowlist. Whoever wants that asks for a feature of its own.
  The kit neither reports the behavior to OpenCode nor follows it
- What is given up: a developer in a session in the sandbox can no longer answer the form, choose a provider and admit
  its host in the project's `ALLOWLIST`. The setting is in the one configuration that stands above every other, which is
  also what makes it hold for every project. Turning web search off in headless runs alone would keep this, at the cost
  of a second place in which the kit configures OpenCode, for a use nobody has reported
- Rejected: choosing a provider in the kit's configuration. It avoids the form, but every project would admit the
  provider's host and send it the queries of its agents
- Rejected: the orchestrator overlooking this error. It would have to know the message of one harness, and an exit
  status other than 0 is a sound reason to stop
- Limitation: a headless run of OpenCode on the host can fail in the same way, since it uses the developer's own
  configuration, which the kit does not write. A developer who meets it can set `"websearch": false` there

## Non-goals

- Web search of the other harnesses
- OpenCode's tool `webfetch`, which stays as it is and reaches the hosts of the allowlist

## Beyond the request

1. A line in the document on the harnesses that says a headless run of OpenCode on the host can fail over a web search,
   and which setting prevents it. It costs one line. Without it, a developer who meets the failure sees OpenCode's
   error, which names web search, and has to find the setting themselves
