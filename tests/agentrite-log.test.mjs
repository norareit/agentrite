import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { installKit, kitSettingsText } from './installed-kit.mjs';
import {
  commitRecord,
  commitWrapWidth,
  environment,
  git,
  installHook,
  write,
} from './record-command.mjs';
import { temporaryDirectory } from './temporary-directory.mjs';
import {
  LOG_FORM,
  commitSubject,
  logEntry,
  logMessage,
  logRefusal,
  parseLogArgs,
} from '../scripts/agentrite-log.mjs';

const INSTANT = '2026-12-04T10:00:00Z';

test('parseLogArgs takes the unit and every option, each as `--name value` or `--name=value`', () => {
  const expected = { unit: '0127', author: 'Ada', role: 'reviewer', text: 'did it', message: 'Review' };
  assert.deepEqual(
    parseLogArgs(['0127', '--author', 'Ada', '--role', 'reviewer', '--text', 'did it', '--message', 'Review']),
    expected,
  );
  assert.deepEqual(
    parseLogArgs(['--author=Ada', '--role=reviewer', '--text=did it', '--message=Review', '0127']),
    expected,
  );
});

test('parseLogArgs takes --no-commit in place of --message, and no role', () => {
  assert.deepEqual(parseLogArgs(['0127', '--author', 'Ada', '--text', 'did it', '--no-commit']), {
    unit: '0127',
    author: 'Ada',
    role: undefined,
    text: 'did it',
    message: undefined,
  });
});

const GOOD = ['0127', '--author', 'Ada', '--text', 'did it', '--message', 'Log'];

for (const [name, args, line] of [
  ['no argument', [], 'no unit given'],
  ['no unit', GOOD.slice(1), 'no unit given'],
  ['a word after the unit', [...GOOD, 'more'], 'unexpected argument: more'],
  ['a --', [...GOOD, '--'], 'unexpected argument: --'],
  ['an option it does not take', [...GOOD, '--json'], 'unknown option: --json'],
  ['an option given twice', [...GOOD, '--text', 'again'], '--text was given twice'],
  ['no --author', ['0127', '--text', 'x', '--message', 'Log'], '--author is required, and gives who made the entry'],
  ['no --text', ['0127', '--author', 'Ada', '--message', 'Log'], '--text is required, and gives the text of the entry'],
  [
    'neither --message nor --no-commit',
    ['0127', '--author', 'Ada', '--text', 'x'],
    'one of --message and --no-commit is required',
  ],
  [
    'both --message and --no-commit',
    [...GOOD, '--no-commit'],
    '--message and --no-commit were both given, and the command takes one',
  ],
  ['an empty text', [...GOOD.slice(0, 3), '--text=', '--message', 'Log'], '--text takes a text, and none was given'],
  [
    'a line break',
    [...GOOD.slice(0, 3), '--text', 'a\nb', '--message', 'Log'],
    '--text holds a line break, and it is one line',
  ],
  [
    'a ] in the author',
    ['0127', '--author', 'A]da', '--text', 'x', '--message', 'Log'],
    '--author holds a ], and the entry puts it in square brackets',
  ],
]) {
  test(`parseLogArgs refuses ${name} with the line and the form`, () => {
    assert.throws(() => parseLogArgs(args), { message: `${line}\n${LOG_FORM}` });
  });
}

test('logEntry gives the instant, the author, the role, the variant and the text, each part given', () => {
  const entry = { author: 'Ada', role: 'reviewer', variant: 'opus', text: 'did it' };
  const full = `- ${INSTANT} [Ada] as the reviewer, on the variant \`opus\`, did it`;
  assert.deepEqual(logEntry(INSTANT, entry, 120), [full]);
  assert.deepEqual(logEntry(INSTANT, { ...entry, variant: null }, 120), [`- ${INSTANT} [Ada] as the reviewer, did it`]);
  const bare = { ...entry, role: undefined, variant: null };
  assert.deepEqual(logEntry(INSTANT, bare, 120), [`- ${INSTANT} [Ada] did it`]);
  const variantOnly = { ...entry, role: undefined };
  assert.deepEqual(logEntry(INSTANT, variantOnly, 120), [`- ${INSTANT} [Ada] on the variant \`opus\`, did it`]);
});

test('logEntry wraps the entry at the width it is given', () => {
  const entry = { author: 'Ada', role: undefined, variant: null, text: 'word '.repeat(60).trim() };
  for (const width of [100, 120]) {
    const lines = logEntry(INSTANT, entry, width);
    assert.ok(lines.length > 1);
    assert.ok(lines.every((line) => line.length <= width));
    assert.ok(lines.slice(1).every((line) => line.startsWith('  ')));
  }
  assert.notDeepEqual(logEntry(INSTANT, entry, 100), logEntry(INSTANT, entry, 120));
});

test('logRefusal refuses a frozen unit, naming its status and saying that an entry of one is an amendment', () => {
  for (const status of ['implemented', 'cancelled']) {
    assert.equal(
      logRefusal('0127-x', status),
      `the unit changes/0127-x/ is ${status}, and an entry of a frozen unit is an amendment, ` +
        'written by hand under ## Amendments',
    );
  }
  for (const status of ['draft', 'approved', 'in-progress']) assert.equal(logRefusal('0127-x', status), undefined);
});

test('logMessage is the prefix of the unit commits, a space and the subject', () => {
  assert.deepEqual(logMessage('feature', '0127-x', 'Review the unit'), { message: 'feature-0127 Review the unit' });
  assert.deepEqual(logMessage('bug', '0128-x', 'Review'), { message: 'bugfix-0128 Review' });
  assert.deepEqual(logMessage('task', '0129-x', 'Review'), { message: 'task-0129 Review' });
});

// What each refusal of a subject ends with, for the unit whose own prefix is `own`.
function refusalOf(opening, own) {
  return { refusal: `${opening} The command adds ${own} itself, so give the subject without a prefix` };
}

function otherPrefix(given, own) {
  return refusalOf(`--message opens with ${given}, which is not ${own}, the prefix of this unit.`, own);
}

test('logMessage removes the unit own prefix and the spaces after it, so that the message holds it once', () => {
  for (const subject of ['feature-0140 Record the decision', 'feature-0140   Record the decision']) {
    assert.deepEqual(logMessage('feature', '0140-x', subject), { message: 'feature-0140 Record the decision' });
  }
});

test('logMessage refuses the prefix of another number, or of the unit digits under another kind', () => {
  assert.deepEqual(
    logMessage('feature', '0140-x', 'feature-0139 Record'),
    otherPrefix('feature-0139', 'feature-0140'),
  );
  assert.deepEqual(logMessage('bug', '0140-x', 'feature-0140 Record'), otherPrefix('feature-0140', 'bugfix-0140'));
  assert.deepEqual(logMessage('feature', '0140-x', 'bugfix-0140 Record'), otherPrefix('bugfix-0140', 'feature-0140'));
});

test('logMessage refuses a subject that holds nothing after the unit own prefix', () => {
  for (const subject of ['feature-0140', 'feature-0140   ']) {
    assert.deepEqual(
      logMessage('feature', '0140-x', subject),
      refusalOf('--message holds nothing after feature-0140.', 'feature-0140'),
    );
  }
});

test('logMessage refuses a prefix that is left after the unit own prefix is removed', () => {
  for (const second of ['feature-0140', 'task-0139']) {
    assert.deepEqual(
      logMessage('feature', '0140-x', `feature-0140 ${second} Record`),
      refusalOf(`--message opens with feature-0140 and then ${second}.`, 'feature-0140'),
    );
  }
});

test('logMessage removes the unit own prefix with a colon or other marks, in any letter case', () => {
  for (const opening of [
    'feature-0140: ',
    'feature-0140:',
    'feature-0140:   ',
    'Feature-0140 ',
    'FEATURE-0140: ',
    'feature-0140- ',
    'feature-0140, ',
    'feature-0140:: ',
  ]) {
    assert.deepEqual(
      logMessage('feature', '0140-x', `${opening}Record the decision`),
      { message: 'feature-0140 Record the decision' },
      opening,
    );
  }
});

test('logMessage removes the colon alone when text follows it directly', () => {
  assert.deepEqual(logMessage('feature', '0140-x', 'feature-0140::Record'), { message: 'feature-0140 :Record' });
});

test('logMessage refuses another prefix with a mark or in another letter case, naming it without the marks', () => {
  for (const [subject, named] of [
    ['feature-0139: Record', 'feature-0139'],
    ['feature-0139:Record', 'feature-0139'],
    ['Feature-0139 Record', 'Feature-0139'],
    ['feature-0139, Record', 'feature-0139'],
    ['bugfix-0140: Record', 'bugfix-0140'],
  ]) {
    assert.deepEqual(logMessage('feature', '0140-x', subject), otherPrefix(named, 'feature-0140'), subject);
  }
  assert.deepEqual(logMessage('bug', '0140-x', 'feature-0140: Record'), otherPrefix('feature-0140', 'bugfix-0140'));
});

test('logMessage refuses a subject that holds nothing after the unit own prefix and its marks', () => {
  for (const subject of ['feature-0140:', 'feature-0140:   ', 'feature-0140::', 'feature-0140-', 'Feature-0140']) {
    assert.deepEqual(
      logMessage('feature', '0140-x', subject),
      refusalOf('--message holds nothing after feature-0140.', 'feature-0140'),
      subject,
    );
  }
});

test('logMessage refuses a second prefix with a mark or in another letter case', () => {
  for (const [subject, second] of [
    ['feature-0140 feature-0140: Record', 'feature-0140'],
    ['feature-0140: feature-0140 Record', 'feature-0140'],
    ['feature-0140:feature-0140:Record', 'feature-0140'],
    ['feature-0140: task-0139', 'task-0139'],
    ['feature-0140 Feature-0140 Record', 'Feature-0140'],
    ['feature-0140: task-0139, Record', 'task-0139'],
  ]) {
    assert.deepEqual(
      logMessage('feature', '0140-x', subject),
      refusalOf(`--message opens with feature-0140 and then ${second}.`, 'feature-0140'),
      subject,
    );
  }
});

test('logMessage leaves the blanks at the end to git, and refuses blanks alone after the own prefix', () => {
  assert.deepEqual(logMessage('feature', '0140-x', 'feature-0140 Record \t '), { message: 'feature-0140 Record \t ' });
  assert.deepEqual(
    logMessage('feature', '0140-x', 'feature-0140: \t'),
    refusalOf('--message holds nothing after feature-0140.', 'feature-0140'),
  );
});

test('logMessage takes a letter that only folds to one of a prefix as no letter of it', () => {
  assert.deepEqual(logMessage('task', '0001-x', 'ta\u017Fk-0001 Record'), {
    message: 'task-0001 ta\u017Fk-0001 Record',
  });
});

test('logMessage takes a subject as given when it does not open with a prefix', () => {
  for (const subject of [
    'Record the merge of feature-0140',
    'feature-0140-greet-by-name is merged',
    "feature-0140's spec is corrected",
    '[feature-0140] Record',
    'Record the decision',
  ]) {
    assert.deepEqual(logMessage('feature', '0140-x', subject), { message: `feature-0140 ${subject}` });
  }
});

test('commitSubject is the first line of the message of a raw commit, with the blanks at its end', () => {
  const headers = 'tree 1234\nauthor Ada <ada@example.com> 0 +0000\ngpgsig first\n \n last\n';
  assert.equal(commitSubject(`${headers}\nfeature-0010 Log \t \n\nA body\n`), 'feature-0010 Log \t ');
  assert.equal(commitSubject(`${headers}\nfeature-0010 Log`), 'feature-0010 Log');
});

// The command, in a git repository.

const script = join(import.meta.dirname, '..', 'scripts', 'agentrite.mjs');
const FEATURE = '0010-a-feature';
const RECORD_PATH = `changes/${FEATURE}/record.md`;
const INSTANT_FORM = /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z/;

function recordText(status = 'in-progress', log = ['- 2026-10-23T10:00:00Z [human] began']) {
  const front = `---\nkind: feature\nstatus: ${status}\ntimestamp: 2026-10-23T10:00:00Z\n---\n`;
  const entries = log.length === 0 ? '' : `${log.join('\n')}\n\n`;
  return `${front}\n# A unit\n\n## Log\n\n${entries}## Amendments\n`;
}

// A project made by `git init`, with an in-progress feature committed on the branch `feature-0010-a-feature`.
function fixture(testContext) {
  const base = temporaryDirectory(testContext, 'agentrite-log-');
  const project = join(base, 'project');
  mkdirSync(join(base, 'home'));
  writeFileSync(join(base, 'home', '.gitconfig'), '[user]\n\tname = Ada Lovelace\n\temail = ada@example.com\n');
  mkdirSync(project);
  git(base, project, 'init', '--quiet', '--initial-branch', `feature-${FEATURE}`);
  installKit(project);
  write(project, 'agentrite.json', kitSettingsText({ defaultBranch: 'master', harnesses: ['claude'], sandbox: false }));
  write(project, '.gitignore', 'node_modules\n');
  write(project, `changes/${FEATURE}/spec.md`, '# A feature\n');
  write(project, RECORD_PATH, recordText());
  write(project, 'tracked.txt', 'one\n');
  git(base, project, 'add', '-A');
  git(base, project, 'commit', '--quiet', '-m', 'Start');
  return { base, project };
}

function logIn(given, ...args) {
  return logWith(given, {}, ...args);
}

// `log` with `variables` added to the environment, whose HOME is the fixture's own.
function logWith({ base, project }, variables, ...args) {
  const env = { ...environment(base), ...variables };
  return spawnSync(process.execPath, [script, 'log', ...args], { cwd: project, encoding: 'utf-8', env });
}

const ENTRY_ARGS = ['0010', '--author', 'Ada', '--text', 'did the work'];

function workingRecord({ project }) {
  return readFileSync(join(project, RECORD_PATH), 'utf-8');
}

function entryPattern(phrase) {
  return new RegExp(`- ${INSTANT_FORM.source} \\[Ada\\] ${phrase}did the work\\n`);
}

test('log commits the entry with --message, alone, and prints one line', (context) => {
  const given = fixture(context);
  const { base, project } = given;
  const result = logIn(given, ...ENTRY_ARGS, '--message', 'Log the work');

  assert.equal(result.status, 0, result.stderr);
  const hash = git(base, project, 'rev-parse', '--short', 'HEAD').trim();
  const message = 'feature-0010 Log the work';
  assert.equal(result.stdout, `${RECORD_PATH}: logged on feature-${FEATURE}, in ${hash} ${message}\n`);
  assert.equal(git(base, project, 'log', '-1', '--format=%B').trim(), message);
  assert.equal(git(base, project, 'show', '--name-only', '--format=').trim(), RECORD_PATH);
  assert.equal(git(base, project, 'status', '--porcelain'), '');
  assert.match(workingRecord(given), entryPattern(''));
  assert.equal(workingRecord(given), git(base, project, 'show', `HEAD:${RECORD_PATH}`));
});

for (const [opening, subject] of [
  ['the unit own prefix', 'feature-0010 Log the work'],
  ['the unit own prefix and a colon', 'feature-0010: Log the work'],
  ['the unit own prefix and ends in a space and a tab', 'feature-0010: Log the work \t'],
]) {
  test(`log commits a subject that opens with ${opening} with the prefix once`, (context) => {
    const given = fixture(context);
    const { base, project } = given;
    const result = logIn(given, ...ENTRY_ARGS, '--message', subject);

    assert.equal(result.status, 0, result.stderr);
    const hash = git(base, project, 'rev-parse', '--short', 'HEAD').trim();
    const message = 'feature-0010 Log the work';
    assert.equal(result.stdout, `${RECORD_PATH}: logged on feature-${FEATURE}, in ${hash} ${message}\n`);
    assert.equal(git(base, project, 'log', '-1', '--format=format:%B'), `${message}\n`);
  });
}

test('log keeps the blanks a verbatim cleanup keeps, and its line of success gives them', (context) => {
  const given = fixture(context);
  const { base, project } = given;
  git(base, project, 'config', 'commit.cleanup', 'verbatim');
  const message = 'feature-0010 Log the work \t ';
  const result = logIn(given, ...ENTRY_ARGS, '--message', message);

  assert.equal(result.status, 0, result.stderr);
  const hash = git(base, project, 'rev-parse', '--short', 'HEAD').trim();
  assert.equal(result.stdout, `${RECORD_PATH}: logged on feature-${FEATURE}, in ${hash} ${message}\n`);
  assert.equal(git(base, project, 'log', '-1', '--format=format:%B').replace(/\n$/, ''), message);
});

// A `git` before the real one on the PATH, which commits again right after the hash of the entry's commit is read.
const INTERLOPING_GIT = `#!/bin/sh
PATH="$REAL_PATH"
git "$@" || exit
if [ "$*" = 'rev-parse --short HEAD' ] && [ "$(git log -1 --format=%s)" = 'feature-0010 Log the work' ]; then
  git commit --quiet --allow-empty -m 'Unrelated commit'
fi
`;

test(
  'log gives the subject of the commit whose hash it gives, also when another commit follows it',
  { skip: process.platform === 'win32' },
  (context) => {
    const given = fixture(context);
    const { base, project } = given;
    write(base, 'bin/git', INTERLOPING_GIT);
    chmodSync(join(base, 'bin', 'git'), 0o755);
    const variables = { PATH: `${join(base, 'bin')}:${process.env.PATH}`, REAL_PATH: process.env.PATH };
    const result = logWith(given, variables, ...ENTRY_ARGS, '--message', 'Log the work');

    assert.equal(result.status, 0, result.stderr);
    assert.equal(git(base, project, 'log', '-1', '--format=%s').trim(), 'Unrelated commit');
    const hash = git(base, project, 'rev-parse', '--short', 'HEAD~1').trim();
    const message = 'feature-0010 Log the work';
    assert.equal(result.stdout, `${RECORD_PATH}: logged on feature-${FEATURE}, in ${hash} ${message}\n`);
  },
);

test('log refuses a subject with another unit prefix with exit 2, and writes and commits nothing', (context) => {
  const given = fixture(context);
  const { base, project } = given;
  const state = () => ({
    head: git(base, project, 'rev-parse', 'HEAD'),
    status: git(base, project, 'status', '--porcelain'),
    staged: git(base, project, 'show', `:${RECORD_PATH}`),
    record: workingRecord(given),
  });
  const before = state();

  const result = logIn(given, ...ENTRY_ARGS, '--message', 'feature-0009 Log the work');

  assert.equal(result.status, 2, result.stderr);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, /feature-0009/);
  assert.match(result.stderr, /feature-0010/);
  assert.ok(result.stderr.includes(LOG_FORM), result.stderr);
  assert.deepEqual(state(), before);
});

test('log wraps the entry at the wrapWidth of the project', (context) => {
  const given = fixture(context);
  commitWrapWidth(given, 100);
  const text = 'word '.repeat(40).trim();

  const result = logIn(given, '0010', '--author', 'Ada', '--text', text, '--no-commit');

  assert.equal(result.status, 0, result.stderr);
  const lines = workingRecord(given).split('\n');
  const start = lines.findIndex((line) => line.includes('[Ada]'));
  assert.ok(lines[start + 1].startsWith('  word'), lines.join('\n'));
  for (const line of lines) assert.ok(line.length <= 100, line);
});

test('log writes its entry on one line with a wrapWidth of null', (context) => {
  const given = fixture(context);
  commitWrapWidth(given, null);
  const text = 'word '.repeat(40).trim();

  const result = logIn(given, '0010', '--author', 'Ada', '--text', text, '--message', 'Log');

  assert.equal(result.status, 0, result.stderr);
  const entry = workingRecord(given).split('\n').find((line) => line.includes('[Ada]'));
  assert.ok(entry.endsWith(`[Ada] ${text}`), entry);
});

test('log writes the role, and on a variant branch the variant, into the entry', (context) => {
  const given = fixture(context);
  const { base, project } = given;
  git(base, project, 'checkout', '--quiet', '-b', `feature-${FEATURE}--opus`);
  const result = logIn(given, ...ENTRY_ARGS, '--role', 'reviewer', '--message', 'Log');
  assert.equal(result.status, 0, result.stderr);
  assert.match(workingRecord(given), entryPattern('as the reviewer, on the variant `opus`, '));
});

test('log writes the first entry of an empty log', (context) => {
  const given = fixture(context);
  const { base, project } = given;
  write(project, RECORD_PATH, recordText('in-progress', []));
  git(base, project, 'commit', '--quiet', '-am', 'Empty log');
  const result = logIn(given, ...ENTRY_ARGS, '--message', 'Log');
  assert.equal(result.status, 0, result.stderr);
  const first = `## Log\\n\\n- ${INSTANT_FORM.source} \\[Ada\\] did the work\\n\\n## Amendments`;
  assert.match(workingRecord(given), new RegExp(first));
});

test('log with --no-commit writes the working tree alone and commits nothing', (context) => {
  const given = fixture(context);
  const { base, project } = given;
  const head = git(base, project, 'rev-parse', 'HEAD');
  const result = logIn(given, ...ENTRY_ARGS, '--no-commit');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, `${RECORD_PATH}: logged on feature-${FEATURE}, not committed\n`);
  assert.equal(git(base, project, 'rev-parse', 'HEAD'), head);
  assert.equal(git(base, project, 'diff', '--cached'), '');
  assert.match(workingRecord(given), entryPattern(''));
});

test('log keeps a staged change staged and out of the commit, and each version gains the entry', (context) => {
  const given = fixture(context);
  const { base, project } = given;
  const staged = recordText().replace('began', 'began, then staged');
  write(project, RECORD_PATH, staged);
  git(base, project, 'add', RECORD_PATH);
  write(project, 'other.txt', 'staged other\n');
  git(base, project, 'add', 'other.txt');

  const result = logIn(given, ...ENTRY_ARGS, '--message', 'Log');

  assert.equal(result.status, 0, result.stderr);
  const committed = git(base, project, 'show', `HEAD:${RECORD_PATH}`);
  assert.doesNotMatch(committed, /then staged/);
  assert.match(committed, entryPattern(''));
  const index = git(base, project, 'show', `:${RECORD_PATH}`);
  assert.match(index, /then staged/);
  assert.match(index, entryPattern(''));
  const stagedFiles = git(base, project, 'diff', '--cached', '--name-only').trim().split('\n').sort();
  assert.deepEqual(stagedFiles, [RECORD_PATH, 'other.txt']);
  assert.equal(workingRecord(given), index);
});

test('log with --message keeps a change that is only in the working tree there, and out of the commit', (context) => {
  const given = fixture(context);
  const { base, project } = given;
  write(project, RECORD_PATH, recordText().replace('began', 'began, then edited'));

  const result = logIn(given, ...ENTRY_ARGS, '--message', 'Log');

  assert.equal(result.status, 0, result.stderr);
  assert.doesNotMatch(git(base, project, 'show', `HEAD:${RECORD_PATH}`), /then edited/);
  assert.doesNotMatch(git(base, project, 'show', `:${RECORD_PATH}`), /then edited/);
  assert.match(workingRecord(given), /then edited/);
  assert.match(workingRecord(given), entryPattern(''));
  assert.equal(git(base, project, 'diff', '--cached'), '');
});

const REFUSALS = [
  ['an unknown unit', ['0099', '--author', 'Ada', '--text', 'x', '--message', 'Log'], () => {}, /holds no directory/],
  [
    'a role the project does not name',
    [...ENTRY_ARGS, '--role', 'tester', '--message', 'Log'],
    () => {},
    /--role was given tester, which is no role of roles in agentrite\.json/,
  ],
  [
    'a frozen unit',
    [...ENTRY_ARGS, '--message', 'Log'],
    (given) => commitRecord(given, FEATURE, (text) => text.replace('in-progress', 'implemented')),
    /is implemented, and an entry of a frozen unit is an amendment, written by hand under ## Amendments/,
  ],
  [
    'a record without ## Log',
    [...ENTRY_ARGS, '--message', 'Log'],
    (given) => commitRecord(given, FEATURE, (text) => text.replace('## Log', '## Notes')),
    /missing a ## Log heading/,
  ],
  [
    'a detached HEAD',
    [...ENTRY_ARGS, '--message', 'Log'],
    (given) => git(given.base, given.project, 'checkout', '--quiet', '--detach'),
    /no branch is checked out/,
  ],
  [
    'a record without ## Log in the commit',
    [...ENTRY_ARGS, '--message', 'Log'],
    (given) => {
      commitRecord(given, FEATURE, (text) => text.replace('## Log', '## Notes'));
      write(given.project, RECORD_PATH, recordText());
    },
    /missing a ## Log heading in the commit checked out/,
  ],
  [
    'a record without ## Log in the index',
    [...ENTRY_ARGS, '--message', 'Log'],
    (given) => {
      write(given.project, RECORD_PATH, recordText().replace('## Log', '## Notes'));
      git(given.base, given.project, 'add', RECORD_PATH);
      write(given.project, RECORD_PATH, recordText());
    },
    /missing a ## Log heading in the index/,
  ],
  [
    'a record that is staged and not yet committed',
    ['0011', '--author', 'Ada', '--text', 'x', '--message', 'Log'],
    (given) => {
      write(given.project, 'changes/0011-new/record.md', recordText());
      git(given.base, given.project, 'add', 'changes/0011-new/record.md');
    },
    /changes\/0011-new\/record\.md is missing from the commit checked out/,
  ],
];

for (const [name, args, prepare, pattern] of REFUSALS) {
  test(`log refuses ${name}, and writes and commits nothing`, (context) => {
    const given = fixture(context);
    const { base, project } = given;
    prepare(given);
    const before = {
      head: git(base, project, 'rev-parse', 'HEAD'),
      status: git(base, project, 'status', '--porcelain'),
      record: workingRecord(given),
    };
    const result = logIn(given, ...args);
    assert.equal(result.status, 1);
    assert.match(result.stderr, pattern);
    assert.deepEqual(
      {
        head: git(base, project, 'rev-parse', 'HEAD'),
        status: git(base, project, 'status', '--porcelain'),
        record: workingRecord(given),
      },
      before,
    );
  });
}

test('log refuses an unreadable form with exit 2 and the form', (context) => {
  const given = fixture(context);
  const result = logIn(given, '0010');
  assert.equal(result.status, 2);
  assert.match(result.stderr, /--author is required/);
});

test('a commit refused by a hook leaves the record and the index as they were', (context) => {
  const given = fixture(context);
  const { base, project } = given;
  installHook(given, 'echo "refused by the hook" >&2\nexit 1');
  write(project, 'other.txt', 'staged\n');
  git(base, project, 'add', 'other.txt');
  const before = {
    head: git(base, project, 'rev-parse', 'HEAD'),
    staged: git(base, project, 'diff', '--cached'),
    record: workingRecord(given),
  };

  const result = logIn(given, ...ENTRY_ARGS, '--message', 'Log');

  assert.equal(result.status, 1);
  assert.match(result.stderr, /^refused by the hook$/m);
  assert.match(result.stderr, /the commit failed, and changes\/0010-a-feature\/record\.md and the index are as/);
  assert.deepEqual(
    {
      head: git(base, project, 'rev-parse', 'HEAD'),
      staged: git(base, project, 'diff', '--cached'),
      record: workingRecord(given),
    },
    before,
  );
});

test('five calls started at once each commit their entry, and the record holds all five', async (context) => {
  const given = fixture(context);
  const { base, project } = given;
  const children = [1, 2, 3, 4, 5].map(
    (number) =>
      new Promise((done) => {
        const args = ['--author', `Author${number}`, '--text', `entry ${number}`, '--message', `Log ${number}`];
        const child = spawn(process.execPath, [script, 'log', '0010', ...args], {
          cwd: project,
          env: environment(base),
        });
        child.on('close', (status) => done(status));
      }),
  );
  assert.deepEqual(await Promise.all(children), [0, 0, 0, 0, 0]);

  const record = workingRecord(given);
  for (const number of [1, 2, 3, 4, 5]) assert.equal(record.split(`entry ${number}\n`).length, 2);
  assert.equal(git(base, project, 'status', '--porcelain'), '');
  assert.equal(git(base, project, 'log', '--format=%s', '-5').trim().split('\n').length, 5);
  assert.equal(record, git(base, project, 'show', `HEAD:${RECORD_PATH}`));
});

test('--message refuses while a merge waits for its commit, and leaves the merge and the record', (context) => {
  const given = fixture(context);
  const { base, project } = given;
  git(base, project, 'checkout', '--quiet', '-b', 'other');
  write(project, 'incoming.txt', 'incoming\n');
  git(base, project, 'add', 'incoming.txt');
  git(base, project, 'commit', '--quiet', '-m', 'Incoming');
  git(base, project, 'checkout', '--quiet', `feature-${FEATURE}`);
  git(base, project, 'merge', '--no-commit', '--no-ff', '--quiet', 'other');
  const before = git(base, project, 'status', '--porcelain');

  const result = logIn(given, ...ENTRY_ARGS, '--message', 'Log the work');

  assert.equal(result.status, 1);
  assert.match(result.stderr, /in the middle of an operation that waits for its commit \(MERGE_HEAD is there\)/);
  assert.match(result.stderr, /Finish or abort the operation, or write the entry with --no-commit/);
  assert.ok(existsSync(join(project, '.git', 'MERGE_HEAD')));
  assert.equal(git(base, project, 'status', '--porcelain'), before);
  assert.equal(workingRecord(given), recordText());
});

// 0165: the trace of the sessions that log

const SESSION = { CLAUDE_CODE_SESSION_ID: 'a1-b2' };
const TRACE = '.local/state/agentrite/.session-trace/trace.jsonl';

function traceOf(home) {
  return readFileSync(join(home, TRACE), 'utf-8');
}

function traced({ base }) {
  return existsSync(join(base, 'home', '.local'));
}

function expectedLine(given, fields) {
  const time = workingRecord(given).match(new RegExp(`- (${INSTANT_FORM.source}) \\[Ada`))[1];
  const line = { version: 1, time, project: realpathSync(given.project), unit: FEATURE, ...fields };
  return `${JSON.stringify({ ...line, harness: 'claude', session: 'a1-b2' })}\n`;
}

for (const [option, args] of [
  ['--message', ['--message', 'Log']],
  ['--no-commit', ['--no-commit']],
]) {
  test(`log with ${option} appends one line to the trace of its home, which it makes`, (context) => {
    const given = fixture(context);
    const result = logWith(given, SESSION, ...ENTRY_ARGS, ...args);
    assert.equal(result.status, 0, result.stderr);
    const fields = { variant: null, role: null, author: 'Ada' };
    assert.equal(traceOf(join(given.base, 'home')), expectedLine(given, fields));
  });
}

test('the line holds the variant and the role, in the home whatever XDG_STATE_HOME holds', (context) => {
  const given = fixture(context);
  git(given.base, given.project, 'checkout', '--quiet', '-b', `feature-${FEATURE}--opus`);
  const state = join(given.base, 'state');
  const variables = { ...SESSION, XDG_STATE_HOME: state };
  const result = logWith(given, variables, ...ENTRY_ARGS, '--role', 'reviewer', '--message', 'Log');
  assert.equal(result.status, 0, result.stderr);
  const fields = { variant: 'opus', role: 'reviewer', author: 'Ada' };
  assert.equal(traceOf(join(given.base, 'home')), expectedLine(given, fields));
  assert.equal(existsSync(state), false);
});

for (const [name, variables] of [
  ['no session', {}],
  ['the sessions of two harnesses', { ...SESSION, CODEX_THREAD_ID: 't1' }],
]) {
  test(`log with ${name} makes no trace`, (context) => {
    const given = fixture(context);
    const result = logWith(given, variables, ...ENTRY_ARGS, '--message', 'Log');
    assert.equal(result.status, 0, result.stderr);
    assert.equal(traced(given), false);
  });
}

test('a refused run of log makes no trace', (context) => {
  const given = fixture(context);
  commitRecord(given, FEATURE, () => recordText('implemented'));
  const result = logWith(given, SESSION, ...ENTRY_ARGS, '--message', 'Log');
  assert.notEqual(result.status, 0);
  assert.equal(traced(given), false);
});

test('a commit that a hook refuses leaves no line', (context) => {
  const given = fixture(context);
  installHook(given, 'exit 1');
  const result = logWith(given, SESSION, ...ENTRY_ARGS, '--message', 'Log');
  assert.notEqual(result.status, 0);
  assert.equal(traced(given), false);
});

test('log leaves the lines of the trace as they were, also one that is no JSON', (context) => {
  const given = fixture(context);
  const home = join(given.base, 'home');
  write(home, TRACE, 'not JSON\n{"version":1}\n');
  const result = logWith(given, SESSION, ...ENTRY_ARGS, '--no-commit');
  assert.equal(result.status, 0, result.stderr);
  const fields = { variant: null, role: null, author: 'Ada' };
  assert.equal(traceOf(home), `not JSON\n{"version":1}\n${expectedLine(given, fields)}`);
});

test('five runs of log at once, in five projects with one home, leave five whole lines', async (context) => {
  const projects = Array.from({ length: 5 }, () => fixture(context));
  const home = join(projects[0].base, 'home');
  const statuses = await Promise.all(
    projects.map(({ base, project }) => {
      const env = { ...environment(base), ...SESSION, HOME: home };
      const args = [script, 'log', ...ENTRY_ARGS, '--no-commit'];
      const child = spawn(process.execPath, args, { cwd: project, env });
      return new Promise((done) => child.on('close', done));
    }),
  );
  assert.deepEqual(statuses, [0, 0, 0, 0, 0]);
  const lines = traceOf(home).split('\n');
  assert.equal(lines.pop(), '');
  assert.deepEqual(
    lines.map((line) => JSON.parse(line).project).sort(),
    projects.map(({ project }) => realpathSync(project)).sort(),
  );
});

// Git takes the identity from these where HOME is empty and so gives no configuration.
const IDENTITY = {
  GIT_AUTHOR_NAME: 'Ada Lovelace',
  GIT_AUTHOR_EMAIL: 'ada@example.com',
  GIT_COMMITTER_NAME: 'Ada Lovelace',
  GIT_COMMITTER_EMAIL: 'ada@example.com',
};

// What a run shows of itself, without what differs from run to run: the commit's hash and the entry's instant.
function shown(given, result) {
  return {
    status: result.status,
    stdout: result.stdout.replace(/, in [0-9a-f]+ /, ', in <hash> '),
    stderr: result.stderr,
    record: workingRecord(given).replace(new RegExp(INSTANT_FORM.source, 'g'), '<instant>'),
    files: git(given.base, given.project, 'status', '--porcelain', '--untracked-files=all'),
  };
}

for (const [name, prepare, variables] of [
  [
    'a file where .session-trace should be',
    (home) => write(home, '.local/state/agentrite/.session-trace', ''),
    {},
  ],
  ['an empty HOME', () => {}, { HOME: '', ...IDENTITY }],
]) {
  test(`a trace that cannot be written, with ${name}, changes nothing else of the run`, (context) => {
    const run = (prepared, added) => {
      const given = fixture(context);
      prepared(join(given.base, 'home'));
      return shown(given, logWith(given, { ...SESSION, ...added }, ...ENTRY_ARGS, '--message', 'Log'));
    };
    const written = run(() => {}, {});
    assert.equal(written.status, 0, written.stderr);
    assert.deepEqual(run(prepare, variables), written);
  });
}

// R6: a write the host cuts short leaves part of a line, which the command neither reads nor repairs.
test('log appends its line to a trace that ends in part of one, as it is', (context) => {
  const given = fixture(context);
  const home = join(given.base, 'home');
  const fragment = '{"version":1,"time":';
  write(home, TRACE, fragment);

  const result = logWith(given, SESSION, ...ENTRY_ARGS, '--no-commit');

  assert.equal(result.status, 0, result.stderr);
  assert.ok(traceOf(home).startsWith(`${fragment}{"version":1,`), traceOf(home));
  assert.equal(traceOf(home).split('\n').length, 2);
});

// Root reads a file whatever its mode says.
test('log appends to a trace that it may not read', { skip: process.getuid() === 0 }, (context) => {
  const given = fixture(context);
  const home = join(given.base, 'home');
  write(home, TRACE, '');
  chmodSync(join(home, TRACE), 0o200);

  const result = logWith(given, SESSION, ...ENTRY_ARGS, '--no-commit');

  chmodSync(join(home, TRACE), 0o600);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(traceOf(home)).session, 'a1-b2');
});

test('a named pipe where the trace should be keeps log from neither ending nor releasing its lock', (context) => {
  const given = fixture(context);
  const file = join(given.base, 'home', TRACE);
  mkdirSync(dirname(file), { recursive: true });
  assert.equal(spawnSync('mkfifo', [file]).status, 0);
  const env = { ...environment(given.base), ...SESSION };

  const args = [script, 'log', ...ENTRY_ARGS, '--no-commit'];
  const result = spawnSync(process.execPath, args, { cwd: given.project, encoding: 'utf-8', env, timeout: 20000 });

  assert.equal(result.status, 0, `${result.signal} ${result.stderr}`);
  assert.equal(result.stderr, '');
  assert.equal(existsSync(join(given.project, '.git', 'agentrite-record.lock')), false);
});
