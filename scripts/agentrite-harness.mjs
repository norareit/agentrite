import { claude } from './harnesses/claude.mjs';
import { codex } from './harnesses/codex.mjs';
import { junie } from './harnesses/junie.mjs';
import { agy } from './harnesses/agy.mjs';
import { copilot } from './harnesses/copilot.mjs';
import { opencode } from './harnesses/opencode.mjs';

/**
 * @typedef {import('./agentrite-headless.mjs').Call} Call
 * @typedef {import('./agentrite-headless.mjs').Followed} Followed
 * @typedef {import('./agentrite-instructions.mjs').ProjectFile} ProjectFile
 * @typedef {import('./agentrite-roles.mjs').Role} Role
 */

/**
 * A file the sandbox mounts read-only in the container: `from` is `kit` for a file of the harness's own directory
 * `container/harnesses/<name>/`, whose `path` is relative to that directory, or `host` for a file of the host, whose
 * `path` is absolute. `target` is the absolute path in the container.
 *
 * @typedef {{ from: 'kit' | 'host', path: string, target: string }} Mount
 */

/**
 * A file the wrapper writes into the project's log directory under `name`, with `content` and a line break, and
 * mounts read-only at `target`.
 *
 * @typedef {{ name: string, content: string, target: string }} SandboxFile
 */

/**
 * A secret of the host that a run of the sandbox gives the command as the environment variable `name`. It is given
 * by name to `docker compose run`, so that its `value` is in no command line.
 *
 * @typedef {{ name: string, value: string }} Secret
 */

/**
 * A database that holds a login beside sessions: its path below the home, and the tables that are the login.
 *
 * @typedef {{ path: string, tables: string[] }} DatabaseLogin
 */

/**
 * What of the harness's home a variant of a unit shares with the project's other runs, each a path below the home:
 * the files that hold a login, the files and directories that hold settings, and the databases that hold a login.
 * Everything else a harness keeps is a variant's own.
 *
 * With a login file that a variant made or changed go the keys of `keys` of the JSON file `path`, which say whose
 * the login is.
 *
 * @typedef {{
 *   logins: string[],
 *   settings: string[],
 *   databaseLogins: DatabaseLogin[],
 *   loginState: { login: string, path: string, keys: string[] }[],
 * }} Shared
 */

/**
 * What a run of the sandbox gives a harness: entries `NAME=value` of the command's environment, mounts and files,
 * secrets, and the lines a start prints of what it gave.
 *
 * @typedef {{
 *   environment: string[],
 *   mounts: Mount[],
 *   files: SandboxFile[],
 *   secrets: Secret[],
 *   notes: string[],
 * }} Given
 */

/**
 * What `readPrivate` finds at an absolute path of the host: nothing, the message of what kept something there from
 * being read, or its text, with whether the file's mode lets its group or others read it.
 *
 * @typedef {{ found: false } | { found: true, error: string } | { found: true, text: string, shared: boolean }} Private
 */

/**
 * What a start tells a harness's `host` member besides the home: whether the project admits the local model server,
 * a reader of the harness's own files in `container/harnesses/<name>/`, by a path relative to that directory, the
 * developer's configuration directory, a reader of a file of the host that is meant for the developer alone, and
 * whether a regular file is at a path relative to the project's log directory, found with no symbolic link followed.
 *
 * @typedef {{
 *   modelServer: boolean,
 *   readKit: (path: string) => ProjectFile,
 *   config: string,
 *   readPrivate: (path: string) => Private,
 *   inLogs: (path: string) => boolean,
 * }} Start
 */

/**
 * How the image gets a harness. `npm` installs the package, which the registry is asked the latest version of.
 * `installer` is a harness that its vendor's installer installs: the kit's script
 * `container/harnesses/<name>/install.sh` installs it, given the version as its one argument. `shape` is the shape of
 * an exact version, a regular expression that JavaScript and bash read alike, which every version given to the script
 * is checked against first. `latest.url` is the address of the vendor's list, which the host reads with `curl`, and
 * `latest.read` gives the latest version in its text, or none.
 * `latest` is a harness whose vendor publishes only its latest release with a checksum: its script, given the version
 * in the same way, is run with the version the vendor's manifest names when the image is built, and no version a
 * project or the host holds is wanted. `latest.url` is the address of the manifest for an architecture, given as
 * Node names the host's, `x64` or `arm64`, or none for an architecture the vendor publishes nothing for.
 *
 * @typedef {{ from: 'npm', package: string }
 *   | {
 *       from: 'installer',
 *       shape: string,
 *       latest: { url: string, read: (text: string) => string | undefined },
 *     }
 *   | {
 *       from: 'latest',
 *       shape: string,
 *       latest: { url: (architecture: string) => string | undefined, read: (text: string) => string | undefined },
 *     }} Install
 */

/**
 * What the kit knows of a harness, which each module of `scripts/harnesses/` implements. `HARNESS_CONTRACT` holds the
 * same members as a value, which the test that every harness implements them reads, so the two change together.
 *
 * In `start`, the prompt is the last argument. Where it is an argument of its own, a `--` stands before it, so that no
 * option before it takes it for a value, and where it is joined to its option, none is needed. An option the harness
 * gives every run, as an anonymous statistics switch, is put by `interactive` and `headless` before `options`, which
 * end with what the developer gives after `--`. A harness whose `typedPrompt` is true is given no prompt by
 * `interactive`, which leaves it out. `ownVariables` names the variables that a start of another harness is not given.
 *
 * In `instructions`, `readers` holds the titles of the project's harnesses whose `instructions.file` is the same file,
 * in the order of `HARNESSES`. `init` and `refresh` are run once for them all, through the first of them.
 *
 * @typedef {{
 *   name: string,
 *   title: string,
 *   wrappers: {
 *     directory: string,
 *     render: (role: Role) => string,
 *     ownAgents: string[],
 *     extension: string,
 *     isKit: (text: string) => boolean,
 *     refreshed: (existing: string, rendered: string) => string,
 *   },
 *   start: {
 *     command: string,
 *     skipPermissions: { interactive: string[], headless: string[] },
 *     interactive: (options: string[], prompt: string) => string[],
 *     headless: (options: string[], prompt: string) => string[],
 *     role: (role: string, file: string) => { options: string[], opening: string | undefined },
 *     effort: (model: string, level: string) => { model: string, options: string[] },
 *     effortRefusal: (model: string) => string | undefined,
 *     interactiveConfiguration: (
 *       choice: { role: string, model: string | undefined },
 *       environment: Record<string, string | undefined>,
 *     ) => Record<string, string> | undefined,
 *     typedPrompt: boolean,
 *     ownVariables: string[],
 *   },
 *   headless: {
 *     arguments: (session: string | undefined) => { args: string[], session: string | undefined },
 *     read: (stdout: string) => { response: string | undefined, session: string | undefined },
 *     follower: (
 *       session: string | undefined,
 *       readHome: (path: string) => string | undefined,
 *     ) => (line: string) => Followed[],
 *     refused: (stdout: string) => Call[],
 *     errors: (stdout: string) => string[],
 *   },
 *   instructions: {
 *     file: string,
 *     init: (
 *       read: ProjectFile,
 *       standards: string[],
 *       readers: string[],
 *     ) => { content: string | undefined, line: string | undefined, notices: string[] },
 *     refresh: (read: ProjectFile, standards: string[], readers: string[]) => string[],
 *   },
 *   sandbox: {
 *     install: Install,
 *     versionArgument: string,
 *     readVersion: (printed: string) => string | undefined,
 *     versionRefusal: (version: string, origin: string) => string | undefined,
 *     updates: { environment: string[], mounts: Mount[] },
 *     logDirectories: string[],
 *     hosts: { host: string, reason: string }[],
 *     bell: { environment: string[], mounts: Mount[] },
 *     host: (home: string, read: (path: string) => ProjectFile, start: Start) => Given,
 *     shared: Shared,
 *   },
 *   session: {
 *     variables: string[],
 *     read: (environment: Record<string, string | undefined>) => string | undefined,
 *   },
 * }} Harness
 */

const MOUNT_FIELDS = ['from', 'path', 'target'];

/**
 * The members of `Harness`, each by its path, its kind, and what it is for. A kind is `string`, `boolean`, `function`,
 * `strings` for a list of strings, `records` for a list of objects that each hold exactly the string fields
 * `fields`, `install` for an `Install`, `paths` for a list of paths below a home, none with white space, `:` or `,`,
 * `database-logins` for a list of `DatabaseLogin`, or `login-states` for the `loginState` of `Shared`.
 *
 * @type {{
 *   member: string,
 *   kind: 'string' | 'boolean' | 'function' | 'strings' | 'records' | 'install' | 'paths' | 'database-logins' |
 *     'login-states',
 *   purpose: string,
 *   fields?: string[],
 * }[]}
 */
export const HARNESS_CONTRACT = [
  { member: 'name', kind: 'string', purpose: 'the name the commands and agentrite.json take the harness by' },
  { member: 'title', kind: 'string', purpose: 'the name of the harness as the kit writes it in a message' },
  { member: 'wrappers.directory', kind: 'string', purpose: 'the directory the role wrappers are written to' },
  { member: 'wrappers.render', kind: 'function', purpose: 'the text of the wrapper of a role' },
  {
    member: 'wrappers.ownAgents',
    kind: 'strings',
    purpose: 'the names of the agents the harness has of its own, which a role of the project cannot take',
  },
  {
    member: 'wrappers.extension',
    kind: 'string',
    purpose: "what the name of a role's wrapper in its directory ends with, after the role's name",
  },
  {
    member: 'wrappers.isKit',
    kind: 'function',
    purpose: "whether a file's text is a wrapper the kit wrote, whatever role, path or pinned model it holds",
  },
  {
    member: 'wrappers.refreshed',
    kind: 'function',
    purpose: 'what refresh writes over an existing wrapper: the rendered one, with the model pinned in it kept',
  },
  { member: 'start.command', kind: 'string', purpose: 'the command that starts the harness' },
  {
    member: 'start.skipPermissions.interactive',
    kind: 'strings',
    purpose: 'the options that end the questions of the harness about permissions in a session',
  },
  {
    member: 'start.skipPermissions.headless',
    kind: 'strings',
    purpose: 'the options that end them in a headless run, none for a harness that asks none there',
  },
  {
    member: 'start.interactive',
    kind: 'function',
    purpose: 'the arguments of a session, from the options and the prompt',
  },
  {
    member: 'start.headless',
    kind: 'function',
    purpose: 'the arguments of a run without a session, from the options and the prompt',
  },
  {
    member: 'start.role',
    kind: 'function',
    purpose: "the options and the opening words that start a run in a role, from the role's name and its file",
  },
  {
    member: 'start.effort',
    kind: 'function',
    purpose:
      'the model as the harness is to be given it and the options that give it an effort, from the model and the level',
  },
  {
    member: 'start.effortRefusal',
    kind: 'function',
    purpose: 'why an effort cannot be given with the model, or none',
  },
  {
    member: 'start.interactiveConfiguration',
    kind: 'function',
    purpose:
      'the entries of the environment that give an interactive start its role and model, from the environment of the ' +
      'start, or none for a harness that takes them as options',
  },
  {
    member: 'start.typedPrompt',
    kind: 'boolean',
    purpose:
      'whether an interactive start is given no prompt, which the developer gives as the first message instead, as ' +
      'the kit prints it before the start',
  },
  {
    member: 'start.ownVariables',
    kind: 'strings',
    purpose: 'the names of the variables that a start of another harness is not given',
  },
  {
    member: 'headless.arguments',
    kind: 'function',
    purpose: 'the arguments that make a headless run print JSON events and start or resume a session',
  },
  {
    member: 'headless.read',
    kind: 'function',
    purpose: 'the final response and the session of a headless run, read from what it printed',
  },
  {
    member: 'headless.follower',
    kind: 'function',
    purpose:
      'the reader of what --follow shows of each line a headless run of one step printed, from the session the step ' +
      'continues and the files of the home directory',
  },
  {
    member: 'headless.refused',
    kind: 'function',
    purpose: 'the tool calls a headless run refused for lack of permission, read from what it printed',
  },
  {
    member: 'headless.errors',
    kind: 'function',
    purpose: 'the errors that ended a headless run, read from what it printed, in the order it printed them',
  },
  { member: 'instructions.file', kind: 'string', purpose: "the file the harness reads the kit's instructions from" },
  {
    member: 'instructions.init',
    kind: 'function',
    purpose:
      'what init writes of that file, the line it prints of it, and the notices it prints for it, naming the ' +
      "harnesses of the project that read it, from their titles, `readers`",
  },
  {
    member: 'instructions.refresh',
    kind: 'function',
    purpose: 'the notices refresh prints for that file, naming the harnesses that read it, from `readers`',
  },
  {
    member: 'sandbox.install',
    kind: 'install',
    purpose:
      'how the image installs the harness: an npm package, which the registry is asked the latest version of, or ' +
      "the vendor's installer, with the shape of a version and where the latest is learned, or the latest " +
      "release the vendor's manifest names when the image is built",
  },
  {
    member: 'sandbox.versionArgument',
    kind: 'string',
    purpose: "the build argument by which a project's compose file gives the version the image holds",
  },
  {
    member: 'sandbox.readVersion',
    kind: 'function',
    purpose: "the version read from what the host's command printed for --version, or none",
  },
  {
    member: 'sandbox.versionRefusal',
    kind: 'function',
    purpose: 'why the sandbox cannot hold the version of the harness, from the version and its origin, or none',
  },
  {
    member: 'sandbox.updates.environment',
    kind: 'strings',
    purpose: 'the entries NAME=value of the environment of a run that turn off the harness updating itself',
  },
  {
    member: 'sandbox.updates.mounts',
    kind: 'records',
    fields: MOUNT_FIELDS,
    purpose: 'the files mounted in a run that turn off the harness updating itself',
  },
  {
    member: 'sandbox.logDirectories',
    kind: 'strings',
    purpose: "the directories of its logs and its state, relative to the agent's home, mounted from the host",
  },
  {
    member: 'sandbox.hosts',
    kind: 'records',
    fields: ['host', 'reason'],
    purpose: 'the hosts the egress allowlist admits for the harness, each with why it is needed',
  },
  {
    member: 'sandbox.bell.environment',
    kind: 'strings',
    purpose: 'the entries NAME=value of the environment of a run that ring the bell, with "bell": true',
  },
  {
    member: 'sandbox.bell.mounts',
    kind: 'records',
    fields: MOUNT_FIELDS,
    purpose: 'the files mounted in a run that ring the bell, with "bell": true',
  },
  {
    member: 'sandbox.host',
    kind: 'function',
    purpose:
      "what a run gives the harness besides from the host's files, and the lines a start prints of it, from the " +
      "host's home, a reader of them, and the start",
  },
  {
    member: 'sandbox.shared.logins',
    kind: 'paths',
    purpose: "the files of its login, which a variant shares with the project's other runs",
  },
  {
    member: 'sandbox.shared.settings',
    kind: 'paths',
    purpose: "the files and directories of its settings, which a variant takes from the project's other runs",
  },
  {
    member: 'sandbox.shared.databaseLogins',
    kind: 'database-logins',
    purpose: 'the databases that hold its login beside sessions, with the tables of the login',
  },
  {
    member: 'sandbox.shared.loginState',
    kind: 'login-states',
    purpose: 'the keys of a JSON file that go with a login file a variant made, which say whose the login is',
  },
  {
    member: 'session.variables',
    kind: 'strings',
    purpose: 'the names of the variables by which a process finds itself inside a session of the harness',
  },
  {
    member: 'session.read',
    kind: 'function',
    purpose: 'the id of the session the environment is inside, or none',
  },
];

/** The harnesses the kit knows, in its order, which every listing of them follows. The kit's only list of them. */
export const HARNESSES = [claude, opencode, codex, junie, agy, copilot];

/** The names of the harnesses, as the commands take them. */
export const HARNESS_NAMES = HARNESSES.map((harness) => harness.name);

/**
 * The harness of the list named `name`. Throws for a name that is none.
 *
 * @param {string} name
 * @returns {Harness}
 */
export function harnessNamed(name) {
  const harness = HARNESSES.find((entry) => entry.name === name);
  if (harness === undefined) throw new Error(`unknown harness: ${name}`);
  return harness;
}

/**
 * The titles of the harnesses, in the order of `HARNESS_NAMES`, that have an agent of their own named `name`,
 * without regard to case, and an empty list when none does.
 *
 * @param {string} name
 * @returns {string[]}
 */
export function harnessesWithAgent(name) {
  const lowered = name.toLowerCase();
  const hasAgent = (/** @type {Harness} */ harness) =>
    harness.wrappers.ownAgents.some((agent) => agent.toLowerCase() === lowered);
  return HARNESSES.filter(hasAgent).map((harness) => harness.title);
}

/**
 * The directory of each harness's wrappers, in the order the harnesses are given.
 *
 * @param {string[]} harnesses
 * @returns {string[]}
 */
export function wrapperDirectories(harnesses) {
  return harnesses.map((name) => harnessNamed(name).wrappers.directory);
}

/**
 * The wrappers of each role for each harness, written from `roles`, as `readRoles` gives them: each with its role's
 * description, a body that says to read its role's file, and what refresh writes over an existing one, which is the
 * harness's own.
 *
 * @param {string[]} harnesses
 * @param {Role[]} roles
 * @returns {{ path: string, content: string, refreshed: (existing: string, rendered: string) => string }[]}
 */
export function plannedFiles(harnesses, roles) {
  return harnesses.flatMap((name) => {
    const { wrappers } = harnessNamed(name);
    return roles.map((role) => ({
      path: `${wrappers.directory}/${role.name}${wrappers.extension}`,
      content: wrappers.render(role),
      refreshed: wrappers.refreshed,
    }));
  });
}
