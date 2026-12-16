// What a variant of a unit shares with the project's other runs, carried between the places those runs keep it, the
// home volume and the project's log directory, and the variant's own directory, which is its home. The wrapper runs
// this in a container that mounts those alone, so a link that a run made leads nowhere else. It lives in container/
// because the image build reads only that directory of the installed kit.
//
// Usage: node variant-home.mjs copy-in home=<directory> logs=<directory> variant=<directory> state=<file> [<shared>]...
//    or: node variant-home.mjs copy-back home=<directory> logs=<directory> variants=<directory> states=<directory>
//            [own=<variant>] [<shared>]...
// <shared> is log-directory=<path>, login=<path>, settings=<path>, database-login=<path>:<table>,... or
// login-state=<login>:<path>:<key>,..., each path relative to a home. A path is in the log directory when it lies in a
// log directory, and in the home volume otherwise.
//
// `copy-in` copies the logins and settings the project has into the variant, and the login rows of its databases, and
// removes the settings it once gave the variant that the project no longer has. `copy-back` takes from every variant,
// by what <file> keeps that it was given, the logins it made or changed. It prints nothing and exits 0, names what it
// refuses and exits 1, and exits 2 for wrong arguments. A variant other than `own` that cannot be copied back from is
// named and passed over, so that no variant stands in the way of another's run.

import { createHash, randomUUID } from 'node:crypto';
import {
  chmodSync,
  cpSync,
  linkSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  utimesSync,
  writeFileSync,
} from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const USAGE =
  'usage: node variant-home.mjs copy-in home=<directory> logs=<directory> variant=<directory> state=<file> ' +
  '[<shared>]...\n' +
  '   or: node variant-home.mjs copy-back home=<directory> logs=<directory> variants=<directory> ' +
  'states=<directory> [own=<variant>] [<shared>]...';

// The roots each command is given, and those it may be given.
const ROOTS = {
  'copy-in': { needed: ['home', 'logs', 'variant', 'state'], optional: [] },
  'copy-back': { needed: ['home', 'logs', 'variants', 'states'], optional: ['own'] },
};
const LISTS = ['log-directory', 'login', 'settings', 'database-login', 'login-state'];

// The files SQLite keeps beside a database, which it reads and writes with it.
const BESIDE_A_DATABASE = ['-wal', '-shm', '-journal'];
// Where a database records the migrations it has had. Without its rows OpenCode would run them again on the tables a
// new database already has.
const MIGRATIONS = 'migration';
// How long to wait for a database that a run holds a lock of.
const BUSY_MILLISECONDS = 10000;

/**
 * @typedef {{
 *   home: string,
 *   logs: string,
 *   variant: string,
 *   state: string,
 *   variants: string,
 *   states: string,
 *   own?: string,
 *   'log-directory': string[],
 *   login: string[],
 *   settings: string[],
 *   'database-login': string[],
 *   'login-state': string[],
 * }} Arguments
 */

/**
 * What a variant was given of the project: the hash of each login file as the variant last had it of the project, the
 * keys of the login rows it had of the project, by `<path>:<table>`, the settings, and the login files it wrote to the
 * project whose account is still to follow.
 *
 * @typedef {{
 *   logins: Record<string, string>,
 *   rows: Record<string, string[]>,
 *   settings: string[],
 *   accountsAwaited: string[],
 * }} State
 */

/** @returns {State} */
const emptyState = () => ({ logins: {}, rows: {}, settings: [], accountsAwaited: [] });

/**
 * The arguments after the command, or undefined when they are not of the form of the usage.
 *
 * @param {string} command
 * @param {string[]} words
 * @returns {Arguments | undefined}
 */
function parseArguments(command, words) {
  if (!Object.hasOwn(ROOTS, command)) return undefined;
  const { needed, optional } = ROOTS[command];
  const roots = /** @type {Record<string, string>} */ ({});
  const lists = /** @type {Record<string, string[]>} */ (Object.fromEntries(LISTS.map((name) => [name, []])));
  for (const word of words) {
    const separator = word.indexOf('=');
    const name = word.slice(0, separator);
    const value = word.slice(separator + 1);
    if (separator < 1 || value === '') return undefined;
    if (needed.includes(name) || optional.includes(name)) roots[name] = value;
    else if (LISTS.includes(name)) lists[name].push(value);
    else return undefined;
  }
  if (!needed.every((name) => name in roots)) return undefined;
  return /** @type {Arguments} */ ({ ...roots, ...lists });
}

/**
 * What is at `path` below `root`, or undefined when nothing is. Refuses a link at it or above it, since what a run
 * wrote there would otherwise choose what is read or written.
 *
 * @param {string} root
 * @param {string} path
 * @returns {import('node:fs').Stats | undefined}
 */
function statBelow(root, path) {
  let current = root;
  let found;
  for (const component of path.split('/')) {
    if (found && !found.isDirectory()) throw new Error(`${current} is not a directory. Remove it and start again.`);
    current = join(current, component);
    found = lstatSync(current, { throwIfNoEntry: false });
    if (!found) return undefined;
    if (found.isSymbolicLink()) {
      throw new Error(`${current} is a symbolic link, which the sandbox does not follow. Remove it and start again.`);
    }
  }
  return found;
}

/**
 * The directory of the project that holds `path`: the log directory for a path in a log directory, and the home volume
 * otherwise.
 *
 * @param {Arguments} given
 * @param {string} path
 * @returns {string}
 */
function projectRootOf(given, path) {
  const logged = given['log-directory'].some((directory) => path === directory || path.startsWith(`${directory}/`));
  return logged ? given.logs : given.home;
}

// A name beside `path` for what is made before it takes the place of `path`, a short one of its own, since the name of
// `path` may be as long as a name may be. Each helper is process 1 of its container, so it is told apart by chance.
const madeBeside = (path) => join(dirname(path), `.variant-home-${randomUUID()}`);

const hashOf = (content) => createHash('sha256').update(content).digest('hex');

// Puts `content` at `path` by a rename, so that no run reads it half written, with the times of `times` when given.
function writeWhole(path, content, mode, times) {
  mkdirSync(dirname(path), { recursive: true });
  const made = madeBeside(path);
  writeFileSync(made, content, { flag: 'wx', mode });
  // The mode of the call above is cut by the umask.
  chmodSync(made, mode);
  if (times) utimesSync(made, times.atime, times.mtime);
  renameSync(made, path);
}

function replaceDirectory(source, path) {
  mkdirSync(dirname(path), { recursive: true });
  const made = madeBeside(path);
  cpSync(source, made, { recursive: true, verbatimSymlinks: true });
  rmSync(path, { recursive: true, force: true });
  renameSync(made, path);
}

// The regular file at `path` below `root`, or undefined when nothing is there. Anything else is refused, since reading
// a pipe would never end.
function readFileBelow(root, path) {
  const found = statBelow(root, path);
  if (!found) return undefined;
  if (!found.isFile()) throw new Error(`${join(root, path)} is not a regular file. Remove it and start again.`);
  return { content: readFileSync(join(root, path)), mode: found.mode & 0o777, atime: found.atime, mtime: found.mtime };
}

// The JSON at `path` below `root`, or undefined when nothing is there.
function readJsonBelow(root, path) {
  const file = readFileBelow(root, path);
  if (!file) return undefined;
  try {
    return { value: JSON.parse(file.content.toString('utf-8')), mode: file.mode };
  } catch (error) {
    throw new Error(`${join(root, path)} could not be read: ${error.message}`);
  }
}

// As `readJsonBelow`, but a file that is no JSON is said and has no value: it must not keep a login from going back, or
// a variant from starting.
function readJsonOrSay(root, path) {
  try {
    return readJsonBelow(root, path);
  } catch (error) {
    if (!statBelow(root, path)?.isFile()) throw error;
    console.error(`variant-home.mjs: ${error.message}. No account of the login was taken from or to it.`);
    return { value: undefined };
  }
}

// The root and the path below it of a file that keeps a state, so that its directory is looked at for a link too.
const stateFile = (path) => [dirname(dirname(path)), join(basename(dirname(path)), basename(path))];

/**
 * @param {string} path
 * @returns {State | undefined}
 */
function readState(path) {
  const kept = readJsonBelow(...stateFile(path));
  return kept && { ...emptyState(), ...kept.value };
}

/**
 * Runs `copy` over the state kept at `path`, and keeps the state also when a later path fails, so that a login written
 * once is not written again. A state that `copy` leaves as it was is not written, since another run may have.
 *
 * @param {string} path
 * @param {State} state
 * @param {() => void} copy
 */
function keepingState(path, state, copy) {
  const before = JSON.stringify(state);
  try {
    copy();
  } finally {
    const after = JSON.stringify(state);
    if (after !== before || !statBelow(...stateFile(path))) writeWhole(path, `${after}\n`, 0o644);
  }
}

// Copies the file or directory at `path` below `root` into the variant, and returns the hash of a file it copied.
function copyPath(root, variant, path) {
  if (statBelow(root, path).isDirectory()) {
    replaceDirectory(join(root, path), join(variant, path));
    return undefined;
  }
  const { content, mode, ...times } = readFileBelow(root, path);
  writeWhole(join(variant, path), content, mode, times);
  return hashOf(content);
}

// A login the project does not have stays as the variant has it.
function copyLoginIn(given, state, path) {
  const root = projectRootOf(given, path);
  const found = statBelow(root, path);
  statBelow(given.variant, path);
  if (!found) return;
  const hash = copyPath(root, given.variant, path);
  if (hash) state.logins[path] = hash;
}

// A setting the project does not have is removed where the project gave it, and stays where the variant made it.
function copySettingsIn(given, state, path) {
  const root = projectRootOf(given, path);
  const found = statBelow(root, path);
  statBelow(given.variant, path);
  const wasGiven = state.settings.includes(path);
  if (found) {
    copyPath(root, given.variant, path);
    if (!wasGiven) state.settings.push(path);
  } else if (wasGiven) {
    rmSync(join(given.variant, path), { recursive: true, force: true });
    state.settings = state.settings.filter((other) => other !== path);
  }
}

const quoted = (name) => `"${name.replaceAll('"', '""')}"`;

// A view of a table's name is not the table, and is not read.
const hasTable = (database, table) =>
  Boolean(database.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(table));

const columnInfoOf = (database, table) => database.prepare(`PRAGMA table_info(${quoted(table)})`).all();

const columnsOf = (database, table) => columnInfoOf(database, table).map(({ name }) => String(name));

const primaryKeyOf = (database, table) =>
  columnInfoOf(database, table)
    .filter(({ pk }) => Number(pk) > 0)
    .map(({ name }) => String(name));

// The columns that tell one login from another: the primary key, and what the row points to, so that the row of the
// active account is another one once it points to another account.
function keyColumnsOf(database, table) {
  const pointed = database.prepare(`PRAGMA foreign_key_list(${quoted(table)})`).all();
  const columns = [...new Set([...primaryKeyOf(database, table), ...pointed.map(({ from }) => String(from))])];
  return columns.length > 0 ? columns : columnsOf(database, table);
}

const keyOf = (row, columns) => JSON.stringify(columns.map((column) => String(row[column])));

// The rows of `table`, with their integers as they are, however large.
function rowsOf(database, table, columns, where = '', values = []) {
  const select = database.prepare(`SELECT ${columns.map(quoted).join(', ')} FROM ${quoted(table)} ${where}`);
  select.setReadBigInts(true);
  return select.all(...values);
}

function insertRow(database, table, row, verb = 'INSERT') {
  const columns = Object.keys(row);
  database
    .prepare(
      `${verb} INTO ${quoted(table)} (${columns.map(quoted).join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`,
    )
    .run(...columns.map((column) => row[column]));
}

const commonColumns = (source, target, table) => {
  const theirs = columnsOf(source, table);
  return columnsOf(target, table).filter((column) => theirs.includes(column));
};

// Replaces the rows of `table` in `target` with those of `source`, by the columns both have.
function replaceRows(source, target, table) {
  const columns = commonColumns(source, target, table);
  if (columns.length === 0) return;
  target.exec(`DELETE FROM ${quoted(table)}`);
  for (const row of rowsOf(source, table, columns)) insertRow(target, table, row);
}

// Opens the database at `path` for `use`, and names it in what fails.
function withDatabase(path, options, use) {
  let database;
  try {
    // The foreign keys are off, since replacing an account would otherwise delete what refers to it.
    database = new DatabaseSync(path, { enableForeignKeyConstraints: false, timeout: BUSY_MILLISECONDS, ...options });
    return use(database);
  } catch (error) {
    if (error instanceof DatabaseFailure) throw error;
    throw new DatabaseFailure(`the database ${path} failed: ${error.message}`);
  } finally {
    database?.close();
  }
}

// A failure that names its database, or its file, so that one around it does not name another.
class DatabaseFailure extends Error {}

// SQLite would read into a new database what is left beside the place of one that is gone. The files are looked for
// before the database, which a run that makes one makes first.
function refuseLeftOfADatabase(path) {
  const left = BESIDE_A_DATABASE.map((suffix) => `${path}${suffix}`).find((file) =>
    lstatSync(file, { throwIfNoEntry: false }),
  );
  if (left && !lstatSync(path, { throwIfNoEntry: false })) {
    throw new DatabaseFailure(`${left} is left of a database that is gone. Remove it and start again.`);
  }
}

// Puts `made` at `path` unless something is there, which a rename would replace.
function publishUnlessThere(made, path) {
  try {
    linkSync(made, path);
  } catch (error) {
    if (error.code !== 'EEXIST') throw new DatabaseFailure(`the database ${path} could not be made: ${error.message}`);
  } finally {
    rmSync(made);
  }
}

// Makes at `path` a database with the tables and indexes of `source`, its migrations and no other row, which its owner
// alone reads, since it is to hold a login. A database that another run made meanwhile stays.
function makeDatabaseLike(source, path) {
  refuseLeftOfADatabase(path);
  // Read before the database is made, so that a source that cannot be read is the one named.
  const schema = source
    .prepare(
      "SELECT sql FROM sqlite_master WHERE type IN ('table', 'index') AND sql IS NOT NULL " +
        "AND name NOT LIKE 'sqlite_%' ORDER BY type = 'index'",
    )
    .all();
  const migrations = hasTable(source, MIGRATIONS) ? rowsOf(source, MIGRATIONS, columnsOf(source, MIGRATIONS)) : [];
  const made = madeBeside(path);
  mkdirSync(dirname(path), { recursive: true });
  withDatabase(made, {}, (database) => {
    chmodSync(made, 0o600);
    // One statement each, so that a schema holds no second one.
    for (const { sql } of schema) database.prepare(String(sql)).run();
    for (const row of migrations) insertRow(database, MIGRATIONS, row);
  });
  publishUnlessThere(made, path);
}

// Refuses a link, and anything else that is no regular file, at the database at `path` below `root` or at a file
// beside it, since opening a pipe would never end.
function statDatabase(root, path) {
  const [found] = ['', ...BESIDE_A_DATABASE].map((suffix) => {
    const file = `${path}${suffix}`;
    const there = statBelow(root, file);
    if (there && !there.isFile()) {
      throw new Error(`${join(root, file)} is not a regular file. Remove it and start again.`);
    }
    return there;
  });
  return found;
}

const transaction = (database, change) => {
  database.exec('BEGIN IMMEDIATE');
  change();
  database.exec('COMMIT');
};

const remember = (state, entry, keys) => {
  state.rows[entry] = [...new Set([...(state.rows[entry] ?? []), ...keys])];
};

/**
 * Puts the login rows of the project's database, where it has any, in the place of those of the variant's, which is
 * made when it is missing, and keeps their keys.
 *
 * @param {Arguments} given
 * @param {State} state
 * @param {string} entry `<path>:<table>,...`
 */
function copyDatabaseLoginIn(given, state, entry) {
  const [path, tables] = entry.split(':');
  const root = projectRootOf(given, path);
  const found = statDatabase(root, path);
  statDatabase(given.variant, path);
  if (!found) return;
  const target = join(given.variant, path);
  withDatabase(join(root, path), { readOnly: true }, (source) => {
    if (!statBelow(given.variant, path)) makeDatabaseLike(source, target);
    const present = tables.split(',').filter((table) => hasTable(source, table));
    if (!present.some((table) => source.prepare(`SELECT 1 FROM ${quoted(table)} LIMIT 1`).get())) return;
    withDatabase(target, {}, (database) =>
      transaction(database, () => present.forEach((table) => replaceRows(source, database, table))),
    );
    for (const table of present) {
      const columns = keyColumnsOf(source, table);
      const keys = rowsOf(source, table, columns).map((row) => keyOf(row, columns));
      remember(state, `${path}:${table}`, keys);
    }
  });
}

// An active row makes the others of its integration inactive, unless one of them is later, which then stays the active
// one.
function takingItsTurn(database, table, row) {
  if (!('active' in row) || Number(row.active) !== 1) return row;
  const scoped = 'integration_id' in row;
  const where = `WHERE active = 1${scoped ? ' AND integration_id IS ?' : ''}`;
  const values = scoped ? [row.integration_id] : [];
  const later =
    'time_updated' in row &&
    database.prepare(`SELECT 1 FROM ${quoted(table)} ${where} AND time_updated > ?`).get(...values, row.time_updated);
  if (later) return { ...row, active: 0 };
  database.prepare(`UPDATE ${quoted(table)} SET active = 0 ${where}`).run(...values);
  return row;
}

// Adds a row that a variant made to the project, unless the project has it already.
function addRow(database, table, row, keyColumns) {
  const primary = primaryKeyOf(database, table);
  if (primary.length > 0) {
    const where = `WHERE ${primary.map((column) => `${quoted(column)} IS ?`).join(' AND ')}`;
    const values = primary.map((column) => row[column]);
    const [existing] = rowsOf(database, table, keyColumns, where, values);
    if (existing && keyOf(existing, keyColumns) === keyOf(row, keyColumns)) return;
  }
  insertRow(database, table, takingItsTurn(database, table, row), 'INSERT OR REPLACE');
}

// The rows of the login's tables of `source` whose keys the project never gave the variant, as a new login makes them.
// A renewal keeps the key of its row.
function newRows(source, state, path, tables) {
  return tables
    .filter((table) => hasTable(source, table))
    .map((table) => {
      const keyColumns = keyColumnsOf(source, table);
      const known = new Set(state.rows[`${path}:${table}`] ?? []);
      const all = rowsOf(source, table, columnsOf(source, table));
      return { table, keyColumns, rows: all.filter((row) => !known.has(keyOf(row, keyColumns))) };
    })
    .filter(({ rows }) => rows.length > 0);
}

// Adds the logins that a variant made in its database to the project's, which is made when it is missing.
function copyDatabaseLoginBack(given, variant, state, entry) {
  const [path, tables] = entry.split(':');
  const root = projectRootOf(given, path);
  if (!statDatabase(variant, path)) return;
  statDatabase(root, path);
  const target = join(root, path);
  withDatabase(join(variant, path), { readOnly: true }, (source) => {
    const made = newRows(source, state, path, tables.split(','));
    if (made.length === 0) return;
    if (!statBelow(root, path)) makeDatabaseLike(source, target);
    withDatabase(target, {}, (database) =>
      transaction(database, () => {
        for (const { table, keyColumns, rows } of made) {
          const columns = columnsOf(database, table);
          for (const row of rows) {
            const common = Object.fromEntries(Object.entries(row).filter(([column]) => columns.includes(column)));
            addRow(database, table, common, keyColumns);
          }
        }
      }),
    );
    for (const { table, keyColumns, rows } of made) {
      remember(state, `${path}:${table}`, rows.map((row) => keyOf(row, keyColumns)));
    }
  });
}

/**
 * @param {Arguments} given
 */
function copyIn(given) {
  const state = readState(given.state) ?? emptyState();
  keepingState(given.state, state, () => {
    for (const path of given.login) copyLoginIn(given, state, path);
    for (const path of given.settings) copySettingsIn(given, state, path);
    for (const entry of given['database-login']) copyDatabaseLoginIn(given, state, entry);
  });
}

// Copies the keys that say whose the login of `login` is, from the variant's file to the project's, and tells whether
// none is left to copy later. The first key is the account, which a login that is under way has not written yet.
function copyAccountBack(given, variant, login) {
  let complete = true;
  for (const entry of given['login-state']) {
    const [of, path, keys] = entry.split(':');
    if (of !== login) continue;
    const root = projectRootOf(given, path);
    const made = readJsonOrSay(variant, path);
    const kept = readJsonOrSay(root, path);
    const names = keys.split(',');
    if (!made?.value || !Object.hasOwn(made.value, names[0]) || (kept && !kept.value)) {
      complete = false;
      continue;
    }
    const carried = names.filter((key) => Object.hasOwn(made.value, key));
    const value = { ...kept?.value, ...Object.fromEntries(carried.map((key) => [key, made.value[key]])) };
    writeWhole(join(root, path), `${JSON.stringify(value, null, 2)}\n`, kept?.mode ?? 0o600);
  }
  return complete;
}

// Writes a login file that the variant made or changed to the project, unless the project's changed later. Its account
// follows, also on a later copy back, while the project's login is still the one written.
function copyLoginBack(given, variant, state, path) {
  const login = readFileBelow(variant, path);
  if (!login) return;
  const hash = hashOf(login.content);
  const root = projectRootOf(given, path);
  const kept = readFileBelow(root, path);
  let keptHash = kept && hashOf(kept.content);
  if (hash !== state.logins[path]) {
    const superseded = kept && keptHash !== state.logins[path] && kept.mtime >= login.mtime;
    if (!superseded && keptHash !== hash) {
      writeWhole(join(root, path), login.content, login.mode, login);
      keptHash = hash;
      state.accountsAwaited = [...new Set([...state.accountsAwaited, path])];
    }
    state.logins[path] = hash;
  }
  if (keptHash === hash && state.accountsAwaited.includes(path) && copyAccountBack(given, variant, path)) {
    state.accountsAwaited = state.accountsAwaited.filter((other) => other !== path);
  }
}

// Takes the logins of the variant `name`, when a copy-in kept what it was given.
function copyVariantBack(given, name) {
  const statePath = join(given.states, name);
  const state = readState(statePath);
  if (!state) return;
  statBelow(given.variants, name);
  const variant = join(given.variants, name);
  keepingState(statePath, state, () => {
    for (const path of given.login) copyLoginBack(given, variant, state, path);
    for (const entry of given['database-login']) copyDatabaseLoginBack(given, variant, state, entry);
  });
}

/**
 * @param {Arguments} given
 */
function copyBack(given) {
  if (!statBelow(dirname(given.variants), basename(given.variants))) return;
  let ownFailure;
  for (const name of readdirSync(given.variants).sort()) {
    try {
      copyVariantBack(given, name);
    } catch (error) {
      if (name === given.own) ownFailure = error;
      else console.error(`variant-home.mjs: the logins of the variant ${name} were not copied back: ${error.message}`);
    }
  }
  if (ownFailure) throw ownFailure;
}

const COMMANDS = { 'copy-in': copyIn, 'copy-back': copyBack };

function main([command = '', ...words]) {
  const given = parseArguments(command, words);
  if (!given) {
    console.error(USAGE);
    return 2;
  }
  try {
    COMMANDS[command](given);
  } catch (error) {
    console.error(`variant-home.mjs: ${error.message}`);
    return 1;
  }
  return 0;
}

process.exitCode = main(process.argv.slice(2));
