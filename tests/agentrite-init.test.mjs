import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  accessSync,
  chmodSync,
  constants,
  cpSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { agentsListNotice, instructionsList } from '../scripts/agentrite-instructions.mjs';
import { claudeInitNotice, claudeKitStandardsNotice, claudeLacks } from '../scripts/harnesses/claude.mjs';
import { codex, codexInitNotice } from '../scripts/harnesses/codex.mjs';
import { agy, agyInitNotice } from '../scripts/harnesses/agy.mjs';
import { junie, junieInitNotice } from '../scripts/harnesses/junie.mjs';
import { opencodeInitNotice, opencodeKitStandardsNotice, opencodeVerdict } from '../scripts/harnesses/opencode.mjs';
import {
  KIT_HOOKS,
  missingImageHookNotice,
  noRepositoryNotice,
  oldGitNotice,
} from '../scripts/agentrite-hook.mjs';
import { plannedFiles } from '../scripts/agentrite-harness.mjs';
import {
  AGENTS_SECTIONS,
  sandboxName,
  agentsNotice,
  defaultBranchNotice,
  dockerignore,
  fillTemplate,
  parseArgs,
  playwrightVersion,
  projectFiles,
  withCheckChangesScript,
} from '../scripts/agentrite.mjs';
import { withoutGitEnvironmentConfiguration } from './git-environment.mjs';
import { installKit, KIT_ROLES, KIT_SETTINGS, kitSettingsText } from './installed-kit.mjs';
import { temporaryDirectory } from './temporary-directory.mjs';
import { gitOfVersion } from './git-version.mjs';

const CLAUDE_READERS = ['Claude Code'];

const TEMPLATE_PATHS = ['AGENTS.md', 'CLAUDE.md', 'sandbox.sh', 'sandbox/compose.project.yml'];
const templates = Object.fromEntries(
  TEMPLATE_PATHS.map((path) => [
    path,
    readFileSync(new URL(`../templates/project/${path}`, import.meta.url), 'utf-8'),
  ]),
);
// The files of the kit's container/ directory, as a project's installed kit holds them.
const CONTAINER_FILES = readdirSync(new URL('../container/', import.meta.url));
const ignore = (existing) => dockerignore(existing, CONTAINER_FILES);
const HARNESS_LISTS = [['claude'], ['opencode'], ['claude', 'opencode']];
const CHECK_CHANGES = 'node node_modules/agentrite/scripts/check-changes.mjs';
const KIT_CONTAINER = 'node_modules/agentrite/container';
const PROCESS = 'node_modules/agentrite/process.md';
const STANDARDS = 'node_modules/agentrite/standards.md';
const LIST = '.agentrite/instructions.md';
const REVIEWS_IGNORE = '.reviews/.gitignore';
const REVIEWS_IGNORE_CONTENT = '*\n!.gitignore\n';
// The notice of init for a CLAUDE.md that holds none of the lines.
const CLAUDE_NOTICE = claudeInitNotice([`@${PROCESS}`, `@${STANDARDS}`, '@AGENTS.md'], CLAUDE_READERS);
// The opencode.json of R3 of unit 0048, R18 of unit 0052 and task 0063, byte for byte.
const OPENCODE =
  `{\n  "$schema": "https://opencode.ai/config.json",\n` +
  `  "instructions": [\n    "${PROCESS}",\n    "${STANDARDS}"\n  ]\n}\n`;
const EXCEPTION = `!${KIT_CONTAINER}/**`;
const HOOK_TEMPLATE = readFileSync(new URL('../templates/project/commit-msg', import.meta.url), 'utf-8');
// The notice of R11 of unit 0078, which every project of the suite that is not a git repository gets.
const REFERENCE_HOOK = readFileSync(new URL('../container/hooks/reference-transaction', import.meta.url), 'utf-8');
const NO_REPOSITORY = noRepositoryNotice('the project is not inside a git repository');

function files(harnesses, overrides = {}) {
  return projectFiles({
    templates,
    harnesses,
    roles: KIT_ROLES,
    standards: [STANDARDS],
    packageName: 'my-app',
    playwrightVersion: '1.59.1',
    ...overrides,
  });
}
function fileAt(list, path) {
  const file = list.find((candidate) => candidate.path === path);
  assert.ok(file, `${path} is not among the planned files`);
  return file;
}

// R1

const OPTION = '--no-sandbox';

const NO_ORCHESTRATOR = '--no-orchestrator';
const BRANCH = '--default-branch';
const INIT_USAGE =
  'usage: agentrite init [--sandbox-only] [--no-sandbox] [--no-orchestrator] [--default-branch <name>]\n' +
  '                      claude | opencode | codex | junie | agy | copilot\n       agentrite init';

function parsedInit(overrides) {
  return {
    command: 'init',
    harnesses: [],
    sandboxOnly: false,
    sandbox: true,
    orchestrator: true,
    defaultBranch: undefined,
    given: true,
    ...overrides,
  };
}

const ALL_KIT_ROLE_NAMES = ['specifier', 'planner', 'implementer', 'reviewer', 'review-merger', 'spec-reviewer'];

test('parseArgs takes the harnesses of init in the order given, each once, and the sandbox is wanted', () => {
  assert.deepEqual(parseArgs(['init', 'claude']), parsedInit({ harnesses: ['claude'] }));
  assert.deepEqual(
    parseArgs(['init', 'opencode', 'claude', 'claude']),
    parsedInit({ harnesses: ['opencode', 'claude'] }),
  );
});

test('parseArgs takes init with no argument, and says that none was given', () => {
  assert.deepEqual(parseArgs(['init']), parsedInit({ given: false }));
  assert.deepEqual(parseArgs(['init', OPTION]), parsedInit({ sandbox: false }));
});

test('parseArgs takes --no-sandbox before, between and after the harnesses, and more than once as once', () => {
  for (const rest of [
    [OPTION, 'claude', 'opencode'],
    ['claude', OPTION, 'opencode'],
    ['claude', 'opencode', OPTION],
    [OPTION, 'claude', OPTION, 'opencode', OPTION],
  ]) {
    assert.deepEqual(
      parseArgs(['init', ...rest]),
      parsedInit({ harnesses: ['claude', 'opencode'], sandbox: false }),
      rest.join(' '),
    );
  }
});

// R2 of unit 0065
test('parseArgs takes --no-orchestrator before, between and after the harnesses, and more than once as once', () => {
  assert.deepEqual(parseArgs(['init', NO_ORCHESTRATOR]), parsedInit({ orchestrator: false }));
  for (const rest of [
    [NO_ORCHESTRATOR, 'claude', 'opencode'],
    ['claude', NO_ORCHESTRATOR, 'opencode'],
    ['claude', 'opencode', NO_ORCHESTRATOR],
    [NO_ORCHESTRATOR, 'claude', NO_ORCHESTRATOR, 'opencode', NO_ORCHESTRATOR],
  ]) {
    assert.deepEqual(
      parseArgs(['init', ...rest]),
      parsedInit({ harnesses: ['claude', 'opencode'], orchestrator: false }),
      rest.join(' '),
    );
  }
  assert.deepEqual(
    parseArgs(['init', OPTION, 'claude', NO_ORCHESTRATOR]),
    parsedInit({ harnesses: ['claude'], sandbox: false, orchestrator: false }),
  );
});

// R10
test('parseArgs takes --default-branch at any place, with the word after it as the name, the last one counting', () => {
  for (const rest of [
    [BRANCH, 'main', 'claude', 'opencode'],
    ['claude', BRANCH, 'main', 'opencode'],
    ['claude', 'opencode', BRANCH, 'main'],
    [BRANCH, 'develop', 'claude', 'opencode', BRANCH, 'main'],
  ]) {
    assert.deepEqual(
      parseArgs(['init', ...rest]),
      parsedInit({ harnesses: ['claude', 'opencode'], defaultBranch: 'main' }),
      rest.join(' '),
    );
  }
  assert.deepEqual(parseArgs(['init', BRANCH, 'main']), parsedInit({ defaultBranch: 'main' }));
  // The word after the option is the name whatever it is, also one that is an option or a harness elsewhere.
  assert.deepEqual(
    parseArgs(['init', 'claude', BRANCH, OPTION]),
    parsedInit({ harnesses: ['claude'], defaultBranch: OPTION }),
  );
  assert.deepEqual(
    parseArgs(['init', BRANCH, 'claude', 'opencode']),
    parsedInit({ harnesses: ['opencode'], defaultBranch: 'claude' }),
  );
  assert.deepEqual(
    parseArgs(['init', BRANCH, BRANCH, 'claude']),
    parsedInit({ harnesses: ['claude'], defaultBranch: BRANCH }),
  );
});

test('parseArgs says why and gives the usage of init for --default-branch with no name or an empty one', () => {
  for (const rest of [[BRANCH], ['claude', BRANCH], ['claude', BRANCH, ''], [BRANCH, '', 'claude']]) {
    assert.throws(() => parseArgs(['init', ...rest]), {
      message: `--default-branch needs the name of a branch\n${INIT_USAGE}`,
    });
  }
});

test('parseArgs gives the usage of init alone for an unknown harness', () => {
  for (const rest of [
    ['aider'],
    ['claude', 'toString'],
    [OPTION, 'aider'],
    ['claude', `${OPTION}=1`],
    ['claude', `${NO_ORCHESTRATOR}=1`],
  ]) {
    assert.throws(() => parseArgs(['init', ...rest]), (error) => {
      assert.ok(error.message.endsWith(`\n${INIT_USAGE}`), error.message);
      assert.doesNotMatch(error.message, /agentrite (refresh|config|roles|run)/);
      return true;
    });
  }
  assert.throws(() => parseArgs(['init', 'aider']), /unknown harness: aider/);
  assert.throws(() => parseArgs(['init', 'claude', `${OPTION}=1`]), /unknown harness: --no-sandbox=1/);
  assert.throws(() => parseArgs(['init', 'claude', `${NO_ORCHESTRATOR}=1`]), /unknown harness: --no-orchestrator=1/);
  assert.throws(() => parseArgs(['init', `${BRANCH}=main`]), /unknown harness: --default-branch=main/);
});

// R16, R21
test('parseArgs takes config and refresh with no argument, and gives each its own usage for any argument', () => {
  assert.deepEqual(parseArgs(['config']), { command: 'config' });
  assert.deepEqual(parseArgs(['refresh']), { command: 'refresh' });
  for (const rest of [['claude'], [OPTION], [OPTION, 'claude'], ['codex'], ['']]) {
    assert.throws(() => parseArgs(['config', ...rest]), { message: 'usage: agentrite config' });
    assert.throws(() => parseArgs(['refresh', ...rest]), {
      message: 'usage: agentrite refresh\nThe harnesses and the sandbox setting are read from agentrite.json',
    });
  }
});

test('parseArgs gives roles and run what they print for an argument they do not take, --no-sandbox included', () => {
  assert.throws(() => parseArgs(['roles', OPTION]), { message: 'usage: agentrite roles [--json]' });
  assert.throws(() => parseArgs(['roles', '--json', OPTION]), { message: 'usage: agentrite roles [--json]' });
  assert.throws(() => parseArgs(['run', 'planner', 'claude', '0001', OPTION]), (error) => {
    assert.match(error.message, new RegExp(`${OPTION}`));
    assert.match(error.message, /^usage: agentrite run /m);
    return true;
  });
});

test('parseArgs gives the usage of every command for no command and for one that is none of them', () => {
  const usage =
    'usage: agentrite init [--sandbox-only] [--no-sandbox] [--no-orchestrator] [--default-branch <name>]\n' +
    '                      claude | opencode | codex | junie | agy | copilot\n' +
    '       agentrite init\n' +
    '       agentrite config\n' +
    '       agentrite refresh\n' +
    '       agentrite roles [--json]\n' +
    '       agentrite units [<number>] [--open | --status <status>] [--kind <kind>] [--limit <count>] [--json]\n' +
    '       agentrite log <unit> --author <author> [--role <role>] --text <text> ' +
    '(--message <subject> | --no-commit)\n' +
    '       agentrite approve <unit> [--role <role> --author <author>]\n' +
    '       agentrite cancel <unit> --reason <text> [--by <unit>]\n' +
    '       agentrite complete <unit> [--force | --role <role> --author <author>]\n' +
    '       agentrite run <role> <harness> <unit> [--prompt <text>] [--model <id>] [--effort <level>]\n' +
    '                     [--headless] [--skip-permissions] [-- <harness arguments...>]\n' +
    '       agentrite orchestrate <unit> [--definition <file>] [--resume [--stale] [--prompt <text>]] ' +
    '[--role <name>=<harness>/<model>[,<effort>]] [--rounds <name>=<count>] [--skip-permissions] [--follow]\n' +
    '       agentrite runs [<number>] [--limit <count>] [--json]';
  assert.throws(() => parseArgs([]), { message: usage });
  assert.throws(() => parseArgs(['claude']), { message: `unknown command: claude\n${usage}` });
  assert.throws(() => parseArgs(['setup', 'claude']), { message: `unknown command: setup\n${usage}` });
});

// R2

test('the role wrappers are exactly those the kit renders', () => {
  for (const harnesses of HARNESS_LISTS) {
    const planned = files(harnesses);
    for (const wrapper of plannedFiles(harnesses, KIT_ROLES)) assert.deepEqual(fileAt(planned, wrapper.path), wrapper);
    const wrappers = plannedFiles(harnesses, KIT_ROLES);
    assert.equal(planned.filter((file) => file.path.includes('/agents/')).length, wrappers.length);
  }
});

// R3

test('AGENTS.md holds the three sections, naming the list of the files in use and the change check', () => {
  const agents = fileAt(files(['claude']), 'AGENTS.md').content;
  const headings = agents.split('\n').filter((line) => /^#{1,2} /.test(line));
  assert.deepEqual(headings.slice(0, 3), AGENTS_SECTIONS);
  assert.equal(agents.split('\n')[0], '# Development Guidelines');
  const opening = agents.split('\n\n')[1];
  assert.ok(opening.includes(`[\`${LIST}\`](${LIST})`), `the first paragraph does not link the list: ${opening}`);
  assert.match(opening, /\*\*required reading\*\*/);
  assert.match(opening, /the kit's `process\.md` and the project's\s+standards are \*\*required reading\*\*/);
  assert.match(opening, /and a role's file when the role is taken\s+on/);
  assert.match(opening, /The kit writes the\s+list from `agentrite\.json`/);
  assert.match(agents, /is in the files\s+\.agentrite\/instructions\.md names already\./);
  assert.match(agents, /\[README\.md\]\(README\.md\)/);
  assert.match(agents, /`npm ci` installs it/);
  assert.match(agents, /never under\n?\s*`node_modules\/`/);
  const roles = agents.slice(agents.indexOf('## Roles'), agents.indexOf('## Changes in this project'));
  assert.ok(roles.includes(`[\`${LIST}\`](${LIST}) names the file of each of the four roles`), roles);
  assert.match(roles, /Each wrapper is a pointer to\s+one role file/);
  assert.match(agents, /`npm run check-changes`, which runs the kit's script/);
  assert.match(agents, /## Specific to this project/);
});

// Unit 0054, R15
test('AGENTS.md names no role file and no standards file itself', () => {
  for (const harnesses of HARNESS_LISTS) {
    const agents = fileAt(files(harnesses), 'AGENTS.md').content;
    assert.doesNotMatch(agents, /roles\//);
    assert.doesNotMatch(agents, /standards\.md/);
    assert.ok(agents.includes(LIST));
  }
});

test('AGENTS.md names the wrapper directories of the harnesses given, and only those', () => {
  const claude = fileAt(files(['claude']), 'AGENTS.md').content;
  assert.match(claude, /^\* `\.claude\/agents\/`$/m);
  assert.doesNotMatch(claude, /\.opencode/);
  const both = fileAt(files(['claude', 'opencode']), 'AGENTS.md').content;
  assert.match(both, /^\* `\.claude\/agents\/`\n\* `\.opencode\/agents\/`$/m);
});

// R4

test('CLAUDE.md is planned for every harness list and imports AGENTS.md', () => {
  for (const harnesses of HARNESS_LISTS) {
    const claude = fileAt(files(harnesses), 'CLAUDE.md').content;
    assert.match(claude, /^@AGENTS\.md$/m);
    assert.match(claude, /AGENTS\.md.*canonical source/);
  }
});

// R1

test('CLAUDE.md imports process.md, standards.md and AGENTS.md in order, outside a fence and a code span', () => {
  for (const harnesses of HARNESS_LISTS) {
    const claude = fileAt(files(harnesses), 'CLAUDE.md').content;
    const lines = claude.split('\n');
    const imports = [`@${PROCESS}`, `@${STANDARDS}`, '@AGENTS.md'].map((line) => lines.indexOf(line));
    for (const index of imports) assert.ok(index !== -1, `CLAUDE.md lacks an import: ${imports}`);
    assert.deepEqual([...imports].sort((first, second) => first - second), imports, 'the imports are out of order');
    const fence = lines.findIndex((line) => line.startsWith('```'));
    assert.ok(fence === -1 || fence > imports[2], 'a fenced block opens before the imports');
    for (const index of imports) assert.ok(!lines[index].includes('`'), lines[index]);
    assert.deepEqual(claudeLacks({ found: true, text: claude }, [STANDARDS]), []);
  }
});

// Unit 0054, R11, R15
test('CLAUDE.md names the list in its text, and imports the standards the settings give between the other two', () => {
  const claude = fileAt(files(['claude']), 'CLAUDE.md').content;
  const text = claude.split('\n').filter((line) => !line.startsWith('@')).join('\n');
  assert.match(text, /imports the kit's `process\.md`, the project's standards and\n`AGENTS\.md`/);
  assert.ok(text.includes(`[\`${LIST}\`](${LIST})`), text);
  assert.doesNotMatch(text, /standards\.md/);

  const house = fileAt(files(['claude'], { standards: ['rules/house.md'] }), 'CLAUDE.md').content;
  const lines = house.split('\n');
  assert.deepEqual(lines.slice(lines.indexOf(`@${PROCESS}`), lines.indexOf('@AGENTS.md') + 1), [
    `@${PROCESS}`,
    '@rules/house.md',
    '@AGENTS.md',
  ]);
  assert.doesNotMatch(house, /standards\.md/);
  assert.deepEqual(claudeLacks({ found: true, text: house }, ['rules/house.md']), []);
});

// Unit 0054, R13
test('the list is planned after the wrappers and before AGENTS.md, with what the settings give', () => {
  for (const harnesses of HARNESS_LISTS) {
    const planned = files(harnesses);
    const paths = planned.map((file) => file.path);
    const wrappers = plannedFiles(harnesses, KIT_ROLES).map((file) => file.path);
    assert.deepEqual(paths.slice(0, wrappers.length + 4), [
      ...wrappers,
      LIST,
      REVIEWS_IGNORE,
      'AGENTS.md',
      'CLAUDE.md',
    ]);
    const list = instructionsList({ standards: [STANDARDS], roles: KIT_SETTINGS.roles });
    assert.equal(fileAt(planned, LIST).content, list);
  }
  const own = files(['claude'], { standards: ['rules/house.md'] });
  assert.equal(
    fileAt(own, LIST).content,
    instructionsList({ standards: ['rules/house.md'], roles: KIT_SETTINGS.roles }),
  );
});

// R5

test('the notice for an existing AGENTS.md names the three sections and holds them as AGENTS.md is written', () => {
  const agents = fileAt(files(['claude', 'opencode']), 'AGENTS.md').content;
  const notice = agentsNotice(agents);
  assert.match(notice, /AGENTS\.md exists and was left as it is/);
  for (const heading of AGENTS_SECTIONS) {
    const start = agents.indexOf(heading);
    const next = agents.slice(start + heading.length).search(/^#{1,2} /m);
    const section = agents.slice(start, start + heading.length + next).trimEnd();
    assert.ok(notice.includes(section), `the notice does not hold the ${heading} section as written`);
    assert.ok(notice.includes(heading.replace(/^#+ /, '')), `the notice does not name ${heading}`);
  }
  assert.doesNotMatch(notice, /Specific to this project/);
});

// R6

test('sandbox.sh is planned executable, and execs the kit wrapper with its own directory first', () => {
  const shim = fileAt(files(['claude']), 'sandbox.sh');
  assert.equal(shim.executable, true);
  assert.match(
    shim.content,
    /^exec "\$here\/node_modules\/agentrite\/container\/sandbox\.sh" "\$here" "\$@"$/m,
  );
});

// R7

test('sandboxName derives the names from an unscoped and a scoped package name', () => {
  assert.equal(sandboxName('norareit'), 'norareit-sandbox');
  assert.equal(sandboxName('@acme/my-kit'), 'acme-my-kit-sandbox');
});

test('sandboxName reduces a package name to the characters Compose accepts in a project name', () => {
  for (const name of ['my.app', '@scope/My_App~2', 'a--b', '_leading']) {
    assert.match(sandboxName(name), /^[a-z0-9][a-z0-9_-]*$/, name);
  }
  assert.equal(sandboxName('my.app'), 'my-app-sandbox');
});

test('the compose file carries the names, the Playwright version, the limits and no host the kit supplies', () => {
  const compose = fileAt(
    files(['claude', 'opencode'], { packageName: '@acme/shop' }),
    'sandbox/compose.project.yml',
  ).content;
  assert.match(compose, /^name: acme-shop-sandbox$/m);
  assert.match(compose, /^ {4}image: acme-shop-sandbox$/m);
  assert.match(compose, /^ {8}PLAYWRIGHT_VERSION: 1\.59\.1$/m);
  assert.match(compose, /^ {4}mem_limit: \$\{SANDBOX_MEM_LIMIT:-8g\}$/m);
  assert.match(compose, /^ {4}cpus: \$\{SANDBOX_CPUS:-6\}$/m);
  const allowlist = compose.slice(compose.indexOf('ALLOWLIST: |'));
  const hosts = allowlist
    .split('\n')
    .slice(1)
    .map((line) => line.replace(/#.*/, '').trim())
    .filter(Boolean);
  assert.deepEqual(hosts, []);
});

test('playwrightVersion reads playwright resolved directly and through @playwright/test', () => {
  assert.equal(
    playwrightVersion({ packages: { '': {}, 'node_modules/playwright': { version: '1.59.1' } } }),
    '1.59.1',
  );
  assert.equal(
    playwrightVersion({
      packages: {
        'node_modules/@playwright/test': { version: '1.58.0' },
        'node_modules/@playwright/test/node_modules/playwright': { version: '1.58.0' },
      },
    }),
    '1.58.0',
  );
});

// R8

test('playwrightVersion is undefined for a lockfile without playwright and for no lockfile', () => {
  assert.equal(playwrightVersion({ packages: { 'node_modules/playwright-core': { version: '1.0.0' } } }), undefined);
  assert.equal(playwrightVersion(undefined), undefined);
});

test('the compose file without a Playwright version has the names, the limits and no build arguments', () => {
  const compose = fileAt(files(['claude'], { playwrightVersion: undefined }), 'sandbox/compose.project.yml').content;
  assert.match(compose, /^name: my-app-sandbox$/m);
  assert.match(compose, /^ {4}image: my-app-sandbox$/m);
  assert.match(compose, /^ {4}mem_limit: \$\{SANDBOX_MEM_LIMIT:-8g\}$/m);
  assert.match(compose, /^ {6}ALLOWLIST: \|$/m);
  assert.doesNotMatch(compose, /^\s*build:/m);
  assert.doesNotMatch(compose, /PLAYWRIGHT_VERSION/);
  assert.doesNotMatch(compose, /\{\{/);
});

test('the compose file with a Playwright version holds the build block under the image', () => {
  const compose = fileAt(files(['claude']), 'sandbox/compose.project.yml').content;
  const block = /^ {4}image: my-app-sandbox\n {4}build:\n {6}args:\n(?: {8}#.*\n)+ {8}PLAYWRIGHT_VERSION: 1\.59\.1\n/m;
  assert.match(compose, block);
});

// R9, R13

test('package.json gains the check-changes script, keeping key order and indentation', () => {
  const original =
    '{\n    "name": "my-app",\n    "scripts": {\n        "test": "node --test"\n    },\n    "private": true\n}\n';
  const amended = withCheckChangesScript(original);
  assert.equal(
    amended,
    '{\n    "name": "my-app",\n    "scripts": {\n        "test": "node --test",\n' +
      `        "check-changes": "${CHECK_CHANGES}"\n    },\n    "private": true\n}\n`,
  );
});

test('package.json without scripts gains them last, with tab indentation kept', () => {
  const amended = withCheckChangesScript('{\n\t"name": "my-app",\n\t"version": "1.0.0"\n}\n');
  assert.equal(
    amended,
    `{\n\t"name": "my-app",\n\t"version": "1.0.0",\n\t"scripts": {\n\t\t"check-changes": "${CHECK_CHANGES}"\n\t}\n}\n`,
  );
});

test('package.json with a check-changes script already is left unchanged', () => {
  const original = '{\n  "name": "my-app",\n  "scripts": {\n    "check-changes": "my own"\n  }\n}\n';
  assert.equal(withCheckChangesScript(original), undefined);
});

// R10, R13

test('.dockerignore is created keeping node_modules out except the kit container directory', () => {
  const created = ignore(undefined);
  const lines = created.split('\n').filter((line) => line && !line.startsWith('#'));
  assert.deepEqual(lines, ['node_modules', EXCEPTION]);
});

test('.dockerignore that excludes node_modules without the exception gets it appended', () => {
  assert.equal(ignore('.git\nnode_modules\n'), `.git\nnode_modules\n${EXCEPTION}\n`);
  assert.equal(ignore('/node_modules/'), `/node_modules/\n${EXCEPTION}\n`);
});

test('.dockerignore that excludes the kit by a wildcard, or before its exception, gets it appended', () => {
  for (const existing of [
    '**/node_modules\n',
    'node_modules/**\n',
    'node_modules/*\n',
    './node_modules\n',
    `${EXCEPTION}\nnode_modules\n`,
  ]) {
    const amended = ignore(existing);
    assert.equal(amended, `${existing}${EXCEPTION}\n`, existing);
    assert.equal(ignore(amended), undefined, `appending to ${existing} does not let the kit in`);
  }
});

test('.dockerignore that lets only one file of the kit container back in gets the directory exception', () => {
  const existing = 'node_modules\n!node_modules/agentrite/container/entrypoint.sh\n';
  assert.equal(ignore(existing), `${existing}${EXCEPTION}\n`);
});

test('.dockerignore that excludes node_modules gets the exception whatever a later exception lets back in', () => {
  for (const existing of ['node_modules\n!node_modules/*/index.js\n', 'node_modules/**/*\n', '**\n']) {
    assert.equal(ignore(existing), `${existing}${EXCEPTION}\n`, existing);
  }
});

// BuildKit lets an exception reach into a directory only when the directory was excluded at that point, so an
// exception naming the directory does not bring back a file excluded by name.
test('.dockerignore whose directory exception does not reach a file excluded by name gets the exception', () => {
  for (const existing of [
    `${KIT_CONTAINER}/sni.mjs\n!${KIT_CONTAINER}\n`,
    `${KIT_CONTAINER}/*\n!${KIT_CONTAINER}\n`,
    `node_modules\n!${KIT_CONTAINER}\n${KIT_CONTAINER}/sni.mjs\n`,
  ]) {
    const amended = ignore(existing);
    assert.equal(amended, `${existing}${EXCEPTION}\n`, existing);
    assert.equal(ignore(amended), undefined, `appending to ${existing} does not let the kit in`);
  }
});

test('.dockerignore that excludes node_modules and lets the kit directory back in is left unchanged', () => {
  assert.equal(ignore(`node_modules\n!${KIT_CONTAINER}\n`), undefined);
});

test('.dockerignore that keeps the kit out without excluding node_modules also gets the exception', () => {
  for (const existing of [
    'node_modules/agentrite/container/sni.mjs\n',
    'node_modules/agentrite\n',
    'node_modules\n!node_modules\nnode_modules/agentrite\n',
  ]) {
    assert.equal(ignore(existing), `${existing}${EXCEPTION}\n`, existing);
  }
});

test('.dockerignore that holds the exception, or does not exclude node_modules, is left unchanged', () => {
  assert.equal(ignore(`node_modules\n${EXCEPTION}\n`), undefined);
  assert.equal(ignore('.git\n*/node_modules\n'), undefined);
  assert.equal(ignore('node_modules_cache\n# node_modules\n'), undefined);
  assert.equal(ignore('node_modules/**\n!node_modules/agentrite/container/**\n'), undefined);
  assert.equal(ignore(''), undefined);
});

// R15

test('every filled template has no placeholder left, whatever the harnesses', () => {
  for (const harnesses of HARNESS_LISTS) {
    for (const file of files(harnesses)) assert.doesNotMatch(file.content, /\{\{/, file.path);
  }
});

test('no file init plans holds a line over 120 characters, whatever the harnesses', () => {
  for (const harnesses of HARNESS_LISTS) {
    for (const file of files(harnesses)) {
      for (const line of file.content.split('\n')) {
        assert.ok(line.length <= 120, `${file.path} holds a line of ${line.length} characters`);
      }
    }
  }
});

test('every project template is filled from templates/project/', () => {
  for (const path of TEMPLATE_PATHS) assert.ok(files(['claude']).some((file) => file.path === path), path);
  assert.match(templates['sandbox/compose.project.yml'], /^ {4}\{\{playwright_build\}\}$/m);
});

test('the AGENTS.md template holds the three headings the notice cuts by', () => {
  for (const heading of AGENTS_SECTIONS) assert.match(templates['AGENTS.md'], new RegExp(`^${heading}$`, 'm'));
});

test('fillTemplate replaces inline placeholders and indents or drops one alone on its line', () => {
  assert.equal(fillTemplate('name: {{a}}\n', { a: 'x' }), 'name: x\n');
  assert.equal(fillTemplate('list:\n  {{b}}\nend\n', { b: 'one\ntwo' }), 'list:\n  one\n  two\nend\n');
  assert.equal(fillTemplate('list:\n  {{b}}\nend\n', { b: '' }), 'list:\nend\n');
  assert.throws(() => fillTemplate('{{missing}}', {}), /\{\{missing\}\}/);
});

// End to end: the executable in a temporary project.

const script = join(import.meta.dirname, '..', 'scripts', 'agentrite.mjs');
const LOCKFILE = JSON.stringify({ lockfileVersion: 3, packages: { 'node_modules/playwright': { version: '1.59.1' } } });

// A lockfile of `null` leaves the project without one.
function project(testContext, { lockfile = LOCKFILE } = {}) {
  const base = temporaryDirectory(testContext, 'agentrite-init-');
  writeFileSync(
    join(base, 'package.json'),
    '{\n  "name": "my-app",\n  "scripts": {\n    "test": "node --test"\n  }\n}\n',
  );
  if (lockfile !== null) writeFileSync(join(base, 'package-lock.json'), lockfile);
  installKit(base);
  const run = (...args) => runIn(base, ...args);
  const read = (path) => readFileSync(join(base, path), 'utf-8');
  return { base, run, read };
}

function exists(path) {
  try {
    lstatSync(path);
    return true;
  } catch {
    return false;
  }
}

test('a fresh project gets every file, listed as written, and exits 0', (testContext) => {
  const { base, run, read } = project(testContext);
  const result = run('init', 'claude', 'opencode');
  assert.equal(result.status, 0, result.stderr);
  const expected = files(['claude', 'opencode'], { packageName: 'my-app' });
  for (const file of expected) {
    assert.equal(read(file.path), file.content, file.path);
    assert.match(result.stdout, new RegExp(`^wrote ${file.path.replaceAll('.', '\\.')}$`, 'm'));
  }
  assert.match(read('sandbox/compose.project.yml'), /^name: my-app-sandbox$/m);
  assert.equal(JSON.parse(read('package.json')).scripts['check-changes'], CHECK_CHANGES);
  assert.match(result.stdout, /^changed package\.json$/m);
  assert.equal(read('.dockerignore'), ignore(undefined));
  assert.match(result.stdout, /^wrote \.dockerignore$/m);
  assert.equal(read('opencode.json'), OPENCODE);
  assert.match(result.stdout, /^changed package\.json\nwrote opencode\.json\n/m);
  assert.doesNotMatch(result.stdout, /skipped/);
  assert.notEqual(statSync(join(base, 'sandbox.sh')).mode & 0o111, 0);
});

test('the written sandbox.sh execs the kit wrapper with the project root and every other argument', (testContext) => {
  const { base, run } = project(testContext);
  assert.equal(run('init', 'claude').status, 0);
  const kitContainer = join(base, 'node_modules', 'agentrite', 'container');
  mkdirSync(kitContainer, { recursive: true });
  writeFileSync(join(kitContainer, 'sandbox.sh'), '#!/usr/bin/env bash\nprintf "%s\\n" "$@"\n');
  chmodSync(join(kitContainer, 'sandbox.sh'), 0o755);

  const result = spawnSync(join(base, 'sandbox.sh'), ['--rebuild', 'echo hi'], { encoding: 'utf-8' });

  assert.equal(result.status, 0, result.stderr);
  const [root, ...rest] = result.stdout.trimEnd().split('\n');
  assert.equal(realpathSync(root), realpathSync(base));
  assert.deepEqual(rest, ['--rebuild', 'echo hi']);
});

test(
  'a project with some files present gets the rest; the present ones are skipped, unchanged, with notices',
  (testContext) => {
    const { base, run, read } = project(testContext);
    const present = {
      'AGENTS.md': '# Our own instructions\n',
      'CLAUDE.md': 'our own\n',
      '.claude/agents/reviewer.md': 'our reviewer\n',
      'sandbox.sh': '#!/bin/sh\necho ours\n',
      '.dockerignore': `node_modules\n${EXCEPTION}\n`,
    };
    for (const [path, content] of Object.entries(present)) {
      mkdirSync(join(base, path, '..'), { recursive: true });
      writeFileSync(join(base, path), content);
    }
    const packageJson = `{\n  "name": "my-app",\n  "scripts": {\n    "check-changes": "ours"\n  }\n}\n`;
    writeFileSync(join(base, 'package.json'), packageJson);

    const result = run('init', 'claude');

    assert.equal(result.status, 0, result.stderr);
    for (const [path, content] of Object.entries(present)) {
      assert.equal(read(path), content, path);
      assert.match(result.stdout, new RegExp(`^skipped ${path.replaceAll('.', '\\.')}\\b`, 'm'));
    }
    assert.equal(read('package.json'), packageJson);
    assert.match(result.stdout, /^skipped package\.json\b/m);
    for (const path of ['.claude/agents/planner.md', '.claude/agents/implementer.md', 'sandbox/compose.project.yml']) {
      assert.ok(exists(join(base, path)), path);
      assert.match(result.stdout, new RegExp(`^wrote ${path.replaceAll('.', '\\.')}$`, 'm'));
    }
    const agents = fileAt(files(['claude']), 'AGENTS.md').content;
    assert.ok(result.stdout.includes(agentsNotice(agents)));
    assert.ok(result.stdout.includes(CLAUDE_NOTICE));
  },
);

test('a dangling symlink where a file would go is skipped, not written through', (testContext) => {
  const { base, run } = project(testContext);
  symlinkSync('/no/such/target', join(base, 'CLAUDE.md'));
  const result = run('init', 'claude');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(lstatSync(join(base, 'CLAUDE.md')).isSymbolicLink(), true);
  assert.match(result.stdout, /^skipped CLAUDE\.md\b/m);
});

test(
  'a project without playwright gets every file, the compose file without the build argument, and exits 0',
  (testContext) => {
    for (const lockfile of [JSON.stringify({ lockfileVersion: 3, packages: {} }), null]) {
      const { base, run, read } = project(testContext, { lockfile });
      const result = run('init', 'claude');
      assert.equal(result.status, 0, result.stderr);
      assert.equal(result.stderr, '');
      assert.match(result.stdout, /^wrote sandbox\/compose\.project\.yml$/m);
      assert.doesNotMatch(read('sandbox/compose.project.yml'), /PLAYWRIGHT_VERSION|build:/);
      for (const path of ['AGENTS.md', 'CLAUDE.md', 'sandbox.sh', '.dockerignore', '.claude/agents/planner.md']) {
        assert.ok(exists(join(base, path)), path);
      }
      assert.match(result.stdout, /^changed package\.json$/m);
    }
  },
);

test('a project without playwright whose compose file exists keeps it, and exits 0', (testContext) => {
  const { base, run, read } = project(testContext, { lockfile: null });
  mkdirSync(join(base, 'sandbox'));
  writeFileSync(join(base, 'sandbox', 'compose.project.yml'), 'ours\n');
  const result = run('init', 'claude');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, '');
  assert.equal(read('sandbox/compose.project.yml'), 'ours\n');
  assert.match(result.stdout, /^skipped sandbox\/compose\.project\.yml\b/m);
  assert.ok(exists(join(base, 'AGENTS.md')));
});

test('a usage error writes nothing and exits non-zero', (testContext) => {
  for (const args of [[], ['init'], ['init', 'aider'], ['setup', 'claude']]) {
    const { base, run, read } = project(testContext);
    const result = run(...args);
    assert.notEqual(result.status, 0, args.join(' '));
    assert.match(result.stderr, /usage: agentrite init/);
    for (const path of ['AGENTS.md', 'CLAUDE.md', 'sandbox.sh', '.dockerignore', '.claude', 'sandbox']) {
      assert.equal(exists(join(base, path)), false, path);
    }
    assert.doesNotMatch(read('package.json'), /check-changes/);
  }
});

test('a package.json without a name is refused before anything is written', (testContext) => {
  const { base, run } = project(testContext);
  writeFileSync(join(base, 'package.json'), '{\n  "dependencies": {}\n}\n');
  const result = run('init', 'claude');
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /package\.json/);
  assert.match(result.stderr, /name/);
  assert.equal(exists(join(base, 'AGENTS.md')), false);
});

test('the command runs through a node_modules bin symlink the way npx does', (testContext) => {
  const { base, read } = project(testContext);
  mkdirSync(join(base, 'node_modules', '.bin'), { recursive: true });
  const bin = join(base, 'node_modules', '.bin', 'agentrite');
  symlinkSync(script, bin);
  const result = spawnSync(process.execPath, [bin, 'init', 'claude'], {
    cwd: base,
    encoding: 'utf-8',
    env: withoutGitEnvironmentConfiguration(process.env),
  });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(read('CLAUDE.md'), fillTemplate(templates['CLAUDE.md'], { standards: STANDARDS }));
});

test('npx agrt does, prints and exits with what npx agentrite does', (testContext) => {
  const { base } = project(testContext);
  const { bin } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf-8'));
  assert.ok(Object.hasOwn(bin, 'agrt'), 'package.json has no command agrt');
  writeFileSync(
    join(base, 'agentrite.json'),
    kitSettingsText({ defaultBranch: 'main', harnesses: ['claude'], sandbox: false }),
  );
  mkdirSync(join(base, 'node_modules', '.bin'), { recursive: true });
  for (const [name, file] of Object.entries(bin)) {
    symlinkSync(join(import.meta.dirname, '..', file), join(base, 'node_modules', '.bin', name));
  }
  const runLink = (name, ...args) => {
    const { status, stdout, stderr } = spawnSync(process.execPath, [join(base, 'node_modules', '.bin', name), ...args], {
      cwd: base,
      encoding: 'utf-8',
      env: withoutGitEnvironmentConfiguration(process.env),
    });
    return { status, stdout, stderr };
  };

  const listed = runLink('agentrite', 'roles', '--json');
  assert.equal(listed.status, 0, listed.stderr);
  assert.deepEqual(runLink('agrt', 'roles', '--json'), listed);
  const refused = runLink('agentrite', 'no-such-command');
  assert.notEqual(refused.status, 0);
  assert.deepEqual(runLink('agrt', 'no-such-command'), refused);
});

// --no-sandbox

const SANDBOX_FILES = ['sandbox.sh', 'sandbox/compose.project.yml', '.dockerignore'];
const PROCESS_PATHS = [...plannedFiles(['claude'], KIT_ROLES).map((file) => file.path), 'AGENTS.md', 'CLAUDE.md'];

function line(word, path, end) {
  return new RegExp(`^${word} ${path.replaceAll('.', '\\.')}${end}`, 'm');
}

// The lines of an init's output without the notices, which follow a blank line.
function linesOf(result) {
  return result.stdout.split('\n\n')[0].split('\n');
}

// The notices of an init's output, which follow its lines.
function noticesOf(result) {
  return result.stdout.split('\n\n').slice(1).join('\n\n');
}

// The files of the sandbox as a project that has it holds them.
function withSandboxFiles(base) {
  mkdirSync(join(base, 'sandbox'), { recursive: true });
  writeFileSync(join(base, 'sandbox.sh'), '#!/bin/sh\necho ours\n');
  chmodSync(join(base, 'sandbox.sh'), 0o755);
  writeFileSync(join(base, 'sandbox', 'compose.project.yml'), 'ours\n');
  writeFileSync(join(base, '.dockerignore'), 'ours\n');
}

test(
  'init --no-sandbox writes what init writes but the three files of the sandbox, in a project with none',
  (testContext) => {
    const { base, run, read } = project(testContext);
    const full = project(testContext);
    const withSandbox = full.run('init', 'claude');

    const result = run('init', OPTION, 'claude');

    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, '');
    const expected = linesOf(withSandbox).filter((line) => !SANDBOX_FILES.some((path) => line.endsWith(` ${path}`)));
    assert.deepEqual(linesOf(result), expected);
    for (const path of PROCESS_PATHS) assert.equal(read(path), full.read(path), path);
    assert.equal(read('package.json'), full.read('package.json'));
    for (const path of SANDBOX_FILES) {
      assert.equal(exists(join(base, path)), false, path);
      assert.doesNotMatch(result.stdout, new RegExp(path.replaceAll('.', '\\.')));
    }
  },
);

test(
  'init --no-sandbox prints the same lines and notices for what exists, and leaves the sandbox alone',
  (testContext) => {
    const { base, run, read } = project(testContext);
    const full = project(testContext);
    for (const made of [{ base }, full]) {
      writeFileSync(join(made.base, 'AGENTS.md'), '# Our own instructions\n');
      writeFileSync(join(made.base, 'CLAUDE.md'), 'our own\n');
    }
    const withSandbox = full.run('init', 'claude');
    withSandboxFiles(base);
    const modes = Object.fromEntries(SANDBOX_FILES.map((path) => [path, statSync(join(base, path)).mode]));

    const result = run('init', 'claude', OPTION);

    assert.equal(result.status, 0, result.stderr);
    const expected = linesOf(withSandbox).filter((line) => !SANDBOX_FILES.some((path) => line.endsWith(` ${path}`)));
    assert.deepEqual(linesOf(result), expected);
    assert.match(result.stdout, /^skipped AGENTS\.md, which exists$/m);
    assert.match(result.stdout, /^skipped CLAUDE\.md, which exists$/m);
    assert.ok(result.stdout.includes(agentsNotice(fileAt(files(['claude']), 'AGENTS.md').content)));
    assert.ok(result.stdout.includes(CLAUDE_NOTICE));
    assert.equal(noticesOf(result), noticesOf(withSandbox).replace('"sandbox": true', '"sandbox": false'));
    assert.equal(read('sandbox.sh'), '#!/bin/sh\necho ours\n');
    assert.equal(read('sandbox/compose.project.yml'), 'ours\n');
    assert.equal(read('.dockerignore'), 'ours\n');
    for (const path of SANDBOX_FILES) {
      assert.equal(statSync(join(base, path)).mode, modes[path], path);
      assert.doesNotMatch(result.stdout, new RegExp(path.replaceAll('.', '\\.')));
    }
  },
);

test('init --no-sandbox runs with a package.json that has no name, and with no lockfile', (testContext) => {
  const { base, run, read } = project(testContext, { lockfile: null });
  writeFileSync(join(base, 'package.json'), '{\n  "dependencies": {}\n}\n');

  const result = run('init', 'claude', OPTION);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, '');
  assert.match(result.stdout, /^changed package\.json$/m);
  assert.equal(JSON.parse(read('package.json')).scripts['check-changes'], CHECK_CHANGES);
  assert.ok(exists(join(base, 'AGENTS.md')));
});

test('init --no-sandbox does not read the lockfile, so one that cannot be read does not stop it', (testContext) => {
  const { base, run } = project(testContext, { lockfile: 'not json' });

  const withOption = run('init', OPTION, 'claude');
  assert.equal(withOption.status, 0, withOption.stderr);
  assert.equal(withOption.stderr, '');
  assert.ok(exists(join(base, 'CLAUDE.md')));

  const other = project(testContext, { lockfile: 'not json' });
  const without = other.run('init', 'claude');
  assert.notEqual(without.status, 0);
  assert.match(without.stderr, /package-lock\.json/);
});

test(
  'init --no-sandbox with no package.json, or one that is not JSON, is refused and writes nothing',
  (testContext) => {
    for (const manifest of [null, 'not json']) {
      const { base, run } = project(testContext);
      rmSync(join(base, 'package.json'));
      if (manifest !== null) writeFileSync(join(base, 'package.json'), manifest);

      const result = run('init', 'claude', OPTION);

      assert.notEqual(result.status, 0);
      assert.match(result.stderr, /cannot read .*package\.json/);
      assert.equal(result.stdout, '');
      for (const path of [...PROCESS_PATHS, ...SANDBOX_FILES, '.claude']) {
        assert.equal(exists(join(base, path)), false, path);
      }
    }
  },
);

// R36: a project set up without the sandbox gets one by setting sandbox to true and running init.
test(
  'init with no argument, in a project whose file was set to sandbox true, writes the three files',
  (testContext) => {
    const { base, run, read } = project(testContext);
    assert.equal(run('init', 'claude', OPTION).status, 0);
    const edited = read('agentrite.json').replace('"sandbox": false', '"sandbox": true');
    writeFileSync(join(base, 'agentrite.json'), edited);

    const result = run('init');

    assert.equal(result.status, 0, result.stderr);
    for (const path of SANDBOX_FILES) assert.match(result.stdout, line('wrote', path, '$'));
    for (const path of PROCESS_PATHS) assert.match(result.stdout, line('skipped', path, '\\b'));
    assert.match(result.stdout, /^skipped package\.json\b/m);
    assert.equal(read('sandbox/compose.project.yml'), fileAt(files(['claude']), 'sandbox/compose.project.yml').content);
    assert.equal(read('agentrite.json'), edited);
  },
);

// R4: a project that holds the files of the release before is not read, changed or mentioned.

// The old shim and compose file of a project, with a mode and a content that a write over them would change.
function withOldSandboxFiles(base) {
  mkdirSync(join(base, 'agent'), { recursive: true });
  writeFileSync(join(base, 'agent.sh'), '#!/bin/sh\necho old\n');
  chmodSync(join(base, 'agent.sh'), 0o750);
  writeFileSync(join(base, 'agent', 'compose.project.yml'), 'name: my-app-agent\n');
  chmodSync(join(base, 'agent', 'compose.project.yml'), 0o640);
}

function assertOldSandboxFilesKept(base, result) {
  assert.equal(readFileSync(join(base, 'agent.sh'), 'utf-8'), '#!/bin/sh\necho old\n');
  assert.equal(statSync(join(base, 'agent.sh')).mode & 0o777, 0o750);
  assert.equal(readFileSync(join(base, 'agent', 'compose.project.yml'), 'utf-8'), 'name: my-app-agent\n');
  assert.equal(statSync(join(base, 'agent', 'compose.project.yml')).mode & 0o777, 0o640);
  for (const output of result.stdout.split('\n')) assert.doesNotMatch(output, /agent\.sh|agent\//);
}

test(
  'init writes the sandbox of this release beside the files of the release before, and leaves them',
  (testContext) => {
    const { base, run, read } = project(testContext);
    withOldSandboxFiles(base);

    const result = run('init', 'claude');

    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /^wrote sandbox\.sh$/m);
    assert.match(result.stdout, /^wrote sandbox\/compose\.project\.yml$/m);
    const compose = read('sandbox/compose.project.yml');
    assert.match(compose, /^ {2}sandbox:$/m);
    assert.equal(compose.match(/my-app-sandbox/g).length, 2);
    assert.ok(compose.includes('${SANDBOX_MEM_LIMIT:-8g}') && compose.includes('${SANDBOX_CPUS:-6}'));
    assertOldSandboxFilesKept(base, result);
  },
);

test('init --no-sandbox writes neither file of this release beside the files of the release before', (testContext) => {
  const { base, run } = project(testContext);
  withOldSandboxFiles(base);

  const result = run('init', OPTION, 'claude');

  assert.equal(result.status, 0, result.stderr);
  assert.equal(exists(join(base, 'sandbox.sh')), false);
  assert.equal(exists(join(base, 'sandbox')), false);
  assertOldSandboxFilesKept(base, result);
});

// agentrite.json

const SETTINGS_TEMPLATE = readFileSync(new URL('../templates/project/agentrite.json', import.meta.url), 'utf-8');
const KIT_ORDER = ['claude', 'opencode'];
const WITH_FILE_REFUSAL =
  'agentrite: the project has an agentrite.json, and the settings are read from it, not from the arguments.\n' +
  'To change a setting, edit the file. Then run: npx agentrite init, with no argument, which writes what is missing\n';

// Every path under `base`, node_modules apart, with what a file holds.
function snapshot(base, directory = '') {
  const entries = readdirSync(join(base, directory), { withFileTypes: true });
  return entries.flatMap((entry) => {
    const path = join(directory, entry.name);
    if (path === 'node_modules') return [];
    if (entry.isDirectory()) return [[path, null], ...snapshot(base, path)];
    return [[path, entry.isFile() ? readFileSync(join(base, path), 'utf-8') : null]];
  });
}

// R8, R9, and R2 of unit 0065
test('init writes the file for every combination of harnesses and options', (testContext) => {
  for (const harnesses of [['claude'], ['opencode'], ['claude', 'opencode'], ['opencode', 'claude']]) {
    for (const sandbox of [true, false]) {
      for (const orchestrator of [true, false]) {
        for (const defaultBranch of [undefined, 'main']) {
          const { run, read } = project(testContext);
          const args = [
            ...harnesses,
            ...(sandbox ? [] : [OPTION]),
            ...(orchestrator ? [] : [NO_ORCHESTRATOR]),
            ...(defaultBranch === undefined ? [] : [BRANCH, defaultBranch]),
          ];

          const result = run('init', ...args);

          assert.equal(result.status, 0, `${args.join(' ')}: ${result.stderr}`);
          const expected = kitSettingsText({
            defaultBranch: defaultBranch ?? 'master',
            harnesses: KIT_ORDER.filter((harness) => harnesses.includes(harness)),
            sandbox,
            ...(orchestrator ? {} : { orchestrator: false }),
          });
          assert.equal(read('agentrite.json'), expected, args.join(' '));
          assert.equal(result.stdout.split('\n')[0], 'wrote agentrite.json');
        }
      }
    }
  }
});

// R10
test('init takes --default-branch before, between and after the harnesses, and the last one given', (testContext) => {
  for (const args of [
    [BRANCH, 'main', 'claude', 'opencode'],
    ['claude', BRANCH, 'main', 'opencode'],
    ['claude', 'opencode', BRANCH, 'main'],
    [BRANCH, 'develop', 'claude', BRANCH, 'main', 'opencode'],
  ]) {
    const { run, read } = project(testContext);
    assert.equal(run('init', ...args).status, 0, args.join(' '));
    assert.equal(read('agentrite.json'), SETTINGS_TEMPLATE.replace('"master"', '"main"'), args.join(' '));
  }
});

// R9, R15
test('init claude opencode and init opencode claude both write the default file, byte for byte', (testContext) => {
  const first = project(testContext);
  assert.equal(first.run('init', 'claude', 'opencode').status, 0);
  assert.equal(first.read('agentrite.json'), SETTINGS_TEMPLATE);

  const second = project(testContext);
  const result = second.run('init', 'opencode', 'claude');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(second.read('agentrite.json'), SETTINGS_TEMPLATE);
  // Every other file is written and listed in the order the harnesses were given in, as before.
  const wrappers = linesOf(result).filter((line) => line.includes('/agents/'));
  assert.deepEqual(
    wrappers,
    plannedFiles(['opencode', 'claude'], KIT_ROLES).map((file) => `wrote ${file.path}`),
  );
  assert.match(second.read('AGENTS.md'), /^\* `\.opencode\/agents\/`\n\* `\.claude\/agents\/`$/m);
});

// 0125 R19
test('init with no agentrite.json writes the review-merger into roles after the four roles, with its wrappers', (t) => {
  const { run, read } = project(t);

  const result = run('init', 'claude', 'opencode');

  assert.equal(result.status, 0, result.stderr);
  const { roles } = JSON.parse(read('agentrite.json'));
  const kitRoles = ['specifier', 'planner', 'implementer', 'reviewer', 'review-merger'];
  assert.deepEqual(Object.keys(roles).slice(0, 5), kitRoles);
  assert.equal(roles['review-merger'], 'node_modules/agentrite/roles/review-merger.md');
  const lines = linesOf(result);
  assert.ok(lines.includes('wrote .claude/agents/review-merger.md'), result.stdout);
  assert.ok(lines.includes('wrote .opencode/agents/review-merger.md'), result.stdout);
  const wrapper = read('.claude/agents/review-merger.md');
  assert.match(wrapper, /^Read `node_modules\/agentrite\/roles\/review-merger\.md` in/m);
});

// 0125 R19
test('a project whose agentrite.json has no review-merger is taken by init and by refresh', (t) => {
  const { base, run } = project(t);
  const settings = JSON.parse(SETTINGS_TEMPLATE);
  delete settings.roles['review-merger'];
  writeFileSync(join(base, 'agentrite.json'), `${JSON.stringify(settings, null, 2)}\n`);

  const init = run('init');
  const refresh = run('refresh');

  assert.equal(init.status, 0, init.stderr);
  assert.equal(refresh.status, 0, refresh.stderr);
  assert.ok(!exists(join(base, '.claude/agents/review-merger.md')));
});

// 0153 R3
test('init with no agentrite.json writes the spec-reviewer into roles after the review-merger', (testContext) => {
  const { run, read } = project(testContext);

  const result = run('init', 'claude', 'opencode');

  assert.equal(result.status, 0, result.stderr);
  const { roles } = JSON.parse(read('agentrite.json'));
  assert.deepEqual(Object.keys(roles), [
    'specifier',
    'planner',
    'implementer',
    'reviewer',
    'review-merger',
    'spec-reviewer',
  ]);
  assert.equal(roles['spec-reviewer'], 'node_modules/agentrite/roles/spec-reviewer.md');
  const lines = linesOf(result);
  assert.ok(lines.includes('wrote .claude/agents/spec-reviewer.md'), result.stdout);
  assert.ok(lines.includes('wrote .opencode/agents/spec-reviewer.md'), result.stdout);
  const wrapper = read('.claude/agents/spec-reviewer.md');
  assert.match(wrapper, /^Read `node_modules\/agentrite\/roles\/spec-reviewer\.md` in/m);
});

// 0153 R4
test('a project whose agentrite.json has no spec-reviewer is taken by init and refresh, as it is', (testContext) => {
  const { base, run } = project(testContext);
  const settings = JSON.parse(SETTINGS_TEMPLATE);
  delete settings.roles['spec-reviewer'];
  const written = `${JSON.stringify(settings, null, 2)}\n`;
  writeFileSync(join(base, 'agentrite.json'), written);

  const wrappers = ['.claude/agents/spec-reviewer.md', '.opencode/agents/spec-reviewer.md'];
  for (const command of ['init', 'refresh']) {
    const result = run(command);

    assert.equal(result.status, 0, result.stderr);
    for (const wrapper of wrappers) assert.ok(!exists(join(base, wrapper)), `${command} wrote ${wrapper}`);
    assert.equal(readFileSync(join(base, 'agentrite.json'), 'utf8'), written, command);
  }
});

// R8
test('init prints the file it wrote after its notices, and the notice of the default branch last', (testContext) => {
  const { base, run, read } = project(testContext);
  writeFileSync(join(base, 'AGENTS.md'), '# Our own instructions\n');
  writeFileSync(join(base, 'CLAUDE.md'), 'our own\n');

  const result = run('init', 'claude');

  assert.equal(result.status, 0, result.stderr);
  assert.equal(linesOf(result)[0], 'wrote agentrite.json');
  const content = read('agentrite.json');
  const notice = defaultBranchNotice('master');
  assert.ok(result.stdout.endsWith(`\n${content}\n${notice}`), result.stdout);
  assert.ok(result.stdout.indexOf(CLAUDE_NOTICE) < result.stdout.indexOf(content));
  assert.ok(result.stdout.indexOf('AGENTS.md exists') < result.stdout.indexOf(CLAUDE_NOTICE));
});

test('the notice of the default branch says what was written and where it is changed, and not by which option', () => {
  const notice = defaultBranchNotice('master').replaceAll('\n', ' ');
  assert.match(notice, /master was written as the default branch, because none was named/);
  assert.match(notice, /A project whose default branch is another changes defaultBranch in agentrite\.json/);
  assert.doesNotMatch(notice, /--default-branch/);
  for (const line of defaultBranchNotice('master').split('\n')) assert.ok(line.length <= 120, line);
});

test('init with --default-branch prints the file it wrote and no notice of the default branch', (testContext) => {
  const { run, read } = project(testContext);

  const result = run('init', 'claude', BRANCH, 'main');

  assert.equal(result.status, 0, result.stderr);
  assert.ok(result.stdout.endsWith(`\n\n${read('agentrite.json')}`), result.stdout);
  assert.doesNotMatch(result.stdout, /was written as the default branch/);
  // Also when the name given is the one that is written unasked.
  const named = project(testContext);
  assert.doesNotMatch(named.run('init', 'claude', BRANCH, 'master').stdout, /was written as the default branch/);
  assert.equal(named.read('agentrite.json').includes('"defaultBranch": "master"'), true);
});

// R10
test('init with --default-branch and no name, or an empty one, says why, writes nothing and exits 2', (testContext) => {
  for (const args of [['claude', BRANCH], ['claude', BRANCH, ''], [BRANCH]]) {
    const { base, run } = project(testContext);
    const before = snapshot(base);

    const result = run('init', ...args);

    assert.equal(result.status, 2, args.join(' '));
    assert.equal(result.stdout, '');
    assert.equal(result.stderr, `--default-branch needs the name of a branch\n${INIT_USAGE}\n`);
    assert.deepEqual(snapshot(base), before);
  }
});

// R13
test(
  'init with no harness, in a project with no agentrite.json, prints its usage, writes nothing and exits 2',
  (testContext) => {
    for (const args of [[], [OPTION], [BRANCH, 'main'], [OPTION, BRANCH, 'main']]) {
      const { base, run } = project(testContext);
      const before = snapshot(base);

      const result = run('init', ...args);

      assert.equal(result.status, 2, args.join(' '));
      assert.equal(result.stdout, '');
      assert.equal(result.stderr, `${INIT_USAGE}\n`);
      assert.deepEqual(snapshot(base), before);
    }
  },
);

test('an init that refuses for package.json or the lockfile has written no agentrite.json', (testContext) => {
  const breakers = [
    (base) => rmSync(join(base, 'package.json')),
    (base) => writeFileSync(join(base, 'package.json'), 'not json'),
    (base) => writeFileSync(join(base, 'package.json'), '{\n  "dependencies": {}\n}\n'),
    (base) => writeFileSync(join(base, 'package-lock.json'), 'not json'),
  ];
  for (const breakIt of breakers) {
    const { base, run } = project(testContext);
    breakIt(base);
    const before = snapshot(base);

    const result = run('init', 'claude');

    assert.equal(result.status, 1);
    assert.equal(result.stdout, '');
    assert.deepEqual(snapshot(base), before);
    assert.equal(exists(join(base, 'agentrite.json')), false);
  }
});

// R13. `.dockerignore` is the last thing init reads, so it is the one a refusal came too late for.
test('an init that refuses for a .dockerignore it cannot read has written no agentrite.json', (testContext) => {
  const { base, run } = project(testContext);
  mkdirSync(join(base, '.dockerignore'));
  const before = snapshot(base);

  const result = run('init', 'claude');

  assert.equal(result.status, 1);
  assert.match(result.stderr, /^agentrite: /);
  assert.equal(result.stdout, '');
  assert.deepEqual(snapshot(base), before);
  assert.equal(exists(join(base, 'agentrite.json')), false);
});

// R11
test('init with no argument takes the harnesses and the sandbox from the file, and leaves the file', (testContext) => {
  const { base, run, read } = project(testContext);
  const settings = kitSettingsText({ defaultBranch: 'main', harnesses: ['opencode'], sandbox: true });
  writeFileSync(join(base, 'agentrite.json'), settings);
  const given = project(testContext);
  const expected = given.run('init', 'opencode');

  const result = run('init');

  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, '');
  assert.equal(
    result.stdout,
    ['skipped agentrite.json, which exists', ...linesOf(expected).slice(1), '', NO_REPOSITORY, ''].join('\n'),
  );
  assert.equal(read('agentrite.json'), settings);
  for (const [path, content] of snapshot(given.base)) {
    if (path !== 'agentrite.json') assert.equal(exists(join(base, path)), true, path);
    if (path !== 'agentrite.json' && content !== null) assert.equal(read(path), content, path);
  }
  assert.equal(exists(join(base, '.claude')), false);
  assert.doesNotMatch(result.stdout, /defaultBranch|was written as the default branch/);
});

// R11, R14
test('init with no argument and sandbox false asks for no name and reads no lockfile', (testContext) => {
  const { base, run, read } = project(testContext, { lockfile: 'not json' });
  writeFileSync(join(base, 'package.json'), '{\n  "dependencies": {}\n}\n');
  const settings = kitSettingsText({ defaultBranch: 'master', harnesses: ['claude'], sandbox: false });
  writeFileSync(join(base, 'agentrite.json'), settings);

  const result = run('init');

  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, '');
  assert.equal(linesOf(result)[0], 'skipped agentrite.json, which exists');
  for (const path of PROCESS_PATHS) assert.match(result.stdout, line('wrote', path, '$'));
  for (const path of SANDBOX_FILES) assert.equal(exists(join(base, path)), false, path);
  assert.equal(read('agentrite.json'), settings);

  // With sandbox true, the same project is refused for its name.
  const other = project(testContext);
  writeFileSync(join(other.base, 'package.json'), '{\n  "dependencies": {}\n}\n');
  writeFileSync(join(other.base, 'agentrite.json'), settings.replace('false', 'true'));
  const refused = other.run('init');
  assert.equal(refused.status, 1);
  assert.match(refused.stderr, /has no name/);
});

// R12
test('init given an argument in a project with an agentrite.json refuses, and writes nothing', (testContext) => {
  const valid = kitSettingsText({ defaultBranch: 'main', harnesses: ['claude'], sandbox: false });
  for (const settings of [valid, 'not json']) {
    for (const args of [
      ['claude'],
      [OPTION],
      [NO_ORCHESTRATOR],
      [BRANCH, 'main'],
      ['claude', OPTION, BRANCH, 'main'],
      ['claude', NO_ORCHESTRATOR],
      ['opencode'],
    ]) {
      const { base, run } = project(testContext);
      writeFileSync(join(base, 'agentrite.json'), settings);
      const before = snapshot(base);

      const result = run('init', ...args);

      assert.equal(result.status, 1, args.join(' '));
      assert.equal(result.stdout, '');
      assert.equal(result.stderr, WITH_FILE_REFUSAL);
      assert.deepEqual(snapshot(base), before);
    }
  }
});

// R5
test(
  'init with no argument in a project whose agentrite.json is not valid refuses, and writes nothing',
  (testContext) => {
    for (const settings of ['not json', '{ "defaultBranch": "main", "harnesses": [], "sandbox": true }']) {
      const { base, run } = project(testContext);
      writeFileSync(join(base, 'agentrite.json'), settings);
      const before = snapshot(base);

      const result = run('init');

      assert.equal(result.status, 1);
      assert.equal(result.stdout, '');
      assert.match(result.stderr, /^agentrite: agentrite\.json/);
      assert.deepEqual(snapshot(base), before);
    }
  },
);

// Unit 0054, R1, R5
test('init --default-branch main opencode writes the default file with main and opencode alone', (testContext) => {
  const { run, read } = project(testContext);

  const result = run('init', BRANCH, 'main', 'opencode');

  assert.equal(result.status, 0, result.stderr);
  assert.equal(
    read('agentrite.json'),
    SETTINGS_TEMPLATE.replace('"master"', '"main"').replace('["claude", "opencode"]', '["opencode"]'),
  );
});

// Unit 0054, R4
test(
  'init given harnesses in a project without the kit installed refuses for standards, and writes nothing',
  (testContext) => {
    const { base, run } = project(testContext);
    rmSync(join(base, 'node_modules'), { recursive: true });
    const before = snapshot(base);

    const result = run('init', 'claude', 'opencode');

    assert.equal(result.status, 1);
    assert.equal(result.stdout, '');
    assert.equal(
      result.stderr,
      'agentrite: agentrite.json: standards is "node_modules/agentrite/standards.md", and there is no file at it. ' +
        "It must name a file in the project's working tree\n",
    );
    assert.deepEqual(snapshot(base), before);
    assert.equal(exists(join(base, 'agentrite.json')), false);
  },
);

// Unit 0054, R1, R4
test(
  'init with no argument in a project whose agentrite.json lacks roles refuses, and writes nothing',
  (testContext) => {
    const { base, run } = project(testContext);
    const settings = kitSettingsText({ defaultBranch: 'main', harnesses: ['claude'], sandbox: false });
    const withoutRoles = JSON.stringify({ ...JSON.parse(settings), roles: undefined });
    writeFileSync(join(base, 'agentrite.json'), withoutRoles);
    const before = snapshot(base);

    const result = run('init');

    assert.equal(result.status, 1);
    assert.equal(result.stdout, '');
    assert.equal(
      result.stderr,
      'agentrite: agentrite.json: roles is missing. It must hold an object from each of the roles specifier, ' +
        "planner, implementer and reviewer, and from any role of the project's own, to the path of its file\n",
    );
    assert.deepEqual(snapshot(base), before);
  },
);

// Unit 0166, R1
test('init writes "extensions": {} after roles, with and without --sandbox-only', (testContext) => {
  for (const args of [['claude'], ['--sandbox-only', 'claude']]) {
    const { run, read } = project(testContext);

    const result = run('init', ...args);

    assert.equal(result.status, 0, result.stderr);
    assert.match(read('agentrite.json'), /^ {2}},\n {2}"extensions": \{\},\n {2}"wrapWidth"/m, args.join(' '));
  }
});

test('init in a project whose agentrite.json lacks extensions refuses, and writes nothing', (testContext) => {
  const { base, run } = project(testContext);
  const settings = kitSettingsText({ defaultBranch: 'main', harnesses: ['claude'], sandbox: false });
  writeFileSync(join(base, 'agentrite.json'), JSON.stringify({ ...JSON.parse(settings), extensions: undefined }));
  const before = snapshot(base);

  const result = run('init');

  assert.equal(result.status, 1);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, /^agentrite: agentrite\.json: extensions is missing\. .* adds "extensions": \{\}\n$/);
  assert.deepEqual(snapshot(base), before);
});

// opencode.json and CLAUDE.md, which load process.md and standards.md

const OPENCODE_WITH_COMMENT = `{\n  // ours\n  "instructions": ["${PROCESS}", "${STANDARDS}"]\n}\n`;
// What can be at the path of opencode.json and cannot be amended, each with what makes it so.
const UNAMENDABLE = {
  'not JSON': 'not json\n',
  'a JSON list': '[]\n',
  null: 'null\n',
  'a string of instructions': '{ "instructions": "x" }\n',
};

// R3
test('init opencode writes opencode.json as R3 gives it, after the line of package.json', (testContext) => {
  for (const args of [['opencode'], ['claude', 'opencode'], ['opencode', OPTION], ['claude', 'opencode', OPTION]]) {
    const { run, read } = project(testContext);

    const result = run('init', ...args);

    assert.equal(result.status, 0, result.stderr);
    assert.equal(read('opencode.json'), OPENCODE, args.join(' '));
    const lines = linesOf(result);
    assert.equal(lines[lines.indexOf('changed package.json') + 1], 'wrote opencode.json', args.join(' '));
    assert.doesNotMatch(noticesOf(result), /opencode\.json/);
  }
});

// R4
test('init amends an opencode.json that is an object without the paths, and prints no notice of it', (testContext) => {
  const onlyProcess = `{\n  "instructions": ["${PROCESS}"]\n}\n`;
  for (const text of ['{\n  "model": "x"\n}\n', '{\n\t"instructions": ["a.md"]\n}', onlyProcess]) {
    const { base, run, read } = project(testContext);
    writeFileSync(join(base, 'opencode.json'), text);

    const result = run('init', 'opencode');

    assert.equal(result.status, 0, result.stderr);
    assert.equal(read('opencode.json'), opencodeVerdict({ found: true, text }, [STANDARDS]).content);
    const { instructions } = JSON.parse(read('opencode.json'));
    assert.deepEqual(instructions.slice(-2), [PROCESS, STANDARDS], text);
    assert.ok(linesOf(result).includes('changed opencode.json'), result.stdout);
    assert.doesNotMatch(noticesOf(result), /opencode\.json/);
  }
});

// R4, R5
test('init leaves an opencode.json that loads the paths, also one with a comment, and says so', (testContext) => {
  for (const text of [`{ "instructions": ["a.md", "${PROCESS}", "${STANDARDS}"] }`, OPENCODE_WITH_COMMENT]) {
    const { base, run, read } = project(testContext);
    writeFileSync(join(base, 'opencode.json'), text);

    const result = run('init', 'opencode');

    assert.equal(result.status, 0, result.stderr);
    assert.equal(read('opencode.json'), text);
    const line = `skipped opencode.json, which loads ${PROCESS} and ${STANDARDS}`;
    assert.ok(linesOf(result).includes(line), result.stdout);
    assert.doesNotMatch(noticesOf(result), /opencode\.json/);
  }
});

// R5
test(
  'init leaves an opencode.json it cannot amend, with a notice of why, writes the rest and exits 0',
  (testContext) => {
    const plain = project(testContext);
    const expected = plain.run('init', 'opencode');
    const cases = { ...UNAMENDABLE, 'a directory': null };

    for (const [name, text] of Object.entries(cases)) {
      const { base, run, read } = project(testContext);
      if (text === null) mkdirSync(join(base, 'opencode.json'));
      else writeFileSync(join(base, 'opencode.json'), text);

      const result = run('init', 'opencode');

      assert.equal(result.status, 0, `${name}: ${result.stderr}`);
      assert.equal(result.stderr, '', name);
      if (text === null) assert.ok(statSync(join(base, 'opencode.json')).isDirectory(), name);
      else assert.equal(read('opencode.json'), text, name);
      const swapped = linesOf(expected).map((line) =>
        line === 'wrote opencode.json' ? 'skipped opencode.json, which cannot be amended' : line,
      );
      assert.deepEqual(linesOf(result), swapped, name);
      const verdict = opencodeVerdict(text === null ? { found: true, error: 'x' } : { found: true, text }, [STANDARDS]);
      if (text !== null) {
        assert.ok(noticesOf(result).includes(opencodeInitNotice(verdict.problem, verdict.lacks)), name);
      }
      assert.match(noticesOf(result), /^opencode\.json was left as it is, because /m, name);
      assert.ok(noticesOf(result).indexOf('opencode.json was left') < noticesOf(result).indexOf('"harnesses"'), name);
      for (const [path, content] of snapshot(plain.base)) {
        if (path === 'opencode.json' || content === null) continue;
        assert.equal(read(path), content, `${name}: ${path}`);
      }
    }
  },
);

// R18 of unit 0052
test(
  'init leaves a not-JSON opencode.json that quotes only process.md, with a notice naming standards.md',
  (testContext) => {
    const { base, run, read } = project(testContext);
    const text = `{\n  // ours\n  "instructions": ["${PROCESS}"]\n}\n`;
    writeFileSync(join(base, 'opencode.json'), text);

    const result = run('init', 'opencode');

    assert.equal(result.status, 0, result.stderr);
    assert.equal(read('opencode.json'), text);
    assert.ok(linesOf(result).includes('skipped opencode.json, which cannot be amended'), result.stdout);
    const notice = noticesOf(result);
    assert.ok(notice.includes(`Add them by hand:\n\n${STANDARDS}\n\n`), notice);
    assert.ok(!notice.includes(`\n${PROCESS}\n`), notice);
  },
);

// R6
test('an opencode.json that is not JSON neither stops init nor is written before a refusal', (testContext) => {
  const refused = project(testContext);
  writeFileSync(join(refused.base, 'package.json'), '{\n  "dependencies": {}\n}\n');
  writeFileSync(join(refused.base, 'opencode.json'), 'not json\n');
  const before = snapshot(refused.base);
  const refusal = refused.run('init', 'opencode');
  assert.equal(refusal.status, 1);
  assert.match(refusal.stderr, /has no name/);
  assert.deepEqual(snapshot(refused.base), before);

  const { base, run, read } = project(testContext);
  writeFileSync(join(base, 'opencode.json'), 'not json\n');
  const result = run('init', 'opencode');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(read('opencode.json'), 'not json\n');
  for (const path of ['agentrite.json', 'AGENTS.md', 'CLAUDE.md', '.opencode', 'sandbox.sh']) {
    assert.ok(exists(join(base, path)), path);
  }
});

// R7
test('init claude neither reads, writes nor names opencode.json, whatever is at its path', (testContext) => {
  const cases = { none: undefined, ...UNAMENDABLE, 'an object': '{ "model": "x" }\n', 'a directory': null };
  for (const [name, text] of Object.entries(cases)) {
    const { base, run, read } = project(testContext);
    if (text === null) mkdirSync(join(base, 'opencode.json'));
    else if (text !== undefined) writeFileSync(join(base, 'opencode.json'), text);

    const result = run('init', 'claude');

    assert.equal(result.status, 0, `${name}: ${result.stderr}`);
    assert.doesNotMatch(result.stdout, /opencode\.json/, name);
    if (text === undefined) assert.equal(exists(join(base, 'opencode.json')), false, name);
    else if (text === null) assert.ok(statSync(join(base, 'opencode.json')).isDirectory(), name);
    else assert.equal(read('opencode.json'), text, name);
  }
});

// R2
test('init claude notices an existing CLAUDE.md only for the lines it lacks', (testContext) => {
  const cases = [
    ['our own\n', CLAUDE_NOTICE],
    ['# Ours\n\n@AGENTS.md\n', claudeInitNotice([`@${PROCESS}`, `@${STANDARDS}`], CLAUDE_READERS)],
    [`# Ours\n\n@${PROCESS}\n@AGENTS.md\n`, claudeInitNotice([`@${STANDARDS}`], CLAUDE_READERS)],
    [`# Ours\n\n@${PROCESS}\n@${STANDARDS}\n@AGENTS.md\n`, undefined],
    [`# Ours\r\n\r\n@${PROCESS}\r\n@${STANDARDS}\r\n@AGENTS.md\r\n`, undefined],
  ];
  for (const [text, notice] of cases) {
    const { base, run, read } = project(testContext);
    writeFileSync(join(base, 'CLAUDE.md'), text);

    const result = run('init', 'claude');

    assert.equal(result.status, 0, result.stderr);
    assert.equal(read('CLAUDE.md'), text);
    assert.ok(linesOf(result).includes('skipped CLAUDE.md, which exists'), result.stdout);
    if (notice === undefined) assert.doesNotMatch(noticesOf(result), /CLAUDE\.md/, JSON.stringify(text));
    else assert.ok(noticesOf(result).includes(notice), JSON.stringify(text));
  }
});

// R2
test('init opencode does not notice an existing CLAUDE.md that lacks the lines', (testContext) => {
  const { base, run } = project(testContext);
  writeFileSync(join(base, 'CLAUDE.md'), 'our own\n');

  const result = run('init', 'opencode');

  assert.equal(result.status, 0, result.stderr);
  assert.ok(linesOf(result).includes('skipped CLAUDE.md, which exists'), result.stdout);
  assert.doesNotMatch(noticesOf(result), /CLAUDE\.md/);
});

// Unit 0054: what follows the settings.

const HOUSE = 'rules/house.md';
const OWN_PLANNER = '---\ndescription: Plans as this project does.\n---\n\n# Our planner\n';

// A file at each path of `standards` that is the project's own, under rules/.
function writeOwnStandards(base, standards) {
  mkdirSync(join(base, 'rules'), { recursive: true });
  for (const path of [standards].flat().filter((each) => each.startsWith('rules/'))) {
    writeFileSync(join(base, path), '# Our standards\n');
  }
}

// A project with both harnesses and no sandbox, whose agentrite.json names `standards` and the planner's file
// `planner`, with a file at each.
function ownProject(testContext, { standards = HOUSE, planner = KIT_SETTINGS.roles.planner }) {
  const made = project(testContext);
  const settings = { ...KIT_SETTINGS, roles: { ...KIT_SETTINGS.roles, planner } };
  const text = kitSettingsText({ defaultBranch: 'main', harnesses: ['claude', 'opencode'], sandbox: false });
  writeFileSync(join(made.base, 'agentrite.json'), JSON.stringify({ ...JSON.parse(text), ...settings, standards }));
  writeOwnStandards(made.base, standards);
  if (planner !== KIT_SETTINGS.roles.planner) writeFileSync(join(made.base, planner), OWN_PLANNER);
  return made;
}

// R13, R14
test(
  'init writes the list after the wrappers and before AGENTS.md, with the files the settings give',
  (testContext) => {
    const { run, read } = project(testContext);

    const result = run('init', 'claude', 'opencode');

    assert.equal(result.status, 0, result.stderr);
    const wrappers = plannedFiles(['claude', 'opencode'], KIT_ROLES).map((file) => `wrote ${file.path}`);
    assert.deepEqual(linesOf(result).slice(0, wrappers.length + 5), [
      'wrote agentrite.json',
      ...wrappers,
      `wrote ${LIST}`,
      `wrote ${REVIEWS_IGNORE}`,
      'wrote AGENTS.md',
      'wrote CLAUDE.md',
    ]);
    assert.equal(read(LIST), instructionsList(KIT_SETTINGS));
  },
);

test('init skips a list that exists, and leaves it as it is', (testContext) => {
  const { base, run, read } = project(testContext);
  mkdirSync(join(base, '.agentrite'));
  writeFileSync(join(base, LIST), 'ours\n');

  const result = run('init', 'claude');

  assert.equal(result.status, 0, result.stderr);
  assert.equal(read(LIST), 'ours\n');
  assert.ok(linesOf(result).includes(`skipped ${LIST}, which exists`), result.stdout);
});

// Unit 0175: the file that keeps the review findings out of git.

test('init writes .reviews/.gitignore with its two lines, with the sandbox and without it', (testContext) => {
  for (const args of [['claude'], [OPTION, 'claude']]) {
    const { run, read } = project(testContext);

    const result = run('init', ...args);

    assert.equal(result.status, 0, result.stderr);
    assert.equal(read(REVIEWS_IGNORE), REVIEWS_IGNORE_CONTENT, args.join(' '));
    assert.ok(linesOf(result).includes(`wrote ${REVIEWS_IGNORE}`), result.stdout);
  }
});

test('init leaves what is at the path of .reviews/.gitignore, and says it skipped it', (testContext) => {
  for (const [kind, make] of [
    ['file', (path) => writeFileSync(path, 'ours\n')],
    ['directory', (path) => mkdirSync(path)],
    ['dangling link', (path) => symlinkSync('no-such-target', path)],
  ]) {
    const { base, run } = project(testContext);
    mkdirSync(join(base, '.reviews'));
    make(join(base, REVIEWS_IGNORE));
    const before = snapshot(join(base, '.reviews'));
    const typeBefore = lstatSync(join(base, REVIEWS_IGNORE)).mode;

    const result = run('init', 'claude');

    assert.equal(result.status, 0, `${kind}: ${result.stderr}`);
    assert.ok(linesOf(result).includes(`skipped ${REVIEWS_IGNORE}, which exists`), result.stdout);
    assert.deepEqual(snapshot(join(base, '.reviews')), before, kind);
    assert.equal(lstatSync(join(base, REVIEWS_IGNORE)).mode, typeBefore, kind);
  }
});

test(
  'after init git ignores everything in .reviews but the .gitignore, at the root of a repository and below it',
  (testContext) => {
    for (const prefix of ['', 'app/']) {
      const { base, run } = project(testContext);
      const top = prefix === '' ? base : temporaryDirectory(testContext, 'agentrite-init-repository-');
      const root = join(top, prefix);
      if (prefix !== '') cpSync(base, root, { recursive: true });
      git(top, 'init', '-q', '--template=');
      const result = prefix === '' ? run('init', 'claude') : runIn(root, 'init', 'claude');
      assert.equal(result.status, 0, result.stderr);
      mkdirSync(join(root, '.reviews', '0001-a-unit'));
      writeFileSync(join(root, '.reviews', '0001-a-unit', 'review.md'), 'a finding\n');

      // Without the developer's own excludes, those of the git template above among them, which may ignore .reviews/
      // and hide what the file does.
      const unexcluded = ['-c', 'core.excludesFile=/dev/null'];
      const status = git(top, ...unexcluded, 'status', '--porcelain', '--untracked-files=all').split('\n');
      assert.deepEqual(
        status.filter((entry) => entry.includes('.reviews')),
        [`?? ${prefix}${REVIEWS_IGNORE}`],
      );
      git(root, ...unexcluded, 'add', '.');
      const staged = git(top, 'diff', '--cached', '--name-only').split('\n');
      assert.deepEqual(
        staged.filter((entry) => entry.includes('.reviews')),
        [`${prefix}${REVIEWS_IGNORE}`],
      );
    }
  },
);

test('init neither reads nor writes the .gitignore of the project', (testContext) => {
  const plain = project(testContext);
  const expected = plain.run('init', 'claude');
  assert.equal(expected.status, 0, expected.stderr);
  assert.equal(exists(join(plain.base, '.gitignore')), false);

  const own = project(testContext);
  writeFileSync(join(own.base, '.gitignore'), 'node_modules\n');
  assert.equal(own.run('init', 'claude').status, 0);
  assert.equal(own.read('.gitignore'), 'node_modules\n');

  const directory = project(testContext);
  mkdirSync(join(directory.base, '.gitignore'));
  const result = directory.run('init', 'claude');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, expected.stdout);
});

// Unit 0056, R6: init removes nothing
test('init in a project whose wrappers of a role that is gone are there removes nothing', (testContext) => {
  const { base, run } = project(testContext);
  const text = kitSettingsText({ defaultBranch: 'main', harnesses: ['claude'], sandbox: false });
  writeFileSync(join(base, 'agentrite.json'), text);
  mkdirSync(join(base, '.claude/agents'), { recursive: true });
  const instruction =
    'Read `x.md` in the project root and follow it. It is your instruction; this file holds none of its own.';
  const stale = `---\nname: gone\ndescription: Gone.\n---\n\n${instruction}\n`;
  writeFileSync(join(base, '.claude/agents/gone.md'), stale);

  const result = run('init');

  assert.equal(result.status, 0, result.stderr);
  assert.doesNotMatch(result.stdout, /removed/);
  assert.equal(readFileSync(join(base, '.claude/agents/gone.md'), 'utf-8'), stale);
});

// Unit 0056, R5, R9
test(
  'init in a project that names a role of its own writes its wrappers for the harnesses and lists it',
  (testContext) => {
    const { base, run, read } = project(testContext);
    const text = kitSettingsText({ defaultBranch: 'main', harnesses: ['opencode'], sandbox: false });
    const roles = { ...KIT_SETTINGS.roles, 'security-reviewer': 'rules/security-reviewer.md' };
    writeFileSync(join(base, 'agentrite.json'), JSON.stringify({ ...JSON.parse(text), roles }));
    mkdirSync(join(base, 'rules'));
    writeFileSync(join(base, 'rules/security-reviewer.md'), '---\ndescription: Reviews security.\n---\n\n# S\n');

    const result = run('init');

    assert.equal(result.status, 0, result.stderr);
    assert.ok(linesOf(result).includes('wrote .opencode/agents/security-reviewer.md'), result.stdout);
    assert.ok(!exists(join(base, '.claude/agents/security-reviewer.md')));
    assert.match(read('.opencode/agents/security-reviewer.md'), /^Read `rules\/security-reviewer\.md` in the project/m);
    assert.equal(read(LIST), instructionsList({ standards: KIT_SETTINGS.standards, roles }));
    assert.match(
      read(LIST),
      /\* security-reviewer: \[`rules\/security-reviewer\.md`\]\(\.\.\/rules\/security-reviewer\.md\)\n/,
    );
  },
);

// R9, R11, R13
test('init in a project with its own standards and planner writes everything from them', (testContext) => {
  const { run, read } = ownProject(testContext, { planner: 'rules/planner.md' });

  const result = run('init');

  assert.equal(result.status, 0, result.stderr);
  const lines = read('CLAUDE.md').split('\n');
  assert.deepEqual(lines.slice(lines.indexOf(`@${PROCESS}`), lines.indexOf('@AGENTS.md') + 1), [
    `@${PROCESS}`,
    `@${HOUSE}`,
    '@AGENTS.md',
  ]);
  assert.doesNotMatch(read('CLAUDE.md'), /standards\.md/);
  assert.equal(
    read('opencode.json'),
    `{\n  "$schema": "https://opencode.ai/config.json",\n` +
      `  "instructions": [\n    "${PROCESS}",\n    "${HOUSE}"\n  ]\n}\n`,
  );
  assert.ok(read(LIST).includes(`* Standards: [\`${HOUSE}\`](../${HOUSE})\n`));
  assert.ok(read(LIST).includes('* planner: [`rules/planner.md`](../rules/planner.md)\n'));
  for (const directory of ['.claude/agents', '.opencode/agents']) {
    const planner = read(`${directory}/planner.md`);
    assert.match(planner, /^description: >-\n {2}Plans as this project does\.\n/m);
    assert.match(planner, /^Read `rules\/planner\.md` in the project root and follow it\./m);
    assert.equal(read(`${directory}/reviewer.md`), fixtureOf(directory, 'reviewer'));
  }
});

// The wrapper of `role` the kit writes into `directory` for its own role file.
function fixtureOf(directory, role) {
  return plannedFiles([directory.startsWith('.claude') ? 'claude' : 'opencode'], KIT_ROLES).find((file) =>
    file.path.endsWith(`/${role}.md`),
  ).content;
}

test('init in a project that names the kit standards writes CLAUDE.md importing them', (testContext) => {
  const { run, read } = ownProject(testContext, { standards: STANDARDS });

  assert.equal(run('init').status, 0);

  assert.match(read('CLAUDE.md'), new RegExp(`^@${PROCESS}\n@${STANDARDS}\n@AGENTS\\.md$`, 'm'));
});

test('init amends an opencode.json with the standards the settings give, after process.md', (testContext) => {
  const { base, run, read } = ownProject(testContext, {});
  writeFileSync(join(base, 'opencode.json'), `{\n  "instructions": ["${PROCESS}"]\n}\n`);

  const result = run('init');

  assert.equal(result.status, 0, result.stderr);
  assert.equal(read('opencode.json'), `{\n  "instructions": [\n    "${PROCESS}",\n    "${HOUSE}"\n  ]\n}\n`);
  assert.match(result.stdout, /^changed opencode\.json$/m);
});

// R12
test(
  'init notices a CLAUDE.md and an opencode.json that load the kit standards beside the project own',
  (testContext) => {
    const claude = `@${PROCESS}\n@${HOUSE}\n@${STANDARDS}\n@AGENTS.md\n`;
    const opencode = `{\n  "instructions": ["${PROCESS}", "${HOUSE}", "${STANDARDS}"]\n}\n`;
    const { base, run, read } = ownProject(testContext, {});
    writeFileSync(join(base, 'CLAUDE.md'), claude);
    writeFileSync(join(base, 'opencode.json'), opencode);

    const result = run('init');

    assert.equal(result.status, 0, result.stderr);
    assert.equal(read('CLAUDE.md'), claude);
    assert.equal(read('opencode.json'), opencode);
    assert.equal(
      noticesOf(result),
      `${claudeKitStandardsNotice([HOUSE], CLAUDE_READERS)}\n\n${opencodeKitStandardsNotice([HOUSE])}\n\n` +
        `${NO_REPOSITORY}\n`,
    );
  },
);

test('init notices the kit standards only when the project has other standards', (testContext) => {
  const { base, run } = ownProject(testContext, { standards: STANDARDS });
  writeFileSync(join(base, 'CLAUDE.md'), `@${PROCESS}\n@${STANDARDS}\n@AGENTS.md\n`);
  writeFileSync(join(base, 'opencode.json'), `{ "instructions": ["${PROCESS}", "${STANDARDS}"] }\n`);

  const result = run('init');

  assert.equal(result.status, 0, result.stderr);
  assert.equal(noticesOf(result), `${NO_REPOSITORY}\n`);
});

// R15, R16
test('init notices an existing AGENTS.md with the sections, and then that it does not name the list', (testContext) => {
  const { base, run } = project(testContext);
  writeFileSync(join(base, 'AGENTS.md'), '# Our own instructions\n');

  const result = run('init', OPTION, 'claude');

  assert.equal(result.status, 0, result.stderr);
  const agents = fileAt(files(['claude']), 'AGENTS.md').content;
  const notices = noticesOf(result);
  const sections = notices.indexOf(agentsNotice(agents));
  const list = notices.indexOf(agentsListNotice(false));
  assert.ok(sections !== -1 && list > sections, notices);
  assert.ok(notices.indexOf(CLAUDE_NOTICE) === -1 || notices.indexOf(CLAUDE_NOTICE) > list, notices);
});

test('init gives an existing AGENTS.md that names the list the notice of the sections alone', (testContext) => {
  const { base, run } = project(testContext);
  writeFileSync(join(base, 'AGENTS.md'), `# Ours\n\nRead the files [${LIST}](${LIST}) names.\n`);

  const result = run('init', OPTION, 'claude');

  assert.equal(result.status, 0, result.stderr);
  assert.ok(noticesOf(result).includes('AGENTS.md exists and was left as it is'));
  assert.doesNotMatch(noticesOf(result), /does not name \.agentrite/);
});

test('init gives no notice of AGENTS.md when it writes AGENTS.md', (testContext) => {
  const { run } = project(testContext);
  const result = run('init', OPTION, 'claude');
  assert.equal(result.status, 0, result.stderr);
  assert.doesNotMatch(result.stdout, /AGENTS\.md (?:is missing|does not name|exists)/);
});

// R8
test('init refuses a project whose role file has no front matter, and writes nothing', (testContext) => {
  const { base, run } = ownProject(testContext, { planner: 'rules/planner.md' });
  writeFileSync(join(base, 'rules', 'planner.md'), '# Our planner\n');
  const before = snapshot(base);

  const result = run('init');

  assert.equal(result.status, 1);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, /^agentrite: rules\/planner\.md has no front matter that a role file must open with\. /);
  assert.deepEqual(snapshot(base), before);
});

// Unit 0058, R9, R11
test('init given harnesses writes "bell": true after "sandbox", with and without --no-sandbox', (testContext) => {
  for (const args of [['claude'], ['opencode', OPTION], [OPTION, 'claude', 'opencode']]) {
    const { run, read } = project(testContext);

    const result = run('init', ...args);

    assert.equal(result.status, 0, `${args.join(' ')}: ${result.stderr}`);
    assert.match(read('agentrite.json'), /^ {2}"sandbox": (true|false),\n {2}"bell": true,\n/m, args.join(' '));
  }
});

// Unit 0058, R8, R9, R11
test(
  'init with no argument in a project whose agentrite.json lacks bell, or holds a string, refuses it',
  (testContext) => {
    const settings = JSON.parse(kitSettingsText({ defaultBranch: 'main', harnesses: ['claude'], sandbox: false }));
    for (const [bell, found] of [
      [undefined, 'missing'],
      ['true', '"true"'],
    ]) {
      const { base, run } = project(testContext);
      const text = `${JSON.stringify({ ...settings, bell }, null, 2)}\n`;
      writeFileSync(join(base, 'agentrite.json'), text);
      const before = snapshot(base);

      const result = run('init');

      assert.equal(result.status, 1);
      assert.equal(result.stdout, '');
      assert.equal(result.stderr, `agentrite: agentrite.json: bell is ${found}. It must hold true or false\n`);
      assert.deepEqual(snapshot(base), before);
      assert.equal(readFileSync(join(base, 'agentrite.json'), 'utf-8'), text);
    }
  },
);

// Unit 0104, R1, R2
test(
  'init given harnesses writes "modelServer": false after "bell", with and without --no-sandbox and --sandbox-only',
  (testContext) => {
    const argumentLists = [
      ['claude'],
      ['opencode', OPTION],
      [OPTION, 'claude', 'opencode'],
      ['--sandbox-only', 'claude'],
    ];
    for (const args of argumentLists) {
      const { run, read } = project(testContext);

      const result = run('init', ...args);

      assert.equal(result.status, 0, `${args.join(' ')}: ${result.stderr}`);
      assert.match(read('agentrite.json'), /^ {2}"bell": true,\n {2}"modelServer": false,\n/m, args.join(' '));
    }
  },
);

// Unit 0104, R1
test(
  'init with no argument in a project whose agentrite.json lacks modelServer, or holds a string, refuses it',
  (testContext) => {
    const settings = JSON.parse(kitSettingsText({ defaultBranch: 'main', harnesses: ['claude'], sandbox: false }));
    for (const [modelServer, found] of [
      [undefined, 'missing'],
      ['false', '"false"'],
    ]) {
      const { base, run } = project(testContext);
      const text = `${JSON.stringify({ ...settings, modelServer }, null, 2)}\n`;
      writeFileSync(join(base, 'agentrite.json'), text);
      const before = snapshot(base);

      const result = run('init');

      assert.equal(result.status, 1);
      assert.equal(result.stdout, '');
      assert.equal(result.stderr, `agentrite: agentrite.json: modelServer is ${found}. It must hold true or false\n`);
      assert.deepEqual(snapshot(base), before);
      assert.equal(readFileSync(join(base, 'agentrite.json'), 'utf-8'), text);
    }
  },
);

// Unit 0065, R2
test(
  'init given harnesses writes the kit default definition as orchestrator, false with --no-orchestrator',
  (testContext) => {
    for (const [args, value] of [
      [['claude'], '"node_modules/agentrite/orchestrator.json"'],
      [['opencode', OPTION], '"node_modules/agentrite/orchestrator.json"'],
      [['claude', NO_ORCHESTRATOR], 'false'],
      [[NO_ORCHESTRATOR, OPTION, 'opencode', NO_ORCHESTRATOR], 'false'],
    ]) {
      const { run, read } = project(testContext);

      const result = run('init', ...args);

      assert.equal(result.status, 0, `${args.join(' ')}: ${result.stderr}`);
      const standards = /^ {2}"standards": \["node_modules\/agentrite\/standards\.md"\],\n/.source;
      assert.match(read('agentrite.json'), new RegExp(`${standards} {2}"orchestrator": ${value},\n`, 'm'));
    }
  },
);

// Unit 0065, R3
test(
  'init with no argument in a project whose agentrite.json lacks orchestrator refuses it, naming the key',
  (testContext) => {
    const settings = JSON.parse(kitSettingsText({ defaultBranch: 'main', harnesses: ['claude'], sandbox: false }));
    for (const [orchestrator, found] of [
      [undefined, 'missing'],
      [true, 'true'],
    ]) {
      const { base, run } = project(testContext);
      const text = `${JSON.stringify({ ...settings, orchestrator }, null, 2)}\n`;
      writeFileSync(join(base, 'agentrite.json'), text);
      const before = snapshot(base);

      const result = run('init');

      assert.equal(result.status, 1);
      assert.equal(result.stdout, '');
      assert.equal(
        result.stderr,
        `agentrite: agentrite.json: orchestrator is ${found}. It must hold false, for a project that does not use ` +
          'the orchestrator, or the path of a file, relative to the project root, that does not lead outside the ' +
          'project\n',
      );
      assert.deepEqual(snapshot(base), before);
    }
  },
);

// The commit-msg hook of unit 0078.


function git(base, ...args) {
  const result = spawnSync('git', args, { cwd: base, encoding: 'utf-8' });
  assert.equal(result.status, 0, result.stderr);
  return result.stdout;
}

// Runs the command in `cwd`, for a project that is not where `project` made it.
function runIn(cwd, ...args) {
  return spawnSync(process.execPath, [script, ...args], {
    cwd,
    encoding: 'utf-8',
    env: withoutGitEnvironmentConfiguration(process.env),
  });
}

// A project of `project` that is a git repository.
function repositoryProject(testContext) {
  const made = project(testContext);
  git(made.base, 'init', '-q');
  return made;
}

// R7, R21
test('init writes the commit-msg hook into the repository hooks directory, executable by the owner', (testContext) => {
  const { base, run, read } = repositoryProject(testContext);

  const result = run('init', 'claude');

  assert.equal(result.status, 0, result.stderr);
  assert.equal(read('.git/hooks/commit-msg'), HOOK_TEMPLATE);
  assert.notEqual(statSync(join(base, '.git/hooks/commit-msg')).mode & 0o100, 0);
  assert.match(result.stdout, /^wrote \.git\/hooks\/commit-msg$/m);
  assert.ok(!result.stdout.includes(NO_REPOSITORY), result.stdout);
});

// Unit 0212, R6, R7
test('init writes no pre-commit hook', (testContext) => {
  const { base, run } = repositoryProject(testContext);

  const result = run('init', 'claude');

  assert.equal(result.status, 0, result.stderr);
  assert.equal(exists(join(base, '.git/hooks/pre-commit')), false);
  assert.doesNotMatch(result.stdout, /pre-commit/);
});

// Unit 0212, R7
test('init leaves a pre-commit hook that is there, the earlier kit\'s among them, with no line', (testContext) => {
  const { base, run, read } = repositoryProject(testContext);
  git(base, 'config', 'core.hooksPath', 'tools/hooks');
  mkdirSync(join(base, 'tools/hooks'), { recursive: true });
  const earlier = '#!/bin/sh\n# agentrite: pre-commit hook\nexit 0\n';
  writeFileSync(join(base, 'tools/hooks/pre-commit'), earlier);

  const result = run('init', 'claude');

  assert.equal(result.status, 0, result.stderr);
  assert.equal(read('tools/hooks/pre-commit'), earlier);
  assert.doesNotMatch(result.stdout, /pre-commit/);
  assert.match(result.stdout, /^wrote tools\/hooks\/commit-msg$/m);
});

// R15
test('init outside a git repository gives the one notice for both hooks', (testContext) => {
  const { base, run } = project(testContext);

  const result = run('init', 'claude');

  assert.equal(result.status, 0, result.stderr);
  assert.equal(exists(join(base, '.git')), false);
  assert.equal(result.stdout.split(NO_REPOSITORY).length, 2, result.stdout);
  assert.doesNotMatch(result.stdout, /pre-commit/);
});

// R17: the sandbox image's hooks directory, which belongs to root, exists only where the image does.
const IMAGE_HOOKS = '/usr/local/lib/agentrite/hooks';
function writable(path) {
  try {
    accessSync(path, constants.W_OK);
    return true;
  } catch {
    return false;
  }
}
const imageLacking = !exists(IMAGE_HOOKS) || writable(IMAGE_HOOKS);
const inImage = {
  skip: imageLacking && 'needs the sandbox image\'s hooks directory, which cannot be written',
};

// R17
const IN_IMAGE_TITLE = 'init writes no pre-commit hook in the image\'s hooks directory, and says nothing of one';
test(IN_IMAGE_TITLE, inImage, (testContext) => {
  const { base, run } = repositoryProject(testContext);
  git(base, 'config', 'core.hooksPath', IMAGE_HOOKS);

  const result = run('init', 'claude');

  assert.equal(result.status, 0, result.stderr);
  assert.equal(exists(join(IMAGE_HOOKS, 'pre-commit')), false);
  assert.match(result.stdout, new RegExp(`^skipped ${IMAGE_HOOKS}/commit-msg, which exists$`, 'm'));
  assert.doesNotMatch(result.stdout, /pre-commit/);
  // Unit 0186, R3: an image of an earlier kit holds no reference-transaction hook, and none can be written there.
  const path = `${IMAGE_HOOKS}/reference-transaction`;
  const said = exists(path) ? `skipped ${path}, which exists` : missingImageHookNotice(path, KIT_HOOKS[1]);
  assert.ok(result.stdout.includes(said), result.stdout);
});

// R17
test('init writes no pre-commit hook into a sandbox-only project', (testContext) => {
  const { base, run } = repositoryProject(testContext);

  const result = run('init', '--sandbox-only', 'claude');

  assert.equal(result.status, 0, result.stderr);
  assert.equal(exists(join(base, '.git/hooks/pre-commit')), false);
  assert.doesNotMatch(result.stdout, /pre-commit/);
});

// R7, R21
test('init writes the hook where core.hooksPath points, making the directory', (testContext) => {
  const { base, run, read } = repositoryProject(testContext);
  git(base, 'config', 'core.hooksPath', 'tools/hooks');

  const result = run('init', 'claude');

  assert.equal(result.status, 0, result.stderr);
  assert.equal(read('tools/hooks/commit-msg'), HOOK_TEMPLATE);
  assert.match(result.stdout, /^wrote tools\/hooks\/commit-msg$/m);
  assert.equal(exists(join(base, '.git/hooks/commit-msg')), false);
});

// R7, R21
test('init prints the absolute path of a hooks directory outside the project', (testContext) => {
  const { base, run } = repositoryProject(testContext);
  const outside = join(temporaryDirectory(testContext, 'agentrite-init-hooks-'), 'hooks');
  git(base, 'config', 'core.hooksPath', outside);

  const result = run('init', 'claude');

  assert.equal(result.status, 0, result.stderr);
  assert.equal(readFileSync(join(outside, 'commit-msg'), 'utf-8'), HOOK_TEMPLATE);
  assert.ok(result.stdout.split('\n').includes(`wrote ${join(outside, 'commit-msg')}`), result.stdout);
});

// R9, R21
test('init leaves a file already at the path of the hook as it is, and says it skipped it', (testContext) => {
  const { base, run, read } = repositoryProject(testContext);
  const own = '#!/bin/sh\necho ours\n';
  mkdirSync(join(base, '.git/hooks'), { recursive: true });
  writeFileSync(join(base, '.git/hooks/commit-msg'), own);

  const result = run('init', 'claude');

  assert.equal(result.status, 0, result.stderr);
  assert.equal(read('.git/hooks/commit-msg'), own);
  assert.match(result.stdout, /^skipped \.git\/hooks\/commit-msg, which exists$/m);
});

// R11, R21
test('init outside a git repository writes no hook, notices why last, and writes the rest', (testContext) => {
  const { base, run } = project(testContext);
  writeFileSync(join(base, 'AGENTS.md'), '# Our own instructions\n');
  const given = repositoryProject(testContext);
  const expected = given.run('init', 'claude');

  const result = run('init', 'claude');

  assert.equal(result.status, 0, result.stderr);
  assert.equal(exists(join(base, '.git')), false);
  assert.doesNotMatch(result.stdout, /commit-msg$/m);
  const notices = noticesOf(result);
  assert.ok(notices.indexOf(NO_REPOSITORY) > notices.indexOf('AGENTS.md'), notices);
  assert.ok(result.stdout.indexOf(NO_REPOSITORY) < result.stdout.indexOf('\n{\n'), result.stdout);
  for (const [path, content] of snapshot(given.base)) {
    if (path === '.git' || path.startsWith('.git/') || path === 'AGENTS.md') continue;
    assert.equal(exists(join(base, path)), true, path);
    if (content !== null) assert.equal(readFileSync(join(base, path), 'utf-8'), content, path);
  }
  assert.equal(expected.status, 0, expected.stderr);
});

// R7, R21
test('init --no-sandbox writes the hook too', (testContext) => {
  const { run, read } = repositoryProject(testContext);

  const result = run('init', OPTION, 'claude');

  assert.equal(result.status, 0, result.stderr);
  assert.equal(read('.git/hooks/commit-msg'), HOOK_TEMPLATE);
  assert.match(result.stdout, /^wrote \.git\/hooks\/commit-msg$/m);
});

// Unit 0186: the reference-transaction hook.

// R3
test('init writes the reference-transaction hook, executable by the owner', (testContext) => {
  const { base, run, read } = repositoryProject(testContext);

  const result = run('init', 'claude');

  assert.equal(result.status, 0, result.stderr);
  assert.equal(read('.git/hooks/reference-transaction'), REFERENCE_HOOK);
  assert.notEqual(statSync(join(base, '.git/hooks/reference-transaction')).mode & 0o100, 0);
  assert.match(result.stdout, /^wrote \.git\/hooks\/reference-transaction$/m);
});

// R3
test('init leaves a file already at the path of the reference-transaction hook as it is', (testContext) => {
  const { base, run, read } = repositoryProject(testContext);
  const own = '#!/bin/sh\necho ours\n';
  mkdirSync(join(base, '.git/hooks'), { recursive: true });
  writeFileSync(join(base, '.git/hooks/reference-transaction'), own);

  const result = run('init', 'claude');

  assert.equal(result.status, 0, result.stderr);
  assert.equal(read('.git/hooks/reference-transaction'), own);
  assert.match(result.stdout, /^skipped \.git\/hooks\/reference-transaction, which exists$/m);
});

// R11
for (const [version, noticed] of [['2.27.0', true], ['2.28.0', false]]) {
  test(`init with a git of ${version} ${noticed ? 'gives' : 'gives no'} notice of the hook`, (testContext) => {
    const { base } = repositoryProject(testContext);

    const result = spawnSync(process.execPath, [script, 'init', 'claude'], {
      cwd: base,
      encoding: 'utf-8',
      env: withoutGitEnvironmentConfiguration(gitOfVersion(testContext, version)),
    });

    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout.includes(oldGitNotice('git version 2.27.0')), noticed, result.stdout);
  });
}

// R3, R11
for (const version of ['2.27.0', '2.30.0']) {
  test(`init with a git of ${version} writes the hooks where git runs them`, (testContext) => {
    const { base, read } = repositoryProject(testContext);

    const result = spawnSync(process.execPath, [script, 'init', 'claude'], {
      cwd: base,
      encoding: 'utf-8',
      env: withoutGitEnvironmentConfiguration(gitOfVersion(testContext, version)),
    });

    assert.equal(result.status, 0, result.stderr);
    assert.equal(read('.git/hooks/reference-transaction'), REFERENCE_HOOK);
    assert.match(result.stdout, /^wrote \.git\/hooks\/commit-msg$/m);
  });
}

// Unit 0095: init --sandbox-only, for a project that uses the sandbox without the change process.

const SANDBOX_ONLY = '--sandbox-only';
const PROCESS_EXEC = 'exec "$here/node_modules/agentrite/container/sandbox.sh" "$here" "$@"';
const SANDBOX_ONLY_EXEC = 'exec "$here/node_modules/agentrite/container/sandbox.sh" --sandbox-only "$here" "$@"';
// The shim as `init` writes it, around the lines that differ by the mode of the project.
const shimText = (modeComment, execLine) => `#!/usr/bin/env bash
#
# The sandbox is AgentRite's. This shim keeps it one command from the repository
# root; it holds no configuration of its own. The command is described in the kit's
# COMMANDS.md and the sandbox in its SANDBOX.md, and this project's half of the
# configuration is in sandbox/compose.project.yml.
set -euo pipefail

here="$(cd "$(dirname "\${BASH_SOURCE[0]}")" && pwd)"
# The kit's wrapper takes the project root as its first argument, because where npm
# installs the kit says nothing reliable about where the project is.
${modeComment}${execLine}
`;
const SANDBOX_ONLY_COMMENT = `# Before it comes --sandbox-only, which tells the wrapper that this project uses the
# sandbox without the change process.
`;

// Unit 0183, R5
test('init writes the shim of each mode to the byte', (testContext) => {
  for (const [args, expected] of [
    [['claude'], shimText('', PROCESS_EXEC)],
    [[SANDBOX_ONLY, 'claude'], shimText(SANDBOX_ONLY_COMMENT, SANDBOX_ONLY_EXEC)],
  ]) {
    const { run, read } = project(testContext);

    assert.equal(run('init', ...args).status, 0);

    assert.equal(read('sandbox.sh'), expected, args.join(' '));
  }
});

// The settings `init --sandbox-only` writes for `harnesses`, as `init` writes the other keys.
function sandboxOnlySettings(harnesses, defaultBranch = 'master') {
  return kitSettingsText({ defaultBranch, harnesses, process: false, sandbox: true, orchestrator: false });
}

// What a sandbox-only project's init prints of the files, in order.
const SANDBOX_ONLY_LINES = [
  'wrote agentrite.json',
  'wrote sandbox.sh',
  'wrote sandbox/compose.project.yml',
  'wrote .dockerignore',
];

// Asserts that nothing of the process is in the project at `base`, and that `stdout` names none of it.
function assertNoProcessFiles(base, stdout) {
  for (const path of ['.claude', '.opencode', '.reviews', LIST, 'AGENTS.md', 'CLAUDE.md', 'opencode.json']) {
    assert.equal(exists(join(base, path)), false, path);
  }
  assert.equal(JSON.parse(readFileSync(join(base, 'package.json'), 'utf-8')).scripts['check-changes'], undefined);
  assert.doesNotMatch(
    stdout,
    /agents\/|\.reviews|instructions\.md|AGENTS\.md|CLAUDE\.md|opencode\.json|package\.json|commit-msg/,
  );
  assert.ok(!stdout.includes(NO_REPOSITORY), stdout);
}

// R6, R7
test('parseArgs takes --sandbox-only before, between and after the harnesses, and more than once as once', () => {
  for (const rest of [
    [SANDBOX_ONLY, 'claude', 'opencode'],
    ['claude', SANDBOX_ONLY, 'opencode'],
    ['claude', 'opencode', SANDBOX_ONLY],
    [SANDBOX_ONLY, 'claude', SANDBOX_ONLY, 'opencode', SANDBOX_ONLY],
  ]) {
    assert.deepEqual(
      parseArgs(['init', ...rest]),
      parsedInit({ harnesses: ['claude', 'opencode'], sandboxOnly: true }),
      rest.join(' '),
    );
  }
  assert.deepEqual(parseArgs(['init', 'claude']), parsedInit({ harnesses: ['claude'] }));
});

// R7
test('parseArgs refuses --sandbox-only=1 as an unknown harness', () => {
  assert.throws(() => parseArgs(['init', `${SANDBOX_ONLY}=1`, 'claude']), {
    message: `unknown harness: ${SANDBOX_ONLY}=1\n${INIT_USAGE}`,
  });
});

// R6, R10, R12
test(
  'init --sandbox-only claude writes the settings, the shim, the compose file and .dockerignore, and nothing else',
  (testContext) => {
    const { base, run, read } = repositoryProject(testContext);

    const result = run('init', SANDBOX_ONLY, 'claude');

    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, '');
    const settings = sandboxOnlySettings(['claude']);
    assert.equal(read('agentrite.json'), settings);
    assert.equal(
      result.stdout,
      [...SANDBOX_ONLY_LINES, '', settings, defaultBranchNotice('master')].join('\n'),
    );
    const shim = read('sandbox.sh');
    assert.ok(shim.split('\n').includes(SANDBOX_ONLY_EXEC), shim);
    assert.notEqual(statSync(join(base, 'sandbox.sh')).mode & 0o100, 0);
    assert.match(read('sandbox/compose.project.yml'), /^name: my-app-sandbox$/m);
    assert.equal(read('.dockerignore'), ignore(undefined));
    assertNoProcessFiles(base, result.stdout);
    assert.equal(exists(join(base, '.git', 'hooks', 'commit-msg')), false);
  },
);

// R10
test('init --sandbox-only with opencode too writes nothing of opencode.json', (testContext) => {
  const { base, run } = project(testContext);

  const result = run('init', 'claude', 'opencode', SANDBOX_ONLY);

  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(linesOf(result), SANDBOX_ONLY_LINES);
  assertNoProcessFiles(base, result.stdout);
});

// R10
test('init --sandbox-only leaves an AGENTS.md, a CLAUDE.md, an opencode.json and a hook that exist', (testContext) => {
  const { base, run, read } = repositoryProject(testContext);
  const present = {
    'AGENTS.md': '# Our own instructions\n',
    'CLAUDE.md': 'our own\n',
    'opencode.json': 'not json\n',
    '.git/hooks/commit-msg': '#!/bin/sh\nexit 0\n',
  };
  for (const [path, content] of Object.entries(present)) writeFileSync(join(base, path), content);

  const result = run('init', SANDBOX_ONLY, 'claude', 'opencode');

  assert.equal(result.status, 0, result.stderr);
  for (const [path, content] of Object.entries(present)) assert.equal(read(path), content, path);
  assert.equal(
    result.stdout,
    [...SANDBOX_ONLY_LINES, '', sandboxOnlySettings(['claude', 'opencode']), defaultBranchNotice('master')].join('\n'),
  );
});

// R7
test('init --sandbox-only before, between and after the harnesses, and twice, writes the same file', (testContext) => {
  for (const args of [
    [SANDBOX_ONLY, 'claude', 'opencode'],
    ['claude', SANDBOX_ONLY, 'opencode'],
    ['opencode', 'claude', SANDBOX_ONLY],
    [SANDBOX_ONLY, 'claude', SANDBOX_ONLY, 'opencode'],
  ]) {
    const { run, read } = project(testContext);
    assert.equal(run('init', ...args).status, 0, args.join(' '));
    assert.equal(read('agentrite.json'), sandboxOnlySettings(['claude', 'opencode']), args.join(' '));
  }
});

// R7
test('init --sandbox-only=1 claude is refused as an unknown harness, and writes nothing', (testContext) => {
  const { base, run } = project(testContext);
  const before = snapshot(base);

  const result = run('init', `${SANDBOX_ONLY}=1`, 'claude');

  assert.equal(result.status, 2);
  assert.equal(result.stdout, '');
  assert.equal(result.stderr, `unknown harness: ${SANDBOX_ONLY}=1\n${INIT_USAGE}\n`);
  assert.deepEqual(snapshot(base), before);
});

// R8
test(
  'init --sandbox-only with --no-sandbox, in either order, is refused with the usage, and writes nothing',
  (testContext) => {
    for (const args of [
      [SANDBOX_ONLY, OPTION, 'claude'],
      [OPTION, 'claude', SANDBOX_ONLY],
    ]) {
      const { base, run } = project(testContext);
      const before = snapshot(base);

      const result = run('init', ...args);

      assert.equal(result.status, 2, args.join(' '));
      assert.equal(result.stdout, '');
      assert.equal(
        result.stderr,
        `${SANDBOX_ONLY} cannot be given together with ${OPTION}: a sandbox-only project has the sandbox\n` +
          `${INIT_USAGE}\n`,
        args.join(' '),
      );
      assert.deepEqual(snapshot(base), before);
    }
  },
);

// R8
test('init --sandbox-only with --no-orchestrator writes what --sandbox-only writes alone', (testContext) => {
  const alone = project(testContext);
  const both = project(testContext);

  const aloneResult = alone.run('init', SANDBOX_ONLY, 'claude');
  const bothResult = both.run('init', NO_ORCHESTRATOR, 'claude', SANDBOX_ONLY);

  assert.equal(bothResult.status, 0, bothResult.stderr);
  assert.equal(bothResult.stdout, aloneResult.stdout);
  assert.deepEqual(snapshot(both.base), snapshot(alone.base));
  assert.equal(both.read('agentrite.json'), sandboxOnlySettings(['claude']));
});

// R7
test('init --sandbox-only with no harness prints the usage and exits 2, and writes nothing', (testContext) => {
  const { base, run } = project(testContext);
  const before = snapshot(base);

  const result = run('init', SANDBOX_ONLY);

  assert.equal(result.status, 2);
  assert.equal(result.stdout, '');
  assert.equal(result.stderr, `${INIT_USAGE}\n`);
  assert.deepEqual(snapshot(base), before);
});

// R9
test('init --sandbox-only in a project with an agentrite.json is refused as other arguments are', (testContext) => {
  const withProcess = kitSettingsText({ defaultBranch: 'master', harnesses: ['claude'], sandbox: true });
  for (const settings of [sandboxOnlySettings(['claude']), withProcess]) {
    const { base, run } = project(testContext);
    writeFileSync(join(base, 'agentrite.json'), settings);
    const before = snapshot(base);

    const result = run('init', SANDBOX_ONLY, 'claude');

    assert.equal(result.status, 1);
    assert.equal(result.stdout, '');
    assert.equal(result.stderr, WITH_FILE_REFUSAL);
    assert.deepEqual(snapshot(base), before);
  }
});

// R3, R10
test(
  'init with no argument in a project whose process is false writes what --sandbox-only writes, reading no role',
  (testContext) => {
    const { base, run, read } = repositoryProject(testContext);
    // Role files that hold no description, which readRoles refuses, so that a role that is read shows.
    for (const name of ['specifier', 'planner', 'implementer', 'reviewer']) {
      writeFileSync(join(base, 'node_modules', 'agentrite', 'roles', `${name}.md`), '# no front matter\n');
    }
    const settings = sandboxOnlySettings(['claude', 'opencode'], 'main');
    writeFileSync(join(base, 'agentrite.json'), settings);

    const result = run('init');

    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, '');
    assert.equal(
      result.stdout,
      ['skipped agentrite.json, which exists', ...SANDBOX_ONLY_LINES.slice(1), ''].join('\n'),
    );
    assert.equal(read('agentrite.json'), settings);
    assert.ok(read('sandbox.sh').split('\n').includes(SANDBOX_ONLY_EXEC));
    assertNoProcessFiles(base, result.stdout);
    assert.equal(exists(join(base, '.git', 'hooks', 'commit-msg')), false);
  },
);

// R6, R12
test('init without --sandbox-only writes process true and the shim of a project with the process', (testContext) => {
  const { run, read } = project(testContext);

  assert.equal(run('init', 'claude').status, 0);

  assert.match(read('agentrite.json'), /^ {2}"process": true,$/m);
  const shim = read('sandbox.sh');
  assert.ok(shim.split('\n').includes(PROCESS_EXEC), shim);
  assert.doesNotMatch(shim, /sandbox-only|\{\{/);
  assert.equal(shim, fillTemplate(templates['sandbox.sh'], { root_argument: '" "$here', mode_comment: '' }));
});

// Unit 0100, R4, R5, R16: a project that names Codex

test('init of a project of codex writes its wrappers and .codex/config.toml, and prints their lines', (context) => {
  const { run, read } = project(context);

  const result = run('init', 'codex');

  assert.equal(result.status, 0, result.stderr);
  const wrappers = plannedFiles(['codex'], KIT_ROLES);
  assert.deepEqual(
    wrappers.map((file) => file.path),
    ALL_KIT_ROLE_NAMES.map((name) => `.codex/agents/${name}.toml`),
  );
  for (const file of wrappers) {
    assert.equal(read(file.path), file.content, file.path);
    assert.match(result.stdout, new RegExp(`^wrote ${file.path.replaceAll('.', '\\.')}$`, 'm'));
  }
  const { content } = codex.instructions.init({ found: false }, KIT_SETTINGS.standards);
  assert.equal(read('.codex/config.toml'), content);
  assert.match(result.stdout, /^wrote \.codex\/config\.toml$/m);
  assert.match(read('AGENTS.md'), /\.codex\/agents/);
  assert.equal(JSON.parse(read('agentrite.json')).harnesses.join(), 'codex');
});

test('init leaves a .codex/config.toml that exists, and prints its notice', (context) => {
  const { base, run, read } = project(context);
  mkdirSync(join(base, '.codex'));
  writeFileSync(join(base, '.codex', 'config.toml'), 'model = "gpt-6.1-sol"\n');

  const result = run('init', 'claude', 'codex');

  assert.equal(result.status, 0, result.stderr);
  assert.equal(read('.codex/config.toml'), 'model = "gpt-6.1-sol"\n');
  assert.match(result.stdout, /^skipped \.codex\/config\.toml, which does not name the kit's instructions$/m);
  const lacks = ['node_modules/agentrite/process.md', ...KIT_SETTINGS.standards];
  assert.ok(result.stdout.includes(codexInitNotice(lacks)), result.stdout);
});

test('init of a project of claude and opencode writes nothing of Codex', (context) => {
  const { base, run } = project(context);

  const result = run('init', 'claude', 'opencode');

  assert.equal(result.status, 0, result.stderr);
  assert.equal(exists(join(base, '.codex')), false);
  assert.doesNotMatch(result.stdout, /codex/);
});

// Unit 0129, R3, R4, R16: a project that names Junie

test('init of a project of junie writes its wrappers and .junie/AGENTS.md, and prints their lines', (context) => {
  const { run, read } = project(context);

  const result = run('init', 'junie');

  assert.equal(result.status, 0, result.stderr);
  const wrappers = plannedFiles(['junie'], KIT_ROLES);
  assert.deepEqual(
    wrappers.map((file) => file.path),
    ALL_KIT_ROLE_NAMES.map((name) => `.junie/agents/${name}.md`),
  );
  for (const file of wrappers) {
    assert.equal(read(file.path), file.content, file.path);
    assert.match(result.stdout, new RegExp(`^wrote ${file.path.replaceAll('.', '\\.')}$`, 'm'));
  }
  const { content } = junie.instructions.init({ found: false }, KIT_SETTINGS.standards);
  assert.equal(read('.junie/AGENTS.md'), content);
  assert.match(result.stdout, /^wrote \.junie\/AGENTS\.md$/m);
  assert.doesNotMatch(result.stdout, /\.junie\/AGENTS\.md[^\n]*\n[^\n]*notice/);
  assert.match(read('AGENTS.md'), /\.junie\/agents/);
  assert.equal(JSON.parse(read('agentrite.json')).harnesses.join(), 'junie');
});

test('init leaves a .junie/AGENTS.md that exists, and prints its notice', (context) => {
  const { base, run, read } = project(context);
  mkdirSync(join(base, '.junie'));
  writeFileSync(join(base, '.junie', 'AGENTS.md'), 'Be kind.\n');

  const result = run('init', 'claude', 'junie');

  assert.equal(result.status, 0, result.stderr);
  assert.equal(read('.junie/AGENTS.md'), 'Be kind.\n');
  assert.match(result.stdout, /^skipped \.junie\/AGENTS\.md, which does not name the kit's instructions$/m);
  const lacks = ['node_modules/agentrite/process.md', ...KIT_SETTINGS.standards];
  assert.ok(result.stdout.includes(junieInitNotice(lacks)), result.stdout);
});

test('init of a project of claude, opencode and codex writes nothing of Junie', (context) => {
  const { base, run } = project(context);

  const result = run('init', 'claude', 'opencode', 'codex');

  assert.equal(result.status, 0, result.stderr);
  assert.equal(exists(join(base, '.junie')), false);
  assert.doesNotMatch(result.stdout, /junie/i);
});

// Unit 0130, R2, R3, R15, R19: a project that names Antigravity CLI

test('init of a project of agy writes its wrappers and .agents/AGENTS.md, and prints their lines', (context) => {
  const { run, read } = project(context);

  const result = run('init', 'agy');

  assert.equal(result.status, 0, result.stderr);
  const wrappers = plannedFiles(['agy'], KIT_ROLES);
  assert.deepEqual(
    wrappers.map((file) => file.path),
    ALL_KIT_ROLE_NAMES.map((name) => `.agents/agents/${name}.md`),
  );
  for (const file of wrappers) {
    assert.equal(read(file.path), file.content, file.path);
    assert.match(result.stdout, new RegExp(`^wrote ${file.path.replaceAll('.', '\\.')}$`, 'm'));
  }
  const { content } = agy.instructions.init({ found: false }, KIT_SETTINGS.standards);
  assert.equal(read('.agents/AGENTS.md'), content);
  assert.match(result.stdout, /^wrote \.agents\/AGENTS\.md$/m);
  assert.equal(JSON.parse(read('agentrite.json')).harnesses.join(), 'agy');
});

test('init leaves a .agents/AGENTS.md that exists, and prints its notice', (context) => {
  const { base, run, read } = project(context);
  mkdirSync(join(base, '.agents'));
  writeFileSync(join(base, '.agents', 'AGENTS.md'), 'Be kind.\n');

  const result = run('init', 'claude', 'agy');

  assert.equal(result.status, 0, result.stderr);
  assert.equal(read('.agents/AGENTS.md'), 'Be kind.\n');
  assert.match(result.stdout, /^skipped \.agents\/AGENTS\.md, which does not name the kit's instructions$/m);
  const lacks = ['node_modules/agentrite/process.md', ...KIT_SETTINGS.standards];
  assert.ok(result.stdout.includes(agyInitNotice(lacks)), result.stdout);
});

test('init of a project of the four other harnesses writes nothing of Antigravity CLI', (context) => {
  const { base, run } = project(context);

  const result = run('init', 'claude', 'opencode', 'codex', 'junie');

  assert.equal(result.status, 0, result.stderr);
  assert.equal(exists(join(base, '.agents')), false);
  assert.doesNotMatch(result.stdout, /\.agents/);
});

// Unit 0160, R2, R3, R16: the wrappers of Copilot CLI, and the notices of the CLAUDE.md it reads with Claude Code.

const COPILOT_READERS = [
  [['copilot'], ['Copilot CLI']],
  [['claude', 'copilot'], ['Claude Code', 'Copilot CLI']],
];

test('init of copilot writes its wrappers and CLAUDE.md, and no other instruction file', (context) => {
  const { base, run, read } = project(context);

  const result = run('init', 'copilot');

  assert.equal(result.status, 0, result.stderr);
  const wrappers = plannedFiles(['copilot'], KIT_ROLES);
  assert.deepEqual(
    wrappers.map((file) => file.path),
    ALL_KIT_ROLE_NAMES.map((name) => `.github/agents/${name}.agent.md`),
  );
  for (const file of wrappers) assert.equal(read(file.path), file.content, file.path);
  assert.ok(read('CLAUDE.md').includes('@AGENTS.md'));
  for (const other of ['.junie', '.agents', '.codex', 'opencode.json']) {
    assert.equal(exists(join(base, other)), false, other);
  }
});

for (const [harnesses, readers] of COPILOT_READERS) {
  test(`init of ${harnesses.join(' and ')} gives each notice of CLAUDE.md once, naming the readers`, (context) => {
    const { base, run, read } = project(context);
    writeFileSync(join(base, 'CLAUDE.md'), `@${STANDARDS}\n`);
    const lacking = run('init', ...harnesses);

    assert.equal(lacking.status, 0, lacking.stderr);
    const notice = claudeInitNotice([`@${PROCESS}`, '@AGENTS.md'], readers);
    assert.equal(lacking.stdout.split(notice).length, 2, lacking.stdout);
    assert.equal(read('CLAUDE.md'), `@${STANDARDS}\n`);
  });

  test(`init of ${harnesses.join(' and ')} notices the kit standards beside its own once`, (context) => {
    const { base, run } = project(context);
    mkdirSync(join(base, 'rules'));
    writeFileSync(join(base, HOUSE), '# Ours\n');
    const text = kitSettingsText({ defaultBranch: 'master', harnesses, sandbox: false });
    writeFileSync(join(base, 'agentrite.json'), JSON.stringify({ ...JSON.parse(text), standards: HOUSE }));
    writeFileSync(join(base, 'CLAUDE.md'), `@${PROCESS}\n@${HOUSE}\n@${STANDARDS}\n@AGENTS.md\n`);

    const result = run('init');

    assert.equal(result.status, 0, result.stderr);
    const notice = claudeKitStandardsNotice([HOUSE], readers);
    assert.equal(result.stdout.split(notice).length, 2, result.stdout);
  });
}

test('init of the five other harnesses writes nothing in .github', (context) => {
  const { base, run } = project(context);

  const result = run('init', 'claude', 'opencode', 'codex', 'junie', 'agy');

  assert.equal(result.status, 0, result.stderr);
  assert.equal(exists(join(base, '.github')), false);
});

// Unit 0200, R5 to R7: the five files with a list of standards files.

const SECOND_HOUSE = 'rules/second.md';

// A project of every harness whose agentrite.json holds `standards`, with a file at each of its own paths.
function everyHarness(testContext, standards) {
  const made = project(testContext);
  const harnesses = ['claude', 'opencode', 'codex', 'junie', 'agy', 'copilot'];
  const text = kitSettingsText({ defaultBranch: 'main', harnesses, sandbox: false });
  writeFileSync(join(made.base, 'agentrite.json'), JSON.stringify({ ...JSON.parse(text), standards }));
  writeOwnStandards(made.base, standards);
  return made;
}

// The five files as init writes them for the paths of process.md and the standards.
function loadingFiles(paths) {
  const listed = paths.map((path) => `- ${path}\n`).join('');
  const imported = paths.map((path) => `@[${path.split('/').at(-1)}](../${path})\n`).join('');
  return {
    'opencode.json':
      `{\n  "$schema": "https://opencode.ai/config.json",\n  "instructions": [\n` +
      `${paths.map((path) => `    "${path}"`).join(',\n')}\n  ]\n}\n`,
    '.codex/config.toml':
      'developer_instructions = """\n' +
      "Before anything else, read the files below in the project root and follow them. They hold the project's " +
      `process \\\nand its standards.\n\n${listed}"""\n`,
    '.junie/AGENTS.md':
      "# The kit's instructions\n\n" +
      "Before anything else, read the files below in the project root and follow them. They hold the project's " +
      `process and\nits standards.\n\n${listed}`,
    '.agents/AGENTS.md': `# The kit's instructions\n\n${imported}`,
  };
}

function assertWritten(read, standards) {
  const paths = [PROCESS, ...standards];
  for (const [path, content] of Object.entries(loadingFiles(paths))) assert.equal(read(path), content, path);
  const template = readFileSync(new URL('../templates/project/CLAUDE.md', import.meta.url), 'utf-8');
  assert.equal(read('CLAUDE.md'), template.replace('{{standards}}', standards.join('\n@')), 'CLAUDE.md');
  // Apart from the template, so that an import the template gains is noticed.
  const imports = read('CLAUDE.md').split('\n').filter((line) => line.startsWith('@'));
  assert.deepEqual(imports, [...paths.map((path) => `@${path}`), '@AGENTS.md']);
}

test('init writes each of the five files with every standards file of a list of two, in its order', (testContext) => {
  const standards = [SECOND_HOUSE, HOUSE];
  const { run, read } = everyHarness(testContext, standards);

  const result = run('init');

  assert.equal(result.status, 0, result.stderr);
  assertWritten(read, standards);
});

test("init writes the five files for a string and for a list of the kit's one file as before", (testContext) => {
  for (const standards of [STANDARDS, [STANDARDS]]) {
    const { run, read } = everyHarness(testContext, standards);

    const result = run('init');

    assert.equal(result.status, 0, result.stderr);
    assertWritten(read, [STANDARDS]);
  }
});

test('init amends an opencode.json that lacks one of two standards files', (testContext) => {
  const { base, run, read } = ownProject(testContext, { standards: [HOUSE, SECOND_HOUSE] });
  writeFileSync(join(base, 'opencode.json'), `{\n  "instructions": ["${PROCESS}", "${SECOND_HOUSE}"]\n}\n`);

  const result = run('init');

  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(read('opencode.json')).instructions, [PROCESS, SECOND_HOUSE, HOUSE]);
  assert.match(result.stdout, /^changed opencode\.json$/m);
});

test('init neither writes nor judges the file of a harness the project does not use', (testContext) => {
  const { base, run, read } = ownProject(testContext, { standards: [HOUSE, SECOND_HOUSE] });
  mkdirSync(join(base, '.junie'));
  writeFileSync(join(base, '.junie', 'AGENTS.md'), 'ours\n');

  const result = run('init');

  assert.equal(result.status, 0, result.stderr);
  assert.equal(read('.junie/AGENTS.md'), 'ours\n');
  assert.doesNotMatch(result.stdout, /\.junie|\.codex|\.agents/);
  for (const path of ['.codex/config.toml', '.agents/AGENTS.md']) assert.equal(exists(join(base, path)), false, path);
});
