import assert from 'node:assert/strict';
import MarkdownIt from 'markdown-it';
import { wrapMarkdown } from '../scripts/agentrite-wrap.mjs';

/**
 * The judge of what `wrapMarkdown` must not change: a Markdown parser, in CommonMark mode with tables. A document and
 * its output must parse to the same tokens, with white space collapsed only in the running text of a paragraph, a
 * heading or another inline run, and never in code, raw HTML, a tag or an attribute, and the output must not change
 * when given back. Every line of a block that the parser gives a line range, such as a fence, a heading or a table,
 * must also come out byte for byte, in one run.
 */
const parser = new MarkdownIt('commonmark').enable('table');
const PROTECTED_BLOCKS = new Set(['fence', 'code_block', 'html_block', 'heading_open', 'table_open', 'hr']);

/** The tokens of an inline run, with a soft break as the space it stands for and the white space of text collapsed. */
function inlineTokens(children) {
  const merged = [];
  for (const child of children) {
    const isText = child.type === 'text' || child.type === 'softbreak';
    const text = child.type === 'softbreak' ? ' ' : child.content;
    const last = merged.at(-1);
    if (isText && last?.type === 'text') last.content += text;
    else if (isText) merged.push({ type: 'text', content: text });
    else merged.push(describe(child));
  }
  const collapse = (token) =>
    token.type === 'text' ? { type: 'text', content: token.content.replace(/\s+/g, ' ') } : token;
  return merged.map(collapse);
}

function describe(token) {
  const kept = { type: token.type, tag: token.tag, attrs: token.attrs, level: token.level, markup: token.markup };
  if (token.type === 'inline' || token.type === 'image') return { ...kept, children: inlineTokens(token.children) };
  return { ...kept, content: token.content, info: token.info };
}

/** What the parser makes of the text, with the white space of running text collapsed and all other as it is. */
export function rendering(text) {
  return JSON.stringify(parser.parse(text, {}).map(describe));
}

/** The line ranges of the blocks that must come out unchanged, as arrays of their lines. */
function protectedBlocks(text) {
  const lines = text.split('\n');
  return parser
    .parse(text, {})
    .filter((token) => token.map && PROTECTED_BLOCKS.has(token.type))
    .map((token) => lines.slice(token.map[0], token.map[1]));
}

function containsRun(lines, run, from) {
  for (let start = from; start + run.length <= lines.length; start += 1) {
    if (run.every((line, offset) => lines[start + offset] === line)) return start;
  }
  return -1;
}

export function changedBlock(text, once) {
  const output = once.split('\n');
  let from = 0;
  for (const run of protectedBlocks(text)) {
    const found = containsRun(output, run, from);
    if (found === -1) return run;
    from = found + run.length;
  }
  return null;
}

/** What the output of the text at the width gets wrong, as a sentence, and null when it gets nothing wrong. */
export function judgeDifference(text, width) {
  const once = wrapMarkdown(text, width);
  if (rendering(once) !== rendering(text)) return 'the rendering changed';
  const run = changedBlock(text, once);
  if (run !== null) return `a block changed: ${JSON.stringify(run)}`;
  if (wrapMarkdown(once, width) !== once) return 'not stable';
  return null;
}

export function assertJudged(text, width) {
  const difference = judgeDifference(text, width);
  assert.equal(difference, null, `${difference} at ${width}: ${JSON.stringify(text)}`);
}
