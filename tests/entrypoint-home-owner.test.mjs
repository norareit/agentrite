import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync, chmodSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { HARNESSES } from '../scripts/agentrite-harness.mjs';
import { SESSION_TRACE_DIRECTORY } from '../scripts/agentrite-session-trace.mjs';
import { entrypointFunctions } from './entrypoint-function.mjs';
import { skipReason } from './skip-reason.mjs';
import { temporaryDirectory } from './temporary-directory.mjs';

// The guard references only die and stat, and stat is left real, so the one line that reads
// the owner, stat -c %u, runs against a real directory. The home the agent would write is
// a real directory, owned by the user running the test. The real stat -c %u reports that
// owner; the guard passes when it equals the agent uid under test and dies when it does not.
//
// `guard` is the check to run. The home holds the directories above the mounted log directories of every harness,
// which are what check_log_directory_owners compares, as real directories of the same user, and the guard is given
// those directories, as the entrypoint gives it what log_directory_parents prints.
//
// check_log_directory_owners reads those as the agent, through setpriv. The suite is not root and has no account
// named agent, so a stand-in for setpriv is first on the PATH: it records its arguments, one call to a line, and
// runs what follows `--` as the user running the suite. `setprivCalls` is what it recorded.
//
// `prepare`, when given, is called with the home after it is made and before the guard runs.
function runGuard(testContext, agentUid, guard = 'check_home_owner', prepare = () => {}, homeAndKind = []) {
  const base = temporaryDirectory(testContext, 'entrypoint-home-');
  const home = join(base, 'home');
  for (const directory of PARENTS) mkdirSync(join(home, directory), { recursive: true });
  const bin = join(base, 'bin');
  const calls = join(base, 'setpriv-calls');
  mkdirSync(bin);
  writeFileSync(join(bin, 'setpriv'), `#!/usr/bin/env bash
printf '%s\n' "$*" >> "${calls}"
while [ "$1" != "--" ]; do shift; done
shift
exec "$@"
`);
  chmodSync(join(bin, 'setpriv'), 0o755);
  const script = join(base, 'guard.sh');
  writeFileSync(script, `
    set -euo pipefail
    ${entrypointFunctions('die', 'home_volume_recovery', guard)}
    ${guard} "${agentUid}" ${homeAndKind.length > 0 ? homeAndKind.join(' ') : `"${home}"`} ${
      guard === 'check_log_directory_owners' ? PARENTS.join(' ') : ''
    }
  `);
  chmodSync(script, 0o755);
  prepare(home);
  const result = spawnSync('bash', [script], {
    encoding: 'utf-8',
    env: { ...process.env, PATH: `${bin}:${process.env.PATH}` },
  });
  const setprivCalls = existsSync(calls) ? readFileSync(calls, 'utf-8').split('\n').filter(Boolean) : [];
  return { home, setprivCalls, ...result };
}
const realOwner = () => String(process.getuid());

// Every directory above a log directory of a harness of the list, each once, in the order they are met, which is
// what log_directory_parents prints for the list the image writes.
const DIRECTORIES = [
  ...HARNESSES.flatMap(({ sandbox }) => sandbox.logDirectories),
  SESSION_TRACE_DIRECTORY,
];
const PARENTS = [
  ...new Set(
    DIRECTORIES.flatMap((directory) =>
      directory
        .split('/')
        .slice(0, -1)
        .map((_, index, parts) => parts.slice(0, index + 1).join('/')),
    ),
  ),
];

const RECOVERY = /which discards the harnesses' saved logins, such as Claude Code's,\nand starting again\./;

// The guard reads the owner with GNU stat -c %u, which is what the Linux container provides.
// On a BSD host (macOS) the same option is illegal, so run the guard only on Linux. A host that skips it says where
// the whole suite runs.
const skip = process.platform !== 'linux' ? skipReason('needs GNU stat, the guard runs in the Linux container') : false;

test('a home owned by another uid is refused, naming both uids and the recovery', { skip }, (testContext) => {
  const owner = realOwner();
  const agentUid = Number(owner) === 1000 ? 501 : 1000;
  const { status, stderr } = runGuard(testContext, agentUid);
  assert.equal(status, 1, stderr);
  assert.match(stderr, new RegExp(`${owner}, but the agent is uid ${agentUid}`));
  assert.match(stderr, /cannot write its home/);
  assert.match(stderr, /docker volume rm <project>_agent-home/);
});

// Docker Desktop shows the top of a bind mount, as a variant's home is, as root's while the agent writes it. `/` stands
// for such a directory.
test("a variant's home that shows as root's passes the guard, and a home volume of root's does not", { skip }, (
  testContext,
) => {
  const variant = runGuard(testContext, '1000', 'check_home_owner', () => {}, ['/', '1']);
  const volume = runGuard(testContext, '1000', 'check_home_owner', () => {}, ['/']);

  assert.equal(variant.status, 0, variant.stderr);
  assert.equal(volume.status, 1, volume.stderr);
});

test("a variant's home of another user is refused without advice to remove the home volume", { skip }, (
  testContext,
) => {
  const other = String(process.getuid() + 1);
  // The home the test makes, which is this user's.
  const result = runGuard(testContext, other, 'check_home_owner', () => {}, ['"$(dirname "$0")/home"', '1']);
  const own = process.getuid() === 0;

  assert.equal(result.status, own ? 0 : 1, result.stderr);
  if (own) return;
  assert.match(result.stderr, /variants\//);
  assert.doesNotMatch(result.stderr, /docker volume rm/);
});

test('a home the agent owns passes the guard, including a new one it owns', { skip }, (testContext) => {
  const { status, stderr } = runGuard(testContext, realOwner());
  assert.equal(status, 0, stderr);
  assert.doesNotMatch(stderr, /is owned by uid/);
});

// The directories above the two log directories the wrapper mounts. Docker makes a mount point that the home volume
// lacks, and every directory above it, as root, which is what a volume of an earlier release gets.
test('a home in which the agent owns the directories above the log mounts passes, and nothing is said', {
  skip,
}, (testContext) => {
  const { status, stdout, stderr } = runGuard(testContext, realOwner(), 'check_log_directory_owners');
  assert.equal(status, 0, stderr);
  assert.equal(stdout + stderr, '');
});

test('a home in which another uid owns a directory above a log mount is refused, naming it and the recovery', {
  skip,
}, (testContext) => {
  const owner = realOwner();
  const agentUid = Number(owner) === 1000 ? 501 : 1000;
  const { home, status, stderr } = runGuard(testContext, agentUid, 'check_log_directory_owners');
  assert.equal(status, 1, stderr);
  assert.ok(
    stderr.startsWith(
      `[entrypoint] FATAL: ${home}/.claude is owned by uid ${owner}, but the agent is uid ${agentUid}, so the ` +
        'agent cannot write it.\n',
    ),
    stderr,
  );
  assert.match(stderr, /The home volume was made by an earlier release, in which that directory was never made/);
  assert.match(stderr, RECOVERY);
  assert.match(stderr, /^ {2}docker volume rm <project>_agent-home$/m);
  assert.doesNotMatch(stderr, /\.local/);
});

// The container's root holds none of the capabilities that let root pass a file's permissions, so it enters a
// directory only as any other user would, and a directory that admits its owner alone, as tools that follow the XDG
// convention make .local, is closed to it. The agent is the one who has to use these directories, so they are read
// as the agent. The suite's user owns what it makes and is not root, so it can show that the read goes through the
// user switch, and not the fault itself: that is shown on a real Docker, in the unit's record.
test(
  'the directories above the log mounts are read as the agent, and the top of the home is not',
  { skip },
  (testContext) => {
    const { home, status, stderr, setprivCalls } = runGuard(testContext, realOwner(), 'check_log_directory_owners');
    assert.equal(status, 0, stderr);
    assert.deepEqual(
      setprivCalls,
      PARENTS.map(
        (name) => `--reuid=agent --regid=agent --init-groups -- stat -c %u ${home}/${name}`,
      ),
    );
    assert.deepEqual(runGuard(testContext, realOwner()).setprivCalls, []);
  },
);

test('a directory above a log mount that cannot be examined is refused by the entrypoint, not by stat', {
  skip,
}, (testContext) => {
  // Closed to its owner too, so that reading what is in it fails for the user running the suite as it would for
  // anyone. Opened again once the guard has run, so that the home can be removed.
  const close = (home) => chmodSync(join(home, '.local'), 0o000);
  const { home, status, stderr } = runGuard(testContext, realOwner(), 'check_log_directory_owners', close);
  chmodSync(join(home, '.local'), 0o700);
  assert.equal(status, 1, stderr);
  assert.ok(
    stderr.startsWith(`[entrypoint] FATAL: ${home}/.local/share could not be examined as the agent`),
    stderr,
  );
  assert.match(stderr, /stat: cannot statx? '.*\/\.local\/share': Permission denied/);
  assert.match(stderr, RECOVERY);
  assert.equal(stderr.trimEnd().split('\n').at(-1), '  docker volume rm <project>_agent-home');
});

// 0097 R9: the directories above the log directories, from the list the image writes.

function parentsOf(testContext, list) {
  const base = temporaryDirectory(testContext, 'entrypoint-parents-');
  const file = join(base, 'log-directories');
  if (list !== undefined) writeFileSync(file, list);
  const script = join(base, 'parents.sh');
  writeFileSync(script, `
    set -euo pipefail
    ${entrypointFunctions('die', 'log_directory_parents')}
    log_directory_parents "${file}"
  `);
  return { file, ...spawnSync('bash', [script], { encoding: 'utf-8' }) };
}

test('the directories above the log directories of the harnesses are each printed once, in order', (context) => {
  const list = DIRECTORIES.map((line) => `${line}\n`).join('');
  const { status, stdout, stderr } = parentsOf(context, list);
  assert.equal(status, 0, stderr);
  assert.equal(stdout, PARENTS.map((directory) => `${directory}\n`).join(''));
});

test('the parents of today\'s two log directories are .claude, .local and .local/share', (testContext) => {
  const { status, stdout } = parentsOf(testContext, '.claude/projects\n.local/share/opencode\n');
  assert.equal(status, 0);
  assert.equal(stdout, '.claude\n.local\n.local/share\n');
});

test('a parent shared by two log directories is printed once, where it is first met', (testContext) => {
  const { status, stdout } = parentsOf(testContext, '.local/share/one\n.config/two\n.local/state/three\n');
  assert.equal(status, 0);
  assert.equal(stdout, '.local\n.local/share\n.config\n.local/state\n');
});

test('a list that the image lacks is refused, naming the file and saying to build again', (testContext) => {
  const { file, status, stdout, stderr } = parentsOf(testContext, undefined);
  assert.equal(status, 1);
  assert.equal(stdout, '');
  assert.ok(stderr.startsWith(`[entrypoint] FATAL: ${file} is not in the image`), stderr);
  assert.match(stderr, /--rebuild/);
});

// 0165 R9: a home volume without the directories above the trace, which Docker then makes as root

test('a home in which another uid owns .local/state/agentrite is refused, naming it', { skip }, (testContext) => {
  const stand = (home) => {
    const bin = join(home, '..', 'bin', 'stat');
    writeFileSync(bin, `#!/usr/bin/env bash
case "\${*: -1}" in
  */.local/state/agentrite) echo 0 ;;
  *) echo ${realOwner()} ;;
esac
`);
    chmodSync(bin, 0o755);
  };
  const { home, status, stderr } = runGuard(testContext, realOwner(), 'check_log_directory_owners', stand);
  assert.equal(status, 1, stderr);
  assert.ok(stderr.startsWith(`[entrypoint] FATAL: ${home}/.local/state/agentrite is owned by uid 0`), stderr);
  assert.match(stderr, /Docker made it as root\nwhen it mounted a directory of the host inside the volume/);
  assert.match(stderr, RECOVERY);
});
