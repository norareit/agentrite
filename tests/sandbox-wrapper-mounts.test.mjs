// The status line, the harnesses' logs, a volume's source and the host's terminal.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { hostVersions, logDirectories, logMounts } from './wrapper-fixture.mjs';
import { kitPath, composeCalls, homeLogs, runCommand, setUp, statusLinePath, expectedRun } from './wrapper-project.mjs';

// The harnesses' logs. The wrapper mounts two directories of the host over the two in the agent's home that hold
// them, from one log directory for each project root, and makes them itself, because Docker would make them as
// root. The stand-in mounts nothing, so that what a harness writes there is the developer's is left to the check on
// a host with Docker.
const everythingIn = (directory) => readdirSync(directory, { recursive: true }).sort();
const logDirectoryHolds = [
  '.claude',
  '.claude/projects',
  '.codex',
  '.copilot',
  '.junie',
  '.local',
  '.local/share',
  '.local/share/opencode',
  '.local/state',
  '.local/state/agentrite',
  '.local/state/agentrite/.session-trace',
];

test("the wrapper mounts the host's status line script and the settings that run it, read-only", (testContext) => {
  const { root, container, home, run, dockerCalls } = setUp(testContext, kitPath);
  mkdirSync(join(home, '.claude'));
  writeFileSync(statusLinePath(home), 'echo line\n');
  const result = run(root, '--in-place', 'echo', 'hi');
  assert.equal(result.status, 0, result.stderr);
  const mounts =
    `--volume ${statusLinePath(home)}:/etc/claude-code/statusline-command.sh:ro ` +
    `--volume ${container}/harnesses/claude/managed-settings.json:/etc/claude-code/managed-settings.json:ro `;
  assert.deepEqual(dockerCalls(), expectedRun(root, container, mounts));
});

test(
  'the wrapper mounts neither without a status line script on the host, and creates nothing there',
  (testContext) => {
    const { root, container, home, run, dockerCalls } = setUp(testContext, kitPath);
    const result = run(root, '--in-place', 'echo', 'hi');
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(dockerCalls(), expectedRun(root, container));
    assert.equal(existsSync(join(home, '.claude')), false);
  },
);

test('the wrapper mounts neither when a directory is where the status line script would be', (testContext) => {
  const { root, container, home, run, dockerCalls } = setUp(testContext, kitPath);
  mkdirSync(statusLinePath(home), { recursive: true });
  const result = run(root, '--in-place', 'echo', 'hi');
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(dockerCalls(), expectedRun(root, container));
  assert.deepEqual(readdirSync(statusLinePath(home)), []);
});

for (const [form, formArgs] of [
  ['--in-place', () => ['--in-place']],
  ['--workdir', (workdir) => ['--workdir', workdir]],
]) {
  test(
    `the wrapper mounts the log directories of the home with ${form}, and makes them before Docker runs`,
    (testContext) => {
      const { base, root, container, agentScript, run, dockerCalls } = setUp(testContext, kitPath);
      const workdir = join(base, 'elsewhere');
      mkdirSync(workdir);
      const logs = homeLogs(root);
      assert.equal(logs, join(base, 'home', '.local', 'share', 'agentrite', 'project'));
      const seen = join(base, 'seen');
      const both = logDirectories.map((directory) => `[ -d "${logs}/${directory}" ]`).join(' && ');
      writeFileSync(agentScript, `${both} && echo both > "${seen}"\n`);

      const result = run(root, ...formArgs(workdir), 'echo', 'hi');

      assert.equal(result.status, 0, result.stderr);
      const mounted = form === '--workdir' ? workdir : root;
      assert.deepEqual(dockerCalls(), composeCalls(root, container, hostVersions, runCommand(root, mounted)));
      assert.equal(readFileSync(seen, 'utf-8'), 'both\n');
      assert.deepEqual(everythingIn(logs), logDirectoryHolds);
      for (const directory of logDirectories) assert.equal(statSync(join(logs, directory)).uid, process.getuid());
    },
  );

  test(`the wrapper mounts the log directories under XDG_DATA_HOME with ${form}, when that is set`, (testContext) => {
    const { base, root, container, home, runWith, dockerCalls } = setUp(testContext, kitPath);
    const workdir = join(base, 'elsewhere');
    mkdirSync(workdir);
    const data = join(base, 'data');
    const logs = join(data, 'agentrite', 'project');

    const result = runWith({ env: { XDG_DATA_HOME: data } }, root, ...formArgs(workdir), 'echo', 'hi');

    assert.equal(result.status, 0, result.stderr);
    const mounted = form === '--workdir' ? workdir : root;
    assert.deepEqual(dockerCalls(), composeCalls(root, container, hostVersions, runCommand(root, mounted, '', logs)));
    assert.deepEqual(everythingIn(logs), logDirectoryHolds);
    assert.equal(existsSync(join(home, '.local')), false);
  });
}

test(
  'the wrapper names the log directory after the project root, not after the directory of --workdir',
  (testContext) => {
    const { base, root, home, run, dockerCalls } = setUp(testContext, kitPath);
    const workdir = join(base, 'another-name');
    mkdirSync(workdir);
    const result = run(root, '--workdir', workdir, 'echo', 'hi');
    assert.equal(result.status, 0, result.stderr);
    const [call] = dockerCalls();
    assert.ok(call.includes(logMounts(join(home, '.local', 'share', 'agentrite', 'project'))), call);
    assert.deepEqual(readdirSync(join(home, '.local', 'share', 'agentrite')), ['project']);
  },
);

// Docker reads a source that is not an absolute path as the name of a volume.
test(
  'the wrapper mounts a relative XDG_DATA_HOME as the absolute path it names from its working directory',
  (testContext) => {
    const { base, root, container, runWith, dockerCalls } = setUp(testContext, kitPath);
    const result = runWith({ env: { XDG_DATA_HOME: 'data' }, cwd: base }, root, '--in-place', 'echo', 'hi');
    assert.equal(result.status, 0, result.stderr);
    const logs = join(base, 'data', 'agentrite', 'project');
    assert.deepEqual(dockerCalls(), composeCalls(root, container, hostVersions, runCommand(root, root, '', logs)));
    assert.deepEqual(everythingIn(logs), logDirectoryHolds);
  },
);

// The host's terminal. The wrapper passes its TERM and its COLORTERM to the command, each when it is set and not
// empty, so that a program in the sandbox is told what the developer's terminal can show. Without them the command
// keeps what Docker gives it, which every test above shows.
for (const [form, formArgs] of [
  ['--in-place', () => ['--in-place']],
  ['--workdir', (workdir) => ['--workdir', workdir]],
]) {
  test(`the wrapper passes the host's TERM and COLORTERM to the command with ${form}`, (testContext) => {
    const { base, root, container, runWith, dockerCalls } = setUp(testContext, kitPath);
    const workdir = join(base, 'elsewhere');
    mkdirSync(workdir);
    const env = { TERM: 'xterm-256color', COLORTERM: 'truecolor' };
    const result = runWith({ env }, root, ...formArgs(workdir), 'echo', 'hi');
    assert.equal(result.status, 0, result.stderr);
    const mounted = form === '--workdir' ? workdir : root;
    const terminal = '--env TERM=xterm-256color --env COLORTERM=truecolor ';
    assert.deepEqual(
      dockerCalls(),
      composeCalls(root, container, hostVersions, runCommand(root, mounted, '', homeLogs(root), terminal)),
    );
  });
}

for (const [host, env, terminal] of [
  ['with no COLORTERM', { TERM: 'xterm-256color' }, '--env TERM=xterm-256color '],
  ['with an empty COLORTERM', { TERM: 'xterm-256color', COLORTERM: '' }, '--env TERM=xterm-256color '],
  ['with no TERM', { COLORTERM: 'truecolor' }, '--env COLORTERM=truecolor '],
  ['with an empty TERM', { TERM: '', COLORTERM: 'truecolor' }, '--env COLORTERM=truecolor '],
]) {
  test(`the wrapper passes only what the host has of the two, on a host ${host}`, (testContext) => {
    const { root, container, runWith, dockerCalls } = setUp(testContext, kitPath);
    const result = runWith({ env }, root, '--in-place', 'echo', 'hi');
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(
      dockerCalls(),
      composeCalls(root, container, hostVersions, runCommand(root, root, '', homeLogs(root), terminal)),
    );
  });
}
