import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { openingWords } from '../scripts/agentrite-roles.mjs';
import {
  HARNESS_CONTRACT,
  HARNESS_NAMES,
  HARNESSES,
  harnessesWithAgent,
  harnessNamed,
} from '../scripts/agentrite-harness.mjs';
import {
  claude,
  claudeInitNotice,
  claudeKitStandardsNotice,
  claudeRefreshNotice,
} from '../scripts/harnesses/claude.mjs';
import {
  codex,
  codexInitNotice,
  codexKitStandardsNotice,
  codexRefreshNotice,
} from '../scripts/harnesses/codex.mjs';
import {
  agy,
  agyInitNotice,
  agyKitStandardsNotice,
  agyRefreshNotice,
} from '../scripts/harnesses/agy.mjs';
import { copilot } from '../scripts/harnesses/copilot.mjs';
import {
  junie,
  junieInitNotice,
  junieKitStandardsNotice,
  junieRefreshNotice,
} from '../scripts/harnesses/junie.mjs';
import {
  opencode,
  opencodeInitNotice,
  opencodeKitStandardsNotice,
  opencodeRefreshNotice,
  opencodeVerdict,
} from '../scripts/harnesses/opencode.mjs';

const CLAUDE_READERS = ['Claude Code'];

const PROCESS = 'node_modules/agentrite/process.md';
const STANDARDS = 'node_modules/agentrite/standards.md';
const HOUSE = 'docs/house-standards.md';
const LINES = [`@${PROCESS}`, `@${STANDARDS}`, '@AGENTS.md'];
const HARNESS_DIRECTORY = join(import.meta.dirname, '..', 'scripts', 'harnesses');

const MISSING = { found: false };
const UNREADABLE = { found: true, error: 'EISDIR: illegal operation on a directory, read' };

/** @param {string} text */
function found(text) {
  return { found: true, text };
}

/**
 * True for an object that holds exactly the fields `fields`, each a string.
 *
 * @param {unknown} item
 * @param {string[]} fields
 * @returns {boolean}
 */
function isRecordOf(item, fields) {
  if (typeof item !== 'object' || item === null || Array.isArray(item)) return false;
  const keys = Object.keys(item);
  return keys.length === fields.length && fields.every((field) => typeof item[field] === 'string');
}

/**
 * True for an install as the contract describes it: `npm` with exactly a string `package`, `installer` with exactly
 * a string `shape` and a `latest` of exactly a string `url` and a function `read`, or `latest` with exactly a string
 * `shape` and a `latest` of exactly a function `url` and a function `read`.
 *
 * @param {unknown} value
 * @returns {boolean}
 */
function isInstall(value) {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const keys = Object.keys(value).sort().join();
  if (value.from === 'npm') return keys === 'from,package' && typeof value.package === 'string';
  if (value.from !== 'installer' && value.from !== 'latest') return false;
  const { latest } = value;
  return (
    keys === 'from,latest,shape' &&
    typeof value.shape === 'string' &&
    typeof latest === 'object' &&
    latest !== null &&
    Object.keys(latest).sort().join() === 'read,url' &&
    typeof latest.url === (value.from === 'latest' ? 'function' : 'string') &&
    typeof latest.read === 'function'
  );
}

/**
 * True for a path relative to a home, with no empty part and no `.` or `..`, that the shell and the script of a
 * variant's home take as one path: no white space, and no `:` or `,`, which part the fields of its arguments.
 *
 * @param {unknown} path
 * @returns {boolean}
 */
function isSharedPath(path) {
  if (typeof path !== 'string' || /[\s:,]/.test(path)) return false;
  return path.split('/').every((part) => part !== '' && part !== '.' && part !== '..');
}

/**
 * Whether `value` is a list of `LoginState`.
 *
 * @param {unknown} value
 * @returns {boolean}
 */
function isLoginStates(value) {
  return (
    Array.isArray(value) &&
    value.every(
      (item) =>
        Object.keys(item).sort().join() === 'keys,login,path' &&
        isSharedPath(item.login) &&
        isSharedPath(item.path) &&
        Array.isArray(item.keys) &&
        item.keys.length > 0 &&
        item.keys.every((key) => /^[A-Za-z_]\w*$/.test(key)),
    )
  );
}

/**
 * True for a list of databases that hold a login: each exactly a `path` and the `tables` of the login, by names that
 * need no quoting.
 *
 * @param {unknown} value
 * @returns {boolean}
 */
function isDatabaseLogins(value) {
  return (
    Array.isArray(value) &&
    value.every(
      (item) =>
        Object.keys(item).sort().join() === 'path,tables' &&
        isSharedPath(item.path) &&
        Array.isArray(item.tables) &&
        item.tables.length > 0 &&
        item.tables.every((table) => /^[A-Za-z_]\w*$/.test(table)),
    )
  );
}

/**
 * The kind of a value as the contract names kinds, or what it is otherwise, for the message of a fault. A list is
 * `records` when `fields` is given and every item holds exactly those fields, each a string, so that an empty list
 * is of either kind of list.
 *
 * @param {unknown} value
 * @param {string[] | undefined} fields
 * @param {string} expected the kind the contract gives the member, which decides the kinds a list can be
 * @returns {string}
 */
function kindOf(value, fields, expected) {
  if (expected === 'paths' && Array.isArray(value) && value.every(isSharedPath)) return 'paths';
  if (expected === 'database-logins' && isDatabaseLogins(value)) return 'database-logins';
  if (expected === 'login-states' && isLoginStates(value)) return 'login-states';
  if (isInstall(value)) return 'install';
  if (typeof value === 'string') return 'string';
  if (typeof value === 'function') return 'function';
  if (Array.isArray(value)) {
    if (fields !== undefined && value.every((item) => isRecordOf(item, fields))) return 'records';
    return value.every((item) => typeof item === 'string') ? 'strings' : 'array';
  }
  return value === null ? 'null' : typeof value;
}

/**
 * The kind of a member as a fault names it: `records` with its fields.
 *
 * @param {{ kind: string, fields?: string[] }} entry
 * @returns {string}
 */
function kindNamed({ kind, fields }) {
  if (fields === undefined) return kind;
  return `${kind} of ${fields.slice(0, -1).join(', ')} and ${fields.at(-1)}`;
}

/**
 * The value of the member at the path `member` of `harness`, or `undefined` for one it lacks.
 *
 * @param {Record<string, unknown>} harness
 * @param {string} member
 * @returns {unknown}
 */
function memberOf(harness, member) {
  /** @type {unknown} */ let value = harness;
  for (const key of member.split('.')) {
    value = typeof value === 'object' && value !== null && Object.hasOwn(value, key) ? value[key] : undefined;
  }
  return value;
}

/**
 * The faults of one harness against the contract: a member it lacks, and a member it has of another kind.
 *
 * @param {Record<string, unknown>} harness
 * @param {{ member: string, kind: string, fields?: string[] }[]} contract
 * @returns {string[]}
 */
function contractFaults(harness, contract) {
  return contract.flatMap((entry) => {
    const value = memberOf(harness, entry.member);
    if (value === undefined) return [`${harness.name} lacks ${entry.member}`];
    const found = kindOf(value, entry.fields, entry.kind);
    if (found === entry.kind) return [];
    return [`${harness.name} has ${entry.member} as ${found}, and the contract makes it ${kindNamed(entry)}`];
  });
}

/**
 * The faults of a directory of harness modules against the names of the list of the harnesses.
 *
 * @param {string[]} files
 * @param {string[]} names
 * @returns {string[]}
 */
function directoryFaults(files, names) {
  return [
    ...files
      .filter((file) => !names.some((name) => file === `${name}.mjs`))
      .map((file) => `${file} is in scripts/harnesses/ and not in HARNESSES`),
    ...names
      .filter((name) => !files.includes(`${name}.mjs`))
      .map((name) => `${name} is in HARNESSES and scripts/harnesses/ has no ${name}.mjs`),
  ];
}

// R4

test('every harness of the list implements every member of the contract', () => {
  for (const harness of HARNESSES) {
    const faults = contractFaults(harness, HARNESS_CONTRACT);
    assert.deepEqual(faults, [], faults.join('\n'));
  }
});

test('a harness that lacks a member, or has one of another kind, is named with the member', () => {
  const withoutCommand = { ...claude, start: { ...claude.start, command: undefined } };
  assert.deepEqual(contractFaults(withoutCommand, HARNESS_CONTRACT), ['claude lacks start.command']);

  const withoutEffort = { ...claude, start: { ...claude.start, effort: undefined } };
  assert.deepEqual(contractFaults(withoutEffort, HARNESS_CONTRACT), ['claude lacks start.effort']);

  const stringEffort = { ...claude, start: { ...claude.start, effort: '--effort' } };
  assert.deepEqual(contractFaults(stringEffort, HARNESS_CONTRACT), [
    'claude has start.effort as string, and the contract makes it function',
  ]);

  const stringAgents = { ...claude, wrappers: { ...claude.wrappers, ownAgents: 'Explore' } };
  assert.deepEqual(contractFaults(stringAgents, HARNESS_CONTRACT), [
    'claude has wrappers.ownAgents as string, and the contract makes it strings',
  ]);

  const hostWithoutReason = {
    ...claude,
    sandbox: { ...claude.sandbox, hosts: [{ host: 'api.anthropic.com' }] },
  };
  assert.deepEqual(contractFaults(hostWithoutReason, HARNESS_CONTRACT), [
    'claude has sandbox.hosts as array, and the contract makes it records of host and reason',
  ]);

  const numberTarget = {
    ...opencode,
    sandbox: {
      ...opencode.sandbox,
      bell: { ...opencode.sandbox.bell, mounts: [{ from: 'kit', path: 'bell-plugin', target: 5 }] },
    },
  };
  assert.deepEqual(contractFaults(numberTarget, HARNESS_CONTRACT), [
    'opencode has sandbox.bell.mounts as array, and the contract makes it records of from, path and target',
  ]);

  const stringsForRecords = { ...claude, sandbox: { ...claude.sandbox, hosts: ['api.anthropic.com'] } };
  assert.deepEqual(contractFaults(stringsForRecords, HARNESS_CONTRACT), [
    'claude has sandbox.hosts as strings, and the contract makes it records of host and reason',
  ]);

  const extraField = {
    ...claude,
    sandbox: { ...claude.sandbox, hosts: [{ host: 'api.anthropic.com', reason: 'the API', port: '443' }] },
  };
  assert.deepEqual(contractFaults(extraField, HARNESS_CONTRACT), [
    'claude has sandbox.hosts as array, and the contract makes it records of host and reason',
  ]);

  for (const install of [
    { from: 'brew', package: 'x' },
    { from: 'npm' },
    { from: 'npm', package: 'x', shape: 'y' },
    { from: 'installer', shape: '^1$', latest: { url: 'https://example.test' } },
    { from: 'installer', shape: '^1$', latest: { read: () => undefined } },
    { from: 'installer', latest: { url: 'https://example.test', read: () => undefined } },
    { from: 'installer', shape: '^1$', latest: { url: () => 'https://example.test', read: () => undefined } },
    { from: 'latest', shape: '^1$', latest: { url: 'https://example.test', read: () => undefined } },
    { from: 'latest', shape: '^1$', latest: { url: () => 'https://example.test' } },
    { from: 'latest', latest: { url: () => 'https://example.test', read: () => undefined } },
    'x',
  ]) {
    const faulty = { ...claude, sandbox: { ...claude.sandbox, install } };
    assert.equal(contractFaults(faulty, HARNESS_CONTRACT).length, 1, JSON.stringify(install));
  }
  const installer = {
    from: 'installer',
    shape: '^1$',
    latest: { url: 'https://example.test', read: () => undefined },
  };
  const withInstaller = { ...claude, sandbox: { ...claude.sandbox, install: installer } };
  assert.deepEqual(contractFaults(withInstaller, HARNESS_CONTRACT), []);
  const latest = { from: 'latest', shape: '^1$', latest: { url: () => undefined, read: () => undefined } };
  const withLatest = { ...claude, sandbox: { ...claude.sandbox, install: latest } };
  assert.deepEqual(contractFaults(withLatest, HARNESS_CONTRACT), []);

  const stringSkip = { ...claude, start: { ...claude.start, skipPermissions: { interactive: '--x', headless: [] } } };
  assert.deepEqual(contractFaults(stringSkip, HARNESS_CONTRACT), [
    'claude has start.skipPermissions.interactive as string, and the contract makes it strings',
  ]);

  const withoutHeadless = { ...opencode, headless: undefined };
  assert.deepEqual(
    contractFaults(withoutHeadless, HARNESS_CONTRACT).filter((fault) => fault.includes('headless')),
    ['arguments', 'read', 'follower', 'refused', 'errors'].map((member) => `opencode lacks headless.${member}`),
  );
});

// Unit 0181, R2: what a variant shares is listed by each module.
test('a harness without what it shares, or with a path in it that is no path below a home, is named', () => {
  const without = { ...claude, sandbox: { ...claude.sandbox, shared: undefined } };
  assert.deepEqual(contractFaults(without, HARNESS_CONTRACT), [
    'claude lacks sandbox.shared.logins',
    'claude lacks sandbox.shared.settings',
    'claude lacks sandbox.shared.databaseLogins',
    'claude lacks sandbox.shared.loginState',
  ]);
  for (const path of ['/etc/passwd', '../other', 'a/../b', 'a//b', '', 'a b', 'a:b']) {
    for (const [member, shared] of [
      ['logins', { ...claude.sandbox.shared, logins: [path] }],
      ['settings', { ...claude.sandbox.shared, settings: [path] }],
      ['databaseLogins', { ...claude.sandbox.shared, databaseLogins: [{ path, tables: ['credential'] }] }],
      ['loginState', { ...claude.sandbox.shared, loginState: [{ login: path, path: 'a', keys: ['b'] }] }],
    ]) {
      const faults = contractFaults({ ...claude, sandbox: { ...claude.sandbox, shared } }, HARNESS_CONTRACT);
      assert.equal(faults.length, 1, `${member} ${JSON.stringify(path)}`);
      assert.ok(faults[0].includes(`sandbox.shared.${member}`), faults[0]);
    }
  }
});

// Unit 0181, R2, R9, by the table of the unit's record.
test('each harness shares its logins and its settings with a variant, and nothing of a run', () => {
  const shared = Object.fromEntries(HARNESSES.map(({ name, sandbox }) => [name, sandbox.shared]));
  assert.deepEqual(shared, {
    claude: {
      logins: ['.claude/.credentials.json'],
      settings: ['.claude.json', '.claude/settings.json', '.claude/plugins', '.claude/skills'],
      databaseLogins: [],
      loginState: [
        {
          login: '.claude/.credentials.json',
          path: '.claude.json',
          keys: ['oauthAccount', 'hasCompletedOnboarding', 'lastOnboardingVersion'],
        },
      ],
    },
    opencode: {
      logins: [],
      settings: ['.config/opencode', '.local/state/opencode/model.json'],
      databaseLogins: [
        {
          path: '.local/share/opencode/opencode.db',
          tables: ['credential', 'account', 'account_state', 'control_account'],
        },
      ],
      loginState: [],
    },
    codex: {
      logins: ['.codex/auth.json'],
      settings: ['.codex/config.toml', '.codex/skills'],
      databaseLogins: [],
      loginState: [],
    },
    junie: {
      logins: ['.junie/secure_credentials.json'],
      settings: ['.junie/settings.json'],
      databaseLogins: [],
      loginState: [],
    },
    agy: {
      logins: ['.gemini/antigravity-cli/antigravity-oauth-token', '.config/antigravity/credential-user-scope'],
      settings: [
        '.gemini/antigravity-cli/settings.json',
        '.gemini/config/config.json',
        '.gemini/config/mcp_config.json',
      ],
      databaseLogins: [],
      loginState: [],
    },
    copilot: { logins: [], settings: ['.copilot/config.json'], databaseLogins: [], loginState: [] },
  });
});

// R2

test('the contract holds its forty-four members, each with a kind and a purpose', () => {
  assert.deepEqual(
    HARNESS_CONTRACT.map(({ member }) => member),
    [
      'name',
      'title',
      'wrappers.directory',
      'wrappers.render',
      'wrappers.ownAgents',
      'wrappers.extension',
      'wrappers.isKit',
      'wrappers.refreshed',
      'start.command',
      'start.skipPermissions.interactive',
      'start.skipPermissions.headless',
      'start.interactive',
      'start.headless',
      'start.role',
      'start.effort',
      'start.effortRefusal',
      'start.interactiveConfiguration',
      'start.typedPrompt',
      'start.ownVariables',
      'headless.arguments',
      'headless.read',
      'headless.follower',
      'headless.refused',
      'headless.errors',
      'instructions.file',
      'instructions.init',
      'instructions.refresh',
      'sandbox.install',
      'sandbox.versionArgument',
      'sandbox.readVersion',
      'sandbox.versionRefusal',
      'sandbox.updates.environment',
      'sandbox.updates.mounts',
      'sandbox.logDirectories',
      'sandbox.hosts',
      'sandbox.bell.environment',
      'sandbox.bell.mounts',
      'sandbox.host',
      'sandbox.shared.logins',
      'sandbox.shared.settings',
      'sandbox.shared.databaseLogins',
      'sandbox.shared.loginState',
      'session.variables',
      'session.read',
    ],
  );
  for (const { member, kind, purpose, fields } of HARNESS_CONTRACT) {
    assert.ok(
      [
        'string', 'boolean', 'function', 'strings', 'records', 'install', 'paths', 'database-logins', 'login-states',
      ].includes(kind),
      `${member} has the kind ${kind}`,
    );
    assert.equal(typeof purpose, 'string', member);
    assert.notEqual(purpose.trim(), '', member);
    if (kind === 'records') {
      assert.ok(Array.isArray(fields) && fields.length > 0, `${member} names its fields`);
    } else {
      assert.equal(fields, undefined, `${member} has fields and is not of the kind records`);
    }
  }
});

// 0100 R3: the format of each harness's wrappers

const ROLE = { name: 'planner', path: 'node_modules/agentrite/roles/planner.md', description: 'Writes the plan.' };

for (const harness of HARNESSES) {
  test(`${harness.name}: the extension of a wrapper opens with a dot and holds no slash`, () => {
    assert.match(harness.wrappers.extension, /^\.[^/]+$/);
  });

  test(`${harness.name}: a wrapper it renders is the kit's, and refreshing it over itself leaves it`, () => {
    const rendered = harness.wrappers.render(ROLE);
    assert.equal(harness.wrappers.isKit(rendered), true);
    assert.equal(harness.wrappers.refreshed(rendered, rendered), rendered);
  });
}

// R10

test('scripts/harnesses/ holds a module for each harness of the list, and nothing else', () => {
  const faults = directoryFaults(readdirSync(HARNESS_DIRECTORY), HARNESS_NAMES);
  assert.deepEqual(faults, [], faults.join('\n'));
});

test('a module the list lacks, and an entry of the list without its module, are named', () => {
  assert.deepEqual(directoryFaults(['claude.mjs', 'extra.mjs', 'opencode.mjs'], ['claude', 'opencode']), [
    'extra.mjs is in scripts/harnesses/ and not in HARNESSES',
  ]);
  assert.deepEqual(directoryFaults(['claude.mjs'], ['claude', 'opencode']), [
    'opencode is in HARNESSES and scripts/harnesses/ has no opencode.mjs',
  ]);
});

// R3

test('the list holds claude, opencode, codex, junie, agy and then copilot, and each is found by its name', () => {
  assert.deepEqual(HARNESS_NAMES, ['claude', 'opencode', 'codex', 'junie', 'agy', 'copilot']);
  assert.deepEqual(HARNESSES, [claude, opencode, codex, junie, agy, copilot]);
  assert.equal(harnessNamed('copilot'), copilot);
  assert.equal(copilot.title, 'Copilot CLI');
  assert.equal(harnessNamed('agy'), agy);
  assert.equal(agy.title, 'Antigravity CLI');
  assert.equal(harnessNamed('junie'), junie);
  assert.equal(junie.title, 'Junie');
  assert.equal(harnessNamed('claude'), claude);
  assert.equal(harnessNamed('opencode'), opencode);
  assert.equal(harnessNamed('codex'), codex);
  assert.equal(codex.title, 'Codex');
  assert.throws(() => harnessNamed('aider'), { message: 'unknown harness: aider' });
});

// R1, R5: what init does with the instruction file of each harness

test("OpenCode's init writes a missing opencode.json", () => {
  assert.equal(opencode.instructions.file, 'opencode.json');
  assert.deepEqual(opencode.instructions.init(MISSING, [STANDARDS]), {
    content: opencodeVerdict(MISSING, [STANDARDS]).content,
    line: 'wrote opencode.json',
    notices: [],
  });
});

test("OpenCode's init changes an opencode.json it can amend", () => {
  const read = found('{\n  "model": "x"\n}\n');
  assert.deepEqual(opencode.instructions.init(read, [STANDARDS]), {
    content: opencodeVerdict(read, [STANDARDS]).content,
    line: 'changed opencode.json',
    notices: [],
  });
});

test("OpenCode's init leaves an opencode.json that loads the instructions", () => {
  const loading = found(`{ "instructions": ["${PROCESS}", "${STANDARDS}"] }`);
  assert.deepEqual(opencode.instructions.init(loading, [STANDARDS]), {
    content: undefined,
    line: `skipped opencode.json, which loads ${PROCESS} and ${STANDARDS}`,
    notices: [],
  });
});

test("OpenCode's init leaves an opencode.json it cannot amend, with its notice", () => {
  assert.deepEqual(opencode.instructions.init(found('[]'), [STANDARDS]), {
    content: undefined,
    line: 'skipped opencode.json, which cannot be amended',
    notices: [opencodeInitNotice('it is not a JSON object', [PROCESS, STANDARDS])],
  });
});

test("OpenCode's init adds the notice of the kit's standards listed beside the project's own", () => {
  const loads = found(`{ "instructions": ["${PROCESS}", "${HOUSE}", "${STANDARDS}"] }`);
  assert.deepEqual(opencode.instructions.init(loads, [HOUSE]), {
    content: undefined,
    line: `skipped opencode.json, which loads ${PROCESS} and ${HOUSE}`,
    notices: [opencodeKitStandardsNotice([HOUSE])],
  });
  const amendable = found(`{ "instructions": ["${STANDARDS}"] }`);
  const amended = opencode.instructions.init(amendable, [HOUSE]);
  assert.equal(amended.line, 'changed opencode.json');
  assert.deepEqual(amended.notices, [opencodeKitStandardsNotice([HOUSE])]);
  const unamendable = found(`{ "instructions": "${STANDARDS}" }`);
  assert.deepEqual(opencode.instructions.init(unamendable, [HOUSE]).notices, [
    opencodeInitNotice('its instructions is not a list', [PROCESS, HOUSE]),
  ]);
});

test("Claude Code's init writes nothing and judges a CLAUDE.md that exists", () => {
  assert.equal(claude.instructions.file, 'CLAUDE.md');
  const silent = { content: undefined, line: undefined, notices: [] };
  assert.deepEqual(claude.instructions.init(MISSING, [STANDARDS], CLAUDE_READERS), silent);
  assert.deepEqual(claude.instructions.init(found(`${LINES.join('\n')}\n`), [STANDARDS], CLAUDE_READERS), {
    content: undefined,
    line: undefined,
    notices: [],
  });
  assert.deepEqual(claude.instructions.init(found('@AGENTS.md\n'), [STANDARDS], CLAUDE_READERS), {
    content: undefined,
    line: undefined,
    notices: [claudeInitNotice(LINES.slice(0, 2), CLAUDE_READERS)],
  });
  assert.deepEqual(claude.instructions.init(UNREADABLE, [STANDARDS], CLAUDE_READERS).notices, [
    claudeInitNotice(LINES, CLAUDE_READERS),
  ]);
  const both = found(`@${PROCESS}\n@${HOUSE}\n@${STANDARDS}\n@AGENTS.md\n`);
  assert.deepEqual(claude.instructions.init(both, [HOUSE], CLAUDE_READERS), {
    content: undefined,
    line: undefined,
    notices: [claudeKitStandardsNotice([HOUSE], CLAUDE_READERS)],
  });
});

// R1, R5: what refresh says of the instruction file of each harness

test("Claude Code's refresh names a CLAUDE.md that is missing, lacks lines or imports the kit's standards", () => {
  assert.deepEqual(claude.instructions.refresh(found(`${LINES.join('\n')}\n`), [STANDARDS], CLAUDE_READERS), []);
  assert.deepEqual(claude.instructions.refresh(MISSING, [STANDARDS], CLAUDE_READERS), [
    claudeRefreshNotice(true, LINES, CLAUDE_READERS),
  ]);
  assert.deepEqual(claude.instructions.refresh(found('@AGENTS.md\n'), [STANDARDS], CLAUDE_READERS), [
    claudeRefreshNotice(false, LINES.slice(0, 2), CLAUDE_READERS),
  ]);
  const both = found(`@${PROCESS}\n@${HOUSE}\n@${STANDARDS}\n@AGENTS.md\n`);
  assert.deepEqual(claude.instructions.refresh(both, [HOUSE], CLAUDE_READERS), [
    claudeKitStandardsNotice([HOUSE], CLAUDE_READERS),
  ]);
});

test("OpenCode's refresh names an opencode.json that does not load the instructions or lists the kit standards", () => {
  const loads = found(`{ "instructions": ["${PROCESS}", "${STANDARDS}"] }`);
  assert.deepEqual(opencode.instructions.refresh(loads, [STANDARDS]), []);
  assert.deepEqual(opencode.instructions.refresh(MISSING, [STANDARDS]), [
    opencodeRefreshNotice('it is missing', [PROCESS, STANDARDS]),
  ]);
  assert.deepEqual(opencode.instructions.refresh(found(`{ "instructions": ["${PROCESS}"] }`), [STANDARDS]), [
    opencodeRefreshNotice(`its instructions list does not hold ${STANDARDS}`, [STANDARDS]),
  ]);
  const both = found(`{ "instructions": ["${PROCESS}", "${HOUSE}", "${STANDARDS}"] }`);
  assert.deepEqual(opencode.instructions.refresh(both, [HOUSE]), [opencodeKitStandardsNotice([HOUSE])]);
});

// 0097 R1: what the sandbox knows of each harness, for every harness of the list

/**
 * Every value of the `sandbox` group of `harness` that is printed to the wrapper as a field, with where it is from.
 * What `sandbox.host` gives is not among them, since it depends on the host; the helper's tests cover it.
 *
 * @param {import('../scripts/agentrite-harness.mjs').Harness} harness
 * @returns {[string, string][]}
 */
function sandboxFields(harness) {
  const { sandbox } = harness;
  const mountFields = (group, mounts) =>
    mounts.flatMap((mount, index) =>
      Object.entries(mount).map(([field, value]) => [`${group}.mounts[${index}].${field}`, value]),
    );
  return [
    ...installFields(sandbox.install),
    ['versionArgument', sandbox.versionArgument],
    ...sandbox.updates.environment.map((entry, index) => [`updates.environment[${index}]`, entry]),
    ...mountFields('updates', sandbox.updates.mounts),
    ...sandbox.logDirectories.map((directory, index) => [`logDirectories[${index}]`, directory]),
    ...sandbox.hosts.flatMap(({ host, reason }, index) => [
      [`hosts[${index}].host`, host],
      [`hosts[${index}].reason`, reason],
    ]),
    ...sandbox.bell.environment.map((entry, index) => [`bell.environment[${index}]`, entry]),
    ...mountFields('bell', sandbox.bell.mounts),
  ];
}

/**
 * The fields of an install that are printed to the wrapper, with where each is from.
 *
 * @param {import('../scripts/agentrite-harness.mjs').Install} install
 * @returns {[string, string][]}
 */
function installFields(install) {
  if (install.from === 'npm') return [['install.package', install.package]];
  const url = install.from === 'latest' ? install.latest.url('x64') : install.latest.url;
  return [
    ['install.shape', install.shape],
    ...(url === undefined ? [] : [['install.latest.url', url]]),
  ];
}

const HOSTNAME = /^(?=.{1,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

for (const harness of HARNESSES) {
  test(`${harness.name}: every log directory is relative, with no empty part, no .. and no space`, () => {
    assert.ok(harness.sandbox.logDirectories.length > 0);
    for (const directory of harness.sandbox.logDirectories) {
      assert.ok(!directory.startsWith('/'), directory);
      for (const part of directory.split('/')) {
        assert.notEqual(part, '', directory);
        assert.notEqual(part, '..', directory);
        assert.notEqual(part, '.', directory);
      }
      assert.doesNotMatch(directory, /\s/);
    }
  });

  test(`${harness.name}: every host is a hostname, and every reason is said`, () => {
    assert.ok(harness.sandbox.hosts.length > 0);
    for (const { host, reason } of harness.sandbox.hosts) {
      assert.match(host, HOSTNAME);
      assert.notEqual(reason.trim(), '', host);
    }
  });

  test(`${harness.name}: every environment entry is NAME=value`, () => {
    for (const entry of [...harness.sandbox.updates.environment, ...harness.sandbox.bell.environment]) {
      assert.match(entry, /^[A-Z_][A-Z0-9_]*=/);
    }
  });

  test(`${harness.name}: every mount is of the kit or the host, and its target is absolute`, () => {
    for (const mount of [...harness.sandbox.updates.mounts, ...harness.sandbox.bell.mounts]) {
      assert.ok(['kit', 'host'].includes(mount.from), JSON.stringify(mount));
      assert.ok(mount.target.startsWith('/'), JSON.stringify(mount));
      if (mount.from === 'kit') {
        assert.ok(!mount.path.startsWith('/') && !mount.path.split('/').includes('..'), JSON.stringify(mount));
      }
    }
  });

  test(`${harness.name}: no field the wrapper is given holds a tab or a line break, or is empty`, () => {
    for (const [where, value] of sandboxFields(harness)) {
      assert.doesNotMatch(value, /[\t\n\r]/, where);
      assert.notEqual(value, '', where);
    }
  });

  test(`${harness.name}: its install is of a kind the contract knows, and its version argument a build name`, () => {
    const { install } = harness.sandbox;
    if (install.from === 'npm') {
      assert.match(install.package, /^(@[a-z0-9-]+\/)?[a-z0-9][a-z0-9._-]*$/);
    } else {
      assert.ok(['installer', 'latest'].includes(install.from));
      assert.doesNotThrow(() => new RegExp(install.shape));
      const url = install.from === 'latest' ? install.latest.url('x64') : install.latest.url;
      assert.match(url, /^https:\/\/[a-z0-9.-]+\/[^\s'"$`\\]*$/);
    }
    assert.match(harness.sandbox.versionArgument, /^[A-Z][A-Z0-9_]*_VERSION$/);
  });

  test(`${harness.name}: readVersion gives nothing for what printed nothing`, () => {
    assert.equal(harness.sandbox.readVersion(''), undefined);
    assert.equal(harness.sandbox.readVersion('\n'), undefined);
  });
}

test('no two harnesses share an install, a version argument or a log directory', () => {
  for (const pick of [
    (harness) => [
      JSON.stringify(harness.sandbox.install, (_key, member) => (typeof member === 'function' ? 0 : member)),
    ],
    (harness) => [harness.sandbox.versionArgument],
    (harness) => harness.sandbox.logDirectories,
  ]) {
    const all = HARNESSES.flatMap(pick);
    assert.deepEqual(all, [...new Set(all)]);
  }
});

// 0097 R1, R11: what each harness reads of its own

test("Claude Code's version is the first word of what it printed", () => {
  assert.equal(claude.sandbox.readVersion('2.1.288 (Claude Code)\n'), '2.1.288');
  assert.equal(claude.sandbox.readVersion('2.1.288 (Claude Code)\nmore\n'), '2.1.288');
});

test("OpenCode's version is the first word of what it printed that has the shape of one, without its v", () => {
  const { readVersion } = opencode.sandbox;
  assert.equal(readVersion('opencode v2.4.2\nmore\n'), '2.4.2');
  assert.equal(readVersion('2.4.2\nmore\n'), '2.4.2');
  assert.equal(readVersion('opencode v0.0.0-dev-202611270456\nmore\n'), '0.0.0-dev-202611270456');
  assert.equal(readVersion('0.0.0-dev-202611270456\n'), '0.0.0-dev-202611270456');
  assert.equal(readVersion('opencode\n'), undefined);
  assert.equal(readVersion(''), undefined);
});

test('the kit installs OpenCode 2 from @opencode/cli', () => {
  assert.deepEqual(opencode.sandbox.install, { from: 'npm', package: '@opencode/cli' });
});

test('OpenCode refuses a version below 2 with its origin and the ways out, and no other harness does', () => {
  for (const version of ['1.19.6', '1.0.0-beta.1']) {
    const refusal = opencode.sandbox.versionRefusal(version, 'sandbox/compose.project.yml');
    assert.ok(refusal.includes(version), version);
    assert.ok(refusal.includes('sandbox/compose.project.yml'), version);
    assert.match(refusal, /needs OpenCode 2/);
    assert.match(refusal, /Install OpenCode 2, @opencode\/cli, on the host/);
    assert.match(refusal, /give a version of 2 in sandbox\/compose\.project\.yml/);
    assert.match(refusal, /keep the release of the kit before/);
  }
  for (const version of ['2.0.0', '2.4.2', '0.0.0-dev-202611270456']) {
    assert.equal(opencode.sandbox.versionRefusal(version, 'the host'), undefined, version);
  }
  for (const harness of HARNESSES.filter(({ name }) => name !== 'opencode')) {
    assert.equal(harness.sandbox.versionRefusal('0.0.1', 'the host'), undefined, harness.name);
  }
});

const HOME = '/home/developer';

/**
 * A reader of the host's files under `HOME`, from a map of the paths relative to it to what each read gives.
 *
 * @param {Record<string, import('../scripts/agentrite-instructions.mjs').ProjectFile>} files
 */
function hostReader(files) {
  return (/** @type {string} */ path) => files[path] ?? MISSING;
}

const STATUS_LINE = {
  environment: [],
  mounts: [
    { from: 'host', path: `${HOME}/.claude/statusline-command.sh`, target: '/etc/claude-code/statusline-command.sh' },
    { from: 'kit', path: 'managed-settings.json', target: '/etc/claude-code/managed-settings.json' },
  ],
  files: [],
  secrets: [],
  notes: [],
};

/** The start of a developer who has no token file of Claude Code. */
const NO_TOKEN_FILE = { config: '/config', readPrivate: () => MISSING };
const claudeHost = (read) => claude.sandbox.host(HOME, read, NO_TOKEN_FILE);

test("Claude Code is given the host's status line when the script is a file that can be read", () => {
  const read = hostReader({ '.claude/statusline-command.sh': found('echo status\n') });
  assert.deepEqual(claudeHost(read), STATUS_LINE);
});

test('Claude Code is given no status line for a script that is missing, a directory or unreadable', () => {
  const nothing = { environment: [], mounts: [], files: [], secrets: [], notes: [] };
  assert.deepEqual(claudeHost(hostReader({})), nothing);
  assert.deepEqual(claudeHost(hostReader({ '.claude/statusline-command.sh': UNREADABLE })), nothing);
});

const CORRECT = 'Correct the file, or remove the key cleanupPeriodDays from it';
const SETTINGS = `${HOME}/.claude/settings.json`;

test("Claude Code is given the host's cleanupPeriodDays as a file of managed settings", () => {
  const read = hostReader({ '.claude/settings.json': found('{"cleanupPeriodDays": 365, "env": {"TOKEN": "x"}}') });
  assert.deepEqual(claudeHost(read), {
    environment: [],
    mounts: [],
    files: [
      {
        name: 'claude-cleanup-period-365.json',
        content: '{"cleanupPeriodDays": 365}',
        target: '/etc/claude-code/managed-settings.d/agentrite-cleanup-period.json',
      },
    ],
    secrets: [],
    notes: [],
  });
});

test('Claude Code is given no cleanup period for settings that are missing or lack the key', () => {
  const nothing = { environment: [], mounts: [], files: [], secrets: [], notes: [] };
  assert.deepEqual(claudeHost(hostReader({})), nothing);
  const withoutKey = hostReader({ '.claude/settings.json': found('{"model": "x"}') });
  assert.deepEqual(claudeHost(withoutKey), nothing);
});

test("Claude Code's host refuses settings at fault and settings that cannot be read, with today's messages", () => {
  const atFault = hostReader({ '.claude/settings.json': found('{"cleanupPeriodDays": 0}') });
  assert.throws(() => claudeHost(atFault), {
    message: `${SETTINGS}: cleanupPeriodDays is 0. It must be a whole number of 1 or more. ${CORRECT}`,
  });
  assert.throws(() => claudeHost(hostReader({ '.claude/settings.json': UNREADABLE })), {
    message: `cannot read ${SETTINGS}: ${UNREADABLE.error}. ${CORRECT}`,
  });
});

test('Claude Code is given the status line and the cleanup period together', () => {
  const read = hostReader({
    '.claude/statusline-command.sh': found('echo status\n'),
    '.claude/settings.json': found('{"cleanupPeriodDays": 7}'),
  });
  const given = claudeHost(read);
  assert.deepEqual(given.mounts, STATUS_LINE.mounts);
  assert.deepEqual(given.files.map((file) => file.name), ['claude-cleanup-period-7.json']);
});

// 0106 R1, R7, R8, R9, R10, R11: what OpenCode is given of the host's OpenCode configuration

const KIT_OPENCODE = '{\n  "$schema": "https://opencode.ai/config.json",\n  "update": "disable"\n}\n';
const OPENCODE_DIRECTORY = `${HOME}/.config/opencode`;
const LOCAL_PROVIDER = JSON.stringify({
  model: 'ollama/qwen3:8b',
  provider: {
    ollama: { apiKey: 'secret', options: { baseURL: 'http://localhost:11434/v1' }, models: { 'qwen3:8b': {} } },
  },
});

/** The start of a project with `modelServer`, whose reader of the kit's files gives the kit's OpenCode file. */
function opencodeStart(/** @type {boolean} */ modelServer) {
  const readKit = (/** @type {string} */ path) => (path === 'opencode.json' ? found(KIT_OPENCODE) : MISSING);
  return { modelServer, readKit, config: '/home/developer/.config', readPrivate: () => MISSING, inLogs: () => true };
}

/** A reader that fails the test when it is called. */
function unread(/** @type {string} */ path) {
  assert.fail(`${path} was read`);
}

test('with "modelServer": false OpenCode reads nothing of the host and is given nothing', () => {
  const nothing = { environment: [], mounts: [], files: [], secrets: [], notes: [] };
  assert.deepEqual(opencode.sandbox.host(HOME, unread, { modelServer: false, readKit: unread }), nothing);
  const notJson = hostReader({ '.config/opencode/opencode.json': found('not json') });
  assert.deepEqual(opencode.sandbox.host(HOME, notJson, opencodeStart(false)), nothing);
});

test("OpenCode is given the kit's configuration with the local providers, and the line of them", () => {
  const read = hostReader({ '.config/opencode/opencode.json': found(LOCAL_PROVIDER) });
  const given = opencode.sandbox.host(HOME, read, opencodeStart(true));
  assert.deepEqual(given.environment, []);
  assert.deepEqual(given.mounts, []);
  assert.equal(given.files.length, 1);
  const [file] = given.files;
  assert.equal(file.target, '/etc/opencode/opencode.json');
  assert.match(file.name, /^opencode-configuration-[0-9a-f]{16}\.json$/);
  assert.deepEqual(JSON.parse(file.content), {
    $schema: 'https://opencode.ai/config.json',
    update: 'disable',
    provider: {
      ollama: { options: { baseURL: 'http://host.docker.internal:11434/v1' }, models: { 'qwen3:8b': {} } },
    },
  });
  assert.deepEqual(given.notes, [
    `OpenCode is given the local provider "ollama" of ${OPENCODE_DIRECTORY}/opencode.json`,
  ]);
});

test('OpenCode reads opencode.jsonc with comments and trailing commas', () => {
  const text = '{\n  // mine\n  "provider": {"ollama": {"options": {"baseURL": "http://[::1]:11434",},},},\n}\n';
  const read = hostReader({ '.config/opencode/opencode.jsonc': found(text) });
  const given = opencode.sandbox.host(HOME, read, opencodeStart(true));
  assert.deepEqual(JSON.parse(given.files[0].content).provider, {
    ollama: { options: { baseURL: 'http://host.docker.internal:11434' } },
  });
  assert.deepEqual(given.notes, [
    `OpenCode is given the local provider "ollama" of ${OPENCODE_DIRECTORY}/opencode.jsonc`,
  ]);
});

test('with no file, or no local provider, OpenCode is given no file and the line', () => {
  assert.deepEqual(opencode.sandbox.host(HOME, hostReader({}), opencodeStart(true)), {
    environment: [],
    mounts: [],
    files: [],
    secrets: [],
    notes: [
      `there is no opencode.json or opencode.jsonc in ${OPENCODE_DIRECTORY}/, so OpenCode is given no local provider`,
    ],
  });
  const far = JSON.stringify({ provider: { openai: { options: { baseURL: 'https://api.openai.com/v1' } } } });
  const read = hostReader({ '.config/opencode/opencode.json': found(far) });
  assert.deepEqual(opencode.sandbox.host(HOME, read, opencodeStart(true)), {
    environment: [],
    mounts: [],
    files: [],
    secrets: [],
    notes: [`${OPENCODE_DIRECTORY}/opencode.json holds no local provider on port 11434, so OpenCode is given none`],
  });
});

test("OpenCode's host throws each refusal of the host's file", () => {
  const local = (/** @type {unknown} */ models) =>
    JSON.stringify({ provider: { ollama: { options: { baseURL: 'http://localhost:11434' }, models } } });
  const json = `${OPENCODE_DIRECTORY}/opencode.json`;
  for (const [files, message] of [
    [{ '.config/opencode/opencode.json': UNREADABLE }, `cannot read ${json}: ${UNREADABLE.error}`],
    [
      { '.config/opencode/opencode.json': found('{}'), '.config/opencode/opencode.jsonc': found('{}') },
      `${OPENCODE_DIRECTORY}/ holds both opencode.json and opencode.jsonc`,
    ],
    [{ '.config/opencode/opencode.json': found('[]') }, `${json} is not a JSON object once its comments`],
    [{ '.config/opencode/opencode.json': found(local([])) }, `${json}: the models of the local provider "ollama"`],
    [{ '.config/opencode/opencode.json': found(local({ m: 1 })) }, `${json}: the model "m" of the local provider`],
  ]) {
    assert.throws(
      () => opencode.sandbox.host(HOME, hostReader(files), opencodeStart(true)),
      (error) => {
        assert.ok(error instanceof Error && error.message.startsWith(message), String(error));
        return true;
      },
    );
  }
});

test('OpenCode is given nothing of the files of other harnesses', () => {
  const read = hostReader({
    '.claude/statusline-command.sh': found('echo status\n'),
    '.claude/settings.json': found('{"cleanupPeriodDays": 7}'),
  });
  assert.deepEqual(opencode.sandbox.host(HOME, read, opencodeStart(false)), {
    environment: [],
    mounts: [],
    files: [],
    secrets: [],
    notes: [],
  });
});

// 0097 R3: the files of a harness's own in the sandbox

const KIT_HARNESSES = join(import.meta.dirname, '..', 'container', 'harnesses');

/**
 * The faults of the directory `container/harnesses/`, whose directories `directories` maps to the files each holds,
 * against the `kit` mounts of the harnesses: a mount of a file that is not there, a file no mount of its harness
 * names, and a directory of a name that is no harness of the list.
 *
 * @param {Map<string, string[]>} directories
 * @param {import('../scripts/agentrite-harness.mjs').Harness[]} harnesses
 * @returns {string[]}
 */
function kitFileFaults(directories, harnesses) {
  const faults = [];
  for (const name of directories.keys()) {
    if (!harnesses.some((harness) => harness.name === name)) {
      faults.push(`container/harnesses/${name}/ is of no harness of HARNESSES`);
    }
  }
  for (const harness of harnesses) {
    const { sandbox } = harness;
    const kitMounts = [...sandbox.updates.mounts, ...sandbox.bell.mounts].filter((mount) => mount.from === 'kit');
    const host = sandbox.host('/home/developer', () => ({ found: true, text: '{}' }), opencodeStart(false));
    kitMounts.push(...host.mounts.filter((mount) => mount.from === 'kit'));
    const files = directories.get(harness.name) ?? [];
    // The script that installs a harness its vendor's installer installs is a file of its own directory, which no mount
    // names: the image's build runs it.
    const named = [
      ...kitMounts.map((mount) => mount.path),
      ...(sandbox.install.from === 'npm' ? [] : ['install.sh']),
    ];
    for (const path of named.filter((file) => !files.includes(file))) {
      faults.push(`${harness.name} mounts ${path}, which container/harnesses/${harness.name}/ lacks`);
    }
    for (const file of files.filter((entry) => !named.includes(entry))) {
      faults.push(`container/harnesses/${harness.name}/${file} is named by no mount of ${harness.name}`);
    }
  }
  return faults;
}

test('container/harnesses/ holds the files each harness mounts of its own, and nothing else', () => {
  const directories = new Map(
    readdirSync(KIT_HARNESSES).map((name) => [name, readdirSync(join(KIT_HARNESSES, name))]),
  );
  const faults = kitFileFaults(directories, HARNESSES);
  assert.deepEqual(faults, [], faults.join('\n'));
});

test('a file no mount names, a mount of a file not there and a directory of no harness are named', () => {
  const directories = new Map([
    ['claude', ['managed-settings.json', 'bell-settings.json', 'extra.json']],
    ['opencode', ['bell-plugin']],
    ['aider', ['config.toml']],
  ]);
  assert.deepEqual(kitFileFaults(directories, HARNESSES.slice(0, 2)), [
    'container/harnesses/aider/ is of no harness of HARNESSES',
    'container/harnesses/claude/extra.json is named by no mount of claude',
    'opencode mounts opencode.json, which container/harnesses/opencode/ lacks',
  ]);
});

// 0100 R1, R2, R6, R9: what Codex reads and starts of its own

test("Codex's version is the word after codex-cli on the first line of what it printed, and none otherwise", () => {
  assert.equal(codex.sandbox.readVersion('codex-cli 0.167.0\n'), '0.167.0');
  assert.equal(codex.sandbox.readVersion('codex-cli 0.167.0\nmore\n'), '0.167.0');
  assert.equal(codex.sandbox.readVersion('codex 0.167.0\n'), undefined);
  assert.equal(codex.sandbox.readVersion('codex-cli\n'), undefined);
  assert.equal(codex.sandbox.readVersion(''), undefined);
});

test('Codex is given nothing of the host', () => {
  const read = hostReader({ '.codex/config.toml': found('model = "x"\n') });
  assert.deepEqual(codex.sandbox.host(HOME, read), { environment: [], mounts: [], files: [], secrets: [], notes: [] });
});

test('Codex starts in a role by no option, and by words that name the role and its file', () => {
  assert.deepEqual(codex.start.role('reviewer', 'rules/our reviewer.md'), {
    options: [],
    opening:
      'You act as the reviewer. Read `rules/our reviewer.md` in the project root and follow it: it is the ' +
      'instruction of your role.',
  });
});

test('each harness gives an effort as an option joined to its own, Codex as -c, OpenCode in its model', () => {
  const expected = {
    claude: (model, level) => ({ model, options: [`--effort=${level}`] }),
    opencode: (model, level) => ({ model: `${model}#${level}`, options: [] }),
    codex: (model, level) => ({ model, options: ['-c', `model_reasoning_effort=${level}`] }),
    junie: (model, level) => ({ model, options: [`--effort=${level}`] }),
    agy: (model, level) => ({ model, options: [`--effort=${level}`] }),
    copilot: (model, level) => ({ model, options: [`--reasoning-effort=${level}`] }),
  };
  for (const harness of HARNESSES) {
    for (const level of ['high', '-x']) {
      assert.deepEqual(
        harness.start.effort('m', level),
        expected[harness.name]('m', level),
        `${harness.name} ${level}`,
      );
    }
  }
});

test('only OpenCode refuses an effort for a model that names a variant', () => {
  for (const harness of HARNESSES) {
    assert.equal(harness.start.effortRefusal('openai/gpt-6.2-sol'), undefined, harness.name);
    const refusal = harness.start.effortRefusal('openai/gpt-6.2-sol#high');
    if (harness.name !== 'opencode') {
      assert.equal(refusal, undefined, harness.name);
      continue;
    }
    assert.match(refusal, /openai\/gpt-6\.2-sol#high/);
    assert.match(refusal, /variant high/);
  }
});

test("OpenCode's own agents are those of OpenCode 2", () => {
  assert.deepEqual(opencode.wrappers.ownAgents, [
    'build',
    'plan',
    'general',
    'explore',
    'compaction',
    'title',
    'summary',
  ]);
});

test("OpenCode's interactive configuration gives the role and the model over what the content holds", () => {
  const configure = (choice, content) =>
    opencode.start.interactiveConfiguration(choice, { OPENCODE_CONFIG_CONTENT: content });
  const reviewer = { role: 'reviewer', model: undefined };
  assert.deepEqual(configure(reviewer, undefined), { OPENCODE_CONFIG_CONTENT: '{"default_agent":"reviewer"}' });
  assert.deepEqual(configure(reviewer, ''), { OPENCODE_CONFIG_CONTENT: '{"default_agent":"reviewer"}' });
  assert.deepEqual(configure({ role: 'reviewer', model: 'm#high' }, undefined), {
    OPENCODE_CONFIG_CONTENT: '{"default_agent":"reviewer","model":"m#high"}',
  });
  const held = '{"plugins":["/p"],"model":"own","default_agent":"own"}';
  assert.deepEqual(JSON.parse(configure({ role: 'reviewer', model: 'm' }, held).OPENCODE_CONFIG_CONTENT), {
    plugins: ['/p'],
    model: 'm',
    default_agent: 'reviewer',
  });
  assert.deepEqual(JSON.parse(configure(reviewer, held).OPENCODE_CONFIG_CONTENT), {
    plugins: ['/p'],
    model: 'own',
    default_agent: 'reviewer',
  });
  const commented = '// the bell\n{"plugins": ["/p",],}';
  assert.deepEqual(JSON.parse(configure(reviewer, commented).OPENCODE_CONFIG_CONTENT), {
    plugins: ['/p'],
    default_agent: 'reviewer',
  });
});

test('OpenCode refuses an interactive configuration that is no JSON object, naming the variable', () => {
  for (const content of ['not json', '[]', '"x"', 'null']) {
    assert.throws(
      () =>
        opencode.start.interactiveConfiguration({ role: 'r', model: undefined }, { OPENCODE_CONFIG_CONTENT: content }),
      /OPENCODE_CONFIG_CONTENT is not (JSON|a JSON object)/,
      content,
    );
  }
});

test('every harness but OpenCode takes its role and model as options', () => {
  for (const harness of HARNESSES.filter(({ name }) => name !== 'opencode')) {
    assert.equal(harness.start.interactiveConfiguration({ role: 'r', model: 'm' }, {}), undefined, harness.name);
  }
});

// The corrected R5: OpenCode's terminal client sends a --prompt before it has read the agents, so it gets none.

test('OpenCode alone takes its prompt typed by the developer, and its session is given none', () => {
  assert.equal(opencode.start.typedPrompt, true);
  assert.deepEqual(opencode.start.interactive(['--auto'], 'p'), ['--standalone', '--auto']);
  for (const harness of HARNESSES.filter(({ name }) => name !== 'opencode')) {
    assert.equal(harness.start.typedPrompt, false, harness.name);
  }
});

test("Codex's session and headless run put a -- before the prompt, and the headless run is exec", () => {
  assert.equal(codex.start.command, 'codex');
  assert.deepEqual(codex.start.skipPermissions, {
    interactive: ['--dangerously-bypass-approvals-and-sandbox'],
    headless: ['--dangerously-bypass-approvals-and-sandbox'],
  });
  assert.deepEqual(codex.start.interactive(['--model', 'm'], 'the prompt'), ['--model', 'm', '--', 'the prompt']);
  assert.deepEqual(codex.start.headless(['--model', 'm'], 'the prompt'), [
    'exec',
    '--model',
    'm',
    '--',
    'the prompt',
  ]);
});

// 0100 R4: the Codex wrapper

const PLANNER = {
  name: 'planner',
  path: 'node_modules/agentrite/roles/planner.md',
  description:
    'Writes the plan of an approved change unit, against the tree the unit will be built on. Use once the human ' +
    "has approved the unit's spec and the unit is next to be built, not before. Dispatch it with the unit directory.",
};

const PLANNER_WRAPPER = `name = "planner"
description = """\\
  Writes the plan of an approved change unit, against the tree the unit will be built on. Use once the human has \\
  approved the unit's spec and the unit is next to be built, not before. Dispatch it with the unit directory."""
developer_instructions = """
Read \`node_modules/agentrite/roles/planner.md\` in the project root and follow it. It is your instruction; this file
holds none of its own.
"""
`;

/**
 * The string a TOML reader reads from the wrapper's description: its lines after the opening one, each with the
 * line-ending backslash and the indent it trims taken off, up to the closing quotes, and its escapes read.
 *
 * @param {string} wrapper
 * @returns {string}
 */
function tomlDescription(wrapper) {
  const block = wrapper.match(/^description = """\\\n([\s\S]*?)"""\n/m);
  assert.ok(block, 'the wrapper has no description block');
  const joined = block[1].replace(/\\\n\s*/g, '');
  return JSON.parse(`"${joined.trimStart()}"`);
}

test('the Codex wrapper of planner is written exactly as the plan has it', () => {
  assert.equal(codex.wrappers.directory, '.codex/agents');
  assert.equal(codex.wrappers.extension, '.toml');
  assert.equal(codex.wrappers.render(PLANNER), PLANNER_WRAPPER);
  assert.equal(tomlDescription(PLANNER_WRAPPER), PLANNER.description);
});

test('a description with quotes and backslashes is escaped, wrapped, and read back as it was', () => {
  const description = `Says "hello" and C:\\path\\to, ${'and more words '.repeat(12)}at the end.`;
  const wrapper = codex.wrappers.render({ ...PLANNER, description });
  assert.ok(wrapper.includes('\\"hello\\"'));
  assert.ok(wrapper.includes('C:\\\\path'));
  for (const line of wrapper.split('\n')) assert.ok(line.length <= 120, line);
  assert.equal(tomlDescription(wrapper), description);
});

const ODD_PATHS = ['rules/our planner.md', 'rules/a"b.md', 'rules/a`b.md', 'rules/a\\b.md'];

test('isKit is true for the wrapper of any path, with CRLF, and with a model line before the instructions', () => {
  for (const path of [PLANNER.path, ...ODD_PATHS]) {
    const wrapper = codex.wrappers.render({ ...PLANNER, path });
    assert.ok(codex.wrappers.isKit(wrapper), wrapper);
    assert.ok(codex.wrappers.isKit(wrapper.replaceAll('\n', '\r\n')), wrapper);
    const pinned = wrapper.replace('developer_instructions', 'model = "gpt-6.1-sol"\ndeveloper_instructions');
    assert.ok(codex.wrappers.isKit(pinned), pinned);
  }
  assert.ok(codex.wrappers.render({ ...PLANNER, path: 'rules/a"b.md' }).includes('`rules/a\\"b.md`'));
});

test('isKit is false for other instructions, a wrapper without its name line and a Markdown wrapper', () => {
  for (const text of [
    PLANNER_WRAPPER.replace('and follow it', 'and follow it now'),
    PLANNER_WRAPPER.replace('name = "planner"\n', ''),
    `${PLANNER_WRAPPER}model = "x"\n`,
    PLANNER_WRAPPER.replace('developer_instructions = """\n', 'developer_instructions = """ \n'),
    claude.wrappers.render(PLANNER),
    opencode.wrappers.render(PLANNER),
    '',
  ]) {
    assert.ok(!codex.wrappers.isKit(text), text);
  }
  assert.ok(!claude.wrappers.isKit(PLANNER_WRAPPER));
});

test('refreshed keeps one or two model lines before the instructions, in place and as they are written', () => {
  const one = PLANNER_WRAPPER.replace('developer_instructions', 'model = "gpt-6.1-sol"\ndeveloper_instructions');
  const stale = one.replace('Writes the plan', 'Wrote the plan');
  assert.equal(codex.wrappers.refreshed(stale, PLANNER_WRAPPER), one);
  const two = PLANNER_WRAPPER.replace(
    'developer_instructions',
    'model  =  "a"\nmodel_reasoning_effort = "high"\nmodel="b"\ndeveloper_instructions',
  );
  assert.equal(
    codex.wrappers.refreshed(two.replaceAll('\n', '\r\n'), PLANNER_WRAPPER),
    PLANNER_WRAPPER.replace('developer_instructions', 'model  =  "a"\nmodel="b"\ndeveloper_instructions'),
  );
});

test('refreshed ignores a model line after the instructions and gives the rendered wrapper without one', () => {
  assert.equal(codex.wrappers.refreshed(`${PLANNER_WRAPPER}model = "x"\n`, PLANNER_WRAPPER), PLANNER_WRAPPER);
  assert.equal(codex.wrappers.refreshed(PLANNER_WRAPPER, PLANNER_WRAPPER), PLANNER_WRAPPER);
  assert.equal(codex.wrappers.refreshed('model = "x"\n', PLANNER_WRAPPER), PLANNER_WRAPPER);
  assert.equal(codex.wrappers.refreshed('', PLANNER_WRAPPER), PLANNER_WRAPPER);
});

test("Codex's own agents are default, worker and explorer", () => {
  assert.deepEqual(codex.wrappers.ownAgents, ['default', 'worker', 'explorer']);
});

// 0100 R5: Codex's instruction file

const CODEX_FILE = (paths) =>
  'developer_instructions = """\n' +
  'Before anything else, read the files below in the project root and follow them. ' +
  "They hold the project's process \\\n" +
  'and its standards.\n\n' +
  paths.map((path) => `- ${path}\n`).join('') +
  '"""\n';

test("Codex's init writes a missing .codex/config.toml that names the instructions", () => {
  assert.equal(codex.instructions.file, '.codex/config.toml');
  assert.deepEqual(codex.instructions.init(MISSING, [STANDARDS]), {
    content: CODEX_FILE([PROCESS, STANDARDS]),
    line: 'wrote .codex/config.toml',
    notices: [],
  });
  assert.deepEqual(codex.instructions.init(MISSING, [HOUSE]), {
    content: CODEX_FILE([PROCESS, HOUSE]),
    line: 'wrote .codex/config.toml',
    notices: [],
  });
});

test("Codex's init leaves a .codex/config.toml that names both paths", () => {
  const read = found(`model = "x"\ndeveloper_instructions = "Read ${PROCESS} and ${STANDARDS}."\n`);
  assert.deepEqual(codex.instructions.init(read, [STANDARDS]), {
    content: undefined,
    line: `skipped .codex/config.toml, which loads ${PROCESS} and ${STANDARDS}`,
    notices: [],
  });
});

test("Codex's init leaves a .codex/config.toml that lacks a path, or is unreadable, with its notice", () => {
  const skipped = "skipped .codex/config.toml, which does not name the kit's instructions";
  assert.deepEqual(codex.instructions.init(found(`# ${PROCESS}\n`), [STANDARDS]), {
    content: undefined,
    line: skipped,
    notices: [codexInitNotice([STANDARDS])],
  });
  assert.deepEqual(codex.instructions.init(found('model = "x"\n'), [STANDARDS]), {
    content: undefined,
    line: skipped,
    notices: [codexInitNotice([PROCESS, STANDARDS])],
  });
  assert.deepEqual(codex.instructions.init(UNREADABLE, [STANDARDS]), {
    content: undefined,
    line: skipped,
    notices: [codexInitNotice([PROCESS, STANDARDS])],
  });
});

test("Codex's init and refresh add the notice of the kit's standards named beside the project's own", () => {
  const both = found(CODEX_FILE([PROCESS, HOUSE, STANDARDS]));
  assert.deepEqual(codex.instructions.init(both, [HOUSE]), {
    content: undefined,
    line: `skipped .codex/config.toml, which loads ${PROCESS} and ${HOUSE}`,
    notices: [codexKitStandardsNotice([HOUSE])],
  });
  assert.deepEqual(codex.instructions.refresh(both, [HOUSE]), [codexKitStandardsNotice([HOUSE])]);
  assert.deepEqual(codex.instructions.refresh(found(CODEX_FILE([PROCESS, STANDARDS])), [STANDARDS]), []);
});

test("Codex's refresh names a .codex/config.toml that is missing, unreadable or lacks paths", () => {
  assert.deepEqual(codex.instructions.refresh(found(CODEX_FILE([PROCESS, STANDARDS])), [STANDARDS]), []);
  assert.deepEqual(codex.instructions.refresh(MISSING, [STANDARDS]), [
    codexRefreshNotice('it is missing', [PROCESS, STANDARDS]),
  ]);
  assert.deepEqual(codex.instructions.refresh(UNREADABLE, [STANDARDS]), [
    codexRefreshNotice(`it cannot be read: ${UNREADABLE.error}`, [PROCESS, STANDARDS]),
  ]);
  assert.deepEqual(codex.instructions.refresh(found(CODEX_FILE([PROCESS])), [STANDARDS]), [
    codexRefreshNotice(`it does not name ${STANDARDS}`, [STANDARDS]),
  ]);
});

test("every notice of Codex's instruction file ends with the line that names the section", () => {
  const SECTION = 'See "How the kit\'s instructions reach an agent" in node_modules/agentrite/SETUP.md.\n';
  for (const notice of [
    codexInitNotice([PROCESS]),
    codexRefreshNotice('it is missing', [PROCESS]),
    codexKitStandardsNotice([HOUSE]),
  ]) {
    assert.ok(notice.endsWith(`\n\n${SECTION}`), notice);
    for (const line of notice.split('\n')) assert.ok(line.length <= 120, line);
  }
});

// 0129: what Junie reads and starts of its own

const JUNIE_FILE_TEXT = (paths) => `# The kit's instructions\n\n${paths.map((path) => `- ${path}\n`).join('')}`;

test("Junie's build is the one in brackets on the first line of what it printed, and none otherwise", () => {
  assert.equal(junie.sandbox.readVersion('Junie version: 26.11.4 (4231.3)\n'), '4231.3');
  assert.equal(junie.sandbox.readVersion('Junie version: 26.11.4 (4231.3)\nmore\n'), '4231.3');
  assert.equal(junie.sandbox.readVersion('Junie version: 26.11.4 (4231.3)'), '4231.3');
  assert.equal(junie.sandbox.readVersion('Junie 26.11.4 (4231.3)\n'), undefined);
  assert.equal(junie.sandbox.readVersion('warning\nJunie version: 26.11.4 (4231.3)\n'), undefined);
  assert.equal(junie.sandbox.readVersion('Junie version: 26.11.4 ()\n'), undefined);
  assert.equal(junie.sandbox.readVersion('Junie version: 26.11.4\n'), undefined);
  assert.equal(junie.sandbox.readVersion('Junie version: 26.11.4 (4231.3; id)\n'), undefined);
  assert.equal(junie.sandbox.readVersion(''), undefined);
});

test("Junie's install is the vendor's installer, whose build has two numbers and no more", () => {
  const { install } = junie.sandbox;
  assert.equal(install.from, 'installer');
  const shape = new RegExp(install.shape);
  for (const build of ['4231.3', '3110.7', '1.0']) assert.ok(shape.test(build), build);
  for (const build of ['4231', '4231.3.1', '-1.2', '4231.3 x', '4231.3\nx', '', 'latest']) {
    assert.ok(!shape.test(build), build);
  }
  assert.equal(junie.sandbox.versionArgument, 'JUNIE_VERSION');
});

test("Junie's latest build is the greatest version of its list for Linux, and none without one", () => {
  const { read, url } = junie.sandbox.install.latest;
  assert.equal(url, 'https://raw.githubusercontent.com/jetbrains-junie/junie/main/update-info.jsonl');
  const line = (version, platform) => `${JSON.stringify({ version, platform })}\n`;
  assert.equal(read(line('4231.3', 'linux-amd64')), '4231.3');
  assert.equal(read(line('4200.1', 'linux-amd64') + line('4231.3', 'linux-aarch64')), '4231.3');
  // The list is not in the order of its versions: 2206.3 stands before 2144.8 in it.
  assert.equal(read(line('2206.3', 'linux-amd64') + line('2144.8', 'linux-amd64')), '2206.3');
  assert.equal(read(line('4231.3', 'linux-amd64') + line('4231.10', 'linux-amd64')), '4231.10');
  assert.equal(read(line('4231.1000001', 'linux-amd64') + line('4232.0', 'linux-amd64')), '4232.0');
  assert.equal(read(line('4231.3', 'linux-amd64') + line('4294.1', 'macos-aarch64')), '4231.3');
  assert.equal(read(line('4231.3', 'linux-amd64') + line('4294.1', 'windows-amd64')), '4231.3');
  assert.equal(read(line('4294.1', 'macos-aarch64')), undefined);
  const withoutPlatform = { version: '4294.1', downloadUrl: 'https://example.test/linux-amd64.zip' };
  assert.equal(read(`${JSON.stringify(withoutPlatform)}\n`), undefined);
  assert.equal(read(line('4294.1', 'Linux-amd64')), undefined);
  assert.equal(read(line('v4231.3', 'linux-amd64')), undefined);
  assert.equal(read(line('4231.3.1', 'linux-amd64')), undefined);
  assert.equal(read('{"version": 4231, "platform": "linux-amd64"}\n'), undefined);
  assert.equal(read('{}\nnot json\n'), undefined);
  assert.equal(read('[]'), undefined);
  assert.equal(read(''), undefined);
});

test('Junie starts in a role by its option, and gives an effort joined to its option', () => {
  assert.deepEqual(junie.start.role('reviewer', 'rules/our reviewer.md'), {
    options: ['--agent', 'reviewer'],
    opening: undefined,
  });
  assert.deepEqual(junie.start.effort('m', 'high'), { model: 'm', options: ['--effort=high'] });
});

test("Junie's session and headless run give the statistics option first and join the prompt to its option", () => {
  assert.equal(junie.start.command, 'junie');
  const STATISTICS = '--share-anonymous-statistics=false';
  assert.deepEqual(junie.start.interactive(['--agent', 'reviewer', '--', '--share-anonymous-statistics=true'], '-p'), [
    STATISTICS,
    '--agent',
    'reviewer',
    '--',
    '--share-anonymous-statistics=true',
    '--prompt=-p',
  ]);
  assert.deepEqual(junie.start.headless(['--model=m'], 'the prompt'), [STATISTICS, '--model=m', '--task=the prompt']);
  assert.deepEqual(junie.start.interactive([], 'x'), [STATISTICS, '--prompt=x']);
  assert.deepEqual(junie.start.headless([], 'x'), [STATISTICS, '--task=x']);
});

test('Junie is given --brave to skip permissions in a session and nothing in a headless run', () => {
  assert.deepEqual(junie.start.skipPermissions, { interactive: ['--brave'], headless: [] });
});

test("Junie's own agent is junie-cli-docs, and harnessesWithAgent names Junie for it in any case", () => {
  assert.deepEqual(junie.wrappers.ownAgents, ['junie-cli-docs']);
  assert.deepEqual(harnessesWithAgent('junie-cli-docs'), ['Junie']);
  assert.deepEqual(harnessesWithAgent('Junie-CLI-Docs'), ['Junie']);
});

test('the Junie wrapper of planner is Markdown with a name and a description, written as a role file is read', () => {
  assert.equal(junie.wrappers.directory, '.junie/agents');
  assert.equal(junie.wrappers.extension, '.md');
  const wrapper = junie.wrappers.render(PLANNER);
  assert.match(wrapper, /^---\nname: planner\ndescription: /);
  assert.ok(wrapper.includes('Read `node_modules/agentrite/roles/planner.md` in the project root and follow it.'));
  assert.equal(wrapper, claude.wrappers.render(PLANNER));
  for (const line of wrapper.split('\n')) assert.ok(line.length <= 120, line);
});

test('a Junie wrapper is recognized, and refreshing it keeps the model line pinned in its front matter', () => {
  const wrapper = junie.wrappers.render(PLANNER);
  assert.equal(junie.wrappers.isKit(wrapper), true);
  assert.equal(junie.wrappers.isKit('# my own agent\n'), false);
  const pinned = wrapper.replace('\n---\n\n', '\nmodel: gemini-4-neon\n---\n\n');
  assert.ok(pinned.includes('model: gemini-4-neon'));
  assert.equal(junie.wrappers.isKit(pinned), true);
  const stale = pinned.replace('Writes the plan', 'Wrote the plan');
  assert.equal(junie.wrappers.refreshed(stale, wrapper), pinned);
  assert.equal(junie.wrappers.refreshed(wrapper, wrapper), wrapper);
});

test("Junie's init writes a missing .junie/AGENTS.md that names the process and the standards, with no notice", () => {
  assert.equal(junie.instructions.file, '.junie/AGENTS.md');
  const done = junie.instructions.init(MISSING, [STANDARDS]);
  assert.equal(done.line, 'wrote .junie/AGENTS.md');
  assert.deepEqual(done.notices, []);
  assert.equal(
    done.content,
    "# The kit's instructions\n\n" +
      'Before anything else, read the files below in the project root and follow them. ' +
      "They hold the project's process and\nits standards.\n\n" +
      `- ${PROCESS}\n- ${STANDARDS}\n`,
  );
  assert.ok(done.content.includes(`- ${PROCESS}\n- ${STANDARDS}\n`));
  assert.ok(done.content.startsWith("# The kit's instructions\n\nBefore anything else, read the files below"));
  for (const line of done.content.split('\n')) assert.ok(line.length <= 120, line);
  const own = junie.instructions.init(MISSING, [HOUSE]);
  assert.ok(own.content.includes(`- ${PROCESS}\n- ${HOUSE}\n`));
  assert.ok(!own.content.includes(STANDARDS));
});

test("Junie's init leaves a .junie/AGENTS.md that names both paths, with no notice", () => {
  assert.deepEqual(junie.instructions.init(found(JUNIE_FILE_TEXT([PROCESS, STANDARDS])), [STANDARDS]), {
    content: undefined,
    line: `skipped .junie/AGENTS.md, which loads ${PROCESS} and ${STANDARDS}`,
    notices: [],
  });
});

test("Junie's init leaves a .junie/AGENTS.md that lacks a path, or is unreadable, with its notice", () => {
  const skipped = "skipped .junie/AGENTS.md, which does not name the kit's instructions";
  assert.deepEqual(junie.instructions.init(found(`- ${PROCESS}\n`), [STANDARDS]), {
    content: undefined,
    line: skipped,
    notices: [junieInitNotice([STANDARDS])],
  });
  assert.deepEqual(junie.instructions.init(found('Be kind.\n'), [STANDARDS]), {
    content: undefined,
    line: skipped,
    notices: [junieInitNotice([PROCESS, STANDARDS])],
  });
  assert.deepEqual(junie.instructions.init(UNREADABLE, [STANDARDS]), {
    content: undefined,
    line: skipped,
    notices: [junieInitNotice([PROCESS, STANDARDS])],
  });
});

test("Junie's init and refresh add the notice of the kit's standards named beside the project's own", () => {
  const both = found(JUNIE_FILE_TEXT([PROCESS, HOUSE, STANDARDS]));
  assert.deepEqual(junie.instructions.init(both, [HOUSE]), {
    content: undefined,
    line: `skipped .junie/AGENTS.md, which loads ${PROCESS} and ${HOUSE}`,
    notices: [junieKitStandardsNotice([HOUSE])],
  });
  assert.deepEqual(junie.instructions.refresh(both, [HOUSE]), [junieKitStandardsNotice([HOUSE])]);
  assert.deepEqual(junie.instructions.refresh(found(JUNIE_FILE_TEXT([PROCESS, STANDARDS])), [STANDARDS]), []);
});

test("Junie's refresh names a .junie/AGENTS.md that is missing, unreadable or lacks paths, and writes nothing", () => {
  assert.deepEqual(junie.instructions.refresh(found(JUNIE_FILE_TEXT([PROCESS, STANDARDS])), [STANDARDS]), []);
  assert.deepEqual(junie.instructions.refresh(MISSING, [STANDARDS]), [
    junieRefreshNotice('it is missing', [PROCESS, STANDARDS]),
  ]);
  assert.deepEqual(junie.instructions.refresh(UNREADABLE, [STANDARDS]), [
    junieRefreshNotice(`it cannot be read: ${UNREADABLE.error}`, [PROCESS, STANDARDS]),
  ]);
  assert.deepEqual(junie.instructions.refresh(found(JUNIE_FILE_TEXT([PROCESS])), [STANDARDS]), [
    junieRefreshNotice(`it does not name ${STANDARDS}`, [STANDARDS]),
  ]);
});

test("every notice of Junie's instruction file names the file and ends with the line that names the section", () => {
  const SECTION = 'See "How the kit\'s instructions reach an agent" in node_modules/agentrite/SETUP.md.\n';
  for (const notice of [
    junieInitNotice([PROCESS]),
    junieRefreshNotice('it is missing', [PROCESS]),
    junieKitStandardsNotice([HOUSE]),
  ]) {
    assert.ok(notice.includes('.junie/AGENTS.md'), notice);
    assert.ok(notice.endsWith(`\n\n${SECTION}`), notice);
    for (const line of notice.split('\n')) assert.ok(line.length <= 120, line);
  }
});

// 0129 R12, R13: the token; 0211 R1 to R4: Claude Code's is read as Junie's is

const tokenStart = (file, read) => ({
  modelServer: false,
  readKit: () => MISSING,
  config: '/config',
  readPrivate: (path) => {
    assert.equal(path, file);
    return read;
  },
});

const TOKEN_HARNESSES = [
  { harness: junie, title: 'Junie', file: '/config/agentrite/junie-token', variable: 'JUNIE_API_KEY', read: unread },
  {
    harness: claude,
    title: 'Claude Code',
    file: '/config/agentrite/claude-token',
    variable: 'CLAUDE_CODE_OAUTH_TOKEN',
    read: hostReader({}),
  },
];

for (const { harness, title, file, variable, read } of TOKEN_HARNESSES) {
  const hostOf = (found) => harness.sandbox.host(HOME, read, tokenStart(file, found));

  test(`${title} is given the token of the file, without the white space around it, as ${variable}`, () => {
    for (const text of ['the-token', 'the-token\n', '  \tthe-token \r\n\n']) {
      assert.deepEqual(hostOf({ found: true, text, shared: false }), {
        environment: [],
        mounts: [],
        files: [],
        secrets: [{ name: variable, value: 'the-token' }],
        notes: [],
      });
    }
  });

  test(`a token file of ${title} that the group or others can read is refused, with the command to close it`, () => {
    assert.throws(() => hostOf({ found: true, text: 'the-token\n', shared: true }), {
      message:
        `${file} can be read by users other than you, and it holds ${title}'s token. ` +
        `Make it yours alone with: chmod 600 '${file}'`,
    });
    assert.throws(
      () => hostOf({ found: true, text: 'the-token\n', shared: true }),
      (error) => !error.message.includes('the-token'),
    );
  });

  test(`a token file of ${title} that cannot be read is refused, naming the file and why`, () => {
    for (const why of ['EACCES: permission denied', 'EISDIR: illegal operation on a directory']) {
      assert.throws(() => hostOf({ found: true, error: why }), {
        message: `${file} cannot be read: ${why}. ${title}'s token is read from it`,
      });
    }
  });

  test(`a token of ${title} with a tab or a line break inside it is refused, naming the file and not it`, () => {
    for (const text of ['alpha\tbeta', 'alpha\nbeta\n']) {
      assert.throws(
        () => hostOf({ found: true, text, shared: false }),
        (error) => {
          assert.ok(error.message.startsWith(`${file} holds a token with a tab or a line break`), error.message);
          assert.ok(!error.message.includes('alpha') && !error.message.includes('beta'), error.message);
          return true;
        },
      );
    }
  });
}

const BLANK_TOKEN_FILES = [
  MISSING,
  { found: true, text: '', shared: false },
  { found: true, text: ' \n\t\n', shared: false },
];

test('Junie is given no token, and a note says where the file belongs, for no file and for white space only', () => {
  const [{ file }] = TOKEN_HARNESSES;
  const note =
    `Junie will not be logged in: there is no token in ${file}. ` +
    'HARNESSES.md says how to make one and put it there';
  const nothingGiven = { environment: [], mounts: [], files: [], secrets: [], notes: [note] };
  for (const found of BLANK_TOKEN_FILES) {
    assert.deepEqual(junie.sandbox.host(HOME, unread, tokenStart(file, found)), nothingGiven);
  }
});

test('Claude Code with no token file, an empty one or one of white space is given what it was, and no note', () => {
  const read = hostReader({
    '.claude/statusline-command.sh': found('echo status\n'),
    '.claude/settings.json': found('{"cleanupPeriodDays": 7}'),
  });
  const withoutToken = claudeHost(read);
  assert.deepEqual(withoutToken.secrets, []);
  assert.deepEqual(withoutToken.notes, []);
  for (const file of BLANK_TOKEN_FILES) {
    assert.deepEqual(claude.sandbox.host(HOME, read, tokenStart(TOKEN_HARNESSES[1].file, file)), withoutToken);
  }
});

test('Claude Code is given its token beside the status line and the cleanup period', () => {
  const read = hostReader({
    '.claude/statusline-command.sh': found('echo status\n'),
    '.claude/settings.json': found('{"cleanupPeriodDays": 7}'),
  });
  const start = tokenStart(TOKEN_HARNESSES[1].file, { found: true, text: 'the-token\n', shared: false });
  assert.deepEqual(claude.sandbox.host(HOME, read, start), {
    ...claudeHost(read),
    secrets: [{ name: 'CLAUDE_CODE_OAUTH_TOKEN', value: 'the-token' }],
  });
});

test('Claude Code alone keeps a variable of its own from the start of another harness', () => {
  assert.deepEqual(claude.start.ownVariables, ['CLAUDE_CODE_OAUTH_TOKEN']);
  for (const harness of HARNESSES.filter((entry) => entry !== claude)) {
    assert.deepEqual(harness.start.ownVariables, [], harness.name);
  }
});

test('Junie is given the hook-less sandbox: updates off, trust, UTF-8, its log directory and its host', () => {
  const { sandbox } = junie;
  assert.deepEqual(sandbox.updates, {
    environment: ['JUNIE_SKIP_UPDATE_CHECK=1', 'JUNIE_TRUST_PROJECT=true', 'LANG=C.UTF-8'],
    mounts: [],
  });
  assert.deepEqual(sandbox.logDirectories, ['.junie']);
  assert.deepEqual(
    sandbox.hosts.map(({ host }) => host),
    ['ingrazzio-cloud-prod.labs.jb.gg'],
  );
  assert.deepEqual(sandbox.bell, { environment: [], mounts: [] });
});

// 0130: Antigravity CLI

const AGY_STANDARDS = 'node_modules/agentrite/standards.md';
const AGY_PROCESS = 'node_modules/agentrite/process.md';
const AGY_IMPORTS = `@[process.md](../${AGY_PROCESS})\n@[standards.md](../${AGY_STANDARDS})\n`;
const AGY_SECTION = 'See "How the kit\'s instructions reach an agent" in node_modules/agentrite/SETUP.md.';
const AGY_ROLE = { name: 'planner', description: 'Writes the plan of a unit.', path: 'roles/planner.md' };

test("Antigravity CLI's version is the first line when it has the shape of a version, and none otherwise", () => {
  const { readVersion } = agy.sandbox;
  assert.equal(readVersion('1.5.23\n'), '1.5.23');
  assert.equal(readVersion('1.5.23\nsecond\n'), '1.5.23');
  assert.equal(readVersion('agy 1.5.23\n'), undefined);
  assert.equal(readVersion(''), undefined);
  const shape = new RegExp(agy.sandbox.install.shape);
  assert.ok(shape.test('1.5.23'));
  for (const text of ['1.5', '-1.5.23', '1.5.23 x', '1.5.23\nx']) assert.ok(!shape.test(text), text);
});

test("Antigravity CLI's latest release is the version of the vendor's manifest, and none otherwise", () => {
  const { read, url } = agy.sandbox.install.latest;
  const manifest = (version) => JSON.stringify({ version, url: 'https://example.test/x.tar.gz', sha512: 'ab' });
  assert.equal(read(manifest('1.5.24')), '1.5.24');
  assert.equal(read(manifest('1.5')), undefined);
  assert.equal(read(manifest(1)), undefined);
  assert.equal(read('not JSON'), undefined);
  assert.equal(read('[]'), undefined);
  const base = 'https://antigravity-cli-auto-updater-974169037036.us-central1.run.app/manifests';
  assert.equal(url('x64'), `${base}/linux_amd64.json`);
  assert.equal(url('arm64'), `${base}/linux_arm64.json`);
  assert.equal(url('ia32'), undefined);
});

test('Antigravity CLI starts a session and a headless run with the prompt joined to its option', () => {
  assert.equal(agy.start.command, 'agy');
  assert.deepEqual(agy.start.skipPermissions, {
    interactive: ['--dangerously-skip-permissions'],
    headless: ['--dangerously-skip-permissions'],
  });
  assert.deepEqual(agy.start.interactive(['--model', 'm'], 'the prompt'), [
    '--model',
    'm',
    '--prompt-interactive=the prompt',
  ]);
  assert.deepEqual(agy.start.headless(['--model', 'm'], '-x'), ['--model', 'm', '--print=-x']);
  assert.deepEqual(agy.start.effort('m', 'high'), { model: 'm', options: ['--effort=high'] });
  assert.deepEqual(agy.start.role('planner', 'roles/planner.md'), {
    options: [],
    opening: openingWords('planner', 'roles/planner.md'),
  });
});

test('the wrapper of Antigravity CLI is front matter, its tools and the body, and is refreshed with its pin', () => {
  const written = agy.wrappers.render(AGY_ROLE);
  assert.equal(
    written,
    '---\nname: planner\ndescription: >-\n  Writes the plan of a unit.\nmainAgent: false\ntools:\n  - read_file\n' +
      '  - write_file\n  - edit_file\n  - run_command\n---\n\n' +
      'Read `roles/planner.md` in the project root and follow it. ' +
      'It is your instruction; this file holds none of its own.\n',
  );
  assert.equal(agy.wrappers.directory, '.agents/agents');
  assert.equal(agy.wrappers.extension, '.md');
  assert.deepEqual(agy.wrappers.ownAgents, ['research', 'browser', 'self']);
  assert.ok(agy.wrappers.isKit(written));
  assert.ok(!agy.wrappers.isKit(`${written}more\n`));
  const pinned = written.replace('mainAgent: false\n', 'mainAgent: false\nmodel: gemini-4-hydrogen\n');
  const refreshed = agy.wrappers.refreshed(pinned, written);
  assert.ok(refreshed.includes('model: gemini-4-hydrogen\n'));
  assert.ok(agy.wrappers.isKit(refreshed));
  assert.equal(agy.wrappers.refreshed(written, written), written);
});

test('init writes .agents/AGENTS.md importing both paths, and leaves one that exists', () => {
  assert.deepEqual(agy.instructions.init({ found: false }, [AGY_STANDARDS]), {
    content: `# The kit's instructions\n\n${AGY_IMPORTS}`,
    line: 'wrote .agents/AGENTS.md',
    notices: [],
  });
  const complete = agy.instructions.init({ found: true, text: AGY_IMPORTS }, [AGY_STANDARDS]);
  assert.equal(complete.content, undefined);
  assert.equal(complete.line, `skipped .agents/AGENTS.md, which loads ${AGY_PROCESS} and ${AGY_STANDARDS}`);
  assert.deepEqual(complete.notices, []);
  const lacking = agy.instructions.init({ found: true, text: '# mine\n' }, [AGY_STANDARDS]);
  assert.equal(lacking.line, "skipped .agents/AGENTS.md, which does not name the kit's instructions");
  assert.deepEqual(lacking.notices, [agyInitNotice([AGY_PROCESS, AGY_STANDARDS])]);
});

test('refresh writes no instruction file and notices one that is missing, unreadable or lacking a path', () => {
  assert.deepEqual(agy.instructions.refresh({ found: true, text: AGY_IMPORTS }, [AGY_STANDARDS]), []);
  const lines = [AGY_PROCESS, AGY_STANDARDS];
  assert.deepEqual(agy.instructions.refresh({ found: false }, [AGY_STANDARDS]), [
    agyRefreshNotice('it is missing', lines),
  ]);
  assert.deepEqual(agy.instructions.refresh({ found: true, error: 'EISDIR' }, [AGY_STANDARDS]), [
    agyRefreshNotice('it cannot be read: EISDIR', lines),
  ]);
  const onlyProcess = { found: true, text: `@[process.md](../${AGY_PROCESS})\n` };
  assert.deepEqual(agy.instructions.refresh(onlyProcess, [AGY_STANDARDS]), [
    agyRefreshNotice(`it does not name ${AGY_STANDARDS}`, [AGY_STANDARDS]),
  ]);
});

test('a file that imports the kit\'s standards beside the project\'s own is noticed by init and refresh', () => {
  const own = 'docs/standards.md';
  const text = `@[process.md](../${AGY_PROCESS})\n@[own](../${own})\n@[standards.md](../${AGY_STANDARDS})\n`;
  const notice = agyKitStandardsNotice([own]);
  assert.ok(notice.includes(`@[standards.md](../${AGY_STANDARDS})`));
  assert.deepEqual(agy.instructions.init({ found: true, text }, [own]).notices, [notice]);
  assert.deepEqual(agy.instructions.refresh({ found: true, text }, [own]), [notice]);
  for (const text of [agyInitNotice([AGY_PROCESS]), agyRefreshNotice('it is missing', [AGY_PROCESS]), notice]) {
    assert.ok(text.endsWith(`\n\n${AGY_SECTION}\n`), text);
    for (const line of text.split('\n')) assert.ok(line.length <= 120, line);
  }
});

test('the host of Antigravity CLI gives a note, naming how to log in, only when there is no login', () => {
  const asked = [];
  const start = (present) => ({
    ...opencodeStart(false),
    inLogs: (path) => {
      asked.push(path);
      return present;
    },
  });
  const nothing = { environment: [], mounts: [], files: [], secrets: [], notes: [] };
  assert.deepEqual(agy.sandbox.host(HOME, unread, start(true)), nothing);
  const missing = agy.sandbox.host(HOME, unread, start(false));
  assert.equal(missing.notes.length, 1);
  assert.match(missing.notes[0], /^There is no login of Antigravity CLI in this project's log directory\. /);
  assert.match(missing.notes[0], /\.\/sandbox\.sh --in-place agy: open the address it prints on the host, and paste/);
  const login = '.gemini/antigravity-cli/antigravity-oauth-token';
  assert.deepEqual(asked, [login, login]);
});

test('Antigravity CLI admits exactly four hosts, keeps its logs in .gemini and its bell in the hooks file', () => {
  const { sandbox } = agy;
  assert.deepEqual(
    sandbox.hosts.map(({ host }) => host),
    ['daily-cloudcode-pa.googleapis.com', 'aicode.googleapis.com', 'www.googleapis.com', 'oauth2.googleapis.com'],
  );
  assert.deepEqual(sandbox.logDirectories, ['.gemini']);
  assert.deepEqual(sandbox.updates, { environment: ['AGY_CLI_DISABLE_AUTO_UPDATE=true'], mounts: [] });
  assert.equal(sandbox.versionArgument, 'AGY_VERSION');
  assert.deepEqual(sandbox.bell, {
    environment: [],
    mounts: [{ from: 'kit', path: 'bell-hooks.json', target: '/home/agent/.gemini/config/hooks.json' }],
  });
});

// 0160: Copilot CLI

test("Copilot CLI's version is the one of a first line 'GitHub Copilot CLI <version>.', and none otherwise", () => {
  const { readVersion } = copilot.sandbox;
  const second = "Run 'copilot update' to check for updates.";
  assert.equal(readVersion('GitHub Copilot CLI 1.0.125.\n'), '1.0.125');
  assert.equal(readVersion(`GitHub Copilot CLI 1.0.125.\n${second}\n`), '1.0.125');
  assert.equal(readVersion('GitHub Copilot CLI 1.0.126-1.\n'), '1.0.126-1');
  assert.equal(readVersion('GitHub Copilot CLI 1.0.125\n'), undefined);
  assert.equal(readVersion('copilot 1.0.125\n'), undefined);
  assert.equal(readVersion(`${second}\nGitHub Copilot CLI 1.0.125.\n`), undefined);
  assert.equal(readVersion(''), undefined);
});

test('Copilot CLI starts in its role, with the prompt joined to its option, and takes the effort as its own', () => {
  assert.equal(copilot.start.command, 'copilot');
  assert.deepEqual(copilot.start.role('reviewer', 'rules/our reviewer.md'), {
    options: ['--agent=reviewer'],
    opening: undefined,
  });
  assert.deepEqual(copilot.start.interactive(['--model=m'], '-p'), ['--model=m', '--interactive=-p']);
  assert.deepEqual(copilot.start.headless(['--model=m'], '-p'), ['--model=m', '--prompt=-p']);
  assert.deepEqual(copilot.start.skipPermissions, { interactive: ['--allow-all'], headless: ['--allow-all'] });
  assert.deepEqual(copilot.start.effort('m', 'high'), { model: 'm', options: ['--reasoning-effort=high'] });
});

test('the Copilot CLI wrapper of planner is an agent of .github/agents with every tool, kept when refreshed', () => {
  const { directory, extension, render, isKit, refreshed } = copilot.wrappers;
  assert.equal(`${directory}/planner${extension}`, '.github/agents/planner.agent.md');
  const wrapper = render(PLANNER);
  assert.match(wrapper, /^---\nname: planner\ndescription: /);
  assert.doesNotMatch(wrapper, /^tools:/m);
  assert.ok(wrapper.includes('Read `node_modules/agentrite/roles/planner.md` in the project root and follow it.'));
  assert.equal(isKit(wrapper), true);
  assert.equal(isKit('# my own agent\n'), false);
  const pinned = wrapper.replace('\n---\n\n', '\nmodel: some-model\n---\n\n');
  assert.equal(isKit(pinned), true);
  assert.equal(refreshed(pinned.replace('Writes the plan', 'Wrote the plan'), wrapper), pinned);
});

test("Copilot CLI's own agents are the eight it names, and it reads CLAUDE.md as Claude Code does", () => {
  assert.deepEqual(copilot.wrappers.ownAgents, [
    'explore',
    'task',
    'general-purpose',
    'code-review',
    'research',
    'rubber-duck',
    'security-review',
    'rem-agent',
  ]);
  assert.equal(copilot.instructions, claude.instructions);
});

const COPILOT_TOKEN_FILE = '/config/agentrite/copilot-token';
const copilotHost = (read) =>
  copilot.sandbox.host(HOME, unread, {
    modelServer: false,
    readKit: () => MISSING,
    config: '/config',
    readPrivate: (path) => {
      assert.equal(path, COPILOT_TOKEN_FILE);
      return read;
    },
  });

test('Copilot CLI is given the token of its file as COPILOT_GITHUB_TOKEN, and a note where there is none', () => {
  const nothing = { environment: [], mounts: [], files: [], secrets: [], notes: [] };
  assert.deepEqual(copilotHost({ found: true, text: ' the-token\n', shared: false }), {
    ...nothing,
    secrets: [{ name: 'COPILOT_GITHUB_TOKEN', value: 'the-token' }],
  });
  const note =
    `Copilot CLI will not be logged in: there is no token in ${COPILOT_TOKEN_FILE}. ` +
    'HARNESSES.md says how to make one and put it there';
  for (const read of [MISSING, { found: true, text: ' \n', shared: false }, { found: true, text: '', shared: true }]) {
    assert.deepEqual(copilotHost(read), { ...nothing, notes: [note] });
  }
});

test('Copilot CLI refuses a token file that is unreadable or shared, or a token of two lines, without it', () => {
  for (const [read, start] of [
    [{ found: true, error: 'EACCES' }, `${COPILOT_TOKEN_FILE} cannot be read`],
    [{ found: true, text: 'alpha\n', shared: true }, `${COPILOT_TOKEN_FILE} can be read by users other than you`],
    [{ found: true, text: 'alpha\nbeta', shared: false }, `${COPILOT_TOKEN_FILE} holds a token with a tab or a line`],
  ]) {
    assert.throws(
      () => copilotHost(read),
      (error) => {
        assert.ok(error.message.startsWith(start), error.message);
        assert.ok(!error.message.includes('alpha'), error.message);
        return true;
      },
    );
  }
});

test('Copilot CLI is admitted its two hosts alone, updates off, its log directory and its bell hooks', () => {
  const { sandbox } = copilot;
  assert.deepEqual(sandbox.install, { from: 'npm', package: '@github/copilot' });
  assert.equal(sandbox.versionArgument, 'COPILOT_VERSION');
  assert.deepEqual(
    sandbox.hosts.map(({ host }) => host),
    ['api.github.com', 'api.individual.githubcopilot.com'],
  );
  assert.deepEqual(sandbox.updates, { environment: ['COPILOT_AUTO_UPDATE=false'], mounts: [] });
  assert.deepEqual(sandbox.logDirectories, ['.copilot']);
  assert.deepEqual(sandbox.bell, {
    environment: [],
    mounts: [{ from: 'kit', path: 'bell-hooks.json', target: '/home/agent/.copilot/hooks/agentrite-bell.json' }],
  });
});

// 0165 R2 and R3: how a process finds the session it is inside

// Copilot CLI's variable was not checked, so it has none.
const SESSIONS = {
  claude: ['CLAUDE_CODE_SESSION_ID', 'a1-b2', 'a1-b2'],
  opencode: ['OPENCODE_SESSION_ID', 'ses_d930', 'ses_d930'],
  codex: ['CODEX_THREAD_ID', '0199-c', '0199-c'],
  agy: ['ANTIGRAVITY_CONVERSATION_ID', 'c0ffee', 'c0ffee'],
  junie: ['JUNIE_TMPDIR', '/tmp/junie-session-261213-020819-143b', 'session-261213-020819-143b'],
};

for (const harness of HARNESSES.filter(({ name }) => Object.hasOwn(SESSIONS, name))) {
  const [variable, value, id] = SESSIONS[harness.name];
  test(`${harness.name} finds its session in ${variable}, and none where it is unset or empty`, () => {
    assert.deepEqual(harness.session.variables, [variable]);
    assert.equal(harness.session.read({ [variable]: value }), id);
    assert.equal(harness.session.read({}), undefined);
    assert.equal(harness.session.read({ [variable]: '' }), undefined);
  });
}

test('junie gives no session for a directory whose last segment does not open with junie-session-', () => {
  for (const directory of ['/tmp/junie-261213', '/tmp/session-261213', '/tmp/junie-session-1/other', '/tmp']) {
    assert.equal(junie.session.read({ JUNIE_TMPDIR: directory }), undefined, directory);
  }
});

test('copilot has no variable of a session and finds none', () => {
  assert.deepEqual(copilot.session.variables, []);
  assert.equal(copilot.session.read({ COPILOT_SESSION_ID: 'x' }), undefined);
});

// Unit 0200, R5 to R9: the five files with a list of standards files.

const FIRST = 'docs/a.md';
const SECOND = 'docs/b.md';
const agyImport = (path) => `@[${path.split('/').at(-1)}](../${path})`;

// Each of the five files: the harness's module, the text of a file that names the paths given, and the notices it
// gives. `initOfLacking` is left out where `init` amends the file instead.
const FILES_OF_STANDARDS = [
  {
    name: 'CLAUDE.md',
    harness: claude,
    textOf: (paths) => `${paths.map((path) => `@${path}\n`).join('')}@AGENTS.md\n`,
    refreshNotice: (lacks) => claudeRefreshNotice(false, lacks.map((path) => `@${path}`), CLAUDE_READERS),
    initNotice: (lacks) => claudeInitNotice(lacks.map((path) => `@${path}`), CLAUDE_READERS),
    kitNotice: (standards) => claudeKitStandardsNotice(standards, CLAUDE_READERS),
    loadedLine: () => undefined,
  },
  {
    name: 'opencode.json',
    harness: opencode,
    textOf: (paths) => `${JSON.stringify({ instructions: paths })}\n`,
    refreshNotice: (lacks) =>
      opencodeRefreshNotice(`its instructions list does not hold ${lacks.join(' or ')}`, lacks),
    initNotice: undefined,
    kitNotice: opencodeKitStandardsNotice,
    loadedLine: (paths) => `skipped opencode.json, which loads ${paths.join(' and ')}`,
  },
  {
    name: '.codex/config.toml',
    harness: codex,
    textOf: CODEX_FILE,
    refreshNotice: (lacks) => codexRefreshNotice(`it does not name ${lacks.join(' or ')}`, lacks),
    initNotice: codexInitNotice,
    kitNotice: codexKitStandardsNotice,
    loadedLine: (paths) => `skipped .codex/config.toml, which loads ${paths.join(' and ')}`,
  },
  {
    name: '.junie/AGENTS.md',
    harness: junie,
    textOf: (paths) => paths.map((path) => `- ${path}\n`).join(''),
    refreshNotice: (lacks) => junieRefreshNotice(`it does not name ${lacks.join(' or ')}`, lacks),
    initNotice: junieInitNotice,
    kitNotice: junieKitStandardsNotice,
    loadedLine: (paths) => `skipped .junie/AGENTS.md, which loads ${paths.join(' and ')}`,
  },
  {
    name: '.agents/AGENTS.md',
    harness: agy,
    textOf: (paths) => paths.map((path) => `${agyImport(path)}\n`).join(''),
    refreshNotice: (lacks) => agyRefreshNotice(`it does not name ${lacks.join(' or ')}`, lacks),
    initNotice: agyInitNotice,
    kitNotice: agyKitStandardsNotice,
    loadedLine: (paths) => `skipped .agents/AGENTS.md, which loads ${paths.join(' and ')}`,
  },
];

for (const file of FILES_OF_STANDARDS) {
  const { instructions } = file.harness;
  const refresh = (text, standards) => instructions.refresh(found(text), standards, CLAUDE_READERS);
  const init = (text, standards) => instructions.init(found(text), standards, CLAUDE_READERS);

  test(`${file.name} that lacks one of two standards files is noticed by init and refresh`, () => {
    const text = file.textOf([PROCESS, FIRST]);
    assert.deepEqual(refresh(text, [FIRST, SECOND]), [file.refreshNotice([SECOND])]);
    if (file.initNotice === undefined) {
      const amended = init(text, [FIRST, SECOND]);
      assert.deepEqual(JSON.parse(amended.content).instructions, [PROCESS, FIRST, SECOND]);
      assert.deepEqual(amended.notices, []);
      return;
    }
    assert.deepEqual(init(text, [FIRST, SECOND]).notices, [file.initNotice([SECOND])]);
  });

  test(`${file.name} with every standards file loads them, and its skipped line names every path`, () => {
    const paths = [PROCESS, FIRST, SECOND];
    assert.deepEqual(refresh(file.textOf(paths), [FIRST, SECOND]), []);
    assert.equal(init(file.textOf(paths), [FIRST, SECOND]).line, file.loadedLine(paths));
  });

  test(`${file.name} that names the kit's standards.md lacks a standards.md at the root`, () => {
    const text = file.textOf([PROCESS, STANDARDS]);
    const notices = refresh(text, ['standards.md']);
    assert.equal(notices.length, 2, notices.join('\n'));
    assert.equal(notices[1], file.kitNotice(['standards.md']));
    assert.ok(notices[0].includes('standards.md'), notices[0]);
    assert.notEqual(notices[0], notices[1]);
    const initNotices = init(text, ['standards.md']).notices;
    assert.equal(initNotices.at(-1), file.kitNotice(['standards.md']));
    assert.equal(initNotices.length, file.initNotice === undefined ? 1 : 2);
  });

  test(`${file.name} is noticed for the kit's standards beside two of the project's own, naming both`, () => {
    const text = file.textOf([PROCESS, FIRST, SECOND, STANDARDS]);
    const notice = file.kitNotice([FIRST, SECOND]);
    assert.ok(notice.includes(`${FIRST} and ${SECOND}`), notice);
    assert.deepEqual(refresh(text, [FIRST, SECOND]), [notice]);
    assert.deepEqual(init(text, [FIRST, SECOND]).notices, [notice]);
  });

  test(`${file.name} is not noticed for the kit's standards where the list holds the kit's file`, () => {
    for (const kit of [STANDARDS, `./${STANDARDS}`]) {
      // The kit's path as it stands in the kit is in the file too, so that a `./` taken for another file is noticed.
      const text = file.textOf([...new Set([PROCESS, kit, FIRST, STANDARDS])]);
      assert.deepEqual(refresh(text, [kit, FIRST]), [], kit);
      assert.deepEqual(init(text, [kit, FIRST]).notices, [], kit);
    }
  });
}

test('a CLAUDE.md that lacks @AGENTS.md alone is noticed for that line', () => {
  const read = found(`@${PROCESS}\n@${FIRST}\n@${SECOND}\n`);
  assert.deepEqual(claude.instructions.refresh(read, [FIRST, SECOND], CLAUDE_READERS), [
    claudeRefreshNotice(false, ['@AGENTS.md'], CLAUDE_READERS),
  ]);
});

test('a .agents/AGENTS.md names a path by a link in a sentence', () => {
  const read = found(`${agyImport(PROCESS)}\n${agyImport(FIRST)}\nRead [b](../${SECOND}) and follow it.\n`);
  assert.deepEqual(agy.instructions.refresh(read, [FIRST, SECOND]), []);
});

test('a .codex/config.toml names paths that stand between escaped line breaks and escaped quotes', () => {
  for (const value of [
    `Read:\\n${PROCESS}\\n${STANDARDS}\\n`,
    `Read \\"${PROCESS}\\" and \\"${STANDARDS}\\".`,
    `Read\\t${PROCESS}\\r\\n${STANDARDS}\\f\\b${FIRST}`,
    `Read \\u0022${PROCESS}\\u0022 ${STANDARDS}`,
  ]) {
    const read = found(`developer_instructions = "${value}"\n`);
    assert.deepEqual(codex.instructions.refresh(read, [STANDARDS]), [], value);
  }
});

// Unit 0200, R7: the tail of a longer path of the list does not name the shorter one.

test('the files of Codex and Junie do not name a path by the tail of a longer path of the list', () => {
  const longer = 'node_modules/@team/standards.md';
  const shorter = 'team/standards.md';
  const listed = `- ${PROCESS}\n- ${longer}\n`;
  for (const [harness, text] of [
    [codex, `developer_instructions = """\n${listed}"""\n`],
    [junie, listed],
  ]) {
    const [notice, ...rest] = harness.instructions.refresh(found(text), [longer, shorter]);
    assert.deepEqual(rest, []);
    assert.ok(notice.includes(`does not name ${shorter}`), notice);
    const initialised = harness.instructions.init(found(text), [longer, shorter]);
    assert.ok(initialised.line.includes('does not name'), initialised.line);
  }
});
