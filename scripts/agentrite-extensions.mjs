import { readFileSync, realpathSync, statSync } from 'node:fs';
import { join, posix, relative, resolve, sep } from 'node:path';
import { isObject } from './agentrite-json.mjs';
import { DELEGATED_ACTIONS, isProjectPath, isRegularFile, ROLE_NAME_FORM } from './agentrite-settings.mjs';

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
 * @typedef {Record<string, string>} Delegations The path of a role file of the package for each action of
 *   `DELEGATED_ACTIONS` that the manifest asks to have delegated.
 * @typedef {{
 *   names: string[],
 *   commands: ManifestCommand[],
 *   delegations: Delegations,
 *   fault: string | undefined,
 * }} Manifest What a manifest holds: the names of its commands, the commands whose name and path are of the form, the
 *   delegations of the form, and the first fault. A name is kept also when its path or another entry is at fault, so
 *   that a clash is seen.
 * @typedef {Manifest & { name: string }} Extension What was read of one, with the first fault of its own.
 * @typedef {{ extensions: Record<string, unknown>, roles?: Record<string, string> }} ProjectExtensions What is judged
 *   of an `agentrite.json`: its `extensions`, and its `roles`, which the grants name.
 */

const MANIFEST_MUST = 'It must hold a JSON object';
const COMMANDS_MUST = 'It must hold an object from the name of a command to the path of a file of the package';
const PATH_MUST = 'It must hold the path of a file, relative to the package, that does not lead outside the package';
const DELEGATIONS_MUST =
  'It must hold an object with the keys approve, complete and decide, or some of them, each the path of a role file ' +
  'of the package';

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
  return { names: [], commands: [], delegations: {}, fault };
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
 * @param {string} action
 * @param {unknown} path
 * @returns {string | undefined} what is wrong with the entry of `delegations`, and what must be there
 */
function delegationFault(action, path) {
  if (!DELEGATED_ACTIONS.includes(action)) return `delegations holds ${JSON.stringify(action)}. ${DELEGATIONS_MUST}`;
  return isProjectPath(path) ? undefined : `delegations.${action} is ${JSON.stringify(path)}. ${PATH_MUST}`;
}

/**
 * @param {Record<string, unknown>} manifest
 * @returns {Pick<Manifest, 'names' | 'commands' | 'fault'>} what `commands` of the manifest holds, none without it
 */
function commandsOf(manifest) {
  if (!Object.hasOwn(manifest, 'commands')) return { names: [], commands: [], fault: undefined };
  const { commands } = manifest;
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
 * @param {Record<string, unknown>} manifest
 * @returns {Pick<Manifest, 'delegations' | 'fault'>} what `delegations` of the manifest holds, none without it
 */
function delegationsOf(manifest) {
  if (!Object.hasOwn(manifest, 'delegations')) return { delegations: {}, fault: undefined };
  const { delegations } = manifest;
  if (!isObject(delegations)) {
    return { delegations: {}, fault: `delegations is ${JSON.stringify(delegations)}. ${DELEGATIONS_MUST}` };
  }
  const entries = Object.entries(delegations);
  return {
    delegations: /** @type {Delegations} */ (
      Object.fromEntries(entries.filter(([action, path]) => delegationFault(action, path) === undefined))
    ),
    fault: entries.map(([action, path]) => delegationFault(action, path)).find((fault) => fault !== undefined),
  };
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
  const commands = commandsOf(parsed);
  const delegations = delegationsOf(parsed);
  return { ...commands, delegations: delegations.delegations, fault: commands.fault ?? delegations.fault };
}

/**
 * What the text of a manifest holds: its commands, in the order of the text, and its delegations, none of either for
 * one without the key. A key the kit does not know is ignored. It touches no file. Throws what is wrong and what must
 * be there.
 *
 * @param {string} text
 * @returns {{ commands: ManifestCommand[], delegations: Delegations }}
 */
export function parseManifest(text) {
  const { commands, delegations, fault } = manifestOf(text);
  if (fault !== undefined) throw new Error(fault);
  return { commands, delegations };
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
export function asWritten(directory, path) {
  return `${directory}/${path}`;
}

/**
 * @param {string} first
 * @param {string} second
 * @returns {boolean} true when both paths name one file, symbolic links followed, and false when either names nothing
 */
export function isSameFile(first, second) {
  try {
    // The C library's, since Node.js' own `realpathSync` normalizes the path first.
    return realpathSync.native(first) === realpathSync.native(second);
  } catch {
    return false;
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

  const manifest = readManifest(directory);
  if (!namesThePeer(directory)) {
    const fault =
      `has no package.json that names agentrite under peerDependencies. node_modules/${name}/package.json must be ` +
      'a JSON object that does';
    return { name, ...manifest, fault };
  }
  return { name, ...manifest, fault: manifest.fault ?? missingFileFault(directory, manifest) };
}

/**
 * @param {string} directory the package's
 * @param {Manifest} manifest
 * @returns {string | undefined} what is wrong with the first path of the manifest that names no file, or `undefined`
 */
function missingFileFault(directory, { commands, delegations }) {
  const named = [
    ...commands.map(({ name, path }) => ({ path, what: `the command ${name}` })),
    ...Object.entries(delegations).map(([action, path]) => ({ path, what: `the delegation of ${action}` })),
  ];
  const missing = named.find(({ path }) => !isRegularFile(asWritten(directory, path)));
  return (
    missing &&
    `has in ${MANIFEST_FILE} the path ${JSON.stringify(missing.path)} for ${missing.what}, where there is no file. ` +
      'It must name a file of the package'
  );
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
 * A path by which `roles` names the file that the manifest of the package `name` leads to, or `undefined` when there is
 * none. The path as the manifest writes it is taken first, and then the file's place in the package with every link
 * followed. Each is one only where the role loader, which takes `..` away without following the link before it, gets
 * to the same file and stays in the project.
 *
 * @param {string} root
 * @param {string} name
 * @param {string} written the path of the manifest
 * @param {string} file the same path, as it is followed
 * @returns {string | undefined}
 */
function rolesPath(root, name, written, file) {
  const packaged = realpathSync.native(resolve(root, 'node_modules', name));
  const within = relative(packaged, realpathSync.native(file)).split(sep).join('/');
  return [written, within]
    .map((path) => posix.join('node_modules', name, path))
    .find((path) => !path.startsWith('../') && isSameFile(resolve(root, path), file));
}

/**
 * What is wrong with the first grant of the project to `extension` that does not hold, or `undefined`. A grant holds
 * when the manifest asks for the action and the file that `roles` gives for the role is the file the manifest names.
 * The path of `roles` is resolved as the role loader resolves it, and that of the manifest is followed as written.
 *
 * @param {string} root
 * @param {Extension} extension
 * @param {ProjectExtensions} project
 * @returns {string | undefined}
 */
function grantFault(root, { name, delegations }, { extensions, roles }) {
  const entry = /** @type {{ delegations?: Record<string, string> }} */ (extensions[name]);
  for (const [action, role] of Object.entries(entry.delegations ?? {})) {
    const granted = `is granted the delegation of ${action} for the role ${role}`;
    if (!Object.hasOwn(delegations, action)) {
      return (
        `${granted}, which its ${MANIFEST_FILE} does not ask for. The manifest must hold delegations.${action}, or ` +
        'the grant must be taken out of extensions'
      );
    }
    const file = /** @type {Record<string, string>} */ (roles)[role];
    const shipped = asWritten(resolve(root, 'node_modules', name), delegations[action]);
    if (isSameFile(resolve(root, file), shipped)) continue;
    const given = `${granted}, for which roles gives the file ${JSON.stringify(file)}`;
    const named = rolesPath(root, name, delegations[action], shipped);
    // Another path of `roles` may still name the file, so the grant is not said to be the only thing to change.
    if (named === undefined) {
      const written = JSON.stringify(delegations[action]);
      return (
        `${given}. roles.${role} must be a path to the file the manifest names, ${written} in the package at ` +
        `node_modules/${name}, or the grant must be taken out of extensions`
      );
    }
    return (
      `${given}. roles.${role} must be ${JSON.stringify(named)}, the file the manifest names, or the grant must be ` +
      'taken out of extensions'
    );
  }
  return undefined;
}

/**
 * The commands of the extensions that `project` names, in their order, each with its file. They are valid together or
 * not at all: throws for the first one at fault in that order, with a message that opens with the package's name and
 * says what is wrong and what must be there. A grant that does not hold is a fault of its extension.
 *
 * @param {string} root the project's
 * @param {ProjectExtensions} project
 * @param {string[]} kitCommands the names of the kit's own commands
 * @returns {ExtensionCommand[]}
 */
export function readExtensions(root, project, kitCommands) {
  const names = Object.keys(project.extensions);
  const extensions = names.map((name) => readExtension(root, name));
  for (const extension of extensions) {
    const fault = faultOf(extension, extensions, kitCommands) ?? grantFault(root, extension, project);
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
