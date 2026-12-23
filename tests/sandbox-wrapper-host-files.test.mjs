// The host's OpenCode configuration, the token files and the file of the number.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import {
  bellEnvironment,
  bellMounts,
  homeMount,
  hostVersions,
  logMounts,
  secretEnvironment,
  updateEnvironment,
  updateMounts,
  copilotToken,
  claudeToken,
  writeClaudeToken,
  writeStartSettings,
} from './wrapper-fixture.mjs';
import { parseCleanupPeriod } from '../scripts/agentrite-cleanup-period.mjs';
import { parseJsonc } from '../scripts/agentrite-json.mjs';
import {
  kitPath,
  composeCalls,
  homeLogs,
  setUp,
  statusLinePath,
  expectedRun,
  startForms,
  startRun,
} from './wrapper-project.mjs';

// Unit 0106: OpenCode is given the host's local model providers. With "modelServer": true and opencode among the
// harnesses, a start reads the host's ~/.config/opencode/opencode.json or opencode.jsonc, writes the kit's
// configuration of OpenCode with the local providers alone into the project's log directory, under a name after its
// content, and mounts it in the place of the kit's file, at /etc/opencode/opencode.json.

const OPENCODE_TARGET = '/etc/opencode/opencode.json';
const opencodeDirectory = (home) => join(home, '.config', 'opencode');
const opencodeFiles = (root) =>
  readdirSync(homeLogs(root)).filter((name) => name.startsWith('opencode-configuration-'));

// The host's OpenCode configuration as a developer writes it: comments, a trailing comma, a local provider with an
// API key, a provider of the cloud, and keys of other things.
const HOST_OPENCODE = `{
  // the local server
  "model": "ollama/qwen3:8b",
  "plugin": ["host-plugin"],
  "provider": {
    "ollama": {
      "npm": "@ai-sdk/openai-compatible",
      "apiKey": "local-secret",
      /* where it listens */
      "options": { "baseURL": "http://localhost:11434/v1", "apiKey": "{env:OLLAMA_KEY}" },
      "models": { "qwen3:8b": { "name": "Qwen 3", "limit": { "context": 32768, "output": 4096 }, "id": "q" }, },
    },
    "openai": { "options": { "baseURL": "https://api.openai.com/v1", "apiKey": "cloud-secret" } },
  },
}
`;

function writeHostOpencode(home, name, text) {
  mkdirSync(opencodeDirectory(home), { recursive: true });
  writeFileSync(join(opencodeDirectory(home), name), text);
}

// The `run` of a start of `form` that gives OpenCode its configuration `file` of the log directory in the place of
// the kit's, with the bell's `bellMounting` and `bellEnvironmentFlags` when given.
function opencodeRun(root, container, form, workdir, file, bellMounting = '', bellEnvironmentFlags = '') {
  const mounted = form === '--in-place' ? root : workdir;
  const run =
    `run --rm --name project-sandbox-run-<run> ${updateEnvironment()}${bellEnvironmentFlags}` +
    `${secretEnvironment()}--volume ${mounted}:/work ` +
    `${updateMounts(container, ['claude', 'codex'])}${bellMounting}--volume ${file}:${OPENCODE_TARGET}:ro ` +
    `${homeMount()}${logMounts(homeLogs(root))}sandbox echo hi`;
  return composeCalls(root, container, hostVersions, run);
}

// The one configuration of OpenCode the log directory of the project at `root` holds, and its content.
function onlyOpencodeFile(root) {
  const names = opencodeFiles(root);
  assert.equal(names.length, 1, names.join());
  const path = join(homeLogs(root), names[0]);
  return { name: names[0], path, content: readFileSync(path, 'utf-8') };
}

const opencodeProvidersLine = (home, name) =>
  `sandbox.sh: OpenCode is given the local provider "ollama" of ${join(opencodeDirectory(home), name)}\n`;

for (const [form, formArgs] of startForms) {
  test(`a start with ${form} gives OpenCode the host's local providers alone, in the place of the kit's file`, (
    testContext,
  ) => {
    const { base, root, container, home, run, dockerCalls } = setUp(testContext, kitPath);
    const workdir = join(base, 'elsewhere');
    mkdirSync(workdir);
    writeStartSettings(root, { modelServer: true });
    writeHostOpencode(home, 'opencode.jsonc', HOST_OPENCODE);

    const result = run(root, ...formArgs(workdir), 'echo', 'hi');

    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, opencodeProvidersLine(home, 'opencode.jsonc'));
    const file = onlyOpencodeFile(root);
    assert.ok(file.content.endsWith('\n'));
    const hash = createHash('sha256').update(file.content.slice(0, -1)).digest('hex').slice(0, 16);
    assert.equal(file.name, `opencode-configuration-${hash}.json`);
    assert.deepEqual(JSON.parse(file.content), {
      $schema: 'https://opencode.ai/config.json',
      update: 'disable',
      websearch: false,
      provider: {
        ollama: {
          npm: '@ai-sdk/openai-compatible',
          options: { baseURL: 'http://host.docker.internal:11434/v1' },
          models: { 'qwen3:8b': { name: 'Qwen 3', limit: { context: 32768, output: 4096 } } },
        },
      },
    });
    assert.doesNotMatch(file.content, /secret|OLLAMA_KEY|plugin|openai\.com|"model"/);
    assert.equal(statSync(file.path).mode & 0o777, 0o644);
    assert.deepEqual(dockerCalls(), opencodeRun(root, container, form, workdir, file.path));
    assert.ok(!dockerCalls().some((call) => call.includes(opencodeDirectory(home))), dockerCalls().join('\n'));
  });

  test(`a start with ${form} and "bell": true gives OpenCode the local providers and the bell`, (testContext) => {
    const { base, root, container, home, run, dockerCalls } = setUp(testContext, kitPath);
    const workdir = join(base, 'elsewhere');
    mkdirSync(workdir);
    writeStartSettings(root, { bell: true, modelServer: true });
    writeHostOpencode(home, 'opencode.json', JSON.stringify(parseJsonc(HOST_OPENCODE)));

    const result = run(root, ...formArgs(workdir), 'echo', 'hi');

    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, opencodeProvidersLine(home, 'opencode.json'));
    const file = onlyOpencodeFile(root);
    assert.deepEqual(
      dockerCalls(),
      opencodeRun(root, container, form, workdir, file.path, bellMounts(container), bellEnvironment()),
    );
  });

  test(`a start with ${form} and "modelServer": false reads nothing of the host's OpenCode file`, (testContext) => {
    const { base, root, container, home, run, dockerCalls } = setUp(testContext, kitPath);
    const workdir = join(base, 'elsewhere');
    mkdirSync(workdir);
    writeStartSettings(root);
    writeHostOpencode(home, 'opencode.json', 'not json');

    const result = run(root, ...formArgs(workdir), 'echo', 'hi');

    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, '');
    assert.deepEqual(dockerCalls(), startRun(root, container, form, workdir, '', ''));
    assert.deepEqual(opencodeFiles(root), []);
  });

  test(`a start with ${form} and no file of OpenCode's on the host mounts the kit's file and says so`, (
    testContext,
  ) => {
    const { base, root, container, home, run, dockerCalls } = setUp(testContext, kitPath);
    const workdir = join(base, 'elsewhere');
    mkdirSync(workdir);
    writeStartSettings(root, { modelServer: true });

    const result = run(root, ...formArgs(workdir), 'echo', 'hi');

    assert.equal(result.status, 0, result.stderr);
    assert.equal(
      result.stderr,
      `sandbox.sh: there is no opencode.json or opencode.jsonc in ${opencodeDirectory(home)}/, so OpenCode is ` +
        'given no local provider\n',
    );
    assert.deepEqual(dockerCalls(), startRun(root, container, form, workdir, '', ''));
    assert.deepEqual(opencodeFiles(root), []);
  });

  test(`a start with ${form} refuses each fault of the host's OpenCode file, asking Docker and npm nothing`, (
    testContext,
  ) => {
    const local = (models) =>
      JSON.stringify({ provider: { ollama: { options: { baseURL: 'http://localhost:11434' }, models } } });
    for (const [files, message] of [
      [
        { 'opencode.json': '{}', 'opencode.jsonc': '{}' },
        (directory) =>
          `${directory}/ holds both opencode.json and opencode.jsonc, and the sandbox reads one alone. Keep one, ` +
          'with what the other holds moved into it, and start again',
      ],
      [
        { 'opencode.jsonc': '{"provider": [1,]' },
        (directory) =>
          new RegExp(
            `^${escaped(directory)}/opencode\\.jsonc is not a JSON object once its comments and trailing commas ` +
              'are taken out: .+\\. Correct it as OpenCode reads it, and start again$',
          ),
      ],
      [
        { 'opencode.json': local(null) },
        (directory) =>
          `${directory}/opencode.json: the models of the local provider "ollama" are not a JSON object. Correct ` +
          'them, and start again',
      ],
      [
        { 'opencode.json': local({ m: 'x' }) },
        (directory) =>
          `${directory}/opencode.json: the model "m" of the local provider "ollama" is not a JSON object. ` +
          'Correct it, and start again',
      ],
    ]) {
      const { base, root, home, run, dockerCalls, npmCalls } = setUp(testContext, kitPath);
      const workdir = join(base, 'elsewhere');
      mkdirSync(workdir);
      writeStartSettings(root, { modelServer: true });
      for (const [name, text] of Object.entries(files)) writeHostOpencode(home, name, text);

      const result = run(root, ...formArgs(workdir), 'echo', 'hi');

      const expectedMessage = message(opencodeDirectory(home));
      assert.equal(result.status, 1, result.stderr);
      assert.equal(result.stdout, '');
      const printed = result.stderr.replace(/^agentrite: /, '').trimEnd();
      assert.ok(result.stderr.startsWith('agentrite: '), result.stderr);
      if (typeof expectedMessage === 'string') assert.equal(printed, expectedMessage);
      else assert.match(printed, expectedMessage);
      assert.deepEqual(dockerCalls(), []);
      assert.deepEqual(npmCalls(), []);
      assert.equal(existsSync(homeLogs(root)), false);
    }
  });

  test(`a start with ${form} refuses a host OpenCode file that cannot be read`, (testContext) => {
    const { base, root, home, run, dockerCalls, npmCalls } = setUp(testContext, kitPath);
    const workdir = join(base, 'elsewhere');
    mkdirSync(workdir);
    writeStartSettings(root, { modelServer: true });
    mkdirSync(join(opencodeDirectory(home), 'opencode.json'), { recursive: true });

    const result = run(root, ...formArgs(workdir), 'echo', 'hi');

    assert.equal(result.status, 1);
    assert.match(
      result.stderr,
      new RegExp(
        `^agentrite: cannot read ${escaped(opencodeDirectory(home))}/opencode\\.json: .+\\. Make it readable, or ` +
          'remove it, and start again\n$',
      ),
    );
    assert.deepEqual(dockerCalls(), []);
    assert.deepEqual(npmCalls(), []);
  });
}

test("a changed host OpenCode file gives a new file at the next start, with no build, and the first is left", (
  testContext,
) => {
  const { root, container, home, run, dockerCalls } = setUp(testContext, kitPath);
  writeStartSettings(root, { modelServer: true });
  writeHostOpencode(home, 'opencode.jsonc', HOST_OPENCODE);
  assert.equal(run(root, '--in-place', 'echo', 'hi').status, 0);
  const first = onlyOpencodeFile(root);
  const before = statSync(first.path).ino;
  writeHostOpencode(home, 'opencode.jsonc', HOST_OPENCODE.replace('"Qwen 3"', '"Qwen 3 again"'));

  const result = run(root, '--in-place', 'echo', 'hi');

  assert.equal(result.status, 0, result.stderr);
  const names = opencodeFiles(root);
  assert.equal(names.length, 2, names.join());
  const second = join(homeLogs(root), names.find((name) => name !== first.name));
  assert.match(readFileSync(second, 'utf-8'), /"Qwen 3 again"/);
  assert.equal(statSync(first.path).ino, before);
  assert.equal(readFileSync(first.path, 'utf-8'), first.content);
  assert.deepEqual(dockerCalls(), [
    ...opencodeRun(root, container, '--in-place', root, first.path),
    ...opencodeRun(root, container, '--in-place', root, second),
  ]);
});

// The text of `text` for a RegExp that matches it literally.
function escaped(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Unit 0092: how long Claude Code's sessions are kept. A start reads cleanupPeriodDays from the host's
// ~/.claude/settings.json, writes the number alone into the project's log directory, and mounts that file in the
// drop-in directory of Claude Code's managed settings. The file is named after the number, and no start changes or
// removes it, so that a start cannot change or remove the file that another start is about to mount.
const cleanupPeriodFile = (root, days = 365) => join(homeLogs(root), `claude-cleanup-period-${days}.json`);
const cleanupPeriodFiles = (root) =>
  readdirSync(homeLogs(root)).filter((name) => name.startsWith('claude-cleanup-period'));
const cleanupPeriodMount = (root, days = 365) =>
  `--volume ${cleanupPeriodFile(root, days)}:` +
  '/etc/claude-code/managed-settings.d/agentrite-cleanup-period.json:ro ';
const hostSettingsPath = (home) => join(home, '.claude', 'settings.json');

function writeHostSettings(home, text) {
  mkdirSync(join(home, '.claude'), { recursive: true });
  writeFileSync(hostSettingsPath(home), text);
}

// Unit 0160, R10, R11, R12, R14: the token of Copilot CLI, and the mount point of its bell file.

test('a start gives Copilot CLI its token by the name of the variable alone, never the token', (testContext) => {
  const { root, run, dockerCalls } = setUp(testContext, kitPath);

  const result = run(root, '--in-place', 'echo', 'hi');

  assert.equal(result.status, 0, result.stderr);
  const runs = dockerCalls().filter((call) => call.includes('run --rm '));
  assert.ok(runs.length > 0);
  assert.ok(runs.every((call) => call.includes('--env COPILOT_GITHUB_TOKEN ')));
  assert.ok(dockerCalls().every((call) => !call.includes(copilotToken)));
});

test('a start refuses a token file of Copilot CLI that others can read, and starts no container', (testContext) => {
  const { root, home, run, dockerCalls } = setUp(testContext, kitPath);
  chmodSync(join(home, '.config', 'agentrite', 'copilot-token'), 0o644);

  const result = run(root, '--in-place', 'echo', 'hi');

  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /copilot-token/);
  assert.ok(dockerCalls().every((call) => !call.includes(' run ')));
});

test('a start without the token file of Copilot CLI goes on, and says where the file belongs', (testContext) => {
  const { root, home, run, dockerCalls } = setUp(testContext, kitPath);
  rmSync(join(home, '.config', 'agentrite', 'copilot-token'));

  const result = run(root, '--in-place', 'echo', 'hi');

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stderr, /Copilot CLI will not be logged in: there is no token in .*copilot-token/);
  assert.ok(dockerCalls().some((call) => call.includes('run --rm ')));
  assert.ok(dockerCalls().every((call) => !call.includes('COPILOT_GITHUB_TOKEN')));
});

// Unit 0211, R1 to R3: the token of Claude Code.

const claudeTokenPath = (home) => join(home, '.config', 'agentrite', 'claude-token');

test('a start gives Claude Code its token by the name of the variable alone, never the token', (testContext) => {
  const { root, run, dockerCalls } = setUp(testContext, kitPath);

  const result = run(root, '--in-place', 'echo', 'hi');

  assert.equal(result.status, 0, result.stderr);
  const runs = dockerCalls().filter((call) => call.includes('run --rm '));
  assert.ok(runs.length > 0);
  assert.ok(runs.every((call) => call.includes('--env CLAUDE_CODE_OAUTH_TOKEN ')));
  assert.ok(dockerCalls().every((call) => !call.includes(claudeToken)));
  assert.ok(!`${result.stdout}${result.stderr}`.includes(claudeToken));
});

test('a start refuses a token file of Claude Code that others can read, and starts no container', (testContext) => {
  const { root, home, run, dockerCalls } = setUp(testContext, kitPath);
  chmodSync(claudeTokenPath(home), 0o644);

  const result = run(root, '--in-place', 'echo', 'hi');

  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /claude-token can be read by users other than you/);
  assert.ok(!result.stderr.includes(claudeToken), result.stderr);
  assert.ok(dockerCalls().every((call) => !call.includes(' run ')));
});

// Bash before 5.1 puts a here-string into a temporary file, which BASH_COMPAT=50 makes a later Bash do as well. The
// trap runs before each command of the wrapper and looks whether its input is a file that holds the token.
test('a start reads the token through no file, also with a Bash whose here-string is one', (testContext) => {
  const { base, root, runWith } = setUp(testContext, kitPath);
  const [looked, leaked, trap] = ['looked', 'leaked', 'trap.sh'].map((name) => join(base, name));
  writeFileSync(
    trap,
    `trap 'case "$BASH_COMMAND" in secret_values*) : > "${looked}" ;; esac
if [[ -f /dev/stdin && "$(< /dev/stdin)" == *${claudeToken}* ]]; then : > "${leaked}"; fi' DEBUG\n`,
  );

  const result = runWith({ env: { BASH_ENV: trap, BASH_COMPAT: '50' } }, root, '--in-place', 'echo', 'hi');

  assert.equal(result.status, 0, result.stderr);
  assert.ok(existsSync(looked), 'the trap did not see the wrapper take a secret');
  assert.ok(!existsSync(leaked), 'a command of the wrapper had the token in a file as its input');
});

for (const [what, leave] of [
  ['no token file', (home) => rmSync(claudeTokenPath(home))],
  ['a token file of white space', (home) => writeClaudeToken(home, ' \n\t\n')],
]) {
  test(`a start with ${what} of Claude Code gives no token and prints nothing of it`, (testContext) => {
    const { root, home, run, dockerCalls } = setUp(testContext, kitPath);
    leave(home);

    const result = run(root, '--in-place', 'echo', 'hi');

    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, '');
    assert.ok(dockerCalls().some((call) => call.includes('run --rm ')));
    assert.ok(dockerCalls().every((call) => !call.includes('CLAUDE_CODE_OAUTH_TOKEN')));
  });
}

test('with XDG_CONFIG_HOME set, the token of Claude Code is read under it, not ~/.config', (testContext) => {
  const { base, root, home, runWith, dockerCalls } = setUp(testContext, kitPath);
  writeStartSettings(root, { harnesses: ['claude'] });
  chmodSync(claudeTokenPath(home), 0o644);
  const config = join(base, 'config');
  mkdirSync(join(config, 'agentrite'), { recursive: true });
  writeFileSync(join(config, 'agentrite', 'claude-token'), 'the-token-under-xdg\n', { mode: 0o600 });

  const result = runWith({ env: { XDG_CONFIG_HOME: config } }, root, '--in-place', 'echo', 'hi');

  assert.equal(result.status, 0, result.stderr);
  assert.ok(dockerCalls().some((call) => call.includes('--env CLAUDE_CODE_OAUTH_TOKEN ')));
  assert.ok(dockerCalls().every((call) => !call.includes('the-token-under-xdg')));
});

const hostSettingsWithNumber = (days) => JSON.stringify({ cleanupPeriodDays: days, env: { TOKEN: 'secret' } });

for (const [form, formArgs] of startForms) {
  test(`a start with ${form} gives the sandbox the host's cleanupPeriodDays alone`, (testContext) => {
    const { base, root, container, home, run, dockerCalls } = setUp(testContext, kitPath);
    const workdir = join(base, 'elsewhere');
    mkdirSync(workdir);
    writeHostSettings(home, hostSettingsWithNumber(365));

    const result = run(root, ...formArgs(workdir), 'echo', 'hi');

    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, '');
    assert.deepEqual(dockerCalls(), startRun(root, container, form, workdir, cleanupPeriodMount(root), ''));
    assert.equal(readFileSync(cleanupPeriodFile(root), 'utf-8'), '{"cleanupPeriodDays": 365}\n');
    assert.ok(dockerCalls().every((call) => !call.includes('secret')));
  });

  test(`a start with ${form} mounts the number after the status line and the bell`, (testContext) => {
    const { base, root, container, home, run, dockerCalls } = setUp(testContext, kitPath);
    const workdir = join(base, 'elsewhere');
    mkdirSync(workdir);
    writeStartSettings(root, { bell: true });
    writeHostSettings(home, hostSettingsWithNumber(365));
    writeFileSync(statusLinePath(home), 'echo line\n');

    const result = run(root, ...formArgs(workdir), 'echo', 'hi');

    assert.equal(result.status, 0, result.stderr);
    const statusLine =
      `--volume ${statusLinePath(home)}:/etc/claude-code/statusline-command.sh:ro ` +
      `--volume ${container}/harnesses/claude/managed-settings.json:/etc/claude-code/managed-settings.json:ro `;
    const mounts = statusLine + bellMounts(container) + cleanupPeriodMount(root);
    assert.deepEqual(dockerCalls(), startRun(root, container, form, workdir, mounts, bellEnvironment()));
    assert.equal(readFileSync(cleanupPeriodFile(root), 'utf-8'), '{"cleanupPeriodDays": 365}\n');
    assert.ok(dockerCalls().every((call) => !call.includes('secret')));
  });
}

for (const [what, text] of [
  ['no settings.json', null],
  ['a settings.json without cleanupPeriodDays', '{"model": "x"}'],
]) {
  test(`a start with ${what} on the host gives the sandbox nothing for it`, (testContext) => {
    const { root, container, home, run, dockerCalls } = setUp(testContext, kitPath);
    if (text !== null) writeHostSettings(home, text);

    const result = run(root, '--in-place', 'echo', 'hi');

    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(dockerCalls(), expectedRun(root, container));
    assert.deepEqual(cleanupPeriodFiles(root), []);
  });

  test(`a start with ${what} on the host, after a start that gave a number, gives nothing`, (testContext) => {
    const { root, container, home, run, dockerCalls } = setUp(testContext, kitPath);
    writeHostSettings(home, hostSettingsWithNumber(365));
    assert.equal(run(root, '--in-place', 'echo', 'hi').status, 0);
    const before = statSync(cleanupPeriodFile(root)).ino;
    if (text === null) rmSync(hostSettingsPath(home));
    else writeHostSettings(home, text);

    const result = run(root, '--in-place', 'echo', 'hi');

    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(dockerCalls(), [
      ...startRun(root, container, '--in-place', root, cleanupPeriodMount(root), ''),
      ...expectedRun(root, container),
    ]);
    // The file of the earlier start is left as it was, since a run about to begin may yet mount it.
    assert.deepEqual(cleanupPeriodFiles(root), ['claude-cleanup-period-365.json']);
    assert.equal(statSync(cleanupPeriodFile(root)).ino, before);
    assert.equal(readFileSync(cleanupPeriodFile(root), 'utf-8'), '{"cleanupPeriodDays": 365}\n');
  });
}

for (const [form, formArgs] of startForms) {
  test(`a start with ${form} and a cleanupPeriodDays at fault is refused with the reader's message`, (testContext) => {
    for (const text of [
      'not json',
      '[]',
      '{"cleanupPeriodDays": 0}',
      '{"cleanupPeriodDays": 1.5}',
      '{"cleanupPeriodDays": -1}',
      '{"cleanupPeriodDays": "365"}',
    ]) {
      const { base, root, home, run, dockerCalls, npmCalls } = setUp(testContext, kitPath);
      const workdir = join(base, 'elsewhere');
      mkdirSync(workdir);
      writeHostSettings(home, text);
      const message = (() => {
        try {
          parseCleanupPeriod(text, hostSettingsPath(home));
        } catch (error) {
          return error.message;
        }
        throw new Error(`${text} was not refused by the reader`);
      })();

      const result = run(root, ...formArgs(workdir), 'echo', 'hi');

      assert.equal(result.status, 1, text);
      assert.equal(result.stdout, '', text);
      assert.equal(result.stderr, `agentrite: ${message}\n`, text);
      assert.deepEqual(dockerCalls(), [], text);
      assert.deepEqual(npmCalls(), [], text);
      assert.equal(existsSync(homeLogs(root)), false, text);
    }
  });
}

// Review S1: a start between another start's write and its mount neither changes nor removes the file that start
// mounts, whatever number it has, or none.
test('later starts with another number and with none leave the file of an earlier start as it was', (testContext) => {
  const { root, container, home, run, dockerCalls } = setUp(testContext, kitPath);
  writeHostSettings(home, hostSettingsWithNumber(365));
  assert.equal(run(root, '--in-place', 'echo', 'hi').status, 0);
  const before = statSync(cleanupPeriodFile(root, 365)).ino;
  writeHostSettings(home, hostSettingsWithNumber(90));
  assert.equal(run(root, '--in-place', 'echo', 'hi').status, 0);
  rmSync(hostSettingsPath(home));

  const result = run(root, '--in-place', 'echo', 'hi');

  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(dockerCalls(), [
    ...startRun(root, container, '--in-place', root, cleanupPeriodMount(root, 365), ''),
    ...startRun(root, container, '--in-place', root, cleanupPeriodMount(root, 90), ''),
    ...expectedRun(root, container),
  ]);
  assert.equal(statSync(cleanupPeriodFile(root, 365)).ino, before);
  assert.equal(readFileSync(cleanupPeriodFile(root, 365), 'utf-8'), '{"cleanupPeriodDays": 365}\n');
  assert.equal(readFileSync(cleanupPeriodFile(root, 90), 'utf-8'), '{"cleanupPeriodDays": 90}\n');
});

test('a start whose number has its file already leaves that file as it is', (testContext) => {
  const { root, container, home, run, dockerCalls } = setUp(testContext, kitPath);
  writeHostSettings(home, hostSettingsWithNumber(365));
  assert.equal(run(root, '--in-place', 'echo', 'hi').status, 0);
  const before = statSync(cleanupPeriodFile(root)).ino;

  const result = run(root, '--in-place', 'echo', 'hi');

  assert.equal(result.status, 0, result.stderr);
  const once = startRun(root, container, '--in-place', root, cleanupPeriodMount(root), '');
  assert.deepEqual(dockerCalls(), [...once, ...once]);
  assert.equal(statSync(cleanupPeriodFile(root)).ino, before);
  assert.deepEqual(cleanupPeriodFiles(root), ['claude-cleanup-period-365.json']);
});

test('the file of the number can be read by every user, which the agent of the sandbox is', (testContext) => {
  const { root, home, run } = setUp(testContext, kitPath);
  writeHostSettings(home, hostSettingsWithNumber(365));

  const result = run(root, '--in-place', 'echo', 'hi');

  assert.equal(result.status, 0, result.stderr);
  assert.equal(statSync(cleanupPeriodFile(root)).mode & 0o777, 0o644);
  assert.deepEqual(readdirSync(homeLogs(root)).sort(), [
    '.claude',
    '.codex',
    '.copilot',
    '.junie',
    '.local',
    'claude-cleanup-period-365.json',
  ]);
});
