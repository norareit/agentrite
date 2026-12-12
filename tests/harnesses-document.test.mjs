import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { HARNESSES } from '../scripts/agentrite-harness.mjs';
import { firstTableRows, headings, sections } from './markdown.mjs';

// The sections and the table of HARNESSES.md, R1, R2 and R12 of unit 0161.
const HEADINGS = [
  'The files in the project',
  'Logging in',
  'Hosts',
  'Its version in the sandbox',
  'Running it',
  'What is particular to it',
];

const document = sections(readFileSync(join(import.meta.dirname, '..', 'HARNESSES.md'), 'utf8'));

test('HARNESSES.md has one section for each harness, in order, and no other', () => {
  const titles = document.sections.map((section) => section.title);
  const expected = HARNESSES.map((harness) => harness.title);
  assert.deepEqual(titles, expected, `the sections of HARNESSES.md are ${titles.join(', ')}`);
});

test('each section of HARNESSES.md holds the six headings in their order', () => {
  for (const { title, text } of document.sections) {
    const found = headings(text)
      .filter((heading) => heading.level === 3)
      .map((heading) => heading.title);
    assert.deepEqual(found, HEADINGS, `the headings of ${title} are ${found.join(', ')}`);
  }
});

test('the table that opens HARNESSES.md names each harness, its name and its login', () => {
  const rows = firstTableRows(document.opening);
  assert.equal(rows.length, HARNESSES.length, 'the table before the first section has not one row per harness');
  HARNESSES.forEach((harness, index) => {
    const [title, name, login] = rows[index];
    assert.deepEqual([title, name], [harness.title, `\`${harness.name}\``], `the row of ${harness.title} is wrong`);
    assert.ok(login, `the table says no login for ${harness.title}`);
  });
});
