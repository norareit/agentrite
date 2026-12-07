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
} from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { temporaryDirectory } from './temporary-directory.mjs';

const root = join(import.meta.dirname, '..');
const installed = join(root, 'node_modules', 'agentrite');
const packageJson = JSON.parse(readFileSync(join(root, 'package.json'), 'utf-8'));

// The installed release, which the two tests need. Without it they fail, naming the command that installs it.
function installedRelease() {
  assert.ok(
    existsSync(join(installed, 'package.json')),
    'node_modules/agentrite is missing. Run: npm ci, which installs the release this repository uses',
  );
  return realpathSync(installed);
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

// Unit 0137, R2 and R5. The installed command checks the definition before it resolves the unit, so a refusal for a
// unit that does not exist is one for no fault of the definition.
test('the installed release accepts the definition of this repository', () => {
  const release = installedRelease();
  const result = spawnSync(
    process.execPath,
    [join(release, 'scripts', 'agentrite.mjs'), 'orchestrate', '0000', '--definition', 'orchestrator.project.json'],
    { cwd: root, encoding: 'utf-8' },
  );

  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /0000/);
  assert.doesNotMatch(result.stderr, /orchestrator\.project\.json/);
});

// Unit 0067, R2
test('the package leaves extra-roles out', () => {
  const shipped = packageJson.files.filter((entry) => entry === 'extra-roles' || entry.startsWith('extra-roles/'));
  assert.deepEqual(shipped, []);
});

// Unit 0067, R1 and R3; unit 0086, R2; unit 0137, R4
test('the roles of the installed release lists the spec reviewer and the security reviewer after the four', () => {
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
  assert.equal(roles[5].path, 'extra-roles/spec-reviewer.md');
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
