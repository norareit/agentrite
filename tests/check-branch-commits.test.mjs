// The checker of the commits a branch would take, which the reference-transaction hook runs: its refusal for the lines
// it reads, in a repository of the test.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { delimiter, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { temporaryDirectory } from './temporary-directory.mjs';

const checker = fileURLToPath(new URL('../container/check-branch-commits.mjs', import.meta.url));

// The text of R6, with the branch put in.
const closingText = (branch) =>
  'The standards forbid the trailers Co-Authored-By and Claude-Session, even when a harness asks for them, so\n' +
  `${branch} was not moved. Make these commits again without those lines, a commit just made by running its command\n` +
  'again without them. Do not skip this check, as with --no-verify: the standards forbid that too.';

const heading = (branch) => `${branch} would take commits whose messages hold a trailer the standards forbid:`;

// A repository whose commits are made by `commit-tree`, which runs no hook, and the checker run in it with lines on
// standard input.
function repository(testContext) {
  const root = temporaryDirectory(testContext, 'check-branch-commits-');
  const env = {
    HOME: root,
    PATH: process.env.PATH,
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_AUTHOR_NAME: 'Tester',
    GIT_AUTHOR_EMAIL: 'tester@example.com',
    GIT_COMMITTER_NAME: 'Tester',
    GIT_COMMITTER_EMAIL: 'tester@example.com',
  };
  const git = (args, input) => execFileSync('git', args, { cwd: root, encoding: 'utf-8', env, input }).trim();
  git(['init', '--quiet', '--initial-branch', 'main']);
  const tree = git(['mktree'], '');
  const commit = (message) => git(['commit-tree', tree], message);
  const short = (id) => git(['rev-parse', '--short', id]);
  const check = (input, args = []) =>
    spawnSync(process.execPath, [checker, ...args], { cwd: root, encoding: 'utf-8', env, input });
  return { root, env, commit, short, check };
}

// Unit 0186, R4
test('a commit without a forbidden trailer gives no output and status 0', (testContext) => {
  const { commit, check } = repository(testContext);

  const result = check(`main ${commit('Add one\n\nThe body.\n')}\n`);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout + result.stderr, '');
});

// Unit 0186, R4, R6
for (const trailer of ['Co-authored-by: Junie <junie@jetbrains.com>', 'Claude-Session: https://example.com/a']) {
  test(`a commit with ${trailer.split(':')[0]} is refused, named with its line`, (testContext) => {
    const { commit, short, check } = repository(testContext);
    const id = commit(`Add one\n\nThe body.\n\n${trailer}\n`);

    const result = check(`main ${id}\n`);

    assert.equal(result.status, 1);
    assert.equal(result.stdout, 'check-branch-commits: refused\n');
    assert.equal(
      result.stderr,
      `${heading('main')}\n  ${short(id)} Add one\n    line 5: ${trailer}\n${closingText('main')}\n`,
    );
  });
}

// Unit 0186, R4
test('a line that begins with # is not taken for a trailer', (testContext) => {
  const { commit, check } = repository(testContext);

  const result = check(`main ${commit('Add one\n\n# Co-authored-by: someone\n')}\n`);

  assert.equal(result.status, 0, result.stderr);
});

// Unit 0186, R6
test('the offending commits of a branch come under one block, in the order they are read', (testContext) => {
  const { commit, short, check } = repository(testContext);
  const first = commit('Add one\n\nCo-authored-by: A\n');
  const clean = commit('Add two\n');
  const second = commit('Add three\n\nCo-authored-by: B\nClaude-Session: c\n');

  const result = check(`main ${first}\nmain ${clean}\nmain ${second}\n`);

  assert.equal(result.status, 1);
  assert.equal(result.stdout, 'check-branch-commits: refused\n');
  assert.equal(
    result.stderr,
    `${heading('main')}\n  ${short(first)} Add one\n    line 3: Co-authored-by: A\n` +
      `  ${short(second)} Add three\n    line 3: Co-authored-by: B\n    line 4: Claude-Session: c\n` +
      `${closingText('main')}\n`,
  );
});

// Unit 0186, R6
test('two branches give two blocks, each with its own closing text', (testContext) => {
  const { commit, short, check } = repository(testContext);
  const id = commit('Add one\n\nCo-authored-by: A\n');
  const block = (branch) =>
    `${heading(branch)}\n  ${short(id)} Add one\n    line 3: Co-authored-by: A\n${closingText(branch)}\n`;

  const result = check(`main ${id}\nfeature/x ${id}\n`);

  assert.equal(result.status, 1);
  assert.equal(result.stdout, 'check-branch-commits: refused\n');
  assert.equal(result.stderr, block('main') + block('feature/x'));
});

test('a commit git cannot read is named, with status 1', (testContext) => {
  const { check } = repository(testContext);
  const missing = '1'.repeat(40);

  const result = check(`main ${missing}\n`);

  assert.equal(result.status, 1);
  assert.match(result.stderr, new RegExp(`^check-branch-commits: cannot read the commit ${missing}: `, 'm'));
});

test('an argument is refused with the usage and status 2', (testContext) => {
  const { check } = repository(testContext);

  const result = check('', ['main']);

  assert.equal(result.status, 2);
  assert.match(result.stderr, /^usage: node .*check-branch-commits\.mjs/m);
});

// Unit 0186, R4: the input is checked where it enters.
for (const [what, record] of [
  ['a third field', (commit) => `main ${commit} more`],
  ['no commit', () => 'main'],
  ['a tab in the branch', (commit) => `to\tpic ${commit}`],
  ['nothing on it', () => ''],
  // Names git takes for no branch.
  ...['topic//review', 'main..topic', 'topic.lock', '.topic', 'topic@{0}'].map((branch) => [
    `the branch ${branch}`,
    (commit) => `${branch} ${commit}`,
  ]),
  ['a commit that is no object id', () => 'main HEAD'],
]) {
  test(`a line with ${what} is refused, named with its number on standard input`, (testContext) => {
    const { commit, check } = repository(testContext);
    const id = commit('Add one\n');
    const line = record(id);

    const result = check(`main ${id}\n${line}\n`);

    assert.equal(result.status, 1);
    assert.equal(result.stderr, `check-branch-commits: line 2 of standard input is not <branch> <commit>: ${line}\n`);
  });
}

// Unit 0186: a change of many commits starts git once for the name of their branch.
test('git is asked about each branch name once', (testContext) => {
  const { commit, check, root, env } = repository(testContext);
  const calls = join(root, 'calls');
  const real = execFileSync('sh', ['-c', 'command -v git'], { encoding: 'utf-8', env }).trim();
  writeFileSync(join(root, 'git'), `#!/bin/sh\necho "$1" >> '${calls}'\nexec '${real}' "$@"\n`, { mode: 0o755 });
  const lines = ['main', 'topic', 'main', 'topic'].map((branch) => `${branch} ${commit(`Add ${branch}\n`)}\n`);
  env.PATH = `${root}${delimiter}${env.PATH}`;

  const result = check(lines.join(''));

  assert.equal(result.status, 0, result.stderr);
  const asked = readFileSync(calls, 'utf-8').split('\n').filter((called) => called === 'check-ref-format');
  assert.equal(asked.length, 2);
});

// Unit 0186, R4: the hook writes no line where it has no commit, and then starts no checker.
test('one empty line is refused, and no input at all is taken', (testContext) => {
  const { check } = repository(testContext);

  assert.equal(check('').status, 0);
  const result = check('\n');

  assert.equal(result.status, 1);
  assert.equal(result.stderr, 'check-branch-commits: line 1 of standard input is not <branch> <commit>: \n');
});
