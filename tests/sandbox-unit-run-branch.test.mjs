// The cutting of the unit's branch, the shim, what cuts nothing, and a default branch that is not `master`.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import {
  kitPath,
  settingsFor,
  branch,
  ownMounts,
  containerName,
  setUp,
  setUpWithBuildDue,
  formLines,
  cutDirectory,
  commitUnit,
  draftSays,
  implementedSays,
  moveToMain,
} from './unit-run-project.mjs';

// What makes the wrapper cut nothing, each with what its message must name.
const noCut = [
  {
    name: 'a unit that is draft on master',
    unit: '0031',
    arrange: (host) => commitUnit(host, 'kind: feature\nstatus: draft\ntimestamp: 2026-10-05T13:45:27Z'),
    says: draftSays,
  },
  {
    name: 'a unit that is implemented on master',
    unit: '0031',
    arrange: (host) => {
      commitUnit(host, 'kind: feature\nstatus: implemented\ntimestamp: 2026-10-05T13:45:27Z');
    },
    says: implementedSays,
  },
  {
    name: 'digits master holds no unit of',
    unit: '0099',
    arrange: (host) => commitUnit(host, 'kind: feature'),
    says: [/'0099' names no local branch/, /master holds no unit of that number in changes\//],
  },
  {
    name: 'digits that only open a longer number',
    unit: '003',
    arrange: (host) => commitUnit(host, 'kind: feature'),
    says: [/'003' names no local branch/, /master holds no unit of that number in changes\//],
  },
  {
    name: 'digits that open two directories on master',
    unit: '0031',
    arrange: (host) => {
      mkdirSync(join(host.root, 'changes', `${cutDirectory}-too`), { recursive: true });
      writeFileSync(join(host.root, 'changes', `${cutDirectory}-too`, 'record.md'), '---\nkind: bug\n---\n');
      commitUnit(host, 'kind: feature');
    },
    says: [
      /'0031' names no local branch, and master holds more than one unit of that number:/,
      /^ {2}changes\/0031-cut-me$/m,
      /^ {2}changes\/0031-cut-me-too$/m,
    ],
  },
  {
    name: 'a unit that is in the working tree and not on master',
    unit: '0031',
    arrange: ({ root }) => {
      mkdirSync(join(root, 'changes', cutDirectory), { recursive: true });
      writeFileSync(join(root, 'changes', cutDirectory, 'record.md'), '---\nkind: feature\n---\n');
    },
    says: [/master holds no unit of that number in changes\//],
  },
  {
    name: 'a unit with no record',
    unit: '0031',
    arrange: (host) => commitUnit(host, '', { 'spec.md': '# Cut me\n' }),
    says: [/changes\/0031-cut-me\/record\.md/, /cannot be read/],
  },
  {
    name: 'a record with no kind',
    unit: '0031',
    arrange: (host) => commitUnit(host, 'status: approved'),
    says: [/changes\/0031-cut-me\/record\.md/, /names no kind/],
  },
  {
    name: 'a record with a kind the kit does not have',
    unit: '0031',
    arrange: (host) => commitUnit(host, 'kind: chore'),
    says: [/changes\/0031-cut-me\/record\.md/, /names no kind/],
  },
  {
    name: 'a unit cancelled on master',
    unit: '0031',
    arrange: (host) => commitUnit(host, 'kind: feature\nstatus: cancelled\ntimestamp: 2026-10-05T13:45:27Z'),
    says: [
      /^sandbox\.sh: changes\/0031-cut-me is cancelled on master, so no branch is cut for it\.$/m,
      /^Taking its idea up again is a new unit that names 0031-cut-me in supersedes\.$/m,
    ],
  },
  {
    name: 'a repository with no branch master',
    unit: '0031',
    arrange: (host) => {
      commitUnit(host, 'kind: feature');
      host.git('branch', '--move', 'master', 'main');
    },
    says: [
      /'0031' names no local branch, and there is no local branch master to cut one from\./,
      /^agentrite\.json names master as the default branch\.$/m,
    ],
  },
  {
    name: 'a default branch that is a tag and no branch',
    unit: '0031',
    arrange: (host) => {
      commitUnit(host, 'kind: feature');
      host.git('tag', 'released');
      writeFileSync(join(host.root, 'agentrite.json'), settingsFor('released'));
    },
    says: [/no local branch released to cut one from/, /^agentrite\.json names released as the default branch\.$/m],
  },
  {
    name: 'a project with no agentrite.json',
    unit: '0031',
    arrange: (host) => {
      commitUnit(host, 'kind: feature');
      // The file stays committed on master: it is the one of the working tree that is read.
      rmSync(join(host.root, 'agentrite.json'));
    },
    // Unit 0058, R7: the start reads bell before a branch is cut, and is refused for it.
    says: [
      new RegExp(
        '^agentrite: the project has no agentrite\\.json, so bell is missing\\. It must hold true or false\\. ' +
          'Run: npx agentrite config, which writes one$',
        'm',
      ),
    ],
  },
  {
    name: 'an agentrite.json that is not JSON',
    unit: '0031',
    arrange: (host) => {
      commitUnit(host, 'kind: feature');
      writeFileSync(join(host.root, 'agentrite.json'), 'not json');
    },
    says: [/^agentrite: agentrite\.json is not JSON: .*, so bell cannot be read\. It must hold true or false$/m],
  },
  // Unit 0058, R7
  {
    name: 'an agentrite.json that lacks bell',
    unit: '0031',
    arrange: (host) => {
      commitUnit(host, 'kind: feature');
      writeFileSync(join(host.root, 'agentrite.json'), settingsFor('master').replace('  "bell": false,\n', ''));
    },
    says: [/^agentrite: agentrite\.json: bell is missing\. It must hold true or false$/m],
  },
  {
    name: 'an agentrite.json that is not valid in a key the wrapper does not use',
    unit: '0031',
    arrange: (host) => {
      commitUnit(host, 'kind: feature');
      const text = settingsFor('master').replace('"sandbox": true', '"sandbox": "yes"');
      writeFileSync(join(host.root, 'agentrite.json'), text);
    },
    says: [
      /^agentrite: agentrite\.json: sandbox is "yes"\. It must hold true or false$/m,
      /^sandbox\.sh: so no branch is cut for '0031'\.$/m,
    ],
  },
  // Unit 0092, R4: the start reads the host's cleanupPeriodDays before a branch is cut, and is refused for it.
  {
    name: "a host's ~/.claude/settings.json that is not JSON",
    unit: '0031',
    arrange: (host) => {
      commitUnit(host, 'kind: feature');
      mkdirSync(join(host.home, '.claude'));
      writeFileSync(join(host.home, '.claude', 'settings.json'), 'not json');
    },
    says: [/^agentrite: .*\/\.claude\/settings\.json is not a JSON object: .*, so cleanupPeriodDays cannot be read\./m],
  },
  // Unit 0054, R4
  {
    name: 'an agentrite.json whose standards names no file',
    unit: '0031',
    arrange: (host) => {
      commitUnit(host, 'kind: feature');
      rmSync(join(host.root, 'node_modules', 'agentrite', 'standards.md'));
    },
    says: [
      new RegExp(
        '^agentrite: agentrite\\.json: standards is "node_modules/agentrite/standards\\.md", and there is no file ' +
          "at it\\. It must name a file in the project's working tree$",
        'm',
      ),
      /^sandbox\.sh: so no branch is cut for '0031'\.$/m,
    ],
  },
];

for (const unit of [branch, '0026']) {
  test(`the wrapper runs the branch ${branch} for the unit ${unit}`, (testContext) => {
    const { clone, run, dockerCalls, unitRun } = setUp(testContext);
    const result = run([unit, 'echo', 'hi']);
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(dockerCalls(), unitRun(clone));
  });
}

test('the wrapper lists the branches an ID names when there are several, and starts nothing', (testContext) => {
  const { state, run, dockerCalls, npmCalls } = setUpWithBuildDue(testContext);
  const result = run(['0010', 'echo', 'hi']);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /^ {2}feature-0010-init$/m);
  assert.match(result.stderr, /^ {2}feature-0010-init2$/m);
  assert.deepEqual(dockerCalls(), []);
  assert.deepEqual(npmCalls(), []);
  assert.equal(existsSync(state), false);
});

for (const unit of ['claude', 'feature-0031-cut-me']) {
  test(
    `the wrapper says that ${unit} names no branch and that a number gets one cut, and starts nothing`,
    (testContext) => {
      const { root, state, run, git, dockerCalls, npmCalls } = setUpWithBuildDue(testContext);
      commitUnit({ root, git }, 'kind: feature');
      const refs = git('for-each-ref');
      const result = run([unit, 'echo', 'hi']);
      assert.equal(result.status, 1);
      assert.ok(result.stderr.includes(`'${unit}'`), result.stderr);
      assert.ok(
        result.stderr.includes(
          "A unit's branch is cut from the default branch when the unit is given by its number.\n",
        ),
        result.stderr,
      );
      assert.doesNotMatch(result.stderr, /master/);
      for (const line of formLines) assert.ok(result.stderr.includes(`${line}\n`), result.stderr);
      assert.doesNotMatch(result.stderr, /made on the host/);
      assert.match(result.stderr, /sandbox\.sh --in-place /);
      assert.deepEqual(dockerCalls(), []);
      assert.deepEqual(npmCalls(), []);
      assert.equal(existsSync(state), false);
      assert.equal(git('for-each-ref'), refs);
    },
  );
}

// The cutting of a unit's branch: the default branch holds the unit's directory and no branch holds its number.

for (const [kind, prefix] of [
  ['feature', 'feature'],
  ['bug', 'bugfix'],
  ['task', 'task'],
]) {
  test(
    `the wrapper cuts ${prefix}-${cutDirectory} from master for a ${kind} that has no branch, and runs it`,
    (testContext) => {
      const host = setUp(testContext);
      const { root, state, run, git, dockerCalls, unitRun } = host;
      const commit = commitUnit(host, `kind: ${kind}\nstatus: approved\ntimestamp: 2026-10-05T13:45:27Z`);
      const cut = `${prefix}-${cutDirectory}`;

      const result = run(['0031', 'echo', 'hi']);

      assert.equal(result.status, 0, result.stderr);
      assert.ok(
        result.stderr.includes(`sandbox.sh: cut ${cut} from master at ${commit}, for changes/${cutDirectory}.\n`),
        result.stderr,
      );
      assert.equal(git('rev-parse', `refs/heads/${cut}`), git('rev-parse', 'refs/heads/master'));
      const calls = unitRun(join(state, 'agentrite', 'project-sandbox', cut));
      assert.deepEqual(
        dockerCalls(),
        calls.map((call) => call.replaceAll(containerName, `project-sandbox-${cut}`)),
      );
      assert.equal(existsSync(join(root, '.git', 'refs', 'remotes', 'sandbox')), false);
    },
  );
}

// Unit 0095, R12, R24: the shim of a project with the process passes the project root first and no mode, as every
// shim before the sandbox-only mode did, and the wrapper runs as it did.
test(
  'a run started as a shim of today starts it, with no mode, finds a unit by its number, cuts it and gives the hook',
  (testContext) => {
    const host = setUp(testContext, { recorded: ['AGENTRITE_CONTAINER', 'SANDBOX_GIT_HOOKS_PATH'] });
    rmSync(host.imageLabels);
    const commit = commitUnit(host, 'kind: feature\nstatus: approved\ntimestamp: 2026-10-05T13:45:27Z');
    const cut = `feature-${cutDirectory}`;

    const result = host.run(['0031', 'echo', 'hi']);

    assert.equal(result.status, 0, result.stderr);
    assert.ok(
      result.stderr.includes(`sandbox.sh: cut ${cut} from master at ${commit}, for changes/${cutDirectory}.\n`),
      result.stderr,
    );
    const calls = host.dockerCalls();
    assert.ok(calls.some((call) => call.includes(' build')), calls.join('\n'));
    const opening = `AGENTRITE_CONTAINER=${kitPath} SANDBOX_GIT_HOOKS_PATH=/usr/local/lib/agentrite/hooks docker `;
    for (const call of calls) assert.ok(call.startsWith(opening), call);
    const clone = join(host.state, 'agentrite', 'project-sandbox', cut);
    assert.ok(
      calls.at(-1).includes(
        `--volume ${clone}:/work ${ownMounts(host.root, cutDirectory)}`,
      ),
      calls.at(-1),
    );
  },
);

for (const status of ['approved', 'in-progress']) {
  test(`the wrapper cuts feature-${cutDirectory} from master for a unit that is ${status} there`, (testContext) => {
    const host = setUp(testContext);
    const { run, git } = host;
    const commit = commitUnit(host, `kind: feature\nstatus: ${status}\ntimestamp: 2026-10-05T13:45:27Z`);

    const result = run(['0031', 'echo', 'hi']);

    assert.equal(result.status, 0, result.stderr);
    const cut = `feature-${cutDirectory}`;
    assert.ok(
      result.stderr.includes(`sandbox.sh: cut ${cut} from master at ${commit}, for changes/${cutDirectory}.\n`),
      result.stderr,
    );
    assert.equal(git('rev-parse', `refs/heads/${cut}`), git('rev-parse', 'refs/heads/master'));
  });
}

test('the wrapper cuts the branch before it builds: a build that fails leaves the branch cut', (testContext) => {
  const host = setUp(testContext, { imageExists: false });
  const { run, git, buildFails, dockerCalls } = host;
  commitUnit(host, 'kind: feature');
  writeFileSync(buildFails, '');

  const result = run(['0031', 'echo', 'hi']);

  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /^sandbox\.sh: cut feature-0031-cut-me from master at /m);
  assert.equal(git('rev-parse', 'refs/heads/feature-0031-cut-me'), git('rev-parse', 'refs/heads/master'));
  assert.equal(dockerCalls().filter((call) => / run /.test(call)).length, 0);
  assert.ok(result.stderr.indexOf('sandbox.sh: cut ') < result.stderr.indexOf('failed to solve'), result.stderr);
});

test(
  'cutting a branch leaves the checked out branch, the tree, the index and every other branch as they were',
  (testContext) => {
    const host = setUp(testContext);
    const { root, run, git } = host;
    commitUnit(host, 'kind: feature');
    git('checkout', '--quiet', 'feature-0010-init');
    writeFileSync(join(root, '.gitignore'), 'node_modules\n.reviews\n.env\nchanged, not staged\n');
    writeFileSync(join(root, 'staged.txt'), 'staged\n');
    git('add', 'staged.txt');
    const before = {
      head: git('symbolic-ref', 'HEAD'),
      status: git('status', '--porcelain', '--untracked-files=all'),
      unstaged: git('diff'),
      staged: git('diff', '--cached'),
      refs: git('for-each-ref'),
    };

    const result = run(['0031', 'echo', 'hi']);

    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stderr, /^sandbox\.sh: cut feature-0031-cut-me from master at /m);
    const cutRef = `${git('rev-parse', 'master')} commit\trefs/heads/feature-0031-cut-me`;
    assert.deepEqual(
      {
        head: git('symbolic-ref', 'HEAD'),
        status: git('status', '--porcelain', '--untracked-files=all'),
        unstaged: git('diff'),
        staged: git('diff', '--cached'),
        refs: git('for-each-ref')
          .split('\n')
          .filter((ref) => ref !== cutRef)
          .join('\n'),
      },
      before,
    );
    assert.ok(git('for-each-ref').split('\n').includes(cutRef));
  },
);

test('a second run of a unit whose branch was cut runs that branch, and cuts nothing', (testContext) => {
  const host = setUp(testContext);
  const { run, git } = host;
  commitUnit(host, 'kind: feature');
  assert.equal(run(['0031', 'echo', 'hi']).status, 0);
  const refs = git('for-each-ref');

  const result = run(['0031', 'echo', 'hi']);

  assert.equal(result.status, 0, result.stderr);
  assert.doesNotMatch(result.stderr, /cut /);
  assert.equal(git('for-each-ref'), refs);
});

for (const { name, unit, arrange, says } of noCut) {
  test(`the wrapper cuts no branch for ${name}, says why, and starts nothing`, (testContext) => {
    const host = setUpWithBuildDue(testContext);
    const { state, run, git, dockerCalls, npmCalls } = host;
    arrange(host);
    const refs = git('for-each-ref');

    const result = run([unit, 'echo', 'hi']);

    assert.equal(result.status, 1, result.stderr);
    for (const said of says) assert.match(result.stderr, said);
    assert.doesNotMatch(result.stderr, /made on the host|sandbox\.sh: cut /);
    assert.equal(git('for-each-ref'), refs);
    assert.deepEqual(dockerCalls(), []);
    assert.deepEqual(npmCalls(), []);
    assert.equal(existsSync(state), false);
  });
}

// A default branch that is not `master`, in a repository that also has a branch `master`.

test('the wrapper cuts from the default branch agentrite.json names, and not from a branch master', (testContext) => {
  const host = setUp(testContext);
  const { state, run, git, dockerCalls, unitRun } = host;
  moveToMain(host);
  // A master that does not hold the unit: a cut from it would be refused.
  git('branch', 'master');
  const commit = commitUnit(host, 'kind: feature');

  const result = run(['0031', 'echo', 'hi']);

  assert.equal(result.status, 0, result.stderr);
  assert.ok(
    result.stderr.includes(`sandbox.sh: cut feature-0031-cut-me from main at ${commit}, for changes/0031-cut-me.\n`),
    result.stderr,
  );
  assert.doesNotMatch(result.stderr, /master/);
  assert.equal(git('rev-parse', 'refs/heads/feature-0031-cut-me'), git('rev-parse', 'refs/heads/main'));
  assert.notEqual(git('rev-parse', 'refs/heads/main'), git('rev-parse', 'refs/heads/master'));
  const calls = unitRun(join(state, 'agentrite', 'project-sandbox', 'feature-0031-cut-me'));
  assert.deepEqual(
    dockerCalls(),
    calls.map((call) => call.replaceAll(containerName, 'project-sandbox-feature-0031-cut-me')),
  );
});

test('the wrapper names the default branch in what it says of a unit the branch does not hold', (testContext) => {
  const host = setUpWithBuildDue(testContext);
  moveToMain(host);
  host.git('commit', '--quiet', '--message', 'the default branch is main');
  host.git('branch', 'master');

  const result = host.run(['0099', 'echo', 'hi']);

  assert.equal(result.status, 1);
  assert.match(result.stderr, /^main holds no unit of that number in changes\/, so there is no branch to cut\.$/m);
  assert.doesNotMatch(result.stderr, /master/);
  assert.deepEqual(host.dockerCalls(), []);
});

test(
  'the wrapper reads the agentrite.json of the working tree, whatever is committed and checked out',
  (testContext) => {
    const host = setUp(testContext);
    const { root, run, git } = host;
    // Committed, the file names master. The unit is on main alone, and the checkout is on a third branch.
    git('checkout', '--quiet', '-b', 'main');
    const commit = commitUnit(host, 'kind: feature');
    git('checkout', '--quiet', 'feature-0010-init');
    writeFileSync(join(root, 'agentrite.json'), settingsFor('main'));

    const result = run(['0031', 'echo', 'hi']);

    assert.equal(result.status, 0, result.stderr);
    assert.ok(result.stderr.includes(`sandbox.sh: cut feature-0031-cut-me from main at ${commit}, `), result.stderr);
    assert.equal(git('rev-parse', 'refs/heads/feature-0031-cut-me'), git('rev-parse', 'refs/heads/main'));
    assert.equal(git('show', 'main:agentrite.json'), settingsFor('master').trim());
    assert.equal(git('symbolic-ref', '--short', 'HEAD'), 'feature-0010-init');
  },
);
