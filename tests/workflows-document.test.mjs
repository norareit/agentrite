import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { headingAnchors, markdownLinks } from './document-links.mjs';

const root = join(import.meta.dirname, '..');
const text = readFileSync(join(root, 'WORKFLOWS.md'), 'utf-8');

const WAYS = [
  'The base flow',
  'With the sandbox',
  'With the orchestrator',
  'With variants',
  'With several reviewers',
  "With roles and a definition of the project's own",
  'Two agents on one unit',
  'The sandbox without the change process',
];
const PARTS = ['What it gives you', 'What the project sets up', 'One unit, from approval to merge', 'Combines with'];

// The lines of the document outside fenced code, each with the language its fence marks when inside one.
function lines() {
  let fence = null;
  return text.split('\n').map((line) => {
    const match = /^\s*```(\w*)/.exec(line);
    if (match) {
      fence = fence === null ? match[1] : null;
      return { line, fence: 'fence' };
    }
    return { line, fence };
  });
}

function headings(level) {
  return lines()
    .filter(({ line, fence }) => fence === null && line.startsWith(`${'#'.repeat(level)} `))
    .map(({ line }) => line.slice(level + 1));
}

// The text of the section of a `##` heading, up to the next `##` heading outside fenced code.
function section(heading) {
  const all = lines();
  const start = all.findIndex(({ line, fence }) => fence === null && line === `## ${heading}`);
  const rest = all.slice(start + 1);
  const end = rest.findIndex(({ line, fence }) => fence === null && line.startsWith('## '));
  return rest.slice(0, end === -1 ? undefined : end).map(({ line }) => line);
}

function tableRows(sectionLines) {
  return sectionLines
    .filter((line) => line.startsWith('|'))
    .slice(2)
    .map((line) => line.split(/(?<!\\)\|/).slice(1, -1).map((cell) => cell.trim()));
}

// R1, R3 and R4 to R12 of unit 0126: the sections, in order.
test('WORKFLOWS.md holds the two tables, the eight ways and the combinations as sections, in order', () => {
  assert.deepEqual(headings(2), ['The ways', 'How the ways combine', ...WAYS, 'Combinations']);
});

// R3 of unit 0126: the table of the ways comes first and links to each way's section.
test('the table of the ways has a row per way, each linking to its section', () => {
  const rows = tableRows(section('The ways'));
  assert.equal(rows.length, WAYS.length);
  const anchors = headingAnchors(text);
  rows.forEach((cells, index) => {
    const [link] = markdownLinks(cells.at(-1));
    assert.equal(link.target, `#${headingAnchors(`## ${WAYS[index]}`)[0]}`);
    assert.ok(anchors.includes(link.target.slice(1)), `${link.target} is a heading`);
  });
});

// R3 of unit 0126: the table of combinations names the seven ways after the base flow and gives a reason for each No.
test('the table of combinations has seven rows and columns, and a reason for each No', () => {
  const part = section('How the ways combine');
  const header = part.find((line) => line.startsWith('|')).split('|').slice(1, -1);
  assert.equal(header.length, 8);
  const rows = tableRows(part);
  assert.equal(rows.length, 7);
  for (const cells of rows) {
    assert.equal(cells.length, 8);
    for (const cell of cells.filter((value) => value.startsWith('No'))) {
      assert.ok(cell.length > 'No'.length + 2, `${cell} gives no reason`);
    }
  }
});

// R2 of unit 0126: every way is described by the same four parts.
test('each way holds the same four parts, in order', () => {
  for (const way of WAYS) {
    const part = section(way);
    const subheadings = part.filter((line) => line.startsWith('### ')).map((line) => line.slice(4));
    assert.deepEqual(subheadings, PARTS, way);
  }
});

// R16 of unit 0126: a command is given as a project that installed the kit runs it.
test('every command of the kit is written as npx agentrite', () => {
  assert.ok(!text.includes('npm run kit'), 'the document holds npm run kit');
  assert.ok(!text.includes('node_modules/agentrite/scripts/agentrite.mjs'), 'the document holds the script path');
  const commands = lines().filter(({ fence }) => fence === 'sh').map(({ line }) => line);
  assert.ok(commands.some((line) => line.includes('npx agentrite ')), 'a block runs the kit');
  for (const line of commands.filter((value) => /\bagentrite\b/.test(value) && !value.includes('node_modules'))) {
    assert.match(line, /npx agentrite|agentrite\.json|\.agentrite/, line);
  }
});

// R16 of unit 0126: a link reads the same in the package, on GitHub and on the website.
test('no link leaves the root of the package', () => {
  for (const { target } of markdownLinks(text)) {
    assert.ok(!/^(\.\.\/|\/|https:\/\/github\.com\/norareit\/agentrite\/blob\/)/.test(target), target);
  }
});
