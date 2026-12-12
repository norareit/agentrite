import assert from 'node:assert/strict';
import { test } from 'node:test';
import { firstTableRows, headings, sections } from './markdown.mjs';

// R12 of unit 0161: a heading that renders as one is read as one, so a test of a document's headings misses none.
test('a heading indented by up to three spaces, or with a tab after its hashes, is a heading', () => {
  const text = ['## One', ' ## Two', '   ###\tThree', '##\tFour', '    ## code, not a heading'].join('\n');
  assert.deepEqual(
    headings(text).map(({ level, title }) => [level, title]),
    [
      [2, 'One'],
      [2, 'Two'],
      [3, 'Three'],
      [2, 'Four'],
    ],
  );
});

test('the sections of a text are split at its level 2 headings outside fenced code', () => {
  const text = ['before', '## One', '```', '## not one', '```', '## Two', 'after'].join('\n');
  assert.deepEqual(sections(text), {
    opening: 'before',
    sections: [
      { title: 'One', text: '```\n## not one\n```' },
      { title: 'Two', text: 'after' },
    ],
  });
});

test('the rows of the first table are those below its delimiter row', () => {
  const text = ['| a | b |', '|---|:-:|', '| c | d \\| e |', '', '| f |'].join('\n');
  assert.deepEqual(firstTableRows(text), [['c', 'd \\| e']]);
});

test('lines of pipes without a delimiter row are no table', () => {
  assert.deepEqual(firstTableRows(['| a | b |', '| c | d |', '| e | f |'].join('\n')), []);
});

test('a fence is closed only by a fence of its own character that is at least as long', () => {
  const text = ['```', '~~~', '```', '## one', '````', '```', '## not a heading', '````', '## two'].join('\n');
  assert.deepEqual(headings(text).map(({ title }) => title), ['one', 'two']);
});

test('a line of backticks that closes its code on the same line opens no fence', () => {
  assert.deepEqual(headings(['``` a `b` ```', '## one'].join('\n')).map(({ title }) => title), ['one']);
});

test('a line underlined with = or - is a heading, and a line of dashes after no paragraph is none', () => {
  const text = ['One', '===', '', 'Two', '---', '', '---', '- item', '---', '| a |', '---'].join('\n');
  assert.deepEqual(
    headings(text).map(({ level, title }) => [level, title]),
    [
      [1, 'One'],
      [2, 'Two'],
    ],
  );
});

test('hashes that follow a title without a space are part of it', () => {
  assert.deepEqual(headings(['## C#', '## Closed ##'].join('\n')).map(({ title }) => title), ['C#', 'Closed']);
});

test('a delimiter row with another number of cells than its header makes no table', () => {
  assert.deepEqual(firstTableRows(['| a | b |', '|---|', '| c | d |'].join('\n')), []);
});

test('a table inside a fenced block is no table', () => {
  assert.deepEqual(firstTableRows(['```', '| a |', '|---|', '| c |', '```'].join('\n')), []);
});
