import { isRecord, jsonRecord, jsonRecords, stringOrNone, textFollowed } from '../agentrite-headless.mjs';
import {
  fileProblem,
  INSTRUCTIONS_SECTION,
  instructionPaths,
  namesKitStandards,
  pathsLacked,
  STANDARDS_PATH,
} from '../agentrite-instructions.mjs';
import { descriptionBlock, isKitWrapper, refreshedWrapper, wrapperBody } from '../agentrite-roles.mjs';

/**
 * @typedef {import('../agentrite-headless.mjs').Followed} Followed
 * @typedef {import('../agentrite-harness.mjs').Given} Given
 * @typedef {import('../agentrite-harness.mjs').Start} Start
 * @typedef {import('../agentrite-instructions.mjs').ProjectFile} ProjectFile
 * @typedef {import('../agentrite-roles.mjs').Role} Role
 */

/** The file Junie reads the kit's instructions from, beside the project's own `AGENTS.md` that it reads as well. */
const JUNIE_FILE = '.junie/AGENTS.md';

/** The option that turns off the anonymous statistics Junie sends, which every run the kit starts is given. */
const STATISTICS_OFF = '--share-anonymous-statistics=false';

/** The shape of a build of Junie, the number of the build that `junie --version` prints in brackets. */
const BUILD_SHAPE = '^[0-9]+\\.[0-9]+$';

/** The token's file, relative to the developer's configuration directory. */
const TOKEN_FILE = 'agentrite/junie-token';

/**
 * @param {Role} role
 * @returns {string}
 */
function junieFile(role) {
  return `---\nname: ${role.name}\n${descriptionBlock(role.description)}---\n\n${wrapperBody(role.path)}`;
}

/**
 * What `junie --output-format json-stream` printed: one JSON object per line. The session is the `sessionId` of the
 * first line when its `type` is `session`, which a run that failed before it started prints none of, and the final
 * response is the `result` of the last `result` line.
 *
 * @param {string} stdout
 * @returns {{ response: string | undefined, session: string | undefined }}
 */
function readJunie(stdout) {
  const lines = jsonRecords(stdout);
  const first = lines[0];
  const session = first?.type === 'session' ? stringOrNone(first.sessionId) : undefined;
  const response = stringOrNone(lines.findLast((line) => line.type === 'result')?.result);
  return { response: response === '' ? undefined : response, session };
}

/**
 * What Junie makes known in one line of its stream: a `step` as a call of the tool named by its `name`, and then the
 * `output` of it when that holds more than line breaks, and the `result` of a `result` line. Each has the `timestamp`
 * of the line, the instant in milliseconds since the epoch, when the line has one. Junie gives no label that the
 * follower could use for a call.
 *
 * @param {string} line
 * @returns {Followed[]}
 */
function followJunie(line) {
  const printed = jsonRecord(line);
  const time = typeof printed?.timestamp === 'number' ? printed.timestamp : undefined;
  if (printed?.type === 'result') return textFollowed(time, printed.result);
  if (printed?.type !== 'step' || typeof printed.name !== 'string') return [];
  const call = {
    kind: /** @type {const} */ ('call'),
    time,
    tool: printed.name,
    description: undefined,
    path: undefined,
    pattern: undefined,
    command: undefined,
  };
  return [call, ...textFollowed(time, printed.output)];
}

/**
 * The file below the home directory in which Junie keeps one entry for each task of a session, those it interrupted
 * among them. Seen with Junie 26.12.1, build 4289.3, on 2026-12-11: a resumed run printed as many earlier tasks as the
 * file held entries.
 *
 * @param {string} session
 * @returns {string}
 */
function tasksFile(session) {
  return `.junie/sessions/${session}/tasks.json`;
}

/**
 * The number of earlier tasks that the text of a `tasks.json` lists: the entries of its array, and 0 for no text, for
 * text that is not JSON and for JSON that is not an array.
 *
 * @param {string | undefined} text
 * @returns {number}
 */
function earlierTasks(text) {
  if (text === undefined) return 0;
  try {
    const parsed = JSON.parse(text);
    return Array.isArray(parsed) ? parsed.length : 0;
  } catch {
    return 0;
  }
}

/**
 * Whether a line ends a task: the `TASK RESULT` step of a task that finished, or the system line of one that was
 * interrupted.
 *
 * @param {Record<string, unknown> | undefined} printed
 * @returns {boolean}
 */
function isTaskEnd(printed) {
  if (printed?.type === 'step') return printed.name === 'TASK RESULT';
  return printed?.type === 'system' && printed.message === 'Task was interrupted';
}

/**
 * The reader of the lines of one step of Junie. A resumed run prints the session's earlier tasks again before its own,
 * with nothing to mark them, so a step that continues `session` leaves out the lines until as many task ends as
 * `tasks.json` of the session lists have passed. A `result` line is always followed and ends the leaving out, so that
 * a count too high costs the step nothing but its own steps.
 *
 * @param {string | undefined} session
 * @param {(path: string) => string | undefined} readHome
 * @returns {(line: string) => Followed[]}
 */
function junieFollower(session, readHome) {
  const earlier = session === undefined ? 0 : earlierTasks(readHome(tasksFile(session)));
  let ended = 0;
  return (line) => {
    if (ended >= earlier) return followJunie(line);
    const printed = jsonRecord(line);
    if (printed?.type === 'result') {
      ended = earlier;
      return followJunie(line);
    }
    if (isTaskEnd(printed)) ended += 1;
    return [];
  };
}

/**
 * The errors of a run, in the order printed: the `message` of each `error` line and each entry of the `errors` of
 * each `result` line. A run without a login, or with an unknown agent or model, exits `0`, so these are what tells
 * it failed.
 *
 * @param {string} stdout
 * @returns {string[]}
 */
function errorsJunie(stdout) {
  const errors = jsonRecords(stdout).flatMap((line) => {
    if (line.type === 'error') return [line.message];
    if (line.type === 'result' && Array.isArray(line.errors)) return line.errors;
    return [];
  });
  return errors.filter((error) => typeof error === 'string' && error !== '');
}

/**
 * The text of a missing `.junie/AGENTS.md`, which tells Junie to read the instruction files before any work.
 *
 * @param {string} standards
 * @returns {string}
 */
function junieInstructions(standards) {
  const paths = instructionPaths(standards).map((path) => `- ${path}\n`);
  return (
    "# The kit's instructions\n\n" +
    'Before anything else, read the files below in the project root and follow them. ' +
    "They hold the project's process and\nits standards.\n\n" +
    paths.join('')
  );
}

/**
 * What `init` tells a project whose `.junie/AGENTS.md` exists and does not name `lacks`.
 *
 * @param {string[]} lacks
 * @returns {string}
 */
export function junieInitNotice(lacks) {
  return (
    `${JUNIE_FILE} exists and was left as it is. Junie reads the kit's instructions only when the file\n` +
    'names the paths below, and init does not amend it. Add them by hand:\n\n' +
    `${lacks.join('\n')}\n\n${INSTRUCTIONS_SECTION}\n`
  );
}

/**
 * What `refresh` tells a project whose `.junie/AGENTS.md` does not load the kit's instructions, because of `problem`,
 * and does not name `lacks`.
 *
 * @param {string} problem
 * @param {string[]} lacks
 * @returns {string}
 */
export function junieRefreshNotice(problem, lacks) {
  return (
    `${JUNIE_FILE} does not load the kit's instructions, because ${problem}. Junie does not read them\n` +
    'unless the file names the paths below, and refresh does not add them:\n\n' +
    `${lacks.join('\n')}\n\n${INSTRUCTIONS_SECTION}\n`
  );
}

/**
 * What `init` and `refresh` tell a project whose `.junie/AGENTS.md` names the kit's standards beside its own.
 *
 * @param {string} standards
 * @returns {string}
 */
export function junieKitStandardsNotice(standards) {
  return (
    `${JUNIE_FILE} names the kit's standards.md, and the project's standards are ${standards}.\n` +
    'Junie then reads both sets of rules. Remove this path from the file, which init and refresh\n' +
    `do not remove:\n\n${STANDARDS_PATH}\n\n${INSTRUCTIONS_SECTION}\n`
  );
}

/**
 * The notice of a `.junie/AGENTS.md` that names the kit's standards beside the project's own, or none. The file is
 * Markdown, so a path stands in it as it is.
 *
 * @param {ProjectFile} read
 * @param {string} standards
 * @returns {string[]}
 */
function kitStandardsNotices(read, standards) {
  return namesKitStandards(read, standards, asWritten) ? [junieKitStandardsNotice(standards)] : [];
}

/**
 * @param {string} path
 * @returns {string}
 */
function asWritten(path) {
  return path;
}

/**
 * The build in the brackets of the first line of what `junie --version` printed: `Junie version: 26.11.4 (4231.3)`.
 * The build is what the vendor's installer takes, and the version before it is not.
 *
 * @param {string} printed
 * @returns {string | undefined}
 */
function readBuild(printed) {
  return /^Junie version: \S+ \(([^()\s]+)\)$/.exec(printed.split('\n')[0].trim())?.[1];
}

/**
 * The platforms of the list for which the image's Junie may be installed, as the vendor's installer names them from
 * `uname`: Linux, on either architecture. Both have every build of the list.
 */
const LINUX_PLATFORMS = ['linux-amd64', 'linux-aarch64'];

/**
 * The latest build in the list the vendor's installer reads, `update-info.jsonl`: one JSON object a line, each with
 * its `version` and its `platform`. The installer takes the greatest version, by its numbers, among the lines of its
 * platform, and so does this, among the lines for Linux, since the list is not in the order of its versions. A text
 * with no such line gives none. Read from `https://junie.jetbrains.com/install.sh` and its list on 2026-12-04.
 *
 * @param {string} text
 * @returns {string | undefined}
 */
function readLatest(text) {
  const builds = jsonRecords(text)
    .filter((entry) => LINUX_PLATFORMS.includes(/** @type {string} */ (entry.platform)))
    .map((entry) => entry.version)
    .filter((version) => typeof version === 'string' && new RegExp(BUILD_SHAPE).test(version));
  return builds.reduce(
    (/** @type {string | undefined} */ latest, build) =>
      latest === undefined || isLaterBuild(build, latest) ? build : latest,
    undefined,
  );
}

/**
 * Whether a build comes after another, by its first number and by its second where the first is the same, as
 * `4231.10` after `4231.3` and `4232.0` after `4231.1000001`.
 *
 * @param {string} build
 * @param {string} other
 * @returns {boolean}
 */
function isLaterBuild(build, other) {
  const [major, minor] = build.split('.').map(Number);
  const [otherMajor, otherMinor] = other.split('.').map(Number);
  return major === otherMajor ? minor > otherMinor : major > otherMajor;
}

/**
 * What Junie in the sandbox is given of the host: the token, from the developer's file `agentrite/junie-token` in the
 * configuration directory, as `JUNIE_API_KEY` for every run, since Junie keeps no login of its own. The token is the
 * file's text without the white space around it. A file that is missing or holds only white space gives none, and a
 * note says where it belongs. A file that cannot be read, that another user can read, or whose token holds a tab or a
 * line break is refused, naming the file and what to do, and never the token.
 *
 * @param {string} _home
 * @param {(path: string) => ProjectFile} _read
 * @param {Start} start
 * @returns {Given}
 */
function junieHost(_home, _read, { config, readPrivate }) {
  /** @type {Given} */ const nothing = { environment: [], mounts: [], files: [], secrets: [], notes: [] };
  const file = `${config}/${TOKEN_FILE}`;
  const read = readPrivate(file);
  if (!read.found || ('text' in read && read.text.trim() === '')) {
    const note =
      `Junie will not be logged in: there is no token in ${file}. HARNESSES.md says how to make one and put it there`;
    return { ...nothing, notes: [note] };
  }
  if ('error' in read) throw new Error(`${file} cannot be read: ${read.error}. Junie's token is read from it`);
  if (read.shared) {
    throw new Error(
      `${file} can be read by users other than you, and it holds Junie's token. ` +
        `Make it yours alone with: chmod 600 '${file}'`,
    );
  }
  const token = read.text.trim();
  if (/[\t\n\r]/.test(token)) {
    throw new Error(`${file} holds a token with a tab or a line break inside it. It must be one line`);
  }
  return {
    ...nothing,
    secrets: [{ name: 'JUNIE_API_KEY', value: token }],
  };
}

/**
 * Junie, as the kit knows it.
 *
 * @type {import('../agentrite-harness.mjs').Harness}
 */
export const junie = {
  name: 'junie',
  title: 'Junie',
  wrappers: {
    directory: '.junie/agents',
    render: junieFile,
    // The name of the agent Junie 26.11.4 has of its own, as its error for an unknown agent lists it on 2026-12-03:
    // `Unknown custom agent 'x'. Available custom agents: junie-cli-docs`.
    ownAgents: ['junie-cli-docs'],
    extension: '.md',
    isKit: isKitWrapper,
    refreshed: refreshedWrapper,
  },
  start: {
    command: 'junie',
    // A session asks before it runs a tool, and `--brave` ends the questions. A headless run asks none.
    skipPermissions: { interactive: ['--brave'], headless: [] },
    // The prompt is joined to its option, so it needs no `--` before it.
    interactive: (options, prompt) => [STATISTICS_OFF, ...options, `--prompt=${prompt}`],
    headless: (options, prompt) => [STATISTICS_OFF, ...options, `--task=${prompt}`],
    role: (role) => ({ options: ['--agent', role], opening: undefined }),
    effort: (model, level) => ({ model, options: [`--effort=${level}`] }),
    effortRefusal: () => undefined,
    interactiveConfiguration: () => undefined,
    typedPrompt: false,
  },
  headless: {
    // A new run chooses no session: Junie makes it and prints its id on the first line.
    arguments(session) {
      const stream = ['--output-format', 'json-stream'];
      return { args: session === undefined ? stream : [...stream, '--session-id', session, '--resume'], session };
    },
    read: readJunie,
    follower: junieFollower,
    // A headless run asks no question and refuses no tool for lack of a permission, so there is nothing to read.
    refused: () => [],
    errors: errorsJunie,
  },
  instructions: {
    file: JUNIE_FILE,
    // The file is Markdown that the developer may keep their own text in, so one that exists is left and judged by
    // its text, as Codex's is.
    init(read, standards) {
      if (!read.found) return { content: junieInstructions(standards), line: `wrote ${JUNIE_FILE}`, notices: [] };
      const kitStandards = kitStandardsNotices(read, standards);
      const lacks = pathsLacked(read, standards, asWritten);
      if (lacks.length === 0) {
        const line = `skipped ${JUNIE_FILE}, which loads ${instructionPaths(standards).join(' and ')}`;
        return { content: undefined, line, notices: kitStandards };
      }
      return {
        content: undefined,
        line: `skipped ${JUNIE_FILE}, which does not name the kit's instructions`,
        notices: [junieInitNotice(lacks), ...kitStandards],
      };
    },
    // `refresh` writes no missing file: it says so.
    refresh(read, standards) {
      const lacks = pathsLacked(read, standards, asWritten);
      return [
        ...(lacks.length > 0 ? [junieRefreshNotice(fileProblem(read, lacks), lacks)] : []),
        ...kitStandardsNotices(read, standards),
      ];
    },
  },
  sandbox: {
    // JetBrains' npm package lags the vendor's installer by months, and downloads the build into the home of the user
    // who installs it, so the image installs the build with the installer, as container/harnesses/junie/install.sh.
    // The latest build is the one the vendor's installer takes from its list, as readLatest says. GitHub's latest
    // release of the repository is not it: on 2026-12-04 it named 4294.1 while this list named 4231.3.
    install: {
      from: 'installer',
      shape: BUILD_SHAPE,
      latest: {
        url: 'https://raw.githubusercontent.com/jetbrains-junie/junie/main/update-info.jsonl',
        read: readLatest,
      },
    },
    versionArgument: 'JUNIE_VERSION',
    // `Junie version: 26.11.4 (4231.3)`: the build in the brackets is what the installer takes.
    readVersion: readBuild,
    versionRefusal: () => undefined,
    // Junie neither checks for an update nor applies one, and trusts /work in every run so that it reads the project's
    // AGENTS.md, .junie/AGENTS.md and .junie/agents/. Both are given to every run, and the bell's only with
    // "bell": true, so the trust is among the updates' entries, as Codex's managed configuration is for the same. So is
    // the locale: the container sets none, and Junie's Java then writes ASCII, turning every other character of what
    // it prints, its final response among it, into a question mark. C.UTF-8 is the image's one UTF-8 locale.
    updates: {
      environment: ['JUNIE_SKIP_UPDATE_CHECK=1', 'JUNIE_TRUST_PROJECT=true', 'LANG=C.UTF-8'],
      mounts: [],
    },
    // Its home: its sessions, its logs and its settings, which the agent writes.
    logDirectories: ['.junie'],
    hosts: [
      {
        host: 'ingrazzio-cloud-prod.labs.jb.gg',
        reason:
          "Junie's service, which every run sends its prompts and the code it reads to, for the model chosen and for " +
          'a helper model of another provider',
      },
    ],
    // Junie has no hook that runs a command when a turn ends, so it rings no bell.
    bell: { environment: [], mounts: [] },
    host: junieHost,
  },
};
