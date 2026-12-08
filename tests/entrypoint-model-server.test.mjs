import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { join } from 'node:path';
import { test } from 'node:test';
import { entrypointFunctions } from './entrypoint-function.mjs';
import { skipReason } from './skip-reason.mjs';
import { temporaryDirectory } from './temporary-directory.mjs';

// A stand-in for getent that answers as glibc's did in the sandbox's image on Docker Desktop 4.95.0, for
// host.docker.internal with the addresses in ADDRESSES, in the order of /etc/hosts: `getent hosts` gives the first
// IPv6 address when there is one and else the first IPv4 one, and `getent ahostsv4` gives each IPv4 address three
// times. Any other lookup gives nothing and exits 2, as glibc's does for a name it does not find, so that a lookup
// the stand-in was not written for fails the test rather than passing it. macOS has no getent, so every host runs
// this one.
const getentStandIn = [
  '#!/usr/bin/env bash',
  '[ "$2" = host.docker.internal ] || exit 2',
  'v4=(); v6=()',
  'for address in $ADDRESSES; do',
  '  case "$address" in *:*) v6+=("$address") ;; *) v4+=("$address") ;; esac',
  'done',
  'case "$1" in',
  '  hosts)',
  '    if [ "${#v6[@]}" -gt 0 ]; then echo "${v6[0]} $2"',
  '    elif [ "${#v4[@]}" -gt 0 ]; then echo "${v4[0]} $2"',
  '    else exit 2; fi ;;',
  '  ahostsv4)',
  '    [ "${#v4[@]}" -gt 0 ] || exit 2',
  '    for address in "${v4[@]}"; do',
  '      printf \'%-15s STREAM %s\\n%-15s DGRAM  \\n%-15s RAW    \\n\' "$address" "$2" "$address" "$address"',
  '    done ;;',
  '  *) exit 2 ;;',
  'esac',
  '',
].join('\n');

// A stand-in for ip that answers the two lookups of the sandbox's own network, with nothing when NO_ROUTE is set. The
// lookup whose arguments hold IP_FAILS fails, with text on standard error.
const ipStandIn = [
  '#!/usr/bin/env bash',
  '[ -z "${NO_ROUTE:-}" ] || exit 0',
  'if [ -n "${IP_FAILS:-}" ] && [[ "$*" == *"$IP_FAILS"* ]]; then echo "ip: failed" >&2; exit 2; fi',
  'case "$*" in',
  "  '-4 route show default') echo 'default via 172.18.0.1 dev eth0' ;;",
  "  '-4 route show dev eth0 proto kernel scope link') echo '172.18.0.0/16 proto kernel scope link src 172.18.0.2' ;;",
  '  *) exit 2 ;;',
  'esac',
  '',
].join('\n');

// A stand-in that appends its arguments to `calls`, one call to a line, and exits with `status`.
function recordingStandIn(calls, status) {
  return `#!/usr/bin/env bash\nprintf '%s\\n' "$*" >> "${calls}"\nexit ${status}\n`;
}

function recordedCalls(calls) {
  return existsSync(calls) ? readFileSync(calls, 'utf-8').split('\n').filter(Boolean) : [];
}

// Runs `call` with the entrypoint's functions `names` defined, with the stand-ins for getent, iptables, ip and timeout
// first on the PATH. The iptables stand-in records its arguments and exits 0. The timeout stand-in records its
// arguments and exits with PROBE_STATUS, 0 when it is unset, so that each outcome of the probe is given and not
// provoked. With `realTimeout` the host's timeout runs instead.
function runFunctions(testContext, addresses, names, call, { environment = {}, realTimeout = false } = {}) {
  const base = temporaryDirectory(testContext, 'entrypoint-model-server-');
  const bin = join(base, 'bin');
  const iptablesFile = join(base, 'iptables-calls');
  const timeoutFile = join(base, 'timeout-calls');
  mkdirSync(bin);
  const standIns = {
    getent: getentStandIn,
    ip: ipStandIn,
    iptables: recordingStandIn(iptablesFile, '0'),
    ...(realTimeout ? {} : { timeout: recordingStandIn(timeoutFile, '"${PROBE_STATUS:-0}"') }),
  };
  for (const [name, source] of Object.entries(standIns)) {
    writeFileSync(join(bin, name), source);
    chmodSync(join(bin, name), 0o755);
  }
  const script = join(base, 'allow.sh');
  writeFileSync(script, `
    set -euo pipefail
    ${entrypointFunctions(...names)}
    ${call}
  `);
  const result = spawnSync('bash', [script], {
    encoding: 'utf-8',
    env: { ...process.env, PATH: `${bin}:${process.env.PATH}`, ADDRESSES: addresses.join(' '), ...environment },
  });
  return { iptablesCalls: recordedCalls(iptablesFile), timeoutCalls: recordedCalls(timeoutFile), ...result };
}

const checkFunctions = ['probe_model_server', 'sandbox_subnet', 'check_model_server'];

// Runs allow_model_server of the entrypoint for host.docker.internal on 11434.
function allowModelServer(testContext, addresses, environment) {
  return runFunctions(
    testContext,
    addresses,
    ['log', ...checkFunctions, 'allow_model_server'],
    'allow_model_server host.docker.internal 11434',
    { environment },
  );
}

// Runs admit_model_server of the entrypoint with `admitted`, for host.docker.internal on 11434.
function admitModelServer(testContext, admitted, addresses) {
  return runFunctions(
    testContext,
    addresses,
    ['log', 'die', ...checkFunctions, 'allow_model_server', 'admit_model_server'],
    `admit_model_server '${admitted}' host.docker.internal 11434`,
  );
}

const ipv4 = '192.168.65.254';
const ipv6 = 'fdc4:f303:9324::254';
const admitted = [`-A OUTPUT -p tcp -d ${ipv4} --dport 11434 -j ACCEPT`];
const allowedLine = `[entrypoint] allowed local model server at ${ipv4}:11434\n`;
const warningLine =
  '[entrypoint] WARNING: host.docker.internal did not resolve; the local model server will be unreachable\n';

// iptables takes no IPv6 address, and the firewall denies every IPv6 address but loopback's, so the model server is
// admitted at the IPv4 address of its host whatever else the host has.
test('a host with an IPv6 address before its IPv4 one is admitted at the IPv4 address', (testContext) => {
  const result = allowModelServer(testContext, [ipv6, ipv4]);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(result.iptablesCalls, admitted);
  assert.equal(result.stderr, allowedLine);
});

test('a host with an IPv4 address before its IPv6 one is admitted at the IPv4 address', (testContext) => {
  const result = allowModelServer(testContext, [ipv4, ipv6]);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(result.iptablesCalls, admitted);
  assert.equal(result.stderr, allowedLine);
});

test('a host with an IPv4 address alone is admitted at it', (testContext) => {
  const result = allowModelServer(testContext, [ipv4]);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(result.iptablesCalls, admitted);
  assert.equal(result.stderr, allowedLine);
});

test(
  'a host with an IPv6 address alone is not admitted, with the warning, and the entrypoint goes on',
  (testContext) => {
    const result = allowModelServer(testContext, [ipv6]);
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(result.iptablesCalls, []);
    assert.equal(result.stderr, warningLine);
  },
);

test('a host with no address is not admitted, with the warning, and the entrypoint goes on', (testContext) => {
  const result = allowModelServer(testContext, []);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(result.iptablesCalls, []);
  assert.equal(result.stderr, warningLine);
});

// 0104 R5, R6: the model server's port is admitted only for a project whose agentrite.json holds "modelServer": true.
const notAdmittedLine =
  '[entrypoint] local model server not admitted; "modelServer": true in agentrite.json admits it\n';

test('admit_model_server with true admits the model server as allow_model_server does', (testContext) => {
  for (const addresses of [[ipv4], [ipv6, ipv4]]) {
    const result = admitModelServer(testContext, 'true', addresses);
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(result.iptablesCalls, admitted);
    assert.equal(result.stderr, allowedLine);
  }
});

test('admit_model_server with false adds no rule, also for a host that has an IPv4 address', (testContext) => {
  for (const addresses of [[ipv4], [ipv6, ipv4], []]) {
    const result = admitModelServer(testContext, 'false', addresses);
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(result.iptablesCalls, []);
    assert.equal(result.stderr, notAdmittedLine);
  }
});

test('admit_model_server with anything but true or false stops the start, naming the variable', (testContext) => {
  for (const value of ['', 'yes', 'TRUE']) {
    const result = admitModelServer(testContext, value, [ipv4]);
    assert.equal(result.status, 1, value);
    assert.deepEqual(result.iptablesCalls, [], value);
    assert.equal(
      result.stderr,
      `[entrypoint] FATAL: MODEL_SERVER_ADMITTED is "${value}". It must hold true or false\n`,
      value,
    );
  }
});

// 0138 R5, R6: each start with the server admitted tries a connection to it, and warns when it fails.
const entry = '"The container cannot reach the model of the local model server"';

// The warning that follows the line of the admission, after a probe that gave `status`. The start goes on.
function warningAfterProbe(testContext, status, environment = {}) {
  const result = allowModelServer(testContext, [ipv4], { PROBE_STATUS: status, ...environment });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(result.iptablesCalls, admitted);
  assert.ok(result.stderr.startsWith(allowedLine), result.stderr);
  const warning = result.stderr.slice(allowedLine.length);
  assert.match(warning, /^\[entrypoint\] WARNING: [^\n]*\n$/);
  assert.ok(warning.includes(`${ipv4}:11434`), warning);
  assert.ok(warning.includes(entry), warning);
  assert.match(warning, /SANDBOX\.md/);
  assert.match(warning, /The start carries on/);
  return warning;
}

test('a probe that connects logs nothing more, and tries the admitted address once, for 3 seconds', (testContext) => {
  const result = allowModelServer(testContext, [ipv4]);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, allowedLine);
  assert.equal(result.timeoutCalls.length, 1);
  assert.ok(result.timeoutCalls[0].startsWith('3 bash '), result.timeoutCalls[0]);
  assert.ok(result.timeoutCalls[0].endsWith(` ${ipv4} 11434`), result.timeoutCalls[0]);
});

test('a probe that times out warns of the host\'s firewall, with the subnet, and the start goes on', (testContext) => {
  const warning = warningAfterProbe(testContext, '124');
  assert.match(warning, /timed out/);
  assert.match(warning, /firewall of the host that drops/);
  assert.ok(warning.includes('172.18.0.0/16'), warning);
});

test('a probe that is refused warns of both causes, with the subnet, and the start goes on', (testContext) => {
  const warning = warningAfterProbe(testContext, '1');
  assert.match(warning, /was refused or failed/);
  assert.match(warning, /not running/);
  assert.match(warning, /firewall of the host that rejects/);
  assert.doesNotMatch(warning, /timed out/);
  assert.ok(warning.includes('172.18.0.0/16'), warning);
});

test('a failed probe with no route says the subnet could not be read, and the start goes on', (testContext) => {
  for (const status of ['124', '1']) {
    const warning = warningAfterProbe(testContext, status, { NO_ROUTE: '1' });
    assert.match(warning, /subnet could not be read/);
  }
});

test('a lookup of ip that fails adds no line of its own to the warning, and the start goes on', (testContext) => {
  for (const failing of ['default', 'dev eth0']) {
    const warning = warningAfterProbe(testContext, '124', { IP_FAILS: failing });
    assert.match(warning, /subnet could not be read/);
  }
});

test('no connection is tried when no address was admitted', (testContext) => {
  for (const result of [allowModelServer(testContext, []), admitModelServer(testContext, 'false', [ipv4])]) {
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(result.timeoutCalls, []);
  }
});

// The probe itself, with the host's timeout. A dropped connection is not provoked: no address drops reliably on every
// host that runs the tests.
const noTimeout = spawnSync('bash', ['-c', 'command -v timeout']).status === 0
  ? false
  : skipReason('needs timeout, which is not on the PATH');

function probe(testContext, port) {
  return runFunctions(testContext, [], ['probe_model_server'], `probe_model_server 127.0.0.1 ${port}`, {
    realTimeout: true,
  });
}

async function listen() {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return server;
}

function close(server) {
  return new Promise((resolve) => server.close(resolve));
}

test('the probe of a port that is listened on gives 0', { skip: noTimeout }, async (testContext) => {
  const server = await listen();
  testContext.after(() => close(server));
  // The kernel completes the handshake while spawnSync holds the event loop, so the server need not accept.
  const result = probe(testContext, server.address().port);
  assert.equal(result.status, 0, result.stderr);
});

test('the probe of a port nothing listens on gives neither 0 nor 124', { skip: noTimeout }, async (testContext) => {
  const server = await listen();
  const { port } = server.address();
  await close(server);
  const result = probe(testContext, port);
  assert.notEqual(result.status, 0);
  assert.notEqual(result.status, 124);
  assert.equal(result.stderr, '');
});
