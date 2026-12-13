import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  mkdirSync,
  readFileSync,
  statSync,
  symlinkSync,
  unlinkSync,
  utimesSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import {
  CHECK_CLOSING,
  indexEntry,
  parseWrapArgs,
  WRAP_FORM,
  wouldChangeLines,
} from '../scripts/agentrite-wrap-command.mjs';
import { withoutGitEnvironmentConfiguration } from './git-environment.mjs';
import { temporaryDirectory } from './temporary-directory.mjs';

const agentrite = join(import.meta.dirname, '..', 'scripts', 'agentrite.mjs');
const FORM_LINES = `${WRAP_FORM}\n`;
// Fourteen words of ten characters: eleven fit in 120 characters, and all of them on one line need 153.
const WORDS = Array.from({ length: 14 }, (_, index) => `word${String(index).padStart(6, '0')}`);
const LONG = `${WORDS.join(' ')}\n`;
const WRAPPED = `${WORDS.slice(0, 11).join(' ')}\n${WORDS.slice(11).join(' ')}\n`;

test('the arguments are the files, once each, ending in .md, and --check once', () => {
  assert.deepEqual(parseWrapArgs([]), { check: false, files: [] });
  assert.deepEqual(parseWrapArgs(['a.md', '--check', 'b.md']), { check: true, files: ['a.md', 'b.md'] });
  for (const args of [['--width'], ['--check', '--check'], ['a.md', 'a.md'], ['a.txt'], ['--'], ['-x.md']]) {
    assert.throws(() => parseWrapArgs(args), { message: WRAP_FORM }, args.join(' '));
  }
});

test('the lines of --check are one per file and the closing line, and none for no file', () => {
  assert.deepEqual(wouldChangeLines([]), []);
  assert.deepEqual(wouldChangeLines(['a.md', 'b/c.md']), ['would change a.md', 'would change b/c.md', CHECK_CLOSING]);
  assert.match(CHECK_CLOSING, /npx agentrite wrap/);
});

test('the index entry is read for the path of stage 0', () => {
  const object = 'a'.repeat(40);
  const output = `100644 ${object} 0\ta.md\0` + `120000 ${'b'.repeat(40)} 0\tb.md\0`;
  assert.deepEqual(indexEntry(output, 'a.md'), { mode: '100644', object });
  assert.equal(indexEntry(output, 'b.md')?.mode, '120000');
  assert.equal(indexEntry(output, 'c.md'), undefined);
  assert.equal(indexEntry(`100644 ${object} 2\ta.md\0`, 'a.md'), undefined);
});

// A git repository with the files given, none of them staged, and an agentrite.json with wrapWidth of 120 unless
// `files` names one of its own. `run` runs the command in a directory of it.
function repository(testContext, files = {}) {
  const root = temporaryDirectory(testContext, 'agentrite-wrap-');
  const home = join(root, '.home');
  mkdirSync(home);
  const env = { ...withoutGitEnvironmentConfiguration(process.env), HOME: home, GIT_CONFIG_NOSYSTEM: '1' };
  const git = (...args) => {
    const result = spawnSync('git', args, { cwd: join(root, 'work'), encoding: 'utf-8', env });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout;
  };
  mkdirSync(join(root, 'work'));
  git('init', '--quiet');
  const write = (path, text) => {
    mkdirSync(join(root, 'work', path, '..'), { recursive: true });
    writeFileSync(join(root, 'work', path), text);
  };
  const read = (path) => readFileSync(join(root, 'work', path), 'utf-8');
  if (!Object.hasOwn(files, 'agentrite.json')) write('agentrite.json', '{"wrapWidth": 120}\n');
  for (const [path, text] of Object.entries(files)) write(path, text);
  const run = (directory, ...args) =>
    spawnSync(process.execPath, [agentrite, 'wrap', ...args], {
      cwd: join(root, 'work', directory),
      encoding: 'utf-8',
      env,
    });
  return { root, directory: join(root, 'work'), git, write, read, run };
}

test('a file named is wrapped in place and printed, and the exit status is 0', (testContext) => {
  const { run, read } = repository(testContext, { 'a.md': LONG });
  const result = run('.', 'a.md');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, 'wrapped a.md\n');
  assert.equal(read('a.md'), WRAPPED);
});

test('a file with short lines is not joined and a file whose lines fit is left as it is', (testContext) => {
  const short = 'one\ntwo\nthree\n';
  const { run, read } = repository(testContext, { 'a.md': short, 'b.md': `${short}\n${LONG}` });
  const result = run('.', 'a.md', 'b.md');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, 'wrapped b.md\n');
  assert.equal(read('a.md'), short);
  assert.equal(read('b.md'), `${short}\n${WRAPPED}`);
});

test('a file that is already as it would be written is not written, and nothing is printed', (testContext) => {
  const { run, directory } = repository(testContext, { 'a.md': WRAPPED });
  const longAgo = new Date('2020-01-01T00:00:00Z');
  utimesSync(join(directory, 'a.md'), longAgo, longAgo);
  const result = run('.', 'a.md');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, '');
  assert.equal(statSync(join(directory, 'a.md')).mtimeMs, longAgo.getTime());
});

test('the staged .md files are wrapped from the top, from a subdirectory, and nothing is staged', (testContext) => {
  const { run, read, git, directory } = repository(testContext, {
    'a.md': LONG,
    'docs/b.md': LONG,
    'c.txt': LONG,
    'gone.md': LONG,
    'unstaged.md': LONG,
  });
  git('add', 'a.md', 'docs/b.md', 'c.txt', 'gone.md');
  unlinkSync(join(directory, 'gone.md'));
  const result = run('docs');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, 'wrapped a.md\nwrapped docs/b.md\n');
  assert.equal(read('a.md'), WRAPPED);
  assert.equal(read('docs/b.md'), WRAPPED);
  assert.equal(read('c.txt'), LONG);
  assert.equal(read('unstaged.md'), LONG);
  assert.equal(git('diff', '--cached', '--name-only', '--', 'a.md'), 'a.md\n');
  assert.equal(git('diff', '--name-only', '--', 'a.md'), 'a.md\n');
});

test('--check prints what would change and the closing line with 1, and nothing with 0', (testContext) => {
  const { run, read, git } = repository(testContext, { 'a.md': LONG, 'b.md': WRAPPED });
  git('add', 'a.md', 'b.md');
  const refused = run('.', '--check');
  assert.equal(refused.status, 1);
  assert.equal(refused.stdout, `would change a.md\n${CHECK_CLOSING}\n`);
  assert.equal(read('a.md'), LONG);
  const allowed = run('.', '--check', 'b.md');
  assert.equal(allowed.status, 0);
  assert.equal(allowed.stdout, '');
});

test('--check with no file judges the index, and without it the work tree is wrapped', (testContext) => {
  const { run, read, git, write } = repository(testContext, { 'a.md': WRAPPED, 'b.md': LONG });
  git('add', 'a.md', 'b.md');
  write('a.md', LONG);
  write('b.md', WRAPPED);
  const result = run('.', '--check');
  assert.equal(result.status, 1);
  assert.equal(result.stdout, `would change b.md\n${CHECK_CLOSING}\n`);
  assert.equal(run('.').stdout, 'wrapped a.md\n');
  assert.equal(read('a.md'), WRAPPED);
});

test('a file named that is not .md, an unknown option and a repeated file end with 2 and the form', (testContext) => {
  const { run } = repository(testContext, { 'a.txt': LONG });
  for (const args of [['a.txt'], ['--width'], ['--check', '--check'], ['a.md', 'a.md']]) {
    const result = run('.', ...args);
    assert.equal(result.status, 2, args.join(' '));
    assert.equal(result.stderr, FORM_LINES);
    assert.equal(result.stdout, '');
  }
});

test('a symbolic link, named or staged, or under a linked directory, ends with 1 and writes nothing', (testContext) => {
  const { run, read, directory, git } = repository(testContext, { 'real.md': LONG, 'z.md': LONG });
  symlinkSync('real.md', join(directory, 'link.md'));
  mkdirSync(join(directory, 'dir'));
  writeFileSync(join(directory, 'dir', 'inner.md'), LONG);
  symlinkSync('dir', join(directory, 'linked'));

  for (const args of [['link.md', 'z.md'], ['linked/inner.md']]) {
    const result = run('.', ...args);
    assert.equal(result.status, 1, args.join(' '));
    assert.match(result.stderr, /symbolic link/);
    assert.match(result.stderr, new RegExp(args[0].replace('.', '\\.')));
    assert.equal(result.stdout, '');
  }
  assert.equal(read('real.md'), LONG);
  assert.equal(read('z.md'), LONG);

  git('add', 'z.md', 'link.md');
  for (const args of [[], ['--check']]) {
    const result = run('.', ...args);
    assert.equal(result.status, 1, args.join(' '));
    assert.match(result.stderr, /link\.md: is a symbolic link/);
  }
  assert.equal(read('z.md'), LONG);
});

test('a file named that is missing ends with 1, naming it, before any other is written', (testContext) => {
  const { run, read } = repository(testContext, { 'a.md': LONG });
  for (const args of [['a.md', 'missing.md'], ['--check', 'missing.md']]) {
    const result = run('.', ...args);
    assert.equal(result.status, 1, args.join(' '));
    assert.match(result.stderr, /missing\.md: cannot be read: no such file/);
  }
  assert.equal(read('a.md'), LONG);
});

test('an absolute path and a path out of the directory are refused under a symbolic link', (testContext) => {
  const { run, directory, write } = repository(testContext, { 'real/a.md': LONG });
  symlinkSync('real', join(directory, 'linked'));
  mkdirSync(join(directory, 'sub'));
  write('sub/agentrite.json', '{"wrapWidth": 120}\n');
  for (const args of [[join(directory, 'linked', 'a.md')], ['../linked/a.md']]) {
    const result = run(args[0].startsWith('/') ? '.' : 'sub', ...args);
    assert.equal(result.status, 1, args.join(' '));
    assert.match(result.stderr, /symbolic link/);
  }
  assert.equal(readFileSync(join(directory, 'real', 'a.md'), 'utf-8'), LONG);
});

test('a file that cannot be read ends with 1 before any other is written', (testContext) => {
  const { run, read, directory } = repository(testContext, { 'a.md': LONG });
  mkdirSync(join(directory, 'folder.md'));
  const result = run('.', 'a.md', 'folder.md');
  assert.equal(result.status, 1);
  assert.match(result.stderr, /folder\.md: cannot be read/);
  assert.equal(read('a.md'), LONG);
});

test('with no file named, outside a git repository, the command ends with 1 and what git said', (testContext) => {
  const directory = temporaryDirectory(testContext, 'agentrite-wrap-outside-');
  const result = spawnSync(process.execPath, [agentrite, 'wrap'], {
    cwd: directory,
    encoding: 'utf-8',
    env: { ...withoutGitEnvironmentConfiguration(process.env), GIT_CEILING_DIRECTORIES: join(directory, '..') },
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /^agentrite: .*not a git repository/);
  writeFileSync(join(directory, 'agentrite.json'), '{"wrapWidth": 120}\n');
  writeFileSync(join(directory, 'a.md'), LONG);
  const named = spawnSync(process.execPath, [agentrite, 'wrap', 'a.md'], { cwd: directory, encoding: 'utf-8' });
  assert.equal(named.status, 0, named.stderr);
  assert.equal(readFileSync(join(directory, 'a.md'), 'utf-8'), WRAPPED);
});

test('the width is wrapWidth, from the directory when files are named and from the top when not', (testContext) => {
  const { run, read, write, git } = repository(testContext, { 'a.md': LONG, 'sub/b.md': LONG });
  assert.equal(run('.', 'a.md').stdout, 'wrapped a.md\n');
  assert.equal(read('a.md'), WRAPPED);

  write('a.md', LONG);
  write('agentrite.json', '{"wrapWidth": 400}\n');
  assert.equal(run('.', 'a.md').stdout, '');
  write('sub/agentrite.json', '{"wrapWidth": 100}\n');
  assert.equal(run('sub', '../a.md').stdout, 'wrapped ../a.md\n');

  write('a.md', LONG);
  git('add', 'sub/b.md', 'a.md');
  assert.equal(run('sub').stdout, '');
  write('agentrite.json', '{"wrapWidth": 100}\n');
  assert.equal(run('sub').stdout, 'wrapped a.md\nwrapped sub/b.md\n');
});

test('a bad wrapWidth and a file that is not JSON end with 1, naming the file and the key', (testContext) => {
  const { run, write } = repository(testContext, { 'a.md': LONG });
  write('agentrite.json', '{"wrapWidth": 99}\n');
  const bad = run('.', 'a.md');
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /agentrite\.json: wrapWidth is 99/);
  write('agentrite.json', 'not json');
  const notJson = run('.', 'a.md');
  assert.equal(notJson.status, 1);
  assert.match(notJson.stderr, /agentrite\.json is not JSON/);
});

test('with no agentrite.json, wrap refuses with files named and with none, and writes nothing', (testContext) => {
  const { run, read, directory } = repository(testContext, { 'a.md': LONG });
  unlinkSync(join(directory, 'agentrite.json'));
  const message = 'agentrite: the project has no agentrite.json. Run: npx agentrite config, which writes one\n';

  const named = run('.', 'a.md');
  assert.equal(named.status, 1);
  assert.equal(named.stdout, '');
  assert.equal(named.stderr, message);
  assert.equal(read('a.md'), LONG);

  const noFiles = run('.');
  assert.equal(noFiles.status, 1);
  assert.equal(noFiles.stdout, '');
  assert.equal(noFiles.stderr, message);
});

test('an agentrite.json that lacks wrapWidth is refused, with the line to add, and writes nothing', (testContext) => {
  const { run, write, read } = repository(testContext, { 'a.md': LONG });
  write('agentrite.json', '{}\n');
  const message = /agentrite\.json: wrapWidth is missing\. .*Add the line "wrapWidth": 120\n/s;

  const named = run('.', 'a.md');
  assert.equal(named.status, 1);
  assert.equal(named.stdout, '');
  assert.match(named.stderr, message);
  assert.equal(read('a.md'), LONG);

  const noFiles = run('.');
  assert.equal(noFiles.status, 1);
  assert.equal(noFiles.stdout, '');
  assert.match(noFiles.stderr, message);
});
