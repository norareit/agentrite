import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { wrapMarkdown, wrappedEntry } from '../scripts/agentrite-wrap.mjs';

/** Every output is given back to the function, which must leave it as it is (requirement 14). */
function wrap(text, width) {
  const once = wrapMarkdown(text, width);
  assert.equal(wrapMarkdown(once, width), once, 'the output is changed when given back');
  return once;
}

const PROSE = Array(30).fill('word').join(' ');

function longLines(text, width) {
  return text.split('\n').filter((line) => line.length > width);
}

test('a line is cut at the last space where the part before it fits, and the rest is cut again', () => {
  assert.equal(wrap('aaa bbb ccc ddd eee\n', 11), 'aaa bbb ccc\nddd eee\n');
  assert.equal(wrap('aaaa bbbb cc\n', 9), 'aaaa bbbb\ncc\n');
  assert.equal(wrap('aa bb cc dd ee ff\n', 5), 'aa bb\ncc dd\nee ff\n');
});

test('a line of exactly the width is kept', () => {
  assert.equal(wrap('aaaa bbbb\n', 9), 'aaaa bbbb\n');
});

test('a line is never joined to another and a short line stays, so text wrapped at another width is kept', () => {
  assert.equal(wrap('aaa\nbbb\nccc\n', 40), 'aaa\nbbb\nccc\n');
  assert.equal(wrap('aaa bbb\nccc ddd eee fff\n', 11), 'aaa bbb\nccc ddd eee\nfff\n');
  assert.equal(wrap('aa bb cc\ndd\n', 5), 'aa bb\ncc\ndd\n');
});

test('a word longer than the width stands on a line of its own and is not cut', () => {
  assert.equal(wrap('a bbbbbbbbbbbbbbb c\n', 6), 'a\nbbbbbbbbbbbbbbb\nc\n');
  assert.equal(wrap('bbbbbbbbbbbbbbb c\n', 6), 'bbbbbbbbbbbbbbb\nc\n');
  assert.equal(wrap('bbbbbbbbbbbbbbb\n', 6), 'bbbbbbbbbbbbbbb\n');
});

test('the spaces at a break are dropped, and a run of spaces is not a break', () => {
  assert.equal(wrap('aaa bbb ccc\n', 7), 'aaa bbb\nccc\n');
  assert.equal(wrap('aa  bb cc\n', 4), 'aa  bb\ncc\n');
  assert.equal(wrap('aa bb  cc\n', 5), 'aa\nbb  cc\n');
});

test('no break is made inside a code span, with the spaces kept', () => {
  assert.equal(wrap('aa `b  c d` ee\n', 6), 'aa\n`b  c d`\nee\n');
  assert.equal(wrap('aa `` b ` c `` ee\n', 6), 'aa\n`` b ` c ``\nee\n');
  assert.equal(wrap('aa ``b  c`` ee\n', 6), 'aa\n``b  c``\nee\n');
});

test('a code span not closed on its line keeps the spaces after its opening', () => {
  assert.equal(wrap('aa `b c d e\n', 6), 'aa\n`b c d e\n');
  const out = wrap(`start \`${PROSE}\n`, 40);
  assert.equal(out, `start\n\`${PROSE}\n`);
});

test('no break is made inside the destination of a link or an image, an autolink or an inline tag', () => {
  assert.equal(wrap('aa [t](u) ee\n', 6), 'aa\n[t](u)\nee\n');
  assert.equal(wrap('aa [t](u "a b") ee\n', 6), 'aa\n[t](u "a b") ee\n');
  assert.equal(wrap('aa ![t](u v) ee\n', 6), 'aa\n![t](u v)\nee\n');
  assert.equal(wrap('aa [t](a(b c)d) ee\n', 6), 'aa\n[t](a(b c)d)\nee\n');
  assert.equal(wrap('a <https://x.y/a> ee\n', 8), 'a <https://x.y/a>\nee\n');
  assert.equal(wrap('a <me@x.y> ee\n', 6), 'a <me@x.y>\nee\n');
  assert.equal(wrap('a <span class="a b"> ee\n', 6), 'a <span class="a b">\nee\n');
  assert.equal(wrap('a <!-- a b --> ee\n', 6), 'a <!-- a b -->\nee\n');
});

test('the text of a link is broken as any other text', () => {
  assert.equal(wrap('aa [bb cc](u) ee\n', 8), 'aa [bb\ncc](u)\nee\n');
});

test('a break is not made so that the next line starts what Markdown reads as the start of a block', () => {
  const starts = ['-', '+', '*', '1.', '2)', '12.', '#', '###### x', '>', '```', '~~~', '|', '---', '===', '***'];
  starts.push('<div', '<b>');
  for (const start of starts) {
    const out = wrap(`aaa bbb ${start} ddd\n`, 7);
    assert.ok(!out.split('\n').some((line) => line.startsWith(start)), `${start} starts a line in ${out}`);
  }
  assert.equal(wrap('aaa bbb - ddd\n', 7), 'aaa\nbbb -\nddd\n');
});

test('where no earlier space is left, the line is broken at the first space after the width', () => {
  assert.equal(wrap('aaaa - bbbb\n', 4), 'aaaa -\nbbbb\n');
  assert.equal(wrap('- - -x\n', 3), '- - -x\n');
});

test('a break is not made right after a backslash, nor so that the first part reads as a heading or a break', () => {
  assert.equal(wrap('aaa bbb\\ ccc\n', 7), 'aaa\nbbb\\ ccc\n');
  assert.equal(wrap('--- aaa bbb ccc\n', 4), '--- aaa\nbbb\nccc\n');
  assert.equal(wrap('=== aaa bbb\n', 3), '=== aaa\nbbb\n');
  assert.equal(wrap('aaa ### bbb\n', 3), 'aaa ###\nbbb\n');
});

test('a hard break by two spaces or by a backslash stays at the end of the last part', () => {
  assert.equal(wrap('aaa bbb ccc  \n', 7), 'aaa bbb\nccc  \n');
  assert.equal(wrap('aaa bbb ccc\\\n', 7), 'aaa bbb\nccc\\\n');
  assert.equal(wrap('aaa bbb ccc    \n', 7), 'aaa bbb\nccc    \n');
  assert.equal(wrap('aaa bbb  \nccc\n', 7), 'aaa bbb  \nccc\n');
});

test('the spaces of a hard break are no part of the length of the line', () => {
  assert.equal(wrap('aaa bbb  \n', 7), 'aaa bbb  \n');
});

test('the parts of a list item line are continued at the content column, with the marker as spaces', () => {
  assert.equal(wrap('- aaa bbb ccc\n', 9), '- aaa bbb\n  ccc\n');
  assert.equal(wrap('* aaa bbb ccc\n', 9), '* aaa bbb\n  ccc\n');
  assert.equal(wrap('+ aaa bbb ccc\n', 9), '+ aaa bbb\n  ccc\n');
  assert.equal(wrap('7. aaa bbb ccc\n', 10), '7. aaa bbb\n   ccc\n');
  assert.equal(wrap('3) aaa bbb ccc\n', 10), '3) aaa bbb\n   ccc\n');
  assert.equal(wrap('-   aaa bbb ccc\n', 11), '-   aaa bbb\n    ccc\n');
  assert.equal(wrap('  - aaa bbb ccc\n', 11), '  - aaa bbb\n    ccc\n');
  assert.equal(wrap('- aaa bbb\n  - ccc ddd eee\n', 12), '- aaa bbb\n  - ccc ddd\n    eee\n');
  assert.equal(wrap('- - aaa bbb ccc\n', 9), '- - aaa\n    bbb\n    ccc\n');
});

test('the parts of a quote line keep its markers, with and without the space after them', () => {
  assert.equal(wrap('> aaa bbb ccc\n', 9), '> aaa bbb\n> ccc\n');
  assert.equal(wrap('>aaa bbb ccc\n', 9), '>aaa bbb\n>ccc\n');
  assert.equal(wrap('> > aaa bbb ccc\n', 11), '> > aaa bbb\n> > ccc\n');
  assert.equal(wrap('> - aaa bbb ccc\n', 11), '> - aaa bbb\n>   ccc\n');
  assert.equal(wrap('- > aaa bbb ccc\n', 9), '- > aaa\n  > bbb\n  > ccc\n');
  assert.equal(wrap('>1. aaa bbb ccc\n', 9), '>1. aaa\n>    bbb\n>    ccc\n');
});

test('a line whose leading characters are not read, a marker followed by five spaces, is left as it is', () => {
  const text = `-     ${PROSE}\n`;
  assert.equal(wrap(text, 40), text);
  assert.notEqual(wrap(`-    ${PROSE}\n`, 40), `-    ${PROSE}\n`);
});

test('a part has the leading characters of its line in the layouts of lists and quotes that were read wrongly', () => {
  const ten = Array(10).fill('word').join(' ');
  const five = Array(5).fill('word').join(' ');
  const left = [
    '- > a\n  >     > literal\n> separate\n',
    `> 10. intro\n>\n>     > ${ten}\n`,
    `> 10. intro\n>\n>     > start\n>     ${ten}\n`,
    `- > 10. > ${ten}\n`,
  ];
  for (const text of left) assert.equal(wrap(text, 30), text);
  assert.equal(
    wrap(`> 10. intro\n>\n>     > start\n${ten}\n`, 30),
    `> 10. intro\n>\n>     > start\n${Array(6).fill('word').join(' ')}\n${Array(4).fill('word').join(' ')}\n`,
  );
  assert.equal(wrap(`- > > short\n- ${ten}\n`, 30), `- > > short\n- ${five}\n  ${five}\n`);
  assert.equal(wrap(`> - a\n\n  > > ${ten}\n`, 30), `> - a\n\n  > > ${five}\n  > > ${five}\n`);
});

test('a quote inside an item, and a quote in a quote, are wrapped with their prefixes', () => {
  assert.equal(wrap('- a\n\n  > aaa bbb ccc\n', 11), '- a\n\n  > aaa bbb\n  > ccc\n');
  assert.equal(wrap('> - a\n>\n> > aaa bbb ccc\n', 11), '> - a\n>\n> > aaa bbb\n> > ccc\n');
});

test('a quote marker right before a list marker leaves the blanks at the column of the marker', () => {
  assert.equal(wrap('>1. aaa bbb ccc ddd\n', 12), '>1. aaa bbb\n>    ccc ddd\n');
});

test('a line whose parts would begin with a quote marker after four spaces is left as it is', () => {
  const text = '>1.  > aaa bbb ccc ddd\n';
  assert.equal(wrap(text, 12), text);
});

test('a quote marker after four spaces, or after a number but one, is not repeated', () => {
  const layouts = [
    `> 10. intro\n>\n>     > ${PROSE}\n`,
    `10. > ${PROSE}\n`,
    `- > 10. > ${PROSE}\n`,
    `1.  a\n\n    > ${PROSE}\n`,
  ];
  for (const text of layouts) {
    assert.equal(wrap(text, 40), text);
  }
});

test('fenced code is left as it is, by backticks or tildes, to its closing fence or the end of the file', () => {
  for (const text of [
    `\`\`\`\n${PROSE}\n\`\`\`\n`,
    `~~~js\n${PROSE}\n~~~\n`,
    `\`\`\`\n${PROSE}\n`,
    `- \`\`\`\n  ${PROSE}\n  \`\`\`\n`,
    `> \`\`\`\n> ${PROSE}\n> \`\`\`\n`,
    `\`\`\`\n\n${PROSE}\n\n\`\`\`\n`,
  ]) {
    assert.equal(wrap(text, 40), text);
  }
  assert.equal(wrap(`\`\`\`\nx\n\`\`\`\naaa bbb ccc\n`, 7), '```\nx\n```\naaa bbb\nccc\n');
});

test('a fence is closed by a fence of its own container and by none that is indented otherwise', () => {
  const text = `\`\`\`\n    \`\`\`\n${PROSE}\n`;
  assert.equal(wrap(text, 40), text);
  const closed = `\`\`\`\n\`\`\`\n${PROSE}\n`;
  assert.notEqual(wrap(closed, 40), closed);
  const inItem = `1. \`\`\`\n   x\n\`\`\`\n${PROSE}\n`;
  assert.equal(wrap(inItem, 40), inItem);
});

test('indented code is left as it is, and so is an indented line after a blank line that is no item or quote', () => {
  for (const text of [
    `    ${PROSE}\n`,
    `aaa\n\n    ${PROSE}\n`,
    `    ${PROSE}\n    ${PROSE}\n`,
    `# H\n    ${PROSE}\n`,
    `- a\n\n      ${PROSE}\n`,
    `1. a\n\n       ${PROSE}\n`,
    `aaa\n\n    - ${PROSE}\n`,
  ]) {
    assert.equal(wrap(text, 40), text);
  }
  assert.equal(wrap('aaa bbb\n    ccc ddd eee\n', 9), 'aaa bbb\n    ccc\n    ddd\n    eee\n');
  assert.equal(wrap('- a\n\n    - bbb ccc ddd\n', 13), '- a\n\n    - bbb ccc\n      ddd\n');
});

test('headings of both kinds, their underline, thematic breaks and definitions are left as they are', () => {
  for (const text of [
    `# ${PROSE}\n`,
    `###### ${PROSE}\n`,
    `${PROSE}\n===\n`,
    `${PROSE}\n---\n`,
    `- ${PROSE}\n  ===\n`,
    `> ${PROSE}\n> ---\n`,
    '***\n',
    '- - -\n',
    `[label]: http://x.y/${'a'.repeat(120)}   "t"\n`,
    `[^1]: ${PROSE}\n`,
    `> [label]: http://x.y/${'a'.repeat(120)}\n`,
  ]) {
    assert.equal(wrap(text, 40), text);
  }
  assert.equal(wrap('aaa bbb\n# H\nccc ddd eee\n', 7), 'aaa bbb\n# H\nccc ddd\neee\n');
});

test('HTML lines and comments are left as they are', () => {
  for (const text of [
    `<div>\n${PROSE}\n</div>\n`,
    `<!-- ${PROSE}\n${PROSE} -->\n`,
    `<!-- ${PROSE} -->\n`,
    `<pre>\n${PROSE}\n\n${PROSE}\n</pre>\n`,
    `<div>${PROSE}\n`,
  ]) {
    assert.equal(wrap(text, 40), text);
  }
  assert.equal(wrap(`<!-- c -->\n\naaa bbb ccc\n`, 7), '<!-- c -->\n\naaa bbb\nccc\n');
});

test('every line from one that opens an HTML block to the next blank line is left as it is', () => {
  for (const text of [
    `- <!-- x\n> <div>\n> <!-- y -->\n> > ${PROSE}\n`,
    `<!-- x -->\n${PROSE}\n`,
    `<pre>x</pre>\n${PROSE}\n`,
    `<!-- x --> ${PROSE}\n${PROSE}\n`,
  ]) {
    assert.equal(wrap(text, 40), text);
  }
  assert.equal(wrap(`<!-- x -->\n${PROSE}\n\naaa bbb ccc\n`, 7), `<!-- x -->\n${PROSE}\n\naaa bbb\nccc\n`);
  assert.equal(wrap(`<div>\n\n<!-- x -->\n\naaa bbb ccc\n`, 7), `<div>\n\n<!-- x -->\n\naaa bbb\nccc\n`);
});

test('a paragraph that starts with an autolink is broken', () => {
  for (const link of ['<https://example.com/>', '<me@example.com>']) {
    const out = wrap(`${link} ${PROSE}\n`, 100);
    assert.deepEqual(longLines(out, 100), []);
  }
});

test('a front matter block at the top is left as it is, and an unclosed one is a thematic break', () => {
  const front = `---\ntitle: ${PROSE}\n---\n`;
  assert.equal(wrap(front, 40), front);
  assert.equal(wrap(`${front}aaa bbb ccc\n`, 7), `${front}aaa bbb\nccc\n`);
  assert.equal(wrap('---\naaa bbb ccc\n', 7), '---\naaa bbb\nccc\n');
  assert.equal(wrap('---\ntitle: aaa bbb ccc\n---\naaa bbb ccc\n', 7), '---\ntitle: aaa bbb ccc\n---\naaa bbb\nccc\n');
});

test('a line that holds a tab is left as it is', () => {
  const text = `aaa\t${PROSE}\n`;
  assert.equal(wrap(text, 40), text);
  assert.equal(wrap(`\t${PROSE}\n`, 40), `\t${PROSE}\n`);
});

test('tables are left whole: a block with a delimiter row, and every line with a pipe outside a code span', () => {
  for (const text of [
    `| a | ${PROSE} |\n|---|---|\n| ${PROSE} | b |\n`,
    `a | b\n--|--\n${PROSE} | ${PROSE}\n`,
    `${PROSE}\n| a | b |\n|---|---|\n${PROSE}\n`,
    `${PROSE} | b\n`,
    `> | a | ${PROSE} |\n> |---|---|\n`,
  ]) {
    assert.equal(wrap(text, 40), text);
  }
  assert.equal(wrap(`aaa bbb ccc \`a|b\`\n`, 12), 'aaa bbb ccc\n`a|b`\n');
  const table = `| a | ${PROSE} |\n|---|---|\n`;
  assert.equal(wrap(`aaa bbb\n\n${table}\nccc ddd eee\n`, 7), `aaa bbb\n\n${table}\nccc ddd\neee\n`);
});

test('a code span left open on a line keeps the lines after it, up to a blank line, from being broken', () => {
  const text = `start \`${PROSE}\n${PROSE}\` end ${PROSE}\n\n${PROSE}\n`;
  const out = wrap(text, 40);
  assert.ok(out.startsWith(`start\n\`${PROSE}\n${PROSE}\` end ${PROSE}\n\n`));
  assert.deepEqual(longLines(out.split('\n\n')[1], 40), []);
});

test('a list item after a line that opened a code span starts a paragraph of its own', () => {
  const out = wrap(`- a \`b\n- ${PROSE}\n`, 40);
  assert.equal(out.split('\n')[1], '- word word word word word word word');
  assert.equal(out.split('\n')[0], '- a `b');
});

test('the line endings are kept, and a part ends with the ending of its line', () => {
  assert.equal(wrap('aaa bbb ccc\r\nddd\r\n', 7), 'aaa bbb\r\nccc\r\nddd\r\n');
  assert.equal(wrap('aaa\nbbb ccc ddd\r\n', 7), 'aaa\nbbb ccc\r\nddd\r\n');
  assert.equal(wrap('aaa bbb ccc\r\n', 7), 'aaa bbb\r\nccc\r\n');
});

test('a file keeps whether it ends in a line ending, and a last line without one gives its parts a newline', () => {
  assert.equal(wrap('aaa bbb ccc', 7), 'aaa bbb\nccc');
  assert.equal(wrap('aaa\nbbb', 40), 'aaa\nbbb');
  assert.equal(wrap('aaa\n', 40), 'aaa\n');
  assert.equal(wrap('', 40), '');
});

test('a text with no long line comes back equal', () => {
  const text = '# T\n\nSome words here. And more.\n\n- one\n- two\n\n```\ncode\n```\n';
  assert.equal(wrapMarkdown(text, 120), text);
});

test('the words, the spaces inside a line and the order are kept: only a break replaces one space', () => {
  const text = `a  b ${PROSE} \`c  d\` [e  f](g h) ${PROSE}\n- ${PROSE} ${PROSE}\n> ${PROSE} ${PROSE}\n`;
  const out = wrap(text, 50);
  const words = (value) => value.replace(/^[ >-]+/gm, '').split(/\s+/).filter(Boolean);
  assert.deepEqual(words(out), words(text));
  assert.deepEqual(longLines(out, 50), []);
});

test('the Markdown files of this repository are left as they are when given back', () => {
  const root = join(import.meta.dirname, '..');
  for (const name of readdirSync(root).filter((entry) => entry.endsWith('.md'))) {
    const once = wrapMarkdown(readFileSync(join(root, name), 'utf8'), 120);
    assert.equal(wrapMarkdown(once, 120), once, name);
  }
});

test('a title opened after a destination protects its lines up to the blank line, whatever it holds', () => {
  for (const [opener, closer] of [['"', '"'], ["'", "'"], ['(', ')']]) {
    const first = `See [word](/docs ${opener}Step 2) Review`;
    const continuation = `Use this checklist ${PROSE}${closer}).`;
    const document = `${first}\n${continuation}\n\n${PROSE}\n`;
    const wrapped = wrap(document, 100).split('\n');
    assert.deepEqual(wrapped.slice(0, 2), [first, continuation]);
    assert.ok(wrapped.slice(3).every((line) => line.length <= 100), 'the paragraph after the blank line is broken');
    assert.ok(wrapped.length > 5);
  }
});

test('after a title opener the rest of the paragraph is left as it is, closed on its line or not', () => {
  for (const [opener, closer] of [['"', '"'], ["'", "'"], ['(', ')']]) {
    const lines = [`[word](/docs ${opener}Step 2${closer} ${PROSE} ${PROSE}`, `) ${PROSE} ${PROSE}`];
    const wrapped = wrap(`${lines.join('\n')}\n\n${PROSE} ${PROSE} ${PROSE}\n`, 100).split('\n');
    assert.deepEqual(wrapped.slice(0, 2), lines);
    assert.ok(wrapped.slice(3).every((line) => line.length <= 100), 'the paragraph after the blank line is broken');
    assert.ok(wrapped.length > 4);
  }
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
      const inside = construct.startsWith('[') || construct.startsWith('![') ? construct.slice(construct.indexOf('(') + 1) : construct;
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
