import { lstatSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { exitAfterOutput } from '../container/exit-after-output.mjs';
import { HARNESS_NAMES, HARNESSES, harnessNamed } from './agentrite-harness.mjs';
import { messageOf } from './agentrite-instructions.mjs';
import { SESSION_TRACE_DIRECTORY } from './agentrite-session-trace.mjs';
import { readStart } from './agentrite-settings.mjs';

/**
 * @typedef {import('./agentrite-harness.mjs').Harness} Harness
 * @typedef {import('./agentrite-harness.mjs').Given} Given
 * @typedef {import('./agentrite-harness.mjs').Mount} Mount
 * @typedef {import('./agentrite-harness.mjs').Private} Private
 * @typedef {import('./agentrite-instructions.mjs').ProjectFile} ProjectFile
 */

/** The file every harness's bell runs, relative to the kit's `container/`, and where it is in the container. */
const RING_BELL = { path: 'bell/ring-bell.sh', target: '/etc/agentrite/bell/ring-bell.sh' };

/** The directory of the harnesses' own files of the kit, `container/harnesses/`. */
const KIT_HARNESSES = fileURLToPath(new URL('../container/harnesses/', import.meta.url));

const USAGE =
  'usage: node agentrite-sandbox.mjs start <project root> <home> <log directory> | version <harness> | ' +
  'latest <harness> | refusal <harness> project|host <version>';

/**
 * Where a wanted version of the harness named comes from, as a refusal names it.
 *
 * @param {string} harness
 * @returns {Record<string, string>}
 */
const originsOf = (harness) => ({ project: 'sandbox/compose.project.yml', host: `the host's ${harness}` });

/**
 * A reader of the files under `home`, of the host or of the kit, by a path relative to it. A file that is not there
 * is not found, and any other error of reading it is given as the error, so that a directory or a file that cannot
 * be read is neither.
 *
 * @param {string} home
 * @returns {(path: string) => ProjectFile}
 */
function hostReader(home) {
  return (path) => {
    try {
      return { found: true, text: readFileSync(join(home, path), 'utf-8') };
    } catch (error) {
      if (/** @type {NodeJS.ErrnoException} */ (error).code === 'ENOENT') return { found: false };
      return { found: true, error: messageOf(error) };
    }
  };
}

/**
 * A reader of whether a regular file is at a path relative to the project's log directory `logs`. The agent writes
 * that directory, so every component of the path is read with `lstat` and none is followed: a link, a missing
 * component or anything but a regular file at the end is no file.
 *
 * @param {string} logs
 * @returns {(path: string) => boolean}
 */
export function logsReader(logs) {
  return (path) => {
    let current = logs;
    let status;
    for (const component of path.split('/')) {
      current = join(current, component);
      try {
        status = lstatSync(current);
      } catch {
        return false;
      }
      if (status.isSymbolicLink()) return false;
    }
    return status !== undefined && status.isFile();
  };
}

/**
 * The developer's configuration directory: `$XDG_CONFIG_HOME` when it is set and not empty, and otherwise
 * `<home>/.config`.
 *
 * @param {string} home
 * @param {string | undefined} xdgConfigHome
 * @returns {string}
 */
export function configDirectory(home, xdgConfigHome) {
  return xdgConfigHome !== undefined && xdgConfigHome !== '' ? xdgConfigHome : join(home, '.config');
}

/**
 * What is at the absolute `path` of the host: nothing, the message of what kept something there from being read, or
 * its text, with whether its mode lets its group or others read it.
 *
 * @param {string} path
 * @returns {Private}
 */
export function readPrivate(path) {
  try {
    const { mode } = statSync(path);
    return { found: true, text: readFileSync(path, 'utf-8'), shared: (mode & 0o044) !== 0 };
  } catch (error) {
    if (/** @type {NodeJS.ErrnoException} */ (error).code === 'ENOENT') return { found: false };
    return { found: true, error: messageOf(error) };
  }
}

/**
 * The line of a harness: its name, title, command and build argument, and how the image installs it, as `npm` and the
 * package, `installer`, the shape of its versions and the address of the vendor's list, or `latest`, the shape and the
 * address of the vendor's manifest for `architecture`. Throws for a harness of `latest` whose vendor publishes nothing
 * for the architecture, which the sandbox cannot hold.
 *
 * @param {string} architecture
 * @returns {(harness: Harness) => string[]}
 */
function harnessLine(architecture) {
  return ({ name, title, start, sandbox }) => {
    const { install } = sandbox;
    const head = ['harness', name, title, start.command, sandbox.versionArgument];
    if (install.from === 'npm') return [...head, 'npm', install.package];
    if (install.from === 'installer') return [...head, 'installer', install.shape, install.latest.url];
    const url = install.latest.url(architecture);
    if (url === undefined) {
      throw new Error(
        `${title} publishes no release for the architecture ${architecture}, so the sandbox cannot hold it`,
      );
    }
    return [...head, 'latest', install.shape, url];
  };
}

/**
 * The line of a mount, with a path of a harness's own directory made relative to the kit's `container/`.
 *
 * @param {string} name
 * @param {Mount} mount
 * @returns {string[]}
 */
function mountLine(name, { from, path, target }) {
  return ['mount', from, from === 'kit' ? `harnesses/${name}/${path}` : path, target];
}

/**
 * The lines of what a variant shares of a harness's home.
 *
 * @param {Harness} harness
 * @returns {string[][]}
 */
function sharedLines({ sandbox: { shared } }) {
  return [
    ...shared.logins.map((path) => ['shared', 'login', path]),
    ...shared.settings.map((path) => ['shared', 'settings', path]),
    ...shared.databaseLogins.map(({ path, tables }) => ['shared', 'database-login', path, tables.join()]),
    ...shared.loginState.map(({ login, path, keys }) => ['shared', 'login-state', login, path, keys.join()]),
  ];
}

/**
 * The lines a start of the sandbox prints, each as its fields, for the harnesses `harnesses`: whether the bell rings;
 * whether the local model server is admitted; each harness; the directories of their logs and then that of the session
 * trace; what of each harness's home a variant shares, its logins, its settings and the databases that hold a login
 * with their tables; the hosts the allowlist admits for them; the environment, the mounts and the files of a run,
 * those that turn off each harness's updates, then those of the host, then, with `bell`, those of the bell; the
 * secrets the harnesses are given of the host; and the notes of what the harnesses were given of the host. A file a
 * harness is given of the host stands in the place of a mount of the same harness's updates at its target, since
 * Docker takes one mount for each target.
 *
 * @param {boolean} bell
 * @param {boolean} modelServer
 * @param {Harness[]} harnesses
 * @param {(harness: Harness) => Given} given what each harness is given of the host
 * @param {string} [architecture] the image's architecture, as Node names the host's
 * @returns {string[][]}
 */
export function startLines(bell, modelServer, harnesses, given, architecture = process.arch) {
  /** @type {string[][]} */ const lines = [
    ['bell', String(bell)],
    ['modelServer', String(modelServer)],
  ];
  lines.push(...harnesses.map(harnessLine(architecture)));
  for (const { sandbox } of harnesses) lines.push(...sandbox.logDirectories.map((path) => ['directory', path]));
  lines.push(['directory', SESSION_TRACE_DIRECTORY]);
  lines.push(...harnesses.flatMap(sharedLines));
  for (const { sandbox } of harnesses) {
    lines.push(...sandbox.hosts.map(({ host, reason }) => ['allow', host, reason]));
  }

  const hosts = harnesses.map((harness) => ({ name: harness.name, ...given(harness) }));
  const updates = harnesses.map(({ name, sandbox }, index) => {
    const replaced = hosts[index].files.map(({ target }) => target);
    const mounts = sandbox.updates.mounts.filter(({ target }) => !replaced.includes(target));
    return { name, environment: sandbox.updates.environment, mounts };
  });
  const bells = bell ? harnesses.map(({ name, sandbox }) => ({ name, ...sandbox.bell })) : [];
  for (const group of [...updates, ...hosts, ...bells]) {
    lines.push(...group.environment.map((entry) => ['env', entry]));
  }
  for (const group of [...updates, ...hosts]) lines.push(...group.mounts.map((mount) => mountLine(group.name, mount)));
  if (bell) lines.push(['mount', 'kit', RING_BELL.path, RING_BELL.target]);
  for (const group of bells) lines.push(...group.mounts.map((mount) => mountLine(group.name, mount)));
  for (const group of hosts) {
    lines.push(...group.files.map(({ name, content, target }) => ['file', name, content, target]));
  }
  for (const group of hosts) lines.push(...group.secrets.map(({ name, value }) => ['secret', name, value]));
  for (const group of hosts) lines.push(...group.notes.map((note) => ['note', note]));
  return lines;
}

/**
 * The text of `lines`, one to a line with its fields separated by a tab. Throws for a field that is empty or holds a
 * tab or a line break, which the shell that reads the text would split or join wrongly.
 *
 * @param {string[][]} lines
 * @returns {string}
 */
export function linesText(lines) {
  for (const line of lines) {
    const faulty = line.find((field) => field === '' || /[\t\n\r]/.test(field));
    if (faulty === undefined) continue;
    // A secret's value is not in the message, nor any part of it.
    if (line[0] === 'secret') {
      throw new Error(
        `the secret ${line[1]} the sandbox gives a harness is empty or holds a tab or a line break, ` +
          'which the wrapper cannot read',
      );
    }
    throw new Error(
      `the sandbox's ${line[0]} ${JSON.stringify(line.slice(1))} holds a field that is empty or holds a tab or a ` +
        'line break, which the wrapper cannot read',
    );
  }
  return lines.map((line) => `${line.join('\t')}\n`).join('');
}

/**
 * What a start of the sandbox prints for the project at `root`: its `bell`, its `modelServer` and its harnesses, read
 * from its `agentrite.json`, and what each harness is given of the host's home `home`, with the project's
 * `modelServer`, a reader of the harness's own files of the kit and a reader of the project's log directory `logs`,
 * or nothing of it when `home` is empty.
 *
 * @param {string} root
 * @param {string} home
 * @param {string} logs
 * @returns {string}
 */
function startText(root, home, logs) {
  const { bell, modelServer, harnesses } = readStart(root);
  const chosen = HARNESSES.filter((harness) => harnesses.includes(harness.name));
  const nothing = { environment: [], mounts: [], files: [], secrets: [], notes: [] };
  const config = configDirectory(home, process.env.XDG_CONFIG_HOME);
  const read = hostReader(home);
  const inLogs = logsReader(logs);
  const given = (/** @type {Harness} */ harness) => {
    if (home === '') return nothing;
    const readKit = hostReader(join(KIT_HARNESSES, harness.name));
    return harness.sandbox.host(home, read, { modelServer, readKit, config, readPrivate, inLogs });
  };
  return linesText(startLines(bell, modelServer, chosen, given));
}

/**
 * True when this file is the entry point, which it is for the sandbox's wrapper: a shell script cannot import, so
 * it runs this file with `node` and reads what is printed.
 *
 * @returns {boolean}
 */
function isMain() {
  if (process.argv[1] === undefined) return false;
  const self = pathToFileURL(realpathSync(fileURLToPath(import.meta.url))).href;
  const invoked = pathToFileURL(realpathSync(process.argv[1])).href;
  return self === invoked;
}

if (isMain()) {
  const [form, ...rest] = process.argv.slice(2);
  const isStart = form === 'start' && rest.length === 3;
  const isVersion = form === 'version' && rest.length === 1 && HARNESS_NAMES.includes(rest[0]);
  const isLatest = form === 'latest' && rest.length === 1 && HARNESS_NAMES.includes(rest[0]);
  const isRefusal =
    form === 'refusal' &&
    rest.length === 3 &&
    HARNESS_NAMES.includes(rest[0]) &&
    Object.hasOwn(originsOf(rest[0]), rest[1]) &&
    rest[2] !== '';
  if (!isStart && !isVersion && !isLatest && !isRefusal) {
    console.error(USAGE);
    await exitAfterOutput(2);
  }
  try {
    if (isStart) {
      process.stdout.write(startText(rest[0], rest[1], rest[2]));
    } else if (isRefusal) {
      const refusal = harnessNamed(rest[0]).sandbox.versionRefusal(rest[2], originsOf(rest[0])[rest[1]]);
      if (refusal !== undefined) process.stdout.write(`${refusal}\n`);
    } else if (isVersion) {
      const version = harnessNamed(rest[0]).sandbox.readVersion(readFileSync(0, 'utf-8'));
      if (version !== undefined) process.stdout.write(`${version}\n`);
    } else {
      const { install } = harnessNamed(rest[0]).sandbox;
      const latest = install.from !== 'npm' ? install.latest.read(readFileSync(0, 'utf-8')) : undefined;
      if (latest !== undefined) process.stdout.write(`${latest}\n`);
    }
  } catch (error) {
    console.error(`agentrite: ${messageOf(error)}`);
    await exitAfterOutput(1);
  }
}
