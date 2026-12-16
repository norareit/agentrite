// What a variant of a unit shares with the project's other runs, carried between the places those runs keep it, the
// home volume and the project's log directory, and the variant's own directory, which is its home. The wrapper runs
// this in a container that mounts those three alone, so a link that a run made leads nowhere else. It lives in
// container/ because the image build reads only that directory of the installed kit.
//
// Usage: node variant-home.mjs copy-in|copy-back home=<directory> logs=<directory> variant=<directory> state=<file>
//     [log-directory=<path>]... [login=<path>]... [settings=<path>]... [database-login=<path>:<table>,...]...
// Each <path> is relative to a home. It is in the log directory when it lies in a log directory, and in the home volume
// otherwise. `copy-in` copies the logins and settings the project has into the variant, and the login rows of its
// databases. `copy-back` writes a login file back that the variant made or changed, which the hash of what it last
// held, kept in <file>, tells. It prints nothing and exits 0, names what it refuses and exits 1, and exits 2 for wrong
// arguments.

import { createHash } from 'node:crypto';
import { chmodSync, cpSync, lstatSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const USAGE =
  'usage: node variant-home.mjs copy-in|copy-back home=<directory> logs=<directory> variant=<directory> ' +
  'state=<file> [log-directory=<path>]... [login=<path>]... [settings=<path>]... ' +
  '[database-login=<path>:<table>,...]...';

const ROOTS = ['home', 'logs', 'variant', 'state'];
const LISTS = ['log-directory', 'login', 'settings', 'database-login'];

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
 *   'log-directory': string[],
 *   login: string[],
 *   settings: string[],
 *   'database-login': string[],
 * }} Arguments
 */

/**
 * The arguments after the command, or undefined when they are not of the form of the usage.
 *
 * @param {string[]} words
 * @returns {Arguments | undefined}
 */
function parseArguments(words) {
  const roots = /** @type {Record<string, string>} */ ({});
  const lists = /** @type {Record<string, string[]>} */ (Object.fromEntries(LISTS.map((name) => [name, []])));
  for (const word of words) {
    const separator = word.indexOf('=');
    const name = word.slice(0, separator);
    const value = word.slice(separator + 1);
    if (separator < 1 || value === '') return undefined;
    if (ROOTS.includes(name)) roots[name] = value;
    else if (LISTS.includes(name)) lists[name].push(value);
    else return undefined;
  }
  if (!ROOTS.every((name) => name in roots)) return undefined;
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

// A name beside `path` for what is made before it takes the place of `path`.
const madeBeside = (path) => `${path}.variant-home-${process.pid}`;

const hashOf = (content) => createHash('sha256').update(content).digest('hex');

// Puts `content` at `path` by a rename, so that no run reads it half written.
function writeWhole(path, content, mode) {
  mkdirSync(dirname(path), { recursive: true });
  const made = madeBeside(path);
  rmSync(made, { recursive: true, force: true });
  writeFileSync(made, content, { flag: 'wx', mode });
  // The mode of the call above is cut by the umask.
  chmodSync(made, mode);
  renameSync(made, path);
}

function replaceDirectory(source, path) {
  mkdirSync(dirname(path), { recursive: true });
  const made = madeBeside(path);
  rmSync(made, { recursive: true, force: true });
  cpSync(source, made, { recursive: true, verbatimSymlinks: true });
  rmSync(path, { recursive: true, force: true });
  renameSync(made, path);
}

// The content and the permissions of the regular file at `path` below `root`, or undefined when nothing is there.
// Anything else is refused, since reading a pipe would never end.
function readFileBelow(root, path) {
  const found = statBelow(root, path);
  if (!found) return undefined;
  if (!found.isFile()) throw new Error(`${join(root, path)} is not a regular file. Remove it and start again.`);
  return { content: readFileSync(join(root, path)), mode: found.mode & 0o777 };
}

/**
 * Copies the file or directory at `path` of the project into the variant, and returns the hash of a file it copied.
 * What the project does not have stays as the variant has it.
 *
 * @param {Arguments} given
 * @param {string} path
 * @returns {string | undefined}
 */
function copyPathIn(given, path) {
  const root = projectRootOf(given, path);
  const found = statBelow(root, path);
  statBelow(given.variant, path);
  if (!found) return undefined;
  if (found.isDirectory()) {
    replaceDirectory(join(root, path), join(given.variant, path));
    return undefined;
  }
  const { content, mode } = readFileBelow(root, path);
  writeWhole(join(given.variant, path), content, mode);
  return hashOf(content);
}

const quoted = (name) => `"${name.replaceAll('"', '""')}"`;

const columnsOf = (database, table) =>
  database
    .prepare(`PRAGMA table_info(${quoted(table)})`)
    .all()
    .map(({ name }) => String(name));

// The rows of `table`, with their integers as they are, however large.
function rowsOf(database, table, columns) {
  const select = database.prepare(`SELECT ${columns.map(quoted).join(', ')} FROM ${quoted(table)}`);
  select.setReadBigInts(true);
  return select.all();
}

// Replaces the rows of `table` in `target` with those of `source`, by the columns both have.
function replaceRows(source, target, table) {
  const theirs = columnsOf(source, table);
  const columns = columnsOf(target, table).filter((column) => theirs.includes(column));
  if (columns.length === 0) return;
  target.exec(`DELETE FROM ${quoted(table)}`);
  const insert = target.prepare(
    `INSERT INTO ${quoted(table)} (${columns.map(quoted).join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`,
  );
  for (const row of rowsOf(source, table, columns)) insert.run(...columns.map((column) => row[column]));
}

// The foreign keys are off, since replacing an account would otherwise delete what refers to it.
function openForWriting(path) {
  return new DatabaseSync(path, { enableForeignKeyConstraints: false, timeout: BUSY_MILLISECONDS });
}

// The login of `source`, where it has one, in the place of that of `target`, all or nothing.
function replaceLogin(source, target, tables) {
  const present = tables.filter((table) => columnsOf(source, table).length > 0);
  const hasLogin = present.some((table) => source.prepare(`SELECT 1 FROM ${quoted(table)} LIMIT 1`).get());
  if (!hasLogin) return;
  target.exec('BEGIN IMMEDIATE');
  for (const table of present) replaceRows(source, target, table);
  target.exec('COMMIT');
}

// Makes at `path` a database with the tables and indexes of `source`, its migrations and no other row.
function makeDatabaseLike(source, path) {
  const made = madeBeside(path);
  rmSync(made, { force: true });
  mkdirSync(dirname(path), { recursive: true });
  const database = openForWriting(made);
  const schema = source
    .prepare(
      "SELECT sql FROM sqlite_master WHERE type IN ('table', 'index') AND sql IS NOT NULL " +
        "AND name NOT LIKE 'sqlite_%' ORDER BY type = 'index'",
    )
    .all();
  // One statement each, so that a schema holds no second one.
  for (const { sql } of schema) database.prepare(String(sql)).run();
  if (columnsOf(source, MIGRATIONS).length > 0) replaceRows(source, database, MIGRATIONS);
  database.close();
  for (const suffix of BESIDE_A_DATABASE) rmSync(`${path}${suffix}`, { force: true });
  renameSync(made, path);
}

/**
 * Puts the login rows of the project's database into the variant's, which is made when it is missing.
 *
 * @param {Arguments} given
 * @param {string} entry `<path>:<table>,...`
 */
function copyDatabaseLoginIn(given, entry) {
  const [path, tables] = entry.split(':');
  const root = projectRootOf(given, path);
  for (const suffix of ['', ...BESIDE_A_DATABASE]) {
    statBelow(root, `${path}${suffix}`);
    statBelow(given.variant, `${path}${suffix}`);
  }
  if (!statBelow(root, path)) return;
  const target = join(given.variant, path);
  const source = new DatabaseSync(join(root, path), { readOnly: true, timeout: BUSY_MILLISECONDS });
  try {
    if (!statBelow(given.variant, path)) makeDatabaseLike(source, target);
    const database = openForWriting(target);
    replaceLogin(source, database, tables.split(','));
    database.close();
  } catch (error) {
    throw new Error(`copying the login of ${join(root, path)} into ${target} failed: ${error.message}`);
  } finally {
    source.close();
  }
}

/**
 * @param {Arguments} given
 * @param {Record<string, string>} hashes of each login as the variant last had it of the project, which is changed
 */
function copyIn(given, hashes) {
  for (const path of given.login) {
    const hash = copyPathIn(given, path);
    if (hash) hashes[path] = hash;
  }
  for (const path of given.settings) copyPathIn(given, path);
  for (const entry of given['database-login']) copyDatabaseLoginIn(given, entry);
}

// A login in a database is not written back: the variant's holds its own copy of the rows.
function copyBack(given, hashes) {
  for (const path of given.login) {
    const login = readFileBelow(given.variant, path);
    if (!login || hashOf(login.content) === hashes[path]) continue;
    const root = projectRootOf(given, path);
    statBelow(root, path);
    writeWhole(join(root, path), login.content, login.mode);
    hashes[path] = hashOf(login.content);
  }
}

const COMMANDS = { 'copy-in': copyIn, 'copy-back': copyBack };

function readHashes(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf-8'));
  } catch (error) {
    if (error.code === 'ENOENT') return {};
    throw new Error(`${path} could not be read: ${error.message}`);
  }
}

function main([command, ...words]) {
  const given = parseArguments(words);
  if (!Object.hasOwn(COMMANDS, command ?? '') || !given) {
    console.error(USAGE);
    return 2;
  }
  try {
    const hashes = readHashes(given.state);
    // Kept also when a later path fails, so that a login written once is not written again.
    try {
      COMMANDS[command](given, hashes);
    } finally {
      writeWhole(given.state, `${JSON.stringify(hashes)}\n`, 0o644);
    }
  } catch (error) {
    console.error(`variant-home.mjs: ${error.message}`);
    return 1;
  }
  return 0;
}

process.exitCode = main(process.argv.slice(2));
