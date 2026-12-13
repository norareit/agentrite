import { readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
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
 * @typedef {{ name: string, commands: ManifestCommand[], fault: string | undefined }} Extension What was read of one:
 *   its commands whenever its manifest can be read, also when it is at fault, so that a clash is seen.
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
 * @param {unknown} value
 * @returns {value is Record<string, unknown>}
 */
function isObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * The commands that the text of a manifest holds, in the order of the text, none for one without `commands`. A key
 * the kit does not know is ignored. It touches no file. Throws what is wrong and what must be there.
 *
 * @param {string} text
 * @returns {ManifestCommand[]}
 */
export function parseManifest(text) {
  /** @type {unknown} */ let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    throw new Error(`it is not JSON: ${messageOf(error)}. ${MANIFEST_MUST}`);
  }
  if (!isObject(parsed)) throw new Error(`it holds ${JSON.stringify(parsed)}. ${MANIFEST_MUST}`);
  if (!Object.hasOwn(parsed, 'commands')) return [];
  const { commands } = parsed;
  if (!isObject(commands)) throw new Error(`commands is ${JSON.stringify(commands)}. ${COMMANDS_MUST}`);
  return Object.entries(commands).map(([name, path]) => {
    if (!ROLE_NAME_FORM.test(name)) {
      throw new Error(
        `commands holds ${JSON.stringify(name)}, which is not the name of a command. A command's name is one or more ` +
          'words of the lowercase letters a to z, joined by single hyphens',
      );
    }
    if (!isProjectPath(path)) throw new Error(`commands.${name} is ${JSON.stringify(path)}. ${PATH_MUST}`);
    return { name, path };
  });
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
  return { name, commands: [], fault };
}

/**
 * @param {string} directory the package's
 * @returns {{ commands: ManifestCommand[], fault: string | undefined }}
 */
function readManifest(directory) {
  let text;
  try {
    text = readFileSync(join(directory, MANIFEST_FILE), 'utf-8');
  } catch (error) {
    const fault =
      `has no manifest that can be read: ${messageOf(error)}. The file ${MANIFEST_FILE} must be at the root of its ` +
      'package';
    return { commands: [], fault };
  }
  try {
    return { commands: parseManifest(text), fault: undefined };
  } catch (error) {
    return { commands: [], fault: `has a fault in ${MANIFEST_FILE}: ${messageOf(error)}` };
  }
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

  const { commands, fault: manifestFault } = readManifest(directory);
  if (!namesThePeer(directory)) {
    const fault =
      `has no package.json that names agentrite under peerDependencies. node_modules/${name}/package.json must be ` +
      'a JSON object that does';
    return { name, commands, fault };
  }
  const missing = commands.find(({ path }) => !isRegularFile(resolve(directory, path)));
  const pathFault =
    missing &&
    `has a ${MANIFEST_FILE} that gives ${JSON.stringify(missing.path)} for the command ${missing.name}, where there ` +
      'is no file. It must name a file of the package';
  return { name, commands, fault: manifestFault ?? pathFault };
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
  const kit = extension.commands.find(({ name }) => kitCommands.includes(name));
  if (kit !== undefined) {
    return `has the command ${kit.name}, which is a command of the kit. It must give the command another name`;
  }
  for (const { name } of extension.commands) {
    const other = extensions.find((one) => one !== extension && one.commands.some((command) => command.name === name));
    if (other === undefined) continue;
    return (
      `has the command ${name}, which ${other.name} has too. A command's name must be that of one extension alone: ` +
      'update one of the two, or take it out of extensions'
    );
  }
  return undefined;
}

/**
 * The commands of the extensions `names`, in their order, each with its file. They are valid together or not at all:
 * throws for the first one at fault in that order, with a message that opens with the package's name and says what is
 * wrong and what must be there.
 *
 * @param {string} root the project's
 * @param {string[]} names the packages that `extensions` names
 * @param {string[]} kitCommands the names of the kit's own commands
 * @returns {ExtensionCommand[]}
 */
export function readExtensions(root, names, kitCommands) {
  const extensions = names.map((name) => readExtension(root, name));
  for (const extension of extensions) {
    const fault = faultOf(extension, extensions, kitCommands);
    if (fault !== undefined) throw new Error(`${extension.name}, an extension of the project, ${fault}`);
  }
  return extensions.flatMap(({ name: extension, commands }) =>
    commands.map(({ name, path }) => ({ name, extension, file: resolve(root, 'node_modules', extension, path) })),
  );
}
