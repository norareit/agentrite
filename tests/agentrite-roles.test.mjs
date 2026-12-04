import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { test } from 'node:test';
import { harnessesWithAgent, plannedFiles, wrapperDirectories } from '../scripts/agentrite-harness.mjs';
import {
  isKitWrapper,
  isWrapperBody,
  openingWords,
  parseRoleFrontMatter,
  readRoles,
  ROLE_NAMES,
  wrapperBody,
  wrapWords,
} from '../scripts/agentrite-roles.mjs';
import { installKit, KIT_SETTINGS } from './installed-kit.mjs';

// The roles of the default file, which the kit's role files are for: the four it requires and the review-merger.
const KIT_ROLE_NAMES = Object.keys(KIT_SETTINGS.roles);
import { temporaryDirectory } from './temporary-directory.mjs';

// The folded block under `description: >-`, as the string a YAML parser reads from it: its lines without their
// indentation, joined by single spaces.
function unfoldedDescription(wrapper) {
  const block = wrapper.match(/^description: >-\n((?: {2}\S.*\n)+)/m);
  assert.ok(block, 'the wrapper has no folded description');
  return block[1]
    .trimEnd()
    .split('\n')
    .map((line) => line.slice(2))
    .join(' ');
}

function bodyOf(wrapper) {
  return wrapper.slice(wrapper.lastIndexOf('---\n') + 4).trim();
}

test('wrapWords leaves a text shorter than the width on one line', () => {
  assert.deepEqual(wrapWords('one two three', 20, ''), ['one two three']);
});

test('wrapWords breaks at the last space that fits, and no line is longer than the width', () => {
  assert.deepEqual(wrapWords('one two three four', 9, ''), ['one two', 'three', 'four']);
  assert.deepEqual(wrapWords('one two three four', 13, ''), ['one two three', 'four']);
});

test('wrapWords starts every line with the indent, which counts toward the width', () => {
  assert.deepEqual(wrapWords('one two three four', 9, '  '), ['  one two', '  three', '  four']);
  assert.deepEqual(wrapWords('one two three four', 8, '  '), ['  one', '  two', '  three', '  four']);
});

test('wrapWords keeps a word longer than the width whole, on a line of its own', () => {
  assert.deepEqual(wrapWords('a `node_modules/some/long/path.md` b', 10, ''), [
    'a',
    '`node_modules/some/long/path.md`',
    'b',
  ]);
});

test('wrapWords loses nothing: its lines joined by single spaces are the text', () => {
  const text = 'Reviews a finished change unit for spec conformance, plan fidelity and code quality.';
  for (const width of [10, 25, 40, 120]) {
    const lines = wrapWords(text, width, '    ');
    assert.equal(lines.map((line) => line.slice(4)).join(' '), text);
  }
});

// Unit 0054, R6: the front matter of a role file.

const FOLDED = '---\ndescription: >-\n  Builds a unit\n  and keeps it true.\n---\n\n# Implementer\n';

const descriptionOf = (text) => parseRoleFrontMatter(text).description;

test('parseRoleFrontMatter reads the description on one line, trimmed', () => {
  assert.equal(descriptionOf('---\ndescription: Builds a unit.\n---\n\n# Role\n'), 'Builds a unit.');
  assert.equal(descriptionOf('---\ndescription:   Builds a unit.  \n---\n'), 'Builds a unit.');
});

test('parseRoleFrontMatter reads the folded form as one line, joined by spaces', () => {
  assert.equal(descriptionOf(FOLDED), 'Builds a unit and keeps it true.');
  assert.equal(descriptionOf('---\ndescription: >-\n  One line only.  \n---\n'), 'One line only.');
});

test('parseRoleFrontMatter reads both forms with CRLF line ends', () => {
  assert.equal(descriptionOf(FOLDED.replaceAll('\n', '\r\n')), 'Builds a unit and keeps it true.');
  assert.equal(descriptionOf('---\r\ndescription: Builds.\r\n---\r\n'), 'Builds.');
});

test('parseRoleFrontMatter takes the line parallelizable after the description of either form', () => {
  for (const [text, description] of [
    ['---\ndescription: Builds.\nparallelizable: true\n---\n', 'Builds.'],
    [
      '---\ndescription: >-\n  Builds a unit\n  and keeps it.\nparallelizable: true\n---\n',
      'Builds a unit and keeps it.',
    ],
    ['---\r\ndescription: Builds.\r\nparallelizable: true\r\n---\r\n', 'Builds.'],
  ]) {
    assert.deepEqual(parseRoleFrontMatter(text), { description, parallelizable: true }, text);
  }
  assert.deepEqual(parseRoleFrontMatter('---\ndescription: Builds.\nparallelizable: false\n---\n'), {
    description: 'Builds.',
    parallelizable: false,
  });
});

test('parseRoleFrontMatter reads a role without the line as not parallelizable', () => {
  const description = 'Builds a unit and keeps it true.';
  assert.deepEqual(parseRoleFrontMatter(FOLDED), { description, parallelizable: false });
});

test('parseRoleFrontMatter refuses another value of parallelizable, naming the values it takes', () => {
  for (const value of ['yes', 'True', '', '>-']) {
    assert.deepEqual(parseRoleFrontMatter(`---\ndescription: Builds.\nparallelizable: ${value}\n---\n`), {
      fault: `gives parallelizable: ${value}, and the line takes true or false`,
    });
  }
});

test('parseRoleFrontMatter refuses a text with front matter not in one of the forms', () => {
  for (const text of [
    '',
    '# Implementer\n',
    '\n---\ndescription: Builds.\n---\n',
    '---\ndescription: Builds.\n',
    '---\n---\n',
    '---\nname: implementer\n---\n',
    '---\ndescription: Builds.\nmode: all\n---\n',
    '---\nmode: all\ndescription: Builds.\n---\n',
    '---\nparallelizable: true\ndescription: Builds.\n---\n',
    '---\nparallelizable: true\n---\n',
    '---\ndescription: Builds.\nparallelizable: true\nmode: all\n---\n',
    '---\ndescription:\n---\n',
    '---\ndescription:   \n---\n',
    '---\ndescription: >-\n---\n',
    '---\ndescription: >-\nparallelizable: true\n---\n',
    '---\ndescription: >-\n Builds.\n---\n',
    '---\ndescription: >-\n    Builds.\n---\n',
    '---\ndescription: >-\n  Builds.\n\n  More.\n---\n',
    '---\ndescription: >-\n  Builds.\n  \n---\n',
    '---\n\ndescription: Builds.\n---\n',
    '---\ndescription: Builds.\n  More.\n---\n',
  ]) {
    const result = parseRoleFrontMatter(text);
    assert.ok('fault' in result && result.fault.startsWith('has no front matter'), JSON.stringify(text));
  }
});

// The description of each fixture, the wrappers the kit wrote before the descriptions moved into the role files.
function fixtureDescription(name) {
  return unfoldedDescription(readFileSync(new URL(`./fixtures/claude-agents/${name}.md`, import.meta.url), 'utf-8'));
}

test('each kit role file opens with its description in the folded form, as its wrapper holds it', () => {
  for (const name of KIT_ROLE_NAMES) {
    const text = readFileSync(new URL(`../roles/${name}.md`, import.meta.url), 'utf-8');
    assert.equal(parseRoleFrontMatter(text).description, fixtureDescription(name), name);
    const block = readFileSync(new URL(`./fixtures/claude-agents/${name}.md`, import.meta.url), 'utf-8').match(
      /^description: >-\n(?: {2}\S.*\n)+/m,
    )[0];
    assert.ok(text.startsWith(`---\n${block}parallelizable: ${name === 'reviewer'}\n---\n`), name);
  }
});

// A project with the kit installed, and a file of its own at each of `files`, with what it holds.
function projectWith(testContext, files = {}) {
  const base = temporaryDirectory(testContext, 'agentrite-roles-');
  installKit(base);
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(base, path)), { recursive: true });
    writeFileSync(join(base, path), content);
  }
  return base;
}

const OWN_REVIEWER = '---\ndescription: Reviews as this project does.\n---\n\n# Our reviewer\n';

test(
  'readRoles reads the kit files of a project with the kit installed, in the order of the roles',
  (testContext) => {
    const roles = readRoles(projectWith(testContext), KIT_SETTINGS.roles);
    assert.deepEqual(
      roles,
      KIT_ROLE_NAMES.map((name) => ({
        name,
        path: `node_modules/agentrite/roles/${name}.md`,
        description: fixtureDescription(name),
        parallelizable: name === 'reviewer',
      })),
    );
  },
);

test('readRoles gives each of two roles that share a file that file and its description', (testContext) => {
  const base = projectWith(testContext, { 'rules/both.md': '---\ndescription: Specifies and plans.\n---\n' });
  const roles = readRoles(base, { ...KIT_SETTINGS.roles, specifier: 'rules/both.md', planner: 'rules/both.md' });
  assert.deepEqual(roles.slice(0, 2), [
    { name: 'specifier', path: 'rules/both.md', description: 'Specifies and plans.', parallelizable: false },
    { name: 'planner', path: 'rules/both.md', description: 'Specifies and plans.', parallelizable: false },
  ]);
});

test('readRoles refuses a role file without front matter, naming the file and the form it must have', (testContext) => {
  const base = projectWith(testContext, { 'rules/reviewer.md': '# Our reviewer\n' });
  assert.throws(() => readRoles(base, { ...KIT_SETTINGS.roles, reviewer: 'rules/reviewer.md' }), {
    message:
      'rules/reviewer.md has no front matter that a role file must open with. It must be a line ---, then either ' +
      'the line description: <text>, or the line description: >- followed by the text on lines indented by two ' +
      'spaces, then optionally the line parallelizable: true or parallelizable: false, then a line ---',
  });
});

// Unit 0056, R4, R5, R7
test('readRoles gives the kit roles and then an extra role with its path and description', (testContext) => {
  const base = projectWith(testContext, { 'rules/auditor.md': '---\ndescription: Audits a unit.\n---\n\n# Auditor\n' });
  const roles = readRoles(base, { ...KIT_SETTINGS.roles, auditor: 'rules/auditor.md' });
  assert.deepEqual(
    roles.map((role) => role.name),
    [...KIT_ROLE_NAMES, 'auditor'],
  );
  assert.deepEqual(roles[KIT_ROLE_NAMES.length], {
    name: 'auditor',
    path: 'rules/auditor.md',
    description: 'Audits a unit.',
    parallelizable: false,
  });
});

test('readRoles refuses an extra role file without front matter, naming the file', (testContext) => {
  const base = projectWith(testContext, { 'rules/auditor.md': '# Auditor\n' });
  assert.throws(() => readRoles(base, { ...KIT_SETTINGS.roles, auditor: 'rules/auditor.md' }), {
    message: /^rules\/auditor\.md has no front matter that a role file must open with\./,
  });
});

test('readRoles refuses a role file it cannot read, naming it and the error', (testContext) => {
  const base = projectWith(testContext);
  mkdirSync(join(base, 'rules', 'reviewer.md'), { recursive: true });
  assert.throws(
    () => readRoles(base, { ...KIT_SETTINGS.roles, reviewer: 'rules/reviewer.md' }),
    (error) => {
      assert.ok(error.message.startsWith('cannot read rules/reviewer.md: '), error.message);
      assert.match(error.message, /EISDIR/);
      return true;
    },
  );
});

// Unit 0054, R7, R9: the wrappers from the role files the settings give.

function fixture(harness, name) {
  return readFileSync(new URL(`./fixtures/${harness}-agents/${name}.md`, import.meta.url), 'utf-8');
}

test('plannedFiles of both harnesses, from the kit role files, is the ten fixtures byte for byte', (testContext) => {
  const roles = readRoles(projectWith(testContext), KIT_SETTINGS.roles);
  assert.deepEqual(
    plannedFiles(['claude', 'opencode'], roles).map(({ path, content }) => ({ path, content })),
    ['claude', 'opencode'].flatMap((harness) =>
      KIT_ROLE_NAMES.map((name) => ({ path: `.${harness}/agents/${name}.md`, content: fixture(harness, name) })),
    ),
  );
  assert.deepEqual(
    plannedFiles(['opencode'], roles).map((file) => file.path),
    KIT_ROLE_NAMES.map((name) => `.opencode/agents/${name}.md`),
  );
});

test(
  'a role whose file is replaced gets a wrapper with that file description and a body naming its path',
  (testContext) => {
    const base = projectWith(testContext, { 'rules/reviewer.md': OWN_REVIEWER });
    const roles = readRoles(base, { ...KIT_SETTINGS.roles, reviewer: 'rules/reviewer.md' });
    const files = plannedFiles(['claude', 'opencode'], roles);
    const body =
      'Read `rules/reviewer.md` in the project root and follow it. It is your instruction; this file holds none of ' +
      'its own.\n';
    assert.equal(
      files.find((file) => file.path === '.claude/agents/reviewer.md').content,
      `---\nname: reviewer\ndescription: >-\n  Reviews as this project does.\n---\n\n${body}`,
    );
    assert.equal(
      files.find((file) => file.path === '.opencode/agents/reviewer.md').content,
      `---\ndescription: >-\n  Reviews as this project does.\nmode: all\n---\n\n${body}`,
    );
    for (const name of ['specifier', 'planner', 'implementer']) {
      assert.equal(files.find((file) => file.path === `.claude/agents/${name}.md`).content, fixture('claude', name));
    }
  },
);

test('two roles that share a file both get wrappers with its description, each naming the file', (testContext) => {
  const base = projectWith(testContext, { 'rules/reviewer.md': OWN_REVIEWER });
  const shared = { ...KIT_SETTINGS.roles, implementer: 'rules/reviewer.md', reviewer: 'rules/reviewer.md' };
  const roles = readRoles(base, shared);
  for (const name of ['implementer', 'reviewer']) {
    const wrapper = plannedFiles(['claude'], roles).find((file) => file.path === `.claude/agents/${name}.md`).content;
    assert.equal(unfoldedDescription(wrapper), 'Reviews as this project does.', name);
    assert.match(wrapper, new RegExp(`^name: ${name}$`, 'm'));
    assert.match(bodyOf(wrapper), /^Read `rules\/reviewer\.md` in the project root/);
  }
});

test('no line of a planned wrapper is over 120 characters, and its body names the role file', (testContext) => {
  const roles = readRoles(projectWith(testContext), KIT_SETTINGS.roles);
  for (const file of plannedFiles(['claude', 'opencode'], roles)) {
    const name = file.path.replace(/^.*\//, '').replace(/\.md$/, '');
    for (const line of file.content.split('\n')) {
      assert.ok(line.length <= 120, `${file.path} holds a line of ${line.length} characters`);
    }
    assert.equal(unfoldedDescription(file.content), fixtureDescription(name), file.path);
    assert.equal(
      bodyOf(file.content).split('\n').join(' '),
      `Read \`node_modules/agentrite/roles/${name}.md\` in the project root and follow it. ` +
        'It is your instruction; this file holds none of its own.',
      file.path,
    );
  }
});

test('wrapperDirectories gives the directory of each harness, in the order given', () => {
  assert.deepEqual(wrapperDirectories(['opencode', 'claude']), ['.opencode/agents', '.claude/agents']);
  assert.deepEqual(wrapperDirectories(['claude']), ['.claude/agents']);
});

const script = join(import.meta.dirname, '..', 'scripts', 'agentrite-roles.mjs');
const scripts = join(import.meta.dirname, '..', 'scripts');
const root = join(import.meta.dirname, '..');

test('the module run by itself prints nothing and writes nothing', (testContext) => {
  const base = temporaryDirectory(testContext, 'agentrite-roles-');

  for (const args of [[], ['claude'], ['claude', 'opencode']]) {
    const result = spawnSync(process.execPath, [script, ...args], { cwd: base, encoding: 'utf-8' });

    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, '');
    assert.equal(result.stderr, '');
  }
  assert.deepEqual(readdirSync(base), []);
});

test('the package has one command, agentrite', () => {
  const manifest = JSON.parse(readFileSync(join(root, 'package.json'), 'utf-8'));

  assert.deepEqual(manifest.bin, { agentrite: 'scripts/agentrite.mjs' });
});

test('no file under scripts/ has a shebang but the commands the package has', () => {
  const manifest = JSON.parse(readFileSync(join(root, 'package.json'), 'utf-8'));
  const commands = Object.values(manifest.bin).map((path) => path.replace(/^scripts\//, ''));

  const withShebang = readdirSync(scripts, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(scripts, join(entry.parentPath, entry.name)))
    .filter((name) => readFileSync(join(scripts, name), 'utf-8').startsWith('#!'))
    .sort();

  assert.deepEqual(withShebang, commands.sort());
});

// Unit 0056, R3: the names of the agents that the harnesses have of their own, written as their documentation does.

test('harnessesWithAgent names the harness of each of its own agents, without regard to case', () => {
  const table = {
    'Claude Code': ['Explore', 'Plan', 'general-purpose', 'claude', 'statusline-setup', 'claude-code-guide', 'fork'],
    OpenCode: ['build', 'plan', 'general', 'explore', 'scout', 'compaction', 'title', 'summary'],
  };
  for (const [title, names] of Object.entries(table)) {
    for (const name of names) {
      for (const form of [name, name.toLowerCase(), name.toUpperCase()]) {
        assert.ok(harnessesWithAgent(form).includes(title), `${form} is an agent of ${title}`);
      }
    }
  }
});

test('harnessesWithAgent gives both titles in order for plan and explore, and none for any other name', () => {
  assert.deepEqual(harnessesWithAgent('plan'), ['Claude Code', 'OpenCode']);
  assert.deepEqual(harnessesWithAgent('explore'), ['Claude Code', 'OpenCode']);
  assert.deepEqual(harnessesWithAgent('security-reviewer'), []);
  for (const name of ROLE_NAMES) assert.deepEqual(harnessesWithAgent(name), []);
});

// Unit 0056, R6: what a wrapper of the kit's is.

const ROLE = { name: 'planner', path: 'roles/planner.md', description: 'Plans a unit.' };
const wrappersOf = (role) => ['claude', 'opencode'].map((harness) => plannedFiles([harness], [role])[0].content);

test('isKitWrapper is true for the wrapper of each harness, whatever path it names', () => {
  const paths = [
    'roles/planner.md',
    'node_modules/@ritenoar/agent-kit/roles/planner.md',
    `node_modules/${'a'.repeat(100)}/roles/planner.md`,
    `rules/${'long '.repeat(24)}planner.md`,
    'rules/our planner.md',
    'rules/a`b.md',
    'rules/`planner`.md',
  ];
  for (const path of paths) {
    for (const wrapper of wrappersOf({ ...ROLE, path })) assert.ok(isKitWrapper(wrapper), wrapper);
  }
});

test('isKitWrapper is true with a pinned model in the front matter and with CRLF line ends', () => {
  const [claude, opencode] = wrappersOf(ROLE);
  assert.ok(isKitWrapper(claude.replace('\n---\n\n', '\nmodel: opus\n---\n\n')));
  assert.ok(isKitWrapper(opencode.replace('\n---\n\n', '\nmodel: x/y\n---\n\n')));
  assert.ok(isKitWrapper(claude.replaceAll('\n', '\r\n')));
});

test('isKitWrapper is false for a text that is not a wrapper of the kit', () => {
  const [claude] = wrappersOf(ROLE);
  const body = claude.slice(claude.lastIndexOf('---\n') + 4);
  for (const text of [
    body,
    claude.replace('---\n\n', ''),
    claude.replace('\n---\n\n', '\n\n'),
    claude.replace('and follow it', 'and follow it now'),
    claude.replace('Read `', 'Read the `'),
    claude.replace('`roles/planner.md` in', '`roles/planner.md`\nin'),
    claude.replace(' in the project root', ''),
    `${claude}Our own line.\n`,
    '---\nname: ours\ndescription: Our agent.\n---\n\n# Our agent\n',
    '',
  ]) {
    assert.ok(!isKitWrapper(text), text);
  }
});

// Unit 0100, R3: the body of a wrapper, between a fixed opening and a fixed closing, in either format.

test('isWrapperBody is true for the body of any path between the opening and the closing it is given', () => {
  for (const path of ['roles/planner.md', 'rules/our planner.md', 'rules/a`b.md', `rules/${'long '.repeat(24)}x.md`]) {
    assert.ok(isWrapperBody(`\n${wrapperBody(path)}`, '\n', ''), path);
    assert.ok(isWrapperBody(`${wrapperBody(path)}"""\n`, '', '"""\n'), path);
  }
});

test('isWrapperBody is false for another opening, another closing, another body or no path', () => {
  const body = wrapperBody('roles/planner.md');
  for (const [text, opening, closing] of [
    [body, '\n', ''],
    [`\n${body}`, '', ''],
    [`${body}"""\n`, '', ''],
    [`${body}"""\nmodel = "x"\n`, '', '"""\n'],
    [`\n${body.replace('follow it', 'follow it now')}`, '\n', ''],
    ['\nRead the role file.\n', '\n', ''],
    ['', '', ''],
  ]) {
    assert.ok(!isWrapperBody(text, opening, closing), JSON.stringify(text));
  }
});

// R10 of unit 0127, as the decision on the extra roles has it: every role file of the kit says whether it is
// parallelizable, true for the reviewer alone, and the files of extra-roles leave the line out for now.
test('each role file of the kit holds parallelizable, true for the reviewer alone, and extra-roles none', () => {
  const files = [...KIT_ROLE_NAMES.map((name) => `roles/${name}.md`), 'roles/review-merger.md'];
  for (const file of files) {
    const text = readFileSync(new URL(`../${file}`, import.meta.url), 'utf-8');
    assert.equal(parseRoleFrontMatter(text).parallelizable, file === 'roles/reviewer.md', file);
    assert.match(text.split('\n---\n')[0], /\nparallelizable: (true|false)$/, file);
  }
  for (const file of ['extra-roles/spec-reviewer.md', 'extra-roles/security-reviewer.md']) {
    const text = readFileSync(new URL(`../${file}`, import.meta.url), 'utf-8');
    assert.equal(parseRoleFrontMatter(text).parallelizable, false, file);
    assert.ok(!text.includes('parallelizable'), file);
  }
});

// R4 of unit 0130: the opening words of a run in a role are written once, for the harnesses that have no option
// that starts a session as an agent.
test('openingWords names the role and its file', () => {
  assert.equal(
    openingWords('planner', 'roles/planner.md'),
    'You act as the planner. Read `roles/planner.md` in the project root and follow it: it is the instruction of ' +
      'your role.',
  );
});
