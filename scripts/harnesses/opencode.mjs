import { join } from 'node:path';
import { callFollowed, isRecord, jsonRecord, jsonRecords, stringOrNone, textFollowed } from '../agentrite-headless.mjs';
import {
  INSTRUCTIONS_SECTION,
  instructionPaths,
  isOwnStandards,
  messageOf,
  STANDARDS_PATH,
} from '../agentrite-instructions.mjs';
import { formattedLike, parseJsonc } from '../agentrite-json.mjs';
import {
  chosenFile,
  configurationName,
  localProviders,
  noFileNote,
  opencodeConfiguration,
  providersNote,
  readConfiguration,
} from '../agentrite-opencode-providers.mjs';
import { descriptionBlock, isKitWrapper, refreshedWrapper, wrapperBody } from '../agentrite-roles.mjs';

/** The variable by which a process finds itself inside a session. */
const SESSION_VARIABLE = 'OPENCODE_SESSION_ID';

/**
 * @typedef {import('../agentrite-headless.mjs').Call} Call
 * @typedef {import('../agentrite-headless.mjs').Followed} Followed
 * @typedef {import('../agentrite-instructions.mjs').ProjectFile} ProjectFile
 * @typedef {import('../agentrite-roles.mjs').Role} Role
 * @typedef {import('../agentrite-harness.mjs').Given} Given
 * @typedef {import('../agentrite-harness.mjs').Start} Start
 */

/**
 * @param {Role} role
 * @returns {string}
 */
function opencodeFile(role) {
  return `---\n${descriptionBlock(role.description)}mode: all\n---\n\n${wrapperBody(role.path)}`;
}

/**
 * The fields of one event of OpenCode's that the reader uses, each a string or absent: its type, its session, and of
 * its part the message, the part's own id and its text.
 *
 * @typedef {{
 *   type: string | undefined,
 *   sessionID: string | undefined,
 *   messageID: string | undefined,
 *   id: string | undefined,
 *   text: string | undefined,
 * }} OpencodeEvent
 */

/**
 * The event that one line of OpenCode's output holds, narrowed to the fields the reader uses, or `undefined` for a
 * line that is no JSON object.
 *
 * @param {string} line
 * @returns {OpencodeEvent | undefined}
 */
function opencodeEvent(line) {
  const parsed = jsonRecord(line);
  if (parsed === undefined) return undefined;
  const part = isRecord(parsed.part) ? parsed.part : {};
  return {
    type: stringOrNone(parsed.type),
    sessionID: stringOrNone(parsed.sessionID),
    messageID: stringOrNone(part.messageID),
    id: stringOrNone(part.id),
    text: stringOrNone(part.text),
  };
}

/**
 * What OpenCode printed: one JSON event per line. Every call of the model is a message of its own, ended by a
 * `step_finish`, so a step that called a tool before it answered printed more than one, and the final response is
 * the text of the message that the last `step_finish` closes.
 *
 * @param {string} stdout
 * @returns {{ response: string | undefined, session: string | undefined }}
 */
function readOpencode(stdout) {
  const events = stdout.split('\n').flatMap((line) => {
    const event = line.trim() === '' ? undefined : opencodeEvent(line);
    return event === undefined ? [] : [event];
  });
  const session = events.map((event) => event.sessionID).find((id) => id !== undefined);
  const message = events.findLast((event) => event.type === 'step_finish')?.messageID;
  if (message === undefined) return { response: undefined, session };
  // One text per part: the last event of a part counts, in the place the part first took.
  /** @type {Map<string | undefined, string>} */ const parts = new Map();
  for (const event of events) {
    if (event.type !== 'text' || event.messageID !== message || event.text === undefined) continue;
    parts.set(event.id, event.text);
  }
  return { response: parts.size === 0 ? undefined : [...parts.values()].join('\n\n'), session };
}

const OPENCODE_TOOLS = { shell: 'shell', paths: ['path'] };

// The error OpenCode gives a call it refused for lack of permission. It has no field of its own for a refusal, so this
// text is the only thing that tells a refused call from one that failed otherwise.
const OPENCODE_REFUSAL =
  'This non-interactive run cannot ask the user for permission, so the request was rejected. ' +
  'Continue without this action.';

/**
 * What OpenCode makes known in one line of its JSON events: a text, or a tool call, which it prints once the call
 * has ended.
 *
 * @param {string} line
 * @returns {Followed[]}
 */
function followOpencode(line) {
  const event = jsonRecord(line);
  if (event === undefined || !isRecord(event.part)) return [];
  const { part } = event;
  const time = typeof event.timestamp === 'number' ? event.timestamp : undefined;
  if (event.type === 'text') return textFollowed(time, part.text);
  if (event.type !== 'tool_use' || typeof part.tool !== 'string') return [];
  const input = isRecord(part.state) && isRecord(part.state.input) ? part.state.input : {};
  return [callFollowed(time, part.tool, input, OPENCODE_TOOLS)];
}

/**
 * The calls OpenCode refused for lack of permission: every `tool_use` event whose call ended in an error, and whose
 * error is the one of a refusal. A refusal carries no instant.
 *
 * @param {string} stdout
 * @returns {Call[]}
 */
function refusedOpencode(stdout) {
  return jsonRecords(stdout).flatMap((event) => {
    if (event.type !== 'tool_use' || !isRecord(event.part) || typeof event.part.tool !== 'string') return [];
    const { tool, state } = event.part;
    if (!isRecord(state) || state.status !== 'error' || state.error !== OPENCODE_REFUSAL) return [];
    return [callFollowed(undefined, tool, isRecord(state.input) ? state.input : {}, OPENCODE_TOOLS)];
  });
}

/**
 * The text of one `error` event, as OpenCode itself words it: the `message` of the error when it has one, its `type`
 * otherwise, and the JSON of the error when it has neither.
 *
 * @param {unknown} error
 * @returns {string}
 */
function errorText(error) {
  if (!isRecord(error)) return JSON.stringify(error) ?? '';
  if ('message' in error) return String(error.message);
  if ('type' in error) return String(error.type);
  return JSON.stringify(error);
}

/**
 * The errors that ended the step: every `error` event, in order, as OpenCode joins them. OpenCode prints no event for
 * a retry it recovered from, and a call that failed is a `tool_use` event, which is not read.
 *
 * @param {string} stdout
 * @returns {string[]}
 */
function errorsOpencode(stdout) {
  return jsonRecords(stdout)
    .filter((event) => event.type === 'error')
    .map((event) => errorText(event.error))
    .filter((text) => text !== '');
}

/**
 * Why an effort cannot be given with `model`: it already names a variant after a `#`, and the effort would be a
 * second one.
 *
 * @param {string} model
 * @returns {string | undefined}
 */
function opencodeEffortRefusal(model) {
  const hash = model.indexOf('#');
  if (hash === -1) return undefined;
  return (
    `--model ${model} names the variant ${model.slice(hash + 1)} and --effort gives another. ` +
    'Give the effort in one of them only'
  );
}

const CONFIGURATION_VARIABLE = 'OPENCODE_CONFIG_CONTENT';

/**
 * The configuration an interactive start is given: what `OPENCODE_CONFIG_CONTENT` holds in `environment`, read as
 * OpenCode reads it, with the role as `default_agent` and the model, when one is chosen, as `model` over it. The
 * terminal client of OpenCode 2 takes no `--agent` or `--model`, and takes this configuration only with
 * `--standalone`. Throws for a content that is no JSON object.
 *
 * @param {{ role: string, model: string | undefined }} choice
 * @param {Record<string, string | undefined>} environment
 * @returns {Record<string, string>}
 */
function opencodeInteractiveConfiguration({ role, model }, environment) {
  const given = environment[CONFIGURATION_VARIABLE];
  let held = {};
  if (given !== undefined && given !== '') {
    /** @type {unknown} */ let parsed;
    try {
      parsed = parseJsonc(given);
    } catch (error) {
      throw new Error(`${CONFIGURATION_VARIABLE} is not JSON: ${messageOf(error)}`);
    }
    if (!isRecord(parsed)) throw new Error(`${CONFIGURATION_VARIABLE} is not a JSON object`);
    held = parsed;
  }
  const content = { ...held, default_agent: role, ...(model === undefined ? {} : { model }) };
  return { [CONFIGURATION_VARIABLE]: JSON.stringify(content) };
}

/** OpenCode's configuration file at the project root, whose `instructions` list loads the kit's instructions. */
export const OPENCODE_FILE = 'opencode.json';

/** The schema of OpenCode's configuration, which OpenCode adds to `opencode.json` when it lacks it. */
const OPENCODE_SCHEMA = 'https://opencode.ai/config.json';

/**
 * The verdict on an `opencode.json` that does not load the kit's instructions: why, the paths of
 * `instructionPaths` it lacks, in their order, and the text that would make it load them, which is `undefined` for
 * a file that cannot be amended.
 *
 * @typedef {{ loads: false, problem: string, lacks: string[], content: string | undefined }} OpencodeFailure
 */

/**
 * Whether an `opencode.json` loads the kit's instructions, every path of `instructionPaths(standards)`, and when it
 * does not, the verdict on it.
 *
 * @param {ProjectFile} read
 * @param {string[]} standards
 * @returns {{ loads: true } | OpencodeFailure}
 */
export function opencodeVerdict(read, standards) {
  const all = instructionPaths(standards);
  if (!read.found) {
    const content = formattedLike('{}\n', { $schema: OPENCODE_SCHEMA, instructions: all });
    return { loads: false, problem: 'it is missing', lacks: all, content };
  }
  if ('error' in read) {
    return { loads: false, problem: `it cannot be read: ${read.error}`, lacks: all, content: undefined };
  }

  /** @type {unknown} */ let configuration;
  try {
    configuration = JSON.parse(read.text);
  } catch (error) {
    // OpenCode reads a file with comments in it, which JSON.parse does not, so the text is what is judged.
    const lacks = all.filter((path) => !read.text.includes(`"${path}"`));
    if (lacks.length === 0) return { loads: true };
    return { loads: false, problem: `it is not JSON: ${messageOf(error)}`, lacks, content: undefined };
  }
  if (typeof configuration !== 'object' || configuration === null || Array.isArray(configuration)) {
    return { loads: false, problem: 'it is not a JSON object', lacks: all, content: undefined };
  }

  const amend = (/** @type {unknown[]} */ instructions, /** @type {string[]} */ lacks) =>
    formattedLike(read.text, { ...configuration, instructions: [...instructions, ...lacks] });
  if (!('instructions' in configuration)) {
    return { loads: false, problem: 'it has no instructions list', lacks: all, content: amend([], all) };
  }
  const { instructions } = configuration;
  if (!Array.isArray(instructions)) {
    return { loads: false, problem: 'its instructions is not a list', lacks: all, content: undefined };
  }
  const lacks = all.filter((path) => !instructions.includes(path));
  if (lacks.length === 0) return { loads: true };
  return {
    loads: false,
    problem: `its instructions list does not hold ${lacks.join(' or ')}`,
    lacks,
    content: amend(instructions, lacks),
  };
}

/**
 * What `init` tells a project whose `opencode.json` it cannot amend, because of `problem`, and which lacks the paths
 * `lacks`.
 *
 * @param {string} problem
 * @param {string[]} lacks
 * @returns {string}
 */
export function opencodeInitNotice(problem, lacks) {
  return (
    `${OPENCODE_FILE} was left as it is, because ${problem}.\n` +
    "For OpenCode to read the kit's instructions, its instructions list must hold the paths below.\n" +
    `Add them by hand:\n\n${lacks.join('\n')}\n\n${INSTRUCTIONS_SECTION}\n`
  );
}

/**
 * What `refresh` tells a project whose `opencode.json` does not load the kit's instructions, because of `problem`,
 * and lacks the paths `lacks`.
 *
 * @param {string} problem
 * @param {string[]} lacks
 * @returns {string}
 */
export function opencodeRefreshNotice(problem, lacks) {
  return (
    `${OPENCODE_FILE} does not load the kit's instructions,\nbecause ${problem}.\n` +
    'OpenCode does not read them without the paths below in its instructions list, and refresh\n' +
    `does not add them:\n\n${lacks.join('\n')}\n\n${INSTRUCTIONS_SECTION}\n`
  );
}

/**
 * True when no file of the project's standards is the kit's and an `opencode.json` still lists the kit's:
 * in its `instructions` list, or, for a file that is not JSON, in quotes anywhere in its text, as `opencodeVerdict`
 * judges one. False for a file that is missing or cannot be read.
 *
 * @param {ProjectFile} read
 * @param {string[]} standards
 * @returns {boolean}
 */
export function opencodeLoadsKitStandards(read, standards) {
  if (!isOwnStandards(standards) || !('text' in read)) return false;
  /** @type {unknown} */ let configuration;
  try {
    configuration = JSON.parse(read.text);
  } catch {
    return read.text.includes(`"${STANDARDS_PATH}"`);
  }
  if (typeof configuration !== 'object' || configuration === null || !('instructions' in configuration)) return false;
  const { instructions } = configuration;
  return Array.isArray(instructions) && instructions.includes(STANDARDS_PATH);
}

/**
 * What `init` and `refresh` tell a project whose `opencode.json` lists the kit's standards beside its own.
 *
 * @param {string[]} standards
 * @returns {string}
 */
export function opencodeKitStandardsNotice(standards) {
  return (
    `${OPENCODE_FILE} lists the kit's standards.md, and the project's standards are ${standards.join(' and ')}. ` +
    'OpenCode then loads\n' +
    'both sets of rules. Remove this entry from its instructions list, which init and refresh do not remove:\n\n' +
    `${STANDARDS_PATH}\n\n${INSTRUCTIONS_SECTION}\n`
  );
}

/**
 * The notice of an `opencode.json` that lists the kit's standards beside the project's own, or none.
 *
 * @param {ProjectFile} read
 * @param {string[]} standards
 * @returns {string[]}
 */
function kitStandardsNotices(read, standards) {
  return opencodeLoadsKitStandards(read, standards) ? [opencodeKitStandardsNotice(standards)] : [];
}

/**
 * The kit's configuration of OpenCode, in its own directory, and where it is in the container: the file of OpenCode's
 * that stands above every other. It turns web search off, since OpenCode asks for consent at the first search and a
 * headless run, which cannot answer, fails with status 1.
 */
const KIT_CONFIGURATION = { path: 'opencode.json', target: '/etc/opencode/opencode.json' };

/** The directory of the host's OpenCode configuration, relative to the host's home. */
const HOST_DIRECTORY = '.config/opencode';

/**
 * What OpenCode in the sandbox is given of the host: with the local model server admitted, the local providers of
 * the host's OpenCode configuration, with their kept keys alone, in a copy of the kit's configuration that takes the
 * place of the kit's mount, and the line that names them. Nothing else of the host's file crosses, since it can hold
 * secrets. Without the model server, nothing of it is read.
 *
 * @param {string} home
 * @param {(path: string) => ProjectFile} read
 * @param {Start} start
 * @returns {Given}
 */
function opencodeHost(home, read, { modelServer, readKit }) {
  /** @type {Given} */ const nothing = { environment: [], mounts: [], files: [], secrets: [], notes: [] };
  if (!modelServer) return nothing;
  const directory = join(home, HOST_DIRECTORY);
  const json = read(`${HOST_DIRECTORY}/opencode.json`);
  const file = chosenFile(directory, json, read(`${HOST_DIRECTORY}/opencode.jsonc`));
  if (file === undefined) return { ...nothing, notes: [noFileNote(directory)] };
  const providers = localProviders(readConfiguration(file.text, file.path), file.path);
  const notes = [providersNote(file.path, Object.keys(providers))];
  if (Object.keys(providers).length === 0) return { ...nothing, notes };
  const kit = readKit(KIT_CONFIGURATION.path);
  if (!('text' in kit)) {
    throw new Error(`the kit's container/harnesses/opencode/${KIT_CONFIGURATION.path} cannot be read`);
  }
  const content = opencodeConfiguration(kit.text, providers);
  const configuration = { name: configurationName(content), content, target: KIT_CONFIGURATION.target };
  return { ...nothing, files: [configuration], notes };
}

/**
 * Why the sandbox cannot hold `version` of OpenCode, whose origin is `origin` as the message names it: the kit needs
 * OpenCode 2. A pre-release of the shape `0.0.0-<tag>` is let through, since it is a build of the current line.
 *
 * @param {string} version
 * @param {string} origin
 * @returns {string | undefined}
 */
function opencodeVersionRefusal(version, origin) {
  if (/^0\.0\.0-/.test(version) || Number.parseInt(version, 10) >= 2) return undefined;
  return (
    `the version ${version} of OpenCode, from ${origin}, is below 2, and the kit needs OpenCode 2. ` +
    'Install OpenCode 2, @opencode/cli, on the host, or give a version of 2 in sandbox/compose.project.yml, ' +
    'or keep the release of the kit before the one that holds OpenCode 2'
  );
}

/**
 * OpenCode, as the kit knows it.
 *
 * @type {import('../agentrite-harness.mjs').Harness}
 */
export const opencode = {
  name: 'opencode',
  title: 'OpenCode',
  wrappers: {
    directory: '.opencode/agents',
    render: opencodeFile,
    // The names of the agents OpenCode 2 has of its own, as its documentation writes them on 2026-11-27:
    // https://opencode.ai/docs/agents/
    ownAgents: ['build', 'plan', 'general', 'explore', 'compaction', 'title', 'summary'],
    extension: '.md',
    isKit: isKitWrapper,
    refreshed: refreshedWrapper,
  },
  start: {
    command: 'opencode',
    skipPermissions: { interactive: ['--auto'], headless: ['--auto'] },
    // `--standalone` gives a start a server of its own, so that the configuration in its environment holds. A session
    // is given no `--prompt`, since the terminal client sends it on its own agent `build` before it has read the
    // others, OpenCode's issue 63192 of 2026-12-06: the developer gives the prompt as the first message.
    interactive: (options) => ['--standalone', ...options],
    headless: (options, prompt) => ['run', '--standalone', ...options, '--', prompt],
    role: (role) => ({ options: ['--agent', role], opening: undefined }),
    // OpenCode 2 takes a variant, the provider's own reasoning effort, only as part of the model.
    effort: (model, level) => ({ model: `${model}#${level}`, options: [] }),
    effortRefusal: opencodeEffortRefusal,
    interactiveConfiguration: opencodeInteractiveConfiguration,
    typedPrompt: true,
    ownVariables: [],
  },
  headless: {
    arguments(session) {
      return { args: ['--format', 'json', ...(session === undefined ? [] : ['--session', session])], session };
    },
    read: readOpencode,
    follower: () => followOpencode,
    refused: refusedOpencode,
    errors: errorsOpencode,
  },
  instructions: {
    file: OPENCODE_FILE,
    // Judged on the file as it was read, since amending only adds: the notice of the kit's standards beside the
    // project's own holds for the amended file too.
    init(read, standards) {
      const kitStandards = kitStandardsNotices(read, standards);
      const verdict = opencodeVerdict(read, standards);
      if (verdict.loads) {
        const line = `skipped ${OPENCODE_FILE}, which loads ${instructionPaths(standards).join(' and ')}`;
        return { content: undefined, line, notices: kitStandards };
      }
      if (verdict.content === undefined) {
        return {
          content: undefined,
          line: `skipped ${OPENCODE_FILE}, which cannot be amended`,
          notices: [opencodeInitNotice(verdict.problem, verdict.lacks), ...kitStandards],
        };
      }
      const line = `${read.found ? 'changed' : 'wrote'} ${OPENCODE_FILE}`;
      return { content: verdict.content, line, notices: kitStandards };
    },
    refresh(read, standards) {
      const verdict = opencodeVerdict(read, standards);
      return [
        ...(verdict.loads ? [] : [opencodeRefreshNotice(verdict.problem, verdict.lacks)]),
        ...kitStandardsNotices(read, standards),
      ];
    },
  },
  sandbox: {
    install: { from: 'npm', package: '@opencode/cli' },
    versionArgument: 'OPENCODE_VERSION',
    // `opencode v2.4.2`, `2.4.2`, or a pre-release as `0.0.0-dev-202611270456`: the first word of the first line that
    // has the shape of a version once a leading `v` is taken off.
    readVersion(printed) {
      const words = printed.split('\n')[0].trim().split(/\s+/);
      return words.map((word) => word.replace(/^v/, '')).find((word) => /^\d+\.\d+\.\d+/.test(word));
    },
    versionRefusal: opencodeVersionRefusal,
    // OpenCode has no switch in the environment, so it is pointed at a configuration that sets update to disable. Its
    // project opencode.json does not override that key. A file the host member gives at the same target replaces the
    // mount.
    updates: {
      environment: [`OPENCODE_CONFIG=${KIT_CONFIGURATION.target}`],
      mounts: [{ from: 'kit', ...KIT_CONFIGURATION }],
    },
    // Its data directory, which holds its sessions and its login.
    logDirectories: ['.local/share/opencode'],
    hosts: [
      { host: 'models.opencode.ai', reason: 'OpenCode fetches its model catalog from it' },
      { host: 'auth.openai.com', reason: "OpenCode's login with a ChatGPT account, and every refresh of its token" },
      { host: 'chatgpt.com', reason: 'OpenCode sends the prompts of a ChatGPT login here' },
    ],
    // Its plugin, a directory named under `plugins` in a configuration that OpenCode merges over the others. The plugin
    // runs ring-bell.sh, which the wrapper mounts in the directory above it.
    bell: {
      environment: ['OPENCODE_CONFIG_CONTENT={"plugins":["/etc/agentrite/bell/opencode-plugin"]}'],
      mounts: [{ from: 'kit', path: 'bell-plugin', target: '/etc/agentrite/bell/opencode-plugin' }],
    },
    host: opencodeHost,
    // Its login is rows of the database that holds its sessions.
    shared: {
      logins: [],
      settings: ['.config/opencode', '.local/state/opencode/model.json'],
      databaseLogins: [
        {
          path: '.local/share/opencode/opencode.db',
          tables: ['credential', 'account', 'account_state', 'control_account'],
        },
      ],
      loginState: [],
    },
  },
  session: {
    variables: [SESSION_VARIABLE],
    read: (environment) => environment[SESSION_VARIABLE] || undefined,
  },
};
