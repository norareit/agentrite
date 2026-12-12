import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { HARNESSES } from '../scripts/agentrite-harness.mjs';

// The sections and the table of HARNESSES.md, R1, R2 and R12 of unit 0161.
const HEADINGS = [
  'The files in the project',
  'Logging in',
  'Hosts',
  'Its version in the sandbox',
  'Running it',
  'What is particular to it',
];

/**
 * The lines of a document outside its fenced code blocks, since a `#` there is no heading.
 *
 * @param {string} text
 * @returns {string[]}
 */
function proseLines(text) {
  let fence;
  return text.split('\n').filter((line) => {
    const marker = /^\s*(```|~~~)/.exec(line)?.[1];
    if (marker !== undefined && (fence === undefined || fence === marker)) {
      fence = fence === undefined ? marker : undefined;
      return false;
    }
    return fence === undefined;
  });
}

/**
 * The lines before the first `##` heading, and each `##` section with its title and its lines.
 *
 * @returns {{ opening: string[], sections: { title: string, lines: string[] }[] }}
 */
function readDocument() {
  const text = readFileSync(join(import.meta.dirname, '..', 'HARNESSES.md'), 'utf8');
  const opening = [];
  const sections = [];
  for (const line of proseLines(text)) {
    const title = /^## (.+)$/.exec(line)?.[1];
    if (title !== undefined) sections.push({ title, lines: [] });
    else (sections.at(-1)?.lines ?? opening).push(line);
  }
  return { opening, sections };
}

test('HARNESSES.md has one section for each harness, in order, and no other', () => {
  const titles = readDocument().sections.map((section) => section.title);
  const expected = HARNESSES.map((harness) => harness.title);
  assert.deepEqual(titles, expected, `the sections of HARNESSES.md are ${titles.join(', ')}`);
});

test('each section of HARNESSES.md holds the six headings in their order', () => {
  for (const { title, lines } of readDocument().sections) {
    const headings = lines.flatMap((line) => /^### (.+)$/.exec(line)?.[1] ?? []);
    assert.deepEqual(headings, HEADINGS, `the headings of ${title} are ${headings.join(', ')}`);
  }
});

test('the table that opens HARNESSES.md names each harness, its name and its login', () => {
  const { opening } = readDocument();
  const start = opening.findIndex((line) => line.startsWith('|'));
  assert.notEqual(start, -1, 'HARNESSES.md has no table before its first section');
  const length = opening.slice(start).findIndex((line) => !line.startsWith('|'));
  const table = opening.slice(start, length === -1 ? undefined : start + length);
  const rows = table.slice(2).map((row) => row.split('|').slice(1, -1).map((cell) => cell.trim()));
  assert.deepEqual(
    rows.map(([title, name]) => [title, name]),
    HARNESSES.map((harness) => [harness.title, `\`${harness.name}\``]),
  );
  for (const [title, , login] of rows) assert.ok(login, `the table says no login for ${title}`);
});
