// The pre-commit hook end to end on the host: a git repository set up by `init`, and `git commit` in it.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, cpSync, mkdirSync, readFileSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { delimiter, dirname, join } from 'node:path';
import { test } from 'node:test';
import { withoutGitEnvironmentConfiguration } from './git-environment.mjs';
import { copySharedModules, installKit } from './installed-kit.mjs';
import { temporaryDirectory } from './temporary-directory.mjs';

const kit = join(import.meta.dirname, '..');
const agentrite = join(kit, 'scripts', 'agentrite.mjs');
const COMMAND = 'node_modules/agentrite/scripts/agentrite.mjs';
const CHECKER = 'node_modules/agentrite/container/check-commit-message.mjs';

// A repository set up by `init`, with the kit installed as a project installs it, scripts included, and a first commit
// that skips the hooks, since the files `init` writes are not what this test is about.
function repository(testContext) {
  const base = temporaryDirectory(testContext, 'pre-commit-hook-');
  const root = join(base, 'project');
  mkdirSync(root);
  writeFileSync(join(root, 'package.json'), '{\n  "name": "my-app"\n}\n');
  writeFileSync(join(root, '.gitignore'), 'node_modules\n');
  installKit(root);
  cpSync(join(kit, 'scripts'), join(root, 'node_modules', 'agentrite', 'scripts'), { recursive: true });
  // The commit-msg hook that `init` writes beside the pre-commit one runs the checker.
  mkdirSync(join(root, dirname(CHECKER)), { recursive: true });
  copyFileSync(join(kit, 'container', 'check-commit-message.mjs'), join(root, CHECKER));
  copySharedModules(join(root, 'node_modules', 'agentrite'));
  const home = join(base, 'home');
  mkdirSync(home);
  writeFileSync(join(home, '.gitconfig'), '[user]\n\tname = Tester\n\temail = tester@example.com\n');
  const env = { HOME: home, PATH: process.env.PATH, GIT_CONFIG_NOSYSTEM: '1' };
  const git = (args, extra = {}) => spawnSync('git', args, { cwd: root, encoding: 'utf-8', env: { ...env, ...extra } });
  const ok = (args) => {
    const result = git(args);
    assert.equal(result.status, 0, result.stderr);
    return result.stdout.trim();
  };
  ok(['init', '--quiet', '--initial-branch', 'main']);
  const initialized = spawnSync(process.execPath, [agentrite, 'init', '--no-sandbox', 'claude'], {
    cwd: root,
    encoding: 'utf-8',
    env: withoutGitEnvironmentConfiguration(process.env),
  });
  assert.equal(initialized.status, 0, initialized.stderr);
  assert.match(initialized.stdout, /^wrote \.git\/hooks\/pre-commit$/m);
  // The reference-transaction hook that init writes beside it has its own test, and needs its checker in the project.
  rmSync(join(root, '.git', 'hooks', 'reference-transaction'));
  ok(['add', '.']);
  ok(['commit', '--quiet', '--no-verify', '--message', 'Set up the project']);
  const head = () => ok(['rev-parse', 'HEAD']);
  const stage = (name, text) => {
    writeFileSync(join(root, name), text);
    ok(['add', name]);
  };
  const wrap = () =>
    spawnSync(process.execPath, [agentrite, 'wrap'], { cwd: root, encoding: 'utf-8', env: { ...env } });
  return { base, root, git, ok, head, stage, wrap };
}

// Thirty words that are 214 characters on one line, so more than the width of 120.
const WORDS = Array.from({ length: 30 }, (_, index) => `word${index}`);
const TOO_LONG = `${WORDS.join(' ')}\n`;

// R16
test('a commit of a Markdown file that wrap would change is refused with the output of the command', (testContext) => {
  const { git, head, stage } = repository(testContext);
  stage('notes.md', TOO_LONG);
  const before = head();

  const refused = git(['commit', '--quiet', '--message', 'Add notes']);

  assert.equal(refused.status, 1);
  assert.match(`${refused.stdout}${refused.stderr}`, /^would change notes\.md$/m);
  assert.match(`${refused.stdout}${refused.stderr}`, /Run npx agentrite wrap on these files, and stage them/);
  assert.equal(head(), before);
});

// R16
test('the same commit is made after npx agentrite wrap and git add', (testContext) => {
  const { git, ok, head, stage, wrap } = repository(testContext);
  stage('notes.md', TOO_LONG);
  const before = head();
  assert.equal(git(['commit', '--quiet', '--message', 'Add notes']).status, 1);

  const wrapped = wrap();
  assert.equal(wrapped.status, 0, wrapped.stderr);
  assert.equal(wrapped.stdout, 'wrapped notes.md\n');
  ok(['add', 'notes.md']);
  const made = git(['commit', '--quiet', '--message', 'Add notes']);

  assert.equal(made.status, 0, made.stderr);
  assert.notEqual(head(), before);
});

// Unit 0168
test('a commit is refused when agentrite.json lacks wrapWidth, with a file to wrap and with none', (testContext) => {
  const { git, head, root, stage } = repository(testContext);
  const settings = JSON.parse(readFileSync(join(root, 'agentrite.json'), 'utf-8'));
  delete settings.wrapWidth;
  stage('agentrite.json', `${JSON.stringify(settings, null, 2)}\n`);
  const before = head();

  const withoutFile = git(['commit', '--quiet', '--message', 'Remove wrapWidth']);
  assert.equal(withoutFile.status, 1);
  assert.match(`${withoutFile.stdout}${withoutFile.stderr}`, /wrapWidth is missing/);
  assert.match(`${withoutFile.stdout}${withoutFile.stderr}`, /Add the line "wrapWidth": 120/);

  stage('notes.md', TOO_LONG);
  const withFile = git(['commit', '--quiet', '--message', 'Remove wrapWidth and add notes']);
  assert.equal(withFile.status, 1);
  assert.match(`${withFile.stdout}${withFile.stderr}`, /wrapWidth is missing/);
  assert.equal(head(), before);
});

// Unit 0168
test('a commit is refused when the project has no agentrite.json, with a file to wrap and with none', (testContext) => {
  const { git, head, ok, root, stage } = repository(testContext);
  renameSync(join(root, 'agentrite.json'), join(root, 'agentrite.json.bak'));
  ok(['add', '--all']);
  const before = head();

  const withoutFile = git(['commit', '--quiet', '--message', 'Remove agentrite.json']);
  assert.equal(withoutFile.status, 1);
  assert.match(
    `${withoutFile.stdout}${withoutFile.stderr}`,
    /the project has no agentrite\.json\. Run: npx agentrite config, which writes one/,
  );

  stage('notes.md', TOO_LONG);
  const withFile = git(['commit', '--quiet', '--message', 'Remove agentrite.json and add notes']);
  assert.equal(withFile.status, 1);
  assert.match(
    `${withFile.stdout}${withFile.stderr}`,
    /the project has no agentrite\.json\. Run: npx agentrite config, which writes one/,
  );
  assert.equal(head(), before);
});

// R16
test('a commit of wrapped Markdown and of files of other kinds is made', (testContext) => {
  const { git, head, stage } = repository(testContext);
  const before = head();
  stage('notes.md', 'A short line.\n');
  stage('data.txt', TOO_LONG);

  const made = git(['commit', '--quiet', '--message', 'Add notes and data']);

  assert.equal(made.status, 0, made.stderr);
  assert.notEqual(head(), before);
});

// R16
test('a commit judges what is staged and not the work tree', (testContext) => {
  const { git, head, stage, root } = repository(testContext);
  stage('notes.md', 'A short line.\n');
  writeFileSync(join(root, 'notes.md'), TOO_LONG);
  const before = head();

  const made = git(['commit', '--quiet', '--message', 'Add notes']);

  assert.equal(made.status, 0, made.stderr);
  assert.notEqual(head(), before);
});

// R18
test('git commit --no-verify makes a commit that the hook would refuse', (testContext) => {
  const { git, head, stage } = repository(testContext);
  stage('notes.md', TOO_LONG);
  const before = head();

  const made = git(['commit', '--quiet', '--no-verify', '--message', 'Add notes']);

  assert.equal(made.status, 0, made.stderr);
  assert.notEqual(head(), before);
});

// R16
test('a commit is refused with the hook message when the kit is not under node_modules', (testContext) => {
  const { root, git, head, stage } = repository(testContext);
  stage('notes.md', 'A short line.\n');
  const before = head();
  renameSync(join(root, COMMAND), join(root, `${COMMAND}.away`));

  const refused = git(['commit', '--quiet', '--message', 'Add notes']);

  assert.equal(refused.status, 1);
  assert.match(refused.stderr, /^pre-commit: the kit's command is not at .+agentrite\.mjs\.$/m);
  assert.match(refused.stderr, /Install the project's dependencies in this work tree, as with npm ci/);
  assert.equal(head(), before);
});

// R16
test('a commit is refused with the hook message when node is not on the PATH git gives the hook', (testContext) => {
  const { base, git, head, stage } = repository(testContext);
  stage('notes.md', 'A short line.\n');
  const before = head();
  const bin = join(base, 'bin');
  mkdirSync(bin);
  const gitPath = execFileSync('sh', ['-c', 'command -v git'], { encoding: 'utf-8' }).trim();
  symlinkSync(gitPath, join(bin, 'git'));
  assert.ok(!process.env.PATH.split(delimiter).includes(bin));

  const refused = git(['commit', '--quiet', '--message', 'Add notes'], { PATH: bin });

  assert.equal(refused.status, 1);
  assert.match(refused.stderr, /^pre-commit: node is not on the PATH that git gives the hook/m);
  assert.match(refused.stderr, /Make node reachable from git/);
  assert.equal(head(), before);
});

// R16
test('the hook runs the command from the top of the work tree, for a commit made in a subdirectory', (testContext) => {
  const { root, head, ok } = repository(testContext);
  mkdirSync(join(root, 'docs'));
  writeFileSync(join(root, 'docs', 'notes.md'), TOO_LONG);
  ok(['add', 'docs/notes.md']);
  const before = head();

  const refused = spawnSync('git', ['commit', '--quiet', '--message', 'Add notes'], {
    cwd: join(root, 'docs'),
    encoding: 'utf-8',
    env: { HOME: join(root, '..', 'home'), PATH: process.env.PATH, GIT_CONFIG_NOSYSTEM: '1' },
  });

  assert.equal(refused.status, 1);
  assert.match(`${refused.stdout}${refused.stderr}`, /^would change docs\/notes\.md$/m);
  assert.equal(head(), before);
  assert.equal(readFileSync(join(root, 'docs', 'notes.md'), 'utf-8'), TOO_LONG);
});
