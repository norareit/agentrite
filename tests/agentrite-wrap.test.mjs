import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { wrapMarkdown } from '../scripts/agentrite-wrap.mjs';

/** Every output is given back to the function, which must leave it as it is. */
function wrap(text, width) {
  const once = wrapMarkdown(text, width);
  assert.equal(wrapMarkdown(once, width), once, 'the output is changed when given back');
  return once;
}

test('a paragraph is joined and broken greedily, a line of exactly the width is kept', () => {
  assert.equal(wrap('aaa bbb\nccc ddd eee\n', 11), 'aaa bbb ccc\nddd eee\n');
  assert.equal(wrap('aaaa bbbb\ncc\n', 9), 'aaaa bbbb\ncc\n');
  assert.equal(wrap('aaaa bbbb cc\n', 9), 'aaaa bbbb\ncc\n');
});

test('a word longer than the width stands alone and is not cut', () => {
  assert.equal(wrap('a bbbbbbbbbbbbbbb c\n', 6), 'a\nbbbbbbbbbbbbbbb\nc\n');
});

test('no break is made inside a code span, a link destination, an image destination or an inline tag', () => {
  assert.equal(wrap('aa `b  c d` ee\n', 6), 'aa\n`b  c d`\nee\n');
  assert.equal(wrap('aa `` b ` c `` ee\n', 6), 'aa\n`` b ` c ``\nee\n');
  assert.equal(wrap('aa [t](u "a b") ee\n', 6), 'aa\n[t](u "a b")\nee\n');
  assert.equal(wrap('aa ![t](u v) ee\n', 6), 'aa\n![t](u v)\nee\n');
  assert.equal(wrap('aa <https://x.y/a> ee\n', 6), 'aa\n<https://x.y/a>\nee\n');
  assert.equal(wrap('aa <span class="a b"> ee\n', 6), 'aa\n<span class="a b">\nee\n');
});

test('a break is not made before what would start a block', () => {
  for (const token of ['-', '+', '*', '1.', '2)', '#', '>', '```', '~~~', '|', '---', '===', '<div', '[a]:']) {
    const out = wrap(`aaa bbb ${token} ddd\n`, 7);
    assert.ok(!out.split('\n').some((line) => line.startsWith(token)), `${token} starts a line in ${out}`);
  }
});

test('a break is not made after a backslash, and a line goes past the width when no space is left', () => {
  const out = wrap('aaa bbb\\ ccc\n', 7);
  assert.equal(out, 'aaa\nbbb\\ ccc\n');
  assert.equal(wrap('- - -x\n', 3), '- - -x\n');
  assert.equal(wrap('aaaa - bbbb\n', 4), 'aaaa -\nbbbb\n');
});

test('a hard break by two spaces or by a backslash is kept and not joined across', () => {
  assert.equal(wrap('aaa  \nbbb\nccc\n', 40), 'aaa  \nbbb ccc\n');
  assert.equal(wrap('aaa\\\nbbb\nccc\n', 40), 'aaa\\\nbbb ccc\n');
  assert.equal(wrap('a \nb\n', 40), 'a b\n');
});

test('a list item keeps its marker, numbers and indentation, and continues at the content column', () => {
  assert.equal(wrap('- aaa bbb ccc\n', 9), '- aaa bbb\n  ccc\n');
  assert.equal(wrap('* aaa bbb ccc\n', 9), '* aaa bbb\n  ccc\n');
  assert.equal(wrap('+ aaa bbb ccc\n', 9), '+ aaa bbb\n  ccc\n');
  assert.equal(wrap('7. aaa bbb ccc\n', 10), '7. aaa bbb\n   ccc\n');
  assert.equal(wrap('3) aaa bbb\n   ccc\n', 40), '3) aaa bbb ccc\n');
  assert.equal(wrap('- aaa\nbbb\n  ccc\n', 40), '- aaa bbb ccc\n');
  assert.equal(wrap('- aaa bbb\n  - ccc ddd eee\n', 12), '- aaa bbb\n  - ccc ddd\n    eee\n');
  assert.equal(wrap('- aaa\n\n  bbb ccc ddd\n', 9), '- aaa\n\n  bbb ccc\n  ddd\n');
});

test('a block quote keeps its prefix, with and without the space, and nests', () => {
  assert.equal(wrap('> aaa bbb ccc\n', 9), '> aaa bbb\n> ccc\n');
  assert.equal(wrap('>aaa bbb ccc\n', 9), '>aaa bbb\n>ccc\n');
  assert.equal(wrap('> > aaa bbb ccc\n> > ddd\n', 11), '> > aaa bbb\n> > ccc ddd\n');
  assert.equal(wrap('> - aaa bbb ccc\n', 11), '> - aaa bbb\n>   ccc\n');
});

test('what is not prose is left byte for byte', () => {
  const kept = [
    '```\na   b  \n\n```\n',
    '~~~js\nlong   long\n~~~\n',
    '    indented   code\n',
    '# Heading   with  spaces\n',
    'Setext   heading\n===\n',
    'Setext\n---\n',
    '***\n',
    '| a | b  |\n|---|----|\n| 1   | 2 |\n',
    'a | b\n--|--\n1 | 2\n',
    '[label]: http://x.y   "t"\n',
    '[^1]: footnote   text\n',
    '<div>\n  some    html\n</div>\n',
    '<!-- a\n   comment   -->\n',
    '---\nkey:   value\n---\n',
    '---\nunclosed   front matter\n',
    '\tTab   indented\n',
  ];
  for (const text of kept) assert.equal(wrap(text, 5), text);
  assert.equal(wrap('```\nx\n', 5), '```\nx\n');
});

test('the text around what is left is still wrapped', () => {
  assert.equal(wrap('aaa bbb\n```\nx   y\n```\nccc ddd\neee\n', 7), 'aaa bbb\n```\nx   y\n```\nccc ddd\neee\n');
  assert.equal(wrap('aaa\nbbb\n# H\nccc\nddd\n', 40), 'aaa bbb\n# H\nccc ddd\n');
  assert.equal(wrap('aaa\nbbb\n| a | b |\n|---|---|\n', 40), 'aaa bbb\n| a | b |\n|---|---|\n');
});

test('the line endings and the final ending are kept, new breaks taking the first line ending', () => {
  assert.equal(wrap('aaa bbb ccc\r\nddd\r\n', 7), 'aaa bbb\r\nccc ddd\r\n');
  assert.equal(wrap('aaa\nbbb ccc ddd\r\n', 7), 'aaa bbb\nccc ddd\r\n');
  assert.equal(wrap('aaa bbb ccc', 7), 'aaa bbb\nccc');
  assert.equal(wrap('aaa bbb ccc\r\n', 7), 'aaa bbb\r\nccc\r\n');
  assert.equal(wrap('aaa\r\nbbb', 40), 'aaa bbb');
});

test('a run of two spaces is kept and not broken at', () => {
  assert.equal(wrap('aa  bb cc\n', 4), 'aa  bb\ncc\n');
  assert.equal(wrap('aa bb\ncc  dd\n', 40), 'aa bb cc  dd\n');
});

test('a text already wrapped comes back equal', () => {
  const text = '# T\n\nSome words here. And more.\n\n- one\n- two\n';
  assert.equal(wrapMarkdown(text, 120), text);
  assert.equal(wrapMarkdown('Some words\nhere\n', 20), 'Some words here\n');
});

test('the Markdown files of this repository are left as they are when given back', () => {
  const root = join(import.meta.dirname, '..');
  for (const name of readdirSync(root).filter((entry) => entry.endsWith('.md'))) {
    const once = wrapMarkdown(readFileSync(join(root, name), 'utf8'), 120);
    assert.equal(wrapMarkdown(once, 120), once, name);
  }
});

const PROSE = Array(30).fill('word').join(' ');

test('a marker followed by several spaces is not put at the start of a line', () => {
  for (const suffix of ['-  item', '1.  item', '#  heading', '+  item']) {
    const out = wrap(`${'a'.repeat(98)} b ${suffix}\n`, 100);
    assert.ok(!out.split('\n').some((line) => line === suffix), `${suffix} starts a line in ${out}`);
  }
});

test('the prose of a quote or a list nested on the line of a list marker is wrapped', () => {
  assert.equal(wrap('- > aaa bbb ccc\n', 9), '- > aaa\n  > bbb\n  > ccc\n');
  assert.equal(wrap('- - aaa bbb ccc\n', 9), '- - aaa\n    bbb\n    ccc\n');
  assert.equal(wrap('- > aaa\n  > bbb\n', 40), '- > aaa bbb\n');
  for (const text of [`- > ${PROSE}\n`, `- - ${PROSE}\n`]) {
    const out = wrap(text, 100);
    assert.ok(out.split('\n').every((line) => line.length <= 100), out);
  }
});

test('a fence is closed by a line indented by at most three spaces', () => {
  const text = `\`\`\`\n    \`\`\`\n${PROSE}\n\`\`\`\n`;
  assert.equal(wrap(text, 100), text);
  const closed = `\`\`\`\n   \`\`\`\n${PROSE}\n`;
  assert.notEqual(wrap(closed, 100), closed);
});

test('a paragraph that starts with an autolink is wrapped', () => {
  for (const link of ['<https://example.com/>', '<me@example.com>']) {
    const out = wrap(`${link} ${PROSE}\n`, 100);
    assert.ok(out.split('\n').every((line) => line.length <= 100), out);
  }
});

test('the content of a code span is never changed by joining the lines it crosses', () => {
  // A line ending is a space inside a span, after the space the line ended with, so the span holds two spaces here.
  assert.equal(wrap('start `alpha \nbeta` end\n', 100), 'start `alpha  beta` end\n');
  assert.equal(wrap('start `alpha\n  beta` end\n', 100), 'start `alpha beta` end\n');
  assert.equal(wrap('a `b \nc \nd` e\n', 100), 'a `b  c  d` e\n');
  assert.equal(wrap('a\n`b \nc` d\n', 100), 'a `b  c` d\n');
  assert.equal(wrap('a `b` \nc `d` e\n', 100), 'a `b` c `d` e\n');
  assert.equal(wrap('- a `b \n  c` d\n', 100), '- a `b  c` d\n');
  assert.equal(wrap('a `b \nc \nd` e f g\n', 8), 'a\n`b  c  d`\ne f g\n');
});

test('a quote or a list on the line of a marker is read at its own column', () => {
  for (const opening of ['10. > ', '- > ', '- - ', '1.  - ']) {
    const out = wrap(`${opening}${PROSE}\n`, 100);
    const lines = out.split('\n').slice(0, -1);
    assert.ok(lines.length > 1 && lines.every((line) => line.length <= 100), `${opening}: ${out}`);
    const prefix = /^[^w]*/.exec(lines[1])[0];
    assert.ok(prefix.includes('>') === opening.includes('>'), `${opening}: ${lines[1]}`);
    assert.equal(lines.map((line) => line.slice(/^[^w]*/.exec(line)[0].length)).join(' '), PROSE);
  }
  assert.equal(wrap('10. > aaa bbb ccc\n', 13), '10. > aaa bbb\n    > ccc\n');
  assert.equal(wrap('> - aaa bbb ccc\n', 11), '> - aaa bbb\n>   ccc\n');
  assert.equal(wrap('- a\n\n  > aaa bbb ccc\n', 11), '- a\n\n  > aaa bbb\n  > ccc\n');
});

test('a paragraph in more than two containers, or in a mixture that is not read stably, is left as it is', () => {
  const left = [
    `- > 10. > ${PROSE}\n`,
    `- > > ${PROSE}\n`,
    `- > - ${PROSE}\n`,
    `- - > ${PROSE}\n`,
    `- - - ${PROSE}\n`,
    `> > > ${PROSE}\n`,
    `> - > ${PROSE}\n`,
    `> > - ${PROSE}\n`,
    `- a\n\n  > > ${PROSE}\n`,
    '- > 10. >\n  > aaa\n  > bbb\n',
  ];
  for (const text of left) assert.equal(wrap(text, 40), text);
});

test('a quote in a list item in a quote counts three containers when the inner quote is on a later line', () => {
  const left = [
    `> 10. intro\n>\n>     > ${PROSE}\n`,
    `> - intro\n>\n>   > ${PROSE}\n`,
    `> 1.  intro\n>\n>     > ${PROSE}\n`,
    `> - intro\n>\n>    > ${PROSE}\n`,
  ];
  for (const text of left) assert.equal(wrap(text, 40), text);
});

test('a quote after a list item inside a quote, left of the item\'s text, is in two containers and is wrapped', () => {
  assert.equal(wrap('> - a\n>\n> > aaa bbb ccc\n', 11), '> - a\n>\n> > aaa bbb\n> > ccc\n');
  assert.equal(wrap('> 10. a\n>\n> > aaa bbb ccc\n', 11), '> 10. a\n>\n> > aaa bbb\n> > ccc\n');
});

test('a quote inside an item whose text starts past the third column keeps its prefix', () => {
  assert.equal(wrap('1.  a\n\n    > aaa bbb ccc\n', 13), '1.  a\n\n    > aaa bbb\n    > ccc\n');
});

test('a fence is closed by a line indented three spaces or less past its container, not past the fence', () => {
  const text = `  \`\`\`\n    \`\`\`\n${PROSE}\n  \`\`\`\n`;
  assert.equal(wrap(text, 100), text);
  const inItem = `- \`\`\`\n      \`\`\`\n  ${PROSE}\n  \`\`\`\n`;
  assert.equal(wrap(inItem, 100), inItem);
});
