// This repository is a project of the release it installs, and its own files are judged against that release, not
// against the working tree, which a project gets only once it is released.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import {
  chmodSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  realpathSync,
  statSync,
  symlinkSync,
  utimesSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { test } from 'node:test';
import {
  APPROVED,
  claudePrinted,
  DONE,
  FAKE_HARNESS,
  juniePrinted,
  MINOR,
  opencodePrinted,
  responseOf,
} from './orchestrate-project.mjs';
import { markdownLinks } from './document-links.mjs';
import { temporaryDirectory } from './temporary-directory.mjs';

const root = join(import.meta.dirname, '..');
const installed = join(root, 'node_modules', 'agentrite');
const packageJson = JSON.parse(readFileSync(join(root, 'package.json'), 'utf-8'));

// The installed release. A test that needs it fails without it, naming the command that installs it.
function installedRelease() {
  assert.ok(
    existsSync(join(installed, 'package.json')),
    'node_modules/agentrite is missing. Run: npm ci, which installs the release this repository uses',
  );
  return realpathSync(installed);
}

// The definition of this repository as a release that predates the name of a repeat reads it, which refuses the key.
// An interim measure of unit 0149: the tests that use it check the definition without the names, not as committed, and
// are to read it as committed once the installed release reads `name`.
function withoutNames(text) {
  const definition = JSON.parse(text);
  for (const item of definition.steps) if (item.repeat !== undefined) delete item.repeat.name;
  return JSON.stringify(definition, null, 2);
}

// A directory with the files git tracks here, and the release linked where the project installs it.
function copyOfRepository(testContext, release) {
  const copy = temporaryDirectory(testContext, 'repository-own-files-');
  const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf-8' }).split('\0');
  const files = tracked.filter((path) => path !== '' && existsSync(join(root, path)));
  for (const path of files) {
    mkdirSync(dirname(join(copy, path)), { recursive: true });
    copyFileSync(join(root, path), join(copy, path));
    chmodSync(join(copy, path), statSync(join(root, path)).mode & 0o777);
  }
  mkdirSync(join(copy, 'node_modules'));
  symlinkSync(release, join(copy, 'node_modules', 'agentrite'), 'dir');
  return { copy, files };
}

// Every path under `base`, node_modules apart.
function pathsUnder(base, directory = '') {
  return readdirSync(join(base, directory), { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (path === 'node_modules') return [];
    return entry.isDirectory() ? pathsUnder(base, path) : [path];
  });
}

// Unit 0067, R1
test('the root agentrite.json is not shipped', () => {
  assert.ok(!packageJson.files.includes('agentrite.json'), `files holds ${packageJson.files.join(', ')}`);
});

// Unit 0137, R1
test('the definition of this repository is not shipped', () => {
  assert.ok(!packageJson.files.includes('orchestrator.project.json'), `files holds ${packageJson.files.join(', ')}`);
});

// Unit 0137, R3
test('the root agentrite.json names the definition of this repository', () => {
  const settings = JSON.parse(readFileSync(join(root, 'agentrite.json'), 'utf-8'));
  assert.equal(settings.orchestrator, 'orchestrator.project.json');
});

// Unit 0137, R5. The installed command checks the definition before it resolves the unit, so a refusal for a
// unit that does not exist is one for no fault of the definition. Interim, unit 0149: the names of the repeats are
// removed, which release 9.1.0 refuses, and the test is to check the definition as committed once it reads them.
test('the installed release accepts the definition of this repository without repeat names', (testContext) => {
  const release = installedRelease();
  const definition = join(temporaryDirectory(testContext, 'repository-own-files-'), 'definition.json');
  writeFileSync(definition, withoutNames(readFileSync(join(root, 'orchestrator.project.json'), 'utf-8')));
  const result = spawnSync(
    process.execPath,
    [join(release, 'scripts', 'agentrite.mjs'), 'orchestrate', '0000', '--definition', definition],
    { cwd: root, encoding: 'utf-8' },
  );

  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /0000/);
  assert.doesNotMatch(result.stderr, /definition\.json/);
});

// Commands of sh for a fake reviewer of `round`. It answers by its harness rather than by the number of its call, since
// the three start in no fixed order, and it fails unless the other two of its round start while it waits.
const reviewsBesideTheOthers = (round) => `
count=\${0##*/}
: > "$FAKE_DIR/started-${round}-$count"
tries=0
while [ ! -f "$FAKE_DIR/started-${round}-opencode" ] || [ ! -f "$FAKE_DIR/started-${round}-junie" ] \\
  || [ ! -f "$FAKE_DIR/started-${round}-claude" ]; do
  tries=$((tries + 1))
  if [ "$tries" -gt 200 ]; then exit 3; fi
  sleep 0.05
done
`;

// A copy of this repository with an approved unit, and a PATH that holds a fake of each harness the definition names.
// The calls 1 to 11 are the planner and then two rounds of the implementer, the three reviewers and the
// review-merger, whose merged review holds a finding that does not block in the first round and none in the second.
function projectWithFakeHarnesses(testContext, release) {
  const { copy } = copyOfRepository(testContext, release);
  const definitionPath = join(copy, 'orchestrator.project.json');
  writeFileSync(definitionPath, withoutNames(readFileSync(definitionPath, 'utf-8')));
  const fakes = join(copy, 'fakes');
  const bin = join(copy, 'bin');
  mkdirSync(fakes);
  mkdirSync(bin);
  mkdirSync(join(copy, 'changes', '9999-try-the-definition'));
  writeFileSync(join(copy, 'changes', '9999-try-the-definition', 'record.md'), APPROVED);
  for (const harness of ['claude', 'opencode', 'junie']) {
    writeFileSync(join(bin, harness), FAKE_HARNESS, { mode: 0o755 });
  }
  for (const command of ['git', 'sleep']) {
    const path = execFileSync('sh', ['-c', `command -v ${command}`], { encoding: 'utf-8' }).trim();
    symlinkSync(path, join(bin, command));
  }
  const done = responseOf(DONE);
  const answers = {
    1: claudePrinted(done),
    2: claudePrinted(done),
    6: claudePrinted(responseOf({ ...DONE, findings: [MINOR] })),
    7: claudePrinted(done),
    11: claudePrinted(done),
    claude: claudePrinted(done),
    opencode: opencodePrinted(done),
    junie: juniePrinted(done),
  };
  for (const [call, printed] of Object.entries(answers)) writeFileSync(join(fakes, `out-${call}`), printed);
  const reviewerCalls = { 3: 1, 4: 1, 5: 1, 8: 2, 9: 2, 10: 2 };
  for (const [call, round] of Object.entries(reviewerCalls)) {
    writeFileSync(join(fakes, `before-${call}`), reviewsBesideTheOthers(round));
  }
  const env = { PATH: bin, FAKE_DIR: fakes, XDG_STATE_HOME: temporaryDirectory(testContext, 'agentrite-state-') };
  return { copy, fakes, env };
}

// The harness of a call of the fake and the arguments that give its role, model and effort.
function startOf(call) {
  const [harness, ...args] = call.slice(0, call.indexOf('\n--\n')).split('\n');
  const given = args.filter((arg, index) => /^--(agent|model|effort)\b/.test(arg) || args[index - 1] === '--agent');
  return [harness, ...given].join(' ');
}

// Unit 0137, R2 and R3
test('the installed release runs the units of this repository with three reviewers at once', (testContext) => {
  const release = installedRelease();
  const { copy, fakes, env } = projectWithFakeHarnesses(testContext, release);

  const result = spawnSync(process.execPath, [join(release, 'scripts', 'agentrite.mjs'), 'orchestrate', '9999'], {
    cwd: copy,
    env,
    encoding: 'utf-8',
  });

  assert.equal(result.status, 0, `${result.stdout}${result.stderr}`);
  const calls = readdirSync(fakes)
    .filter((name) => name.startsWith('call-'))
    .sort((one, other) => Number(one.slice('call-'.length)) - Number(other.slice('call-'.length)))
    .map((name) => readFileSync(join(fakes, name), 'utf-8'));
  const starts = calls.map(startOf);
  const implementer = 'claude --agent implementer --model=claude-sonnet-5-5 --effort=medium';
  const reviewers = [
    'claude --agent reviewer --model=claude-fable-5-2 --effort=high',
    'junie --agent reviewer --model=gemini-4-neon --effort=high',
    'opencode --agent reviewer --model=openai/gpt-6.2-sol#high',
  ];
  const merger = 'claude --agent review-merger --model=claude-sonnet-5-5 --effort=medium';
  const round = [implementer, ...reviewers, merger];
  // The three reviewers of a round are compared in the order of their names.
  for (const first of [2, 7]) starts.splice(first, 3, ...starts.slice(first, first + 3).sort());
  assert.deepEqual(starts, ['claude --agent planner --model=claude-opus-5-5 --effort=medium', ...round, ...round]);
  const prompt = 'From round 2, this definition accepts review findings you agree with. Propose declining others.';
  for (const call of [calls[1], calls[6]]) assert.ok(call.includes(prompt), call);
});

// Unit 0067, R2
test('the package leaves extra-roles out', () => {
  const shipped = packageJson.files.filter((entry) => entry === 'extra-roles' || entry.startsWith('extra-roles/'));
  assert.deepEqual(shipped, []);
});

// Unit 0153, R1
test('the package ships roles/spec-reviewer.md, and extra-roles holds the security reviewer alone', () => {
  assert.ok(existsSync(join(root, 'roles/spec-reviewer.md')));
  assert.ok(packageJson.files.includes('roles'));
  assert.deepEqual(readdirSync(join(root, 'extra-roles')), ['security-reviewer.md']);
});

// Unit 0153, R2
test('every link of a role file of the kit leads to a file the package ships', () => {
  const shipsPath = (path) =>
    packageJson.files.some((entry) => path === entry || path.startsWith(`${entry.replace(/\/$/, '')}/`));
  for (const name of readdirSync(join(root, 'roles'))) {
    const text = readFileSync(join(root, 'roles', name), 'utf-8');
    for (const { target } of markdownLinks(text)) {
      if (/^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith('#')) continue;
      const path = relative(root, join(root, 'roles', target.split('#')[0]));
      assert.ok(existsSync(join(root, path)), `roles/${name} links to ${target}, which does not exist`);
      assert.ok(shipsPath(path), `roles/${name} links to ${path}, which the package does not ship`);
    }
  }
});

// Unit 0067, R1 and R3; unit 0086, R2; unit 0137, R4; unit 0153, R10
test('the installed release lists the spec reviewer, naming the working tree file, and the security reviewer', () => {
  const release = installedRelease();
  const output = execFileSync(process.execPath, [join(release, 'scripts', 'agentrite.mjs'), 'roles', '--json'], {
    cwd: root,
    encoding: 'utf-8',
  });
  const { roles } = JSON.parse(output);
  assert.deepEqual(
    roles.map((role) => role.name),
    ['specifier', 'planner', 'implementer', 'reviewer', 'review-merger', 'spec-reviewer', 'security-reviewer'],
  );
  assert.equal(roles[4].path, 'node_modules/agentrite/roles/review-merger.md');
  assert.equal(roles[5].path, 'roles/spec-reviewer.md');
  assert.equal(roles.at(-1).path, 'extra-roles/security-reviewer.md');
  assert.notEqual(roles.at(-1).description, '');
});

// Unit 0054, R25
test(
  'the refresh of the installed release finds every file it writes at the root up to date, changing none',
  (testContext) => {
    const release = installedRelease();
    const { copy, files } = copyOfRepository(testContext, release);
    const longAgo = new Date('2020-01-01T00:00:00Z');
    for (const path of files) utimesSync(join(copy, path), longAgo, longAgo);

    const result = spawnSync(process.execPath, [join(release, 'scripts', 'agentrite.mjs'), 'refresh'], {
      cwd: copy,
      encoding: 'utf-8',
    });

    assert.equal(result.status, 0, result.stderr);
    const lines = result.stdout.split('\n\n')[0].trimEnd().split('\n');
    assert.ok(lines.length > 0 && lines.every((line) => line.startsWith('up to date ')), result.stdout);
    for (const path of files) {
      assert.equal(readFileSync(join(copy, path), 'utf-8'), readFileSync(join(root, path), 'utf-8'), path);
      assert.equal(statSync(join(copy, path)).mtimeMs, longAgo.getTime(), path);
    }
    assert.deepEqual(pathsUnder(copy).sort(), [...files].sort());
  },
);
