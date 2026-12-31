import { lstatSync, readFileSync, statSync } from 'node:fs';
import { isAbsolute, posix, resolve } from 'node:path';
import { isEntryPoint } from '../container/entry-point.mjs';
import { exitAfterOutput } from '../container/exit-after-output.mjs';
import { HARNESS_NAMES, harnessesWithAgent } from './agentrite-harness.mjs';
import { ROLE_NAMES } from './agentrite-roles.mjs';

/** The file at a project's root that holds its settings. */
export const SETTINGS_FILE = 'agentrite.json';

/** The actions of the human that a project may delegate to a role of an extension. */
export const DELEGATED_ACTIONS = ['approve', 'complete', 'decide'];

/** What every command that reads the file prints for a project that has none, `wrap` and the hook included. */
export const NO_SETTINGS_FILE_MESSAGE =
  `the project has no ${SETTINGS_FILE}. Run: npx agentrite config, which writes one`;

/**
 * @typedef {Record<string, string>} RoleFiles The path of each role's file: the four roles in the order of
 *   `ROLE_NAMES` and then any roles of the project's own, in the order of the file.
 * @typedef {{
 *   defaultBranch: string,
 *   harnesses: string[],
 *   process: boolean,
 *   sandbox: boolean,
 *   bell: boolean,
 *   modelServer: boolean,
 *   standards: string[],
 *   orchestrator: string | false,
 *   roles: RoleFiles,
 *   extensions: Record<string, Record<string, unknown>>,
 *   wrapWidth: number | null,
 * }} Settings
 * @typedef {Omit<Settings, 'standards'> & { standards: string | string[] }} SettingsFile The settings as the file
 *   holds them, once its keys are judged, where `standards` may be one path as a string.
 */

/**
 * True for a path that a committed file can name in a clone: a string that is not empty, relative to the project
 * root, and that does not lead outside the project. It is judged on the path as written, and touches no file. The
 * paths of an extension's manifest are judged by it too, relative to the extension's package.
 *
 * @param {unknown} value
 * @returns {value is string}
 */
export function isProjectPath(value) {
  if (typeof value !== 'string' || value === '' || isAbsolute(value)) return false;
  const normalized = posix.normalize(value);
  return normalized !== '..' && !normalized.startsWith('../');
}

/**
 * True for a value that `standards` of the file may hold: a path as `isProjectPath` judges it, or a list of one or
 * more of them.
 *
 * @param {unknown} value
 * @returns {value is string | string[]}
 */
export function areStandards(value) {
  if (!Array.isArray(value)) return isProjectPath(value);
  return value.length > 0 && value.every(isProjectPath);
}

/**
 * The files a `standards` that `areStandards` takes names: a string is read as the list of that one path.
 *
 * @param {string | string[]} value
 * @returns {string[]}
 */
export function standardsPaths(value) {
  return Array.isArray(value) ? value : [value];
}

/**
 * As `isObject` of `agentrite-json.mjs`, which this module cannot import: the sandbox's wrapper runs it, and it gets no
 * import for one line.
 *
 * @param {unknown} value
 * @returns {value is Record<string, unknown>}
 */
function isObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const PATH_MUST = 'the path of a file, relative to the project root, that does not lead outside the project';

/**
 * The words as a message lists them: commas, and "and" before the last.
 *
 * @param {string[]} words one or more
 * @returns {string}
 */
function joined(words) {
  return words.length === 1 ? words[0] : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`;
}

const ROLE_LIST = joined(ROLE_NAMES);

const QUOTED_HARNESSES = HARNESS_NAMES.map((name) => JSON.stringify(name));
const HARNESS_LIST = joined(QUOTED_HARNESSES);

/**
 * The keys of the file, in the order they are written and judged in, each with whether a value is one it may hold
 * and with what it must hold, as a message says it. A key whose message gives a line to add when it is missing,
 * for a project set up before it was required, holds `whenMissing`.
 *
 * @type {{ name: keyof Settings, holds: (value: unknown) => boolean, must: string, whenMissing?: string }[]}
 */
const KEYS = [
  {
    name: 'defaultBranch',
    holds: (value) => typeof value === 'string' && value !== '',
    must: 'the name of a branch, as a string that is not empty',
  },
  {
    name: 'harnesses',
    holds: (value) =>
      Array.isArray(value) && value.length > 0 && value.every((harness) => HARNESS_NAMES.includes(harness)),
    must: `a list of one or more of ${HARNESS_LIST}`,
  },
  { name: 'process', holds: (value) => typeof value === 'boolean', must: 'true or false' },
  { name: 'sandbox', holds: (value) => typeof value === 'boolean', must: 'true or false' },
  { name: 'bell', holds: (value) => typeof value === 'boolean', must: 'true or false' },
  { name: 'modelServer', holds: (value) => typeof value === 'boolean', must: 'true or false' },
  {
    name: 'standards',
    holds: areStandards,
    must: `a list of one or more paths, each ${PATH_MUST}, or one such path as a string`,
  },
  {
    name: 'orchestrator',
    holds: (value) => value === false || isProjectPath(value),
    must: `false, for a project that does not use the orchestrator, or ${PATH_MUST}`,
  },
  {
    name: 'roles',
    holds: isObject,
    must:
      `an object from each of the roles ${ROLE_LIST}, and from any role of the project's own, ` +
      'to the path of its file',
  },
  {
    name: 'extensions',
    holds: isObject,
    must:
      'an object from the name of the npm package of each extension to an object. ' +
      'A project without an extension adds "extensions": {}',
  },
  {
    name: 'wrapWidth',
    holds: (/** @type {unknown} */ value) =>
      value === null || (Number.isInteger(value) && /** @type {number} */ (value) >= 100),
    must:
      'a whole number of 100 or more, the width the kit breaks its entries at, or null, for entries on one line',
    whenMissing: '. Add the line "wrapWidth": 120',
  },
];

const ROLES_MUST_HOLD =
  `It must hold the roles ${ROLE_LIST}, each with the path of its file, ` +
  "and may hold roles of the project's own besides";

/** The form of the name of a role of a project's own, and of a command of an extension. */
export const ROLE_NAME_FORM = /^[a-z]+(-[a-z]+)*$/;

const PACKAGE_NAME_FORM = /^(@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]*$/;

const MUST_HOLD_OBJECT = `The file must hold a JSON object with the keys ${KEYS.slice(0, -1)
  .map((key) => key.name)
  .join(', ')} and ${KEYS.at(-1)?.name}`;

// A project without the process uses the kit for its sandbox alone, so the pair would leave nothing set up.
const NEITHER_PROCESS_NOR_SANDBOX =
  `${SETTINGS_FILE}: process is false and sandbox is false. A project without the process has the sandbox, so ` +
  'sandbox must hold true where process holds false';

/**
 * @param {unknown} error
 * @returns {string}
 */
function messageOf(error) {
  return error instanceof Error ? error.message : String(error);
}

/**
 * The settings that the text of an `agentrite.json` holds. Throws, naming the file, what is wrong and what must be
 * there, for a text that is not a valid file. A file is valid whole or not at all, so the first key at fault is
 * named whichever key the caller uses. A key the kit does not know is ignored.
 *
 * @param {string} text
 * @returns {Settings}
 */
export function parseSettings(text) {
  /** @type {unknown} */ let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    throw new Error(`${SETTINGS_FILE} is not JSON: ${messageOf(error)}. ${MUST_HOLD_OBJECT}`);
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error(`${SETTINGS_FILE} holds ${JSON.stringify(parsed)}, which is no JSON object. ${MUST_HOLD_OBJECT}`);
  }

  const values = /** @type {Record<string, unknown>} */ (parsed);
  for (const key of KEYS) checkKey(values, key);

  const settings = /** @type {SettingsFile} */ (parsed);
  const { defaultBranch, harnesses, process, sandbox, bell, modelServer, standards, orchestrator, wrapWidth } =
    settings;
  const roles = parseRoles(/** @type {Record<string, unknown>} */ (values.roles));
  const extensions = parseExtensions(/** @type {Record<string, unknown>} */ (values.extensions), roles);
  if (!process && !sandbox) throw new Error(NEITHER_PROCESS_NOR_SANDBOX);
  return {
    defaultBranch,
    harnesses: [...new Set(harnesses)],
    process,
    sandbox,
    bell,
    modelServer,
    standards: standardsPaths(standards),
    orchestrator,
    roles,
    extensions,
    wrapWidth,
  };
}

/**
 * Throws, naming the key, what it holds or that it is missing, and what it must hold, for a key of `values` that
 * holds no value it may hold. It is the one wording of a key at fault, for the whole file and for a start's keys. A
 * key missing whose `whenMissing` is given adds it to the message, as for `wrapWidth`, which a project set up before
 * it was required meets at the update.
 *
 * @param {Record<string, unknown>} values
 * @param {(typeof KEYS)[number]} key
 */
function checkKey(values, key) {
  const value = Object.hasOwn(values, key.name) ? values[key.name] : undefined;
  if (key.holds(value)) return;
  const found = value === undefined ? 'missing' : JSON.stringify(value);
  const line = value === undefined ? (key.whenMissing ?? '') : '';
  throw new Error(`${SETTINGS_FILE}: ${key.name} is ${found}. It must hold ${key.must}${line}`);
}

/**
 * @param {keyof Settings} name
 * @returns {(typeof KEYS)[number]}
 */
function keyNamed(name) {
  return /** @type {(typeof KEYS)[number]} */ (KEYS.find((key) => key.name === name));
}

const BELL_KEY = keyNamed('bell');

const MODEL_SERVER_KEY = keyNamed('modelServer');

const HARNESSES_KEY = keyNamed('harnesses');

const BELL_MUST_HOLD = `It must hold ${BELL_KEY.must}`;

/**
 * @typedef {{ bell: boolean, modelServer: boolean, harnesses: string[] }} Start What a start of the sandbox reads of
 *   the file: `bell`, `modelServer`, and the harnesses of the project in the order of `HARNESS_NAMES`, each once.
 */

/**
 * The values of `bell`, `modelServer` and `harnesses` that the text of an `agentrite.json` holds, as a start of the
 * sandbox reads them. They are judged in that order, and no key but the three is judged, so a start is refused for
 * these alone. Throws, naming the file, the key, what it holds or that it is missing, and what it must hold.
 *
 * @param {string} text
 * @returns {Start}
 */
export function parseStart(text) {
  /** @type {unknown} */ let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    throw new Error(`${SETTINGS_FILE} is not JSON: ${messageOf(error)}, so bell cannot be read. ${BELL_MUST_HOLD}`);
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    const found = JSON.stringify(parsed);
    throw new Error(`${SETTINGS_FILE} holds ${found}, which is no JSON object, so bell is missing. ${BELL_MUST_HOLD}`);
  }
  const values = /** @type {Record<string, unknown>} */ (parsed);
  checkKey(values, BELL_KEY);
  checkKey(values, MODEL_SERVER_KEY);
  checkKey(values, HARNESSES_KEY);
  const named = /** @type {string[]} */ (values.harnesses);
  return {
    bell: /** @type {boolean} */ (values.bell),
    modelServer: /** @type {boolean} */ (values.modelServer),
    harnesses: HARNESS_NAMES.filter((name) => named.includes(name)),
  };
}

/**
 * The role files that the object `roles` of the file holds: the four of `ROLE_NAMES` in their order and then the
 * roles of the project's own in the order of the text. Throws, as `parseSettings` does, for one that lacks one of
 * the four, holds a name that is not a role's name, or holds a path that does not hold.
 *
 * @param {Record<string, unknown>} roles
 * @returns {RoleFiles}
 */
function parseRoles(roles) {
  const lacking = ROLE_NAMES.find((name) => !Object.hasOwn(roles, name));
  if (lacking !== undefined) throw new Error(`${SETTINGS_FILE}: roles lacks ${lacking}. ${ROLES_MUST_HOLD}`);
  const extraNames = Object.keys(roles).filter((name) => !ROLE_NAMES.includes(name));
  for (const name of extraNames) checkRoleName(name);
  const names = [...ROLE_NAMES, ...extraNames];
  for (const name of names) {
    if (isProjectPath(roles[name])) continue;
    throw new Error(`${SETTINGS_FILE}: roles.${name} is ${JSON.stringify(roles[name])}. It must hold ${PATH_MUST}`);
  }
  return /** @type {RoleFiles} */ (Object.fromEntries(names.map((name) => [name, roles[name]])));
}

/**
 * The object `extensions` of the file, as it holds it, so that what stands beside a name is kept. Throws, as
 * `parseSettings` does, for the first name that is not the name of an npm package, value that is no object or
 * `delegations` that is not of its form, in the order of the text.
 *
 * @param {Record<string, unknown>} extensions
 * @param {RoleFiles} roles the roles a delegation may name
 * @returns {Settings['extensions']}
 */
function parseExtensions(extensions, roles) {
  for (const [name, value] of Object.entries(extensions)) {
    if (!PACKAGE_NAME_FORM.test(name)) {
      throw new Error(
        `${SETTINGS_FILE}: extensions holds ${JSON.stringify(name)}, which is not the name of an npm package. ` +
          'It must be of the form name or @scope/name, in lowercase letters, digits, dots, underscores and hyphens, ' +
          'each part opening with a letter or a digit',
      );
    }
    if (!isObject(value)) {
      throw new Error(
        `${SETTINGS_FILE}: extensions[${JSON.stringify(name)}] is ${JSON.stringify(value)}. ` +
          'It must hold an object, as {}',
      );
    }
    if (Object.hasOwn(value, 'delegations')) checkDelegations(name, value.delegations, roles);
  }
  return /** @type {Settings['extensions']} */ (extensions);
}

/**
 * Throws, as `parseSettings` does, for a `delegations` beside the name of an extension that is no object, holds a key
 * that is no action to delegate, or names no role of `roles`.
 *
 * @param {string} name the extension's
 * @param {unknown} delegations
 * @param {RoleFiles} roles
 */
function checkDelegations(name, delegations, roles) {
  const at = `${SETTINGS_FILE}: extensions[${JSON.stringify(name)}].delegations`;
  if (!isObject(delegations)) {
    throw new Error(
      `${at} is ${JSON.stringify(delegations)}. It must hold an object with the keys approve, complete and decide, ` +
        'or some of them, each the name of a role of roles',
    );
  }
  for (const [action, role] of Object.entries(delegations)) {
    if (!DELEGATED_ACTIONS.includes(action)) {
      throw new Error(
        `${at} holds ${JSON.stringify(action)}. Only approving a unit, setting it \`implemented\` and deciding a ` +
          'proposed decline can be delegated, by the keys approve, complete and decide',
      );
    }
    if (typeof role === 'string' && Object.hasOwn(roles, role)) continue;
    throw new Error(`${at}.${action} is ${JSON.stringify(role)}. It must hold the name of a role that roles holds`);
  }
}

/**
 * Throws for a name that is not the name of an extra role: one of the wrong form, or one that a harness has for an
 * agent of its own.
 *
 * @param {string} name
 */
function checkRoleName(name) {
  if (!ROLE_NAME_FORM.test(name)) {
    throw new Error(
      `${SETTINGS_FILE}: roles holds ${JSON.stringify(name)}, which is not the name of a role. A role's name is one ` +
        'or more words of the lowercase letters a to z, joined by single hyphens, as security-reviewer',
    );
  }
  const titles = harnessesWithAgent(name);
  if (titles.length === 0) return;
  const verb = titles.length === 1 ? 'has' : 'have';
  throw new Error(
    `${SETTINGS_FILE}: roles holds ${JSON.stringify(name)}, which is the name of an agent that ` +
      `${joined(titles)} ${verb} of its own. ` +
      'A role cannot have the name of an agent of a harness the kit writes wrappers for',
  );
}

/**
 * Throws, naming the key and the path, for the first path of `settings` that names no regular file under `root`,
 * `standards` first, then `orchestrator` when it is a path, and then each role in its order. Symbolic links are
 * followed, so that a kit linked into `node_modules` is taken.
 *
 * @param {string} root
 * @param {Settings} settings
 */
export function checkSettingsFiles(root, settings) {
  const paths = [
    ...settings.standards.map((path) => ['standards', path]),
    ...(settings.orchestrator === false ? [] : [['orchestrator', settings.orchestrator]]),
    ...Object.entries(settings.roles).map(([name, path]) => [`roles.${name}`, path]),
  ];
  for (const [key, path] of paths) {
    if (isRegularFile(resolve(root, path))) continue;
    throw new Error(
      `${SETTINGS_FILE}: ${key} is ${JSON.stringify(path)}, and there is no file at it. ` +
        "It must name a file in the project's working tree",
    );
  }
}

/**
 * True for a path that names a regular file, symbolic links followed.
 *
 * @param {string} path
 * @returns {boolean}
 */
export function isRegularFile(path) {
  try {
    return statSync(path).isFile();
  } catch {
    return false;
  }
}

/**
 * The text of an `agentrite.json` that holds `settings`: the keys in their order, each list on one line, and one line
 * break at the end. It is the form of the default file in `templates/project/`.
 *
 * @param {Settings} settings
 * @returns {string}
 */
export function settingsText({
  defaultBranch,
  harnesses,
  process,
  sandbox,
  bell,
  modelServer,
  standards,
  orchestrator,
  roles,
  extensions,
  wrapWidth,
}) {
  const oneLine = (/** @type {string[]} */ values) => values.map((value) => JSON.stringify(value)).join(', ');
  const roleLines = Object.entries(roles).map(([name, path]) => `    ${JSON.stringify(name)}: ${JSON.stringify(path)}`);
  return [
    '{',
    `  "defaultBranch": ${JSON.stringify(defaultBranch)},`,
    `  "harnesses": [${oneLine(harnesses)}],`,
    `  "process": ${JSON.stringify(process)},`,
    `  "sandbox": ${JSON.stringify(sandbox)},`,
    `  "bell": ${JSON.stringify(bell)},`,
    `  "modelServer": ${JSON.stringify(modelServer)},`,
    `  "standards": [${oneLine(standards)}],`,
    `  "orchestrator": ${JSON.stringify(orchestrator)},`,
    '  "roles": {',
    roleLines.join(',\n'),
    '  },',
    `  "extensions": ${JSON.stringify(extensions)},`,
    `  "wrapWidth": ${JSON.stringify(wrapWidth)}`,
    '}',
    '',
  ].join('\n');
}

/**
 * @param {string} path
 * @returns {boolean}
 */
function isMissing(path) {
  try {
    lstatSync(path);
    return false;
  } catch {
    return true;
  }
}

/**
 * The settings of the project at `root`, from the `agentrite.json` in its working tree. Throws what to print for a
 * project that has none, for a file that cannot be read and for one that is not valid, a path that names no file
 * included. No default stands in for a
 * missing file or a missing key.
 *
 * @param {string} root
 * @returns {Settings}
 */
export function readSettings(root) {
  const path = resolve(root, SETTINGS_FILE);
  let text;
  try {
    text = readFileSync(path, 'utf-8');
  } catch (error) {
    if (isMissing(path)) throw new Error(NO_SETTINGS_FILE_MESSAGE);
    throw new Error(`cannot read ${SETTINGS_FILE}: ${messageOf(error)}. ${MUST_HOLD_OBJECT}`);
  }
  const settings = parseSettings(text);
  checkSettingsFiles(root, settings);
  return settings;
}

/**
 * The values of `bell`, `modelServer` and `harnesses` in the `agentrite.json` in the working tree of the project at
 * `root`, read as `parseStart` reads them. Throws what to print for a project that has none and for a file that cannot
 * be read.
 *
 * @param {string} root
 * @returns {Start}
 */
export function readStart(root) {
  const path = resolve(root, SETTINGS_FILE);
  let text;
  try {
    text = readFileSync(path, 'utf-8');
  } catch (error) {
    if (isMissing(path)) {
      throw new Error(
        `the project has no ${SETTINGS_FILE}, so bell is missing. ${BELL_MUST_HOLD}. ` +
          'Run: npx agentrite config, which writes one',
      );
    }
    throw new Error(`cannot read ${SETTINGS_FILE}: ${messageOf(error)}, so bell cannot be read. ${BELL_MUST_HOLD}`);
  }
  return parseStart(text);
}

// The sandbox's wrapper is a shell script, which cannot import: it runs this file with `node` and reads the default
// branch from what is printed.
if (isEntryPoint(import.meta.url)) {
  const [root, ...rest] = process.argv.slice(2);
  if (root === undefined || rest.length > 0) {
    console.error('usage: node agentrite-settings.mjs <project root>');
    await exitAfterOutput(2);
  }
  try {
    console.log(readSettings(root).defaultBranch);
  } catch (error) {
    console.error(`agentrite: ${messageOf(error)}`);
    await exitAfterOutput(1);
  }
}
