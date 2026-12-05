import { spawnSync } from 'node:child_process';
import { closeSync, constants, fstatSync, lstatSync, openSync, readFileSync, writeSync } from 'node:fs';
import { isAbsolute, join, relative, resolve } from 'node:path';
import { indexEntry, wouldChangeLines, wrappedLine } from './agentrite-wrap-command.mjs';
import { parseWrapWidth, SETTINGS_FILE } from './agentrite-settings.mjs';
import { wrapMarkdown } from './agentrite-wrap.mjs';

/**
 * @typedef {{ path: string, text: string, write: (text: string) => void }} Source A file to wrap: the path as printed,
 *   its text, and how to write it back.
 */

/**
 * @param {unknown} error
 * @returns {string}
 */
function messageOf(error) {
  return error instanceof Error ? error.message : String(error);
}

/**
 * Runs git in `cwd` and returns what it printed. Throws what git said when it cannot be run or fails.
 *
 * @param {string} cwd
 * @param {string[]} args
 * @returns {string}
 */
function git(cwd, args) {
  const result = spawnSync('git', ['--literal-pathspecs', ...args], { cwd, encoding: 'utf-8', maxBuffer: Infinity });
  if (result.error !== undefined) throw new Error(`git cannot be run: ${messageOf(result.error)}`);
  if (result.status !== 0) throw new Error(result.stderr.trim() || `git ${args[0]} ended with ${result.status}`);
  return result.stdout;
}

/**
 * Throws, naming the path, when a component of `path` below `directory`, or the file itself, is a symbolic link.
 * A component that does not exist ends the check, as the file is then missing.
 *
 * @param {string} directory
 * @param {string} path
 * @returns {boolean} whether the file exists
 */
function existsWithoutLinks(directory, path) {
  const parts = relative(directory, resolve(directory, path)).split(/[\\/]/);
  const outside = parts[0] === '..' || isAbsolute(path);
  const steps = outside
    ? [resolve(directory, path)]
    : parts.map((_, index) => join(directory, ...parts.slice(0, index + 1)));
  for (const step of steps) {
    let stat;
    try {
      stat = lstatSync(step);
    } catch (error) {
      if (/** @type {NodeJS.ErrnoException} */ (error).code === 'ENOENT') return false;
      throw new Error(`${path}: cannot be read: ${messageOf(error)}`);
    }
    if (stat.isSymbolicLink()) throw new Error(`${path}: is a symbolic link, or lies under one, and is not read`);
  }
  return true;
}

/**
 * @param {string} absolute
 * @param {string} path as printed
 * @returns {string}
 */
function readFile(absolute, path) {
  let descriptor;
  try {
    descriptor = openSync(absolute, constants.O_RDONLY | constants.O_NOFOLLOW);
    if (!fstatSync(descriptor).isFile()) throw new Error('it is not a file');
    return readFileSync(descriptor, 'utf-8');
  } catch (error) {
    throw new Error(`${path}: cannot be read: ${messageOf(error)}`);
  } finally {
    if (descriptor !== undefined) closeSync(descriptor);
  }
}

/**
 * Writes through a descriptor that follows no link and keeps the file's mode.
 *
 * @param {string} absolute
 * @param {string} path as printed
 * @param {string} text
 */
function writeFile(absolute, path, text) {
  let descriptor;
  try {
    descriptor = openSync(absolute, constants.O_WRONLY | constants.O_TRUNC | constants.O_NOFOLLOW);
    writeSync(descriptor, text);
  } catch (error) {
    throw new Error(`${path}: cannot be written: ${messageOf(error)}`);
  } finally {
    if (descriptor !== undefined) closeSync(descriptor);
  }
}

/**
 * The width from the `agentrite.json` in `directory`, the default where there is none.
 *
 * @param {string} directory
 * @returns {number}
 */
function widthIn(directory) {
  const path = join(directory, SETTINGS_FILE);
  if (!existsWithoutLinks(directory, SETTINGS_FILE)) return parseWrapWidth('{}');
  return parseWrapWidth(readFile(path, SETTINGS_FILE));
}

/**
 * The file as the index holds it. Throws for a symbolic link and for what is not a file.
 *
 * @param {string} top
 * @param {string} path
 * @returns {Source | undefined}
 */
function indexedSource(top, path) {
  const entry = indexEntry(git(top, ['ls-files', '-s', '-z', '--', path]), path);
  if (entry === undefined) return undefined;
  if (entry.mode === '120000') throw new Error(`${path}: is a symbolic link and is not read`);
  if (entry.mode !== '100644' && entry.mode !== '100755') throw new Error(`${path}: is not a file`);
  return { path, text: git(top, ['cat-file', 'blob', entry.object]), write: () => {} };
}

/**
 * @param {string} directory
 * @param {string} path
 * @returns {Source | undefined} undefined where the file is not there
 */
function diskSource(directory, path) {
  if (!existsWithoutLinks(directory, path)) return undefined;
  const absolute = resolve(directory, path);
  return { path, text: readFile(absolute, path), write: (text) => writeFile(absolute, path, text) };
}

/**
 * The staged files of the work tree whose names end in `.md`, as `git diff --cached` lists them from its top.
 *
 * @param {string} top
 * @returns {string[]}
 */
function stagedMarkdown(top) {
  return git(top, ['diff', '--cached', '--name-only', '-z', '--diff-filter=ACMR'])
    .split('\0')
    .filter((path) => path.endsWith('.md'));
}

/**
 * The files to wrap and the width to wrap them at, all read before any is written.
 *
 * @param {string} root
 * @param {{ check: boolean, files: string[] }} parsed
 * @returns {{ sources: Source[], width: number }}
 */
function sourcesOf(root, { check, files }) {
  if (files.length > 0) {
    const width = widthIn(root);
    return { width, sources: files.map((path) => diskSource(root, path)).filter((source) => source !== undefined) };
  }
  const top = git(root, ['rev-parse', '--show-toplevel']).trim();
  const width = widthIn(top);
  const read = check ? indexedSource : diskSource;
  const sources = stagedMarkdown(top)
    .map((path) => read(top, path))
    .filter((source) => source !== undefined);
  return { width, sources };
}

/**
 * Wraps the files and prints what it did, and returns the exit status: with `check`, 1 when a file would change.
 *
 * @param {string} root
 * @param {{ check: boolean, files: string[] }} parsed
 * @returns {number}
 */
export function wrapFiles(root, parsed) {
  const { sources, width } = sourcesOf(root, parsed);
  const changed = sources
    .map((source) => ({ source, wrapped: wrapMarkdown(source.text, width) }))
    .filter(({ source, wrapped }) => wrapped !== source.text);
  if (parsed.check) {
    const lines = wouldChangeLines(changed.map(({ source }) => source.path));
    for (const line of lines) console.log(line);
    return lines.length === 0 ? 0 : 1;
  }
  for (const { source, wrapped } of changed) {
    source.write(wrapped);
    console.log(wrappedLine(source.path));
  }
  return 0;
}

