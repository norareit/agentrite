import { readFileSync, realpathSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { isObject } from './agentrite-json.mjs';
import { isProjectPath, isRegularFile, ROLE_NAME_FORM } from './agentrite-settings.mjs';

// Finds and judges the extensions of a project, the packages that `extensions` of its `agentrite.json` names. It
// starts nothing. A package is `node_modules/<name>` of the project root and no other, so no resolution of Node.js is
// used, which would look in the directories above.

/** The file at the root of an extension's package that names what the extension adds. */
export const MANIFEST_FILE = 'agentrite-extension.json';

/**
 * @typedef {{ name: string, extension: string, file: string }} ExtensionCommand A command of an extension, with the
 *   name of its package and the absolute path of its file.
 * @typedef {{ name: string, path: string }} ManifestCommand A command as a manifest names it, its path relative to the
 *   package.
 * @typedef {{ names: string[], commands: ManifestCommand[], fault: string | undefined }} Manifest What a manifest
 *   holds: the names of its commands, the commands whose name and path are of the form, and the first fault. A name is
 *   kept also when its path or another entry is at fault, so that a clash is seen.
 * @typedef {Manifest & { name: string }} Extension What was read of one, with the first fault of its own.
 */

const MANIFEST_MUST = 'It must hold a JSON object';
const COMMANDS_MUST = 'It must hold an object from the name of a command to the path of a file of the package';
const PATH_MUST = 'It must hold the path of a file, relative to the package, that does not lead outside the package';

/**
 * @param {unknown} error
 * @returns {string}
 */
function messageOf(error) {
  return error instanceof Error ? error.message : String(error);
}

/**
 * @param {string} fault
 * @returns {Manifest} what is read of a manifest that holds no command that can be seen
 */
function unreadable(fault) {
  return { names: [], commands: [], fault };
}

/**
 * @param {string} name
 * @param {unknown} path
 * @returns {string | undefined} what is wrong with the entry of `commands`, and what must be there
 */
function entryFault(name, path) {
  if (!ROLE_NAME_FORM.test(name)) {
    return (
      `commands holds ${JSON.stringify(name)}, which is not the name of a command. A command's name is one or more ` +
      'words of the lowercase letters a to z, joined by single hyphens'
    );
  }
  return isProjectPath(path) ? undefined : `commands.${name} is ${JSON.stringify(path)}. ${PATH_MUST}`;
}

/**
 * What the text of a manifest holds. It touches no file and throws nothing.
 *
 * @param {string} text
 * @returns {Manifest}
 */
function manifestOf(text) {
  /** @type {unknown} */ let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    return unreadable(`it is not JSON: ${messageOf(error)}. ${MANIFEST_MUST}`);
  }
  if (!isObject(parsed)) return unreadable(`it holds ${JSON.stringify(parsed)}. ${MANIFEST_MUST}`);
  if (!Object.hasOwn(parsed, 'commands')) return { names: [], commands: [], fault: undefined };
  const { commands } = parsed;
  if (!isObject(commands)) return unreadable(`commands is ${JSON.stringify(commands)}. ${COMMANDS_MUST}`);
  const entries = Object.entries(commands);
  return {
    names: entries.map(([name]) => name).filter((name) => ROLE_NAME_FORM.test(name)),
    commands: entries.flatMap(([name, path]) =>
      entryFault(name, path) === undefined ? [{ name, path: /** @type {string} */ (path) }] : [],
    ),
    fault: entries.map(([name, path]) => entryFault(name, path)).find((fault) => fault !== undefined),
  };
}

/**
 * What the text of a manifest holds: its commands, in the order of the text, none for one without `commands`. A key
 * the kit does not know is ignored. It touches no file. Throws what is wrong and what must be there.
 *
 * @param {string} text
 * @returns {{ commands: ManifestCommand[] }}
 */
export function parseManifest(text) {
  const { commands, fault } = manifestOf(text);
  if (fault !== undefined) throw new Error(fault);
  return { commands };
}

/**
 * @param {string} path
 * @returns {boolean} true for a directory, symbolic links followed
 */
function isDirectory(path) {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
}

/**
 * @param {string} directory the package's
 * @returns {boolean} true when the `package.json` of the package names `agentrite` under `peerDependencies`
 */
function namesThePeer(directory) {
  try {
    const parsed = JSON.parse(readFileSync(join(directory, 'package.json'), 'utf-8'));
    return isObject(parsed) && isObject(parsed.peerDependencies) && Object.hasOwn(parsed.peerDependencies, 'agentrite');
  } catch {
    return false;
  }
}

/**
 * @param {string} name the package's
 * @returns {Extension}
 */
function notInstalled(name) {
  const fault =
    `is not installed: there is no directory node_modules/${name}, which must hold its package. ` +
    `Run: npm install, or npm install --save-dev ${name} where package.json does not name it`;
  return { name, ...unreadable(fault) };
}

/**
 * @param {string} directory the package's
 * @returns {Manifest}
 */
function readManifest(directory) {
  let text;
  try {
    text = readFileSync(join(directory, MANIFEST_FILE), 'utf-8');
  } catch (error) {
    return unreadable(
      `has no manifest that can be read: ${messageOf(error)}. The file ${MANIFEST_FILE} must be at the root of its ` +
        'package',
    );
  }
  const manifest = manifestOf(text);
  if (manifest.fault === undefined) return manifest;
  return { ...manifest, fault: `has a fault in ${MANIFEST_FILE}: ${manifest.fault}` };
}

/**
 * The path of a file of a package as the file system is to take it. It is not normalized, which would drop parts of
 * the path before the links in it are followed, so that the file checked is the one the manifest names.
 *
 * @param {string} directory the package's
 * @param {string} path as the manifest writes it
 * @returns {string}
 */
function asWritten(directory, path) {
  return `${directory}/${path}`;
}

/**
 * The extension of the package `name`, with the first fault of its own that holds: whether another has a command of
 * the same name is judged when all have been read.
 *
 * @param {string} root
 * @param {string} name
 * @returns {Extension}
 */
function readExtension(root, name) {
  const directory = resolve(root, 'node_modules', name);
  if (!isDirectory(directory)) return notInstalled(name);

  const manifest = readManifest(directory);
  if (!namesThePeer(directory)) {
    const fault =
      `has no package.json that names agentrite under peerDependencies. node_modules/${name}/package.json must be ` +
      'a JSON object that does';
    return { name, ...manifest, fault };
  }
  const missing = manifest.commands.find(({ path }) => !isRegularFile(asWritten(directory, path)));
  const pathFault =
    missing &&
    `has in ${MANIFEST_FILE} the path ${JSON.stringify(missing.path)} for the command ${missing.name}, where there ` +
      'is no file. It must name a file of the package';
  return { name, ...manifest, fault: manifest.fault ?? pathFault };
}

/**
 * What is wrong with `extension` among all of them, or `undefined`.
 *
 * @param {Extension} extension
 * @param {Extension[]} extensions
 * @param {string[]} kitCommands
 * @returns {string | undefined}
 */
function faultOf(extension, extensions, kitCommands) {
  if (extension.fault !== undefined) return extension.fault;
  const kit = extension.names.find((name) => kitCommands.includes(name));
  if (kit !== undefined) {
    return `has the command ${kit}, which is a command of the kit. It must give the command another name`;
  }
  for (const name of extension.names) {
    const other = extensions.find((one) => one !== extension && one.names.includes(name));
    if (other === undefined) continue;
    return (
      `has the command ${name}, which ${other.name} has too. A command's name must be that of one extension alone: ` +
      'update one of the two, or take it out of extensions'
    );
  }
  return undefined;
}

/**
 * The commands of the extensions that `project` names, in their order, each with its file. They are valid together or
 * not at all:
 * throws for the first one at fault in that order, with a message that opens with the package's name and says what is
 * wrong and what must be there.
 *
 * @param {string} root the project's
 * @param {{ extensions: Record<string, unknown> }} project the `extensions` of its `agentrite.json`
 * @param {string[]} kitCommands the names of the kit's own commands
 * @returns {ExtensionCommand[]}
 */
export function readExtensions(root, project, kitCommands) {
  const names = Object.keys(project.extensions);
  const extensions = names.map((name) => readExtension(root, name));
  for (const extension of extensions) {
    const fault = faultOf(extension, extensions, kitCommands);
    if (fault !== undefined) throw new Error(`${extension.name}, an extension of the project, ${fault}`);
  }
  return extensions.flatMap(({ name: extension, commands }) =>
    commands.map(({ name, path }) => {
      const directory = resolve(root, 'node_modules', extension);
      // The C library's, since Node.js' own `realpathSync` normalizes the path first.
      return { name, extension, file: realpathSync.native(asWritten(directory, path)) };
    }),
  );
}
