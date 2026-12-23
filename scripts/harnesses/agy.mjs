import { isRecord, jsonRecord, jsonRecords, stringOrNone, textFollowed } from '../agentrite-headless.mjs';
import {
  fileProblem,
  INSTRUCTIONS_SECTION,
  instructionPaths,
  namesKitStandards,
  pathsLacked,
  STANDARDS_PATH,
} from '../agentrite-instructions.mjs';
import {
  descriptionBlock,
  isKitWrapper,
  openingWords,
  refreshedWrapper,
  wrapperBody,
} from '../agentrite-roles.mjs';

/** The variable by which a process finds itself inside a session. */
const SESSION_VARIABLE = 'ANTIGRAVITY_CONVERSATION_ID';

/**
 * @typedef {import('../agentrite-headless.mjs').Followed} Followed
 * @typedef {import('../agentrite-harness.mjs').Given} Given
 * @typedef {import('../agentrite-harness.mjs').Start} Start
 * @typedef {import('../agentrite-instructions.mjs').ProjectFile} ProjectFile
 * @typedef {import('../agentrite-roles.mjs').Role} Role
 */

/** The file `agy` reads the kit's instructions from, beside the project's own `AGENTS.md` that it reads as well. */
const AGY_FILE = '.agents/AGENTS.md';

/** The shape of a version of `agy`, as `agy --version` prints it. */
const VERSION_SHAPE = '^[0-9]+\\.[0-9]+\\.[0-9]+$';

/** The vendor's service that serves the manifests of the latest release, as its installer names it. */
const MANIFEST_BASE = 'https://antigravity-cli-auto-updater-974169037036.us-central1.run.app/manifests';

/** The platform of a manifest for each architecture Node names, as the vendor's installer names them. */
const PLATFORMS = { x64: 'linux_amd64', arm64: 'linux_arm64' };

/** The login's file, relative to the project's log directory. */
const LOGIN_FILE = '.gemini/antigravity-cli/antigravity-oauth-token';

/** What the error of a run that is not logged in holds, as `agy` words it. */
const NOT_LOGGED_IN_ERROR = 'authentication failed or timed out';

/** What the kit says of a missing login, for a step that failed for it and for a start. */
const NOT_LOGGED_IN =
  'Antigravity CLI is not logged in. Log it in from a session of agy, in the sandbox with ./sandbox.sh --in-place ' +
  'agy: open the address it prints on the host, and paste the code the page shows.';

/**
 * The tools of a wrapper, as the names of `agy`'s documentation of custom agents when this was written. A release
 * that does not know a name may make a subagent hang, which only a session that hands work to a role meets.
 */
const WRAPPER_TOOLS = ['read_file', 'write_file', 'edit_file', 'run_command'];

/**
 * @param {Role} role
 * @returns {string}
 */
function agyFile(role) {
  const tools = WRAPPER_TOOLS.map((tool) => `  - ${tool}\n`).join('');
  const front = `name: ${role.name}\n${descriptionBlock(role.description)}mainAgent: false\ntools:\n${tools}`;
  return `---\n${front}---\n\n${wrapperBody(role.path)}`;
}

/**
 * The text of an `error` of a `result` or of a step: a string, or an object with a `message`.
 *
 * @param {unknown} error
 * @returns {string | undefined}
 */
function errorText(error) {
  if (typeof error === 'string' && error !== '') return error;
  if (isRecord(error) && typeof error.message === 'string' && error.message !== '') return error.message;
  return undefined;
}

/**
 * What `agy --print --output-format stream-json` printed: one JSON object per line. The conversation is the
 * `conversation_id` of the first line when its `event` is `init`, which a run that failed before it started prints
 * none of, and the final response is the `response` under `result` of the last `result` line.
 *
 * @param {string} stdout
 * @returns {{ response: string | undefined, session: string | undefined }}
 */
function readAgy(stdout) {
  const lines = jsonRecords(stdout);
  const first = lines[0];
  const session = first?.event === 'init' ? stringOrNone(first.conversation_id) : undefined;
  const result = lines.findLast((line) => line.event === 'result')?.result;
  const response = isRecord(result) ? stringOrNone(result.response) : undefined;
  return { response: response === '' ? undefined : response, session };
}

/**
 * The error of the last `result` line: its `error`, written with its `status` when that is not `SUCCESS`, or the
 * `status` alone. The `error` of a step is never read, since a run may go on after a tool failed. A run that is not
 * logged in is named as that. A run with no `result` line gives none.
 *
 * @param {string} stdout
 * @returns {string[]}
 */
function errorsAgy(stdout) {
  const result = jsonRecords(stdout).findLast((line) => line.event === 'result')?.result;
  if (!isRecord(result)) return [];
  const status = stringOrNone(result.status);
  const text = errorText(result.error);
  if (text?.includes(NOT_LOGGED_IN_ERROR)) return [NOT_LOGGED_IN];
  if (status === undefined || status === 'SUCCESS') return text === undefined ? [] : [text];
  return [text === undefined ? status : `${status}: ${text}`];
}

/**
 * @param {string} tool
 * @returns {Followed}
 */
function callOf(tool) {
  return {
    kind: 'call',
    time: undefined,
    tool,
    description: undefined,
    path: undefined,
    pattern: undefined,
    command: undefined,
  };
}

/**
 * What `agy` makes known in one line of its stream: a `tool` step that is `DONE` as a call of the `name` of its
 * `tool_info`, a step that starts subagents and is `DONE` as a call of the `type_name` of each, and the `response`
 * of a `result` line. A step is printed `ACTIVE` and then `DONE`, so the `DONE` line is the one shown, once.
 *
 * @param {string} line
 * @returns {Followed[]}
 */
function followAgy(line) {
  const printed = jsonRecord(line);
  if (printed?.event === 'result') {
    return isRecord(printed.result) ? textFollowed(undefined, printed.result.response) : [];
  }
  const step = printed?.event === 'step_update' ? printed.step_update : undefined;
  if (!isRecord(step) || step.state !== 'DONE') return [];
  if (isRecord(step.subagent_info) && Array.isArray(step.subagent_info.subagents)) {
    return step.subagent_info.subagents
      .map((subagent) => (isRecord(subagent) ? stringOrNone(subagent.type_name) : undefined))
      .filter((type) => type !== undefined)
      .map((type) => callOf(type));
  }
  const name = step.step_type === 'tool' && isRecord(step.tool_info) ? stringOrNone(step.tool_info.name) : undefined;
  return name === undefined ? [] : [callOf(name)];
}

/**
 * A file names a path where it holds it as the target of a link from the file, in an import or in a sentence.
 *
 * @param {string} text
 * @param {string} path
 * @returns {boolean}
 */
function namesPath(text, path) {
  return text.includes(`](../${path})`);
}

/**
 * The line that imports a path of the kit's instructions in `.agents/AGENTS.md`, which `agy` inlines.
 *
 * @param {string} path
 * @returns {string}
 */
function importLine(path) {
  return `@[${path.split('/').at(-1)}](../${path})`;
}

/**
 * The text of a missing `.agents/AGENTS.md`, which imports the process and the standards.
 *
 * @param {string[]} standards
 * @returns {string}
 */
function agyInstructions(standards) {
  return `# The kit's instructions\n\n${instructionPaths(standards).map((path) => `${importLine(path)}\n`).join('')}`;
}

/**
 * What `init` tells a project whose `.agents/AGENTS.md` exists and does not import `lacks`.
 *
 * @param {string[]} lacks
 * @returns {string}
 */
export function agyInitNotice(lacks) {
  return (
    `${AGY_FILE} exists and was left as it is. Antigravity CLI reads the kit's instructions only when the file\n` +
    'imports the paths below, and init does not amend it. Add them by hand:\n\n' +
    `${lacks.map(importLine).join('\n')}\n\n${INSTRUCTIONS_SECTION}\n`
  );
}

/**
 * What `refresh` tells a project whose `.agents/AGENTS.md` does not load the kit's instructions, because of
 * `problem`, and does not import `lacks`.
 *
 * @param {string} problem
 * @param {string[]} lacks
 * @returns {string}
 */
export function agyRefreshNotice(problem, lacks) {
  return (
    `${AGY_FILE} does not load the kit's instructions, because ${problem}. Antigravity CLI does not read them\n` +
    'unless the file imports the paths below, and refresh does not add them:\n\n' +
    `${lacks.map(importLine).join('\n')}\n\n${INSTRUCTIONS_SECTION}\n`
  );
}

/**
 * What `init` and `refresh` tell a project whose `.agents/AGENTS.md` imports the kit's standards beside its own.
 *
 * @param {string[]} standards
 * @returns {string}
 */
export function agyKitStandardsNotice(standards) {
  return (
    `${AGY_FILE} imports the kit's standards.md, and the project's standards are ${standards.join(' and ')}.\n` +
    'Antigravity CLI then reads both sets of rules. Remove this line from the file, which init and refresh\n' +
    `do not remove:\n\n${importLine(STANDARDS_PATH)}\n\n${INSTRUCTIONS_SECTION}\n`
  );
}

/**
 * @param {ProjectFile} read
 * @param {string[]} standards
 * @returns {string[]}
 */
function kitStandardsNotices(read, standards) {
  return namesKitStandards(read, standards, namesPath) ? [agyKitStandardsNotice(standards)] : [];
}

/**
 * The version `agy --version` printed: the first line, when it is one of the shape of a version.
 *
 * @param {string} printed
 * @returns {string | undefined}
 */
function readVersion(printed) {
  const version = printed.split('\n')[0].trim();
  return new RegExp(VERSION_SHAPE).test(version) ? version : undefined;
}

/**
 * The address of the vendor's manifest of its latest release for the image's architecture, as its installer reads
 * it on 2026-12-04: `<base>/manifests/<platform>.json`. A musl libc has a platform of its own, which the image does
 * not need.
 *
 * @param {string} architecture
 * @returns {string | undefined}
 */
function manifestUrl(architecture) {
  const platform = /** @type {Record<string, string>} */ (PLATFORMS)[architecture];
  return platform === undefined ? undefined : `${MANIFEST_BASE}/${platform}.json`;
}

/**
 * The `version` of the vendor's manifest, when it has the shape of a version.
 *
 * @param {string} text
 * @returns {string | undefined}
 */
function readLatest(text) {
  let manifest;
  try {
    manifest = JSON.parse(text);
  } catch {
    return undefined;
  }
  const version = isRecord(manifest) ? manifest.version : undefined;
  return typeof version === 'string' && new RegExp(VERSION_SHAPE).test(version) ? version : undefined;
}

/**
 * What `agy` in the sandbox is given of the host: nothing, but a note when the project's log directory holds no
 * login of it. The kit does not check before each run, since on the host `agy` may keep its login in a keyring.
 *
 * @param {string} _home
 * @param {(path: string) => ProjectFile} _read
 * @param {Start} start
 * @returns {Given}
 */
function agyHost(_home, _read, { inLogs }) {
  const notes = inLogs(LOGIN_FILE)
    ? []
    : [`There is no login of Antigravity CLI in this project's log directory. ${NOT_LOGGED_IN}`];
  return { environment: [], mounts: [], files: [], secrets: [], notes };
}

/**
 * Antigravity CLI, as the kit knows it.
 *
 * @type {import('../agentrite-harness.mjs').Harness}
 */
export const agy = {
  name: 'agy',
  title: 'Antigravity CLI',
  wrappers: {
    directory: '.agents/agents',
    render: agyFile,
    // The names of the agents `agy` 1.5.23 has of its own, as its error for an unknown agent lists them on
    // 2026-12-04: `unknown agent "x" (available: ...)`.
    ownAgents: ['research', 'browser', 'self'],
    extension: '.md',
    isKit: isKitWrapper,
    refreshed: refreshedWrapper,
  },
  start: {
    command: 'agy',
    skipPermissions: {
      interactive: ['--dangerously-skip-permissions'],
      headless: ['--dangerously-skip-permissions'],
    },
    // The prompt is joined to its option, so `agy` cannot take it for an option. Checked on `agy` 1.5.23, which
    // parses its options with Go's flag package: `--print=<prompt>`, `--prompt-interactive=<prompt>` and
    // `--model=<id>` are accepted.
    interactive: (options, prompt) => [...options, `--prompt-interactive=${prompt}`],
    headless: (options, prompt) => [...options, `--print=${prompt}`],
    // A custom agent has only the tools its file lists, so a run opens with the role's words and keeps all its tools.
    role: (role, file) => ({ options: [], opening: openingWords(role, file) }),
    effort: (model, level) => ({ model, options: [`--effort=${level}`] }),
    effortRefusal: () => undefined,
    interactiveConfiguration: () => undefined,
    typedPrompt: false,
    ownVariables: [],
  },
  headless: {
    // A new run chooses no conversation: `agy` makes it and prints its id on the `init` line.
    arguments(session) {
      const stream = ['--output-format', 'stream-json'];
      return { args: session === undefined ? stream : [...stream, '--conversation', session], session };
    },
    read: readAgy,
    follower: () => followAgy,
    // Without a mode the sandbox runs `agy` with every tool approved, and a refusal is printed on stderr only.
    refused: () => [],
    errors: errorsAgy,
  },
  instructions: {
    file: AGY_FILE,
    init(read, standards) {
      if (!read.found) return { content: agyInstructions(standards), line: `wrote ${AGY_FILE}`, notices: [] };
      const kitStandards = kitStandardsNotices(read, standards);
      const lacks = pathsLacked(read, standards, namesPath);
      if (lacks.length === 0) {
        const line = `skipped ${AGY_FILE}, which loads ${instructionPaths(standards).join(' and ')}`;
        return { content: undefined, line, notices: kitStandards };
      }
      return {
        content: undefined,
        line: `skipped ${AGY_FILE}, which does not name the kit's instructions`,
        notices: [agyInitNotice(lacks), ...kitStandards],
      };
    },
    // `refresh` writes no missing file: it says so.
    refresh(read, standards) {
      const lacks = pathsLacked(read, standards, namesPath);
      return [
        ...(lacks.length > 0 ? [agyRefreshNotice(fileProblem(read, lacks), lacks)] : []),
        ...kitStandardsNotices(read, standards),
      ];
    },
  },
  sandbox: {
    // `agy` is not on npm, and its vendor publishes only its latest release, with its SHA-512, in a manifest that
    // the vendor's installer reads. The image installs the release that manifest names when it is built, as
    // container/harnesses/agy/install.sh, and no version a project or the host holds.
    install: { from: 'latest', shape: VERSION_SHAPE, latest: { url: manifestUrl, read: readLatest } },
    versionArgument: 'AGY_VERSION',
    readVersion,
    versionRefusal: () => undefined,
    updates: { environment: ['AGY_CLI_DISABLE_AUTO_UPDATE=true'], mounts: [] },
    // Its login, its settings, its logs and its hooks file, which the agent writes.
    logDirectories: ['.gemini'],
    hosts: [
      {
        host: 'daily-cloudcode-pa.googleapis.com',
        reason: "Antigravity CLI's service, which every run sends its prompts and the code it reads to",
      },
      { host: 'aicode.googleapis.com', reason: 'Antigravity CLI contacts it in every run' },
      { host: 'www.googleapis.com', reason: 'Antigravity CLI reads the account it is logged in with from it' },
      {
        host: 'oauth2.googleapis.com',
        reason: "Antigravity CLI's login, the exchange of the pasted code and every refresh of its token",
      },
    ],
    // The hooks file of `agy`, whose `Stop` hook runs ring-bell.sh when the loop ends. The file is inside the log
    // directory, so the wrapper makes its mount point as the developer.
    bell: {
      environment: [],
      mounts: [{ from: 'kit', path: 'bell-hooks.json', target: '/home/agent/.gemini/config/hooks.json' }],
    },
    host: agyHost,
    shared: {
      logins: [LOGIN_FILE, '.config/antigravity/credential-user-scope'],
      settings: [
        '.gemini/antigravity-cli/settings.json',
        '.gemini/config/config.json',
        '.gemini/config/mcp_config.json',
      ],
      databaseLogins: [],
      loginState: [],
    },
  },
  session: {
    variables: [SESSION_VARIABLE],
    read: (environment) => environment[SESSION_VARIABLE] || undefined,
  },
};
