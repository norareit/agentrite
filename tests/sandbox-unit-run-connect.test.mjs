// `--connect`, the terminal, and its refusals.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { skipReason } from './skip-reason.mjs';
import { writeCommand } from './wrapper-fixture.mjs';
import { UTIL_LINUX_SCRIPT } from './terminal-skip.mjs';
import {
  kitPath,
  branch,
  containerName,
  sandboxRef,
  setUp,
  setUpWithBuildDue,
  commitUnit,
  commitWork,
  subjectOf,
  hasRef,
  firstCommandGets,
  connectCall,
  markRunning,
  assertNothingRan,
} from './unit-run-project.mjs';

// Connecting: `--connect` runs a command in the container of the unit run that is under way, and starts nothing.

for (const unit of [branch, '0026']) {
  test(
    `--connect ${unit} runs the command in the container of the run of ${branch}, and nothing else`,
    (testContext) => {
      const host = setUp(testContext);
      markRunning(host);
      const result = host.run(['--connect', unit, 'echo', 'hi']);
      assert.equal(result.status, 0, result.stderr);
      assert.equal(result.stderr, '');
      assert.deepEqual(host.dockerCalls(), [connectCall('echo hi')]);
    },
  );

  test(`--connect ${unit} with no command opens the shell a unit run opens`, (testContext) => {
    const host = setUp(testContext);
    markRunning(host);
    const result = host.run(['--connect', unit]);
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(host.dockerCalls(), [connectCall('bash')]);
  });
}

test('--connect exits with the status the connected command exited with', (testContext) => {
  const host = setUp(testContext);
  markRunning(host);
  writeFileSync(host.execStatus, '7\n');
  const result = host.run(['--connect', branch, 'echo', 'hi']);
  assert.equal(result.status, 7, result.stderr);
  assert.deepEqual(host.dockerCalls(), [connectCall('echo hi')]);
});

// The host's terminal: a unit run and a connected command are each given the TERM and the COLORTERM of the shell
// the wrapper was started from. A run is given each when it is set and not empty there. A connected command is
// given both in every call, empty for one the shell lacks, which the image's script removes.
test("a unit run passes the host's TERM and COLORTERM to the command", (testContext) => {
  const { clone, run, dockerCalls, unitRun, logs } = setUp(testContext);
  const result = run([branch, 'echo', 'hi'], { TERM: 'xterm-256color', COLORTERM: 'truecolor' });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(
    dockerCalls(),
    unitRun(clone, '', logs, '--env TERM=xterm-256color --env COLORTERM=truecolor '),
  );
});

for (const [shell, env, given] of [
  [
    'with TERM and COLORTERM',
    { TERM: 'xterm-256color', COLORTERM: 'truecolor' },
    { term: 'xterm-256color', colorterm: 'truecolor' },
  ],
  ['with a TERM of tmux and no COLORTERM', { TERM: 'tmux-256color' }, { term: 'tmux-256color' }],
  ['with TERM and an empty COLORTERM', { TERM: 'xterm-256color', COLORTERM: '' }, { term: 'xterm-256color' }],
  ['with neither', {}, {}],
]) {
  test(
    `--connect gives the command what its own shell has of the two, the rest empty, from a shell ${shell}`,
    (testContext) => {
      const host = setUp(testContext);
      markRunning(host);
      const result = host.run(['--connect', branch, 'echo', 'hi'], env);
      assert.equal(result.status, 0, result.stderr);
      assert.deepEqual(host.dockerCalls(), [connectCall('echo hi', given)]);
    },
  );
}

// `script` of util-linux runs a command on a terminal of its own. It is the suite's, not the wrapper's, so it is
// taken from the suite's PATH and is not in the stand-in's `bin`. A host without it skips the test, and the reason
// says where the whole suite runs.
test('--connect gives the command a terminal when the wrapper is run from one', (testContext) => {
  if (UTIL_LINUX_SCRIPT === undefined) {
    testContext.skip(
      skipReason('script of util-linux, which runs the wrapper on a terminal, is not on the PATH of the suite'),
    );
    return;
  }
  const host = setUp(testContext);
  markRunning(host);
  const wrapper = `'${join(host.container, 'sandbox.sh')}' '${host.root}' --connect ${branch} echo hi`;
  const result = spawnSync(UTIL_LINUX_SCRIPT, ['--quiet', '--return', '--command', wrapper, '/dev/null'], {
    encoding: 'utf-8',
    env: { HOME: host.home, PATH: host.bin },
  });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.deepEqual(host.dockerCalls(), [connectCall('echo hi', { tty: true })]);
});

test(
  '--connect gives the command what the entrypoint, the compose file and the image give the first',
  (testContext) => {
    const gets = firstCommandGets();
    const host = setUp(testContext);
    markRunning(host);
    const result = host.run(['--connect', branch]);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(gets.user, gets.becomes);
    assert.deepEqual(host.dockerCalls(), [
      `AGENTRITE_CONTAINER=${kitPath} docker exec --interactive --user ${gets.becomes} ` +
        `--workdir ${gets.workingDirectory} --env HOME=${gets.home} --env USER=${gets.user} ` +
        `--env LOGNAME=${gets.logname} --env TERM= --env COLORTERM= ${containerName} ` +
        `${gets.through} ${gets.defaultCommand}`,
    ]);
    assert.ok(!host.dockerCalls()[0].includes('--env PATH'), 'the connected command is given no PATH');
  },
);

test('--connect builds, asks, clones, cuts and fetches nothing, and makes no directory on the host', (testContext) => {
  const host = setUpWithBuildDue(testContext);
  const { home, state, logs, run, git, dockerCalls, npmCalls } = host;
  markRunning(host);
  const before = { refs: git('for-each-ref'), status: git('status', '--porcelain') };

  const result = run(['--connect', '0026', 'echo', 'hi']);

  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(dockerCalls(), [connectCall('echo hi')]);
  assert.deepEqual(npmCalls(), []);
  assert.equal(existsSync(state), false);
  assert.equal(existsSync(logs), false);
  assert.equal(existsSync(join(home, '.local')), false);
  assert.deepEqual({ refs: git('for-each-ref'), status: git('status', '--porcelain') }, before);
});

// The agent of the unit run connects twice to its own run, as a developer does from two other terminals while
// the first command is at work. The container is running while it does, and has stopped when the script ends.
test(
  'a unit run to which commands were connected lands its work and removes the clone as it does without',
  (testContext) => {
    const host = setUp(testContext);
    const { root, container, clone, run, git, agent, runningContainer, dockerCalls, unitRun } = host;
    const connect = (word) => `"${join(container, 'sandbox.sh')}" "${root}" --connect ${branch} echo ${word}`;
    agent(
      `echo 0123456789ab > "${runningContainer}"\n${connect('one')}\n${connect('two')}\n` +
        `rm "${runningContainer}"\n${commitWork}`,
    );

    const result = run([branch, 'echo', 'hi']);

    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(dockerCalls(), [...unitRun(clone), connectCall('echo one'), connectCall('echo two')]);
    assert.equal(subjectOf(git, branch), 'work');
    assert.equal(hasRef(git, sandboxRef), false);
    assert.equal(existsSync(clone), false);
  },
);

test('--connect with no unit is refused, and names --connect and its form', (testContext) => {
  const host = setUpWithBuildDue(testContext);
  markRunning(host);
  const result = host.run(['--connect']);
  assertNothingRan(host, result, 2);
  assert.ok(result.stderr.includes('sandbox.sh: --connect needs a unit.\n'), result.stderr);
  assert.ok(result.stderr.includes('sandbox.sh --connect UNIT [--variant NAME] [COMMAND...]\n'), result.stderr);
});

for (const unit of ['claude', '0031']) {
  test(`--connect ${unit} is refused for a unit that names no branch, and cuts none`, (testContext) => {
    const host = setUpWithBuildDue(testContext);
    markRunning(host);
    commitUnit(host, 'kind: feature');
    const refs = host.git('for-each-ref');
    const result = host.run(['--connect', unit, 'echo', 'hi']);
    assertNothingRan(host, result, 1);
    assert.ok(result.stderr.includes(`sandbox.sh: '${unit}' names no local branch`), result.stderr);
    assert.ok(result.stderr.includes('So there is no run to connect to.\n'), result.stderr);
    assert.doesNotMatch(result.stderr, /cut/);
    assert.doesNotMatch(result.stderr, /sandbox\.sh --in-place /);
    assert.equal(host.git('for-each-ref'), refs);
  });
}

test('--connect 0010 is refused, and lists the branches the number names', (testContext) => {
  const host = setUpWithBuildDue(testContext);
  markRunning(host);
  const result = host.run(['--connect', '0010', 'echo', 'hi']);
  assertNothingRan(host, result, 1);
  assert.match(result.stderr, /^ {2}feature-0010-init$/m);
  assert.match(result.stderr, /^ {2}feature-0010-init2$/m);
});

for (const unit of [branch, '0026']) {
  test(
    `--connect ${unit} is refused while no container of the run is running, and names the command`,
    (testContext) => {
      const host = setUpWithBuildDue(testContext);
      const result = host.run(['--connect', unit, 'echo', 'hi']);
      assertNothingRan(host, result, 1);
      assert.ok(
        result.stderr.includes(
          `sandbox.sh: no run is under way for '${unit}': the container ${containerName} is not running.\n`,
        ),
        result.stderr,
      );
      assert.ok(result.stderr.includes(`Start one with 'sandbox.sh ${unit}'.\n`), result.stderr);
    },
  );
}

test('--connect is refused when Docker cannot say whether the container is running', (testContext) => {
  const host = setUpWithBuildDue(testContext);
  markRunning(host);
  writeFileSync(host.psFails, '');
  const result = host.run(['--connect', branch, 'echo', 'hi']);
  assertNothingRan(host, result, 1);
  assert.match(result.stderr, /sandbox\.sh: could not ask Docker whether/);
  assert.ok(result.stderr.includes('Nothing was run.\n'), result.stderr);
});

for (const [option, value] of [
  ['--in-place', () => []],
  ['--workdir', (base) => [base]],
  ['--mount', (base) => [base]],
  ['--rebuild', () => []],
]) {
  for (const [where, order] of [
    ['before', (given) => [...given, '--connect']],
    ['after', (given) => ['--connect', ...given]],
  ]) {
    test(`--connect is refused with ${option} ${where} it, and names the option`, (testContext) => {
      const host = setUpWithBuildDue(testContext);
      markRunning(host);
      const result = host.run([...order([option, ...value(host.base)]), branch, 'echo', 'hi']);
      assertNothingRan(host, result, 2);
      assert.ok(
        result.stderr.includes(`sandbox.sh: --connect cannot be given together with ${option}.\n`),
        result.stderr,
      );
      assert.ok(result.stderr.includes('That is an option of a run, and --connect starts none.\n'), result.stderr);
    });
  }
}

// What the review of 7db50d7 found: the refusal must not wait for the option's directory to be read.
for (const option of ['--workdir', '--mount']) {
  for (const [where, order] of [
    ['before', (given) => [...given, '--connect']],
    ['after', (given) => ['--connect', ...given]],
  ]) {
    test(`--connect is refused with ${option} ${where} it and a directory that is not there`, (testContext) => {
      const host = setUpWithBuildDue(testContext);
      markRunning(host);
      const missing = join(host.base, 'not-there');
      const result = host.run([...order([option, missing]), branch, 'echo', 'hi']);
      assertNothingRan(host, result, 2);
      assert.ok(
        result.stderr.includes(`sandbox.sh: --connect cannot be given together with ${option}.\n`),
        result.stderr,
      );
      assert.doesNotMatch(result.stderr, /No such file or directory/);
    });
  }
}

test('--connect is refused as root, like a run', (testContext) => {
  const host = setUp(testContext);
  markRunning(host);
  // The stand-in's `id` is a link to the host's own, which writing through would reach.
  rmSync(join(host.bin, 'id'));
  writeCommand(host.bin, 'id', 'echo 0');
  const result = host.run(['--connect', branch, 'echo', 'hi']);
  assert.equal(result.status, 1, result.stderr);
  assert.match(result.stderr, /sandbox\.sh: refusing to run as root/);
  assert.deepEqual(host.dockerCalls(), []);
});

// A project whose compose file still configures the service `agent` is refused for a unit run and for --connect
// alike, before a clone, a container or a call of Docker besides the reading of the configuration.
for (const [what, args] of [
  ['a unit run', [branch, 'echo', 'hi']],
  ['--connect', ['--connect', branch, 'echo', 'hi']],
]) {
  test(`the wrapper refuses a project whose service is still agent, given ${what}`, (testContext) => {
    const { root, state, run, dockerCalls } = setUp(testContext);
    writeFileSync(join(root, 'sandbox', 'compose.project.yml'), 'services:\n  agent:\n    mem_limit: 8g\n');
    const result = run(args);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /^sandbox\.sh: /);
    assert.ok(result.stderr.includes(`${root}/sandbox/compose.project.yml`), result.stderr);
    assert.match(result.stderr, /service is named sandbox/);
    assert.match(result.stderr, /rename agent: under services: to sandbox:/);
    assert.deepEqual(dockerCalls(), []);
    assert.equal(existsSync(join(state, 'agentrite')), false);
  });
}
