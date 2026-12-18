// The signals that end a unit run.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { setTimeout } from 'node:timers/promises';
import { branch, sandboxRef, setUp, commitWork, subjectOf } from './unit-run-project.mjs';

// The signals a terminal sends reach the wrapper as they reach the container. The agent sends them itself: the
// stand-in is the wrapper's child, as `docker compose run` is.
test('the wrapper sees the container out and lands its work when it is interrupted meanwhile', (testContext) => {
  const { clone, run, git, agent } = setUp(testContext);
  agent(`${commitWork}\nkill -INT $PPID\nkill -TERM $PPID\nkill -HUP $PPID`);
  const result = run([branch, 'echo', 'hi']);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(subjectOf(git, branch), 'work');
  assert.equal(existsSync(clone), false);
});

// A run without a terminal is ended by a signal to the process group of the wrapper. `docker compose run` then ends at
// once and leaves the container running, which the stand-in does with `outlivedRun`. The wrapper is started in a group
// of its own, with `trap` in front of it when `ignoringInt` is true, as a script starts a command in the background,
// and the group gets `signal` once the run is under way. `onTerm` is the status Compose gives for SIGTERM, when it is
// not 130. Resolves to the wrapper's status, what it printed to standard error, and whether the container was still
// running when the wrapper's process exited, which is asked then and not once its output has closed, since a process
// the wrapper leaves behind holds that open.
async function signalled(testContext, host, args, signal, { ignoringInt = false, onTerm = '' } = {}) {
  writeFileSync(host.outlivedRun, `${onTerm}`);
  const wrapper = [join(host.container, 'sandbox.sh'), host.root, ...args];
  const ignoring = ['bash', '-c', `trap '' INT; exec "$@"`, 'bash'];
  const [command, ...commandArguments] = ignoringInt ? [...ignoring, ...wrapper] : wrapper;
  const child = spawn(command, commandArguments, {
    detached: true,
    env: { HOME: host.home, PATH: host.bin },
    stdio: ['ignore', 'ignore', 'pipe'],
  });
  let stderr = '';
  child.stderr.setEncoding('utf-8').on('data', (chunk) => (stderr += chunk));
  let runningAtExit;
  child.on('exit', () => (runningAtExit = existsSync(host.runningContainer)));
  const closed = new Promise((resolve) => child.on('close', (status) => resolve({ status, stderr, runningAtExit })));
  testContext.after(() => {
    if (child.exitCode === null && child.signalCode === null) process.kill(-child.pid, 'SIGKILL');
  });
  const deadline = Date.now() + 30000;
  while (!existsSync(host.runningContainer)) {
    const ended = child.exitCode ?? child.signalCode;
    assert.equal(ended, null, `the wrapper ended with ${ended} before the run was under way: ${stderr}`);
    assert.ok(Date.now() < deadline, `the run did not get under way: ${stderr}`);
    await setTimeout(20);
  }
  process.kill(-child.pid, signal);
  return closed;
}

// The name the `run` call gave its container.
const runName = ({ dockerCallsAsMade }) =>
  / --name (\S+) /.exec(dockerCallsAsMade().find((call) => / run --rm /.test(call)))[1];
const stopCalls = ({ dockerCalls }) => dockerCalls().filter((call) => / docker stop /.test(call));

const waysToRun = [
  ['a unit run', () => [branch, 'echo', 'hi']],
  ['a run with --in-place', () => ['--in-place', 'echo', 'hi']],
  ['a run with --workdir', ({ base }) => ['--workdir', base, 'echo', 'hi']],
];
const signals = [
  ['SIGINT', 130, {}, ''],
  ['SIGTERM', 130, {}, ''],
  ['SIGHUP', 129, {}, ''],
  ['SIGINT', 130, { ignoringInt: true }, ', started with it ignored,'],
  ['SIGTERM', 143, { onTerm: 143 }, ', of a Compose that gives 143,'],
];

for (const [way, argumentsOf] of waysToRun) {
  for (const [signal, status, options, titleQualifier] of signals) {
    const title = `the wrapper of ${way}${titleQualifier} stops the container that ${signal} left running`;
    test(title, async (testContext) => {
      const host = setUp(testContext);
      // A stop that takes a moment, so that a wrapper that does not wait for it is gone while the container runs.
      writeFileSync(host.stopScript, `node -e 'setTimeout(() => {}, 300)'\n`);

      const result = await signalled(testContext, host, argumentsOf(host), signal, options);

      assert.equal(result.status, status, result.stderr);
      assert.equal(result.runningAtExit, false, result.stderr);
      const stop = ` docker stop --signal SIGTERM -t 30 ${runName(host)}`;
      assert.ok(host.dockerCallsAsMade().at(-1).endsWith(stop), host.dockerCallsAsMade().join('\n'));
    });
  }
}

test('the wrapper keeps the clone and says so when a Docker before 23.0 refuses the stop', async (testContext) => {
  const host = setUp(testContext);
  writeFileSync(host.oldDocker, '');

  const result = await signalled(testContext, host, [branch, 'echo', 'hi'], 'SIGINT');

  assert.equal(result.status, 130, result.stderr);
  assert.equal(result.runningAtExit, true, result.stderr);
  assert.equal(stopCalls(host).length, 1);
  assert.match(result.stderr, /still running, so nothing was fetched/);
  assert.equal(existsSync(host.clone), true);
});

// A signal that arrives before `docker compose run` is there to get it. A DEBUG trap of bash, set in the wrapper alone,
// sends it as the wrapper comes to export the secrets, the last thing it does before it sets its own trap.
for (const [way, argumentsOf] of waysToRun) {
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
    test(`the wrapper of ${way} starts nothing after a ${signal} that reaches it before the run`, (testContext) => {
      const host = setUp(testContext);
      const environmentFile = join(host.base, 'signal-before-run');
      writeFileSync(
        environmentFile,
        'if [[ "$0" == */sandbox.sh ]]; then\n' +
          `  set -T\n  trap '[ "$BASH_COMMAND" != export_secrets ] || kill -${signal.slice(3)} $$' DEBUG\nfi\n`,
      );

      const result = host.run(argumentsOf(host), { BASH_ENV: environmentFile });

      assert.equal(result.signal, signal, result.stderr);
      assert.deepEqual(
        host.dockerCalls().filter((call) => call.includes(' run --rm ')),
        [],
      );
    });
  }
}

// What the command does between the signal and its end, which the wrapper has to wait for.
const atStop = ({ stopScript, clone }, script) => writeFileSync(stopScript, `set -e\ncd "${clone}"\n${script}\n`);

test('the wrapper brings back what a unit run committed while its container was stopped', async (testContext) => {
  const host = setUp(testContext);
  atStop(host, commitWork);

  const result = await signalled(testContext, host, [branch, 'echo', 'hi'], 'SIGINT');

  assert.equal(result.status, 130, result.stderr);
  assert.equal(subjectOf(host.git, branch), 'work');
  assert.equal(existsSync(host.clone), false);
});

test("the wrapper keeps sandbox/<branch> of a signalled unit run when the host's branch moved", async (testContext) => {
  const host = setUp(testContext);
  atStop(
    host,
    `${commitWork}\n` +
      `moved="$(git -C "${host.root}" commit-tree "${branch}^{tree}" -p ${branch} -m moved)"\n` +
      `git -C "${host.root}" update-ref refs/heads/${branch} "$moved"`,
  );

  const result = await signalled(testContext, host, [branch, 'echo', 'hi'], 'SIGTERM');

  assert.equal(result.status, 130, result.stderr);
  assert.equal(subjectOf(host.git, branch), 'moved');
  assert.equal(subjectOf(host.git, sandboxRef), 'work');
  assert.ok(result.stderr.includes(`git merge sandbox/${branch}`), result.stderr);
});

test('the wrapper keeps and names the clone of a signalled unit run with work the host lacks', async (testContext) => {
  const host = setUp(testContext);
  atStop(host, 'echo new > new.txt');

  const result = await signalled(testContext, host, [branch, 'echo', 'hi'], 'SIGHUP');

  assert.equal(result.status, 129, result.stderr);
  assert.equal(existsSync(join(host.clone, 'new.txt')), true);
  assert.ok(result.stderr.includes(host.clone), result.stderr);
  assert.ok(result.stderr.includes('new.txt'), result.stderr);
});

for (const [way, args] of [
  ['a unit run', [branch]],
  ['a run with --in-place', ['--in-place']],
]) {
  test(`the wrapper of ${way} stops no container that goes on after a run that gave 0`, (testContext) => {
    const host = setUp(testContext);
    host.agent(`echo 0123456789ab > "${host.runningContainer}"`);

    const result = host.run([...args, 'echo', 'hi']);

    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(stopCalls(host), []);
    assert.equal(existsSync(host.runningContainer), true);
  });

  test(`the wrapper of ${way} makes no stop call for a command that exits with 130`, (testContext) => {
    const host = setUp(testContext);
    host.agent('exit 130');

    const result = host.run([...args, 'echo', 'hi']);

    assert.equal(result.status, 130, result.stderr);
    assert.deepEqual(stopCalls(host), []);
  });
}

test('the wrapper of a run with --in-place exits with the status of the command', (testContext) => {
  const host = setUp(testContext);
  host.agent('exit 7');

  const result = host.run(['--in-place', 'echo', 'hi']);

  assert.equal(result.status, 7, result.stderr);
});

test('two runs with --in-place that go on at the same time name their containers apart', async (testContext) => {
  const host = setUp(testContext);
  const started = join(host.base, 'started');
  mkdirSync(started);
  // Each agent ends only once both have started, so neither run is over when the other is named.
  host.agent(
    `: > "${started}/$$"\n` +
      `for attempt in {1..200}; do\n` +
      `  runs=("${started}"/*)\n  [ "\${#runs[@]}" -lt 2 ] || exit 0\n` +
      `  node -e 'setTimeout(() => {}, 50)'\ndone\nexit 1`,
  );
  const inPlace = () =>
    new Promise((resolve) =>
      spawn(join(host.container, 'sandbox.sh'), [host.root, '--in-place', 'echo', 'hi'], {
        env: { HOME: host.home, PATH: host.bin },
        stdio: 'ignore',
      }).on('close', resolve),
    );

  assert.deepEqual(await Promise.all([inPlace(), inPlace()]), [0, 0]);

  const names = host.dockerCallsAsMade().map((call) => / --name (\S+) /.exec(call)?.[1]);
  assert.equal(names.length, 2);
  assert.ok(names.every((name) => /^project-sandbox-run-\d+-\d+$/.test(name)), names.join(' '));
  assert.notEqual(names[0], names[1]);
});
