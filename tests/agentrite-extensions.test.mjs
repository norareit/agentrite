import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { MANIFEST_FILE, parseManifest, readExtensions } from '../scripts/agentrite-extensions.mjs';
import { writeExtension } from './extension-fixture.mjs';
import { withoutGitEnvironmentConfiguration } from './git-environment.mjs';
import { installKit, KIT_SETTINGS, kitSettingsText } from './installed-kit.mjs';
import { temporaryDirectory } from './temporary-directory.mjs';

const script = join(import.meta.dirname, '..', 'scripts', 'agentrite.mjs');
const checkChanges = join(import.meta.dirname, '..', 'scripts', 'check-changes.mjs');
const KIT_COMMANDS = ['init', 'refresh', 'units'];
// A command that does nothing.
const NOTHING = '';

// The `extensions` of a project that names these packages.
function named(names) {
  return { extensions: Object.fromEntries(names.map((name) => [name, {}])) };
}

function directory(testContext) {
  return temporaryDirectory(testContext, 'agentrite-extensions-');
}

// 0166 R3: the manifest.

test('parseManifest gives the commands of the example, in the order of the file', () => {
  assert.deepEqual(parseManifest('{ "commands": { "epic": "commands/epic.mjs" } }').commands, [
    { name: 'epic', path: 'commands/epic.mjs' },
  ]);
  const two = parseManifest('{ "commands": { "queue": "q.mjs", "epic-list": "a/../e.mjs" } }');
  assert.deepEqual(two.commands, [
    { name: 'queue', path: 'q.mjs' },
    { name: 'epic-list', path: 'a/../e.mjs' },
  ]);
});

test('parseManifest takes a manifest without commands, and ignores a key it does not know', () => {
  assert.deepEqual(parseManifest('{}').commands, []);
  assert.deepEqual(parseManifest('{ "roles": { "epic-writer": "r.md" }, "other": 5 }').commands, []);
});

// 0216 R2: what a manifest asks to be delegated.

test('parseManifest gives the delegations of any action, all or none', () => {
  for (const delegations of [
    {},
    { approve: 'roles/a.md' },
    { complete: './b.md' },
    { decide: 'c.md' },
    { approve: 'a', complete: 'a', decide: 'a' },
  ]) {
    assert.deepEqual(parseManifest(JSON.stringify({ delegations })).delegations, delegations);
  }
  assert.deepEqual(parseManifest('{}').delegations, {});
});

test('parseManifest throws for delegations that are not of the form', () => {
  for (const [delegations, pattern] of [
    [5, /delegations is 5.*approve, complete and decide/],
    [null, /delegations is null/],
    [['a.md'], /delegations is \["a\.md"\]/],
    [{ cancel: 'a.md' }, /delegations holds "cancel".*approve, complete and decide/],
    [{ decide: '../a.md' }, /delegations\.decide is "\.\.\/a\.md"/],
    [{ approve: 5 }, /delegations\.approve is 5.*relative to the package/],
    [{ complete: '' }, /delegations\.complete is ""/],
    [{ approve: '/a.md' }, /delegations\.approve is "\/a\.md"/],
    [{ approve: '../a.md' }, /delegations\.approve is "\.\.\/a\.md"/],
  ]) {
    assert.throws(() => parseManifest(JSON.stringify({ delegations })), pattern, JSON.stringify(delegations));
  }
});

test('parseManifest throws what is wrong and what must be there', () => {
  for (const [text, pattern] of [
    ['not json', /is not JSON: .*must hold a JSON object/i],
    ['[]', /holds \[\].*JSON object/],
    ['null', /holds null.*JSON object/],
    ['{ "commands": [] }', /commands is \[\].*object from the name of a command to the path of a file/],
    ['{ "commands": null }', /commands is null/],
    ['{ "commands": "a.mjs" }', /commands is "a.mjs"/],
    ['{ "commands": { "Epic": "e.mjs" } }', /"Epic".*not the name of a command.*lowercase/],
    ['{ "commands": { "epic-": "e.mjs" } }', /"epic-".*not the name of a command/],
    ['{ "commands": { "epic1": "e.mjs" } }', /"epic1".*not the name of a command/],
    ['{ "commands": { "": "e.mjs" } }', /"".*not the name of a command/],
    ['{ "commands": { "__proto__": "e.mjs" } }', /"__proto__".*not the name of a command/],
    ['{ "commands": { "epic": 5 } }', /commands\.epic is 5.*relative to the package/],
    ['{ "commands": { "epic": "" } }', /commands\.epic is ""/],
    ['{ "commands": { "epic": "/e.mjs" } }', /commands\.epic is "\/e\.mjs"/],
    ['{ "commands": { "epic": "../e.mjs" } }', /commands\.epic is "\.\.\/e\.mjs"/],
    ['{ "commands": { "epic": "a/../../e.mjs" } }', /commands\.epic is/],
  ]) {
    assert.throws(() => parseManifest(text), pattern, text);
  }
});

// 0166 R2, R4, R5: reading the extensions.

test('readExtensions gives the commands of each extension with the file of each', (testContext) => {
  const root = directory(testContext);
  const epics = writeExtension(root, 'epics', { commands: { epic: NOTHING } });
  const scoped = writeExtension(root, '@scope/queue', { commands: { queue: NOTHING, constructor: NOTHING } });

  assert.deepEqual(readExtensions(root, named(['epics', '@scope/queue']), KIT_COMMANDS), [
    { name: 'epic', extension: 'epics', file: join(epics, 'commands', 'epic.mjs') },
    { name: 'queue', extension: '@scope/queue', file: join(scoped, 'commands', 'queue.mjs') },
    { name: 'constructor', extension: '@scope/queue', file: join(scoped, 'commands', 'constructor.mjs') },
  ]);
  assert.deepEqual(readExtensions(root, named([]), KIT_COMMANDS), []);
});

test('readExtensions follows a package and the file of a command that are symbolic links', (testContext) => {
  const root = directory(testContext);
  const elsewhere = directory(testContext);
  const made = writeExtension(elsewhere, 'epics', { commands: { epic: NOTHING } });
  renameSync(join(made, 'commands', 'epic.mjs'), join(elsewhere, 'target.mjs'));
  symlinkSync(join(elsewhere, 'target.mjs'), join(made, 'commands', 'epic.mjs'));
  mkdirSync(join(root, 'node_modules'));
  symlinkSync(made, join(root, 'node_modules', 'epics'));

  const [command] = readExtensions(root, named(['epics']), KIT_COMMANDS);

  assert.equal(command.name, 'epic');
});

const PEER = /peerDependencies/;
const MANIFEST = new RegExp(MANIFEST_FILE);

for (const [fault, extension, patterns] of [
  ['a package.json that is missing', { packageJson: null }, [/package\.json/, PEER]],
  ['a package.json that is not JSON', { packageJson: 'not json' }, [/package\.json/, PEER]],
  ['a package.json that is a list', { packageJson: [] }, [/package\.json/, PEER]],
  ['no peerDependencies', { packageJson: { name: 'epics' } }, [PEER, /agentrite/]],
  ['another peer alone', { packageJson: { peerDependencies: { other: '*' } } }, [PEER, /agentrite/]],
  ['peerDependencies that are no object', { packageJson: { peerDependencies: 'agentrite' } }, [PEER]],
  ['no manifest', { manifest: null }, [MANIFEST]],
  ['a manifest that is not JSON', { manifest: 'not json' }, [MANIFEST, /JSON/]],
  ['a manifest of another form', { manifest: { commands: [] } }, [MANIFEST, /commands is \[\]/]],
  ['a path that names nothing', { manifest: { commands: { epic: 'gone.mjs' } } }, [MANIFEST, /gone\.mjs/, /file/]],
  ['a path that names a directory', { manifest: { commands: { epic: 'commands' } } }, [MANIFEST, /"commands"/]],
  ['a command of the kit', { commands: { units: NOTHING } }, [/units/, /command of the kit/]],
]) {
  test(`readExtensions refuses an extension with ${fault}, naming the package`, (testContext) => {
    const root = directory(testContext);
    writeExtension(root, 'epics', { commands: { epic: NOTHING }, ...extension });

    assert.throws(
      () => readExtensions(root, named(['epics']), KIT_COMMANDS),
      (error) => {
        assert.ok(error.message.startsWith('epics'), error.message);
        for (const pattern of patterns) assert.match(error.message, pattern);
        return true;
      },
    );
  });
}

test('readExtensions gives the npm install for a package that is not installed', (testContext) => {
  const root = directory(testContext);
  writeExtension(root, 'epics', {});
  mkdirSync(join(root, 'node_modules', '@scope'));
  writeFileSync(join(root, 'node_modules', '@scope', 'file'), 'no directory\n');

  for (const name of ['gone', '@scope/file']) {
    assert.throws(
      () => readExtensions(root, named([name]), KIT_COMMANDS),
      (error) => {
        assert.ok(error.message.startsWith(name), error.message);
        assert.match(error.message, /not installed/);
        const run = `Run: npm install, or npm install --save-dev ${name} where package.json does not name it`;
        assert.ok(error.message.endsWith(run), error.message);
        return true;
      },
    );
  }
});

test('readExtensions names both packages for a command two extensions have, whichever is first', (testContext) => {
  const root = directory(testContext);
  writeExtension(root, 'epics', { commands: { epic: NOTHING } });
  writeExtension(root, 'sagas', { commands: { epic: NOTHING } });

  for (const names of [
    ['epics', 'sagas'],
    ['sagas', 'epics'],
  ]) {
    assert.throws(
      () => readExtensions(root, named(names), KIT_COMMANDS),
      (error) => {
        assert.ok(error.message.startsWith(names[0]), error.message);
        assert.ok(error.message.includes(names[1]), error.message);
        assert.match(error.message, /command epic\b/);
        return true;
      },
    );
  }
});

test('readExtensions names the first extension at fault in the order given', (testContext) => {
  const root = directory(testContext);
  writeExtension(root, 'epics', { commands: { epic: NOTHING } });
  writeExtension(root, 'sagas', { commands: { epic: NOTHING } });

  assert.throws(() => readExtensions(root, named(['one', 'two']), KIT_COMMANDS), /^Error: one\b/);
  assert.throws(() => readExtensions(root, named(['two', 'one']), KIT_COMMANDS), /^Error: two\b/);
  // The first clashes with the third, so it is at fault before the second, which is not installed.
  assert.throws(() => readExtensions(root, named(['epics', 'gone', 'sagas']), KIT_COMMANDS), /^Error: epics\b.*sagas/);
});

test('readExtensions sees a command of an extension that is at fault for another reason', (testContext) => {
  const root = directory(testContext);
  writeExtension(root, 'epics', { commands: { epic: NOTHING } });
  writeExtension(root, 'sagas', { commands: { epic: NOTHING }, packageJson: {} });

  assert.throws(() => readExtensions(root, named(['epics', 'sagas']), KIT_COMMANDS), /^Error: epics\b.*sagas/);
});

test('a path of a manifest that goes on after a file names no file', (testContext) => {
  const root = directory(testContext);
  for (const path of ['commands/epic.mjs/', 'commands/epic.mjs/.']) {
    writeExtension(root, 'epics', { commands: { epic: NOTHING }, manifest: { commands: { epic: path } } });

    assert.throws(() => readExtensions(root, named(['epics']), KIT_COMMANDS), /there is no file/, path);
  }
});

// A package whose manifest goes up from `link`, a link into `sub/deep`, so that the path leads to `sub` when the link
// is followed, and to the package's root when `link/..` is taken away from it as written.
function throughLink(root, files) {
  const made = writeExtension(root, 'epics', {
    manifest: { commands: { epic: 'link/../entry.mjs' } },
    files: { 'sub/deep/keep': '', ...files },
  });
  symlinkSync(join('sub', 'deep'), join(made, 'link'));
  return made;
}

test('a path of a manifest is followed through its links, to the file that is checked and run', (testContext) => {
  const { root, run } = project(testContext);
  const made = throughLink(root, { 'entry.mjs': "console.log('root');", 'sub/entry.mjs': "console.log('sub');" });

  assert.equal(readExtensions(root, named(['epics']), KIT_COMMANDS)[0].file, join(made, 'sub', 'entry.mjs'));
  assert.equal(run(['epic']).stdout, 'sub\n');
});

test('a path that names a file only when its links are not followed names no file', (testContext) => {
  const root = directory(testContext);
  throughLink(root, { 'entry.mjs': NOTHING });

  assert.throws(() => readExtensions(root, named(['epics']), KIT_COMMANDS), /there is no file/);
});

test('a command of an extension with another entry at fault still clashes', (testContext) => {
  const root = directory(testContext);
  writeExtension(root, 'epics', { commands: { epic: NOTHING } });
  for (const commands of [
    { epic: 'commands/epic.mjs', bad: '../else.mjs' },
    { bad: '../else.mjs', epic: 'commands/epic.mjs' },
    { Bad: 'commands/epic.mjs', epic: 'commands/epic.mjs' },
    { epic: '../epic.mjs' },
  ]) {
    writeExtension(root, 'other', { commands: { epic: NOTHING }, manifest: { commands } });

    assert.throws(
      () => readExtensions(root, named(['epics', 'gone', 'other']), KIT_COMMANDS),
      /^Error: epics\b.*command epic, which other has/,
      JSON.stringify(commands),
    );
  }
});

// The command in a project: R5 to R10, R14.

// A project with the kit installed and its `agentrite.json`, which names `extensions`, and `run`, which runs the
// kit's command in it.
function project(testContext, extensions = { epics: {} }, root = directory(testContext)) {
  installKit(root);
  const settings = (names) =>
    kitSettingsText({ defaultBranch: 'master', harnesses: ['claude'], sandbox: false, extensions: names });
  writeFileSync(join(root, 'agentrite.json'), settings(extensions));
  const run = (args, options = {}) =>
    spawnSync(process.execPath, [script, ...args], { cwd: root, encoding: 'utf-8', ...options });
  return { root, run };
}

const ECHO = `
import { readFileSync } from 'node:fs';
const input = readFileSync(0, 'utf-8');
console.log(JSON.stringify([process.argv.slice(2), process.cwd(), process.env.EPIC_VARIABLE, input]));
console.error('on standard error');
`;

test('the command of an extension gets the arguments, directory, environment and standard input', (testContext) => {
  const { root, run } = project(testContext);
  writeExtension(root, 'epics', { commands: { epic: ECHO } });
  const args = ['--help', '--', '', 'a b', '-x'];

  const result = run(['epic', ...args], { env: { ...process.env, EPIC_VARIABLE: 'set' }, input: 'typed\n' });

  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, `${JSON.stringify([args, root, 'set', 'typed\n'])}\n`);
  assert.equal(result.stderr, 'on standard error\n');
});

test('the status of the command of an extension is passed on', (testContext) => {
  const { root, run } = project(testContext);
  writeExtension(root, 'epics', {
    commands: { epic: 'process.exit(Number(process.argv[2]));', constructor: 'console.log("built");' },
  });

  for (const status of [0, 2, 7]) {
    const result = run(['epic', String(status)]);

    assert.equal(result.status, status, result.stderr);
    assert.equal(result.stdout + result.stderr, '');
  }
  assert.equal(run(['constructor']).stdout, 'built\n');
});

const signalLine = (signal) => `agentrite: the command epic was ended by the signal ${signal}\n`;

test('a command that a signal ended gives one line and status 1', (testContext) => {
  const { root, run } = project(testContext);
  writeExtension(root, 'epics', { commands: { epic: "process.kill(process.pid, 'SIGTERM');" } });

  const result = run(['epic']);

  assert.equal(result.status, 1);
  assert.equal(result.stdout, '');
  assert.equal(result.stderr, signalLine('SIGTERM'));
});

// Starts the command `epic`, whose source prints a line once it can be signalled, sends the signal then, to the
// kit's process alone or to its process group, and gives how the kit's command ended. The extension's command holds
// the pipes too, so `close` also says that it has ended.
async function signalled(testContext, source, signal, { group = false, linked = false } = {}) {
  const { root } = project(testContext);
  writeExtension(root, 'epics', { commands: { epic: source } });
  // A link to the kit's command, as npm makes the one in `node_modules/.bin`, run without npm.
  const executable = linked ? join(root, 'node_modules', 'agentrite-bin') : script;
  if (linked) symlinkSync(script, executable);
  const child = spawn(process.execPath, [executable, 'epic'], { cwd: root, detached: true });
  testContext.after(() => {
    try {
      process.kill(-child.pid, 'SIGKILL');
    } catch {
      // The group has ended.
    }
  });
  let stderr = '';
  child.stderr.on('data', (chunk) => (stderr += chunk));
  child.stdout.once('data', () => process.kill(group ? -child.pid : child.pid, signal));
  const status = await new Promise((done) => child.on('close', done));
  return { status, stderr };
}

const WAITS = "console.log('ready');\nsetInterval(() => {}, 1000);\n";
const handles = (signal) => `process.on('${signal}', () => process.exit(3));\n${WAITS}`;
const TIMEOUT = { timeout: 20000 };

test('a command that handles a SIGINT sent to the process group gives its status', TIMEOUT, async (testContext) => {
  const result = await signalled(testContext, handles('SIGINT'), 'SIGINT', { group: true });

  assert.deepEqual(result, { status: 3, stderr: '' });
});

test("the status passes through a link to the kit's command under SIGINT", TIMEOUT, async (testContext) => {
  const result = await signalled(testContext, handles('SIGINT'), 'SIGINT', { group: true, linked: true });

  assert.deepEqual(result, { status: 3, stderr: '' });
});

for (const signal of ['SIGTERM', 'SIGHUP']) {
  test(`${signal} sent to the kit's process alone ends the extension's command`, TIMEOUT, async (testContext) => {
    const result = await signalled(testContext, WAITS, signal);

    assert.deepEqual(result, { status: 1, stderr: signalLine(signal) });
  });

  test(`${signal} sent to the kit's process reaches a command that handles it`, TIMEOUT, async (testContext) => {
    const result = await signalled(testContext, handles(signal), signal);

    assert.deepEqual(result, { status: 3, stderr: '' });
  });
}

// Writes a marker in the project's directory, so that a test sees whether the command ran.
const MARKS = "import { writeFileSync } from 'node:fs';\nwriteFileSync('ran', '');\n";

test('a name of a command of the kit runs the command of the kit', (testContext) => {
  const { root, run } = project(testContext);
  writeExtension(root, 'epics', { commands: { units: MARKS } });
  mkdirSync(join(root, 'changes'));

  const result = run(['units']);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(existsSync(join(root, 'ran')), false);
});

test('a word neither the kit nor an extension has gives the usage and status 2', (testContext) => {
  const empty = directory(testContext);
  const bare = spawnSync(process.execPath, [script, 'saga'], { cwd: empty, encoding: 'utf-8' });
  assert.equal(bare.status, 2);
  assert.match(bare.stderr, /^unknown command: saga\nusage: /);

  for (const extensions of [{}, { epics: {} }]) {
    const { root, run } = project(testContext, extensions);
    writeExtension(root, 'epics', { commands: { epic: NOTHING } });

    const result = run(['saga']);

    assert.equal(result.status, 2, result.stderr);
    assert.equal(result.stdout, '');
    assert.equal(result.stderr, bare.stderr);
  }
});

test('a word not of the form of a name is answered as without the file, whatever it holds', (testContext) => {
  const { root, run } = project(testContext);
  writeFileSync(join(root, 'agentrite.json'), 'not json');
  const empty = directory(testContext);

  for (const args of [['--help'], ['Epic'], []]) {
    const expected = spawnSync(process.execPath, [script, ...args], { cwd: empty, encoding: 'utf-8' });
    const result = run(args);

    assert.equal(result.status, 2, args.join(' '));
    assert.equal(result.stderr, expected.stderr);
  }

  const read = run(['epic']);
  assert.equal(read.status, 1);
  assert.match(read.stderr, /^agentrite: agentrite\.json is not JSON/);
});

test('a package that extensions does not name is neither read nor run', (testContext) => {
  const { root, run } = project(testContext);
  writeExtension(root, 'epics', { commands: { epic: NOTHING } });
  writeExtension(root, 'sagas', { commands: { saga: MARKS } });
  writeExtension(root, 'broken', { manifest: 'not json' });

  assert.equal(run(['saga']).status, 2);
  const result = run(['epic']);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, '');
  assert.equal(existsSync(join(root, 'ran')), false);
});

test('an extension at fault refuses the command of a sound one, which does not run', (testContext) => {
  const { root, run } = project(testContext, { epics: {}, gone: {} });
  writeExtension(root, 'epics', { commands: { epic: MARKS } });

  const result = run(['epic']);

  assert.equal(result.status, 1);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, /^agentrite: gone\b/);
  assert.equal(existsSync(join(root, 'ran')), false);
});

test('a subdirectory without an agentrite.json has no command of an extension', (testContext) => {
  const { root } = project(testContext);
  writeExtension(root, 'epics', { commands: { epic: MARKS } });
  const below = join(root, 'below');
  mkdirSync(below);

  const result = spawnSync(process.execPath, [script, 'epic'], { cwd: below, encoding: 'utf-8' });

  assert.equal(result.status, 2);
  assert.match(result.stderr, /^unknown command: epic\n/);
});

test('a package installed in a directory above the project alone is not installed', (testContext) => {
  const above = directory(testContext);
  writeExtension(above, 'epics', { commands: { epic: MARKS } });
  const { run } = project(testContext, { epics: {} }, join(above, 'inner'));

  const result = run(['epic']);

  assert.equal(result.status, 1);
  assert.match(result.stderr, /^agentrite: epics\b.*not installed/);
});

test('a command of an extension with the name of any command of the kit is refused', (testContext) => {
  const { root, run } = project(testContext);
  writeExtension(root, 'epics', { commands: { orchestrate: MARKS, epic: MARKS } });

  for (const word of ['epic', 'refresh']) {
    const result = run([word]);

    assert.equal(result.status, 1, word);
    assert.match(result.stderr, /^agentrite: epics\b.*orchestrate, which is a command of the kit/);
  }
  assert.equal(existsSync(join(root, 'ran')), false);
});

test('a command that cannot be started gives the reason and status 1', (testContext) => {
  const { root, run } = project(testContext);
  writeExtension(root, 'epics', { commands: { epic: NOTHING } });
  // The kit starts a command with the Node.js it runs on, which is named as one that is not there.
  const preload = "data:text/javascript,process.execPath='/nowhere/node'";

  const result = run(['epic'], { env: { ...process.env, NODE_OPTIONS: `--import=${preload}` }, timeout: 20000 });

  assert.equal(result.status, 1, result.stderr);
  assert.equal(result.stdout, '');
  assert.equal(result.stderr, 'agentrite: spawn /nowhere/node ENOENT\n');
});

// R6: an extension at fault stops no other command.

const RECORD = [
  '---',
  'kind: task',
  'status: draft',
  'timestamp: 2026-10-23T10:00:00Z',
  '---',
  '',
  '# 0010 A task',
  '',
  '## Log',
  '',
  '- 2026-10-23T10:00:00Z [human] began',
  '',
].join('\n');

// A git repository with a draft task committed on `master`, whose settings name `extensions`.
function repository(testContext, extensions) {
  const base = directory(testContext);
  const root = join(base, 'project');
  mkdirSync(join(base, 'home'), { recursive: true });
  writeFileSync(join(base, 'home', '.gitconfig'), '[user]\n\tname = Ada\n\temail = ada@example.com\n');
  mkdirSync(join(root, 'changes', '0010-a-task'), { recursive: true });
  const { run } = project(testContext, extensions, root);
  // The harnesses of the kit's default definition, which `orchestrate` asks of the settings.
  const settings = { defaultBranch: 'master', harnesses: ['claude', 'opencode'], sandbox: false, extensions };
  writeFileSync(join(root, 'agentrite.json'), kitSettingsText(settings));
  writeFileSync(join(root, 'package.json'), '{ "name": "my-app", "version": "1.0.0" }\n');
  writeFileSync(join(root, '.gitignore'), 'node_modules\n');
  writeFileSync(join(root, 'changes', '0010-a-task', 'record.md'), RECORD);
  const environment = withoutGitEnvironmentConfiguration({
    ...process.env,
    HOME: join(base, 'home'),
    GIT_CONFIG_NOSYSTEM: '1',
  });
  for (const args of [['init', '--quiet', '-b', 'master'], ['add', '-A'], ['commit', '--quiet', '-m', 'Start']]) {
    const result = spawnSync('git', args, { cwd: root, encoding: 'utf-8', env: environment });
    assert.equal(result.status, 0, result.stderr);
  }
  return { root, run: (args) => run(args, { env: environment }), environment };
}

// What a run printed and exited with, without what differs from one project to another.
function outcome(root, { status, stdout, stderr }) {
  const normalized = (text) => text.replaceAll(dirname(root), '<base>').replace(/\b[0-9a-f]{7,40}\b/g, '<hash>');
  return { status, stdout: normalized(stdout), stderr: normalized(stderr) };
}

test('every other command does with an extension at fault what it does without one', (testContext) => {
  const projects = [{}, { gone: {} }].map((extensions) => repository(testContext, extensions));
  // Each command with the status it is to end with, in an order that leaves the record committed for `approve`, and
  // that commits before `init` writes the hooks, which need more of the kit than the fixture installs.
  const commands = [
    [0, ['config']],
    [0, ['roles']],
    [0, ['units']],
    [0, ['runs']],
    [0, ['log', '0010', '--author', 'human', '--text', 'noted', '--message', 'Note']],
    [0, ['approve', '0010']],
    [0, ['init']],
    [0, ['log', '0010', '--author', 'human', '--text', 'noted again', '--no-commit']],
    [1, ['run', 'reviewer', 'claude', '0099']],
    [1, ['orchestrate', '0099']],
    [1, ['cancel', '0099', '--reason', 'none']],
    [1, ['complete', '0099']],
  ];

  for (const [status, args] of commands) {
    const [sound, faulty] = projects.map(({ root, run }) => outcome(root, run(args)));

    assert.deepEqual(faulty, sound, args.join(' '));
    assert.equal(sound.status, status, `${args.join(' ')}: ${sound.stderr}`);
    if (status === 1) assert.match(sound.stderr, /0099/, args.join(' '));
  }
  const [sound, faulty] = projects.map(({ root, environment }) =>
    outcome(root, spawnSync(process.execPath, [checkChanges], { cwd: root, encoding: 'utf-8', env: environment })),
  );
  assert.deepEqual(faulty, sound);
});

// R11: a role of an extension.

const ROLE = '---\ndescription: Writes epics.\n---\n\n# Epic writer\n';
const ROLE_PATH = 'node_modules/epics/roles/epic-writer.md';

test('a role file of an extension that roles names is a role of the project', (testContext) => {
  const { root, run } = project(testContext);
  writeExtension(root, 'epics', { files: { 'roles/epic-writer.md': ROLE } });
  const settings = JSON.parse(readFileSync(join(root, 'agentrite.json'), 'utf-8'));
  settings.roles = { ...KIT_SETTINGS.roles, 'epic-writer': ROLE_PATH };
  writeFileSync(join(root, 'agentrite.json'), JSON.stringify(settings));
  mkdirSync(join(root, 'changes', '0010-a-task'), { recursive: true });
  writeFileSync(join(root, 'changes', '0010-a-task', 'record.md'), RECORD);
  spawnSync('git', ['init', '--quiet'], { cwd: root });

  const listed = run(['roles', '--json']);
  assert.equal(listed.status, 0, listed.stderr);
  assert.match(listed.stdout, /epic-writer/);

  const refreshed = run(['refresh']);
  assert.equal(refreshed.status, 0, refreshed.stderr);
  assert.ok(existsSync(join(root, '.claude', 'agents', 'epic-writer.md')));
  assert.ok(readFileSync(join(root, '.agentrite', 'instructions.md'), 'utf-8').includes(ROLE_PATH));

  const author = 'Claude Code, anthropic/claude';
  const log = ['log', '0010', '--author', author, '--role', 'epic-writer', '--text', 'wrote', '--no-commit'];
  // `log` appends to the trace of its home, which without one of its own is the developer's.
  const logged = run(log, { env: { ...process.env, HOME: directory(testContext) } });
  assert.equal(logged.status, 0, logged.stderr);
});

test('a manifest adds no role', (testContext) => {
  const { root, run } = project(testContext);
  writeExtension(root, 'epics', {
    manifest: { roles: { 'epic-writer': 'roles/epic-writer.md' } },
    files: { 'roles/epic-writer.md': ROLE },
  });

  assert.equal(run(['refresh']).status, 0);
  assert.doesNotMatch(run(['roles', '--json']).stdout, /epic-writer/);
  assert.equal(readdirSync(join(root, '.claude', 'agents')).includes('epic-writer.md'), false);
});

// 0216 R2, R3: the grants.

const ROLE_FILE = 'roles/approver.md';
const PACKAGE_ROLE = `node_modules/epics/${ROLE_FILE}`;

// The settings of a project that grants `epics` the delegations, with the role `approver` in the file given.
function granting(delegations, file = PACKAGE_ROLE) {
  return { extensions: { epics: { delegations } }, roles: { approver: file } };
}

// The package of `epics`, which asks for `asks` and ships the role file.
function asking(root, asks = { approve: ROLE_FILE }) {
  return writeExtension(root, 'epics', {
    manifest: { delegations: asks },
    files: { [ROLE_FILE]: '# Approver\n' },
  });
}

test('readExtensions refuses a manifest whose delegation names no file of the package', (testContext) => {
  const root = directory(testContext);
  for (const path of ['gone.md', 'roles']) {
    asking(root, { approve: path });

    assert.throws(
      () => readExtensions(root, named(['epics']), KIT_COMMANDS),
      new RegExp(`^Error: epics\\b.*${MANIFEST_FILE}.*"${path}".*delegation of approve.*no file`),
      path,
    );
  }
});

test('a grant holds through a linked package and a path written with ./', (testContext) => {
  const root = directory(testContext);
  const elsewhere = directory(testContext);
  const made = asking(elsewhere, { approve: `./${ROLE_FILE}` });
  mkdirSync(join(root, 'node_modules'));
  symlinkSync(made, join(root, 'node_modules', 'epics'));

  for (const file of [PACKAGE_ROLE, `./${PACKAGE_ROLE}`]) {
    assert.deepEqual(readExtensions(root, granting({ approve: 'approver' }, file), KIT_COMMANDS), [], file);
  }
});

test('a grant judges a role path written through `..` as the role loader reads it', (testContext) => {
  const root = directory(testContext);
  asking(root);
  const written = 'node_modules/epics/roles/unused/../approver.md';

  assert.deepEqual(readExtensions(root, granting({ approve: 'approver' }, written), KIT_COMMANDS), []);
});

// A package whose manifest names a role file through `link`, a link into `sub/deep`.
function askingThroughLink(root, path) {
  const made = writeExtension(root, 'epics', {
    manifest: { delegations: { approve: path } },
    files: { 'sub/deep/keep': '', 'sub/role.md': '# Sub\n', 'role.md': '# Root\n' },
  });
  symlinkSync(join('sub', 'deep'), join(made, 'link'));
}

test('a grant through a link of the package names the file that the role loader reads', (testContext) => {
  const root = directory(testContext);
  askingThroughLink(root, 'link/../role.md');
  const grant = (file) => () => readExtensions(root, granting({ approve: 'approver' }, file), KIT_COMMANDS);

  // The loader takes `link/..` away as written, so it reads `role.md` of the package's root.
  assert.throws(
    grant('node_modules/epics/link/../role.md'),
    /roles\.approver must be "node_modules\/epics\/sub\/role\.md"/,
  );
  assert.doesNotThrow(grant('node_modules/epics/sub/role.md'));
});

test('the refusal of a grant names a path of roles that holds, for a linked package and role file', (testContext) => {
  const root = directory(testContext);
  const elsewhere = directory(testContext);
  const made = asking(elsewhere);
  renameSync(join(made, ROLE_FILE), join(elsewhere, 'target.md'));
  symlinkSync(join(elsewhere, 'target.md'), join(made, ROLE_FILE));
  mkdirSync(join(root, 'node_modules'));
  symlinkSync(made, join(root, 'node_modules', 'epics'));
  writeFileSync(join(root, 'own.md'), '# Approver\n');
  const grant = (file) => () => readExtensions(root, granting({ approve: 'approver' }, file), KIT_COMMANDS);

  assert.throws(grant('own.md'), new RegExp(`roles\\.approver must be "${PACKAGE_ROLE}"`));
  assert.doesNotThrow(grant(PACKAGE_ROLE));
});

test('the refusal of a grant names the file of the manifest where neither path it tries names it', (testContext) => {
  const root = directory(testContext);
  const outside = directory(testContext);
  mkdirSync(join(outside, 'deep'));
  writeFileSync(join(outside, 'role.md'), '# Approver\n');
  const made = writeExtension(root, 'epics', { manifest: { delegations: { approve: 'link/../role.md' } } });
  symlinkSync(join(outside, 'deep'), join(made, 'link'));
  writeFileSync(join(root, 'own.md'), '# Approver\n');

  const grant = (file) => () => readExtensions(root, granting({ approve: 'approver' }, file), KIT_COMMANDS);

  assert.throws(grant('own.md'), {
    message:
      'epics, an extension of the project, is granted the delegation of approve for the role approver, for which ' +
      'roles gives the file "own.md". roles.approver must be a path to the file the manifest names, ' +
      '"link/../role.md" in the package at node_modules/epics, or the grant must be taken out of extensions',
  });
  // Another path does name that file, so taking the grant out is not the only way.
  symlinkSync(join(outside, 'role.md'), join(made, 'shared-role.md'));
  assert.doesNotThrow(grant('node_modules/epics/shared-role.md'));
});

test('a grant of decide is judged by the file the manifest names, as the two others are', (testContext) => {
  const root = directory(testContext);
  asking(root, { decide: ROLE_FILE });
  writeFileSync(join(root, 'own.md'), '# Approver\n');
  const grant = (delegations, file) => () => readExtensions(root, granting(delegations, file), KIT_COMMANDS);

  assert.deepEqual(grant({ decide: 'approver' })(), []);
  assert.throws(grant({ decide: 'approver' }, 'own.md'), /own\.md/);
  assert.throws(grant({ approve: 'approver' }), /does not ask/);
});

test('an ask without a grant is no fault, and an empty grant is none', (testContext) => {
  const root = directory(testContext);
  asking(root, { approve: ROLE_FILE, complete: ROLE_FILE });

  for (const project of [named(['epics']), granting({}), granting({ complete: 'approver' })]) {
    assert.deepEqual(readExtensions(root, project, KIT_COMMANDS), []);
  }
});

for (const [fault, asks, delegations, file, patterns] of [
  ['that the manifest does not ask for', {}, { approve: 'approver' }, PACKAGE_ROLE, [/does not ask/]],
  ['of the other action alone', { complete: ROLE_FILE }, { approve: 'approver' }, PACKAGE_ROLE, [/does not ask/]],
  ['to a role with another file', { approve: ROLE_FILE }, { approve: 'approver' }, 'own.md', [/own\.md/]],
  ['to a role whose file is missing', { approve: ROLE_FILE }, { approve: 'approver' }, 'gone.md', [/gone\.md/]],
]) {
  test(`readExtensions refuses a grant ${fault}`, (testContext) => {
    const root = directory(testContext);
    asking(root, asks);
    // The same text outside the package is another file.
    writeFileSync(join(root, 'own.md'), '# Approver\n');

    assert.throws(
      () => readExtensions(root, granting(delegations, file), KIT_COMMANDS),
      (error) => {
        assert.ok(error.message.startsWith('epics, an extension of the project, '), error.message);
        for (const pattern of [/approve/, /approver/, ...patterns]) assert.match(error.message, pattern);
        if (file !== PACKAGE_ROLE) assert.ok(error.message.includes(PACKAGE_ROLE), error.message);
        return true;
      },
    );
  });
}

test('a command of an extension refuses a grant that does not hold', (testContext) => {
  const { root, run } = project(testContext, { epics: { delegations: { approve: 'specifier' } } });
  writeExtension(root, 'epics', { commands: { epic: MARKS } });

  const result = run(['epic']);

  assert.equal(result.status, 1);
  assert.match(result.stderr, /^agentrite: epics, an extension of the project, .*approve.*specifier/);
  assert.equal(existsSync(join(root, 'ran')), false);
});
