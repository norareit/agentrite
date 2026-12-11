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
const PARTS = ['Use it when', 'Set up', 'Steps'];
// The verbs, in the imperative, that the numbered steps open with.
const IMPERATIVES = new Set([
  'Approve', 'Compare', 'Connect', 'Continue', 'Cut', 'Do', 'End', 'Have', 'Leave', 'Merge', 'Move', 'Open', 'Replace',
  'Resume', 'Run', 'Set', 'Start', 'Tell', 'Write',
]);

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

// The numbered steps of a section outside fenced code, each without its number. A nested line is not one.
function numberedSteps(sectionLines) {
  let fence = null;
  const steps = [];
  for (const line of sectionLines) {
    const match = /^\s*```(\w*)/.exec(line);
    if (match) fence = fence === null ? match[1] : null;
    else if (fence === null && /^\d+\. /.test(line)) steps.push(line.replace(/^\d+\. /, ''));
  }
  return steps;
}

function tableRows(sectionLines) {
  return sectionLines
    .filter((line) => line.startsWith('|'))
    .slice(2)
    .map((line) => line.split(/(?<!\\)\|/).slice(1, -1).map((cell) => cell.trim()));
}

// R1, R3 and R4 to R12 of unit 0126, less the table of combinations: the sections, in order.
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

// R2 of unit 0157: the combinations are prose, each way after the base flow linked.
test('How the ways combine holds no table, and links to each way after the base flow', () => {
  const part = section('How the ways combine');
  assert.deepEqual(part.filter((line) => line.startsWith('|')), []);
  const targets = markdownLinks(part.join('\n')).map(({ target }) => target);
  for (const way of WAYS.slice(1)) {
    assert.ok(targets.includes(`#${headingAnchors(`## ${way}`)[0]}`), `${way} is linked`);
  }
});

// R3 and R8 of unit 0157: every way is described by the same three subheadings, in order.
test('each way holds the three subheadings, in order', () => {
  for (const way of WAYS) {
    const part = section(way);
    const subheadings = part.filter((line) => line.startsWith('### ')).map((line) => line.slice(4));
    assert.deepEqual(subheadings, PARTS, way);
  }
});

// R1 of unit 0157
test('the title is Workflows', () => {
  assert.equal(text.split('\n')[0], '# Workflows');
});

// R4 of unit 0157: a step tells the reader what to do.
test('each numbered step opens with a verb in the imperative', () => {
  const groups = [
    ...WAYS.map((way) => {
      const part = section(way);
      return [way, part.slice(part.indexOf('### Steps') + 1)];
    }),
    ['Combinations', section('Combinations')],
  ];
  for (const [name, part] of groups) {
    const steps = numberedSteps(part);
    assert.ok(steps.length > 0, `${name} holds numbered steps`);
    for (const step of steps) {
      assert.ok(IMPERATIVES.has(step.split(/[ ,]/)[0]), `${name}: ${step}`);
    }
  }
});

test('numberedSteps counts a numbered line outside fenced code and not a nested one', () => {
  const sectionLines = ['1. Run it:', '', '   ```sh', '2. not a step', '   ```', '', '   1. nested', '2. Merge it'];
  assert.deepEqual(numberedSteps(sectionLines), ['Run it:', 'Merge it']);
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
