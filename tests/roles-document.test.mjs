import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { isDeepStrictEqual } from 'node:util';
import { ROLE_NAMES } from '../scripts/agentrite-roles.mjs';
import { headings } from './markdown.mjs';

const root = join(import.meta.dirname, '..');

const GROUPS = ['The core roles', 'The optional roles'];

// R4 of unit 0215: the parts of every role's section, in order.
const PARTS = [
  'When it runs',
  'What it is given and what it produces',
  'What it may change',
  'The status it sets',
  'The model for it',
];

const rolesText = readFileSync(join(root, 'ROLES.md'), 'utf-8');

// The `##` sections of a text, each with its `###` headings and each of those with its `####` headings.
function outline(text = rolesText) {
  const groups = [];
  for (const { level, title } of headings(text)) {
    if (level === 2) groups.push({ title, roles: [] });
    if (level === 3) groups.at(-1).roles.push({ title, parts: [] });
    if (level === 4) groups.at(-1).roles.at(-1).parts.push(title);
  }
  return groups;
}

function rolesOf(groupTitle) {
  return outline().find(({ title }) => title === groupTitle)?.roles ?? [];
}

// Every role's section of a text, by its title.
function sectionTitles(text) {
  return outline(text).flatMap(({ roles }) => roles.map(({ title }) => title));
}

// R12 of unit 0215: a section put elsewhere, as after the closing heading, is a role's section too.
test('a section of a role outside the two groups counts as a section', () => {
  const text = ['## The core roles', '### planner', '## Replacing and adding roles', '### phantom'].join('\n');
  assert.deepEqual(sectionTitles(text), ['planner', 'phantom']);
});

// R3 of unit 0215.
test('ROLES.md holds the overview, the two groups of roles and the closing section, in order', () => {
  assert.deepEqual(
    outline().map(({ title }) => title),
    ['Overview', ...GROUPS, 'Replacing and adding roles'],
  );
});

// R3 of unit 0215.
test('ROLES.md gives the core roles in the order of their stages', () => {
  assert.deepEqual(
    rolesOf('The core roles').map(({ title }) => title),
    ROLE_NAMES,
  );
});

// R12 of unit 0215: a role the kit ships and the document leaves out, or the other way round, fails.
test('ROLES.md has one section for each file under roles/, and no other', () => {
  const files = readdirSync(join(root, 'roles')).map((file) => file.replace(/\.md$/, ''));
  assert.deepEqual(sectionTitles(rolesText).toSorted(), files.toSorted());
});

// The roles of a text whose section does not hold the five parts, in order.
function incompleteRoles(text) {
  return outline(text)
    .filter(({ title }) => GROUPS.includes(title))
    .flatMap(({ roles }) => roles)
    .filter(({ parts }) => !isDeepStrictEqual(parts, PARTS))
    .map(({ title }) => title);
}

// R12 of unit 0215.
test('a section of a role outside the two groups is held to the five parts', () => {
  const text = ['## Replacing and adding roles', '### review-merger', '#### When it runs'].join('\n');
  assert.deepEqual(incompleteRoles(text), ['review-merger']);
});

// R4 and R12 of unit 0215.
test('every section of a role in ROLES.md holds the five parts, in order', () => {
  assert.ok(sectionTitles(rolesText).length > 0, 'ROLES.md holds sections of roles');
  assert.deepEqual(incompleteRoles(rolesText), []);
});
