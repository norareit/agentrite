// What a run and `--connect` read of `agentrite.json` and the host's settings.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { assertCloneHolds, bellEnvironment, bellMounts, reportClone } from './wrapper-fixture.mjs';
import {
  PROJECT_HARNESSES,
  settingsFor,
  branch,
  setUp,
  setUpWithBuildDue,
  formLines,
  connectCall,
  markRunning,
} from './unit-run-project.mjs';

// R7: the runs that cut no branch and make no clone read nothing of the file but bell, modelServer and harnesses,
// which units 0058, 0097 and 0104 have every start read, and --connect, which starts nothing, reads nothing of it. A
// unit run that makes a clone reads defaultBranch too, by unit 0179, so these unit runs resume a clone that an
// earlier run left.
for (const [what, settings, forms] of [
  [
    'an agentrite.json of bell, modelServer and harnesses alone',
    `${JSON.stringify({ bell: false, modelServer: false, harnesses: PROJECT_HARNESSES })}\n`,
    ['unit', 'in place', 'connect'],
  ],
  ['no agentrite.json', null, ['connect']],
  ['an agentrite.json that is not valid', 'not json', ['connect']],
]) {
  test(
    `a run that cuts no branch and makes no clone makes the calls it makes with a valid file, with ${what}`,
    (testContext) => {
      const withFile = setUp(testContext);
      const without = setUp(testContext);
      if (settings === null) rmSync(join(without.root, 'agentrite.json'));
      else writeFileSync(join(without.root, 'agentrite.json'), settings);

      for (const [form, args] of [
        ['unit', [branch, 'echo', 'hi']],
        ['unit', ['0026', 'echo', 'hi']],
        ['in place', ['--in-place', 'echo', 'hi']],
        ['in place', ['--workdir', (host) => host.base, 'echo', 'hi']],
        ['connect', ['--connect', branch, 'echo', 'hi']],
      ]) {
        if (!forms.includes(form)) continue;
        const results = [withFile, without].map((host) => {
          const connects = args[0] === '--connect';
          if (connects) markRunning(host);
          // The run before it landed and removed its clone, so an earlier run's clone is made again.
          if (form === 'unit') {
            execFileSync('git', ['clone', '--quiet', '--branch', branch, host.root, host.clone], {
              env: { HOME: host.home, PATH: process.env.PATH },
            });
          }
          const before = host.dockerCalls().length;
          const result = host.run(args.map((arg) => (typeof arg === 'function' ? arg(host) : arg)));
          if (connects) rmSync(host.runningContainer);
          // The calls of this run, with what differs between the two hosts taken out.
          const calls = host.dockerCalls().slice(before);
          return { result, calls: calls.map((call) => call.replaceAll(host.base, '<base>')) };
        });

        assert.equal(results[1].result.status, 0, results[1].result.stderr);
        assert.equal(results[0].result.status, 0, results[0].result.stderr);
        assert.ok(results[0].calls.length > 0, args.join(' '));
        assert.deepEqual(results[1].calls, results[0].calls);
        assert.equal(
          results[1].result.stderr.replaceAll(without.base, '<base>'),
          results[0].result.stderr.replaceAll(withFile.base, '<base>'),
        );
      }
    },
  );
}

// Unit 0058, R1, R7: a unit run reads bell at its start, and rings as it says.
test("a unit run with \"bell\": true gives the bell of the project's harnesses", (testContext) => {
  const { root, container, clone, run, dockerCalls, unitRun } = setUp(testContext);
  writeFileSync(join(root, 'agentrite.json'), settingsFor('master').replace('"bell": false', '"bell": true'));

  const result = run([branch, 'echo', 'hi']);

  assert.equal(result.status, 0, result.stderr);
  const bell = bellMounts(container, PROJECT_HARNESSES);
  assert.deepEqual(dockerCalls(), unitRun(clone, bell, undefined, '', bellEnvironment(PROJECT_HARNESSES)));
});

// Unit 0058, R7: --connect starts nothing, so it reads no bell and connects whatever the file holds of it.
test('--connect with an agentrite.json that lacks bell connects, reading nothing', (testContext) => {
  const host = setUp(testContext);
  writeFileSync(join(host.root, 'agentrite.json'), settingsFor('master').replace('  "bell": false,\n', ''));
  markRunning(host);

  const result = host.run(['--connect', branch, 'echo', 'hi']);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, '');
  assert.deepEqual(host.dockerCalls(), [connectCall('echo hi')]);
});

// 0104 R8: --connect reads no modelServer either: the container it joins has what its start admitted.
test('--connect with an agentrite.json that lacks modelServer connects, reading nothing', (testContext) => {
  const host = setUp(testContext);
  const settings = settingsFor('master');
  assert.ok(settings.includes('  "modelServer": false,\n'));
  writeFileSync(join(host.root, 'agentrite.json'), settings.replace('  "modelServer": false,\n', ''));
  markRunning(host);

  const result = host.run(['--connect', branch, 'echo', 'hi']);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, '');
  assert.deepEqual(host.dockerCalls(), [connectCall('echo hi')]);
});

// 0097 R18: --connect reads no harnesses either, and connects whatever the file holds of them.
test('--connect with an agentrite.json that lacks harnesses connects, reading nothing', (testContext) => {
  const host = setUp(testContext);
  writeFileSync(join(host.root, 'agentrite.json'), '{"bell": false, "harnesses": []}\n');
  markRunning(host);

  const result = host.run(['--connect', branch, 'echo', 'hi']);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, '');
  assert.deepEqual(host.dockerCalls(), [connectCall('echo hi')]);
});

// Unit 0092, R1, R7: --connect starts nothing, so it reads nothing of the host's settings and connects whatever
// they hold.
test("--connect with a host's ~/.claude/settings.json that is not JSON connects, reading nothing", (testContext) => {
  const host = setUp(testContext);
  mkdirSync(join(host.home, '.claude'));
  writeFileSync(join(host.home, '.claude', 'settings.json'), 'not json');
  markRunning(host);

  const result = host.run(['--connect', branch, 'echo', 'hi']);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, '');
  assert.deepEqual(host.dockerCalls(), [connectCall('echo hi')]);
});

test('the forms the wrapper lists say the default branch, and are printed without reading the file', (testContext) => {
  const { root, run } = setUpWithBuildDue(testContext);
  rmSync(join(root, 'agentrite.json'));

  const result = run([]);

  assert.equal(result.status, 2);
  for (const line of formLines) assert.ok(result.stderr.includes(`${line}\n`), result.stderr);
  assert.doesNotMatch(result.stderr, /master|agentrite\.json/);
});

// The start reads bell, modelServer and harnesses first, and refuses a file that lacks or breaks them with its own
// message, so the refusal of the reader of defaultBranch is for a file that holds the three alone.
test(
  "a run that would make a new clone is refused with a file that lacks defaultBranch, with the reader's message",
  (testContext) => {
    const host = setUpWithBuildDue(testContext);
    writeFileSync(
      join(host.root, 'agentrite.json'),
      `${JSON.stringify({ bell: false, modelServer: false, harnesses: PROJECT_HARNESSES })}\n`,
    );

    const result = host.run([branch, 'echo', 'hi']);

    assert.equal(result.status, 1, result.stderr);
    assert.match(result.stderr, /^agentrite: agentrite\.json: defaultBranch is missing\./m);
    assert.match(result.stderr, /^sandbox\.sh: so no clone is made for 'task-0026-doc'\.$/m);
    assert.deepEqual(host.dockerCalls(), []);
    assert.deepEqual(host.npmCalls(), []);
    assert.equal(existsSync(host.state), false);
  },
);

test('a unit run whose branch is the default branch fetches nothing and holds that branch alone', (testContext) => {
  const host = setUp(testContext);
  writeFileSync(join(host.root, 'agentrite.json'), settingsFor(branch));
  const seen = reportClone(host);

  const result = host.run([branch, 'echo', 'hi']);

  assert.equal(result.status, 0, result.stderr);
  assertCloneHolds(host, seen, branch, []);
});

test(
  'a clone of a host that renames its remote still gets the default branch as origin/<default branch>',
  (testContext) => {
    const host = setUp(testContext);
    host.git('config', '--global', 'clone.defaultRemoteName', 'upstream');
    const seen = reportClone(host);

    const result = host.run([branch, 'echo', 'hi']);

    assert.equal(result.status, 0, result.stderr);
    assertCloneHolds(host, seen, branch, ['master']);
  },
);

test(
  'a failed fetch of the default branch starts no container, and says where the clone is and what to do',
  (testContext) => {
    const host = setUp(testContext);
    // The host's upload-pack hides the branch, so the clone of the branch is made and the fetch of master is not.
    host.git('config', 'uploadpack.hideRefs', 'refs/heads/master');

    const result = host.run([branch, 'echo', 'hi']);

    assert.notEqual(result.status, 0, result.stderr);
    assert.match(result.stderr, /^sandbox\.sh: fetching master into the clone of task-0026-doc failed\.$/m);
    assert.ok(result.stderr.includes(`The clone is at ${host.clone} without origin/master.`), result.stderr);
    assert.match(result.stderr, /Discard it as 'Where things are kept on the host'/);
    assert.equal(
      host.dockerCalls().some((call) => call.includes(' run ')),
      false,
    );
    assert.equal(existsSync(host.clone), true);
  },
);

test(
  'a default branch that is shallow beyond what the run branch reaches is fetched as origin/<default branch>',
  (testContext) => {
    const host = setUp(testContext);
    const { root, git } = host;
    writeFileSync(join(root, 'later.md'), 'later\n');
    git('add', 'later.md');
    git('commit', '--quiet', '--message', 'master moves on');
    // The history of master stops at its tip, which the run's branch does not reach.
    writeFileSync(join(root, '.git', 'shallow'), `${git('rev-parse', 'master')}\n`);
    const seen = reportClone(host);

    const result = host.run([branch, 'echo', 'hi']);

    assert.equal(result.status, 0, result.stderr);
    assertCloneHolds(host, seen, branch, ['master']);
  },
);
