import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, cpSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { HARNESS_NAMES, HARNESSES } from '../scripts/agentrite-harness.mjs';
import { opencode } from '../scripts/harnesses/opencode.mjs';
import { listEntries } from './compose-entries.mjs';
import { skipReason } from './skip-reason.mjs';
import { temporaryDirectory } from './temporary-directory.mjs';
import { UTIL_LINUX_SCRIPT } from './terminal-skip.mjs';

const ringBell = fileURLToPath(new URL('../container/bell/ring-bell.sh', import.meta.url));

const BEL = '\x07';

// True when `command` is on the PATH and runs with `args`.
function runs(command, args) {
  return spawnSync(command, args, { stdio: 'ignore' }).status === 0;
}

const scriptLacking = UTIL_LINUX_SCRIPT === undefined;
const setsidLacking = !runs('setsid', ['true']);
const terminalSkip =
  scriptLacking || setsidLacking ? skipReason('needs script of util-linux and setsid, which the host lacks') : false;

// What a shell command printed to the pseudo-terminal that `script` gave it.
function inTerminal(command) {
  const result = spawnSync('script', ['--quiet', '--return', '--command', command, '/dev/null'], {
    encoding: 'utf-8',
    input: '',
  });
  assert.equal(result.status, 0, result.stderr);
  return result.stdout;
}

// R3
test('with no terminal of its own and pipes for its streams, the script exits 0 and prints nothing', {
  skip: setsidLacking ? skipReason('needs setsid, which the host lacks') : false,
}, () => {
  for (const input of ['', '{"hook_event_name":"Stop"}\n']) {
    const result = spawnSync('setsid', ['sh', ringBell], { encoding: 'utf-8', input });

    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, '');
    assert.equal(result.stderr, '');
  }
});

// R4
test('in a terminal, the script writes the one byte BEL to it and nothing else', { skip: terminalSkip }, () => {
  assert.equal(inTerminal(`sh ${quoted(ringBell)}`), BEL);
});

// R1
test('with no controlling terminal, it rings the terminal its parent writes to', { skip: terminalSkip }, () => {
  // The outer shell stands for the harness, whose standard streams are the terminal. The inner one gives the script
  // streams that are no terminal and replaces itself with it, so that the outer one is the parent, as a harness is
  // of a hook. The `; true` keeps the outer one from replacing itself in the same way. The script's path is given to
  // each shell as its `$0` rather than written into the text, so that a space in it is not split two shells deep.
  const command = `sh -c 'sh -c "exec setsid sh \\"\\$0\\" </dev/null >/dev/null 2>&1" "$0"; true' ${quoted(ringBell)}`;
  assert.equal(inTerminal(command), BEL);
});

// R1, R3
test('with JSON on its standard input, as a hook of Claude Code is given, it does the same', {
  skip: terminalSkip,
}, () => {
  assert.equal(inTerminal(`echo '{"hook_event_name":"Notification"}' | sh ${quoted(ringBell)}`), BEL);
});

const RING = 'sh /etc/agentrite/bell/ring-bell.sh';

// R1
test("Claude Code's managed settings of the bell hold the hooks of Notification and Stop, and nothing else", () => {
  const settings = JSON.parse(
    readFileSync(new URL('../container/harnesses/claude/bell-settings.json', import.meta.url)),
  );
  const hook = [{ hooks: [{ type: 'command', command: RING }] }];
  assert.deepEqual(settings, { hooks: { Notification: hook, Stop: hook } });
});

// The plugin of OpenCode copied into a directory of its own, as the mount puts it, with a stand-in for the script above
// it that appends a line to a file and then exits with `status`.
function pluginBeside(testContext, status) {
  const base = temporaryDirectory(testContext, 'bell-plugin-');
  const plugin = join(base, 'opencode-plugin');
  const rang = join(base, 'rang');
  cpSync(new URL('../container/harnesses/opencode/bell-plugin', import.meta.url), plugin, { recursive: true });
  writeFileSync(join(base, 'ring-bell.sh'), `echo rang >> '${rang}'\nexit ${status}\n`);
  const times = () => (existsSync(rang) ? readFileSync(rang, 'utf-8').split('\n').length - 1 : 0);
  return { plugin: join(plugin, 'index.js'), times };
}

// A context of the shape OpenCode 2 gives a plugin's setup: the events of the types asked for are an async iterable.
function contextOf(events) {
  /** @type {string[][]} */ const asked = [];
  const context = {
    event: {
      subscribe: ({ types }) => {
        asked.push(types);
        return (async function* () {
          for (const type of events) if (types.includes(type)) yield { type, properties: {} };
        })();
      },
    },
  };
  return { context, asked };
}

// Lets the loop that setup does not await run to its end.
const settle = (times, wanted) =>
  new Promise((resolve) => {
    const check = (left) => (times() >= wanted || left === 0 ? resolve(undefined) : setTimeout(check, 20, left - 1));
    check(100);
  });

// 0123 R10
test("OpenCode's plugin rings the script above it at a turn that ends or fails and a permission", async (context) => {
  const { plugin, times } = pluginBeside(context, 0);
  const module = await import(pathToFileURL(plugin).href);
  assert.deepEqual(Object.keys(module), ['default']);
  assert.equal(typeof module.default.id, 'string');

  const { context: opencodeContext, asked } = contextOf([
    'session.execution.succeeded',
    'message.updated',
    'session.execution.failed',
    'permission.asked',
    'session.idle',
  ]);
  await module.default.setup(opencodeContext);
  await settle(times, 3);

  assert.deepEqual(asked, [['session.execution.succeeded', 'session.execution.failed', 'permission.asked']]);
  assert.equal(times(), 3);
});

test("OpenCode's plugin resolves and prints nothing when the script fails", (testContext) => {
  const { plugin, times } = pluginBeside(testContext, 1);
  const run = [
    `const { default: plugin } = await import(${JSON.stringify(pathToFileURL(plugin).href)});`,
    "const types = ['session.execution.succeeded', 'permission.asked'];",
    'async function* events() { for (const type of types) yield { type }; }',
    'const context = { event: { subscribe: events } };',
    'await plugin.setup(context);',
    'await new Promise((resolve) => setTimeout(resolve, 500));',
  ].join('\n');

  const result = spawnSync(process.execPath, ['--input-type=module', '--eval', run], { encoding: 'utf-8' });

  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout + result.stderr, '');
  assert.equal(times(), 2);
});

const compose = readFileSync(new URL('../container/compose.yml', import.meta.url), 'utf-8');
const dockerfile = readFileSync(new URL('../container/Dockerfile', import.meta.url), 'utf-8');

// 0123 R12: OpenCode's grep tool finds rg in the image and downloads nothing, so github.com is not admitted.
test('the base stage of the image installs ripgrep, and no harness admits github.com', () => {
  const base = dockerfile.slice(dockerfile.indexOf('AS base'), dockerfile.indexOf('AS base-with-browsers'));
  assert.match(base, /apt-get install[^\n]*\\\n(?:\s+[\w.-]+ \\\n)*\s+ripgrep \\\n/);
  for (const harness of HARNESSES) {
    assert.ok(!harness.sandbox.hosts.some(({ host }) => host === 'github.com'), harness.name);
  }
});

const dockerLacking = !runs('docker', ['info']);

// A word of a command line of `sh`, in single quotes.
function quoted(word) {
  return `'${word.replaceAll("'", "'\\''")}'`;
}

// The bell reaches the host only because the sandbox's terminal passes it through. The test starts a container with
// the settings of the compose file that confine it and the drop to the agent's user that the entrypoint makes, on
// the image the kit's Dockerfile builds on, in a pseudo-terminal as `docker compose run` is, and has the agent write
// a bell between two letters to its terminal.
test(
  "a bell the agent writes to the sandbox's terminal comes out on the host's side unchanged",
  {
    skip: dockerLacking
      ? 'needs Docker, which the host lacks. The sandbox holds no Docker, so run npm test on a host that has it'
      : terminalSkip,
  },
  () => {
    for (const setting of ['    init: true', '    tty: true', '    read_only: true']) {
      assert.ok(compose.split('\n').includes(setting), `the sandbox service holds ${setting.trim()}`);
    }
    const image = /^FROM (\S+) AS base$/m.exec(dockerfile)?.[1];
    assert.ok(image, 'the Dockerfile has a base stage');
    const run = [
      'docker', 'run', '--rm', '--tty', '--init', '--read-only',
      ...listEntries('cap_drop').flatMap((capability) => ['--cap-drop', capability]),
      ...listEntries('cap_add').flatMap((capability) => ['--cap-add', capability]),
      ...listEntries('security_opt').flatMap((option) => ['--security-opt', option]),
      image,
      'setpriv', '--reuid=1000', '--regid=1000', '--clear-groups', '--', 'sh', '-c', "printf 'x\\ay' > /dev/tty",
    ];

    assert.ok(inTerminal(run.map(quoted).join(' ')).includes(`x${BEL}y`));
  },
);

// R1
test('the Dockerfile makes the agent a member of the group tty', () => {
  const useradd = dockerfile.split('\n').find((line) => /\buseradd\b.* agent \\$/.test(line.trim()));
  assert.ok(useradd, 'the Dockerfile adds the agent with useradd');
  assert.match(useradd, / -G tty /);
});

// A hook of Claude Code runs in a session of its own, with no controlling terminal, and the script then writes to
// the terminal by its path. The terminal is root's, and of the group tty with mode 0620, so the agent reaches it
// only as a member of that group. The case without the group holds that the group is what carries the bell, so that
// the test notices when a base image gives the terminal another owner or mode. The command is shaped as in the test
// of the script with no controlling terminal above, so that the outer shell, whose streams are the terminal, is the
// script's parent.
test(
  'with no controlling terminal, the agent rings the sandbox\'s terminal as a member of tty, and not without it',
  {
    skip: dockerLacking
      ? 'needs Docker, which the host lacks. The sandbox holds no Docker, so run npm test on a host that has it'
      : terminalSkip,
  },
  () => {
    const image = /^FROM (\S+) AS base$/m.exec(dockerfile)?.[1];
    assert.ok(image, 'the Dockerfile has a base stage');
    const bell = fileURLToPath(new URL('../container/bell', import.meta.url));
    const rings = (groups) => {
      const run = [
        'docker', 'run', '--rm', '--tty', '--init', '--read-only',
        ...listEntries('cap_drop').flatMap((capability) => ['--cap-drop', capability]),
        ...listEntries('cap_add').flatMap((capability) => ['--cap-add', capability]),
        ...listEntries('security_opt').flatMap((option) => ['--security-opt', option]),
        '--volume', `${bell}:/etc/agentrite/bell:ro`,
        image,
        'setpriv', '--reuid=1000', '--regid=1000', ...groups, '--',
        'sh', '-c', 'sh -c "exec setsid sh /etc/agentrite/bell/ring-bell.sh </dev/null >/dev/null 2>&1"; true',
      ];
      return inTerminal(run.map(quoted).join(' ')).includes(BEL);
    };

    assert.equal(rings(['--groups', 'tty']), true);
    assert.equal(rings(['--clear-groups']), false);
  },
);

// The mounts a start of the sandbox gives with "bell": true, as the helper prints them for a project of every
// harness: each path of the kit's container/ by its target in the container.
function bellMounts(testContext) {
  const root = temporaryDirectory(testContext, 'bell-mounts-');
  const settings = { bell: true, modelServer: false, harnesses: HARNESS_NAMES };
  writeFileSync(join(root, 'agentrite.json'), JSON.stringify(settings));
  const helper = fileURLToPath(new URL('../scripts/agentrite-sandbox.mjs', import.meta.url));
  const result = spawnSync(process.execPath, [helper, 'start', root, '', root], { encoding: 'utf-8' });
  assert.equal(result.status, 0, result.stderr);
  const mounts = result.stdout
    .split('\n')
    .map((line) => line.split('\t'))
    .filter(([kind, from]) => kind === 'mount' && from === 'kit');
  return new Map(mounts.map(([, , path, target]) => [target, path]));
}

// 0097 R3, R10
test("the hooks run the script where the shared mount puts it, and the plugin's mount puts it above it", (context) => {
  const mounts = bellMounts(context);
  assert.equal(RING, 'sh /etc/agentrite/bell/ring-bell.sh');
  assert.equal(mounts.get('/etc/agentrite/bell/ring-bell.sh'), 'bell/ring-bell.sh');
  assert.equal(mounts.get('/etc/agentrite/bell/opencode-plugin'), 'harnesses/opencode/bell-plugin');
  assert.equal(
    mounts.get('/etc/claude-code/managed-settings.d/agentrite-bell.json'),
    'harnesses/claude/bell-settings.json',
  );
  assert.ok(opencode.sandbox.bell.environment.includes(
    'OPENCODE_CONFIG_CONTENT={"plugins":["/etc/agentrite/bell/opencode-plugin"]}',
  ));
});

// 0100 R14
test("Codex's system configuration runs the script at the end of a turn, where the shared mount puts it", (context) => {
  const config = readFileSync(new URL('../container/harnesses/codex/bell-config.toml', import.meta.url), 'utf-8');
  const settings = config.split('\n').filter((line) => line !== '' && !line.startsWith('#'));
  assert.deepEqual(settings, ['notify = ["sh", "/etc/agentrite/bell/ring-bell.sh"]']);
  const mounts = bellMounts(context);
  assert.equal(mounts.get('/etc/agentrite/bell/ring-bell.sh'), 'bell/ring-bell.sh');
  assert.equal(mounts.get('/etc/codex/config.toml'), 'harnesses/codex/bell-config.toml');
});

test('ring-bell.sh exits 0 and prints nothing with the JSON argument Codex gives its notify command', () => {
  const result = spawnSync('sh', [ringBell, '{"type":"agent-turn-complete","turn-id":"1"}'], {
    encoding: 'utf-8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  assert.equal(result.status, 0);
  assert.equal(result.stdout, '');
});

// Unit 0160, R14
test("Copilot CLI's hooks file rings at a turn that ends and at a permission prompt, and nothing else", () => {
  const hooks = JSON.parse(
    readFileSync(new URL('../container/harnesses/copilot/bell-hooks.json', import.meta.url), 'utf-8'),
  );
  const ring = { type: 'command', bash: 'sh /etc/agentrite/bell/ring-bell.sh' };
  assert.deepEqual(hooks, {
    version: 1,
    hooks: { agentStop: [ring], notification: [{ ...ring, matcher: 'permission_prompt' }] },
  });
});
