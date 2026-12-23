import { randomUUID } from 'node:crypto';
import { callFollowed, isRecord, jsonRecord, jsonRecords, stringOrNone } from '../agentrite-headless.mjs';
import { descriptionBlock, isKitWrapper, refreshedWrapper, wrapperBody } from '../agentrite-roles.mjs';
import { tokenFileGiven } from '../agentrite-token-file.mjs';
import { claude } from './claude.mjs';

/**
 * @typedef {import('../agentrite-headless.mjs').Followed} Followed
 * @typedef {import('../agentrite-harness.mjs').Given} Given
 * @typedef {import('../agentrite-harness.mjs').Start} Start
 * @typedef {import('../agentrite-instructions.mjs').ProjectFile} ProjectFile
 * @typedef {import('../agentrite-roles.mjs').Role} Role
 */

/** The token's file, relative to the developer's configuration directory. */
const TOKEN_FILE = 'agentrite/copilot-token';

/** The shell tool of Copilot CLI, whose command is what a call of it is followed by. */
const SHELL = 'bash';

/**
 * An agent without `tools` has every tool.
 *
 * @param {Role} role
 * @returns {string}
 */
function copilotFile(role) {
  return `---\nname: ${role.name}\n${descriptionBlock(role.description)}---\n\n${wrapperBody(role.path)}`;
}

/**
 * The text of a line that is a message of the step's agent, or `undefined` for any other line. A subagent's line has
 * an `agentId`, and a turn that only calls a tool prints an empty message.
 *
 * @param {Record<string, unknown>} line
 * @returns {string | undefined}
 */
function messageOf(line) {
  if (line.type !== 'assistant.message' || line.agentId !== undefined || !isRecord(line.data)) return undefined;
  const content = stringOrNone(line.data.content);
  return content === '' ? undefined : content;
}

/**
 * What `copilot --output-format json` printed: one JSON object per line. The final response is the last message of
 * the step's agent, and the session the `sessionId` of the last `result` line, which a run that was cut off lacks.
 *
 * @param {string} stdout
 * @returns {{ response: string | undefined, session: string | undefined }}
 */
function readCopilot(stdout) {
  const lines = jsonRecords(stdout);
  const result = lines.findLast((line) => line.type === 'result');
  return {
    response: lines.map(messageOf).findLast((content) => content !== undefined),
    session: stringOrNone(result?.sessionId),
  };
}

/**
 * The call a line starts, of a tool or of a subagent, or none. Only the shell tool gives its command. No call gives a
 * description, since a call is labelled by its description before its command.
 *
 * @param {number | undefined} time
 * @param {string} type
 * @param {Record<string, unknown>} data
 * @returns {Followed[]}
 */
function callsOf(time, type, data) {
  const names = { shell: SHELL, paths: [] };
  if (type === 'subagent.started' && typeof data.agentName === 'string') {
    return [callFollowed(time, data.agentName, {}, names)];
  }
  if (type !== 'tool.execution_start' || typeof data.toolName !== 'string') return [];
  const command = data.toolName === SHELL && isRecord(data.arguments) ? data.arguments.command : undefined;
  return [callFollowed(time, data.toolName, { command }, names)];
}

/**
 * What Copilot CLI makes known in one line of its stream: a message of the step's agent, or a tool or subagent that
 * starts, a subagent's among them.
 *
 * @param {string} line
 * @returns {Followed[]}
 */
function followCopilot(line) {
  const printed = jsonRecord(line);
  if (printed === undefined || !isRecord(printed.data)) return [];
  const timestamp = typeof printed.timestamp === 'string' ? Date.parse(printed.timestamp) : NaN;
  const time = Number.isNaN(timestamp) ? undefined : timestamp;
  const message = messageOf(printed);
  // Not by `textFollowed`, which drops a message of line breaks alone: such a message can be the response.
  if (message !== undefined) return [{ kind: 'text', time, text: message }];
  return callsOf(time, String(printed.type), printed.data);
}

/**
 * The errors of a run that failed: the `message` of each `session.error` line, in order, when the `exitCode` of the
 * `result` line is not 0 or the run printed none. The stream of a run that ended well may hold an error it recovered
 * from.
 *
 * @param {string} stdout
 * @returns {string[]}
 */
function errorsCopilot(stdout) {
  const lines = jsonRecords(stdout);
  if (lines.findLast((line) => line.type === 'result')?.exitCode === 0) return [];
  return lines.flatMap((line) => {
    if (line.type !== 'session.error' || !isRecord(line.data)) return [];
    const message = stringOrNone(line.data.message);
    return message === undefined || message === '' ? [] : [message];
  });
}

/**
 * What Copilot CLI in the sandbox is given of the host: the token, from the developer's file `agentrite/copilot-token`
 * in the configuration directory, as `COPILOT_GITHUB_TOKEN`, which goes before a login `copilot` kept.
 *
 * @param {string} _home
 * @param {(path: string) => ProjectFile} _read
 * @param {Start} start
 * @returns {Given}
 */
function copilotHost(_home, _read, start) {
  return tokenFileGiven({ title: 'Copilot CLI', file: TOKEN_FILE, variable: 'COPILOT_GITHUB_TOKEN' }, start);
}

/**
 * Copilot CLI, as the kit knows it.
 *
 * @type {import('../agentrite-harness.mjs').Harness}
 */
export const copilot = {
  name: 'copilot',
  title: 'Copilot CLI',
  wrappers: {
    directory: '.github/agents',
    render: copilotFile,
    // The names of the agents `copilot` has of its own: those its documentation names on 2026-12-12, and `rem-agent`,
    // whose definition release 1.0.125 holds.
    ownAgents: [
      'explore',
      'task',
      'general-purpose',
      'code-review',
      'research',
      'rubber-duck',
      'security-review',
      'rem-agent',
    ],
    extension: '.agent.md',
    isKit: isKitWrapper,
    refreshed: refreshedWrapper,
  },
  start: {
    command: 'copilot',
    skipPermissions: { interactive: ['--allow-all'], headless: ['--allow-all'] },
    // The prompt is joined to its option, so it needs no `--` before it.
    interactive: (options, prompt) => [...options, `--interactive=${prompt}`],
    headless: (options, prompt) => [...options, `--prompt=${prompt}`],
    role: (role) => ({ options: [`--agent=${role}`], opening: undefined }),
    effort: (model, level) => ({ model, options: [`--reasoning-effort=${level}`] }),
    effortRefusal: () => undefined,
    interactiveConfiguration: () => undefined,
    typedPrompt: false,
    ownVariables: [],
  },
  headless: {
    arguments(session) {
      const stream = ['--output-format', 'json'];
      if (session !== undefined) return { args: [...stream, `--resume=${session}`], session };
      const id = randomUUID();
      return { args: [...stream, `--session-id=${id}`], session: id };
    },
    read: readCopilot,
    follower: () => followCopilot,
    // Without `--allow-all` a headless run denies what it would ask for and goes on, which the kit does not read.
    refused: () => [],
    errors: errorsCopilot,
  },
  // Copilot CLI reads CLAUDE.md and the files it imports, so the file and its judgement are Claude Code's.
  instructions: claude.instructions,
  sandbox: {
    install: { from: 'npm', package: '@github/copilot' },
    versionArgument: 'COPILOT_VERSION',
    // `GitHub Copilot CLI 1.0.125.`, and then a line that names `copilot update`.
    readVersion: (printed) => /^GitHub Copilot CLI (\S+)\.$/.exec(printed.split('\n')[0].trim())?.[1],
    versionRefusal: () => undefined,
    // Stops the download of a newer release, and the run of one downloaded before.
    updates: { environment: ['COPILOT_AUTO_UPDATE=false'], mounts: [] },
    // Its settings, its sessions, its hooks and its logs.
    logDirectories: ['.copilot'],
    hosts: [
      {
        host: 'api.github.com',
        reason: 'GitHub, which Copilot CLI contacts in every run, to log in with the token and for its account',
      },
      {
        host: 'api.individual.githubcopilot.com',
        reason:
          "Copilot's service for a licence of a personal account, which every run sends its prompts and the code " +
          'it reads to',
      },
    ],
    // A hooks file of the user's hooks directory, which is inside the log directory, so the wrapper makes its mount
    // point as the developer.
    bell: {
      environment: [],
      mounts: [{ from: 'kit', path: 'bell-hooks.json', target: '/home/agent/.copilot/hooks/agentrite-bell.json' }],
    },
    host: copilotHost,
    // A token of the host is its login, so no file holds one.
    shared: {
      logins: [],
      settings: ['.copilot/config.json'],
      databaseLogins: [],
      loginState: [],
    },
  },
  // Which variable Copilot CLI sets in a session was not checked, so it has none.
  session: { variables: [], read: () => undefined },
};
