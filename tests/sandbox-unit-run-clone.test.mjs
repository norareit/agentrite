// The clone of a unit run: the change check in it, the logs, a kept clone, the run's own directories and the mount.
import assert from 'node:assert/strict';
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { kitSettingsText } from './installed-kit.mjs';
import { assertCloneHolds, reportClone } from './wrapper-fixture.mjs';
import {
  kitScripts,
  logDirectories,
  settingsFor,
  branch,
  ownMounts,
  containerName,
  sandboxRef,
  setUp,
  setUpWithBuildDue,
  cutDirectory,
  commitUnit,
  moveToMain,
  firstCommandGets,
  connectCall,
  markRunning,
  variantBranch,
  variantRun,
} from './unit-run-project.mjs';

// The name of the directory of a run of `branch` in .reviews and .orchestrator.
const own = '0026-doc';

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
