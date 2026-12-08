import assert from 'node:assert/strict';
import { test } from 'node:test';
import { treeDifference, warningFrame, warningOf, warningText } from '../scripts/agentrite-tree-check.mjs';

// 0127 R18 to R20: the comparison of the working tree, and the warning it gives.

const RECORD = 'changes/0029-x/record.md';
const snapshot = (changes = {}, head = 'a'.repeat(40)) => ({ head, changes: new Map(Object.entries(changes)) });
const commit = (hash, files, subject = `Commit ${hash}`) => ({ hash, subject, files });
const differs = ({ commits, paths }) => commits.length + paths.length > 0;

test('the same snapshots and no commit are no difference', () => {
  const same = snapshot({ 'a.txt': 'M hash1' });
  assert.equal(differs(treeDifference(same, snapshot({ 'a.txt': 'M hash1' }), [], RECORD)), false);
});

test('a commit that changes the unit record alone is no difference, and one that changes another file is', () => {
  const start = snapshot();
  assert.equal(differs(treeDifference(start, snapshot(), [commit('c1', [RECORD])], RECORD)), false);
  const result = treeDifference(start, snapshot(), [commit('c1', [RECORD, 'src/a.mjs'])], RECORD);
  assert.deepEqual(result.commits, [commit('c1', [RECORD, 'src/a.mjs'])]);
});

test('a merge is a difference', () => {
  assert.equal(differs(treeDifference(snapshot(), snapshot(), [commit('c1', null)], RECORD)), true);
});

test('a path changed before the group and left as it was is no difference', () => {
  const before = { 'a.txt': ' M hash1', [RECORD]: '+edit' };
  assert.equal(differs(treeDifference(snapshot(before), snapshot({ ...before }), [], RECORD)), false);
});

test('a path changed, added, removed or made untracked since is a difference, in order of name', () => {
  const start = snapshot({ 'b.txt': ' M one', 'c.txt': ' M two', 'd.txt': ' M three' });
  const end = snapshot({ 'b.txt': ' M other', 'a.txt': '?? new', 'd.txt': ' M three' });
  assert.deepEqual(treeDifference(start, end, [], RECORD).paths, ['a.txt', 'b.txt', 'c.txt']);
});

test('the record change changed by hand is a difference, and one left as it was by an added entry is not', () => {
  const start = snapshot({ [RECORD]: '+hand edit' });
  assert.deepEqual(treeDifference(start, snapshot({ [RECORD]: '+hand edit' }), [], RECORD).paths, []);
  assert.deepEqual(treeDifference(start, snapshot({ [RECORD]: '+hand edit\n+more' }), [], RECORD).paths, [RECORD]);
  assert.deepEqual(treeDifference(start, snapshot(), [], RECORD).paths, [RECORD]);
});

test('a warning gives its commits and paths, at most 20 in all, and how many more there are', () => {
  const commits = Array.from({ length: 3 }, (_, index) => commit(`c${index}`, ['x'], `S${index}`));
  const paths = Array.from({ length: 20 }, (_, index) => `p${String(index).padStart(2, '0')}`);
  const warning = warningOf([0, 1], { commits, paths });
  assert.deepEqual(warning.commits, ['c0 S0', 'c1 S1', 'c2 S2']);
  assert.equal(warning.paths.length, 17);
  assert.equal(warning.more, 3);
  assert.deepEqual(warning.steps, [0, 1]);
  assert.deepEqual(warningOf([0, 1], { commits: [], paths: ['a'] }), {
    steps: [0, 1],
    commits: [],
    paths: ['a'],
    more: 0,
  });
});

test('the text names the steps by number and role, and says the roles are parallelizable', () => {
  const warning = warningOf([2, 3], { commits: [commit('c1', ['x'], 'Edit x')], paths: ['x', 'y'] });
  const text = warningText(
    warning,
    new Map([
      [2, 'reviewer'],
      [3, 'reviewer'],
    ]),
  );
  assert.equal(
    text,
    [
      'The working tree changed while steps 2 (reviewer), 3 (reviewer) ran at the same time, although their roles ' +
        'are parallelizable.',
      'Commits that change a file other than record.md:',
      '  c1 Edit x',
      'Paths whose uncommitted change differs:',
      '  x',
      '  y',
    ].join('\n'),
  );
  const more = warningText(
    { ...warning, more: 4 },
    new Map([
      [2, 'reviewer'],
      [3, 'reviewer'],
    ]),
  );
  assert.ok(more.endsWith('\nand 4 more'));
});

test('the frame is an opening rule of 80 characters, the text and a closing rule, plain or in bold yellow', () => {
  const opening = `!!!! agentrite warning ${'!'.repeat(80 - '!!!! agentrite warning '.length)}`;
  assert.equal(opening.length, 80);
  assert.equal(warningFrame('one\ntwo', false), `${opening}\none\ntwo\n${'!'.repeat(80)}\n`);
  const colored = warningFrame('one', true);
  const paint = (line) => `\x1b[1;33m${line}\x1b[0m`;
  assert.equal(colored, `${[opening, 'one', '!'.repeat(80)].map(paint).join('\n')}\n`);
});

// 0140 R9: the subjects and paths of a warning were written by the agents of the steps.

test('the warning writes the control characters of a subject and a path out, and the item kept holds them', () => {
  const warning = warningOf([0, 1], { commits: [commit('c1', ['x'], 'Bad \x1b[31m')], paths: ['p\x9bq'] });

  const text = warningText(warning, new Map([[0, 'reviewer'], [1, 'reviewer']]));

  assert.ok(text.includes('  c1 Bad \\x1b[31m'), text);
  assert.ok(text.includes('  p\\x9bq'), text);
  assert.doesNotMatch(text, /[\x1b\x9b]/);
  assert.deepEqual(warning.commits, ['c1 Bad \x1b[31m']);
  assert.deepEqual(warning.paths, ['p\x9bq']);
});
