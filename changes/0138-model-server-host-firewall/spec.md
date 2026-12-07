# 0138 Make it clear that a local model server needs the host's firewall opened to Docker's networks

## Context

With `"modelServer": true` in `agentrite.json`, the sandbox's own firewall admits the local model server's port on
the host, and the entrypoint logs the server as allowed. On a Linux host whose firewall denies incoming traffic by
default, such as `ufw`, the host still drops the container's requests, and a harness's request to the model hangs
with no error. The developer learns of the host's firewall only from an entry of "When something goes wrong" in
`SANDBOX.md`, after the hang.

Whether a project can reach the server also depends on its Docker network. Docker gives each Compose network a range
from its default pools, `172.17.0.0/16` to `172.31.0.0/16` first and parts of `192.168.0.0/16` once those are taken,
and a network keeps its range until it is removed. A rule that lets one project through can therefore leave another
project out, and a rule wide enough to cover every network can also cover the host's own LAN.

The human wants it to be very clear, to anyone who uses the sandbox with a local model, that this requires opening
the host's firewall to the networks Docker gives the sandbox. How the documents say it is the implementer's to write,
held to the requirements below.

## Requirements

- R1: A developer who sets up a local model server for the sandbox learns, from the part of `SANDBOX.md` that
  describes the local model server, before they meet a failure, that on a host whose firewall denies incoming traffic
  the host's firewall must admit the sandbox's Docker networks to the server's port, and that `"modelServer": true`
  alone does not do this
- R2: From `SANDBOX.md` that developer learns which addresses the sandbox's networks take: that each Compose project
  has a network of its own, drawn from Docker's pools in the order the context gives, kept until the network is
  removed, so that one project may be admitted and another not. They learn how to read the subnet of a project's
  network on the host, with the network's name and where that name comes from, and that removing unused networks,
  as with `docker network prune`, gives the ranges back
- R3: From `SANDBOX.md` that developer learns that a rule which admits a range holding the host's own LAN, as all of
  `192.168.0.0/16` may, opens the server to the LAN as well, and that the rules are to leave out the host's LAN range
- R4: The description of `modelServer` in `SETUP.md` says that admitting the server may also need the host's firewall
  opened, and points to the part of `SANDBOX.md` of R1
- R5: At each start of the sandbox with the server admitted, the entrypoint tries a connection to the server's
  address and port, with a timeout of a few seconds. When it succeeds, the start logs nothing more than it does
  today. When it fails, the entrypoint logs a warning and the start carries on as it would have
- R6: The warning of R5 names the address and port tried, the subnet of the sandbox's own network, and the entry of
  "When something goes wrong" in `SANDBOX.md` that covers it. It tells apart a connection that timed out, which a
  firewall dropping the request gives, from one that was refused or failed otherwise, which a server that is not
  running gives, and says for each what is the likely cause
- R7: The entry of "When something goes wrong" in `SANDBOX.md` for a request to the server that hangs covers what the
  warning of R5 shows, in its form of what is seen, why and what to do, and its rule for `ufw` keeps to R3
- R8: The check of R5 and the telling apart of R6 are covered by unit tests, as the entrypoint's admission of the
  server is today

## Decisions

- The firewall's requirement is stated in the part of `SANDBOX.md` on the local model server (R1), and not only in
  "When something goes wrong", because it is something the developer does to set the server up, not a failure they
  recover from. `AGENTS.md` keeps a failure's description to "When something goes wrong" and orders `SANDBOX.md` by
  what the reader is doing: the setup is stated where the reader sets up, and the hang, its why and its recovery stay
  in the entry. Rejected: a fuller troubleshooting entry alone, which is where the knowledge is today and which a
  developer reads only after the hang
- The words of the documents are not fixed by this spec, as the human asked. Their outcomes are, in R1 to R4 and R7,
  so that a reviewer judges whether a developer learns each thing from the place named, not whether a sentence is
  there
- The check warns and does not refuse the start (R5). The server is the developer's to start and may simply not be
  running yet, and a sandbox that refused to start for it would stop work that does not use the model. Rejected:
  refusing the start, as the firewall's self-check does, since that check guards the sandbox's confinement and this
  one guards only a convenience
- R6 tells the two failures apart rather than giving one warning that allows for both. The entrypoint's check of the
  firewall canary already tells a connection that hangs until it is killed from every other outcome, and a host's
  firewall that drops gives exactly the hang, while a server that is not running gives a refusal at once. A firewall
  set to reject rather than drop also gives a refusal, so the refused case names both causes
- The timeout is a few seconds and fixed, so that a failed check adds at most that to a start, and a successful one
  nothing that can be seen. The implementer chooses the value and records it

## Non-goals

- No change to which addresses or ports the sandbox's own firewall admits, nor to `"modelServer"`'s values
- No change by the kit to the host's firewall: opening it stays the developer's, as root on their host
- No check after the start, at `--connect` or before a harness's request
- No guidance for each host firewall: `ufw` stays the example, and other firewalls are left to the reader
- Docker Desktop on macOS and Windows, whose host firewall does not stand between the container and the host's
  server in the same way, gets no text of its own beyond what the warning of R5 shows

## Beyond the request

1. A check of the server at `--connect` as well, for a session that attaches after the server stopped or the host's
   firewall changed. Cost: the same check in a second place, and its tests. Without it the developer sees the hang
   of the entry of R7, which already names what to do
2. A timeout of the check that the project can set. Cost: a key or an environment variable, with its validation and
   its documentation in `SETUP.md`. Without it a slow server that answers after the timeout gives a warning that is
   wrong once, at the start, and the work goes on
