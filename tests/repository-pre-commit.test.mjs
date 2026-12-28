// This repository's own pre-commit hook end to end: a git repository with `pre-commit.sh` linked as the hook, and
// `git commit` in it.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import {
  chmodSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { installKit, kitSettingsText } from './installed-kit.mjs';
import { environment, git as gitOutput, write } from './record-command.mjs';
import { temporaryDirectory } from './temporary-directory.mjs';

const root = join(import.meta.dirname, '..');
const agentrite = join(root, 'scripts', 'agentrite.mjs');
const LINK_COMMAND =
  'ln -sf "$(git rev-parse --show-toplevel)/pre-commit.sh" "$(git rev-parse --git-path hooks)/pre-commit"';
const FEATURE = '0010-a-feature';
const RECORD_PATH = `changes/${FEATURE}/record.md`;

// Thirty words that are 214 characters on one line, so more than the width of 120.
const WORDS = Array.from({ length: 30 }, (unused, index) => `word${index}`);
const TOO_LONG = `${WORDS.join(' ')}\n`;

function recordText(entry) {
  const front = '---\nkind: feature\nstatus: in-progress\ntimestamp: 2026-10-23T10:00:00Z\n---\n';
  return `${front}\n# A unit\n\n## Log\n\n${entry}\n\n## Amendments\n`;
}

// A repository on a unit's branch that holds the hook, its configuration and the installed rumdl, with the hook
// linked as CONTRIBUTING.md says and a first commit.
function repository(testContext, { entry = '- 2026-10-23T10:00:00Z [human] began' } = {}) {
  const base = temporaryDirectory(testContext, 'repository-pre-commit-');
  const project = join(base, 'project');
  mkdirSync(join(base, 'home'));
  writeFileSync(join(base, 'home', '.gitconfig'), '[user]\n\tname = Tester\n\temail = tester@example.com\n');
  mkdirSync(project);
  const git = (args, extra = {}) =>
    spawnSync('git', args, { cwd: project, encoding: 'utf-8', env: { ...environment(base), ...extra } });
  const ok = (...args) => gitOutput(base, project, ...args);
  ok('init', '--quiet', '--initial-branch', `feature-${FEATURE}`);
  for (const file of ['pre-commit.sh', '.rumdl.toml']) copyFileSync(join(root, file), join(project, file));
  chmodSync(join(project, 'pre-commit.sh'), 0o755);
  installKit(project);
  symlinkSync(join(root, 'node_modules', 'rumdl'), join(project, 'node_modules', 'rumdl'));
  write(project, 'agentrite.json', kitSettingsText({ defaultBranch: 'master', harnesses: ['claude'], sandbox: false }));
  write(project, '.gitignore', 'node_modules\n');
  write(project, RECORD_PATH, recordText(entry));
  ok('add', '-A');
  ok('commit', '--quiet', '-m', 'Start');
  execFileSync('sh', ['-c', LINK_COMMAND], { cwd: project, env: environment(base) });
  const head = () => ok('rev-parse', 'HEAD').trim();
  const stage = (name, text) => {
    write(project, name, text);
    ok('add', name);
  };
  const commit = (extra, ...args) => git(['commit', '--quiet', '--message', 'Change', ...args], extra);
  return { base, project, ok, head, stage, commit };
}

const output = (result) => `${result.stdout}${result.stderr}`;

function assertRefused(result, given, before) {
  assert.equal(result.status, 1, output(result));
  assert.equal(given.head(), before);
}

function assertMade(result, given, before) {
  assert.equal(result.status, 0, output(result));
  assert.notEqual(given.head(), before);
}

test('a staged file with a line over 120 is refused, naming the file and npx rumdl fmt', (testContext) => {
  const given = repository(testContext);
  given.stage('notes.md', TOO_LONG);
  const before = given.head();

  const refused = given.commit();

  assertRefused(refused, given, before);
  assert.match(output(refused), /^notes\.md:1:\d+: \[MD013\]/m);
  assert.match(output(refused), /npx rumdl fmt/);
  assert.equal(readFileSync(join(given.project, 'notes.md'), 'utf-8'), TOO_LONG);
});

test('a staged file whose name begins with a hyphen is judged, clean or not', (testContext) => {
  const given = repository(testContext);
  given.stage('./-notes.md', 'A short line.\n');
  const before = given.head();
  assertMade(given.commit(), given, before);

  given.stage('./-long.md', TOO_LONG);
  const after = given.head();
  const refused = given.commit();
  assertRefused(refused, given, after);
  assert.match(output(refused), /^-long\.md:1:\d+: \[MD013\]/m);
});

test('the link command of CONTRIBUTING.md makes a hook in a hooks directory outside the repository', (testContext) => {
  const given = repository(testContext);
  const hooks = join(given.base, 'elsewhere', 'deeper', 'hooks');
  mkdirSync(hooks, { recursive: true });
  assert.ok(readFileSync(join(root, 'CONTRIBUTING.md'), 'utf-8').includes(`\n${LINK_COMMAND}\n`));
  given.ok('config', 'core.hooksPath', hooks);
  execFileSync('sh', ['-c', LINK_COMMAND], { cwd: given.project, env: environment(given.base) });
  given.stage('notes.md', TOO_LONG);
  const before = given.head();

  assertRefused(given.commit(), given, before);
});

test('two such files are both named, one of them with a space in its path', (testContext) => {
  const given = repository(testContext);
  given.stage('one.md', TOO_LONG);
  given.stage('some docs/two words.md', TOO_LONG);
  const before = given.head();

  const refused = given.commit();

  assertRefused(refused, given, before);
  assert.match(output(refused), /^one\.md:1:/m);
  assert.match(output(refused), /^some docs\/two words\.md:1:/m);
});

test('a wrapped file and a file of another kind go through', (testContext) => {
  const given = repository(testContext);
  given.stage('notes.md', 'A short line.\n');
  given.stage('data.txt', TOO_LONG);
  const before = given.head();

  assertMade(given.commit(), given, before);
});

test('the index is judged and not the work tree, both ways round', (testContext) => {
  const given = repository(testContext);
  given.stage('notes.md', 'A short line.\n');
  write(given.project, 'notes.md', TOO_LONG);
  const before = given.head();
  assertMade(given.commit(), given, before);

  given.stage('notes.md', TOO_LONG);
  write(given.project, 'notes.md', 'Another short line.\n');
  const after = given.head();
  assertRefused(given.commit(), given, after);
});

test('git commit -- <path> judges that path, and not another staged file', (testContext) => {
  const given = repository(testContext);
  given.stage('long.md', TOO_LONG);
  given.stage('short.md', 'A short line.\n');
  const before = given.head();

  assertMade(given.commit({}, '--', 'short.md'), given, before);
  const after = given.head();
  assertRefused(given.commit({}, '--', 'long.md'), given, after);
});

function logIn({ base, project }) {
  const args = ['log', '0010', '--author', 'Ada', '--text', WORDS.join(' '), '--message', 'Log'];
  return spawnSync(process.execPath, [agentrite, ...args], { cwd: project, encoding: 'utf-8', env: environment(base) });
}

test('log --message commits a long entry through the hook', (testContext) => {
  const given = repository(testContext);
  const before = given.head();

  assertMade(logIn(given), given, before);
});

test('log --message is refused on a record with an overlong line, which leaves record and index', (testContext) => {
  const given = repository(testContext, { entry: `- 2026-10-23T10:00:00Z [human] ${WORDS.join(' ')}` });
  const before = given.head();
  const record = readFileSync(join(given.project, RECORD_PATH), 'utf-8');

  const refused = logIn(given);

  assert.notEqual(refused.status, 0, output(refused));
  assert.match(output(refused), /MD013/);
  assert.equal(given.head(), before);
  assert.equal(readFileSync(join(given.project, RECORD_PATH), 'utf-8'), record);
  assert.equal(given.ok('status', '--porcelain'), '');
});

test('a commit with no Markdown goes through, with rumdl and without', (testContext) => {
  const given = repository(testContext);
  given.stage('data.txt', TOO_LONG);
  const before = given.head();
  assertMade(given.commit(), given, before);

  rmSync(join(given.project, 'node_modules', 'rumdl'));
  given.stage('more.txt', TOO_LONG);
  const after = given.head();
  assertMade(given.commit(), given, after);
});

test('a commit of Markdown is refused with what to do when rumdl is not installed', (testContext) => {
  const given = repository(testContext);
  rmSync(join(given.project, 'node_modules', 'rumdl'));
  given.stage('notes.md', 'A short line.\n');
  const before = given.head();

  const refused = given.commit();

  assertRefused(refused, given, before);
  assert.match(refused.stderr, /^pre-commit: rumdl is not at /m);
  assert.match(refused.stderr, /npm ci/);
});

test('a commit of Markdown is refused with what rumdl said when rumdl cannot run', (testContext) => {
  const given = repository(testContext);
  const script = join(given.project, 'node_modules', 'rumdl', 'bin', 'rumdl');
  rmSync(join(given.project, 'node_modules', 'rumdl'));
  mkdirSync(dirname(script), { recursive: true });
  writeFileSync(script, "process.stderr.write('no binary for this platform\\n');\nprocess.exit(1);\n");
  given.stage('notes.md', 'A short line.\n');
  const before = given.head();

  const refused = given.commit();

  assertRefused(refused, given, before);
  assert.match(refused.stderr, /no binary for this platform/);
  assert.match(refused.stderr, /^pre-commit: notes\.md could not be judged/m);
  assert.doesNotMatch(output(refused), /rumdl fmt/);
});

test('a commit of Markdown is refused with what to do when node is not on the PATH', (testContext) => {
  const given = repository(testContext);
  given.stage('notes.md', 'A short line.\n');
  const before = given.head();
  const bin = join(given.base, 'bin');
  mkdirSync(bin);
  for (const program of ['git', 'bash']) {
    const path = execFileSync('sh', ['-c', `command -v ${program}`], { encoding: 'utf-8' }).trim();
    symlinkSync(path, join(bin, program));
  }

  const refused = given.commit({ PATH: bin });

  assertRefused(refused, given, before);
  assert.match(refused.stderr, /^pre-commit: node is not on the PATH that git gives the hook/m);
  assert.match(refused.stderr, /Make node reachable from git/);
});

test('the hook writes no file and no cache, for a commit made in a subdirectory too', (testContext) => {
  const given = repository(testContext);
  given.stage('docs/notes.md', TOO_LONG);

  const refused = spawnSync('git', ['commit', '--quiet', '--message', 'Change'], {
    cwd: join(given.project, 'docs'),
    encoding: 'utf-8',
    env: environment(given.base),
  });

  assert.equal(refused.status, 1, output(refused));
  assert.match(output(refused), /^docs\/notes\.md:1:/m);
  assert.equal(existsSync(join(given.project, '.rumdl_cache')), false);
  assert.equal(given.ok('status', '--porcelain'), 'A  docs/notes.md\n');
});
