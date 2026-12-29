import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { headingAnchors, linkedName, linkFaults, markdownLinks, missingDocuments } from './document-links.mjs';
import { firstTableRows } from './markdown.mjs';

const root = join(import.meta.dirname, '..');

// The documents whose links to one another are judged, R26 of unit 0094 and R16 of unit 0126, and
// R12 of unit 0161, and R12 of unit 0215.
const DOCUMENTS = [
  'README.md',
  'COMMANDS.md',
  'ORCHESTRATOR.md',
  'SETUP.md',
  'WORKFLOWS.md',
  'SANDBOX.md',
  'HARNESSES.md',
  'CONTRIBUTING.md',
  'EXTENSIONS.md',
  'CONTRACTS.md',
  'ROLES.md',
];

test('a heading is anchored as GitHub anchors it', () => {
  const text = ["# The project's settings", '', '## What .orchestrator holds', '### `agentrite run`'].join('\n');
  assert.deepEqual(headingAnchors(text), ['the-projects-settings', 'what-orchestrator-holds', 'agentrite-run']);
});

test('a heading that repeats an earlier one is anchored with a number', () => {
  const text = ['## Options', '## Options', '## Options'].join('\n');
  assert.deepEqual(headingAnchors(text), ['options', 'options-1', 'options-2']);
});

test('a line inside a fenced code block is not a heading', () => {
  const text = ['## Git hooks', '```sh', '# agentrite: commit-msg hook', '```', '~~~', '# not either', '~~~'].join(
    '\n',
  );
  assert.deepEqual(headingAnchors(text), ['git-hooks']);
});

test('the links of a text are those outside fenced code and inline code', () => {
  const text = [
    'See [the sandbox](SANDBOX.md) and `[not a link](README.md)`.',
    '```md',
    '[nor this](COMMANDS.md)',
    '```',
    '[`SANDBOX.md`](SANDBOX.md#running-a-unit), and [a text that',
    'wraps](#the-name).',
  ].join('\n');
  assert.deepEqual(markdownLinks(text), [
    { text: 'the sandbox', target: 'SANDBOX.md' },
    { text: '`SANDBOX.md`', target: 'SANDBOX.md#running-a-unit' },
    { text: 'a text that\nwraps', target: '#the-name' },
  ]);
});

test('a link to a heading that the named document holds is no fault', () => {
  const documents = {
    'README.md': '# AgentRite\n\nSee [run](COMMANDS.md#agentrite-run) and [the name](#the-name).\n\n## The name\n',
    'COMMANDS.md': '# Commands\n\n### agentrite run\n\nBack to [the README](README.md).\n',
  };
  assert.deepEqual(linkFaults(documents, DOCUMENTS), []);
});

test('a link to another file or to an address is not judged', () => {
  const documents = {
    'README.md': '[releasing](RELEASING.md#steps) and [npm](https://www.npmjs.com/#nowhere) and ![x](d/x.svg)\n',
  };
  assert.deepEqual(linkFaults(documents, DOCUMENTS), []);
});

test('a fault names the document, the link and the heading not found', () => {
  const documents = {
    'README.md': '# AgentRite\n\n[run](COMMANDS.md#agentrite-ran) and [gone](#the-nam)\n',
    'COMMANDS.md': '# Commands\n\n### agentrite run\n',
  };
  assert.deepEqual(linkFaults(documents, DOCUMENTS), [
    'README.md: [run](COMMANDS.md#agentrite-ran) finds no heading agentrite-ran in COMMANDS.md',
    'README.md: [gone](#the-nam) finds no heading the-nam in README.md',
  ]);
});

test('a fault names a document of the set that does not exist', () => {
  const documents = { 'README.md': '[setting up](SETUP.md#on-a-fresh-clone) and [setup](SETUP.md)\n' };
  assert.deepEqual(linkFaults(documents, DOCUMENTS), [
    'README.md: [setting up](SETUP.md#on-a-fresh-clone) finds no document SETUP.md',
    'README.md: [setup](SETUP.md) finds no document SETUP.md',
  ]);
});

// R12 of unit 0215: another way of writing a path names the same document.
test('a link with a path written from ./ is judged as the document it names', () => {
  const documents = { 'SETUP.md': '[roles](./ROLES.md#nowhere)\n', 'ROLES.md': '# Roles\n' };
  assert.deepEqual(linkFaults(documents, ['SETUP.md', 'ROLES.md']), [
    'SETUP.md: [roles](./ROLES.md#nowhere) finds no heading nowhere in ROLES.md',
  ]);
});

// R12 of unit 0215: a mistyped name is no name of the set, so linkFaults does not judge it.
test('a link to a Markdown file that does not exist is a fault', () => {
  const documents = { 'SETUP.md': '[a](ROLSE.md) [b](./ROLES.md#x) [c](#y) [d](https://x.dev/Z.md) [e](logo.svg)\n' };
  assert.deepEqual(missingDocuments(documents, (path) => path === 'ROLES.md'), [
    'SETUP.md: [a](ROLSE.md) finds no file ROLSE.md',
  ]);
});

// R26 of unit 0094: a section renamed or moved leaves no link that leads to the top of a page or nowhere.
test('every link between the documents, and to a section of one, resolves', () => {
  const documents = Object.fromEntries(
    DOCUMENTS.filter((name) => existsSync(join(root, name))).map((name) => [
      name,
      readFileSync(join(root, name), 'utf-8'),
    ]),
  );
  const exists = (path) => existsSync(join(root, path));
  const faults = [...linkFaults(documents, DOCUMENTS), ...missingDocuments(documents, exists)];
  assert.deepEqual(faults, [], faults.join('\n'));
});

// The files that the links of ROLES.md name, but for itself and addresses.
function rolesTargets(text) {
  return markdownLinks(text)
    .map((link) => link.target.split('#')[0])
    .filter((path) => path !== '' && !path.startsWith('https:'))
    .map((path) => linkedName(path, 'ROLES.md'));
}

// What is wrong with the links of ROLES.md, and with those of `documents` to it.
function rolesFaults(documents) {
  const names = ['ROLES.md', ...new Set(rolesTargets(documents['ROLES.md']))];
  const outgoing = linkFaults(documents, names).filter((fault) => fault.startsWith('ROLES.md:'));
  const incoming = linkFaults(documents, ['ROLES.md']).filter((fault) => !fault.startsWith('ROLES.md:'));
  return [...outgoing, ...incoming];
}

// R12 of unit 0215: a document outside the set may link to ROLES.md too.
test('a broken link to ROLES.md is a fault from a document outside the set', () => {
  const documents = { 'ROLES.md': '# Roles\n', 'standards.md': '[r](ROLES.md#nowhere)\n' };
  assert.deepEqual(rolesFaults(documents), [
    'standards.md: [r](ROLES.md#nowhere) finds no heading nowhere in ROLES.md',
  ]);
});

// R12 of unit 0215: the test of the set judges headings only in its documents. Here every file that ROLES.md
// names has to exist, with the heading it names, and every document at the root is judged on its links to ROLES.md.
test('every link of ROLES.md, and every link to it from a document at the root, resolves', () => {
  const read = (name) => readFileSync(join(root, name), 'utf-8');
  const atRoot = readdirSync(root).filter((name) => name.endsWith('.md'));
  const names = [...new Set([...atRoot, ...rolesTargets(read('ROLES.md'))])];
  const found = names.filter((name) => existsSync(join(root, name)));
  const documents = Object.fromEntries(found.map((name) => [name, read(name)]));
  const faults = rolesFaults(documents);
  assert.deepEqual(faults, [], faults.join('\n'));
});

// The sections of COMMANDS.md that are of no command.
const OTHER_SECTIONS = ['The JSON documents', 'Exit statuses'];

// The forms of each command as the first block of its section in COMMANDS.md gives them, a line that continues a form
// joined to it, with the anchor of the section.
function commandForms(text) {
  const sections = text.split(/^## /m).slice(1);
  return sections
    .filter((section) => !OTHER_SECTIONS.includes(section.split('\n')[0]))
    .flatMap((section) => {
      const [heading] = section.split('\n');
      const block = /^```sh\n([\s\S]*?)^```/m.exec(section)[1];
      const forms = block
        .replace(/\n[ \t]+/g, ' ')
        .split('\n')
        .filter((line) => line !== '');
      return forms.map((form) => ({ form, anchor: headingAnchors(`## ${heading}`)[0] }));
    });
}

// R5 of unit 0094: a short reference of every command, before the first command's section.
test('COMMANDS.md opens with a table of every form of every command, in the order of the sections', () => {
  const text = readFileSync(join(root, 'COMMANDS.md'), 'utf-8');
  assert.ok(text.indexOf('\n| ') < text.indexOf('\n## '), 'the table stands before the first section');
  const forms = commandForms(text);
  const rows = firstTableRows(text);
  assert.deepEqual(
    rows.map(([synopsis]) => synopsis),
    forms.map(({ form }) => `\`${form.replaceAll('|', '\\|')}\``),
  );
  rows.forEach(([, what, section], index) => {
    assert.ok(what.replaceAll('`', '').length <= 60, `${what} is longer than 60 characters`);
    assert.match(section, new RegExp(`^\\[[^\\]]+\\]\\(#${forms[index].anchor}\\)$`));
  });
});
