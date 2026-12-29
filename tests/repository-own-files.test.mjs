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
import { dirname, join, posix, relative } from 'node:path';
import { test } from 'node:test';
import { markdownLinks } from './document-links.mjs';
import { sections } from './markdown.mjs';
import { temporaryDirectory } from './temporary-directory.mjs';
import { trackedFiles } from './tracked-files.mjs';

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

// A directory with the files git tracks here and the definition agentrite.json names, which git may not track yet, and
// the release linked where the project installs it. `files` are those of them outside node_modules.
function copyOfRepository(testContext, release) {
  const copy = temporaryDirectory(testContext, 'repository-own-files-');
  const { orchestrator } = JSON.parse(readFileSync(join(root, 'agentrite.json'), 'utf-8'));
  // Normalised, so that a tracked definition named as ./<file> is not listed twice.
  const definition = posix.normalize(orchestrator);
  // The link supplies a definition of the release, and a copy to its path would stand where the link goes.
  const supplied = definition.startsWith('node_modules/agentrite/');
  const copied = [...new Set([...trackedFiles(root), ...(supplied ? [] : [definition])])];
  for (const path of copied) {
    mkdirSync(dirname(join(copy, path)), { recursive: true });
    copyFileSync(join(root, path), join(copy, path));
    chmodSync(join(copy, path), statSync(join(root, path)).mode & 0o777);
  }
  mkdirSync(join(copy, 'node_modules'), { recursive: true });
  symlinkSync(release, join(copy, 'node_modules', 'agentrite'), 'dir');
  return { copy, files: copied.filter((path) => !path.startsWith('node_modules/')) };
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

// Unit 0137, R5; unit 0221, R3. The installed command takes the definition that agentrite.json names and checks it
// before it resolves the unit, so this refusal of a unit that does not exist shows that it accepted the definition.
test('the installed release accepts the definition of this repository', () => {
  const release = installedRelease();
  const result = spawnSync(process.execPath, [join(release, 'scripts', 'agentrite.mjs'), 'orchestrate', '0000'], {
    cwd: root,
    encoding: 'utf-8',
  });

  assert.notEqual(result.status, 0);
  // The whole of it, since a refusal of the definition quotes its values, which may hold this phrase.
  assert.equal(result.stderr, 'agentrite: changes/ holds no directory for the unit 0000\n');
});

// Unit 0067, R2
test('the package leaves extra-roles out', () => {
  const shipped = packageJson.files.filter((entry) => entry === 'extra-roles' || entry.startsWith('extra-roles/'));
  assert.deepEqual(shipped, []);
});

// Unit 0153, R1
test('spec-reviewer.md ships in roles/, and extra-roles holds the security reviewer and the blocking judge', () => {
  assert.ok(existsSync(join(root, 'roles/spec-reviewer.md')));
  assert.ok(packageJson.files.includes('roles'));
  assert.deepEqual(readdirSync(join(root, 'extra-roles')), ['blocking-judge.md', 'security-reviewer.md']);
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
    [
      'specifier',
      'planner',
      'implementer',
      'reviewer',
      'review-merger',
      'spec-reviewer',
      'security-reviewer',
      'blocking-judge',
    ],
  );
  assert.equal(roles[4].path, 'node_modules/agentrite/roles/review-merger.md');
  assert.equal(roles[5].path, 'roles/spec-reviewer.md');
  assert.equal(roles[6].path, 'extra-roles/security-reviewer.md');
  assert.notEqual(roles[6].description, '');
  assert.equal(roles[7].path, 'extra-roles/blocking-judge.md');
});

// Unit 0054, R25
test(
  'the refresh of the installed release finds every file it writes at the root up to date, changing none',
  (testContext) => {
    const release = installedRelease();
    const { copy, files: tracked } = copyOfRepository(testContext, release);
    // The root's .gitignore keeps this file of the kit out of git, so the copy of the tracked files lacks it.
    const reviewsIgnore = '.reviews/.gitignore';
    const reviewsIgnoreContent = '*\n!.gitignore\n';
    mkdirSync(join(copy, '.reviews'), { recursive: true });
    writeFileSync(join(copy, reviewsIgnore), reviewsIgnoreContent);
    const files = tracked.filter((path) => path !== reviewsIgnore);
    const longAgo = new Date('2020-01-01T00:00:00Z');
    utimesSync(join(copy, reviewsIgnore), longAgo, longAgo);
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
    assert.equal(readFileSync(join(copy, reviewsIgnore), 'utf-8'), reviewsIgnoreContent);
    assert.equal(statSync(join(copy, reviewsIgnore)).mtimeMs, longAgo.getTime());
    assert.deepEqual(pathsUnder(copy).sort(), [...files, reviewsIgnore].sort());
  },
);

// Unit 0202, R4 and R12
test('both roles that review a diff hold the same passage on a diff that was cut', () => {
  const normalised = (text) => text.replace(/\s+/g, ' ').trim();
  const occurrences = (text, passage) => normalised(text).split(passage).length - 1;
  const reviewer = readFileSync(join(root, 'roles/reviewer.md'), 'utf-8');
  const securityReviewer = readFileSync(join(root, 'extra-roles/security-reviewer.md'), 'utf-8');

  const whatYouRead = sections(reviewer).sections.find(({ title }) => title === 'What you read').text;
  const passages = whatYouRead
    .split('\n\n')
    .filter((paragraph) => paragraph.startsWith("A harness may cut a command's output"));
  assert.equal(passages.length, 1, 'one paragraph of "What you read" opens on a cut of a command\'s output');
  const passage = normalised(passages[0]);

  assert.equal(occurrences(reviewer, passage), 1);
  assert.equal(occurrences(securityReviewer, passage), 1);
  const unitReview = securityReviewer.split('* **A unit review**')[1].split('* **An audit**')[0];
  assert.equal(occurrences(unitReview, passage), 1, 'the passage is in the bullet of a unit review');
});
