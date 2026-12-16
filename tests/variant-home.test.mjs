import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  chmodSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  readlinkSync,
  rmSync,
  statSync,
  symlinkSync,
  utimesSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { temporaryDirectory } from './temporary-directory.mjs';

// Unit 0181: the script that carries what a variant shares between the places the project's other runs keep it and the
// variant's directory. The wrapper runs it in a helper container. Here it runs on directories of the test.
const script = fileURLToPath(new URL('../container/variant-home.mjs', import.meta.url));

const DATABASE = '.local/share/opencode/opencode.db';
const LOGIN_TABLES = 'credential,account,account_state';
const KEY = 'task-0026-doc--opus';

// What the wrapper gives the script of a project whose harnesses keep their logs in `.codex` and in OpenCode's data
// directory.
const SHARED = [
  'log-directory=.codex',
  'log-directory=.local/share/opencode',
  'login=.claude/.credentials.json',
  'login=.codex/auth.json',
  'settings=.claude.json',
  'settings=.claude/plugins',
  'settings=.codex/config.toml',
  `database-login=${DATABASE}:${LOGIN_TABLES}`,
  'login-state=.claude/.credentials.json:.claude.json:oauthAccount,hasCompletedOnboarding',
];

// A home volume, a project's log directory and the directory of a variant in it, each empty, and the file that keeps
// what the variant was given. `home`, `logs` and `variant` write and read a file at a path relative to the directory of
// that name. `run` is of the variant named `KEY`: its copy-in, or the copy-back of every variant, as of its start.
function setUp(testContext) {
  const base = temporaryDirectory(testContext, 'variant-home-');
  const variants = join(base, 'logs', 'variants');
  const states = join(base, 'logs', 'variant-logins');
  const roots = { home: join(base, 'home'), logs: join(base, 'logs'), variant: join(variants, KEY) };
  for (const root of [...Object.values(roots), states]) mkdirSync(root, { recursive: true });
  const state = join(states, KEY);
  const at = (root, path) => join(roots[root], path);
  const write = (root, path, text) => {
    mkdirSync(dirname(at(root, path)), { recursive: true });
    writeFileSync(at(root, path), text);
  };
  const read = (root, path) => readFileSync(at(root, path), 'utf-8');
  const argumentsOf = (command, key) => {
    const common = [command, `home=${roots.home}`, `logs=${roots.logs}`];
    if (command !== 'copy-back') return [...common, `variant=${join(variants, key)}`, `state=${states}/${key}`];
    return [...common, `variants=${variants}`, `states=${states}`, `own=${key}`];
  };
  const run = (command, shared = SHARED, { key = KEY, node = [] } = {}) =>
    spawnSync(process.execPath, [...node, script, ...argumentsOf(command, key), ...shared], {
      encoding: 'utf-8',
      timeout: 60000,
    });
  const succeed = (command, shared, options) => {
    const result = run(command, shared, options);
    assert.equal(result.status, 0, result.stderr);
    return result;
  };
  return { base, at, write, read, run, succeed, variants, state };
}

// Sets the time of the last change of `path` to `seconds` after the start of 2030.
function changedAt(path, seconds) {
  const time = new Date(Date.UTC(2030, 0, 1) + seconds * 1000);
  utimesSync(path, time, time);
}

test('copy-in takes a login and settings from the log directory under a log directory, and from the home otherwise', (
  testContext,
) => {
  const { at, write, read, succeed } = setUp(testContext);
  write('home', '.claude/.credentials.json', 'claude login');
  chmodSync(at('home', '.claude/.credentials.json'), 0o600);
  write('home', '.claude.json', 'claude state');
  write('home', '.claude/plugins/one/plugin.json', 'a plugin');
  symlinkSync('one/plugin.json', at('home', '.claude/plugins/latest'));
  write('logs', '.codex/auth.json', 'codex login');
  write('logs', '.codex/config.toml', 'codex settings');
  // What is in the other place, and what no module lists, is not copied.
  write('home', '.codex/auth.json', 'the wrong place');
  write('logs', '.claude/.credentials.json', 'the wrong place');
  write('logs', '.codex/sessions/one.jsonl', 'a session');
  write('home', '.claude/history.jsonl', 'a prompt');

  succeed('copy-in');

  assert.equal(read('variant', '.claude/.credentials.json'), 'claude login');
  assert.equal(statSync(at('variant', '.claude/.credentials.json')).mode & 0o777, 0o600);
  assert.equal(read('variant', '.claude.json'), 'claude state');
  assert.equal(read('variant', '.claude/plugins/one/plugin.json'), 'a plugin');
  // A link below a shared directory is copied as the link it is.
  assert.equal(readlinkSync(at('variant', '.claude/plugins/latest')), 'one/plugin.json');
  assert.equal(read('variant', '.codex/auth.json'), 'codex login');
  assert.equal(read('variant', '.codex/config.toml'), 'codex settings');
  assert.equal(existsSync(at('variant', '.codex/sessions')), false);
  assert.equal(existsSync(at('variant', '.claude/history.jsonl')), false);
  assert.equal(existsSync(at('variant', DATABASE)), false);
});

test("a second copy-in replaces the variant's copy with the project's, a directory as a whole", (testContext) => {
  const { at, write, read, succeed } = setUp(testContext);
  write('home', '.claude.json', 'first');
  write('home', '.claude/plugins/old.json', 'old');
  succeed('copy-in');
  write('variant', '.claude.json', 'changed by the variant');
  write('variant', '.claude/plugins/variant.json', 'added by the variant');
  write('home', '.claude.json', 'second');
  rmSync(at('home', '.claude/plugins/old.json'));
  write('home', '.claude/plugins/new.json', 'new');

  succeed('copy-in');

  assert.equal(read('variant', '.claude.json'), 'second');
  assert.equal(read('variant', '.claude/plugins/new.json'), 'new');
  assert.equal(existsSync(at('variant', '.claude/plugins/old.json')), false);
  assert.equal(existsSync(at('variant', '.claude/plugins/variant.json')), false);
});

test("a path the project does not have is left as it is in the variant", (testContext) => {
  const { write, read, succeed } = setUp(testContext);
  write('variant', '.codex/auth.json', 'made in the variant');
  write('variant', '.claude/plugins/own.json', 'own');
  succeed('copy-in');
  assert.equal(read('variant', '.codex/auth.json'), 'made in the variant');
  assert.equal(read('variant', '.claude/plugins/own.json'), 'own');
});

test("copy-back writes a login the variant changed or made, and leaves the project's when it did not", (
  testContext,
) => {
  const { at, write, read, succeed } = setUp(testContext);
  write('home', '.claude/.credentials.json', 'login 1');
  write('logs', '.codex/auth.json', 'codex 1');
  succeed('copy-in');
  // The variant renews one login, and another run renews the other.
  write('variant', '.claude/.credentials.json', 'login 2');
  chmodSync(at('variant', '.claude/.credentials.json'), 0o600);
  write('logs', '.codex/auth.json', 'codex 2');

  succeed('copy-back');

  assert.equal(read('home', '.claude/.credentials.json'), 'login 2');
  assert.equal(statSync(at('home', '.claude/.credentials.json')).mode & 0o777, 0o600);
  assert.equal(read('logs', '.codex/auth.json'), 'codex 2');

  // What was written once is not written again, so that a later login of another run stays.
  write('home', '.claude/.credentials.json', 'login 3');
  succeed('copy-back');
  assert.equal(read('home', '.claude/.credentials.json'), 'login 3');
});

test('copy-back writes a login made in a variant of a project that had none, with its directories', (testContext) => {
  const { write, read, succeed } = setUp(testContext);
  succeed('copy-in');
  write('variant', '.codex/auth.json', 'made in the variant');
  succeed('copy-back');
  assert.equal(read('logs', '.codex/auth.json'), 'made in the variant');
});

test('a login removed from the project is not brought back by an unchanged copy of a variant', (testContext) => {
  const { at, write, succeed } = setUp(testContext);
  write('logs', '.codex/auth.json', 'codex 1');
  succeed('copy-in');
  rmSync(at('logs', '.codex/auth.json'));
  succeed('copy-back');
  succeed('copy-in');
  succeed('copy-back');
  assert.equal(existsSync(at('logs', '.codex/auth.json')), false);
});

test("a change of a variant does not take the place of a later login of the project", (testContext) => {
  const { at, write, read, succeed } = setUp(testContext);
  write('logs', '.codex/auth.json', 'codex 1');
  changedAt(at('logs', '.codex/auth.json'), 0);
  succeed('copy-in');
  assert.equal(statSync(at('variant', '.codex/auth.json')).mtimeMs, statSync(at('logs', '.codex/auth.json')).mtimeMs);
  write('variant', '.codex/auth.json', 'renewed by the variant');
  changedAt(at('variant', '.codex/auth.json'), 10);
  write('logs', '.codex/auth.json', 'a later login');
  changedAt(at('logs', '.codex/auth.json'), 20);

  succeed('copy-back');

  assert.equal(read('logs', '.codex/auth.json'), 'a later login');
});

test("a login of a variant that is later than the project's takes its place, with its time", (testContext) => {
  const { at, write, read, succeed } = setUp(testContext);
  write('logs', '.codex/auth.json', 'codex 1');
  succeed('copy-in');
  write('logs', '.codex/auth.json', 'an earlier renewal');
  changedAt(at('logs', '.codex/auth.json'), 10);
  write('variant', '.codex/auth.json', 'a later login');
  changedAt(at('variant', '.codex/auth.json'), 20);

  succeed('copy-back');

  assert.equal(read('logs', '.codex/auth.json'), 'a later login');
  assert.equal(statSync(at('logs', '.codex/auth.json')).mtimeMs, statSync(at('variant', '.codex/auth.json')).mtimeMs);
});

// The logins of a variant whose container outlived its `run` are copied back at the next start of any run.
test('copy-back takes the logins of every variant that was given what the project shares', (testContext) => {
  const { at, read, succeed, variants } = setUp(testContext);
  succeed('copy-in');
  mkdirSync(join(variants, 'unmade'));
  writeFileSync(join(variants, 'unmade', '.claude.json'), 'no copy-in made this');
  writeFileSync(join(at('variant', ''), '.claude.json'), '{}');
  mkdirSync(dirname(at('variant', '.codex/auth.json')), { recursive: true });
  writeFileSync(at('variant', '.codex/auth.json'), 'made in another variant');

  const result = succeed('copy-back', SHARED, { key: 'task-0026-doc--later' });

  assert.equal(result.stderr, '');
  assert.equal(read('logs', '.codex/auth.json'), 'made in another variant');
});

test("another variant that cannot be copied back from is warned of, and the run's own refuses", (testContext) => {
  const { base, at, write, read, run, succeed } = setUp(testContext);
  succeed('copy-in');
  succeed('copy-in', SHARED, { key: 'task-0026-doc--later' });
  mkdirSync(dirname(at('variant', '.codex/auth.json')), { recursive: true });
  symlinkSync(join(base, 'outside'), at('variant', '.codex/auth.json'));
  write('logs', 'variants/task-0026-doc--later/.codex/auth.json', 'made in the later one');

  const other = succeed('copy-back', SHARED, { key: 'task-0026-doc--later' });
  const own = run('copy-back');

  assert.ok(other.stderr.includes(at('variant', '.codex/auth.json')), other.stderr);
  assert.equal(read('logs', '.codex/auth.json'), 'made in the later one');
  assert.equal(own.status, 1, own.stderr);
});

test('a setting that the project gave a variant and removed is removed from the variant', (testContext) => {
  const { at, write, read, succeed } = setUp(testContext);
  write('logs', '.codex/config.toml', 'model');
  write('home', '.claude/plugins/one.json', 'a plugin');
  succeed('copy-in');
  write('variant', '.claude.json', 'made in the variant');
  rmSync(at('logs', '.codex/config.toml'));
  rmSync(at('home', '.claude/plugins'), { recursive: true });

  succeed('copy-in');
  succeed('copy-in');

  assert.equal(existsSync(at('variant', '.codex/config.toml')), false);
  assert.equal(existsSync(at('variant', '.claude/plugins')), false);
  assert.equal(read('variant', '.claude.json'), 'made in the variant');
});

test("a login that a variant made goes to the project with its account and onboarding, and nothing else", (
  testContext,
) => {
  const { write, read, succeed } = setUp(testContext);
  write('home', '.claude.json', JSON.stringify({ theme: 'dark' }));
  succeed('copy-in');
  write('variant', '.claude/.credentials.json', 'made in the variant');
  const state = { theme: 'light', hasCompletedOnboarding: true, oauthAccount: { id: 'me' }, projects: {} };
  write('variant', '.claude.json', JSON.stringify(state));

  succeed('copy-back');

  assert.deepEqual(JSON.parse(read('home', '.claude.json')), {
    theme: 'dark',
    hasCompletedOnboarding: true,
    oauthAccount: { id: 'me' },
  });
});

// The login is written all the same, since the next copy-in replaces the variant's file anyway.
for (const side of ['variant', 'home']) {
  test(`a file of the account in ${side} that is no JSON is named and left, and the login goes`, (testContext) => {
    const { at, write, read, succeed } = setUp(testContext);
    write('home', '.claude.json', '{}');
    succeed('copy-in');
    write('variant', '.claude/.credentials.json', 'made in the variant');
    write('variant', '.claude.json', '{"oauthAccount": {}}');
    write(side, '.claude.json', 'no JSON');

    const result = succeed('copy-back');

    assert.ok(result.stderr.includes(at(side, '.claude.json')), result.stderr);
    assert.equal(read('home', '.claude/.credentials.json'), 'made in the variant');
    assert.equal(read(side, '.claude.json'), 'no JSON');
  });
}

test('a link at the file that keeps what a variant was given is refused, naming it', (testContext) => {
  const { base, run, state } = setUp(testContext);
  writeFileSync(join(base, 'outside'), '{}');
  symlinkSync(join(base, 'outside'), state);

  const result = run('copy-in');

  assert.equal(result.status, 1, result.stderr);
  assert.ok(result.stderr.includes(state), result.stderr);
});

// The helper's node is process 1 of each container, so its process id keeps no two apart.
test('two helpers of one process id make what they rename under different names', (testContext) => {
  const { base, write, succeed } = setUp(testContext);
  const renamed = join(base, 'renamed');
  const preload = join(base, 'preload.mjs');
  writeFileSync(
    preload,
    `import fs from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
Object.defineProperty(process, 'pid', { value: 1 });
const { renameSync, appendFileSync } = fs;
fs.renameSync = (from, to) => {
  appendFileSync(${JSON.stringify(renamed)}, from + '\\n');
  renameSync(from, to);
};
syncBuiltinESMExports();
`,
  );
  write('logs', '.codex/auth.json', 'codex 1');

  succeed('copy-in', SHARED, { node: ['--import', preload] });
  succeed('copy-in', SHARED, { node: ['--import', preload] });

  const names = readFileSync(renamed, 'utf-8').split('\n').filter(Boolean);
  assert.equal(new Set(names).size, names.length, names.join('\n'));
});

test("copy-back writes no settings, whatever the variant did to them", (testContext) => {
  const { at, write, read, succeed } = setUp(testContext);
  write('home', '.claude.json', 'project');
  succeed('copy-in');
  write('variant', '.claude.json', 'variant');
  write('variant', '.codex/config.toml', 'variant');
  succeed('copy-back');
  assert.equal(read('home', '.claude.json'), 'project');
  assert.equal(existsSync(at('logs', '.codex/config.toml')), false);
});

// A link at a shared path or above it, on either side, is neither followed nor copied, and the command names it.
for (const [what, command, root, link, target] of [
  ["the variant's login", 'copy-back', 'variant', '.codex/auth.json', 'file'],
  ['a directory above the variant\'s login', 'copy-back', 'variant', '.codex', 'directory'],
  ["the variant's settings", 'copy-in', 'variant', '.claude.json', 'file'],
  ["a directory above the variant's settings", 'copy-in', 'variant', '.claude', 'directory'],
  ["the project's login", 'copy-in', 'logs', '.codex/auth.json', 'file'],
  ["a directory above the project's login", 'copy-in', 'home', '.claude', 'directory'],
  ["the project's settings directory", 'copy-in', 'home', '.claude/plugins', 'directory'],
  ["the place a login is written back to", 'copy-back', 'logs', '.codex/auth.json', 'file'],
  ["a directory above it", 'copy-back', 'logs', '.codex', 'directory'],
  ["the project's database", 'copy-in', 'logs', DATABASE, 'file'],
  ["a file beside the variant's database", 'copy-in', 'variant', `${DATABASE}-wal`, 'file'],
  ["a file beside the project's database", 'copy-in', 'logs', `${DATABASE}-journal`, 'file'],
]) {
  test(`${command} fails naming a link at ${what}, and follows it nowhere`, (testContext) => {
    const { base, at, write, run, succeed } = setUp(testContext);
    write('home', '.claude.json', 'project');
    write('home', '.claude/.credentials.json', 'project');
    write('logs', '.codex/auth.json', 'project');
    makeDatabase(at('logs', DATABASE), { credential: ['one'] });
    succeed('copy-in');
    write('variant', '.codex/auth.json', 'changed by the variant');
    const outside = join(base, 'outside');
    if (target === 'directory') {
      mkdirSync(outside);
      writeFileSync(join(outside, 'auth.json'), 'outside');
      writeFileSync(join(outside, '.credentials.json'), 'outside');
    } else {
      writeFileSync(outside, 'outside');
    }
    const path = at(root, link);
    rmSync(path, { recursive: true, force: true });
    mkdirSync(dirname(path), { recursive: true });
    symlinkSync(outside, path);

    const result = run(command);

    assert.equal(result.status, 1, result.stderr);
    assert.ok(result.stderr.includes(path), result.stderr);
    assert.ok(lstatSync(path).isSymbolicLink(), 'the link is as it was');
    if (target === 'file') assert.equal(readFileSync(outside, 'utf-8'), 'outside');
    else assert.equal(readFileSync(join(outside, 'auth.json'), 'utf-8'), 'outside');
  });
}

// A database of OpenCode's shape: two tables of the login, a table of sessions with an index, and the table of the
// migrations, with `rows` of values in each table named.
function makeDatabase(path, rows = {}) {
  mkdirSync(dirname(path), { recursive: true });
  const database = new DatabaseSync(path);
  database.exec('PRAGMA journal_mode = WAL');
  database.exec('CREATE TABLE IF NOT EXISTS migration (id text PRIMARY KEY)');
  database.exec('CREATE TABLE IF NOT EXISTS account (id text PRIMARY KEY)');
  database.exec(
    'CREATE TABLE IF NOT EXISTS credential (id text PRIMARY KEY, ' +
      'account_id text REFERENCES account(id) ON DELETE CASCADE, ' +
      'integration_id text, value text, active integer, time_updated integer)',
  );
  database.exec(
    'CREATE TABLE IF NOT EXISTS account_state (id integer PRIMARY KEY, ' +
      'active_account_id text REFERENCES account(id) ON DELETE SET NULL)',
  );
  database.exec(
    'CREATE TABLE IF NOT EXISTS session (id text PRIMARY KEY, ' +
      'account_id text REFERENCES account(id) ON DELETE CASCADE)',
  );
  database.exec('CREATE INDEX IF NOT EXISTS session_account ON session (account_id)');
  for (const [table, values] of Object.entries(rows)) {
    for (const value of values) database.prepare(`INSERT INTO ${table} (id) VALUES (?)`).run(value);
  }
  database.close();
}

function ids(path, table) {
  const database = new DatabaseSync(path);
  const found = database.prepare(`SELECT id FROM ${table} ORDER BY id`).all().map(({ id }) => id);
  database.close();
  return found;
}

function rows(path, statement) {
  const database = new DatabaseSync(path);
  const found = database.prepare(statement).all().map((row) => Object.values(row));
  database.close();
  return found;
}

function schemaNames(path) {
  const database = new DatabaseSync(path);
  const found = database
    .prepare("SELECT name FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY name")
    .all()
    .map(({ name }) => name);
  database.close();
  return found;
}

function execute(path, statement) {
  const database = new DatabaseSync(path, { enableForeignKeyConstraints: false });
  database.exec(statement);
  database.close();
}

test("copy-in makes a variant's database with every table, the login and the migrations, and no session", (
  testContext,
) => {
  const { at, succeed } = setUp(testContext);
  makeDatabase(at('logs', DATABASE), {
    migration: ['m1', 'm2'],
    credential: ['key'],
    account: ['me'],
    session: ['secret session'],
  });

  succeed('copy-in');

  const made = at('variant', DATABASE);
  const tables = ['account', 'account_state', 'credential', 'migration', 'session', 'session_account'];
  assert.deepEqual(schemaNames(made), tables);
  assert.deepEqual(ids(made, 'migration'), ['m1', 'm2']);
  assert.deepEqual(ids(made, 'credential'), ['key']);
  assert.deepEqual(ids(made, 'account'), ['me']);
  assert.deepEqual(ids(made, 'session'), []);
  assert.equal(readFileSync(made).includes('secret session'), false);
});

test("a later copy-in replaces the login's rows and leaves the variant's sessions and migrations", (testContext) => {
  const { at, succeed } = setUp(testContext);
  const project = at('logs', DATABASE);
  const made = at('variant', DATABASE);
  makeDatabase(project, { migration: ['m1'], credential: ['old'], account: ['me'] });
  succeed('copy-in');
  execute(made, "INSERT INTO session (id, account_id) VALUES ('own', 'me')");
  execute(made, "INSERT INTO migration (id) VALUES ('m2')");
  execute(project, "DELETE FROM credential; INSERT INTO credential (id) VALUES ('new')");

  succeed('copy-in');

  assert.deepEqual(ids(made, 'credential'), ['new']);
  assert.deepEqual(ids(made, 'account'), ['me']);
  assert.deepEqual(ids(made, 'session'), ['own']);
  assert.deepEqual(ids(made, 'migration'), ['m1', 'm2']);
});

test('the rows are copied by the columns that both databases have', (testContext) => {
  const { at, succeed } = setUp(testContext);
  const project = at('logs', DATABASE);
  const made = at('variant', DATABASE);
  makeDatabase(project, { credential: ['key'] });
  makeDatabase(made);
  execute(project, 'ALTER TABLE credential ADD COLUMN newer text');
  execute(made, 'ALTER TABLE account ADD COLUMN newer text');
  execute(project, "INSERT INTO account (id) VALUES ('me')");

  succeed('copy-in');

  assert.deepEqual(ids(made, 'credential'), ['key']);
  assert.deepEqual(ids(made, 'account'), ['me']);
});

test('a project whose database holds no login leaves the login of the variant', (testContext) => {
  const { at, succeed } = setUp(testContext);
  makeDatabase(at('logs', DATABASE), { migration: ['m1'] });
  succeed('copy-in');
  execute(at('variant', DATABASE), "INSERT INTO credential (id) VALUES ('made in the variant')");
  succeed('copy-in');
  assert.deepEqual(ids(at('variant', DATABASE), 'credential'), ['made in the variant']);
});

test("a renewal of a login in a variant's database, which keeps its row's key, stays in the variant", (
  testContext,
) => {
  const { at, succeed } = setUp(testContext);
  const project = at('logs', DATABASE);
  makeDatabase(project, { credential: ['project'] });
  succeed('copy-in');
  execute(at('variant', DATABASE), "UPDATE credential SET value = 'renewed'");
  succeed('copy-back');
  assert.deepEqual(rows(project, 'SELECT id, value FROM credential'), [['project', null]]);
});

// A new login of OpenCode is a row of its own, which takes the place of the active one of its integration.
const login = (id, { integration = 'openai', active = 1, updated }) =>
  `INSERT INTO credential (id, integration_id, value, active, time_updated) ` +
  `VALUES ('${id}', '${integration}', '${id}', ${active}, ${updated})`;
const logins = (path) => rows(path, 'SELECT id, active FROM credential ORDER BY id');

test('copy-back adds a new login of a variant to the project, active where it is the latest of its integration', (
  testContext,
) => {
  const { at, succeed } = setUp(testContext);
  const project = at('logs', DATABASE);
  const made = at('variant', DATABASE);
  makeDatabase(project, { session: ['of the project'] });
  execute(project, login('first', { updated: 1 }));
  execute(project, login('other', { integration: 'anthropic', updated: 1 }));
  succeed('copy-in');
  execute(made, 'UPDATE credential SET active = 0');
  execute(made, login('second', { updated: 2 }));
  execute(made, "INSERT INTO session (id) VALUES ('of the variant')");

  succeed('copy-back');

  assert.deepEqual(logins(project), [['first', 0], ['other', 1], ['second', 1]]);
  assert.deepEqual(ids(project, 'session'), ['of the project']);
});

test("a new login of a variant that is older than the project's active one is added inactive", (testContext) => {
  const { at, succeed } = setUp(testContext);
  const project = at('logs', DATABASE);
  makeDatabase(project);
  execute(project, login('first', { updated: 1 }));
  succeed('copy-in');
  execute(at('variant', DATABASE), login('second', { updated: 2 }));
  execute(project, `UPDATE credential SET active = 0; ${login('third', { updated: 3 })}`);

  succeed('copy-back');

  assert.deepEqual(logins(project), [['first', 0], ['second', 0], ['third', 1]]);
});

test('a login that the project removed is not brought back from the database of a variant', (testContext) => {
  const { at, succeed } = setUp(testContext);
  const project = at('logs', DATABASE);
  makeDatabase(project, { credential: ['given'] });
  succeed('copy-in');
  execute(at('variant', DATABASE), "INSERT INTO credential (id) VALUES ('made')");
  succeed('copy-back');
  execute(project, 'DELETE FROM credential');
  succeed('copy-back');
  succeed('copy-in');
  succeed('copy-back');
  assert.deepEqual(ids(project, 'credential'), []);
});

test('a first login in a variant makes the database of the project, with no session, readable by its owner', (
  testContext,
) => {
  const { at, succeed } = setUp(testContext);
  succeed('copy-in');
  makeDatabase(at('variant', DATABASE), { migration: ['m1'], session: ['secret session'] });
  execute(at('variant', DATABASE), "INSERT INTO account (id) VALUES ('me')");
  execute(at('variant', DATABASE), "INSERT INTO account_state VALUES (1, 'me')");

  succeed('copy-back');

  const project = at('logs', DATABASE);
  assert.deepEqual(ids(project, 'migration'), ['m1']);
  assert.deepEqual(ids(project, 'account'), ['me']);
  assert.deepEqual(rows(project, 'SELECT active_account_id FROM account_state'), [['me']]);
  assert.deepEqual(ids(project, 'session'), []);
  assert.equal(statSync(project).mode & 0o777, 0o600);
});

test('a new account that a variant logs in to is the active one of the project', (testContext) => {
  const { at, succeed } = setUp(testContext);
  const project = at('logs', DATABASE);
  const made = at('variant', DATABASE);
  makeDatabase(project, { account: ['first'] });
  execute(project, "INSERT INTO account_state VALUES (1, 'first')");
  succeed('copy-in');
  execute(made, "INSERT INTO account (id) VALUES ('second'); UPDATE account_state SET active_account_id = 'second'");

  succeed('copy-back');

  assert.deepEqual(ids(project, 'account'), ['first', 'second']);
  assert.deepEqual(rows(project, 'SELECT active_account_id FROM account_state'), [['second']]);
});

test("the database a variant gets is readable by its owner alone", (testContext) => {
  const { at, succeed } = setUp(testContext);
  makeDatabase(at('logs', DATABASE), { credential: ['key'] });
  succeed('copy-in');
  assert.equal(statSync(at('variant', DATABASE)).mode & 0o777, 0o600);
});

test("a pipe at a variant's database is refused and not opened", (testContext) => {
  const { at, run, succeed } = setUp(testContext);
  succeed('copy-in');
  mkdirSync(dirname(at('variant', DATABASE)), { recursive: true });
  assert.equal(spawnSync('mkfifo', [at('variant', DATABASE)]).status, 0);

  const result = run('copy-back');

  assert.equal(result.status, 1, result.stderr);
  assert.ok(result.stderr.includes(at('variant', DATABASE)), result.stderr);
});

test('a database that cannot be opened is named', (testContext) => {
  const { at, run } = setUp(testContext);
  mkdirSync(at('logs', DATABASE), { recursive: true });
  const result = run('copy-in');
  assert.equal(result.status, 1, result.stderr);
  assert.ok(result.stderr.includes(at('logs', DATABASE)), result.stderr);
});

test('a project without the database makes none in the variant, and one the variant made is left', (testContext) => {
  const { at, succeed } = setUp(testContext);
  succeed('copy-in');
  assert.equal(existsSync(at('variant', DATABASE)), false);
  makeDatabase(at('variant', DATABASE), { credential: ['own'] });
  succeed('copy-in');
  assert.deepEqual(ids(at('variant', DATABASE), 'credential'), ['own']);
  assert.equal(existsSync(at('logs', DATABASE)), false);
});

// The logins of OpenCode's console, whose rows are told apart by two columns and have no integration.
const CONSOLE_LOGINS = [
  `log-directory=${dirname(DATABASE)}`,
  `database-login=${DATABASE}:control_account`,
];
const consoleLogin = (email, { url = 'https://one.example', active = 1, updated }) =>
  `INSERT INTO control_account VALUES ('${email}', '${url}', 'token', ${active}, ${updated})`;
const consoleLogins = (path) => rows(path, 'SELECT email, url, active FROM control_account ORDER BY email, url');

function makeConsoleDatabase(path) {
  makeDatabase(path);
  execute(
    path,
    'CREATE TABLE control_account (email text NOT NULL, url text NOT NULL, access_token text, ' +
      'active integer NOT NULL, time_updated integer NOT NULL, PRIMARY KEY(email, url))',
  );
}

test("a variant's new login without an integration is active only where the project has no later one", (
  testContext,
) => {
  const { at, succeed } = setUp(testContext);
  const project = at('logs', DATABASE);
  const made = at('variant', DATABASE);
  makeConsoleDatabase(project);
  execute(project, consoleLogin('a', { updated: 1 }));
  succeed('copy-in', CONSOLE_LOGINS);
  execute(made, `UPDATE control_account SET active = 0; ${consoleLogin('b', { updated: 2 })}`);
  execute(project, `UPDATE control_account SET active = 0; ${consoleLogin('c', { updated: 3 })}`);

  succeed('copy-back', CONSOLE_LOGINS);

  assert.deepEqual(consoleLogins(project), [
    ['a', 'https://one.example', 0],
    ['b', 'https://one.example', 0],
    ['c', 'https://one.example', 1],
  ]);

  // The same address at another server is another login, and the latest.
  execute(made, consoleLogin('a', { url: 'https://two.example', updated: 4 }));
  succeed('copy-back', CONSOLE_LOGINS);

  assert.deepEqual(consoleLogins(project), [
    ['a', 'https://one.example', 0],
    ['a', 'https://two.example', 1],
    ['b', 'https://one.example', 0],
    ['c', 'https://one.example', 0],
  ]);
});

// The options of a run of the script in which `code` has changed functions of `fs` before it is loaded.
function preloaded(base, code) {
  const preload = join(base, 'preload.mjs');
  writeFileSync(
    preload,
    `import fs from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
${code}
syncBuiltinESMExports();
`,
  );
  return { node: ['--import', pathToFileURL(preload).href] };
}

// Runs `winner`, a database, into the place of `path` right before the script puts its own there.
function contending(base, path, winner) {
  return preloaded(
    base,
    `for (const name of ['linkSync', 'renameSync']) {
  const real = fs[name];
  fs[name] = (from, to) => {
    if (to === ${JSON.stringify(path)}) {
      fs.copyFileSync(${JSON.stringify(winner)}, to, fs.constants.COPYFILE_EXCL);
    }
    return real(from, to);
  };
}`,
  );
}

test('a database that another run makes while a variant makes the project one stays, and gets the login', (
  testContext,
) => {
  const { base, at, succeed } = setUp(testContext);
  succeed('copy-in');
  makeDatabase(at('variant', DATABASE), { credential: ['of the variant'] });
  const winner = join(base, 'winner.db');
  makeDatabase(winner, { credential: ['of the other run'], session: ['of the other run'] });
  const project = at('logs', DATABASE);

  succeed('copy-back', SHARED, contending(base, project, winner));

  assert.deepEqual(ids(project, 'credential'), ['of the other run', 'of the variant']);
  assert.deepEqual(ids(project, 'session'), ['of the other run']);
});

// As on a file system that has no hard links, which must not pass for another run's database.
test('a database that cannot take its place for another reason than being there is named, and none is made', (
  testContext,
) => {
  const { base, at, run, succeed } = setUp(testContext);
  succeed('copy-in');
  makeDatabase(at('variant', DATABASE), { credential: ['of the variant'] });
  const unlinked = preloaded(
    base,
    `fs.linkSync = () => {
  throw Object.assign(new Error('EPERM: operation not permitted, link'), { code: 'EPERM' });
};`,
  );

  const result = run('copy-back', SHARED, unlinked);

  assert.equal(result.status, 1, result.stderr);
  assert.ok(result.stderr.includes(`the database ${at('logs', DATABASE)} could not be made: EPERM`), result.stderr);
  assert.deepEqual(readdirSync(dirname(at('logs', DATABASE))), []);
});

test("a project's database that is none is named at a variant's first copy-in, which makes nothing", (testContext) => {
  const { at, write, run } = setUp(testContext);
  write('logs', DATABASE, 'no database, and long enough to be read as the header of one, which it is not');

  const result = run('copy-in');

  assert.equal(result.status, 1, result.stderr);
  assert.ok(result.stderr.includes(`the database ${at('logs', DATABASE)} failed`), result.stderr);
  assert.ok(!result.stderr.includes('.variant-home-'), result.stderr);
});

// SQLite would read it into a database made in the place of the one that is gone.
test('a file left beside a database that is gone is refused, naming it, and stays', (testContext) => {
  const { at, write, run, succeed } = setUp(testContext);
  succeed('copy-in');
  makeDatabase(at('variant', DATABASE), { credential: ['of the variant'] });
  write('logs', `${DATABASE}-wal`, 'left behind');

  const result = run('copy-back');

  assert.equal(result.status, 1, result.stderr);
  assert.ok(result.stderr.includes(at('logs', `${DATABASE}-wal`)), result.stderr);
  assert.ok(!result.stderr.includes(at('variant', DATABASE)), result.stderr);
  assert.equal(existsSync(at('logs', `${DATABASE}-wal`)), true);
  assert.equal(existsSync(at('logs', DATABASE)), false);
});

test("a project's database that is none is named, and the variant's is not", (testContext) => {
  const { at, write, run, succeed } = setUp(testContext);
  succeed('copy-in');
  makeDatabase(at('variant', DATABASE), { credential: ['of the variant'] });
  write('logs', DATABASE, 'no database, and long enough to be read as the header of one, which it is not');

  const result = run('copy-back');

  assert.equal(result.status, 1, result.stderr);
  assert.ok(result.stderr.includes(`the database ${at('logs', DATABASE)} failed`), result.stderr);
  assert.ok(!result.stderr.includes(at('variant', DATABASE)), result.stderr);
});

test('a command or an argument it does not take prints its usage and exits 2', (testContext) => {
  const { run } = setUp(testContext);
  for (const result of [run('copy-over'), run('copy-in', ['login'])]) {
    assert.equal(result.status, 2, result.stderr);
    assert.match(result.stderr, /^usage: node variant-home\.mjs /);
  }
});

// A branch may be as long as the name of the directory of its variant's home allows.
test('a variant of a long branch is given the logins and has its own copied back', (testContext) => {
  const { base, write, read, succeed } = setUp(testContext);
  const key = `task-0026-${'d'.repeat(239)}--opus`;
  assert.equal(key.length, 255);
  mkdirSync(join(base, 'logs', 'variants', key));
  write('logs', '.codex/auth.json', 'codex 1');
  succeed('copy-in', SHARED, { key });
  const made = join(base, 'logs', 'variants', key, '.codex', 'auth.json');
  assert.equal(readFileSync(made, 'utf-8'), 'codex 1');
  writeFileSync(made, 'codex 2');

  succeed('copy-back', SHARED, { key });

  assert.equal(read('logs', '.codex/auth.json'), 'codex 2');
});

// Every start copies back, so it may find a login that is under way, with its credentials written and not its account.
for (const [found, content] of [
  ['is not there yet', undefined],
  ['holds no account yet', '{"numStartups":1}'],
  ['is half written', '{"oauthAccount":'],
]) {
  test(`the account of a login is taken later when the variant's .claude.json ${found}`, (testContext) => {
    const { write, read, succeed } = setUp(testContext);
    succeed('copy-in');
    write('variant', '.claude/.credentials.json', 'made in the variant');
    if (content !== undefined) write('variant', '.claude.json', content);
    succeed('copy-back');
    assert.equal(read('home', '.claude/.credentials.json'), 'made in the variant');
    write('variant', '.claude.json', '{"oauthAccount":{"id":"me"},"hasCompletedOnboarding":true}');

    succeed('copy-back');

    assert.deepEqual(JSON.parse(read('home', '.claude.json')), {
      oauthAccount: { id: 'me' },
      hasCompletedOnboarding: true,
    });
  });
}

test('an account that comes late is not taken once the project has another login', (testContext) => {
  const { at, write, read, succeed } = setUp(testContext);
  succeed('copy-in');
  write('variant', '.claude/.credentials.json', 'made in the variant');
  succeed('copy-back');
  write('home', '.claude/.credentials.json', 'a later login');
  changedAt(at('home', '.claude/.credentials.json'), 1000);
  write('home', '.claude.json', '{"numStartups":2}');
  write('variant', '.claude.json', '{"oauthAccount":{"id":"me"}}');

  succeed('copy-back');

  assert.equal(read('home', '.claude.json'), '{"numStartups":2}');
  assert.equal(read('home', '.claude/.credentials.json'), 'a later login');
});

test('an account taken once is not written again', (testContext) => {
  const { write, read, succeed } = setUp(testContext);
  succeed('copy-in');
  write('variant', '.claude/.credentials.json', 'made in the variant');
  write('variant', '.claude.json', '{"oauthAccount":{"id":"me"}}');
  succeed('copy-back');
  write('home', '.claude.json', '{"oauthAccount":{"id":"me","plan":"newer"}}');

  succeed('copy-back');

  assert.equal(read('home', '.claude.json'), '{"oauthAccount":{"id":"me","plan":"newer"}}');
});

test('the image holds the script at the path the wrapper runs it from', () => {
  const dockerfile = readFileSync(new URL('../container/Dockerfile', import.meta.url), 'utf-8');

  assert.match(dockerfile, /^COPY \$\{KIT_CONTAINER\}\/variant-home\.mjs \/usr\/local\/lib\/agentrite\/$/m);
});
