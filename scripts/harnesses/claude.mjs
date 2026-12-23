import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { cleanupPeriodOf } from '../agentrite-cleanup-period.mjs';
import { callFollowed, isRecord, jsonRecord, jsonRecords, stringOrNone, textFollowed } from '../agentrite-headless.mjs';
import { INSTRUCTIONS_SECTION, instructionPaths, isOwnStandards, STANDARDS_PATH } from '../agentrite-instructions.mjs';
import { descriptionBlock, isKitWrapper, refreshedWrapper, wrapperBody } from '../agentrite-roles.mjs';
import { tokenFileGiven } from '../agentrite-token-file.mjs';

/** The variable by which a process finds itself inside a session. */
const SESSION_VARIABLE = 'CLAUDE_CODE_SESSION_ID';

/** The variable Claude Code reads the token of `claude setup-token` from, before its saved login. */
const TOKEN_VARIABLE = 'CLAUDE_CODE_OAUTH_TOKEN';

/**
 * @typedef {import('../agentrite-headless.mjs').Call} Call
 * @typedef {import('../agentrite-headless.mjs').Followed} Followed
 * @typedef {import('../agentrite-instructions.mjs').ProjectFile} ProjectFile
 * @typedef {import('../agentrite-roles.mjs').Role} Role
 * @typedef {import('../agentrite-harness.mjs').Start} Start
 * @typedef {import('../agentrite-harness.mjs').Given} Given
 */

/** The file Claude Code reads the kit's instructions from, at the project root. */
const CLAUDE_FILE = 'CLAUDE.md';

/**
 * @param {Role} role
 * @returns {string}
 */
function claudeFile(role) {
  return `---\nname: ${role.name}\n${descriptionBlock(role.description)}---\n\n${wrapperBody(role.path)}`;
}

const CLAUDE_TOOLS = { shell: 'Bash', paths: ['file_path', 'notebook_path'] };

/**
 * The calls Claude Code refused for lack of permission: those of `permission_denials` of every `result` event, since
 * a step can end several turns and each turn ends with a `result` event of its own. A refusal carries no instant.
 *
 * @param {string} stdout
 * @returns {Call[]}
 */
function refusedClaude(stdout) {
  return jsonRecords(stdout)
    .filter((event) => event.type === 'result' && Array.isArray(event.permission_denials))
    .flatMap((event) => /** @type {unknown[]} */ (event.permission_denials))
    .filter(isRecord)
    .flatMap((denial) => {
      if (typeof denial.tool_name !== 'string') return [];
      const input = isRecord(denial.tool_input) ? denial.tool_input : {};
      return [callFollowed(undefined, denial.tool_name, input, CLAUDE_TOOLS)];
    });
}

/**
 * The error that ended the step: the text of the last `result` event when it is an error, which is its `result`, or
 * the strings of its `errors` for a failure before any turn. Only the last `result` ends the step, so an earlier one
 * with an error is one the step went on after, and the `assistant` event that repeats the error and the `tool_result`
 * of a failed tool call are not read.
 *
 * @param {string} stdout
 * @returns {string[]}
 */
function errorsClaude(stdout) {
  const ended = jsonRecords(stdout).findLast((event) => event.type === 'result');
  if (ended?.is_error !== true) return [];
  if (typeof ended.result === 'string' && ended.result !== '') return [ended.result];
  if (!Array.isArray(ended.errors)) return [];
  return ended.errors.filter((text) => typeof text === 'string' && text !== '');
}

/**
 * What Claude Code makes known in one line of `stream-json`: the text blocks and tool calls of an event of the step's
 * agent's message, in their order. An event of a subagent's carries the id of the call that started it.
 *
 * @param {string} line
 * @returns {Followed[]}
 */
function followClaude(line) {
  const event = jsonRecord(line);
  if (event?.type !== 'assistant' || typeof event.parent_tool_use_id === 'string') return [];
  if (!isRecord(event.message)) return [];
  const { content } = event.message;
  if (!Array.isArray(content)) return [];
  const timestamp = typeof event.timestamp === 'string' ? Date.parse(event.timestamp) : NaN;
  const time = Number.isNaN(timestamp) ? undefined : timestamp;
  return content.filter(isRecord).flatMap((block) => {
    if (block.type === 'text') return textFollowed(time, block.text);
    if (block.type !== 'tool_use' || typeof block.name !== 'string') return [];
    return [callFollowed(time, block.name, isRecord(block.input) ? block.input : {}, CLAUDE_TOOLS)];
  });
}

/**
 * The lines `CLAUDE.md` must hold for Claude Code to load the kit's instructions, in the order init writes them.
 *
 * @param {string[]} standards
 * @returns {string[]}
 */
export function claudeLines(standards) {
  return [...instructionPaths(standards).map((path) => `@${path}`), '@AGENTS.md'];
}

/**
 * The lines of a `CLAUDE.md`, each without its LF or CRLF.
 *
 * @param {string} text
 * @returns {string[]}
 */
function linesOf(text) {
  return text.split('\n').map((line) => line.replace(/\r$/, ''));
}

/**
 * The lines of `claudeLines(standards)` that a `CLAUDE.md` lacks, in their order. A line counts when it is exactly
 * the text, ending in LF or CRLF. A file that is missing or cannot be read lacks them all, as Claude Code reads
 * nothing from it.
 *
 * @param {ProjectFile} read
 * @param {string[]} standards
 * @returns {string[]}
 */
export function claudeLacks(read, standards) {
  const wanted = claudeLines(standards);
  if (!('text' in read)) return wanted;
  const lines = linesOf(read.text);
  return wanted.filter((line) => !lines.includes(line));
}

/**
 * The harnesses that read `CLAUDE.md`, as the subject of a sentence, and the form of a verb that agrees with it.
 *
 * @param {string[]} readers their titles
 * @param {string} singular
 * @param {string} plural
 * @returns {string}
 */
function subjectOf(readers, singular, plural) {
  return `${readers.join(' and ')} ${readers.length === 1 ? singular : plural}`;
}

/**
 * What `init` tells a project whose `CLAUDE.md` exists and lacks `lines`.
 *
 * @param {string[]} lines
 * @param {string[]} readers
 * @returns {string}
 */
export function claudeInitNotice(lines, readers) {
  return (
    'CLAUDE.md exists and was left as it is. It lacks the lines below, and ' +
    `${subjectOf(readers, 'does', 'do')} not read the kit's\n` +
    'instructions without them. Add each on a line of its own, outside a code span or a fenced block:\n\n' +
    `${lines.join('\n')}\n\n${INSTRUCTIONS_SECTION}\n`
  );
}

/**
 * What `refresh` tells a project whose `CLAUDE.md` is missing, or lacks `lines`.
 *
 * @param {boolean} missing
 * @param {string[]} lines
 * @param {string[]} readers
 * @returns {string}
 */
export function claudeRefreshNotice(missing, lines, readers) {
  const problem = missing ? 'it is missing' : 'it lacks the lines below';
  return (
    `CLAUDE.md does not load the kit's instructions, because ${problem}.${readers.length > 1 ? '\n' : ' '}` +
    `${subjectOf(readers, 'does', 'do')} not read\n` +
    'them without these lines, each on a line of its own and outside a code span or a fenced block, ' +
    'and refresh does\n' +
    'not add them:\n\n' +
    `${lines.join('\n')}\n\n${INSTRUCTIONS_SECTION}\n`
  );
}

/**
 * True when no file of the project's standards is the kit's and a `CLAUDE.md` still imports the kit's, on
 * a line that is exactly the import, as `claudeLacks` judges a line. False for a file that is missing or cannot be
 * read.
 *
 * @param {ProjectFile} read
 * @param {string[]} standards
 * @returns {boolean}
 */
export function claudeLoadsKitStandards(read, standards) {
  if (!isOwnStandards(standards) || !('text' in read)) return false;
  return linesOf(read.text).includes(`@${STANDARDS_PATH}`);
}

/**
 * What `init` and `refresh` tell a project whose `CLAUDE.md` imports the kit's standards beside its own.
 *
 * @param {string[]} standards
 * @param {string[]} readers
 * @returns {string}
 */
export function claudeKitStandardsNotice(standards, readers) {
  // Two names make the first line too long, so the second sentence then stands on a line of its own.
  const separator = readers.length === 1 ? ' ' : '\n';
  return (
    "CLAUDE.md imports the kit's standards.md, and the project's standards are " +
    `${standards.join(' and ')}.${separator}` +
    `${subjectOf(readers, 'then loads', 'then load')}\n` +
    'both sets of rules. Remove this line, which init and refresh do not remove:\n\n' +
    `@${STANDARDS_PATH}\n\n${INSTRUCTIONS_SECTION}\n`
  );
}

/**
 * The notice of a `CLAUDE.md` that imports the kit's standards beside the project's own, or none.
 *
 * @param {ProjectFile} read
 * @param {string[]} standards
 * @param {string[]} readers
 * @returns {string[]}
 */
function kitStandardsNotices(read, standards, readers) {
  return claudeLoadsKitStandards(read, standards) ? [claudeKitStandardsNotice(standards, readers)] : [];
}

/**
 * Claude Code, as the kit knows it.
 *
 * @type {import('../agentrite-harness.mjs').Harness}
 */
/** The host's status line script, relative to the host's home, and where Claude Code in the sandbox runs it. */
const STATUS_LINE_SCRIPT = '.claude/statusline-command.sh';

/** Claude Code's login, and its settings file that holds the account of the login, each relative to a home. */
const LOGIN_FILE = '.claude/.credentials.json';
const ACCOUNT_FILE = '.claude.json';

/**
 * What Claude Code in the sandbox is given of the host: the developer's own status line, how long the host keeps
 * its sessions, and the token of the developer's file `agentrite/claude-token` in the configuration directory, as
 * `CLAUDE_CODE_OAUTH_TOKEN`. The status line is the host's script and the kit's managed settings, whose one setting
 * runs it, both or neither, and only for a script that is a file that can be read: a managed status line with no
 * script to run would blank one set inside the sandbox. The number of days is the `cleanupPeriodDays` of the host's
 * `~/.claude/settings.json`, and nothing else of that file crosses, since it can hold secrets. It is a drop-in of the
 * managed settings, which stand above the home volume's, so the agent cannot change it.
 *
 * @param {string} home
 * @param {(path: string) => ProjectFile} read
 * @param {Start} start
 * @returns {Given}
 */
function claudeHost(home, read, start) {
  const script = read(STATUS_LINE_SCRIPT);
  const statusLine =
    'text' in script
      ? [
          /** @type {const} */ ({
            from: 'host',
            path: `${home}/${STATUS_LINE_SCRIPT}`,
            target: '/etc/claude-code/statusline-command.sh',
          }),
          /** @type {const} */ ({
            from: 'kit',
            path: 'managed-settings.json',
            target: '/etc/claude-code/managed-settings.json',
          }),
        ]
      : [];
  const days = cleanupPeriodOf(read('.claude/settings.json'), join(home, '.claude', 'settings.json'));
  const cleanupPeriod =
    days === undefined
      ? []
      : [
          {
            name: `claude-cleanup-period-${days}.json`,
            content: `{"cleanupPeriodDays": ${days}}`,
            target: '/etc/claude-code/managed-settings.d/agentrite-cleanup-period.json',
          },
        ];
  // The note of a missing file is dropped: Claude Code has its saved login, so it would be false.
  const token = { title: 'Claude Code', file: 'agentrite/claude-token', variable: TOKEN_VARIABLE };
  const { secrets } = tokenFileGiven(token, start);
  return { environment: [], mounts: statusLine, files: cleanupPeriod, secrets, notes: [] };
}

export const claude = {
  name: 'claude',
  title: 'Claude Code',
  wrappers: {
    directory: '.claude/agents',
    render: claudeFile,
    // The names of the agents Claude Code has of its own, as its documentation writes them on 2026-10-19:
    // https://code.claude.com/docs/en/sub-agents
    ownAgents: ['Explore', 'Plan', 'general-purpose', 'claude', 'statusline-setup', 'claude-code-guide', 'fork'],
    extension: '.md',
    isKit: isKitWrapper,
    refreshed: refreshedWrapper,
  },
  start: {
    command: 'claude',
    skipPermissions: {
      interactive: ['--dangerously-skip-permissions'],
      headless: ['--dangerously-skip-permissions'],
    },
    interactive: (options, prompt) => [...options, '--', prompt],
    headless: (options, prompt) => ['--print', ...options, '--', prompt],
    role: (role) => ({ options: ['--agent', role], opening: undefined }),
    effort: (model, level) => ({ model, options: [`--effort=${level}`] }),
    effortRefusal: () => undefined,
    interactiveConfiguration: () => undefined,
    typedPrompt: false,
    ownVariables: [TOKEN_VARIABLE],
  },
  headless: {
    arguments(session) {
      // Claude Code takes `stream-json` in `--print` only beside `--verbose`.
      const stream = ['--output-format', 'stream-json', '--verbose'];
      if (session !== undefined) return { args: [...stream, '--resume', session], session };
      const id = randomUUID();
      return { args: [...stream, '--session-id', id], session: id };
    },
    // One JSON event per line, the last of them of type `result`, whose `result` is the final response.
    read(stdout) {
      const printed = stdout
        .split('\n')
        .map(jsonRecord)
        .findLast((event) => event?.type === 'result');
      return { response: stringOrNone(printed?.result), session: stringOrNone(printed?.session_id) };
    },
    follower: () => followClaude,
    refused: refusedClaude,
    errors: errorsClaude,
  },
  instructions: {
    file: CLAUDE_FILE,
    // `init` writes `CLAUDE.md` from its template where it is missing before it judges it, and a file it wrote holds
    // every line and gives no notice. A file that is missing, which `init` does not leave, gives none either.
    init(read, standards, readers) {
      if (!read.found) return { content: undefined, line: undefined, notices: [] };
      const lacks = claudeLacks(read, standards);
      return {
        content: undefined,
        line: undefined,
        notices: [
          ...(lacks.length > 0 ? [claudeInitNotice(lacks, readers)] : []),
          ...kitStandardsNotices(read, standards, readers),
        ],
      };
    },
    refresh(read, standards, readers) {
      const lacks = claudeLacks(read, standards);
      return [
        ...(lacks.length > 0 ? [claudeRefreshNotice(!read.found, lacks, readers)] : []),
        ...kitStandardsNotices(read, standards, readers),
      ];
    },
  },
  sandbox: {
    install: { from: 'npm', package: '@anthropic-ai/claude-code' },
    versionArgument: 'CLAUDE_CODE_VERSION',
    // `2.1.288 (Claude Code)`: the version is the first word of the first line.
    readVersion(printed) {
      const word = printed.split('\n')[0].trim().split(/\s+/)[0];
      return word === '' ? undefined : word;
    },
    versionRefusal: () => undefined,
    // DISABLE_AUTOUPDATER stops Claude Code's background check; DISABLE_UPDATES also blocks `claude update`.
    updates: { environment: ['DISABLE_AUTOUPDATER=1', 'DISABLE_UPDATES=1'], mounts: [] },
    // Its sessions. Its login and its settings stay in the home volume, in the .claude above them.
    logDirectories: ['.claude/projects'],
    hosts: [
      { host: 'api.anthropic.com', reason: 'the Anthropic API that Claude Code uses' },
      { host: 'platform.claude.com', reason: 'Claude Code contacts it at start-up when it holds no saved login' },
    ],
    // Its hooks of Notification and Stop, in the drop-in directory of its managed settings, which holds them beside
    // the status line's managed-settings.json or without it.
    bell: {
      environment: [],
      mounts: [
        {
          from: 'kit',
          path: 'bell-settings.json',
          target: '/etc/claude-code/managed-settings.d/agentrite-bell.json',
        },
      ],
    },
    host: claudeHost,
    // Its settings file .claude.json holds its account and its onboarding beside what it keeps of each project.
    shared: {
      logins: [LOGIN_FILE],
      settings: [ACCOUNT_FILE, '.claude/settings.json', '.claude/plugins', '.claude/skills'],
      databaseLogins: [],
      // The account of a login and the onboarding it went through, without which a run asks for both again.
      loginState: [
        {
          login: LOGIN_FILE,
          path: ACCOUNT_FILE,
          keys: ['oauthAccount', 'hasCompletedOnboarding', 'lastOnboardingVersion'],
        },
      ],
    },
  },
  session: {
    variables: [SESSION_VARIABLE],
    read: (environment) => environment[SESSION_VARIABLE] || undefined,
  },
};
