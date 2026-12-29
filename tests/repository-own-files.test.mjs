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
  agyPrinted,
  claudePrinted,
  DONE,
  FAKE_HARNESS,
  MINOR,
  opencodePrinted,
  responseOf,
} from './orchestrate-project.mjs';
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

// A directory with the files git tracks here, and the release linked where the project installs it.
function copyOfRepository(testContext, release) {
  const copy = temporaryDirectory(testContext, 'repository-own-files-');
  const files = trackedFiles(root);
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
// unit that does not exist is one for no fault of the definition.
test('the installed release accepts the definition of this repository', () => {
  const release = installedRelease();
  const definition = join(root, 'orchestrator.project.json');
  const result = spawnSync(
    process.execPath,
    [join(release, 'scripts', 'agentrite.mjs'), 'orchestrate', '0000', '--definition', definition],
    { cwd: root, encoding: 'utf-8' },
  );

  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /0000/);
  assert.doesNotMatch(result.stderr, /orchestrator\.project\.json/);
});

// Commands of sh for a fake reviewer, one of the `calls` of its round. It answers by its harness rather than by the
// number of its call, since the reviewers start in no fixed order, and it fails unless the others start while it waits.
const reviewsBesideTheOthers = (calls) => `
: > "$FAKE_DIR/started-$count"
count=\${0##*/}
tries=0
while ${calls.map((call) => `[ ! -f "$FAKE_DIR/started-${call}" ]`).join(' || ')}; do
  tries=$((tries + 1))
  if [ "$tries" -gt 200 ]; then exit 3; fi
  sleep 0.05
done
`;

// A copy of this repository with an approved unit, and a PATH that holds a fake of each harness the definition names.
// The calls 1 to 13 are the planner and then two rounds of the implementer, the three reviewers, the review-merger,
// whose merged review holds a finding that does not block in the first round and none in the second, and the blocking
// judge, which copies the findings of the merged review.
function projectWithFakeHarnesses(testContext, release) {
  const { copy } = copyOfRepository(testContext, release);
  const fakes = join(copy, 'fakes');
  const bin = join(copy, 'bin');
  mkdirSync(fakes);
  mkdirSync(bin);
  mkdirSync(join(copy, 'changes', '9999-try-the-definition'));
  writeFileSync(join(copy, 'changes', '9999-try-the-definition', 'record.md'), APPROVED);
  for (const harness of ['claude', 'opencode', 'agy']) {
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
    7: claudePrinted(responseOf({ ...DONE, findings: [MINOR] })),
    8: claudePrinted(done),
    12: claudePrinted(done),
    13: claudePrinted(done),
    opencode: opencodePrinted(done),
    agy: agyPrinted(done),
  };
  for (const [call, printed] of Object.entries(answers)) writeFileSync(join(fakes, `out-${call}`), printed);
  for (const calls of [
    [3, 4, 5],
    [9, 10, 11],
  ]) {
    for (const call of calls) writeFileSync(join(fakes, `before-${call}`), reviewsBesideTheOthers(calls));
  }
  const env = { PATH: bin, FAKE_DIR: fakes, XDG_STATE_HOME: temporaryDirectory(testContext, 'agentrite-state-') };
  return { copy, fakes, env };
}

// The harness of a call of the fake and the arguments that give its role, model and effort.
function startOf(call) {
  const [harness, ...args] = call.split('\n--\n')[0].split('\n');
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
  const implementer = 'claude --agent implementer --model=claude-sonnet-5-6 --effort=medium';
  const reviewers = [
    'agy --model=gemini-4-neon --effort=high',
    'opencode --agent reviewer --model=openai/gpt-6.2-sol#high',
    'opencode --agent reviewer --model=openai/gpt-6.3-astra#high',
  ];
  const merger = 'claude --agent review-merger --model=claude-sonnet-5-6 --effort=medium';
  const judge = 'claude --agent blocking-judge --model=claude-opus-5-6 --effort=medium';
  const round = [implementer, ...reviewers, merger, judge];
  // The three reviewers of a round are compared in the order of their names.
  for (const first of [2, 8]) starts.splice(first, 3, ...starts.slice(first, first + 3).sort());
  assert.deepEqual(starts, ['claude --agent planner --model=claude-opus-5-6 --effort=medium', ...round, ...round]);
  const prompt = 'From round 2, this definition accepts review findings you agree with.';
  for (const call of [calls[1], calls[7]]) assert.ok(call.includes(prompt), call);
  // Unit 0204, R6
  for (const call of calls) assert.ok(!call.includes('Propose declining'), call);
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
    mkdirSync(join(copy, '.reviews'));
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
