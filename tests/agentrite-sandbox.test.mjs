import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { HARNESS_NAMES, HARNESSES, harnessNamed } from '../scripts/agentrite-harness.mjs';
import { configDirectory, linesText, logsReader, readPrivate, startLines } from '../scripts/agentrite-sandbox.mjs';
import { temporaryDirectory } from './temporary-directory.mjs';

const script = join(import.meta.dirname, '..', 'scripts', 'agentrite-sandbox.mjs');

// The helper reads the developer's configuration directory from $XDG_CONFIG_HOME, so that no test depends on the
// token of whoever runs the suite: it is a directory that holds nothing.
process.env.XDG_CONFIG_HOME = join(import.meta.dirname, 'no-such-configuration-directory');

const USAGE =
  'usage: node agentrite-sandbox.mjs start <project root> <home> <log directory> | version <harness> | ' +
  'latest <harness> | refusal <harness> project|host <version>\n';

// A project's log directory that holds nothing.
const LOGS = join(import.meta.dirname, 'no-such-log-directory');

function helper(args, input = '') {
  return spawnSync(process.execPath, [script, ...args], { encoding: 'utf-8', input });
}

// Every list of names of `names`, the empty one among them, each in the order of `names`.
function allSubsets(names) {
  if (names.length === 0) return [[]];
  const rest = allSubsets(names.slice(1));
  return [...rest.map((subset) => [names[0], ...subset]), ...rest];
}

// Every list of one or more names of `names`, each in the order of `names`.
function subsets(names) {
  return allSubsets(names).filter((subset) => subset.length > 0);
}

test('the subsets of the harnesses are every list of one or more of them, each once', () => {
  assert.deepEqual(subsets(['a', 'b']), [['a', 'b'], ['a'], ['b']]);
  assert.deepEqual(subsets(['a', 'b', 'c']).length, 7);
  assert.deepEqual(subsets(HARNESS_NAMES).length, 2 ** HARNESS_NAMES.length - 1);
  for (const name of HARNESS_NAMES) assert.ok(subsets(HARNESS_NAMES).some((subset) => subset.join() === name), name);
});

// A project whose agentrite.json holds `bell`, `modelServer` and `harnesses`, and a home that holds what `homeFiles`
// maps a path relative to it to.
function setUp(testContext, { bell, modelServer = false, harnesses, homeFiles = {} }) {
  const base = temporaryDirectory(testContext, 'agentrite-sandbox-');
  const root = join(base, 'project');
  const home = join(base, 'home');
  mkdirSync(root);
  mkdirSync(home);
  writeFileSync(join(root, 'agentrite.json'), JSON.stringify({ bell, modelServer, harnesses }));
  for (const [path, content] of Object.entries(homeFiles)) {
    mkdirSync(join(home, path, '..'), { recursive: true });
    writeFileSync(join(home, path), content);
  }
  return { root, home };
}

// The line of a mount, with a path of the kit relative to the kit's container/.
function mountLine(name, { from, path, target }) {
  return ['mount', from, from === 'kit' ? `harnesses/${name}/${path}` : path, target].join('\t');
}

// The address of the list or manifest of an install of `installer` or `latest`, the latter for the host's architecture.
const listedUrl = (install) => (install.from === 'latest' ? install.latest.url(process.arch) : install.latest.url);

// What the start of a project with `modelServer` tells a harness's host member besides the home, with the reader
// of the kit's own files of the harness named `name`.
function startOf(name, modelServer, home) {
  const directory = join(import.meta.dirname, '..', 'container', 'harnesses', name);
  return {
    modelServer,
    readKit: (path) => ({ found: true, text: readFileSync(join(directory, path), 'utf-8') }),
    config: configDirectory(home, process.env.XDG_CONFIG_HOME),
    readPrivate,
    inLogs: () => false,
  };
}

// What a harness is given when the helper asks nothing of the host, which is what it does for an empty home.
const NOTHING = () => ({ environment: [], mounts: [], files: [], secrets: [], notes: [] });

// What a harness is given of a home that holds none of the files it reads, as its own module gives it.
const EMPTY_HOME = (name) =>
  HARNESSES.find((harness) => harness.name === name).sandbox.host(
    '/home',
    () => ({ found: false }),
    startOf(name, false, '/home'),
  );

// Unit 0181: the lines of what a harness shares with a variant.
function sharedLines({ sandbox }) {
  const { logins, settings, databaseLogins, loginState } = sandbox.shared;
  return [
    ...logins.map((path) => `shared\tlogin\t${path}`),
    ...settings.map((path) => `shared\tsettings\t${path}`),
    ...databaseLogins.map(({ path, tables }) => `shared\tdatabase-login\t${path}\t${tables.join()}`),
    ...loginState.map(({ login, path, keys }) => `shared\tlogin-state\t${login}\t${path}\t${keys.join()}`),
  ];
}

// What the helper prints for the harnesses named `names`, built from the list, with what each is given of a home
// that is `given` of its name, and with `modelServer`. A mount of a harness's updates whose target a file it is given
// has is left out, for the file.
function expected(names, bell, given = NOTHING, modelServer = false) {
  const harnesses = HARNESSES.filter((harness) => names.includes(harness.name));
  const lines = [`bell\t${bell}`, `modelServer\t${modelServer}`];
  for (const { name, title, start, sandbox } of harnesses) {
    const { install } = sandbox;
    const how =
      install.from === 'npm'
        ? ['npm', install.package]
        : [install.from, install.shape, listedUrl(install)];
    lines.push(['harness', name, title, start.command, sandbox.versionArgument, ...how].join('\t'));
  }
  for (const { sandbox } of harnesses) lines.push(...sandbox.logDirectories.map((path) => `directory\t${path}`));
  lines.push('directory\t.local/state/agentrite/.session-trace');
  lines.push(...harnesses.flatMap(sharedLines));
  for (const { sandbox } of harnesses) {
    lines.push(...sandbox.hosts.map(({ host, reason }) => `allow\t${host}\t${reason}`));
  }
  const hosts = harnesses.map(({ name }) => ({ name, ...given(name) }));
  const fileTargets = (name) => hosts.find((host) => host.name === name).files.map(({ target }) => target);
  const updates = harnesses.map(({ name, sandbox }) => ({
    name,
    ...sandbox.updates,
    mounts: sandbox.updates.mounts.filter(({ target }) => !fileTargets(name).includes(target)),
  }));
  const groups = [
    ...updates,
    ...hosts,
    ...(bell ? harnesses.map(({ name, sandbox }) => ({ name, ...sandbox.bell })) : []),
  ];
  for (const group of groups) lines.push(...group.environment.map((entry) => `env\t${entry}`));
  for (const [index, group] of groups.entries()) {
    if (bell && index === 2 * harnesses.length) {
      lines.push('mount\tkit\tbell/ring-bell.sh\t/etc/agentrite/bell/ring-bell.sh');
    }
    lines.push(...group.mounts.map((mount) => mountLine(group.name, mount)));
  }
  for (const group of groups) {
    lines.push(...(group.files ?? []).map(({ name, content, target }) => ['file', name, content, target].join('\t')));
  }
  for (const group of hosts) lines.push(...group.secrets.map(({ name, value }) => `secret\t${name}\t${value}`));
  for (const group of hosts) lines.push(...group.notes.map((note) => `note\t${note}`));
  return `${lines.join('\n')}\n`;
}

// 0097 R1, R10, R14, R18

for (const names of subsets(HARNESS_NAMES)) {
  for (const bell of [true, false]) {
    test(`start prints what the sandbox needs of ${names.join(' and ')}, with "bell": ${bell}`, (testContext) => {
      const { root, home } = setUp(testContext, { bell, harnesses: names });
      const result = helper(['start', root, home, LOGS]);
      assert.equal(result.stderr, '');
      assert.equal(result.status, 0);
      assert.equal(result.stdout, expected(names, bell, EMPTY_HOME));
    });
  }

  test(`start of ${names.join(' and ')} named in another order, and twice, keeps the order of the list`, (context) => {
    const { root, home } = setUp(context, { bell: true, harnesses: [...names].reverse().concat(names) });
    const result = helper(['start', root, home, LOGS]);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, expected(names, true, EMPTY_HOME));
  });
}

// Unit 0181, R2, R3, R9: written out for two harnesses, in the kit's order of them, whatever order the project names
// them in, and none for a harness the project does not name.
test('start prints a line shared for each path of what the harnesses of the project share with a variant', (
  testContext,
) => {
  const { root, home } = setUp(testContext, { bell: false, harnesses: ['codex', 'opencode'] });
  const result = helper(['start', root, home, LOGS]);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(
    result.stdout.split('\n').filter((line) => line.startsWith('shared\t')),
    [
      'shared\tsettings\t.config/opencode',
      'shared\tsettings\t.local/state/opencode/model.json',
      'shared\tdatabase-login\t.local/share/opencode/opencode.db\tcredential,account,account_state,control_account',
      'shared\tlogin\t.codex/auth.json',
      'shared\tsettings\t.codex/config.toml',
      'shared\tsettings\t.codex/skills',
    ],
  );
});

// 0104 R4, R7
for (const modelServer of [true, false]) {
  test(`start prints "modelServer\\t${modelServer}" on the line after bell`, (testContext) => {
    const { root, home } = setUp(testContext, { bell: true, modelServer, harnesses: ['claude'] });
    const result = helper(['start', root, home, LOGS]);
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(result.stdout.split('\n').slice(0, 2), ['bell\ttrue', `modelServer\t${modelServer}`]);
    assert.equal(result.stdout, expected(['claude'], true, undefined, modelServer));
  });
}

test('start gives a harness what its host member reads of the home', (testContext) => {
  const homeFiles = {
    '.claude/statusline-command.sh': 'echo status\n',
    '.claude/settings.json': '{"cleanupPeriodDays": 9}',
  };
  const { root, home } = setUp(testContext, { bell: true, harnesses: HARNESS_NAMES, homeFiles });
  const read = (path) => ({ found: true, text: homeFiles[path] ?? '' });
  const given = (name) => {
    const harness = HARNESSES.find((entry) => entry.name === name);
    const reader = (path) => (path in homeFiles ? read(path) : { found: false });
    return harness.sandbox.host(home, reader, startOf(name, false, home));
  };
  const result = helper(['start', root, home, LOGS]);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, expected(HARNESS_NAMES, true, given));
  assert.match(result.stdout, /^mount\thost\t.*\/\.claude\/statusline-command\.sh\t/m);
  assert.match(result.stdout, /^file\tclaude-cleanup-period-9\.json\t\{"cleanupPeriodDays": 9\}\t/m);
});

test('start with an empty home asks no harness of the host', (testContext) => {
  const homeFiles = {
    '.claude/statusline-command.sh': 'echo status\n',
    '.claude/settings.json': '{"cleanupPeriodDays": 9}',
  };
  const { root } = setUp(testContext, { bell: false, harnesses: HARNESS_NAMES, homeFiles });
  const result = helper(['start', root, '', LOGS]);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, expected(HARNESS_NAMES, false));
});

test("start refuses with the reader's message, on standard error alone, and exits 1", (testContext) => {
  for (const [text, message] of [
    ['{"harnesses": ["claude"]}', 'agentrite.json: bell is missing. It must hold true or false'],
    ['{"bell": true, "harnesses": ["claude"]}', 'agentrite.json: modelServer is missing. It must hold true or false'],
    [
      '{"bell": true, "modelServer": false}',
      'agentrite.json: harnesses is missing. ' +
        'It must hold a list of one or more of "claude", "opencode", "codex", "junie", "agy" and "copilot"',
    ],
    [
      '{"bell": true, "modelServer": false, "harnesses": ["nothing"]}',
      'agentrite.json: harnesses is ["nothing"]. It must hold a list',
    ],
  ]) {
    const { root, home } = setUp(testContext, { bell: true, harnesses: ['claude'] });
    writeFileSync(join(root, 'agentrite.json'), text);
    const result = helper(['start', root, home, LOGS]);
    assert.equal(result.status, 1, text);
    assert.equal(result.stdout, '', text);
    assert.ok(result.stderr.startsWith(`agentrite: ${message}`), result.stderr);
  }
});

test("start refuses a home whose Claude Code settings are at fault, with the reader's message", (testContext) => {
  const homeFiles = { '.claude/settings.json': '{"cleanupPeriodDays": 0}' };
  const { root, home } = setUp(testContext, { bell: false, harnesses: HARNESS_NAMES, homeFiles });
  const result = helper(['start', root, home, LOGS]);
  assert.equal(result.status, 1);
  assert.equal(result.stdout, '');
  assert.equal(
    result.stderr,
    `agentrite: ${join(home, '.claude', 'settings.json')}: cleanupPeriodDays is 0. It must be a whole number of 1 ` +
      'or more. Correct the file, or remove the key cleanupPeriodDays from it\n',
  );
});

// 0106 R1, R7, R8, R9, R10, R11, R16: what a start gives OpenCode of the host's OpenCode configuration

const LOCAL_PROVIDER = JSON.stringify({
  model: 'ollama/qwen3:8b',
  provider: { ollama: { apiKey: 'secret', options: { baseURL: 'http://localhost:11434/v1' } } },
});

// The lines of `stdout` of the kind `kind`, each without the kind.
function linesOf(stdout, kind) {
  return stdout
    .split('\n')
    .filter((line) => line.startsWith(`${kind}\t`))
    .map((line) => line.slice(kind.length + 1));
}

test("start gives OpenCode the kit's configuration with the host's local providers, in the place of the kit's mount", (
  testContext,
) => {
  const homeFiles = { '.config/opencode/opencode.json': LOCAL_PROVIDER };
  const { root, home } = setUp(testContext, { bell: true, modelServer: true, harnesses: HARNESS_NAMES, homeFiles });
  const result = helper(['start', root, home, LOGS]);
  assert.equal(result.stderr, '');
  assert.equal(result.status, 0);
  const given = (name) => {
    const harness = HARNESSES.find((entry) => entry.name === name);
    const reader = (path) => (path in homeFiles ? { found: true, text: homeFiles[path] } : { found: false });
    return harness.sandbox.host(home, reader, startOf(name, true, home));
  };
  assert.equal(result.stdout, expected(HARNESS_NAMES, true, given, true));
  const files = linesOf(result.stdout, 'file').map((line) => line.split('\t'));
  const configuration = files.find(([, , target]) => target === '/etc/opencode/opencode.json');
  assert.ok(configuration, result.stdout);
  assert.match(configuration[0], /^opencode-configuration-[0-9a-f]{16}\.json$/);
  assert.deepEqual(JSON.parse(configuration[1]), {
    $schema: 'https://opencode.ai/config.json',
    update: 'disable',
    websearch: false,
    provider: { ollama: { options: { baseURL: 'http://host.docker.internal:11434/v1' } } },
  });
  assert.ok(!linesOf(result.stdout, 'mount').some((line) => line.includes('harnesses/opencode/opencode.json')));
  assert.ok(linesOf(result.stdout, 'env').includes('OPENCODE_CONFIG=/etc/opencode/opencode.json'));
  assert.deepEqual(linesOf(result.stdout, 'note'), [
    `OpenCode is given the local provider "ollama" of ${home}/.config/opencode/opencode.json`,
    ...EMPTY_HOME('junie').notes,
    ...EMPTY_HOME('agy').notes,
    ...EMPTY_HOME('copilot').notes,
  ]);
  assert.doesNotMatch(result.stdout, /secret|qwen3/);
});

for (const [modelServer, harnesses] of [
  [false, HARNESS_NAMES],
  [true, ['claude', 'codex']],
]) {
  const named = harnesses.join(' and ');
  test(`start with "modelServer": ${modelServer} and ${named} reads nothing of a host file that is not JSON`, (
    testContext,
  ) => {
    const homeFiles = { '.config/opencode/opencode.json': 'not json' };
    const { root, home } = setUp(testContext, { bell: false, modelServer, harnesses, homeFiles });
    const result = helper(['start', root, home, LOGS]);
    assert.equal(result.stderr, '');
    assert.equal(result.status, 0);
    assert.equal(result.stdout, expected(harnesses, false, EMPTY_HOME, modelServer));
  });
}

for (const [homeFiles, note] of [
  [
    {},
    (home) =>
      `there is no opencode.json or opencode.jsonc in ${home}/.config/opencode/, so OpenCode is given no local ` +
      'provider',
  ],
  [
    {
      '.config/opencode/opencode.jsonc':
        '{\n  // far\n  "provider": {"a": {"options": {"baseURL": "http://localhost:1"}}},\n}',
    },
    (home) =>
      `${home}/.config/opencode/opencode.jsonc holds no local provider on port 11434, so OpenCode is given none`,
  ],
]) {
  test(`start with ${Object.keys(homeFiles).join() || 'no file'} gives OpenCode the kit's mount and the line`, (
    testContext,
  ) => {
    const { root, home } = setUp(testContext, { bell: false, modelServer: true, harnesses: ['opencode'], homeFiles });
    const result = helper(['start', root, home, LOGS]);
    assert.equal(result.stderr, '');
    assert.equal(result.status, 0);
    assert.deepEqual(linesOf(result.stdout, 'mount'), [
      'kit\tharnesses/opencode/opencode.json\t/etc/opencode/opencode.json',
    ]);
    assert.deepEqual(linesOf(result.stdout, 'file'), []);
    assert.deepEqual(linesOf(result.stdout, 'note'), [note(home)]);
  });
}

test("start refuses each fault of the host's OpenCode configuration, on standard error alone, and exits 1", (
  testContext,
) => {
  const local = (models) =>
    JSON.stringify({ provider: { ollama: { options: { baseURL: 'http://localhost:11434' }, models } } });
  for (const [homeFiles, message] of [
    [
      { '.config/opencode/opencode.json': '{}', '.config/opencode/opencode.jsonc': '{}' },
      (directory) =>
        `${directory}/ holds both opencode.json and opencode.jsonc, and the sandbox reads one alone. Keep one, ` +
        'with what the other holds moved into it, and start again',
    ],
    [
      { '.config/opencode/opencode.json': 'null' },
      (directory) =>
        `${directory}/opencode.json is not a JSON object once its comments and trailing commas are taken out: it ` +
        'holds null. Correct it as OpenCode reads it, and start again',
    ],
    [
      { '.config/opencode/opencode.json': local('x') },
      (directory) =>
        `${directory}/opencode.json: the models of the local provider "ollama" are not a JSON object. Correct ` +
        'them, and start again',
    ],
    [
      { '.config/opencode/opencode.json': local({ m: [] }) },
      (directory) =>
        `${directory}/opencode.json: the model "m" of the local provider "ollama" is not a JSON object. Correct ` +
        'it, and start again',
    ],
  ]) {
    const { root, home } = setUp(testContext, { bell: false, modelServer: true, harnesses: HARNESS_NAMES, homeFiles });
    const result = helper(['start', root, home, LOGS]);
    assert.equal(result.status, 1, result.stdout);
    assert.equal(result.stdout, '');
    assert.equal(result.stderr, `agentrite: ${message(join(home, '.config', 'opencode'))}\n`);
  }
});

test('start refuses a host OpenCode configuration that cannot be read', (testContext) => {
  const { root, home } = setUp(testContext, { bell: false, modelServer: true, harnesses: ['opencode'] });
  mkdirSync(join(home, '.config', 'opencode', 'opencode.json'), { recursive: true });
  const result = helper(['start', root, home, LOGS]);
  assert.equal(result.status, 1);
  assert.equal(result.stdout, '');
  assert.match(
    result.stderr,
    /^agentrite: cannot read .*\/\.config\/opencode\/opencode\.json: .*\. Make it readable, or remove it, and start/,
  );
});

test('start with an empty home and "modelServer": true asks no harness of the host', (testContext) => {
  const homeFiles = { '.config/opencode/opencode.json': 'not json' };
  const { root } = setUp(testContext, { bell: false, modelServer: true, harnesses: HARNESS_NAMES, homeFiles });
  const result = helper(['start', root, '', LOGS]);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, expected(HARNESS_NAMES, false, undefined, true));
});

test('start refuses a field that would hold a tab or a line break', (testContext) => {
  const base = temporaryDirectory(testContext, 'agentrite-sandbox-');
  const root = join(base, 'project');
  const home = join(base, 'home\twith a tab');
  mkdirSync(root);
  mkdirSync(join(home, '.claude'), { recursive: true });
  const settings = { bell: false, modelServer: false, harnesses: HARNESS_NAMES };
  writeFileSync(join(root, 'agentrite.json'), JSON.stringify(settings));
  writeFileSync(join(home, '.claude', 'statusline-command.sh'), 'echo status\n');
  const result = helper(['start', root, home, LOGS]);
  assert.equal(result.status, 1);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, /^agentrite: .*holds a tab or a line break/);
});

for (const harness of HARNESSES) {
  test(`version prints what ${harness.name}'s readVersion reads of its input, or nothing`, () => {
    for (const printed of ['1.2.3\n', '1.2.3 (something)\n', '']) {
      const result = helper(['version', harness.name], printed);
      assert.equal(result.status, 0, result.stderr);
      const version = harness.sandbox.readVersion(printed);
      assert.equal(result.stdout, version === undefined ? '' : `${version}\n`);
    }
  });
}

test('refusal prints the refusal of OpenCode for a version below 2 from each origin, and exits 0', () => {
  const origins = { project: 'sandbox/compose.project.yml', host: "the host's opencode" };
  for (const [origin, named] of Object.entries(origins)) {
    const result = helper(['refusal', 'opencode', origin, '1.19.6']);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, `${harnessNamed('opencode').sandbox.versionRefusal('1.19.6', named)}\n`);
    assert.match(result.stdout, new RegExp(`1\\.19\\.6 of OpenCode, from ${named}`));
  }
});

test('refusal prints nothing for a version the harness holds, and for a harness that refuses none', () => {
  const held = [
    ['opencode', 'host', '2.4.2'],
    ['opencode', 'project', '0.0.0-dev-202611270456'],
    ['claude', 'host', '0.0.1'],
  ];
  for (const args of held) {
    const result = helper(['refusal', ...args]);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, '', args.join(' '));
  }
});

test('with arguments it does not take, it prints its usage and exits 2', () => {
  for (const args of [[], ['start'], ['start', '/x'], ['start', '/x', '/y'],
    ['start', '/x', '/y', 'z', 'w'], ['version'], ['version', 'nothing'],
    ['version', 'claude', 'more'], ['latest'], ['latest', 'nothing'], ['latest', 'claude', 'more'], ['other'],
    ['refusal'], ['refusal', 'opencode'], ['refusal', 'opencode', 'host'], ['refusal', 'nothing', 'host', '1.0.0'],
    ['refusal', 'opencode', 'nowhere', '1.0.0'], ['refusal', 'opencode', 'host', '']]) {
    const result = helper(args);
    assert.equal(result.status, 2, args.join(' '));
    assert.equal(result.stdout, '');
    assert.equal(result.stderr, USAGE);
  }
});

test('imported, the module prints nothing', () => {
  const importing = `await import(${JSON.stringify(script)});`;
  const result = spawnSync(process.execPath, ['--input-type=module', '--eval', importing], { encoding: 'utf-8' });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout + result.stderr, '');
});

// 0129 R2: a harness the image installs with its vendor's installer, beside one of npm

const FAKE_LATEST = { url: 'https://example.test/builds', read: (text) => text.match(/^build (\d+\.\d+)$/m)?.[1] };
const FAKE_INSTALLER = {
  name: 'fake',
  title: 'Fake',
  start: { command: 'fake' },
  sandbox: {
    install: { from: 'installer', shape: '^[0-9]+\\.[0-9]+$', latest: FAKE_LATEST },
    versionArgument: 'FAKE_VERSION',
    logDirectories: [],
    shared: { logins: [], settings: [], databaseLogins: [], loginState: [] },
    hosts: [],
    updates: { environment: [], mounts: [] },
    bell: { environment: [], mounts: [] },
  },
};
const FAKE_GIVEN = { environment: [], mounts: [], files: [], secrets: [], notes: [] };

test('the line of a harness of an installer holds its shape and the address of its list', () => {
  const lines = startLines(false, false, [FAKE_INSTALLER], () => FAKE_GIVEN);
  assert.deepEqual(lines[2], ['harness', 'fake', 'Fake', 'fake', 'FAKE_VERSION', 'installer', '^[0-9]+\\.[0-9]+$',
    'https://example.test/builds']);
});

for (const harness of HARNESSES.filter(({ sandbox }) => sandbox.install.from === 'installer')) {
  test(`latest prints what ${harness.name}'s reader finds in its input, or nothing`, () => {
    for (const text of ['', 'nothing here\n', '{"build": "x"}\n']) {
      const result = helper(['latest', harness.name], text);
      assert.equal(result.status, 0, result.stderr);
      const latest = harness.sandbox.install.latest.read(text);
      assert.equal(result.stdout, latest === undefined ? '' : `${latest}\n`);
    }
  });
}

for (const harness of HARNESSES.filter(({ sandbox }) => sandbox.install.from === 'npm')) {
  test(`latest prints nothing for ${harness.name}, which is installed from npm`, () => {
    const result = helper(['latest', harness.name], '1.2.3\n');
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, '');
  });
}

test('the reader of a fake list finds the build in its text and none in another', () => {
  assert.equal(FAKE_LATEST.read('x\nbuild 12.3\n'), '12.3');
  assert.equal(FAKE_LATEST.read('nothing'), undefined);
});

// 0129 R12: a secret of the host

test('a secret a harness is given is printed as a line of its own, after the files and before the notes', () => {
  const given = { ...FAKE_GIVEN, secrets: [{ name: 'FAKE_KEY', value: 'a token' }], notes: ['a note'] };
  const lines = startLines(false, false, [FAKE_INSTALLER], () => given);
  assert.deepEqual(lines.slice(-2), [['secret', 'FAKE_KEY', 'a token'], ['note', 'a note']]);
  assert.equal(linesText([['secret', 'FAKE_KEY', 'a token']]), 'secret\tFAKE_KEY\ta token\n');
});

for (const value of ['zqx\twvy', 'zqx\nwvy', 'zqx\rwvy', '']) {
  test(`a secret whose value is ${JSON.stringify(value)} is refused, without the value in the message`, () => {
    const refused = () => linesText([['secret', 'FAKE_KEY', value]]);
    assert.throws(refused, (error) => {
      assert.match(error.message, /FAKE_KEY/);
      for (const part of value.split(/[\t\n\r]/).filter((word) => word !== '')) {
        assert.ok(!error.message.includes(part), error.message);
      }
      return true;
    });
  });
}

test('the configuration directory is $XDG_CONFIG_HOME when set and not empty, and <home>/.config otherwise', () => {
  assert.equal(configDirectory('/home/me', '/etc/me'), '/etc/me');
  assert.equal(configDirectory('/home/me', undefined), '/home/me/.config');
  assert.equal(configDirectory('/home/me', ''), '/home/me/.config');
});

test('a private file is read with whether its group or others can read it, and its absence or fault is said', (
  testContext,
) => {
  const directory = temporaryDirectory(testContext, 'agentrite-private-');
  const file = join(directory, 'token');
  writeFileSync(file, ' text \n');
  for (const [mode, shared] of [[0o600, false], [0o400, false], [0o640, true], [0o604, true], [0o644, true]]) {
    chmodSync(file, mode);
    assert.deepEqual(readPrivate(file), { found: true, text: ' text \n', shared }, mode.toString(8));
  }
  assert.deepEqual(readPrivate(join(directory, 'missing')), { found: false });
  const faulty = readPrivate(directory);
  assert.equal(faulty.found, true);
  assert.match(faulty.error, /EISDIR/);
});

// 0130 R8: a harness whose vendor publishes only its latest release

const FAKE_MANIFEST = {
  url: (architecture) =>
    ({ x64: 'https://example.test/x64.json', arm64: 'https://example.test/arm64.json' })[architecture],
  read: (text) => text.match(/"version":"(\d+\.\d+\.\d+)"/)?.[1],
};
const FAKE_LATEST_ONLY = {
  ...FAKE_INSTALLER,
  name: 'latest-only',
  title: 'Latest Only',
  sandbox: {
    ...FAKE_INSTALLER.sandbox,
    install: { from: 'latest', shape: '^[0-9]+\\.[0-9]+\\.[0-9]+$', latest: FAKE_MANIFEST },
  },
};

test('the line of a harness of the latest release holds its shape and the manifest of the architecture', () => {
  for (const [architecture, url] of [
    ['x64', 'https://example.test/x64.json'],
    ['arm64', 'https://example.test/arm64.json'],
  ]) {
    const lines = startLines(false, false, [FAKE_LATEST_ONLY], () => FAKE_GIVEN, architecture);
    assert.deepEqual(lines[2], [
      'harness', 'latest-only', 'Latest Only', 'fake', 'FAKE_VERSION', 'latest', '^[0-9]+\\.[0-9]+\\.[0-9]+$', url,
    ]);
  }
});

test('a harness of the latest release with no manifest for the architecture refuses the start', () => {
  assert.throws(() => startLines(false, false, [FAKE_LATEST_ONLY], () => FAKE_GIVEN, 'ia32'), {
    message:
      'Latest Only publishes no release for the architecture ia32, so the sandbox cannot hold it',
  });
});

test('the reader of a fake manifest finds its version and none in another text', () => {
  assert.equal(FAKE_MANIFEST.read('{"version":"1.5.23"}'), '1.5.23');
  assert.equal(FAKE_MANIFEST.read('nothing'), undefined);
});

// 0130 R20: whether a file is in the project's log directory, with no link followed

test('inLogs finds a regular file, and no missing file, directory or link', (testContext) => {
  const base = temporaryDirectory(testContext, 'agentrite-logs-');
  const logs = join(base, 'logs');
  const elsewhere = join(base, 'elsewhere');
  mkdirSync(join(logs, '.gemini', 'directory'), { recursive: true });
  mkdirSync(elsewhere);
  writeFileSync(join(logs, '.gemini', 'token'), 'x');
  writeFileSync(join(elsewhere, 'token'), 'x');
  symlinkSync(join(logs, '.gemini', 'token'), join(logs, '.gemini', 'link'));
  symlinkSync(elsewhere, join(logs, 'linked'));
  const inLogs = logsReader(logs);
  assert.equal(inLogs('.gemini/token'), true);
  assert.equal(inLogs('.gemini/missing'), false);
  assert.equal(inLogs('.gemini/directory'), false);
  assert.equal(inLogs('.gemini/link'), false);
  assert.equal(inLogs('linked/token'), false);
  assert.equal(logsReader(join(base, 'no-logs'))('.gemini/token'), false);
});
