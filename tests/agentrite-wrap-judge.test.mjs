import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import MarkdownIt from 'markdown-it';
import { wrapMarkdown } from '../scripts/agentrite-wrap.mjs';

/**
 * The judge of what `wrapMarkdown` must not change: a Markdown parser, in CommonMark mode with tables. A document and
 * its output must render the same once white space is collapsed, and the output must not change when given back.
 */
const parser = new MarkdownIt('commonmark').enable('table');

function rendering(text) {
  return parser.render(text).replace(/\s+/g, ' ').replace(/> </g, '><').trim();
}

function assertJudged(text, width) {
  const once = wrapMarkdown(text, width);
  assert.equal(rendering(once), rendering(text), `the rendering changed at ${width}: ${JSON.stringify(text)}`);
  assert.equal(wrapMarkdown(once, width), once, `not stable at ${width}: ${JSON.stringify(text)}`);
}

const PROSE = Array(30).fill('word').join(' ');

const FIXED_DOCUMENTS = [
  '- > a\n  >     > literal\n> separate\n',
  `> 10. intro\n>\n>     > start\n>     ${PROSE}\n`,
  `> 10. intro\n>\n>     > ${PROSE}\n`,
  `> 10. intro\n>\n>     > start\n${PROSE}\n`,
  `- > > short\n- ${PROSE}\n`,
  `> - a\n\n  > > ${PROSE}\n`,
  `- > 10. > ${PROSE}\n`,
  `1. item\n\n       ${PROSE}\n`,
  `- a\n\n      ${PROSE}\n`,
  `# ${PROSE}\n    ${PROSE}\n`,
  `Title ${PROSE}\n===\n\n${PROSE}\n---\n`,
  `| a | ${PROSE} |\n|---|---|\n| ${PROSE} | b |\n`,
  `\`\`\`\n${PROSE}\n\`\`\`\n${PROSE}\n`,
  `    ${PROSE}\n\n${PROSE}\n`,
  `${PROSE}  \n${PROSE}\\\n${PROSE}\n`,
  `a \`code span with spaces ${PROSE}\` end\n`,
  `[link](http://x.y/a "title ${PROSE}") ${PROSE}\n`,
  `<https://example.com/a?${'b'.repeat(130)}> ${PROSE}\n`,
  `${PROSE} <b class="x y">tag</b> ${PROSE}\n`,
  `${'word'.repeat(40)} ${PROSE}\n`,
  `- <!-- x\n> <div>\n> <!-- y -->\n> > ${PROSE}\n`,
  `- <!-- ${PROSE}\n- - <p>${PROSE}\n> <div>${PROSE}\n> <!-- ${PROSE} --> ${PROSE}\n> > ${PROSE}\n`,
];

test('the fixed documents render the same after the breaking and are stable', () => {
  for (const text of FIXED_DOCUMENTS) {
    for (const width of [40, 100, 120]) assertJudged(text, width);
  }
});

const PREFIXES = [
  '', '> ', '>> ', '- ', '1. ', '10. ', '  ', '    ', '- > ', '> - ', '> 1. ', '>     > ', '  > ', '- - ', '   ',
  '> > ', '-  ', '1.  ', '>     ', '> 10. ', '- > > ', '      ',
];
const PARTS = [
  PROSE, 'short text', `a \`code span with spaces ${PROSE}\` end`, `[link](http://x.y/a b "title ${PROSE}")`,
  `${PROSE} <b class="x y">tag</b> ${PROSE}`, '', '```', '| a | b |', '|---|---|', 'Title', '===', '---', `- ${PROSE}`,
  `1. ${PROSE}`, `# ${PROSE}`, `${PROSE}\\`, `${PROSE}  `, `start \`${PROSE}`, `${PROSE}\` end`, `> ${PROSE}`,
  `<div>${PROSE}`, `[a]: http://x.y ${PROSE}`, `<!-- ${PROSE}`, `${PROSE} -->`, `<!-- ${PROSE} --> ${PROSE}`,
  `<pre>${PROSE}`, `${PROSE}</pre>`, '<script>', '</script>', '<style>', '</style>', '</div>', `<p>${PROSE}`,
  '<?php', '?>', '<![CDATA[', ']]>', '<!DOCTYPE html>',
];

/** A generator that gives the same numbers on every run, so that a failure can be reproduced. */
function generator(seed) {
  let state = seed;
  return (bound) => {
    state = (Math.imul(state, 1103515245) + 12345) & 0x7fffffff;
    return state % bound;
  };
}

test('generated documents of lists, quotes, code, tables and headings render the same and are stable', () => {
  const next = generator(7);
  for (let run = 0; run < 6000; run += 1) {
    const lines = Array.from(
      { length: 1 + next(6) },
      () => PREFIXES[next(PREFIXES.length)] + PARTS[next(PARTS.length)],
    );
    assertJudged(`${lines.join('\n')}\n`, 40 + next(80));
  }
});

test('the Markdown files at the root of this repository render the same and keep every line with a pipe', () => {
  const root = join(import.meta.dirname, '..');
  for (const name of readdirSync(root).filter((entry) => entry.endsWith('.md'))) {
    const text = readFileSync(join(root, name), 'utf8');
    assertJudged(text, 120);
    const kept = new Set(wrapMarkdown(text, 120).split('\n'));
    for (const line of text.split('\n').filter((entry) => entry.includes('|'))) {
      assert.ok(kept.has(line), `${name}: ${line}`);
    }
  }
});
