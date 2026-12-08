# 0138 Make it clear that a local model server needs the host's firewall opened to Docker's networks

## Approach

The entrypoint gains a check of the server it admitted, and the documents gain the setup of the host's firewall.

**The check (R5, R6).** `allow_model_server` in `container/entrypoint.sh` admits the server at `$gw_ip:$port` and
logs it, as today, and then calls a new function `check_model_server "$gw_ip" "$port"`. Nothing is checked when the
host did not resolve, since no address was admitted, nor with `"modelServer": false`, which never reaches
`allow_model_server`. The check runs as root before the drop, after the `OUTPUT` rule for the address is installed
and after the `ESTABLISHED,RELATED` rule, so the answer of the server gets back. Port 11434 is not redirected to the
proxy, which only takes 443, so the proxy need not be running.

Three new functions, each at one level:

* `probe_model_server <address> <port>` tries a TCP connection the way `blocked` tries the canary's, with bash's
  `/dev/tcp` under `timeout`, but passes the address and the port to the inner bash as positional arguments rather
  than writing them into its command string: `timeout 3 bash -c 'exec 3<>"/dev/tcp/$1/$2"' probe "$1" "$2"`. It
  returns the status: `0` when the connection was made, `124` when `timeout` killed it, which is what a firewall that
  drops gives, and any other status when it was refused or failed otherwise. Its output on stderr is discarded. The
  timeout is fixed at 3 seconds, a literal in the function with a comment that says why it is short: a failed check
  adds at most that to a start
* `sandbox_subnet` prints the IPv4 subnet of the container's own network: the interface of
  `ip -4 route show default`, as its `dev` field, and then the first field of
  `ip -4 route show dev <interface> proto kernel scope link`, as `172.18.0.0/16`. It prints nothing when either
  gives nothing, and does not fail the start
* `check_model_server <address> <port>` calls `probe_model_server`. On `0` it logs nothing. On `124` it logs one
  warning, through `log` and starting with `WARNING:` as the existing warning does, that the connection to
  `<address>:<port>` timed out, that a firewall of the host that drops incoming traffic is the likely cause, and that
  the host's firewall must admit the sandbox's network `<subnet>` to the port. On any other status it logs a warning
  that the connection to `<address>:<port>` was refused or failed, that the likely cause is that the server is not
  running on the host or not listening on that port, or a firewall of the host that rejects rather than drops, and
  names the subnet as well. Both warnings name the entry of "When something goes wrong" in `SANDBOX.md` by the
  opening words of its bold line, as the entry reads after task 7, and say that the start carries on. Where
  `sandbox_subnet` printed nothing, the warning says that the subnet of the sandbox's network could not be read, in
  place of the subnet. The function returns 0 in every case, so that `set -e` does not stop the start

The check warns and never calls `die`, per the spec's decision.

**The documents (R1 to R4, R7).** "The local model server" of `SANDBOX.md` gains a part on the host's firewall,
after the paragraph on `"modelServer": false` and before "OpenCode and the host's local providers", since it is what
the developer does to set the server up. It holds R1, R2 and R3, and says that each start checks the connection and
warns, pointing to the entry. The entry of "When something goes wrong" on the request that hangs is rewritten to
cover the two warnings of R6 and to keep its `ufw` rule to R3. `SETUP.md` points from `modelServer` to the new part.

What the documents state as fact, for the implementer to write in their own words:

* The sandbox runs on the default network of its Compose project, `<name>_default`, where `<name>` is the `name:` of
  the project's `sandbox/compose.project.yml`. Each Compose project has its own
* Docker gives each new network a range from its default pools: the `/16` ranges `172.17.0.0/16` to `172.31.0.0/16`
  first, and `/20` ranges of `192.168.0.0/16` once those are taken. A network keeps its range until it is removed,
  so which range a project's network has depends on which networks existed when it was made
* The subnet of a project's network is read on the host with
  `docker network inspect <name>_default --format '{{range .IPAM.Config}}{{.Subnet}} {{end}}'`, and the warning of
  the start names it too
* `docker network prune` removes the networks no container uses, which gives their ranges back
* A rule for all of `172.16.0.0/12` covers every range of the first pools. A rule for all of `192.168.0.0/16` covers
  the LAN of most homes as well, so the server would answer the LAN: a network in `192.168.0.0/16` is admitted by its
  own subnet only, as read above, and the rules leave out the host's LAN range, whichever pool it lies in
* With `ufw`: `sudo ufw allow from 172.16.0.0/12 to any port 11434 proto tcp`, and
  `sudo ufw allow from <subnet> to any port 11434 proto tcp` for a network outside it. A rule holds at once, with no
  new start of the sandbox

**Tests (R8).** The unit tests run the shipped functions through `tests/entrypoint-function.mjs`, as the tests of the
admission do, with stand-ins on the `PATH` for `timeout` and `ip`, so that each outcome of the probe and of the
subnet is given rather than provoked. The probe itself is tested once for real, against a listener of the test on
`127.0.0.1` and against a port nothing listens on. A dropped connection is not provoked for real: no address drops
reliably on every host that runs the tests, so the timed-out case is given by the stand-in's status 124.

No end-to-end test is added. What the check sees depends on the firewall of the host that runs the tests and on
whether a server listens on its port 11434, neither of which a test controls, and the sandbox's start has no
end-to-end test of the admission it extends. The existing suite, Docker tests included, is run after the change.

## Files

- `tests/entrypoint-model-server.test.mjs`: stand-ins for `timeout` and `ip`, the extracted functions extended, and
  the new cases of tasks 1 to 3
- `container/entrypoint.sh`: `probe_model_server`, `sandbox_subnet` and `check_model_server`, and the call of
  `check_model_server` from `allow_model_server`
- `SANDBOX.md`: the part on the host's firewall in "The local model server", and the entry of "When something goes
  wrong" for the request that hangs
- `SETUP.md`: the description of `modelServer`
- `CONTRIBUTING.md`: the list of tests a host other than Linux skips
- `changes/0138-model-server-host-firewall/record.md`: the log entries of the timeout chosen and of the work

## Tasks

- [x] 1. In `tests/entrypoint-model-server.test.mjs`, extend `runFunctions` with a stand-in `timeout` that appends its
  arguments to a file, one call to a line, and exits with the status in the environment variable `PROBE_STATUS`,
  `0` when it is unset, and a stand-in `ip` that answers `-4 route show default` with
  `default via 172.18.0.1 dev eth0` and `-4 route show dev eth0 proto kernel scope link` with
  `172.18.0.0/16 proto kernel scope link src 172.18.0.2`, and prints nothing for both when the environment variable
  `NO_ROUTE` is set. Return the recorded `timeout` calls beside `iptablesCalls`. Add `probe_model_server`,
  `sandbox_subnet` and `check_model_server` to the names `allowModelServer` and `admitModelServer` extract, so that
  the existing cases run the call of the check and keep their exact `stderr`, which proves that a check that succeeds
  logs nothing more (R5, R8)
- [x] 2. Add cases to the same file (R5, R6, R8):
    * an admitted server whose probe succeeds logs only the line it logs today, and `timeout` was called once with
      `3` and the admitted address `192.168.65.254` and port `11434`
    * a probe that gives `124` logs, after the line of today, one warning that names `192.168.65.254:11434`,
      `172.18.0.0/16`, the entry of `SANDBOX.md` by its opening words, a timeout and the host's firewall dropping as
      the likely cause, and the start goes on: the script exits `0` and the `iptables` rule is the one of today
    * a probe that gives `1` logs one warning that names the address and port, the subnet and the entry, says that
      the connection was refused or failed and names both causes, a server that is not running and a firewall that
      rejects, and does not say it timed out. The start goes on as above
    * with `NO_ROUTE` set and a probe that fails, the warning says the subnet could not be read, and the start goes
      on
    * a host that did not resolve, and `admit_model_server false`, call `timeout` not at all
- [x] 3. Add the cases of the real probe: run `probe_model_server` without the stand-in `timeout`, against a
  `net.createServer` of the test listening on `127.0.0.1` at a port the system chose, which gives `0`, and against a
  port of `127.0.0.1` that was listened on and closed again, which gives neither `0` nor `124`. Skip both, with a
  reason that names it, on a host where `timeout` is not on the `PATH`, as macOS by default. Run the tests and see
  the cases of tasks 1 to 3 fail for the missing functions, and the cases that pin today's behavior pass, apart from
  those that fail only because a function the extraction names is not defined yet (R6, R8)
- [x] 4. Add the skip of task 3 as an item to the list of tests a host other than Linux
  skips, in "The kit's own tests" of `CONTRIBUTING.md`: the real probe of the local model server needs GNU
  `timeout`, which macOS lacks (R8)
- [x] 5. In `container/entrypoint.sh`, add `probe_model_server`, `sandbox_subnet` and `check_model_server` as the
  approach describes, above `allow_model_server`, with a comment that says why the check warns and does not refuse,
  and why a timeout is told apart from a refusal, as the comment of `blocked` does for the canary. Call
  `check_model_server "$gw_ip" "$port"` in `allow_model_server` after the line that logs the admitted address. Run
  `bash -n container/entrypoint.sh` and the tests of tasks 1 to 3, which now pass (R5, R6)
- [x] 6. In "The local model server" of `SANDBOX.md`, add the part on the host's firewall, as the approach places it
  and with the facts it lists: that on a host whose firewall denies incoming traffic, `ufw` for example, the host's
  firewall must admit the sandbox's Docker networks to the server's port and `"modelServer": true` alone does not do
  it; the network of each Compose project, its name and where the name comes from, the pools in their order, that a
  network keeps its range until removed, so one project may be admitted and another not, the command that reads its
  subnet, and `docker network prune`; that a rule for a range holding the host's LAN, as all of `192.168.0.0/16` may,
  opens the server to the LAN, and that the rules leave the LAN's range out, with the `ufw` rules; and that each
  start checks the connection and warns, pointing to the entry of task 7. Keep the sentence of the section that the
  entrypoint logs the address it admitted (R1, R2, R3)
- [x] 7. Rewrite the entry of "When something goes wrong" in `SANDBOX.md` for the request that hangs, keeping its
  form of what is seen, why and what to do. What is seen includes the two warnings of the start, the timed-out one
  and the refused one, besides the hang. Why gives for each warning its likely cause, and keeps the case of
  `"modelServer"` not being `true`. What to do gives, for the timeout, the host's firewall, the subnet the warning
  names, and the `ufw` rules of the approach, saying that the host's LAN range is left out of them and pointing to
  the part of task 6 for the networks; for the refusal, starting the server on the host and seeing that it listens on
  the port on an address the container reaches, or a firewall that rejects, handled as for the timeout. Make the
  bold line's opening words the ones the warning of task 5 names, and check that the warning and the entry agree
  (R6, R7)
- [x] 8. In `SETUP.md`, add to the description of `modelServer` that admitting the server may also need the host's
  firewall opened to the sandbox's Docker networks, and point to the part of "The local model server" in `SANDBOX.md`
  added in task 6 (R4)
- [x] 9. Log in `record.md`, with `npx agentrite log`, the timeout chosen for the check, 3 seconds, and why, as the
  spec's decision asks the implementer to record it (R5)
- [x] 10. Rename the one-character variable of the `awk` program in `sandbox_subnet` to `field`, in a commit of its own
  (review finding `C1`)
- [x] 11. Add a case in which each of the two calls of `ip` fails with text on standard error, and the warning is still
  the only line after that of the admission, saying the subnet could not be read. See it fail (`C2`)
- [x] 12. Discard the standard error of both calls of `ip` in `sandbox_subnet` (`C2`)
- [ ] 13. In `SANDBOX.md`: state the condition of the `ufw` rule for `172.16.0.0/12` directly before it, in both places,
  with the rule by subnet for the other cases (`S1`); give the causes of the two warnings in the entry as likely ones
  (`S2`); take the hang and its cause out of "The host's firewall" (`S3`); name the `/20` ranges (`P1`)
- [ ] 14. Log in `record.md` the outcome of each finding, and when the committed status changed (`P2`)

## Verification

- [x] `npm test` passes, the Docker tests included on a host that has Docker, after every commit point but the first
- [x] At the first commit point, the only failing tests are the new and extended cases of tasks 1 to 3, failing for
  the functions not yet defined
- [x] `bash -n container/entrypoint.sh` passes
- [x] `npx agentrite wrap` has been run on every Markdown file of each commit, and no line the command leaves is over
  120 characters
- [x] The warning's text names the entry by the opening words that the entry of `SANDBOX.md` has
- [x] Each of R1 to R8 is checked against the documents and the tests as committed: R1 to R3 in "The local model
  server", R4 in `SETUP.md`, R5 and R6 in the entrypoint and its tests, R7 in the entry, R8 in the test file
- [x] `npm run check-changes` passes

## Commit Points

- [x] After tasks 1 to 4: the tests of the check, before the code they cover
- [x] After task 5: the check in the entrypoint
- [x] After tasks 6 to 8: the documents
- [x] After task 9: the record
