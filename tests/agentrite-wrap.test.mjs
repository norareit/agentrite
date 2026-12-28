import assert from 'node:assert/strict';
import { test } from 'node:test';
import { wrappedEntry } from '../scripts/agentrite-wrap.mjs';

const PROSE = Array(30).fill('word').join(' ');

test('wrappedEntry keeps an entry that fits one line', () => {
  assert.deepEqual(wrappedEntry('- a b c', 120), ['- a b c']);
});

test('wrappedEntry wraps at the width and indents each line after the first by two spaces', () => {
  const words = Array.from({ length: 70 }, (unused, index) => `w${index}`);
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

test('wrappedEntry makes no break before a list marker or inside a code span', () => {
  const marker = `- ${'a'.repeat(117)} - b`;
  assert.deepEqual(wrappedEntry(marker, 120), [`- ${'a'.repeat(117)} -`, '  b']);
  const span = `- ${'a'.repeat(100)} \`code span here\` end`;
  const lines = wrappedEntry(span, 120);
  assert.ok(lines.some((line) => line.includes('`code span here`')), lines.join('\n'));
});

// Unit 0212

// The entry's text once its lines are joined again, with each run of spaces made one.
function joinedText(lines) {
  return lines.join(' ').replaceAll(/ {2,}/g, ' ');
}

test('wrappedEntry with a width of null gives the entry on one line, whatever its length', () => {
  const entry = `- 2026-10-23T10:00:00Z [human] ${PROSE} ${PROSE} | a\tb  c`;
  assert.deepEqual(wrappedEntry(entry, null), [entry]);
});

test('wrappedEntry breaks a text with a pipe, a tab or two spaces between its words', () => {
  for (const unit of ['word | word', 'word\tword', 'word  word']) {
    const entry = `- ${Array(12).fill(unit).join(' ')}`;
    const lines = wrappedEntry(entry, 100);
    assert.ok(lines.length > 1, unit);
    for (const line of lines) assert.ok(line.length <= 100, line);
    assert.equal(joinedText(lines), joinedText([entry]), unit);
  }
});

test('wrappedEntry replaces a run of spaces by the break', () => {
  assert.deepEqual(wrappedEntry('- aaaa   bbbb', 8), ['- aaaa', '  bbbb']);
});

test('wrappedEntry takes a single space before a run of spaces that would fit later', () => {
  assert.deepEqual(wrappedEntry('- aaa bbb  ccc', 12), ['- aaa', '  bbb  ccc']);
});

test('wrappedEntry takes a run of spaces where no single space lets the line fit', () => {
  assert.deepEqual(wrappedEntry('- aaa  bbbbbbbb ccc', 12), ['- aaa', '  bbbbbbbb', '  ccc']);
});

for (const [name, construct] of [
  ['a code span', '`a b c d`'],
  ['a destination in angle brackets', '[x](<a b c d>)'],
  ['a title', '[x](y "a b c d")'],
  ['the title of an image', "![x](y 'a b c d')"],
  ['an autolink', '<https://x.example/a>'],
  ['a tag', '<a href="b c d">'],
  ['a comment', '<!-- a b c -->'],
]) {
  test(`wrappedEntry makes no break inside ${name}`, () => {
    for (const width of [10, 14, 18]) {
      const lines = wrappedEntry(`- ppp ${construct} qqq`, width);
      const isLink = construct.startsWith('[') || construct.startsWith('![');
      const inside = isLink ? construct.slice(construct.indexOf('(') + 1) : construct;
      const kept = inside.startsWith('y ') ? inside.slice(2) : inside;
      assert.ok(lines.some((line) => line.includes(kept)), `${width}: ${lines.join('\n')}`);
    }
  });
}

for (const [name, opening] of [
  ['a link with a title', '[x](y "t")'],
  ['a backtick that is not closed', '`'],
  ['a tag that is not closed', '<b'],
  ['a comment that is not closed', '<!--'],
  ['a destination that is not closed', '[x](y'],
  ['a bracket and parenthesis that are no link', 'x](y'],
]) {
  test(`wrappedEntry breaks the words after ${name}`, () => {
    const lines = wrappedEntry(`- ${opening} ${Array(12).fill('word').join(' ')}`, 20);
    for (const line of lines) assert.ok(line.length <= 20, lines.join('\n'));
  });
}

for (const opener of [
  '- x',
  '+ x',
  '1. x',
  '12) x',
  '-\tx',
  '# x',
  '### x',
  '> x',
  '>x',
  '```x',
  '~~~',
  '* * *',
  '___',
  '<div>',
  '<!-- c -->',
  '<?php',
  '[a]: b',
]) {
  test(`wrappedEntry starts no line with ${JSON.stringify(opener)}`, () => {
    for (const width of [10, 12, 14]) {
      const lines = wrappedEntry(`- aaaaaaaa ${opener}`, width);
      for (const line of lines.slice(1)) assert.ok(!line.slice(2).startsWith(opener), lines.join('\n'));
    }
  });
}

test('wrappedEntry makes no line that reads as a heading underline', () => {
  for (const underline of ['===', '---', '=', '--']) {
    assert.deepEqual(wrappedEntry(`- aaaaaaaa ${underline}`, 10), [`- aaaaaaaa ${underline}`]);
    for (const line of wrappedEntry(`- aaaaaaaa ${underline} bb cc`, 10).slice(1)) {
      assert.notEqual(line.trim(), underline);
    }
  }
});

test('wrappedEntry makes no line that reads as the delimiter row of a table with a pipe', () => {
  for (const text of ['a | b :-- | --: c', 'aaaa | bbbb :--- cccc', 'aaaa bbbb :--|--: cccc', 'aaaa :--: |b| cccc']) {
    for (let width = 8; width <= 24; width += 1) {
      const lines = wrappedEntry(`- ${text}`, width);
      lines.slice(1).forEach((line, index) => {
        const delimiter = /^\|?[ \t]*:?-+:?[ \t]*(?:\|[ \t]*:?-+:?[ \t]*)*\|?$/.test(line.trim());
        assert.ok(!delimiter || !`${lines[index]}${line}`.includes('|'), `${width}: ${lines.join('\n')}`);
      });
    }
  }
});

test('wrappedEntry leaves a line long where only breaks that open a block are left', () => {
  assert.deepEqual(wrappedEntry('- aaaaaaaaaaaa >b', 10), ['- aaaaaaaaaaaa >b']);
  assert.deepEqual(wrappedEntry('- aaaaaaaa > b', 10), ['- aaaaaaaa >', '  b']);
});

test('wrappedEntry keeps the spaces at the end of the entry, which are no part of its length', () => {
  assert.deepEqual(wrappedEntry('- aaa bbb  ', 9), ['- aaa bbb  ']);
});

for (const [name, text] of [
  ['a tag that opens no block', '<em>important</em>'],
  ['a tag that is not closed', '<limit'],
  ['a version in angle brackets', '<v2.0.0'],
]) {
  test(`wrappedEntry breaks before ${name}`, () => {
    const head = 'x'.repeat(97);
    const lines = wrappedEntry(`- ${head} ${text}`, 100);
    assert.deepEqual(lines, [`- ${head}`, `  ${text}`]);
  });
}

for (const opener of ['<!--name@example.com-->', '</div>', '<pre>', '<!DOCTYPE', '<![CDATA[']) {
  test(`wrappedEntry starts no line with ${JSON.stringify(opener)} where only that break fits`, () => {
    const lines = wrappedEntry(`- ${'a'.repeat(96)} ${opener} after`, 100);
    for (const line of lines.slice(1)) assert.ok(!line.slice(2).startsWith(opener), lines.join('\n'));
  });
}

const TITLE = 'long title '.repeat(12);

for (const [name, link] of [
  ['a destination that ends in a backslash', `[x](foo\\ "${TITLE}")`],
  ['an image that holds a link', `[![a [b](url)](img)](dest "${TITLE}")`],
]) {
  test(`wrappedEntry makes no break inside the title of ${name}`, () => {
    const lines = wrappedEntry(`- ${link}`, 100);
    assert.ok(lines.some((line) => line.includes(`"${TITLE}"`)), lines.join('\n'));
  });
}

test('wrappedEntry breaks before a CDATA opener in lower case, which opens no block', () => {
  const head = 'x'.repeat(97);
  assert.deepEqual(wrappedEntry(`- ${head} <![cdata[x]]>`, 100), [`- ${head}`, '  <![cdata[x]]>']);
});

test('wrappedEntry breaks the words after a link that follows an escaped exclamation mark', () => {
  const lines = wrappedEntry(`- [\\![a [b](url)](img)](dest "${TITLE}")`, 100);
  for (const line of lines) assert.ok(line.length <= 100, lines.join('\n'));
});
