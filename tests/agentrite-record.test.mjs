import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  appendedEntry,
  commitPrefix,
  loggedRecord,
  recordFields,
  uncommittedFiles,
  uncommittedRefusal,
  wrappedEntry,
} from '../scripts/agentrite-record.mjs';
import { wrapMarkdown } from '../scripts/agentrite-wrap.mjs';

const RECORD = [
  '---',
  'kind: feature',
  'status: draft',
  'supersedes: 0001-x',
  'timestamp: 2026-10-23T10:00:00Z',
  '---',
];

function record({ log, after = [], lineEnd = '\n' }) {
  return [...RECORD, '', '# 0082 A title', '', '## Log', '', ...log, ...(after.length > 0 ? ['', ...after] : []), '']
    .join(lineEnd);
}

test('recordFields gives the status and the kind', () => {
  assert.deepEqual(recordFields(record({ log: ['- one'] }), 'r.md'), { status: 'draft', kind: 'feature' });
});

for (const [name, text, message] of [
  ['status', record({ log: ['- one'] }).replace('status: draft\n', ''), 'r.md is missing a status field'],
  ['kind', record({ log: ['- one'] }).replace('kind: feature\n', ''), 'r.md is missing a kind field'],
  ['## Log', record({ log: [] }).replace('## Log', '## Journal'), 'r.md is missing a ## Log heading'],
  [
    'a known kind',
    record({ log: ['- one'] }).replace('kind: feature', 'kind: epic'),
    'r.md gives the kind epic, and a unit is a feature, a bug or a task',
  ],
]) {
  test(`recordFields refuses a record without ${name}`, () => {
    assert.throws(() => recordFields(text, 'r.md'), { message });
  });
}

test('commitPrefix gives the prefix of each kind', () => {
  assert.deepEqual(['feature', 'bug', 'task'].map(commitPrefix), ['feature', 'bugfix', 'task']);
});

test('loggedRecord sets the status and joins an entry of two lines by the ending of the record', () => {
  const text = record({ log: ['- one'], lineEnd: '\r\n' });
  const logged = loggedRecord(text, 'cancelled', ['- two', '  more']);
  assert.ok(logged.includes('status: cancelled\r\n'));
  assert.ok(logged.includes('- one\r\n- two\r\n  more\r\n'));
  assert.equal(logged.replaceAll('\r\n', '').includes('\n'), false);
});

test('uncommittedFiles reads each state, with and without a prefix', () => {
  const output = ['?? c/n.md', ' M c/s.md', 'A  c/a.md', 'MM c/b.md'].join('\0') + '\0';
  const expected = [
    { path: 'c/n.md', state: 'not tracked' },
    { path: 'c/s.md', state: 'changed' },
    { path: 'c/a.md', state: 'staged' },
    { path: 'c/b.md', state: 'staged and changed' },
  ];
  assert.deepEqual(uncommittedFiles(output, ''), expected);
  assert.deepEqual(uncommittedFiles(output.replaceAll('c/', 'sub/c/'), 'sub/'), expected);
  assert.deepEqual(uncommittedFiles('', ''), []);
});

test('uncommittedRefusal names each file and what to do', () => {
  assert.equal(
    uncommittedRefusal('0010-x', [{ path: 'changes/0010-x/spec.md', state: 'changed' }], 'approves'),
    'changes/0010-x/ holds files that differ from the commit checked out:\n' +
      '- changes/0010-x/spec.md: changed\n' +
      'The human approves what is committed, so commit these files, or discard their changes, and run the command ' +
      'again',
  );
});

test('uncommittedRefusal ends by what the human does with what is committed', () => {
  const files = [{ path: 'changes/0010-x/spec.md', state: 'changed' }];
  assert.equal(
    uncommittedRefusal('0010-x', files, 'cancels'),
    'changes/0010-x/ holds files that differ from the commit checked out:\n' +
      '- changes/0010-x/spec.md: changed\n' +
      'The human cancels what is committed, so commit these files, or discard their changes, and run the command ' +
      'again',
  );
});

test('uncommittedRefusal says that the human completes what is committed', () => {
  const files = [{ path: 'changes/0010-x/spec.md', state: 'changed' }];
  assert.equal(
    uncommittedRefusal('0010-x', files, 'completes'),
    'changes/0010-x/ holds files that differ from the commit checked out:\n' +
      '- changes/0010-x/spec.md: changed\n' +
      'The human completes what is committed, so commit these files, or discard their changes, and run the command ' +
      'again',
  );
});

test('wrappedEntry keeps an entry that fits one line', () => {
  assert.deepEqual(wrappedEntry('- a b c', 120), ['- a b c']);
});

test('wrappedEntry wraps at the width and indents each line after the first by two spaces', () => {
  const words = Array.from({ length: 70 }, (_, index) => `w${index}`);
  for (const width of [100, 120]) {
    const lines = wrappedEntry(`- ${words.join(' ')}`, width);
    assert.ok(lines.length >= 3, `${width}`);
    for (const line of lines) assert.ok(line.length <= width, line);
    assert.equal(lines[0].startsWith('- w0 '), true);
    for (const line of lines.slice(1)) assert.match(line, /^ {2}\S/);
    assert.equal(lines.join(' ').replaceAll(/ {2,}/g, ' '), `- ${words.join(' ')}`);
  }
});

test('wrappedEntry fills a line to exactly the width', () => {
  const full = `- ${'a'.repeat(115)} bb`;
  assert.equal(full.length, 120);
  assert.deepEqual(wrappedEntry(full, 120), [full]);
  assert.deepEqual(wrappedEntry(`${full} cc`, 120), [full, '  cc']);
  assert.deepEqual(wrappedEntry(full, 100), [`- ${'a'.repeat(115)}`, '  bb']);
});

test('wrappedEntry leaves a word longer than a line alone and unbroken', () => {
  const long = 'x'.repeat(130);
  assert.deepEqual(wrappedEntry(`- one ${long} two`, 120), ['- one', `  ${long}`, '  two']);
});

test('wrappedEntry is as the wrap command leaves it: no break before a list marker or inside a code span', () => {
  const marker = `- ${'a'.repeat(117)} - b`;
  assert.deepEqual(wrappedEntry(marker, 120), [`- ${'a'.repeat(117)} -`, '  b']);
  const span = `- ${'a'.repeat(100)} \`code span here\` end`;
  const lines = wrappedEntry(span, 120);
  assert.ok(lines.some((line) => line.includes('`code span here`')), lines.join('\n'));
  for (const width of [100, 120]) {
    const text = `${wrappedEntry(span, width).join('\n')}\n`;
    assert.equal(wrapMarkdown(text, width), text);
  }
});

test('appendedEntry puts the entry after the last entry and changes nothing else', () => {
  const text = record({ log: ['- one', '  more'], after: ['## Amendments', '- later'] });
  const appended = appendedEntry(text, ['- two']);
  assert.equal(appended, record({ log: ['- one', '  more', '- two'], after: ['## Amendments', '- later'] }));
  assert.equal(appended.includes('status: draft'), true);
});

test('appendedEntry puts the entry after the heading of an empty log, and keeps a blank line after it', () => {
  const head = ['# 0082 A title', '', '## Log', ''];
  assert.equal(
    appendedEntry([...head, '## Amendments', ''].join('\n'), ['- one']),
    [...head, '- one', '', '## Amendments', ''].join('\n'),
  );
});

test('appendedEntry keeps the line ending of a record with carriage returns', () => {
  const text = record({ log: ['- one'], lineEnd: '\r\n' });
  const expected = record({ log: ['- one', '- two', '  more'], lineEnd: '\r\n' });
  assert.equal(appendedEntry(text, ['- two', '  more']), expected);
});
