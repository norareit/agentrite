import assert from 'node:assert/strict';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import {
  chmodSync,
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  readlinkSync,
  realpathSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { test } from 'node:test';
import { setTimeout } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { commandWrapperPath } from './entrypoint-drop.mjs';
import { copySharedModules, copyKitInstructions, kitSettingsText } from './installed-kit.mjs';
import { skipReason } from './skip-reason.mjs';
import {
  assertCloneHolds,
  assertFormsListed,
  bellEnvironment,
  bellMounts,
  fakeHost,
  homeMount,
  hostVersions,
  imageLabelsText,
  installKitPackage,
  logDirectoriesOf,
  logDirectory,
  logMounts,
  variantDirectory,
  variantHomeCall,
  variantMount,
  reportClone,
  updateEnvironment,
  updateMounts,
  writeCommand,
} from './wrapper-fixture.mjs';
import { temporaryDirectory } from './temporary-directory.mjs';
import { UTIL_LINUX_SCRIPT } from './terminal-skip.mjs';

const kitContainer = fileURLToPath(new URL('../container/', import.meta.url));
const kitScripts = fileURLToPath(new URL('../scripts/', import.meta.url));
const kitPath = 'node_modules/agentrite/container';

// The harnesses of the project, which its agentrite.json names and its image holds.
const PROJECT_HARNESSES = ['claude'];

// The directories of the logs of the project's harnesses.
const logDirectories = logDirectoriesOf(PROJECT_HARNESSES);

// An agentrite.json that names `defaultBranch`, and in which the bell does not ring.
function settingsFor(defaultBranch) {
  return kitSettingsText({ defaultBranch, harnesses: PROJECT_HARNESSES, sandbox: true, bell: false });
}

const branch = 'task-0026-doc';
// The name of the directory of a run of `branch` in .reviews and .orchestrator.
const own = '0026-doc';

// The mounts of a unit run's own directories of .reviews and .orchestrator of the project at `root`.
const ownMounts = (root, directory) =>
  ['.reviews', '.orchestrator']
    .map((name) => `--volume ${root}/${name}/${directory}:/work/${name}/${directory} `)
    .join('');
const containerName = `project-sandbox-${branch}`;
const sandboxRef = `refs/remotes/sandbox/${branch}`;

// A project that is a git repository, with the kit's wrapper, its unit-clone.sh and its scripts installed under its
// ignored `node_modules`, and the host of `fakeHost`, whose Compose project is `project-sandbox`. The repository is
// on `master`, which its committed `agentrite.json` names as the default branch, and has three more branches, of
// which `task-0026-doc` is one commit ahead of `master`. It ignores
// `node_modules`, `.reviews` and `.env`, and holds a file that is not committed, `draft.txt`. The home has a git
// identity and nothing else, so the state directory is `.local/state` in it unless a run sets XDG_STATE_HOME. `run`
// runs the wrapper with the project root and `args`, and `git` runs the real git in the repository.
function setUp(testContext, { imageExists = true, recorded = ['AGENTRITE_CONTAINER'] } = {}) {
  const base = temporaryDirectory(testContext, 'sandbox-unit-run-');
  const root = join(base, 'project');
  const container = join(root, kitPath);
  mkdirSync(container, { recursive: true });
  for (const file of ['sandbox.sh', 'unit-clone.sh', 'compose.yml']) {
    copyFileSync(join(kitContainer, file), join(container, file));
  }
  chmodSync(join(container, 'sandbox.sh'), 0o755);
  // The wrapper runs the reader of agentrite.json from the kit's scripts/, beside its container/.
  cpSync(kitScripts, join(container, '..', 'scripts'), { recursive: true });
  // The files agentrite.json names, which the reader checks.
  copyKitInstructions(join(container, '..'));
  copySharedModules(join(container, '..'));
  installKitPackage(join(container, '..'));
  writeFileSync(join(root, 'agentrite.json'), settingsFor('master'));
  mkdirSync(join(root, 'sandbox'));
  writeFileSync(join(root, 'sandbox', 'compose.project.yml'), '');
  writeFileSync(join(root, '.gitignore'), 'node_modules\n.reviews\n.env\n');
  const home = join(base, 'home');
  mkdirSync(home);
  writeFileSync(join(home, '.gitconfig'), '[user]\n\tname = Tester\n\temail = tester@example.com\n');
  const host = fakeHost(base, recorded);
  writeFileSync(host.imageLabels, imageLabelsText({ claude: hostVersions.claude }));
  if (!imageExists) rmSync(host.imageLabels);

  const git = (...args) =>
    execFileSync('git', args, { cwd: root, encoding: 'utf-8', env: { HOME: home, PATH: process.env.PATH } }).trim();
  git('init', '--quiet', '--initial-branch', 'master');
  git('add', '.');
  git('commit', '--quiet', '--message', 'the project');
  git('branch', 'feature-0010-init');
  git('branch', 'feature-0010-init2');
  git('checkout', '--quiet', '-b', branch);
  writeFileSync(join(root, 'unit.md'), 'the unit\n');
  git('add', '.');
  git('commit', '--quiet', '--message', 'the unit');
  git('checkout', '--quiet', 'master');
  writeFileSync(join(root, 'draft.txt'), 'not committed\n');

  const state = join(home, '.local', 'state');
  const clone = join(state, 'agentrite', 'project-sandbox', branch);
  const run = (args, env = {}) =>
    spawnSync(join(container, 'sandbox.sh'), [root, ...args], {
      encoding: 'utf-8',
      env: { ...env, HOME: home, PATH: host.bin },
    });
  // What every recorded Compose call opens with.
  const compose =
    `AGENTRITE_CONTAINER=${kitPath} docker compose --project-directory ${root} ` +
    `-f ${container}/compose.yml -f ${root}/sandbox/compose.project.yml`;
  // The project's log directory, which is named after the root and lies in the home's data directory unless a run
  // sets XDG_DATA_HOME.
  const logs = logDirectory(join(home, '.local', 'share'), root);
  // The calls of a unit run that mounts `mounted` at /work, with the flags of the host's terminal in `terminal`
  // and then the environment of the project's harnesses and `environment` before the mounts, the files that turn
  // off the harnesses' updates and `mounts` after the three of the unit run, and the directories of `logDirectory`
  // last. The run's own directories are named after the branch, which names the clone.
  const unitRun = (mounted, mounts = '', logDirectory = logs, terminal = '', environment = '') => [
    `AGENTRITE_CONTAINER=${kitPath} docker rm ${containerName}`,
    `${compose} run --rm --name ${containerName} ${terminal}${updateEnvironment(PROJECT_HARNESSES)}${environment}` +
      `--volume ${mounted}:/work ` +
      `${ownMounts(root, basename(mounted).replace(/^[a-z]+-/, ''))}` +
      `${updateMounts(container, PROJECT_HARNESSES)}${mounts}${homeMount()}` +
      `${logMounts(logDirectory, PROJECT_HARNESSES)}` +
      'sandbox echo hi',
  ];
  // The script the stand-in `docker` runs as the agent, in the directory mounted at /work.
  const agent = (script) => writeFileSync(host.agentScript, `set -e\n${script}\n`);
  return { base, root, container, home, state, clone, logs, run, git, compose, unitRun, agent, ...host };
}

// A host on which a build would be due and would need the registry, so that a refusal that comes too late shows
// in the calls: no image, and no Claude Code on the host.
function setUpWithBuildDue(testContext) {
  const host = setUp(testContext, { imageExists: false });
  rmSync(join(host.bin, 'claude'));
  return host;
}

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

const formLines = [
  'An ID with no branch gets one, cut from the default branch once',
  'the unit is approved there. A draft unit gets none, nor does an',
  'implemented one: further work on it is a new unit.',
  "cut from the unit's branch as it is when it does not exist",
];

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

const cutDirectory = '0031-cut-me';

// Commits `files` as the unit's directory on the branch that is checked out, with whatever else the index holds,
// and returns the commit, abbreviated.
// The files are the record alone, with `frontmatter` between its two lines of dashes, unless others are given.
function commitUnit({ root, git }, frontmatter, files = { 'record.md': `---\n${frontmatter}\n---\n\n# Cut me\n` }) {
  mkdirSync(join(root, 'changes', cutDirectory), { recursive: true });
  for (const [name, content] of Object.entries(files)) {
    writeFileSync(join(root, 'changes', cutDirectory, name), content);
  }
  git('add', 'changes');
  git('commit', '--quiet', '--message', 'the spec of a unit');
  return git('rev-parse', '--short', 'HEAD');
}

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

const draftSays = [
  /^sandbox\.sh: changes\/0031-cut-me is draft on master and not approved, so no branch is cut for it\.$/m,
  /^Approve it on master with 'npx agentrite approve 0031-cut-me', and run the same command again\.$/m,
];
const implementedSays = [
  /^sandbox\.sh: changes\/0031-cut-me is implemented on master, so its work is done and no branch is cut for it\.$/m,
  /^Undoing or correcting implemented work is a new unit that names 0031-cut-me in supersedes\.$/m,
];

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

// Moves the repository of `setUp` to the default branch `main`, with an agentrite.json that names it and is in the
// index for the next commit.
function moveToMain({ root, git }) {
  git('branch', '--move', 'master', 'main');
  writeFileSync(join(root, 'agentrite.json'), settingsFor('main'));
  git('add', 'agentrite.json');
}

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

// R30: inside the clone the change check reads the clone's own file and finds its base as origin/<default branch>.
test('the change check inside the clone of a unit run compares with origin/<default branch>', (testContext) => {
  const host = setUp(testContext);
  const { base, root, run, git, agent } = host;
  moveToMain(host);
  git('commit', '--quiet', '--message', 'the default branch is main');
  // A master that does not hold the frozen unit: a check against it would find nothing changed.
  git('branch', 'master');
  mkdirSync(join(root, 'changes', '0001-frozen'), { recursive: true });
  writeFileSync(join(root, 'changes', '0001-frozen', 'record.md'), '---\nkind: feature\nstatus: implemented\n---\n');
  writeFileSync(join(root, 'changes', '0001-frozen', 'spec.md'), 'the spec\n');
  commitUnit(host, 'kind: feature\nstatus: approved');
  const report = join(base, 'check-report');
  agent(
    [
      // The clone has the default branch as origin/main alone, and its own committed agentrite.json.
      `git for-each-ref --format='%(refname)' > "${report}"`,
      `cat agentrite.json >> "${report}"`,
      'echo changed > changes/0001-frozen/spec.md',
      'git commit --quiet --all --message "change a frozen spec"',
      // What npm ci gives the clone: the files agentrite.json names, under node_modules.
      `node -e 'require("fs").mkdirSync("node_modules"); require("fs").symlinkSync(process.argv[1], ` +
        `"node_modules/agentrite")' "${join(kitScripts, '..')}"`,
      'status=0',
      `node "${kitScripts}check-changes.mjs" . >> "${report}" 2>&1 || status=$?`,
      `echo "status $status" >> "${report}"`,
    ].join('\n'),
  );

  const result = run(['0031', 'echo', 'hi']);

  assert.equal(result.status, 0, result.stderr);
  const reported = readFileSync(report, 'utf-8');
  assert.match(reported, /^refs\/remotes\/origin\/main$/m);
  assert.doesNotMatch(reported, /^refs\/heads\/(main|master)$/m);
  assert.ok(reported.includes(settingsFor('main')), reported);
  assert.match(reported, /^- 0001-frozen: spec\.md$/m);
  assert.match(reported, /^status 1$/m);
});

for (const unit of [branch, '0026']) {
  test(
    `the wrapper refuses a second run of ${unit} while its container is running, and names --connect`,
    (testContext) => {
      const { state, run, git, runningContainer, dockerCalls, npmCalls } = setUpWithBuildDue(testContext);
      writeFileSync(runningContainer, '0123456789ab\n');
      const refs = git('for-each-ref');
      const result = run([unit, 'echo', 'hi']);
      assert.equal(result.status, 1);
      assert.ok(result.stderr.includes(containerName), result.stderr);
      assert.match(result.stderr, /is running/);
      assert.ok(result.stderr.includes(`'docker stop ${containerName}'`), result.stderr);
      assert.ok(result.stderr.includes(`'sandbox.sh --connect ${unit} [COMMAND...]'`), result.stderr);
      assert.deepEqual(dockerCalls(), []);
      assert.deepEqual(npmCalls(), []);
      assert.equal(existsSync(state), false);
      assert.equal(git('for-each-ref'), refs);
    },
  );
}

test('the wrapper puts the clone under XDG_STATE_HOME when that is set', (testContext) => {
  const { base, home, run, dockerCalls, unitRun } = setUp(testContext);
  const state = join(base, 'state');
  const result = run([branch, 'echo', 'hi'], { XDG_STATE_HOME: state });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(dockerCalls(), unitRun(join(state, 'agentrite', 'project-sandbox', branch)));
  assert.equal(existsSync(join(home, '.local', 'state')), false);
});

// The logs of a unit run are those of the project, whatever branch is cloned and whatever Docker calls the project.
test(
  "a unit run mounts the log directories of the project root, which the wrapper made before Docker ran",
  (testContext) => {
    const { base, home, clone, logs, run, agent, dockerCalls, unitRun } = setUp(testContext);
    assert.equal(logs, join(home, '.local', 'share', 'agentrite', 'project'));
    const seen = join(base, 'seen');
    const both = logDirectories.map((directory) => `[ -d "${logs}/${directory}" ]`).join(' && ');
    agent(`${both} && echo both > "${seen}"`);
    const result = run([branch, 'echo', 'hi']);
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(dockerCalls(), unitRun(clone));
    assert.equal(readFileSync(seen, 'utf-8'), 'both\n');
    assert.deepEqual(readdirSync(join(home, '.local', 'share', 'agentrite')), ['project']);
    for (const directory of logDirectories) assert.equal(statSync(join(logs, directory)).uid, process.getuid());
  },
);

test(
  'a unit run mounts the log directories under XDG_DATA_HOME when that is set, and the clone stays put',
  (testContext) => {
    const { base, home, clone, run, dockerCalls, unitRun } = setUp(testContext);
    const data = join(base, 'data');
    const result = run([branch, 'echo', 'hi'], { XDG_DATA_HOME: data });
    assert.equal(result.status, 0, result.stderr);
    const logs = join(data, 'agentrite', 'project');
    assert.deepEqual(dockerCalls(), unitRun(clone, '', logs));
    for (const directory of logDirectories) assert.equal(statSync(join(logs, directory)).isDirectory(), true);
    assert.equal(existsSync(join(home, '.local', 'share')), false);
  },
);

test('the wrapper leaves no clone behind when the build fails', (testContext) => {
  const { clone, run, buildFails, dockerCalls, compose } = setUp(testContext, { imageExists: false });
  writeFileSync(buildFails, '');
  const result = run([branch, 'echo', 'hi']);
  assert.equal(result.status, 17);
  assert.match(result.stderr, /failed to solve: no network/);
  assert.deepEqual(dockerCalls(), [`${compose} build`]);
  assert.equal(existsSync(clone), false);
});

// The agent leaves a file that is not committed, so that the clone is kept and can be looked at after the run.
test(
  "the wrapper mounts a new clone of the branch, at the host's commit, that shares no file with the host",
  (testContext) => {
    const { root, clone, run, git, agent, dockerCalls, unitRun } = setUp(testContext);
    agent('echo kept > kept.txt');
    const result = run([branch, 'echo', 'hi']);
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(dockerCalls(), unitRun(clone));
    const inClone = (...args) => git('-C', clone, ...args);
    assert.equal(inClone('symbolic-ref', '--short', 'HEAD'), branch);
    assert.equal(inClone('rev-parse', 'HEAD'), git('rev-parse', branch));
    assert.equal(inClone('rev-parse', 'origin/master'), git('rev-parse', 'master'));
    assert.equal(readFileSync(join(clone, 'unit.md'), 'utf-8'), 'the unit\n');
    assert.equal(existsSync(join(clone, 'draft.txt')), false);
    assert.equal(existsSync(join(clone, 'node_modules')), false);
    // The pack protocol sends the objects in a pack of the clone's own, so no file of its store is the host's.
    const inodesOf = (directory) =>
      readdirSync(join(directory, '.git', 'objects'), { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => statSync(join(entry.parentPath, entry.name)).ino);
    const hostInodes = new Set(inodesOf(root));
    const cloneInodes = inodesOf(clone);
    assert.ok(cloneInodes.length > 0);
    assert.deepEqual(
      cloneInodes.filter((inode) => hostInodes.has(inode)),
      [],
    );
  },
);

test('the wrapper mounts a clone that is still there as it is, and says that it resumes it', (testContext) => {
  const { clone, run, agent, dockerCalls, unitRun } = setUp(testContext);
  agent('echo kept > kept.txt');
  assert.equal(run([branch, 'echo', 'hi']).status, 0);
  agent('cat kept.txt > seen.txt');
  const result = run([branch, 'echo', 'hi']);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stderr, /resum/i);
  assert.ok(result.stderr.includes(clone), result.stderr);
  assert.deepEqual(dockerCalls(), [...unitRun(clone), ...unitRun(clone)]);
  assert.equal(readFileSync(join(clone, 'seen.txt'), 'utf-8'), 'kept\n');
});

test(
  'the wrapper refuses a new clone while sandbox/<branch> holds commits the branch lacks, before it builds',
  (testContext) => {
    const { state, run, git, dockerCalls, npmCalls } = setUpWithBuildDue(testContext);
    const ahead = git('commit-tree', `${branch}^{tree}`, '-p', branch, '-m', 'an earlier run');
    git('update-ref', sandboxRef, ahead);
    const result = run([branch, 'echo', 'hi']);
    assert.equal(result.status, 1);
    assert.ok(result.stderr.includes(`sandbox/${branch}`), result.stderr);
    assert.match(result.stderr, /merge/);
    assert.deepEqual(dockerCalls(), []);
    assert.deepEqual(npmCalls(), []);
    assert.equal(existsSync(state), false);
    assert.equal(git('rev-parse', sandboxRef), ahead);
  },
);

test('the wrapper takes --rebuild and --mount before the unit as its options', (testContext) => {
  const { base, clone, run, dockerCalls, compose, unitRun } = setUp(testContext);
  const mounted = join(base, 'mounted');
  mkdirSync(mounted);
  const result = run(['--rebuild', '--mount', `${mounted}:ro`, '0026', 'echo', 'hi']);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(dockerCalls(), [`${compose} build`, ...unitRun(clone, `--volume ${mounted}:/mnt/mounted:ro `)]);
});

// The stand-in mounts nothing, so that a file written in a run's own directories reaches the host is left to the
// checks on a host with Docker.
test(
  "the wrapper mounts the run's own directories of .reviews and .orchestrator, and makes them itself",
  (testContext) => {
    const { base, root, clone, run, agent } = setUp(testContext);
    const seen = join(base, 'seen');
    agent(
      `[ -d .reviews/${own} ] && [ -d "${root}/.reviews/${own}" ] && [ -d .orchestrator/${own} ] && ` +
        `[ -d "${root}/.orchestrator/${own}" ] && echo all > "${seen}"\necho kept > kept.txt`,
    );
    const result = run([branch, 'echo', 'hi']);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(readFileSync(seen, 'utf-8'), 'all\n');
    for (const name of ['.reviews', '.orchestrator']) {
      for (const directory of [join(root, name, own), join(clone, name, own)]) {
        assert.equal(statSync(directory).uid, process.getuid(), directory);
        assert.deepEqual(readdirSync(directory), [], directory);
      }
    }
  },
);

// Unit 0180: a run sees its own reviews and runs alone.

test('a run of a variant mounts the two directories of the variant alone', (testContext) => {
  const { root, run, dockerCalls } = setUp(testContext);

  const result = run([branch, '--variant', 'opus', 'echo', 'hi']);

  assert.equal(result.status, 0, result.stderr);
  const call = dockerCalls().find((line) => line.includes(' compose '));
  assert.ok(call.includes(ownMounts(root, `${own}--opus`)), call);
  assert.equal(call.match(/:\/work\/\.(reviews|orchestrator)/g).length, 2, call);
});

test('a run on a branch that names no unit mounts neither directory, and says so before it starts', (testContext) => {
  const { root, base, run, git, dockerCalls, agent } = setUp(testContext);
  git('branch', 'topic');
  const seen = join(base, 'seen');
  agent(`echo CALLED >&2\n[ -e .reviews ] || [ -e .orchestrator ] || echo neither > "${seen}"`);

  const result = run(['topic', 'echo', 'hi']);

  assert.equal(result.status, 0, result.stderr);
  const said =
    "sandbox.sh: the branch topic is not named as a unit's branch is, <kind>-<unit directory> with --<variant> for " +
    'a variant, so neither .reviews nor .orchestrator is mounted.\n' +
    'What the run writes there stays in its clone, and is lost when the clone is removed.\n';
  assert.ok(result.stderr.startsWith(`${said}CALLED\n`), result.stderr);
  assert.doesNotMatch(dockerCalls().at(-1), /\/work\/\.(reviews|orchestrator)/);
  assert.equal(readFileSync(seen, 'utf-8'), 'neither\n');
  assert.equal(existsSync(join(root, '.reviews')), false);
  assert.equal(existsSync(join(root, '.orchestrator')), false);
});

const LIST = '.reviews/security-accepted.md';

// Writes the host's list of accepted risks.
function writeList(root) {
  mkdirSync(join(root, '.reviews'), { recursive: true });
  writeFileSync(join(root, LIST), '## A risk\n');
}

test("a run mounts the host's list of accepted risks read-only, and only when there is one", (testContext) => {
  const { base, root, clone, run, agent, dockerCalls } = setUp(testContext);
  assert.equal(run([branch, 'echo', 'hi']).status, 0);
  assert.doesNotMatch(dockerCalls().at(-1), /security-accepted/);

  writeList(root);
  const seen = join(base, 'owner');
  agent(`[ -f ${LIST} ] && [ ! -s ${LIST} ] && [ -O ${LIST} ] && echo made > "${seen}"`);
  const result = run([branch, 'echo', 'hi']);

  assert.equal(result.status, 0, result.stderr);
  assert.ok(dockerCalls().at(-1).includes(`--volume ${root}/${LIST}:/work/${LIST}:ro `), dockerCalls().at(-1));
  assert.equal(readFileSync(seen, 'utf-8'), 'made\n');
  assert.equal(existsSync(clone), false);
});

// Commits on the unit's branch a .gitignore that does not ignore .reviews, and `files`.
function commitWithoutIgnore({ root, git }, files = {}) {
  git('checkout', '--quiet', branch);
  writeFileSync(join(root, '.gitignore'), 'node_modules\n.env\n');
  git('add', '.gitignore');
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(join(root, '.reviews'), { recursive: true });
    writeFileSync(join(root, path), content);
    git('add', '--force', path);
  }
  git('commit', '--quiet', '--message', 'do not ignore .reviews');
  git('checkout', '--quiet', 'master');
}

for (const [what, files] of [
  ['the empty mount point of the list taken out', {}],
  ['a list the branch commits left as it is', { [LIST]: '## The branch own risk\n' }],
  ['an empty list the branch commits left as it is', { [LIST]: '' }],
]) {
  test(`the clone of a branch that does not ignore .reviews is removed, ${what}`, (testContext) => {
    const host = setUp(testContext);
    commitWithoutIgnore(host, files);
    writeList(host.root);

    const result = host.run([branch, 'echo', 'hi']);

    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, '');
    assert.equal(existsSync(host.clone), false);
  });
}

// A run that the developer detached from, or whose wrapper was killed, leaves the mount point in the clone.
test("a run takes the list's empty mount point out of the clone, also when an earlier run made it", (testContext) => {
  const host = setUp(testContext);
  const { clone, run, agent } = host;
  commitWithoutIgnore(host);
  writeList(host.root);
  agent('echo kept > kept.txt');
  assert.equal(run([branch, 'echo', 'hi']).status, 0);
  writeFileSync(join(clone, LIST), '');
  agent('rm kept.txt');

  const result = run([branch, 'echo', 'hi']);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(existsSync(clone), false, result.stderr);
});

test("a run with no list mounted leaves an empty file at the list's path, which keeps the clone", (testContext) => {
  const host = setUp(testContext);
  const { clone, run, agent } = host;
  commitWithoutIgnore(host);
  agent(`: > ${LIST}`);

  const result = run([branch, 'echo', 'hi']);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(existsSync(join(clone, LIST)), true, result.stderr);
  assert.ok(result.stderr.includes(LIST), result.stderr);
});

const refusedAt = (path, kind, what) =>
  `sandbox.sh: ${path} is a symbolic link or not a ${kind}, and the sandbox ${what} there.\n` +
  'Remove it and start again.\n';

for (const [path, kind, what] of [
  ['.reviews', 'directory', "mounts a directory of the run's"],
  [`.reviews/${own}`, 'directory', "mounts a directory of the run's"],
  [`.orchestrator/${own}`, 'directory', "mounts a directory of the run's"],
  ['.orchestrator/.gitignore', 'file', 'writes a file'],
  [LIST, 'file', 'mounts the list of accepted risks'],
]) {
  test(`a link at the host's ${path} refuses the start`, (testContext) => {
    const { base, root, clone, run, dockerCalls } = setUp(testContext);
    mkdirSync(dirname(join(root, path)), { recursive: true });
    symlinkSync(join(base, 'elsewhere'), join(root, path));

    const result = run([branch, 'echo', 'hi']);

    assert.equal(result.status, 1, result.stderr);
    assert.equal(result.stderr, refusedAt(join(root, path), kind, what));
    assert.equal(dockerCalls().some((call) => call.includes(' run ')), false);
    assert.equal(existsSync(join(base, 'elsewhere')), false);
    // Refused before the clone is made, so that the next start makes it and installs its dependencies.
    assert.equal(existsSync(clone), false);
  });
}

test("a link at a resumed clone's .reviews refuses the start", (testContext) => {
  const { base, clone, run, agent, dockerCalls } = setUp(testContext);
  agent('echo kept > kept.txt');
  assert.equal(run([branch, 'echo', 'hi']).status, 0);
  rmSync(join(clone, '.reviews'), { recursive: true });
  symlinkSync(join(base, 'elsewhere'), join(clone, '.reviews'));
  const before = dockerCalls().length;

  const result = run([branch, 'echo', 'hi']);

  assert.equal(result.status, 1, result.stderr);
  assert.ok(
    result.stderr.endsWith(refusedAt(join(clone, '.reviews'), 'directory', "mounts a directory of the run's")),
    result.stderr,
  );
  assert.equal(dockerCalls().slice(before).some((call) => call.includes(' run ')), false);
  assert.equal(existsSync(join(base, 'elsewhere')), false);
});

for (const [what, held] of [
  ['no .orchestrator', undefined],
  ['a .gitignore of another line', '*\n!x\n'],
]) {
  test(`the host's .orchestrator/.gitignore holds * alone after a unit run that found ${what}`, (testContext) => {
    const { root, run } = setUp(testContext);
    const ignore = join(root, '.orchestrator', '.gitignore');
    if (held !== undefined) {
      mkdirSync(dirname(ignore));
      writeFileSync(ignore, held);
    }

    const result = run([branch, 'echo', 'hi']);

    assert.equal(result.status, 0, result.stderr);
    assert.equal(readFileSync(ignore, 'utf-8'), '*\n');
  });
}

// The host's .gitignore is not in the run's own directory, so git in the container needs one in the clone.
test("a unit run makes the clone's .orchestrator/.gitignore hold * before the command starts", (testContext) => {
  const { base, clone, run, agent } = setUp(testContext);
  const seen = join(base, 'seen');
  agent(
    `IFS= read -r held < .orchestrator/.gitignore && echo "$held" > "${seen}"\n` +
      `echo x > .orchestrator/${own}/state`,
  );

  const result = run([branch, 'echo', 'hi']);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(readFileSync(seen, 'utf-8'), '*\n');
  assert.equal(existsSync(clone), false, result.stderr);
});

test("a link at a resumed clone's .orchestrator/.gitignore refuses the start", (testContext) => {
  const { base, clone, run, agent } = setUp(testContext);
  agent('echo kept > kept.txt');
  assert.equal(run([branch, 'echo', 'hi']).status, 0);
  const ignore = join(clone, '.orchestrator', '.gitignore');
  rmSync(ignore, { force: true });
  symlinkSync(join(base, 'elsewhere'), ignore);

  const result = run([branch, 'echo', 'hi']);

  assert.equal(result.status, 1, result.stderr);
  assert.ok(result.stderr.endsWith(refusedAt(ignore, 'file', 'writes a file')), result.stderr);
  assert.equal(existsSync(join(base, 'elsewhere')), false);
});

// The orchestrator of a unit run writes its .gitignore in the clone's .orchestrator, which is the clone's own.
test("the clone's own .orchestrator/.gitignore does not keep the clone", (testContext) => {
  const { clone, run, agent } = setUp(testContext);
  agent(`echo '*' > .orchestrator/.gitignore\nmkdir .orchestrator/${own}/run\necho x > .orchestrator/${own}/run/state`);

  const result = run([branch, 'echo', 'hi']);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(existsSync(clone), false);
});

// Unit 0065, R25: the wrapper reads nothing of orchestrator.
test(
  'a unit run that cuts a branch mounts .orchestrator also when agentrite.json holds orchestrator false',
  (testContext) => {
    const host = setUp(testContext);
    const { root, state, run, git, dockerCalls, unitRun } = host;
    const settings = {
      defaultBranch: 'master',
      harnesses: ['claude'],
      sandbox: true,
      bell: false,
      orchestrator: false,
    };
    writeFileSync(join(root, 'agentrite.json'), kitSettingsText(settings));
    git('add', 'agentrite.json');
    git('commit', '--quiet', '--message', 'opt out of the orchestrator');
    commitUnit(host, 'kind: task\nstatus: approved\ntimestamp: 2026-10-05T13:45:27Z');
    const cut = `task-${cutDirectory}`;

    const result = run(['0031', 'echo', 'hi']);

    assert.equal(result.status, 0, result.stderr);
    const calls = unitRun(join(state, 'agentrite', 'project-sandbox', cut));
    assert.deepEqual(
      dockerCalls(),
      calls.map((call) => call.replaceAll(containerName, `project-sandbox-${cut}`)),
    );
    assert.ok(dockerCalls()[1].includes(ownMounts(root, cutDirectory)));
  },
);

// After the container. The script the stand-in runs is the agent, and what it leaves in the clone is what the
// wrapper has to bring back or keep.
const commitWork = 'echo work > work.txt\ngit add work.txt\ngit commit --quiet --message work';
const subjectOf = (git, ref) => git('log', '--max-count=1', '--format=%s', ref);
const hasRef = (git, ref) => git('for-each-ref', ref) !== '';

for (const [what, checkedOut] of [
  ['which is not checked out', false],
  ['which is checked out', true],
]) {
  test(
    `the wrapper fast-forwards the host's branch, ${what}, to the agent's commit and removes the clone`,
    (testContext) => {
      const { root, clone, run, git, agent } = setUp(testContext);
      if (checkedOut) git('checkout', '--quiet', branch);
      agent(commitWork);
      const result = run([branch, 'echo', 'hi']);
      assert.equal(result.status, 0, result.stderr);
      assert.equal(subjectOf(git, branch), 'work');
      assert.equal(hasRef(git, sandboxRef), false);
      assert.equal(existsSync(clone), false);
      assert.equal(existsSync(join(root, 'work.txt')), checkedOut);
      assert.equal(git('symbolic-ref', '--short', 'HEAD'), checkedOut ? branch : 'master');
    },
  );
}

test('the wrapper removes the clone of a run that left nothing, and says nothing of it', (testContext) => {
  const { clone, run, git } = setUp(testContext);
  const before = git('rev-parse', branch);
  const result = run([branch, 'echo', 'hi']);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, '');
  assert.equal(git('rev-parse', branch), before);
  assert.equal(hasRef(git, sandboxRef), false);
  assert.equal(existsSync(clone), false);
});

// The host's branch gains a commit of its own while the agent works.
test("the wrapper leaves a host's branch that moved, keeps sandbox/<branch>, and names the merge", (testContext) => {
  const { root, clone, run, git, agent } = setUp(testContext);
  agent(
    `${commitWork}\n` +
      `moved="$(git -C "${root}" commit-tree "${branch}^{tree}" -p ${branch} -m moved)"\n` +
      `git -C "${root}" update-ref refs/heads/${branch} "$moved"`,
  );
  const result = run([branch, 'echo', 'hi']);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(subjectOf(git, branch), 'moved');
  assert.equal(subjectOf(git, sandboxRef), 'work');
  assert.ok(result.stderr.includes(`git merge sandbox/${branch}`), result.stderr);
  assert.equal(existsSync(clone), false);
});

for (const [what, script, named] of [
  ['a changed file', 'echo changed >> unit.md', 'unit.md'],
  ['a file that is not tracked', 'echo new > new.txt', 'new.txt'],
  [
    'a commit on a second branch',
    `git checkout --quiet -b other\n${commitWork}\ngit checkout --quiet ${branch}`,
    'refs/heads/other',
  ],
  ['a stash', 'echo changed >> unit.md\ngit stash --quiet', 'refs/stash'],
]) {
  test(`the wrapper keeps a clone that holds ${what}, and says where it is and what it holds`, (testContext) => {
    const { clone, run, git, agent } = setUp(testContext);
    agent(script);
    const result = run([branch, 'echo', 'hi']);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(existsSync(clone), true);
    assert.ok(result.stderr.includes(clone), result.stderr);
    assert.ok(result.stderr.includes(named), result.stderr);
    assert.equal(hasRef(git, 'refs/heads/other'), false);
    assert.equal(hasRef(git, 'refs/stash'), false);
  });
}

test('the wrapper removes a clone that holds only files the project ignores', (testContext) => {
  const { clone, run, agent } = setUp(testContext);
  agent('mkdir node_modules\necho installed > node_modules/package.txt');
  const result = run([branch, 'echo', 'hi']);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(existsSync(clone), false);
});

// Unit 0103, R13, R14, R16: the comparison of the clone with the commit takes the bytes as they are.

// The ln the agent runs by its path, since the PATH of the stand-in holds none.
const LN = execFileSync('sh', ['-c', 'command -v ln'], { encoding: 'utf-8' }).trim();

// The paths the wrapper listed as not committed, in its order.
function listedFiles(stderr) {
  const lines = stderr.split('\n');
  const from = lines.indexOf(`Files that are not committed on ${branch}:`);
  if (from === -1) return [];
  const listed = [];
  for (const line of lines.slice(from + 1)) {
    if (!line.startsWith('  ')) break;
    listed.push(line.slice(2));
  }
  return listed;
}

// Adds to the unit's branch a link, `link.md` to `unit.md`, and an executable file, `run.sh`, and checks out
// `master` again.
function commitLinkAndScript({ root, git }) {
  git('checkout', '--quiet', branch);
  symlinkSync('unit.md', join(root, 'link.md'));
  writeFileSync(join(root, 'run.sh'), '#!/bin/sh\n');
  chmodSync(join(root, 'run.sh'), 0o755);
  git('add', 'link.md', 'run.sh');
  git('commit', '--quiet', '--message', 'a link and a script');
  git('checkout', '--quiet', 'master');
}

test('the wrapper runs no filter of git over the clone, whatever its attributes name', (testContext) => {
  const host = setUp(testContext);
  const { base, clone, run, git, agent } = host;
  const mark = join(base, 'mark');
  for (const direction of ['clean', 'smudge']) {
    git('config', `filter.mark.${direction}`, `echo ran >> '${mark}'; cat`);
  }
  agent("printf '* filter=mark\\n* text eol=crlf\\n' > .gitattributes\necho changed >> unit.md");

  const result = run([branch, 'echo', 'hi']);

  assert.equal(result.status, 0, result.stderr);
  assert.ok(!existsSync(mark), 'a filter ran');
  assert.ok(existsSync(clone));
  assert.deepEqual(listedFiles(result.stderr), ['unit.md', '.gitattributes']);
});

for (const [what, script, listed] of [
  ['a file whose bytes differ', 'echo changed >> unit.md', ['unit.md']],
  ['a committed file it removed', 'rm unit.md', ['unit.md']],
  [
    'a committed file under a directory replaced by a link',
    // The directory the link names holds the file as it was committed, empty.
    `mkdir "$HOME/../outside"\n: > "$HOME/../outside/compose.project.yml"\nrm -r sandbox\n` +
      `"${LN}" -s "$HOME/../outside" sandbox`,
    ['sandbox/compose.project.yml', 'sandbox'],
  ],
  ['a committed link whose target changed', `rm link.md\n"${LN}" -s run.sh link.md`, ['link.md']],
  ['a committed link replaced by a file', 'rm link.md\necho the unit > link.md', ['link.md']],
  ['a file that is not committed and not ignored', 'echo new > new.txt', ['new.txt']],
  ['a committed file made executable', 'chmod +x unit.md', ['unit.md']],
  ['a file committed as executable made not executable', 'chmod -x run.sh', ['run.sh']],
]) {
  test(`the wrapper keeps a clone that holds ${what}, and lists the file`, (testContext) => {
    const host = setUp(testContext);
    commitLinkAndScript(host);
    host.agent(script);

    const result = host.run([branch, 'echo', 'hi']);

    assert.equal(result.status, 0, result.stderr);
    assert.ok(existsSync(host.clone), result.stderr);
    assert.deepEqual(listedFiles(result.stderr), listed);
  });
}

test('the wrapper removes a clone with a committed link and script left as they were and an ignored file', (t) => {
  const host = setUp(t);
  commitLinkAndScript(host);
  host.agent('mkdir node_modules\necho installed > node_modules/package.txt');

  const result = host.run([branch, 'echo', 'hi']);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, '');
  assert.ok(!existsSync(host.clone));
});

for (const [what, script] of [
  ['a committed file made executable', 'chmod +x unit.md'],
  ['a file committed as executable made not executable', 'chmod -x run.sh'],
]) {
  test(`the wrapper removes a clone whose one change is ${what} when core.fileMode is false`, (testContext) => {
    const host = setUp(testContext);
    commitLinkAndScript(host);
    host.git('config', 'core.fileMode', 'false');
    host.agent(script);

    const result = host.run([branch, 'echo', 'hi']);

    assert.equal(result.status, 0, result.stderr);
    assert.ok(!existsSync(host.clone), result.stderr);
  });
}

test("the wrapper lands the commit and exits with the command's status when that is not 0", (testContext) => {
  const { clone, run, git, agent } = setUp(testContext);
  agent(`${commitWork}\nexit 7`);
  const result = run([branch, 'echo', 'hi']);
  assert.equal(result.status, 7);
  assert.equal(subjectOf(git, branch), 'work');
  assert.equal(existsSync(clone), false);
});

test('the wrapper fetches and removes nothing while the container is still running', (testContext) => {
  const { clone, run, git, agent, runningContainer } = setUp(testContext);
  const before = git('rev-parse', branch);
  agent(`${commitWork}\necho 0123456789ab > "${runningContainer}"`);
  const result = run([branch, 'echo', 'hi']);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stderr, /still running/);
  assert.ok(result.stderr.includes(clone), result.stderr);
  assert.equal(git('rev-parse', branch), before);
  assert.equal(hasRef(git, sandboxRef), false);
  assert.equal(existsSync(join(clone, 'work.txt')), true);
});

test('the wrapper says that the fetch failed, keeps the clone and exits non-zero', (testContext) => {
  const { clone, run, git, agent } = setUp(testContext);
  const before = git('rev-parse', branch);
  agent('rm -rf .git\necho orphan > orphan.txt');
  const result = run([branch, 'echo', 'hi']);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /sandbox\.sh: fetching .* failed/);
  assert.ok(result.stderr.includes(clone), result.stderr);
  assert.equal(git('rev-parse', branch), before);
  assert.equal(existsSync(join(clone, 'orphan.txt')), true);
});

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

// A clone whose configuration and hooks each leave a marker when git runs them. The agent arms them after its own
// last git command that would run one, and leaves a file so that the wrapper also compares the clone's tree.
test("the wrapper runs nothing of the clone's configuration and hooks on the host", (testContext) => {
  const { base, clone, run, git, agent } = setUp(testContext);
  const markers = join(base, 'markers');
  mkdirSync(markers);
  agent(
    `${commitWork}\necho left > left.txt\n` +
      `arm() { printf '#!/bin/sh\\necho ran > "${markers}/%s"\\n' "$1" > "$2"; chmod +x "$2"; }\n` +
      'for hook in post-checkout pre-commit post-merge; do arm "$hook" ".git/hooks/$hook"; done\n' +
      'arm fsmonitor .git/fsmonitor.sh\narm pack-objects .git/pack-objects.sh\n' +
      // git runs both values through a shell, so the path is quoted inside them to stay one word with a space in it.
      'git config uploadpack.packObjectsHook "\'$PWD/.git/pack-objects.sh\'"\n' +
      'git config core.fsmonitor "\'$PWD/.git/fsmonitor.sh\'"',
  );
  const result = run([branch, 'echo', 'hi']);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(subjectOf(git, branch), 'work');
  assert.ok(result.stderr.includes('left.txt'), result.stderr);
  assert.deepEqual(readdirSync(markers), []);
  // The trap was armed: git run in the clone, as the wrapper must not, leaves the marker.
  git('-C', clone, 'status');
  assert.deepEqual(readdirSync(markers), ['fsmonitor']);
});

test("the wrapper leaves the host's configuration, hooks and other branches as they were", (testContext) => {
  const { root, run, git, agent } = setUp(testContext);
  const others = () => git('for-each-ref', 'refs').replaceAll(/^.*refs\/heads\/task-0026-doc\n?/gm, '');
  const read = () => [
    readFileSync(join(root, '.git', 'config'), 'utf-8'),
    readdirSync(join(root, '.git', 'hooks')).map((hook) => [
      hook,
      readFileSync(join(root, '.git', 'hooks', hook), 'utf-8'),
    ]),
    others(),
    git('status', '--porcelain'),
  ];
  const before = read();
  agent(`${commitWork}\ngit tag made-inside\ngit branch other-inside`);
  const result = run([branch, 'echo', 'hi']);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(subjectOf(git, branch), 'work');
  assert.deepEqual(read(), before);
});

// What the review of 4da86cd found.

// Git overwrites an ignored file with a tracked one of a merge unless told not to.
test(
  "the wrapper leaves a checked-out branch whose fast-forward would overwrite the host's ignored file",
  (testContext) => {
    const { root, run, git, agent } = setUp(testContext);
    git('checkout', '--quiet', branch);
    const before = git('rev-parse', branch);
    writeFileSync(join(root, '.env'), 'local-secret\n');
    agent('echo sandbox-copy > .env\ngit add --force .env\ngit commit --quiet --message work');
    const result = run([branch, 'echo', 'hi']);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(readFileSync(join(root, '.env'), 'utf-8'), 'local-secret\n');
    assert.equal(git('rev-parse', branch), before);
    assert.equal(subjectOf(git, sandboxRef), 'work');
    assert.ok(result.stderr.includes(`git merge sandbox/${branch}`), result.stderr);
  },
);

test('the wrapper starts nothing when Docker cannot say whether the container is running', (testContext) => {
  const { state, run, psFails, dockerCalls, npmCalls } = setUpWithBuildDue(testContext);
  writeFileSync(psFails, '');
  const result = run([branch, 'echo', 'hi']);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /sandbox\.sh: could not ask Docker whether/);
  assert.ok(result.stderr.includes(containerName), result.stderr);
  assert.deepEqual(dockerCalls(), []);
  assert.deepEqual(npmCalls(), []);
  assert.equal(existsSync(state), false);
});

test(
  'the wrapper fetches and removes nothing when Docker cannot say whether the container has stopped',
  (testContext) => {
    const { clone, run, git, agent, psFails } = setUp(testContext);
    const before = git('rev-parse', branch);
    agent(`${commitWork}\necho > "${psFails}"`);
    const result = run([branch, 'echo', 'hi']);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /sandbox\.sh: could not ask Docker whether/);
    assert.ok(result.stderr.includes(clone), result.stderr);
    assert.equal(git('rev-parse', branch), before);
    assert.equal(hasRef(git, sandboxRef), false);
    assert.equal(existsSync(join(clone, 'work.txt')), true);
  },
);

// The agent leaves an ignored directory that cannot be emptied. What is left of a clone whose removal fails is
// not a clone any more, so it must not be where the next run looks for one.
test(
  'the wrapper says that removing the clone failed, exits non-zero, and does not resume what is left',
  (testContext) => {
    const { clone, run, agent } = setUp(testContext);
    const left = join(clone, '..', `.discarded-${branch}`);
    const locked = join(left, 'node_modules', 'locked');
    agent('mkdir -p node_modules/locked\necho kept > node_modules/locked/file.txt\nchmod 555 node_modules/locked');
    try {
      const result = run([branch, 'echo', 'hi']);
      assert.equal(result.status, 1);
      assert.match(result.stderr, /sandbox\.sh: removing the clone failed/);
      assert.ok(result.stderr.includes(join(left)), result.stderr);
      assert.equal(existsSync(clone), false);
      assert.equal(existsSync(locked), true);

      agent('echo kept > kept.txt');
      const next = run([branch, 'echo', 'hi']);
      assert.doesNotMatch(next.stderr, /resuming the clone/);
      assert.equal(readFileSync(join(clone, 'unit.md'), 'utf-8'), 'the unit\n');
    } finally {
      // So that the test's own directory can be removed.
      if (existsSync(locked)) chmodSync(locked, 0o755);
    }
  },
);

// Connecting: `--connect` runs a command in the container of the unit run that is under way, and starts nothing.

// What the entrypoint, the compose file and the image give the first command of a container, read from the three
// files, the script the entrypoint runs the command through among them. The wrapper holds them a second time, for
// the command it connects. The first command is given the PATH the container was started with, which is the
// container's, so the wrapper gives the connected command none and it has the container's too.
function firstCommandGets() {
  const read = (file) => readFileSync(join(kitContainer, file), 'utf-8');
  const entrypoint = read('entrypoint.sh');
  const [, home, user, logname] = entrypoint.match(/^export HOME=(\S+) USER=(\S+) LOGNAME=(\S+)$/m);
  return {
    home,
    user,
    logname,
    becomes: entrypoint.match(/^exec setpriv --reuid=(\S+) /m)[1],
    through: commandWrapperPath(entrypoint),
    workingDirectory: read('compose.yml').match(/^ +working_dir: (\S+)$/m)[1],
    defaultCommand: read('Dockerfile').match(/^CMD \["([^"]+)"\]$/m)[1],
  };
}

// The one call of Docker a connect makes, as the stand-in records it: `command` in the unit run's container, run
// through the script that makes the TERM one the image describes, with a terminal when `tty` says so. It gives the
// command `term` and `colorterm` in every call, empty where the shell of the connect lacks one, since a command
// that is given none inherits the run's. A TERM the shell lacks is xterm on a terminal, as Docker gives it. It gives
// no PATH, so the command has the container's.
const connectCall = (command, { tty = false, term = tty ? 'xterm' : '', colorterm = '' } = {}) =>
  `AGENTRITE_CONTAINER=${kitPath} docker exec --interactive ${tty ? '--tty ' : ''}--user agent --workdir /work ` +
  '--env HOME=/home/agent --env USER=agent --env LOGNAME=agent ' +
  `--env TERM=${term} --env COLORTERM=${colorterm} ${containerName} /usr/local/bin/known-terminal.sh ${command}`;

// What the stand-in's `ps` prints for a container that is running.
const markRunning = ({ runningContainer }) => writeFileSync(runningContainer, '0123456789ab\n');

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

// What `--connect` refuses. Each on a host where a build would be due, so that a refusal that came too late
// would show in the calls of Docker and of npm. `status` is 2 for arguments at fault, which lists the forms too, and
// 1 for every other refusal.
function assertNothingRan(host, result, status) {
  assert.equal(result.status, status, result.stderr);
  if (status === 2) assertFormsListed(result.stderr);
  assert.deepEqual(host.dockerCalls(), []);
  assert.deepEqual(host.npmCalls(), []);
  assert.equal(existsSync(host.state), false);
}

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

// Variants. A variant is a unit run of the branch `<unit's branch>--<name>`, in a container and on a clone of its
// own.
const variantBranch = `${branch}--opus`;
const variantContainer = `project-sandbox-${variantBranch}`;
const nameForm = 'one or more words of the lowercase letters a to z and the digits 0 to 9,';

// A call of the script of the home of `variant`, as the stand-in `docker` records it.
const variantHome = (host, variant, command) =>
  `AGENTRITE_CONTAINER=${kitPath} ` +
  variantHomeCall(command, { logs: host.logs, branch: variant, names: PROJECT_HARNESSES });

// The calls of a unit run of `variant`, as `unitRun` gives those of the unit's branch, but with the variant's own
// directory in the place of the home volume and the log directories, the copies into it before the run and the copy
// of its logins back after it.
const variantRun = (host, variant, clone) => {
  const shared = homeMount() + logMounts(host.logs, PROJECT_HARNESSES);
  const [remove, run] = host
    .unitRun(clone)
    .map((call) => call.replaceAll(containerName, `project-sandbox-${variant}`));
  return [
    variantHome(host, variant, 'copy-back'),
    variantHome(host, variant, 'copy-in'),
    remove,
    run.replace(shared, variantMount(host.logs, variant)),
    variantHome(host, variant, 'copy-back'),
  ];
};

// A refusal of the option: status 2, nothing called, nothing made, and no branch cut.
function assertVariantRefused(host, result, refs) {
  assert.equal(result.status, 2, result.stderr);
  assertFormsListed(result.stderr);
  assert.deepEqual(host.dockerCalls(), []);
  assert.deepEqual(host.npmCalls(), []);
  assert.equal(existsSync(host.state), false);
  assert.equal(host.git('for-each-ref'), refs);
}

for (const name of ['Opus', 'opus--x', '-opus', 'opus-', 'op_us', 'opus.1', '']) {
  for (const [form, args] of [
    ['--variant NAME before the unit', ['--variant', name, '0026', 'echo', 'hi']],
    ['--variant=NAME after the unit', ['0026', `--variant=${name}`, 'echo', 'hi']],
  ]) {
    test(`a variant named '${name}' is refused with ${form}, naming the name and the form`, (testContext) => {
      const host = setUpWithBuildDue(testContext);
      const refs = host.git('for-each-ref');
      const result = host.run(args);
      assertVariantRefused(host, result, refs);
      assert.ok(result.stderr.includes(`sandbox.sh: '${name}' is not a name a variant can have.\n`), result.stderr);
      assert.ok(result.stderr.includes(nameForm), result.stderr);
    });
  }
}

for (const option of ['--in-place', '--workdir']) {
  test(`--variant is refused together with ${option}, which has no unit`, (testContext) => {
    const host = setUpWithBuildDue(testContext);
    const refs = host.git('for-each-ref');
    const args = option === '--workdir' ? [option, host.base] : [option];
    const result = host.run(['--variant', 'opus', ...args, 'echo', 'hi']);
    assertVariantRefused(host, result, refs);
    assert.ok(result.stderr.includes(`--variant cannot be given together with ${option}.`), result.stderr);
    assert.ok(result.stderr.includes(`${option} has no unit.`), result.stderr);
  });
}

for (const [what, args] of [
  ['before and after the unit', ['--variant', 'opus', '0026', '--variant', 'gpt', 'echo', 'hi']],
  ['before the unit twice', ['--variant', 'opus', '--variant=gpt', '0026', 'echo', 'hi']],
  ['after the unit twice', ['0026', '--variant', 'opus', '--variant', 'gpt', 'echo', 'hi']],
  ['after the unit in the other form twice', ['0026', '--variant=opus', '--variant=gpt', 'echo', 'hi']],
]) {
  test(`--variant given ${what} is refused`, (testContext) => {
    const host = setUpWithBuildDue(testContext);
    const refs = host.git('for-each-ref');
    const result = host.run(args);
    assertVariantRefused(host, result, refs);
    assert.ok(result.stderr.includes('sandbox.sh: --variant is given more than once.\n'), result.stderr);
  });
}

for (const args of [['--variant'], ['0026', '--variant']]) {
  test(`--variant with no name is refused, given as ${args.join(' ')}`, (testContext) => {
    const host = setUpWithBuildDue(testContext);
    const refs = host.git('for-each-ref');
    const result = host.run(args);
    assertVariantRefused(host, result, refs);
    assert.ok(result.stderr.includes('sandbox.sh: --variant needs a name\n'), result.stderr);
  });
}

for (const args of [
  [branch, '--variant', 'opus', 'echo', 'hi'],
  ['0026', '--variant=opus', 'echo', 'hi'],
  ['--variant', 'opus', '0026', 'echo', 'hi'],
]) {
  test(`${args.slice(0, -2).join(' ')} cuts ${variantBranch} and runs it, in a container of its own`, (testContext) => {
    const host = setUp(testContext);
    const { state, run, git, dockerCalls } = host;
    const refs = git('for-each-ref');
    const checkedOut = git('symbolic-ref', 'HEAD');
    const commit = git('rev-parse', branch);
    const result = run(args);
    assert.equal(result.status, 0, result.stderr);
    const short = git('rev-parse', '--short', branch);
    assert.ok(result.stderr.includes(`sandbox.sh: cut ${variantBranch} from ${branch} at ${short}.\n`), result.stderr);
    assert.equal(git('rev-parse', `refs/heads/${variantBranch}`), commit);
    assert.equal(git('symbolic-ref', 'HEAD'), checkedOut);
    const cutRef = `${commit} commit\trefs/heads/${variantBranch}`;
    assert.deepEqual(
      git('for-each-ref')
        .split('\n')
        .filter((ref) => ref !== cutRef),
      refs.split('\n'),
    );
    const clone = join(state, 'agentrite', 'project-sandbox', variantBranch);
    assert.deepEqual(dockerCalls(), variantRun(host, variantBranch, clone));
  });
}

test('a run without --variant makes the calls it made before, and cuts no variant', (testContext) => {
  const { clone, run, git, dockerCalls, unitRun } = setUp(testContext);
  const result = run([branch, 'echo', '--variant', 'opus']);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(dockerCalls(), unitRun(clone).map((call) => call.replace(/echo hi$/, 'echo --variant opus')));
  assert.equal(git('for-each-ref', `refs/heads/${variantBranch}`), '');
});

test(
  'a variant whose branch exists is run as it is, apart from the unit that moved on, and cuts nothing',
  (testContext) => {
    const host = setUp(testContext);
    const { state, run, git } = host;
    git('branch', variantBranch, 'master');
    const variantCommit = git('rev-parse', variantBranch);
    git('checkout', '--quiet', branch);
    writeFileSync(join(host.root, 'later.md'), 'later\n');
    git('add', 'later.md');
    git('commit', '--quiet', '--message', 'the unit moves on');
    git('checkout', '--quiet', 'master');
    host.agent('git rev-parse HEAD > ../commit-seen');
    const refs = git('for-each-ref');

    const result = run([branch, '--variant', 'opus', 'echo', 'hi']);

    assert.equal(result.status, 0, result.stderr);
    assert.doesNotMatch(result.stderr, /cut /);
    assert.equal(git('for-each-ref'), refs);
    assert.equal(
      readFileSync(join(state, 'agentrite', 'project-sandbox', 'commit-seen'), 'utf-8').trim(),
      variantCommit,
    );
  },
);

test('--variant for a unit with no branch cuts the unit and then the variant, and runs the variant', (testContext) => {
  const host = setUp(testContext);
  const { state, run, git } = host;
  commitUnit(host, 'kind: feature');
  const cut = 'feature-0031-cut-me';
  const result = run(['0031', '--variant', 'opus', 'echo', 'hi']);
  assert.equal(result.status, 0, result.stderr);
  const unitCut = result.stderr.indexOf(`sandbox.sh: cut ${cut} from master at `);
  const variantCut = result.stderr.indexOf(`sandbox.sh: cut ${cut}--opus from ${cut} at `);
  assert.ok(unitCut >= 0 && variantCut > unitCut, result.stderr);
  assert.equal(git('rev-parse', `refs/heads/${cut}--opus`), git('rev-parse', 'master'));
  assert.deepEqual(
    host.dockerCalls(),
    variantRun(host, `${cut}--opus`, join(state, 'agentrite', 'project-sandbox', `${cut}--opus`)),
  );
});

for (const [status, says] of [
  ['draft', draftSays],
  ['implemented', implementedSays],
]) {
  test(`--variant for a unit that is ${status} on master cuts neither the unit nor the variant`, (testContext) => {
    const host = setUpWithBuildDue(testContext);
    const { run, git, dockerCalls, npmCalls } = host;
    commitUnit(host, `kind: feature\nstatus: ${status}\ntimestamp: 2026-10-05T13:45:27Z`);
    const refs = git('for-each-ref');

    const result = run(['0031', '--variant', 'opus', 'echo', 'hi']);

    assert.equal(result.status, 1, result.stderr);
    assert.match(result.stderr, says[0]);
    assert.equal(git('for-each-ref'), refs);
    assert.deepEqual(dockerCalls(), []);
    assert.deepEqual(npmCalls(), []);
  });
}

test('a unit approved on master after a refused cut gets its branch cut with the approval on it', (testContext) => {
  const host = setUp(testContext);
  const { state, run, git } = host;
  commitUnit(host, 'kind: feature\nstatus: draft\ntimestamp: 2026-10-05T13:45:27Z');
  const refs = git('for-each-ref');
  const refused = run(['0031', 'echo', 'hi']);
  assert.equal(refused.status, 1, refused.stderr);
  assert.equal(git('for-each-ref'), refs);
  const approval = commitUnit(host, 'kind: feature\nstatus: approved\ntimestamp: 2026-10-05T13:45:27Z');
  host.agent('git show HEAD:changes/0031-cut-me/record.md > ../record-seen');

  const result = run(['0031', 'echo', 'hi']);

  assert.equal(result.status, 0, result.stderr);
  const cutLine = `sandbox.sh: cut feature-0031-cut-me from master at ${approval}, for changes/0031-cut-me.\n`;
  assert.ok(result.stderr.includes(cutLine), result.stderr);
  assert.equal(git('rev-parse', 'refs/heads/feature-0031-cut-me'), git('rev-parse', 'refs/heads/master'));
  const seen = readFileSync(join(state, 'agentrite', 'project-sandbox', 'record-seen'), 'utf-8');
  assert.match(seen, /^status: approved$/m);
});

test('a branch cut before the approval is run as it is, and is not moved to the approval', (testContext) => {
  const host = setUp(testContext);
  const { state, run, git } = host;
  commitUnit(host, 'kind: feature\nstatus: draft\ntimestamp: 2026-10-05T13:45:27Z');
  git('branch', 'feature-0031-cut-me', 'master');
  commitUnit(host, 'kind: feature\nstatus: approved\ntimestamp: 2026-10-05T13:45:27Z');
  const refs = git('for-each-ref');
  host.agent('git show HEAD:changes/0031-cut-me/record.md > ../record-seen');

  const result = run(['0031', 'echo', 'hi']);

  assert.equal(result.status, 0, result.stderr);
  assert.doesNotMatch(result.stderr, /cut /);
  assert.equal(git('for-each-ref'), refs);
  const seen = readFileSync(join(state, 'agentrite', 'project-sandbox', 'record-seen'), 'utf-8');
  assert.match(seen, /^status: draft$/m);
});

test('a build that fails after a variant was cut leaves both branches cut', (testContext) => {
  const host = setUp(testContext, { imageExists: false });
  commitUnit(host, 'kind: feature');
  writeFileSync(host.buildFails, '');
  const result = host.run(['0031', '--variant', 'opus', 'echo', 'hi']);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /^sandbox\.sh: cut feature-0031-cut-me--opus from feature-0031-cut-me at /m);
  assert.equal(host.git('rev-parse', 'refs/heads/feature-0031-cut-me'), host.git('rev-parse', 'master'));
  assert.equal(host.git('rev-parse', 'refs/heads/feature-0031-cut-me--opus'), host.git('rev-parse', 'master'));
  assert.equal(host.dockerCalls().filter((call) => / run /.test(call)).length, 0);
});

test('a number names the unit, whatever variants the unit has', (testContext) => {
  const host = setUp(testContext);
  host.git('branch', variantBranch, branch);
  host.git('branch', `${branch}--gpt-6-1`, branch);
  const result = host.run(['0026', 'echo', 'hi']);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(host.dockerCalls(), host.unitRun(host.clone));
});

test('a number that only a variant branch holds names no branch', (testContext) => {
  const host = setUpWithBuildDue(testContext);
  host.git('branch', 'task-0099-x--opus', 'master');
  const refs = host.git('for-each-ref');
  const result = host.run(['0099', 'echo', 'hi']);
  assert.equal(result.status, 1, result.stderr);
  assert.ok(result.stderr.includes("sandbox.sh: '0099' names no local branch"), result.stderr);
  assert.equal(host.git('for-each-ref'), refs);
  assert.deepEqual(host.dockerCalls(), []);
});

test('a variant branch given by its full name is run as it is, and cuts nothing', (testContext) => {
  const host = setUp(testContext);
  host.git('branch', variantBranch, branch);
  const refs = host.git('for-each-ref');
  const result = host.run([variantBranch, 'echo', 'hi']);
  assert.equal(result.status, 0, result.stderr);
  assert.doesNotMatch(result.stderr, /cut /);
  assert.equal(host.git('for-each-ref'), refs);
  assert.deepEqual(
    host.dockerCalls(),
    variantRun(host, variantBranch, join(host.state, 'agentrite', 'project-sandbox', variantBranch)),
  );
});

test("--variant with a unit given by a variant's branch is refused, naming the branch", (testContext) => {
  const host = setUpWithBuildDue(testContext);
  host.git('branch', variantBranch, branch);
  const refs = host.git('for-each-ref');
  const result = host.run([variantBranch, '--variant', 'gpt', 'echo', 'hi']);
  assertVariantRefused(host, result, refs);
  assert.ok(result.stderr.includes(`${variantBranch} is the branch of a variant`), result.stderr);
});

const variantConnectCall = (command) => connectCall(command).replace(containerName, variantContainer);

for (const args of [
  ['--connect', '0026', '--variant', 'opus'],
  ['--connect', branch, '--variant=opus'],
  ['--connect', '--variant', 'opus', '0026'],
  ['--connect', variantBranch],
]) {
  test(`${args.join(' ')} runs the command in the container of the variant's run`, (testContext) => {
    const host = setUp(testContext);
    host.git('branch', variantBranch, branch);
    markRunning(host);
    const result = host.run([...args, 'echo', 'hi']);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, '');
    assert.deepEqual(host.dockerCalls(), [variantConnectCall('echo hi')]);
  });
}

test("--connect with a number connects to the unit's run alone, whatever variants there are", (testContext) => {
  const host = setUp(testContext);
  host.git('branch', variantBranch, branch);
  markRunning(host);
  const result = host.run(['--connect', '0026', 'echo', 'hi']);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(host.dockerCalls(), [connectCall('echo hi')]);
});

test(
  '--connect for a variant that has no branch is refused, cuts none, and names the command that starts one',
  (testContext) => {
    const host = setUpWithBuildDue(testContext);
    markRunning(host);
    const refs = host.git('for-each-ref');
    const result = host.run(['--connect', '0026', '--variant', 'nobranch', 'echo', 'hi']);
    assertNothingRan(host, result, 1);
    assert.ok(result.stderr.includes("'0026' has no variant 'nobranch'"), result.stderr);
    assert.ok(result.stderr.includes("Start one with 'sandbox.sh 0026 --variant nobranch'.\n"), result.stderr);
    assert.equal(host.git('for-each-ref'), refs);
  },
);

test('--connect for a variant is refused while its container is not running, and names the command', (testContext) => {
  const host = setUpWithBuildDue(testContext);
  host.git('branch', variantBranch, branch);
  const result = host.run(['--connect', '0026', '--variant', 'opus']);
  assertNothingRan(host, result, 1);
  assert.ok(
    result.stderr.includes(
      `sandbox.sh: no run is under way for '0026 --variant opus': the container ${variantContainer} is not running.\n`,
    ),
    result.stderr,
  );
  assert.ok(result.stderr.includes("Start one with 'sandbox.sh 0026 --variant opus'.\n"), result.stderr);
});

test('--connect with --variant and --in-place is refused', (testContext) => {
  const host = setUpWithBuildDue(testContext);
  const result = host.run(['--connect', '--in-place', '--variant', 'opus', '0026']);
  assertNothingRan(host, result, 2);
  assert.ok(result.stderr.includes('--connect cannot be given together with --in-place.'), result.stderr);
});

test('a second run of a variant whose container is running is refused, and names the variant', (testContext) => {
  const { state, run, git, runningContainer, dockerCalls, npmCalls } = setUpWithBuildDue(testContext);
  writeFileSync(runningContainer, '0123456789ab\n');
  const refs = git('for-each-ref');
  git('branch', variantBranch, branch);
  const withVariant = git('for-each-ref');
  const result = run(['0026', '--variant', 'opus', 'echo', 'hi']);
  assert.equal(result.status, 1);
  assert.ok(result.stderr.includes(variantContainer), result.stderr);
  assert.ok(result.stderr.includes(`'docker stop ${variantContainer}'`), result.stderr);
  assert.ok(result.stderr.includes("'sandbox.sh --connect 0026 --variant opus [COMMAND...]'"), result.stderr);
  assert.deepEqual(dockerCalls(), []);
  assert.deepEqual(npmCalls(), []);
  assert.equal(existsSync(state), false);
  assert.equal(git('for-each-ref'), withVariant);
  assert.notEqual(refs, withVariant);
});

test('the forms the wrapper lists when nothing to mount is given show --variant NAME', (testContext) => {
  const host = setUpWithBuildDue(testContext);
  const result = host.run([]);
  assert.equal(result.status, 2);
  assert.ok(result.stderr.includes('sandbox.sh UNIT [--variant NAME] [COMMAND...]'), result.stderr);
  assert.ok(result.stderr.includes('sandbox.sh --connect UNIT [--variant NAME] [COMMAND...]'), result.stderr);
});

// Unit 0083: a unit run whose clone the wrapper made installs the clone's dependencies before the command, when the
// clone holds a package-lock.json. The stand-in `docker` runs no command, so these tests read where the wrapper puts
// the script of the image, and tests/sandbox-install.test.mjs runs it in real containers.

const installScript = '/usr/local/bin/install-dependencies.sh';

// Commits a `package-lock.json` on the unit's branch, as a file, or as a directory that holds one when `directory`
// says so, and checks `master` out again.
function commitLockfile({ root, git }, { directory = false } = {}) {
  git('checkout', '--quiet', branch);
  const lockfile = join(root, 'package-lock.json');
  if (directory) {
    mkdirSync(lockfile);
    writeFileSync(join(lockfile, 'inside'), 'not a lockfile\n');
  } else {
    writeFileSync(lockfile, '{}\n');
  }
  git('add', '.');
  git('commit', '--quiet', '--message', 'the lockfile');
  git('checkout', '--quiet', 'master');
}

// The calls of a unit run as `calls` holds them, with its command `echo hi` replaced by `command`.
const withCommand = (calls, command) => calls.map((call) => call.replace(/ sandbox echo hi$/, ` sandbox ${command}`));

test('a new clone that holds a package-lock.json runs the command through the install', (testContext) => {
  const host = setUp(testContext);
  commitLockfile(host);
  const result = host.run([branch, 'echo', 'hi']);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(host.dockerCalls(), withCommand(host.unitRun(host.clone), `${installScript} echo hi`));
});

test('a new clone that holds a package-lock.json and is given no command installs before the shell', (testContext) => {
  const host = setUp(testContext);
  commitLockfile(host);
  const result = host.run([branch]);
  assert.equal(result.status, 0, result.stderr);
  const shell = firstCommandGets().defaultCommand;
  assert.deepEqual(host.dockerCalls(), withCommand(host.unitRun(host.clone), `${installScript} ${shell}`));
});

test("a new clone of a variant's branch that holds a package-lock.json installs before the command", (testContext) => {
  const host = setUp(testContext);
  commitLockfile(host);
  const result = host.run([branch, '--variant', 'opus', 'echo', 'hi']);
  assert.equal(result.status, 0, result.stderr);
  const clone = join(host.state, 'agentrite', 'project-sandbox', variantBranch);
  assert.deepEqual(host.dockerCalls(), withCommand(variantRun(host, variantBranch, clone), `${installScript} echo hi`));
});

test('a run that resumes a clone does not install, though the clone holds a package-lock.json', (testContext) => {
  const host = setUp(testContext);
  commitLockfile(host);
  host.agent('echo kept > kept.txt');
  assert.equal(host.run([branch, 'echo', 'hi']).status, 0);
  const result = host.run([branch, 'echo', 'hi']);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stderr, /resuming the clone/);
  assert.deepEqual(host.dockerCalls(), [
    ...withCommand(host.unitRun(host.clone), `${installScript} echo hi`),
    ...host.unitRun(host.clone),
  ]);
});

test('a command npm ci given by the human follows the install as it was given', (testContext) => {
  const host = setUp(testContext);
  commitLockfile(host);
  const result = host.run([branch, 'npm', 'ci']);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(host.dockerCalls(), withCommand(host.unitRun(host.clone), `${installScript} npm ci`));
});

test('a package-lock.json that is a directory installs nothing', (testContext) => {
  const host = setUp(testContext);
  commitLockfile(host, { directory: true });
  const result = host.run([branch, 'echo', 'hi']);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(host.dockerCalls(), host.unitRun(host.clone));
});

test('a new clone without a package-lock.json runs the command alone, and says nothing of it', (testContext) => {
  const host = setUp(testContext);
  const result = host.run([branch, 'echo', 'hi']);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(host.dockerCalls(), host.unitRun(host.clone));
  assert.doesNotMatch(result.stderr, /install|npm ci/);
});

for (const [form, args] of [
  ['--in-place', () => ['--in-place']],
  ['--workdir', (host) => ['--workdir', host.base]],
]) {
  test(`${form} runs the command alone, though the directory holds a package-lock.json`, (testContext) => {
    const host = setUp(testContext);
    writeFileSync(join(host.root, 'package-lock.json'), '{}\n');
    writeFileSync(join(host.base, 'package-lock.json'), '{}\n');
    const result = host.run([...args(host), 'echo', 'hi']);
    assert.equal(result.status, 0, result.stderr);
    const calls = host.dockerCalls();
    assert.equal(calls.length, 1, calls.join('\n'));
    assert.match(calls[0], / sandbox echo hi$/);
    assert.ok(!calls[0].includes(installScript), calls[0]);
  });
}

test('--connect runs the command alone, though the clone holds a package-lock.json', (testContext) => {
  const host = setUp(testContext);
  commitLockfile(host);
  writeFileSync(join(host.root, 'package-lock.json'), '{}\n');
  markRunning(host);
  const result = host.run(['--connect', branch, 'echo', 'hi']);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(host.dockerCalls(), [connectCall('echo hi')]);
});

// 0165 R9: the trace of a unit run is the log directory's, and the host's own is mounted nowhere

test('a unit run mounts the trace of the log directory, and nothing of the trace of the host home', (testContext) => {
  const { home, root, logs, run, dockerCalls } = setUp(testContext);
  const trace = '.local/state/agentrite/.session-trace';
  mkdirSync(join(home, trace), { recursive: true });
  writeFileSync(join(home, trace, 'trace.jsonl'), '{}\n');

  const result = run([branch, 'echo', 'hi']);

  assert.equal(result.status, 0, result.stderr);
  const call = dockerCalls().find((line) => line.includes(' run '));
  assert.ok(call.includes(`--volume ${logs}/${trace}:/home/agent/${trace} `), call);
  const sources = [...call.matchAll(/--volume ([^:]+):/g)].map(([, source]) => source);
  const hostTrace = join(home, trace);
  assert.deepEqual(
    sources.filter((source) => hostTrace === source || hostTrace.startsWith(`${source}/`)),
    [],
    `${root}: ${call}`,
  );
});

// Unit 0179: a new clone holds its branch and the default branch alone.

test('a variant clone holds its branch and the default branch alone, and the objects they reach', (testContext) => {
  const host = setUp(testContext);
  const { root, git, run } = host;
  git('checkout', '--quiet', 'master');
  writeFileSync(join(root, 'released.md'), 'released\n');
  git('add', 'released.md');
  git('commit', '--quiet', '--message', 'master moves on');
  git('tag', '--annotate', '--message', 'the release', 'released');
  git('checkout', '--quiet', 'feature-0010-init');
  writeFileSync(join(root, 'init.md'), 'init\n');
  git('add', 'init.md');
  git('commit', '--quiet', '--message', 'a unit that is no variant');
  git('checkout', '--quiet', '-b', variantBranch, branch);
  writeFileSync(join(root, 'opus.md'), 'the work of another variant\n');
  git('add', 'opus.md');
  git('commit', '--quiet', '--message', 'the other variant');
  git('checkout', '--quiet', 'master');
  const seen = reportClone(host);

  const result = run([branch, '--variant', 'x', 'echo', 'hi']);

  assert.equal(result.status, 0, result.stderr);
  assertCloneHolds(host, seen, `${branch}--x`, ['master'], [variantBranch, 'feature-0010-init']);
});

test(
  'a unit run on a host whose default branch is not the one the file names holds its branch alone',
  (testContext) => {
    const host = setUp(testContext);
    host.git('branch', '--move', 'master', 'main');
    const seen = reportClone(host);

    const result = host.run([branch, 'echo', 'hi']);

    assert.equal(result.status, 0, result.stderr);
    assertCloneHolds(host, seen, branch, []);
  },
);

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

// Unit 0181: a variant's home is a directory of its own in the log directory, which a script in a container copies
// what the project's runs share into, and its logins back out of.
const cloneOfVariant = (host) => join(host.state, 'agentrite', 'project-sandbox', variantBranch);

for (const [what, script, status] of [
  ['is still running', (host) => `echo 0123456789ab > "${host.runningContainer}"`, 0],
  ['may still be running, as Docker cannot say', (host) => `: > "${host.psFails}"`, 1],
]) {
  test(`no login is copied back from a variant whose container ${what}`, (testContext) => {
    const host = setUp(testContext);
    host.agent(script(host));

    const result = host.run([branch, '--variant', 'opus', 'echo', 'hi']);

    assert.equal(result.status, status, result.stderr);
    assert.deepEqual(host.dockerCalls(), variantRun(host, variantBranch, cloneOfVariant(host)).slice(0, -1));
  });
}

for (const command of ['copy-back', 'copy-in']) {
  test(`a variant is not started when the ${command} before its run fails, and no clone is made`, (testContext) => {
    const host = setUp(testContext);
    writeFileSync(host.variantHomeFails, command);

    const result = host.run([branch, '--variant', 'opus', 'echo', 'hi']);

    assert.equal(result.status, 1);
    assert.match(result.stderr, /variant-home\.mjs: a link is in the way/);
    assert.ok(result.stderr.includes(variantDirectory(host.logs, variantBranch)), result.stderr);
    const calls = variantRun(host, variantBranch, cloneOfVariant(host));
    assert.deepEqual(host.dockerCalls(), calls.slice(0, command === 'copy-back' ? 1 : 2));
    assert.equal(existsSync(cloneOfVariant(host)), false);
  });
}

for (const [commandStatus, status] of [
  [0, 1],
  [7, 7],
]) {
  test(
    `a failed copy of the logins after a variant's run of status ${commandStatus} exits ${status}, and still lands it`,
    (testContext) => {
      const host = setUp(testContext);
      host.agent(`${commitWork}\necho copy-back > "${host.variantHomeFails}"\nexit ${commandStatus}`);

      const result = host.run([branch, '--variant', 'opus', 'echo', 'hi']);

      assert.equal(result.status, status, result.stderr);
      assert.match(result.stderr, /sandbox\.sh: .*logins.*not copied back/);
      assert.equal(subjectOf(host.git, variantBranch), 'work');
      assert.equal(existsSync(cloneOfVariant(host)), false);
    },
  );
}

// A variant whose container outlived its `run` leaves a login that only the next start can copy back.
for (const args of [[branch, 'echo', 'hi'], ['--in-place', 'echo', 'hi']]) {
  test(`${args[0]} copies the variants' logins back before it runs, where the project has a variant`, (testContext) => {
    const host = setUp(testContext);
    mkdirSync(variantDirectory(host.logs, variantBranch), { recursive: true });
    writeFileSync(host.variantHomeFails, 'copy-back');

    const result = host.run(args);

    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stderr, /sandbox\.sh: the logins of the variants were not copied back/);
    const call =
      `AGENTRITE_CONTAINER=${kitPath} ` + variantHomeCall('copy-back', { logs: host.logs, names: PROJECT_HARNESSES });
    assert.equal(host.dockerCalls()[0], call);
    assert.ok(host.dockerCalls().some((made) => made.endsWith('sandbox echo hi')), result.stderr);
  });
}

// The script exits 0 after it passed a variant over, and names paths of its container.
for (const [run, args] of [
  ['a run of no variant', [branch, 'echo', 'hi']],
  ['a variant run', [branch, '--variant', 'opus', 'echo', 'hi']],
]) {
  test(`what the script says in ${run} comes with what its paths are on the host`, (testContext) => {
    const host = setUp(testContext);
    mkdirSync(variantDirectory(host.logs, variantBranch), { recursive: true });
    writeFileSync(host.variantHomeSays, 'copy-back');

    const result = host.run(args);

    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stderr, /variant-home\.mjs: the logins of the variant other were not copied back/);
    assert.ok(result.stderr.includes(`and /shared/logs is ${host.logs}.`), result.stderr);
  });
}

test("a variant's directory holds its log directories and the record of its logins is kept", (testContext) => {
  const host = setUp(testContext);

  const result = host.run([branch, '--variant', 'opus', 'echo', 'hi']);

  assert.equal(result.status, 0, result.stderr);
  for (const directory of logDirectories) {
    assert.ok(statSync(join(variantDirectory(host.logs, variantBranch), directory)).isDirectory(), directory);
  }
  assert.ok(statSync(join(host.logs, 'variant-logins')).isDirectory());
});

for (const path of [
  'variants',
  `variants/${variantBranch}`,
  `variants/${variantBranch}/.claude`,
  `variants/${variantBranch}/.claude/projects`,
  'variant-logins',
]) {
  test(`a link at the log directory's ${path} refuses the start of a variant`, (testContext) => {
    const host = setUp(testContext);
    const target = join(host.base, 'target');
    mkdirSync(target);
    mkdirSync(dirname(join(host.logs, path)), { recursive: true });
    symlinkSync(target, join(host.logs, path));

    const result = host.run([branch, '--variant', 'opus', 'echo', 'hi']);

    assert.equal(result.status, 1);
    const named = join(realpathSync(dirname(join(host.logs, path))), basename(path));
    assert.ok(result.stderr.includes(named), result.stderr);
    assert.deepEqual(host.dockerCalls(), []);
    assert.deepEqual(readdirSync(target), []);
  });
}

// Docker makes a mount point that is missing below a mounted directory as root, on the host.
test("the file of the kit's that a variant mounts in its home has its mount point made", (testContext) => {
  const host = setUp(testContext);
  const settings = kitSettingsText({ defaultBranch: 'master', harnesses: ['copilot'], sandbox: true, bell: true });
  writeFileSync(join(host.root, 'agentrite.json'), settings);
  writeFileSync(host.imageLabels, imageLabelsText({ copilot: hostVersions.copilot }));

  const result = host.run([branch, '--variant', 'opus', 'echo', 'hi']);

  assert.equal(result.status, 0, result.stderr);
  const mountPoint = join(variantDirectory(host.logs, variantBranch), '.copilot', 'hooks', 'agentrite-bell.json');
  assert.ok(statSync(mountPoint).isFile());
  assert.equal(existsSync(join(host.logs, '.copilot', 'hooks')), false);
});

// Unit 0186: a bring-back that the host's reference-transaction hook refuses.

const TRAILER = 'Co-authored-by: Junie <junie@jetbrains.com>';
const commitWithTrailer =
  `echo work > work.txt\ngit add work.txt\ngit commit --quiet --message work --message '${TRAILER}'`;
const MADE_AGAIN = `Make those commits again without those lines before ${branch} is moved to them.`;

// Installs in the repository of `setUp` the kit's reference-transaction hook and the checkers it runs, after the
// project's commits are made.
function installBranchHook({ root, container }) {
  for (const file of ['check-branch-commits.mjs', 'check-commit-message.mjs']) {
    copyFileSync(join(kitContainer, file), join(container, file));
  }
  const hook = join(root, '.git', 'hooks', 'reference-transaction');
  mkdirSync(dirname(hook), { recursive: true });
  copyFileSync(join(kitContainer, 'hooks', 'reference-transaction'), hook);
  chmodSync(hook, 0o755);
}

// R8, R10
test('a refused bring-back to a branch not checked out leaves it and says to make the commits again', (testContext) => {
  const host = setUp(testContext);
  const { run, git, agent } = host;
  installBranchHook(host);
  const before = git('rev-parse', branch);
  agent(commitWithTrailer);

  const result = run([branch, 'echo', 'hi']);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(git('rev-parse', branch), before);
  assert.equal(subjectOf(git, sandboxRef), 'work');
  assert.match(result.stderr, new RegExp(`^    line 3: ${TRAILER}$`, 'm'));
  assert.match(result.stderr, new RegExp(`^${branch} was not moved\\. Make these commits again`, 'm'));
  assert.ok(result.stderr.includes(`are at sandbox/${branch}.`), result.stderr);
  assert.ok(result.stderr.includes(MADE_AGAIN), result.stderr);
  assert.doesNotMatch(result.stderr, /git merge|cannot be fast-forwarded/);
});

// R8, R10
test('a refused bring-back leaves the index and files of a checked-out branch as committed', (testContext) => {
  const host = setUp(testContext);
  const { root, run, git, agent } = host;
  git('checkout', '--quiet', branch);
  installBranchHook(host);
  writeFileSync(join(root, 'mine.txt'), 'mine\n');
  const before = git('rev-parse', branch);
  const status = git('status', '--porcelain');
  agent(`echo theirs >> unit.md\ngit add unit.md\n${commitWithTrailer}`);

  const result = run([branch, 'echo', 'hi']);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(git('rev-parse', branch), before);
  assert.equal(existsSync(join(root, 'work.txt')), false);
  assert.equal(git('status', '--porcelain'), status);
  assert.equal(readFileSync(join(root, 'mine.txt'), 'utf-8'), 'mine\n');
  assert.ok(result.stderr.includes(MADE_AGAIN), result.stderr);
});

// R8, R10: nothing is merged over a change, staged or not, whatever git would stash.
for (const [change, stage] of [
  ['a staged', (git) => git('add', 'unit.md')],
  ['an unstaged', () => {}],
]) {
  for (const autostash of [false, true]) {
    test(`a checked-out branch with ${change} change is not merged, merge.autoStash ${autostash}`, (testContext) => {
      const host = setUp(testContext);
      const { root, run, git, agent } = host;
      git('checkout', '--quiet', branch);
      installBranchHook(host);
      git('config', 'merge.autoStash', String(autostash));
      writeFileSync(join(root, 'unit.md'), 'mine\n');
      stage(git);
      const before = git('rev-parse', branch);
      const state = () => [git('diff'), git('diff', '--cached'), git('status', '--porcelain')];
      const changes = state();
      agent(commitWork);

      const result = run([branch, 'echo', 'hi']);

      assert.equal(result.status, 0, result.stderr);
      assert.equal(git('rev-parse', branch), before);
      assert.equal(subjectOf(git, sandboxRef), 'work');
      assert.deepEqual(state(), changes);
      assert.equal(existsSync(join(root, 'work.txt')), false);
      assert.ok(
        result.stderr.includes(
          `the commits of this run wait at sandbox/${branch}.\nOnce those changes are committed or stashed, merge ` +
            `them with 'git merge --ff-only sandbox/${branch}'.`,
        ),
        result.stderr,
      );
      assert.ok(
        result.stderr.includes(
          'Move aside first any ignored file or directory of yours that either merge would overwrite or remove,\n' +
            'whatever its path.\n',
        ),
        result.stderr,
      );
    });
  }
}

// Puts first on the wrapper's PATH a git that fails the calls whose arguments hold `failing`.
function failGit({ bin }, failing) {
  const real = realpathSync(join(bin, 'git'));
  rmSync(join(bin, 'git'));
  writeFileSync(join(bin, 'git'), `#!/bin/sh\ncase " $* " in *" ${failing} "*) exit 1 ;; esac\nexec '${real}' "$@"\n`, {
    mode: 0o755,
  });
}

// R8
test('a checked-out branch is not merged into where git cannot tell whether it holds a change', (testContext) => {
  const host = setUp(testContext);
  const { run, git, agent } = host;
  git('checkout', '--quiet', branch);
  failGit(host, 'status --porcelain --untracked-files=no');
  const before = git('rev-parse', branch);
  agent(commitWork);

  const result = run([branch, 'echo', 'hi']);

  assert.equal(git('rev-parse', branch), before, result.stderr);
  assert.ok(result.stderr.includes(`sandbox/${branch}`), result.stderr);
});

// R8, R10
test('a staged change holds the merge back where git cannot tell how the branches are related', (testContext) => {
  const host = setUp(testContext);
  const { root, run, git, agent } = host;
  git('checkout', '--quiet', branch);
  installBranchHook(host);
  writeFileSync(join(root, 'unit.md'), 'mine\n');
  git('add', 'unit.md');
  const before = git('rev-parse', branch);
  failGit(host, 'merge-base --is-ancestor');
  agent(commitWithTrailer);

  const result = run([branch, 'echo', 'hi']);

  assert.equal(git('rev-parse', branch), before, result.stderr);
  assert.equal(git('show', ':unit.md'), 'mine');
  assert.equal(readFileSync(join(root, 'unit.md'), 'utf-8'), 'mine\n');
});

// R8
test('a diverged checked-out branch with a change is advised a merge that need not fast-forward', (testContext) => {
  const host = setUp(testContext);
  const { root, run, git, agent } = host;
  git('checkout', '--quiet', branch);
  agent(
    `${commitWork}\n` +
      `moved="$(git -C "${root}" commit-tree "${branch}^{tree}" -p ${branch} -m moved)"\n` +
      `git -C "${root}" update-ref refs/heads/${branch} "$moved"\n` +
      `echo mine > "${join(root, 'unit.md')}"`,
  );

  const result = run([branch, 'echo', 'hi']);

  assert.equal(subjectOf(git, branch), 'moved', result.stderr);
  assert.equal(readFileSync(join(root, 'unit.md'), 'utf-8'), 'mine\n');
  assert.ok(
    result.stderr.includes(
      `Where ${branch} has commits of its own, as once the changes are committed, merge with\n` +
        `'git merge sandbox/${branch}'.\n`,
    ),
    result.stderr,
  );
});

// R8
test('where the files of a refused merge cannot be put back, the wrapper says how to', (testContext) => {
  const host = setUp(testContext);
  const { root, run, git, agent } = host;
  git('checkout', '--quiet', branch);
  installBranchHook(host);
  const status = git('status', '--porcelain');
  failGit(host, 'read-tree -m -u');
  agent(commitWithTrailer);

  const result = run([branch, 'echo', 'hi']);

  assert.equal(result.status, 0, result.stderr);
  assert.ok(existsSync(join(root, 'work.txt')));
  assert.match(result.stderr, /'git reset --hard' puts them back/);
  git('reset', '--quiet', '--hard');
  assert.equal(git('status', '--porcelain'), status);
});

// R7, R8
test('a bring-back the hook cannot check says the commits wait, to be merged once it is mended', (testContext) => {
  const host = setUp(testContext);
  const { container, run, git, agent } = host;
  installBranchHook(host);
  rmSync(join(container, 'check-branch-commits.mjs'));
  const before = git('rev-parse', branch);
  agent(commitWork);

  const result = run([branch, 'echo', 'hi']);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(git('rev-parse', branch), before);
  assert.equal(subjectOf(git, sandboxRef), 'work');
  assert.match(result.stderr, /^reference-transaction: the commit message checker is not at /m);
  assert.ok(
    result.stderr.includes(
      `the commits of this run wait at sandbox/${branch}.\nMerge them, with ${branch} checked out by ` +
        `'git merge sandbox/${branch}', once what the hook names is mended.`,
    ),
    result.stderr,
  );
});

// R5, R8
test('a bring-back of commits without a forbidden trailer passes the hook', (testContext) => {
  const host = setUp(testContext);
  const { run, git, agent } = host;
  installBranchHook(host);
  agent(commitWork);

  const result = run([branch, 'echo', 'hi']);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(subjectOf(git, branch), 'work');
});

// R7, R8: a check that starts and cannot run to its end is not a refusal of trailers.
// Puts a node of the script first on the PATH of the hook alone, since the wrapper runs node too.
function giveHookNode({ root, home }, script) {
  const bin = join(home, 'hook-bin');
  mkdirSync(bin);
  writeFileSync(join(bin, 'node'), `#!/bin/sh\n${script}\n`, { mode: 0o755 });
  const hook = join(root, '.git', 'hooks', 'reference-transaction');
  writeFileSync(hook, readFileSync(hook, 'utf-8').replace('\n', `\nPATH='${bin}':$PATH\n`));
}

for (const [what, breakCheck] of [
  ['the checker lacks a module it imports', ({ container }) => rmSync(join(container, 'check-commit-message.mjs'))],
  ['the node the hook finds fails', (host) => giveHookNode(host, 'exit 127')],
  // A launcher may end with any status, the checker's of a refusal among them.
  ['the node the hook finds fails with status 1', (host) => giveHookNode(host, 'echo no version; exit 1')],
  ['the node the hook finds fails with status 3', (host) => giveHookNode(host, 'exit 3')],
]) {
  test(`a bring-back where ${what} says that the commits wait`, (testContext) => {
    const host = setUp(testContext);
    const { run, git, agent } = host;
    installBranchHook(host);
    breakCheck(host);
    const before = git('rev-parse', branch);
    agent(commitWork);

    const result = run([branch, 'echo', 'hi']);

    assert.equal(git('rev-parse', branch), before, result.stderr);
    assert.match(result.stderr, /^reference-transaction: the commit message check could not run/m);
    assert.ok(result.stderr.includes(`the commits of this run wait at sandbox/${branch}.`), result.stderr);
  });
}

// Unit 0186, R8: a check that answers differently once the merge has written the files.
test('a bring-back refused only during the merge leaves the work tree and index as they were', (testContext) => {
  const host = setUp(testContext);
  const { root, run, git, agent } = host;
  git('checkout', '--quiet', branch);
  installBranchHook(host);
  // As a launcher that takes its version from a file of the work tree.
  giveHookNode(host, `[ ! -f work.txt ] || exit 127\nexec '${process.execPath}' "$@"`);
  const before = git('rev-parse', branch);
  const status = git('status', '--porcelain');
  agent(commitWork);

  const result = run([branch, 'echo', 'hi']);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(git('rev-parse', branch), before);
  assert.equal(existsSync(join(root, 'work.txt')), false);
  assert.equal(git('status', '--porcelain'), status);
  assert.ok(result.stderr.includes(`the commits of this run wait at sandbox/${branch}.`), result.stderr);
});

// Unit 0186, R8: a link that the merge replaced is a link again, and nothing is written through it.
test('a refused bring-back that replaced a link by a directory writes nothing through the link', (testContext) => {
  const host = setUp(testContext);
  const { home, root, run, git, agent } = host;
  git('checkout', '--quiet', branch);
  const outside = join(home, 'outside');
  mkdirSync(outside);
  writeFileSync(join(outside, 'file'), 'kept\n');
  symlinkSync(outside, join(root, 'link'));
  git('add', 'link');
  git('commit', '--quiet', '--message', 'a link');
  installBranchHook(host);
  const status = git('status', '--porcelain');
  agent(`rm link\nmkdir link\necho theirs > link/file\ngit add --all\n${commitWithTrailer}`);

  const result = run([branch, 'echo', 'hi']);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(readFileSync(join(outside, 'file'), 'utf-8'), 'kept\n');
  assert.equal(readlinkSync(join(root, 'link')), outside);
  assert.equal(git('status', '--porcelain'), status);
});
