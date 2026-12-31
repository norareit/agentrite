#!/usr/bin/env node
import { spawn, spawnSync } from 'node:child_process';
import {
  accessSync,
  chmodSync,
  closeSync,
  constants,
  existsSync,
  fstatSync,
  ftruncateSync,
  lstatSync,
  mkdirSync,
  openSync,
  readdirSync,
  readFileSync,
  readlinkSync,
  readSync,
  realpathSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
  writeSync,
} from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, isAbsolute, join, posix, resolve } from 'node:path';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import {
  agentsListNotice,
  agentsNamesList,
  INSTRUCTIONS_LIST,
  instructionsList,
  readProjectFile,
} from './agentrite-instructions.mjs';
import {
  APPROVE_FORM,
  approvalMessage,
  approvedDocument,
  approvedLine,
  approvedRecord,
  parseApproveArgs,
} from './agentrite-approve.mjs';
import {
  CANCEL_FORM,
  cancelledLine,
  cancelledRecord,
  cancellationEntry,
  cancellationMessage,
  cancellationRefusal,
  parseCancelArgs,
} from './agentrite-cancel.mjs';
import {
  addingCommit,
  branchRefusal,
  changedAfterRefusal,
  COMPLETE_FORM,
  completedLine,
  completedRecord,
  completionEntry,
  completionMessage,
  decisionsRefusal,
  filesOutside,
  forcedCompletionEntry,
  lastReview,
  mergeRefusal,
  openingCount,
  parentsListed,
  parseCompleteArgs,
  planRefusal,
  reviewCommitRefusal,
  reviewOpening,
  runOfBranch,
  statusRefusal,
} from './agentrite-complete.mjs';
import {
  DECIDE_FORM,
  decidedLine,
  decideBranchRefusal,
  decideMessage,
  decideStatusRefusal,
  labelRefusal,
  parseDecideArgs,
} from './agentrite-decide.mjs';
import {
  checkDelegatedRole,
  delegatedApprovalEntry,
  delegatedCompletionEntry,
  delegatedDecisionEntry,
  delegatedMessage,
  grantedExtension,
  lastEntryRefusal,
} from './agentrite-delegation.mjs';
import { logEntries, runEntries } from './agentrite-log-forms.mjs';
import { LOG_FORM, logEntry, logMessage, logRefusal, parseLogArgs } from './agentrite-log.mjs';
import { takeLock } from './agentrite-record-lock.mjs';
import { sessionOf, sessionTraceFile, sessionTraceLine } from './agentrite-session-trace.mjs';
import { statusReport, titleSequence, visibleText } from './agentrite-terminal.mjs';
import { treeDifference, warningFrame, warningOf, warningText } from './agentrite-tree-check.mjs';
import {
  appendedEntry,
  commitPrefix,
  loggedRecord,
  recordFields,
  uncommittedFiles,
  uncommittedRefusal,
} from './agentrite-record.mjs';
import {
  inWords,
  overriddenDefinition,
  parseDefinition,
  REVIEW_MERGER,
  SharedSessionFault,
  stepNamesOf,
  stepsOf,
} from './agentrite-definition.mjs';
import { HARNESS_NAMES, HARNESSES, harnessNamed, plannedFiles, wrapperDirectories } from './agentrite-harness.mjs';
import { wrappedEntry } from './agentrite-wrap.mjs';
import {
  EARLIER_HOOK,
  foreignHookNotice,
  isImageHooksDirectory,
  isWrittenHook,
  isKitHook,
  KIT_HOOKS,
  missingImageHookNotice,
  noRepositoryNotice,
  oldGitNotice,
  printedHookPath,
} from './agentrite-hook.mjs';
import { formattedLike } from './agentrite-json.mjs';
import {
  endError,
  endLine,
  endState,
  OWN_ERROR_MESSAGE,
  signalMessage,
  startedMessage,
  ownDirectoryName,
  terminalTitle,
  endReport,
  exitStatus,
  followedLine,
  framedOutput,
  groupResume,
  groupState,
  isSession,
  nextRoundPosition,
  openingLine,
  plainOutput,
  timedItems,
  orchestrate,
  ORCHESTRATE_FORM,
  parseOrchestrateArgs,
  resumePosition,
  roundLimit,
  runOfDirectory,
  SESSION_WORDS,
  stepEntry,
  stepFileName,
  stepLine,
  variantOf,
} from './agentrite-orchestrate.mjs';
import {
  askAgainRequest,
  GROUP_REQUEST,
  MERGED_REVIEW_REQUEST,
  MERGER_FINDINGS_REQUEST,
  outcomeRequest,
  resumeWords,
  STALE_RESUMED,
} from './agentrite-outcome.mjs';
import {
  faultyRun,
  isAskAgain,
  isRunDirectory,
  listedSteps,
  parseRun,
  parseRunsArgs,
  resumeRefusal,
  RunFault,
  runFrom,
  runsJson,
  runsListing,
  RUNS_FORM,
  runStateOf,
  selectRuns,
  staleGroupNumbers,
} from './agentrite-runs.mjs';
import { readRoles } from './agentrite-roles.mjs';
import { judgeRecord, recordDirectory, recordName, recordText } from './agentrite-run-records.mjs';
import {
  environmentOfStart,
  harnessCommand,
  parseRunArgs,
  resolveUnit,
  rolesJson,
  rolesListing,
  RUN_FORM,
  typedPromptNotice,
  unitPrompt,
} from './agentrite-run.mjs';
import {
  checkSettingsFiles,
  isRegularFile,
  parseSettings,
  readSettings,
  ROLE_NAME_FORM,
  SETTINGS_FILE,
  settingsText,
} from './agentrite-settings.mjs';
import { isSameFile, readExtensions } from './agentrite-extensions.mjs';
import {
  isUnitDirectory,
  parseUnitsArgs,
  selectUnits,
  unitFrom,
  unitsJson,
  unitsListing,
  UNITS_FORM,
} from './agentrite-units.mjs';
import { run as checkChanges, statusFrom } from './check-changes.mjs';
import { isEntryPoint } from '../container/entry-point.mjs';
import { exitAfterOutput } from '../container/exit-after-output.mjs';

const CHECK_CHANGES = 'node node_modules/agentrite/scripts/check-changes.mjs';
// The kit's container/ directory as a project installs it, from which the image build copies its files.
const KIT_CONTAINER = 'node_modules/agentrite/container';
// Names the files, not only the directory: BuildKit would not let a directory's exception reach a file that a
// pattern excluded by name.
const KIT_CONTAINER_EXCEPTION = `!${KIT_CONTAINER}/**`;
const COMPOSE_FILE = 'sandbox/compose.project.yml';

const DOCKERIGNORE =
  "# Keeps node_modules out of the image build context, except AgentRite's container/\n" +
  '# directory, from which the image build copies the entrypoint and the egress proxy.\n' +
  `node_modules\n${KIT_CONTAINER_EXCEPTION}\n`;

// Keeps the review findings out of git. `!.gitignore` lets the project commit the file, so that it is in every clone
// before a role saves findings.
const REVIEWS_IGNORE = { path: '.reviews/.gitignore', content: '*\n!.gitignore\n' };

/** The headings of the sections of `AGENTS.md` that make the kit's instructions reach an agent. */
export const AGENTS_SECTIONS = ['# Development Guidelines', '## Roles', '## Changes in this project'];

export const CONFIG_NOTICE =
  "These are the kit's defaults, and nothing of the project was looked at to find them. Check each against the\n" +
  `project, edit ${SETTINGS_FILE} by hand where one is wrong, and commit the file.\n`;

/**
 * What to tell a project whose `agentrite.json` got the default branch that is written when none is named.
 *
 * @param {string} branch
 * @returns {string}
 */
export function defaultBranchNotice(branch) {
  return (
    `${branch} was written as the default branch, because none was named. A project whose default branch is\n` +
    `another changes defaultBranch in ${SETTINGS_FILE}.\n`
  );
}

/**
 * @param {unknown} error
 * @returns {string}
 */
function messageOf(error) {
  return error instanceof Error ? error.message : String(error);
}

/**
 * The usage of every command, one to a line, the lines after the first indented to start under the command's name.
 *
 * @returns {string}
 */
function usage() {
  const lines = Object.values(COMMANDS).map((command) => command.form);
  return lines.join('\n').replaceAll('\nusage: ', '\n       ');
}

const SANDBOX_ONLY = '--sandbox-only';
const NO_SANDBOX = '--no-sandbox';
const NO_ORCHESTRATOR = '--no-orchestrator';
const DEFAULT_BRANCH = '--default-branch';

// Its two forms: the one a project with no settings file is set up with, and the one that reads the file. The
// harnesses stand on a line of their own, under the first option, so that no line is over 120 characters.
const INIT_FORM =
  `usage: agentrite init [${SANDBOX_ONLY}] [${NO_SANDBOX}] [${NO_ORCHESTRATOR}] [${DEFAULT_BRANCH} <name>]\n` +
  `                      ${HARNESS_NAMES.join(' | ')}\n` +
  '       agentrite init';

/**
 * What `init` is given: the harnesses, each once, in the order they were given, whether the project uses the sandbox
 * alone, whether the sandbox and the orchestrator are wanted, the default branch when one was named, and whether any
 * argument was given at all. The options stand at any place among the harnesses and are told apart from one by an
 * exact match, so `--no-sandbox=1` is an unknown harness. The word after `--default-branch` is the name whatever it
 * is, and the last name given counts. A sandbox-only project has the sandbox, so `--sandbox-only` with
 * `--no-sandbox` is refused.
 *
 * @param {string[]} args
 * @returns {{
 *   harnesses: string[],
 *   sandboxOnly: boolean,
 *   sandbox: boolean,
 *   orchestrator: boolean,
 *   defaultBranch: string | undefined,
 *   given: boolean,
 * }}
 */
function parseInit(args) {
  /** @type {string[]} */ const harnesses = [];
  let sandboxOnly = false;
  let sandbox = true;
  let orchestrator = true;
  /** @type {string | undefined} */ let defaultBranch;

  for (let index = 0; index < args.length; index += 1) {
    const word = args[index];
    if (word === SANDBOX_ONLY) {
      sandboxOnly = true;
    } else if (word === NO_SANDBOX) {
      sandbox = false;
    } else if (word === NO_ORCHESTRATOR) {
      orchestrator = false;
    } else if (word === DEFAULT_BRANCH) {
      index += 1;
      defaultBranch = args[index];
      if (defaultBranch === undefined || defaultBranch === '') {
        throw new Error(`${DEFAULT_BRANCH} needs the name of a branch\n${INIT_FORM}`);
      }
    } else {
      harnesses.push(word);
    }
  }

  const unknown = harnesses.filter((name) => !HARNESS_NAMES.includes(name));
  if (unknown.length > 0) {
    throw new Error(`${unknown.map((name) => `unknown harness: ${name}`).join(', ')}\n${INIT_FORM}`);
  }
  if (sandboxOnly && !sandbox) {
    throw new Error(
      `${SANDBOX_ONLY} cannot be given together with ${NO_SANDBOX}: a sandbox-only project has the sandbox\n` +
        INIT_FORM,
    );
  }

  return {
    harnesses: [...new Set(harnesses)],
    sandboxOnly,
    sandbox,
    orchestrator,
    defaultBranch,
    given: args.length > 0,
  };
}

/**
 * The parser of a command that takes no argument, which throws `refusal` for any.
 *
 * @param {string} refusal
 * @returns {(args: string[]) => {}}
 */
function noArgument(refusal) {
  return (args) => {
    if (args.length > 0) throw new Error(refusal);
    return {};
  };
}

const CONFIG_FORM = 'usage: agentrite config';
const REFRESH_FORM = 'usage: agentrite refresh';

const ROLES_FORM = 'usage: agentrite roles [--json]';

/**
 * `roles` takes no argument but `--json`, once.
 *
 * @param {string[]} args
 * @returns {{ json: boolean }}
 */
function parseRoles(args) {
  const json = args.length === 1 && args[0] === '--json';
  if (args.length > 0 && !json) throw new Error(ROLES_FORM);
  return { json };
}

/**
 * The command, and what that command's own parser reads from the arguments after its name.
 *
 * @param {string[]} args
 * @returns {{ command: string } & Record<string, unknown>}
 */
export function parseArgs(args) {
  const [command, ...rest] = args;
  if (command === undefined) throw new Error(usage());
  if (!Object.hasOwn(COMMANDS, command)) throw new Error(`unknown command: ${command}\n${usage()}`);
  return { command, ...COMMANDS[command].parse(rest) };
}

/**
 * @param {Record<string, string>} values
 * @param {string} name
 * @returns {string}
 */
function valueOf(values, name) {
  if (!Object.hasOwn(values, name)) throw new Error(`no value for the template placeholder {{${name}}}`);
  return values[name];
}

/**
 * Replaces each `{{name}}` in `template` with its value. A placeholder alone on its line stands for lines: each
 * line of the value takes the placeholder's indentation, and an empty value removes the line.
 *
 * @param {string} template
 * @param {Record<string, string>} values
 * @returns {string}
 */
export function fillTemplate(template, values) {
  return template
    .split('\n')
    .flatMap((line) => {
      const alone = line.match(/^(\s*)\{\{(\w+)\}\}$/);
      if (alone === null) return [line.replace(/\{\{(\w+)\}\}/g, (_placeholder, name) => valueOf(values, name))];
      const value = valueOf(values, alone[2]);
      return value === '' ? [] : value.split('\n').map((valueLine) => alone[1] + valueLine);
    })
    .join('\n');
}

/**
 * The Compose project name and image name for a package, reduced to the characters a Compose project name accepts.
 *
 * @param {string} packageName
 * @returns {string}
 */
export function sandboxName(packageName) {
  const reduced = packageName
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^[-_]+|[-_]+$/g, '');
  return `${reduced}-sandbox`;
}

/**
 * The version of `playwright` a lockfile resolves, directly or as a dependency of another package such as
 * `@playwright/test`.
 *
 * @param {{ packages?: Record<string, { version?: string }> } | undefined} lockfile
 * @returns {string | undefined}
 */
export function playwrightVersion(lockfile) {
  const packages = lockfile?.packages ?? {};
  const paths = Object.keys(packages);
  const path =
    paths.find((candidate) => candidate === 'node_modules/playwright') ??
    paths.find((candidate) => candidate.endsWith('/node_modules/playwright'));
  return path === undefined ? undefined : packages[path].version;
}

/**
 * @param {string[]} harnesses
 * @returns {string}
 */
function roleWrapperDirectories(harnesses) {
  return wrapperDirectories(harnesses)
    .map((directory) => `* \`${directory}/\``)
    .join('\n');
}

/**
 * The list of the instruction files in use, written from the standards and the role files the settings give.
 *
 * @param {string[]} standards
 * @param {import('./agentrite-roles.mjs').Role[]} roles
 * @returns {{ path: string, content: string }}
 */
function listFile(standards, roles) {
  const files = Object.fromEntries(roles.map((role) => [role.name, role.path]));
  return { path: INSTRUCTIONS_LIST, content: instructionsList({ standards, roles: files }) };
}

/**
 * The files of the process that hold nothing but what the kit put there, with which the lists of init and of refresh
 * both open: the role wrappers, the list of the instruction files in use and the file that ignores the review
 * findings.
 *
 * @param {string[]} harnesses
 * @param {string[]} standards
 * @param {import('./agentrite-roles.mjs').Role[]} roles
 * @returns {{ path: string, content: string, refreshed?: (existing: string, rendered: string) => string }[]}
 */
function processOwnedFiles(harnesses, standards, roles) {
  return [...plannedFiles(harnesses, roles), listFile(standards, roles), REVIEWS_IGNORE];
}

// What the shim passes the kit's wrapper before the project root, with the comment that says what it is for: nothing
// in a project with the process, which keeps the shim every release before the mode wrote, and the mode in a
// sandbox-only project. The template is to parse as shell, for ShellCheck, so its placeholders are not words of their
// own: `root_argument` closes the quote of the wrapper's path and leaves that of the root open, and `mode_comment`
// opens with the line break that puts it on a line of its own.
const SHIM_MODES = {
  process: { root_argument: '" "$here', mode_comment: '' },
  sandboxOnly: {
    root_argument: '" --sandbox-only "$here',
    mode_comment:
      '\n# Before it comes --sandbox-only, which tells the wrapper that this project uses the\n' +
      '# sandbox without the change process.',
  },
};

/**
 * The shim that runs the kit's sandbox from the project root, in the mode of a sandbox-only project when
 * `sandboxOnly` is true.
 *
 * @param {Record<string, string>} templates
 * @param {boolean} sandboxOnly
 * @returns {{ path: string, content: string, executable: boolean }}
 */
function shimFile(templates, sandboxOnly) {
  const mode = sandboxOnly ? SHIM_MODES.sandboxOnly : SHIM_MODES.process;
  return { path: 'sandbox.sh', content: fillTemplate(templates['sandbox.sh'], mode), executable: true };
}

/**
 * The generated files of a project with the process that hold nothing but what the kit put there, which refresh
 * keeps as the release writes them: the role wrappers, in which a project may have pinned a model, the list of the
 * instruction files in use, `.reviews/.gitignore`, and the shim of a project with the process when the project has
 * the sandbox.
 *
 * @param {{
 *   templates: Record<string, string>,
 *   harnesses: string[],
 *   sandbox: boolean,
 *   standards: string[],
 *   roles: import('./agentrite-roles.mjs').Role[],
 * }} project
 * @returns {{
 *   path: string,
 *   content: string,
 *   executable?: boolean,
 *   refreshed?: (existing: string, rendered: string) => string,
 * }[]}
 */
function kitOwnedFiles({ templates, harnesses, sandbox, standards, roles }) {
  const files = processOwnedFiles(harnesses, standards, roles);
  return sandbox ? [...files, shimFile(templates, false)] : files;
}

/**
 * The `build:` block of the compose file that gives the image the browser at `version`.
 *
 * @param {string} version
 * @returns {string}
 */
function playwrightBuildBlock(version) {
  return [
    'build:',
    '  args:',
    '    # Must match the playwright version resolved in package-lock.json, so that',
    '    # screenshots taken in the sandbox compare with the committed ones.',
    `    PLAYWRIGHT_VERSION: ${version}`,
  ].join('\n');
}

/**
 * The process of a project as the settings give it: its harnesses, its standards and its roles, as `readRoles`
 * gives them.
 *
 * @typedef {{
 *   templates: Record<string, string>,
 *   harnesses: string[],
 *   standards: string[],
 *   roles: import('./agentrite-roles.mjs').Role[],
 * }} ProcessProject
 */

/**
 * The files init creates that carry the process: the role wrappers, the list of the instruction files in use,
 * `.reviews/.gitignore`, `AGENTS.md` and `CLAUDE.md`.
 *
 * @param {ProcessProject} project
 * @returns {{ path: string, content: string }[]}
 */
export function processFiles({ templates, harnesses, standards, roles }) {
  return [
    ...processOwnedFiles(harnesses, standards, roles),
    {
      path: 'AGENTS.md',
      content: fillTemplate(templates['AGENTS.md'], { role_wrapper_directories: roleWrapperDirectories(harnesses) }),
    },
    // The placeholder is after an `@`, and holds the further imports. It keeps its name, since `npm run
    // startup-context` fills the templates of older revisions too, and a placeholder without a value throws.
    { path: 'CLAUDE.md', content: fillTemplate(templates['CLAUDE.md'], { standards: standards.join('\n@') }) },
  ];
}

/**
 * The files init creates that carry the sandbox, apart from `.dockerignore`: the shim, in the mode of a sandbox-only
 * project when `sandboxOnly` is true, and the compose file, which names the Playwright version only when the project
 * has one.
 *
 * @param {{
 *   templates: Record<string, string>,
 *   packageName: string,
 *   playwrightVersion: string | undefined,
 *   sandboxOnly: boolean,
 * }} project
 * @returns {{ path: string, content: string, executable?: boolean }[]}
 */
function sandboxFiles({ templates, packageName, playwrightVersion, sandboxOnly }) {
  const compose = fillTemplate(templates[COMPOSE_FILE], {
    sandbox_name: sandboxName(packageName),
    playwright_build: playwrightVersion === undefined ? '' : playwrightBuildBlock(playwrightVersion),
  });
  return [shimFile(templates, sandboxOnly), { path: COMPOSE_FILE, content: compose }];
}

/**
 * The files init creates in a project with the process and the sandbox, filled from the templates.
 *
 * @param {ProcessProject & { packageName: string, playwrightVersion: string | undefined }} project
 * @returns {{ path: string, content: string, executable?: boolean }[]}
 */
export function projectFiles({ packageName, playwrightVersion, ...process }) {
  const sandbox = { templates: process.templates, packageName, playwrightVersion, sandboxOnly: false };
  return [...processFiles(process), ...sandboxFiles(sandbox)];
}

/**
 * The section of `markdown` under `heading`, up to the next heading of level one or two.
 *
 * @param {string} markdown
 * @param {string} heading
 * @returns {string}
 */
function sectionOf(markdown, heading) {
  const lines = markdown.split('\n');
  const start = lines.indexOf(heading);
  if (start === -1) throw new Error(`the AGENTS.md template has no ${heading} section`);
  const next = lines.findIndex((line, index) => index > start && /^#{1,2} /.test(line));
  return lines
    .slice(start, next === -1 ? undefined : next)
    .join('\n')
    .trimEnd();
}

/**
 * What to tell a project whose `AGENTS.md` exists, given the `AGENTS.md` init would have written.
 *
 * @param {string} agents
 * @returns {string}
 */
export function agentsNotice(agents) {
  const names = AGENTS_SECTIONS.map((heading) => heading.replace(/^#+ /, ''));
  const sections = AGENTS_SECTIONS.map((heading) => sectionOf(agents, heading));
  return (
    'AGENTS.md exists and was left as it is. For the kit\'s instructions to reach an agent, it must hold the\n' +
    `sections ${names.slice(0, -1).join(', ')} and ${names.at(-1)}, as below. Paste in any it lacks:\n\n` +
    `${sections.join('\n\n')}\n`
  );
}

/**
 * `package.json` with the `check-changes` script added, keeping every other key, their order and the indentation,
 * or `undefined` when it has that script already.
 *
 * @param {string} packageJson
 * @returns {string | undefined}
 */
export function withCheckChangesScript(packageJson) {
  const manifest = JSON.parse(packageJson);
  if (manifest.scripts?.['check-changes'] !== undefined) return undefined;
  const amended = { ...manifest, scripts: { ...manifest.scripts, 'check-changes': CHECK_CHANGES } };
  return formattedLike(packageJson, amended);
}

/**
 * The patterns of a `.dockerignore`, in order, each cleaned as a path the way Docker cleans it, and marked when it
 * starts with `!` and so lets back in what it matches.
 *
 * @param {string} ignore
 * @returns {{ pattern: string, negated: boolean }[]}
 */
function dockerignorePatterns(ignore) {
  return ignore
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '' && !line.startsWith('#'))
    .map((line) => {
      const negated = line.startsWith('!');
      const pattern = posix.normalize(negated ? line.slice(1).trim() : line).replace(/^\/+|\/+$/g, '');
      return { pattern, negated };
    });
}

/**
 * A cleaned `.dockerignore` pattern as a regular expression, following Docker's rules: `*` and `?` stay within one
 * path segment, and `**` spans any number of segments, including none.
 *
 * @param {string} cleaned
 * @returns {RegExp}
 */
function dockerignoreRegex(cleaned) {
  let source = '';
  for (let index = 0; index < cleaned.length; index += 1) {
    const character = cleaned[index];
    if (cleaned.startsWith('**/', index)) {
      source += '(.*/)?';
      index += 2;
    } else if (cleaned.startsWith('**', index)) {
      source += '.*';
      index += 1;
    } else if (character === '*') {
      source += '[^/]*';
    } else if (character === '?') {
      source += '[^/]';
    } else if (character === '\\' && index + 1 < cleaned.length) {
      index += 1;
      source += cleaned[index].replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
    } else {
      source += /[.+^${}()|/]/.test(character) ? `\\${character}` : character;
    }
  }
  return new RegExp(`^${source}$`);
}

/**
 * Whether `path` is excluded, and which patterns matched it, given which matched its parent directory. As in
 * BuildKit, a pattern matches a path it matches itself or whose parent it matched, the last match decides, and a
 * pattern is tried only when it could change the outcome so far: an exclusion while the path is still included, an
 * exception once it is excluded. So an exception reaches into a directory only when the directory was excluded.
 *
 * @param {{ regex: RegExp, negated: boolean }[]} patterns
 * @param {string} path
 * @param {boolean[]} parentMatched
 * @returns {{ excluded: boolean, matched: boolean[] }}
 */
function dockerignoreMatch(patterns, path, parentMatched) {
  let excluded = false;
  const matched = patterns.map(() => false);
  patterns.forEach(({ regex, negated }, index) => {
    if (negated !== excluded) return;
    matched[index] = regex.test(path) || parentMatched[index];
    if (matched[index]) excluded = !negated;
  });
  return { excluded, matched };
}

/**
 * True when the `.dockerignore` text keeps `path` out of the build context, deciding each directory on the way down
 * to it in turn, as BuildKit walks the context.
 *
 * @param {string} ignore
 * @param {string} path
 * @returns {boolean}
 */
function dockerignoreExcludes(ignore, path) {
  const patterns = dockerignorePatterns(ignore).map(({ pattern, negated }) => ({
    regex: dockerignoreRegex(pattern),
    negated,
  }));
  const segments = path.split('/');
  let result = { excluded: false, matched: patterns.map(() => false) };
  for (let depth = 1; depth <= segments.length; depth += 1) {
    result = dockerignoreMatch(patterns, segments.slice(0, depth).join('/'), result.matched);
  }
  return result.excluded;
}

/**
 * The `.dockerignore` to write: a new one when there is none, the existing one with the kit's exception appended
 * when, by Docker's rules, it keeps any of the kit's `container/` files out of the build context, and otherwise
 * `undefined`, for no change. Every container file is checked, not one, because an exception may let a single file
 * back in.
 *
 * @param {string | undefined} existing
 * @param {string[]} containerFiles the names of the files in the kit's `container/` directory
 * @returns {string | undefined}
 */
export function dockerignore(existing, containerFiles) {
  if (existing === undefined) return DOCKERIGNORE;
  const keepsKitOut = containerFiles.some((name) => dockerignoreExcludes(existing, `${KIT_CONTAINER}/${name}`));
  if (!keepsKitOut) return undefined;
  const separator = existing === '' || existing.endsWith('\n') ? '' : '\n';
  return `${existing}${separator}${KIT_CONTAINER_EXCEPTION}\n`;
}

/**
 * @param {string} path
 * @returns {boolean}
 */
function exists(path) {
  try {
    lstatSync(path);
    return true;
  } catch {
    return false;
  }
}

/**
 * @param {string} path
 * @returns {string | undefined}
 */
function readIfPresent(path) {
  return exists(path) ? readFileSync(path, 'utf-8') : undefined;
}

/**
 * The project's `package.json`, which is refused when it cannot be read.
 *
 * @param {string} root
 * @returns {{ path: string, text: string, name: unknown }}
 */
function readPackageJson(root) {
  const path = resolve(root, 'package.json');
  /** @type {unknown} */ let manifest;
  let text;
  try {
    text = readFileSync(path, 'utf-8');
    manifest = JSON.parse(text);
  } catch (error) {
    throw new Error(`cannot read ${path}: ${error instanceof Error ? error.message : String(error)}`);
  }
  const name = typeof manifest === 'object' && manifest !== null && 'name' in manifest ? manifest.name : undefined;
  return { path, text, name };
}

/**
 * The name of the package, which the sandbox's Compose project and image names are derived from.
 *
 * @param {{ path: string, name: unknown }} manifest
 * @returns {string}
 */
function packageNameOf({ path, name }) {
  if (typeof name !== 'string' || name === '') {
    throw new Error(`${path} has no name, from which the sandbox's Compose project and image names are derived`);
  }
  return name;
}

/**
 * @param {string} root
 * @returns {{ packages?: Record<string, { version?: string }> } | undefined}
 */
function readLockfile(root) {
  const path = resolve(root, 'package-lock.json');
  const text = readIfPresent(path);
  if (text === undefined) return undefined;
  try {
    return JSON.parse(text);
  } catch (error) {
    throw new Error(`cannot read ${path}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * The default `agentrite.json`, which `config` writes as it is.
 *
 * @returns {string}
 */
function readSettingsTemplate() {
  return readFileSync(new URL(`../templates/project/${SETTINGS_FILE}`, import.meta.url), 'utf-8');
}

/**
 * @returns {Record<string, string>}
 */
function readTemplates() {
  const paths = ['AGENTS.md', 'CLAUDE.md', 'sandbox.sh', COMPOSE_FILE];
  return Object.fromEntries(
    paths.map((path) => [path, readFileSync(new URL(`../templates/project/${path}`, import.meta.url), 'utf-8')]),
  );
}

/**
 * The files init creates in the project at `root`: those of the process when it has the process, and with the
 * sandbox those of the sandbox. A sandbox-only project, which `process` is undefined for, has the sandbox.
 *
 * @param {string} root
 * @param {{ path: string, text: string, name: unknown }} manifest
 * @param {Omit<ProcessProject, 'templates'> | undefined} process
 * @param {boolean} sandbox
 * @returns {{ path: string, content: string, executable?: boolean }[]}
 */
function plannedProjectFiles(root, manifest, process, sandbox) {
  const templates = readTemplates();
  if (process === undefined) return sandboxFiles({ templates, ...sandboxProject(root, manifest), sandboxOnly: true });
  if (!sandbox) return processFiles({ templates, ...process });
  return projectFiles({ templates, ...process, ...sandboxProject(root, manifest) });
}

/**
 * What the sandbox's files are filled from that the project at `root` gives: its package's name and the Playwright
 * version of its lockfile.
 *
 * @param {string} root
 * @param {{ path: string, text: string, name: unknown }} manifest
 * @returns {{ packageName: string, playwrightVersion: string | undefined }}
 */
function sandboxProject(root, manifest) {
  return { packageName: packageNameOf(manifest), playwrightVersion: playwrightVersion(readLockfile(root)) };
}

/**
 * What becomes of the project's `.dockerignore`, which the sandbox's image build needs: the content to write, or
 * `undefined` for one that is left as it is. Reading it is what init can refuse on.
 *
 * @param {string} root
 * @returns {{ path: string, isNew: boolean, content: string | undefined }}
 */
function plannedDockerignore(root) {
  const path = resolve(root, '.dockerignore');
  const existing = readIfPresent(path);
  const content = dockerignore(existing, readdirSync(new URL('../container/', import.meta.url)));
  return { path, isNew: existing === undefined, content };
}

/**
 * Writes the planned `.dockerignore`, or leaves the project's, and prints what it did.
 *
 * @param {ReturnType<typeof plannedDockerignore>} planned
 */
function writeDockerignore({ path, isNew, content }) {
  if (content === undefined) {
    console.log('skipped .dockerignore, which lets the kit into the build context or does not exclude node_modules');
    return;
  }
  writeFileSync(path, content);
  console.log(`${isNew ? 'wrote' : 'changed'} .dockerignore`);
}

/**
 * The hooks directory that git uses for the project at `root`, which honors `core.hooksPath` and a linked worktree,
 * or the reason there is none.
 *
 * @param {string} root
 * @returns {{ directory: string } | { reason: string }}
 */
function hooksDirectory(root) {
  // Without --path-format, which git 2.31 brought: the path is relative to `root` or absolute.
  const result = spawnSync('git', ['rev-parse', '--git-path', 'hooks'], {
    cwd: root,
    encoding: 'utf-8',
  });
  if (result.error !== undefined) return { reason: `git could not be run: ${result.error.message}` };
  if (result.status === 0) return { directory: resolve(root, result.stdout.trimEnd()) };
  if (/not a git repository/i.test(result.stderr)) return { reason: 'the project is not inside a git repository' };
  return { reason: `git could not be run: ${result.stderr.trim()}` };
}

/**
 * @param {import('./agentrite-hook.mjs').KitHook} hook
 * @returns {string}
 */
function readHookTemplate(hook) {
  return readFileSync(new URL(`../${hook.template}`, import.meta.url), 'utf-8');
}

/**
 * @param {string} directory
 * @returns {boolean}
 */
function isWritable(directory) {
  try {
    accessSync(directory, constants.W_OK);
    return true;
  } catch {
    return false;
  }
}

/**
 * The hooks to write or refresh in the hooks directory, each with its path, and the notices to print: the one for a
 * project with no hooks directory, the ones for the image's, which cannot be written and holds the kit's hooks, or
 * fewer when an earlier kit built it, and the one for a git that does not run every hook.
 *
 * @param {string} root
 * @param {ReturnType<typeof hooksDirectory>} planned
 * @returns {{ hooks: { hook: import('./agentrite-hook.mjs').KitHook, path: string }[], notices: string[] }}
 */
function plannedHooks(root, planned) {
  if ('reason' in planned) return { hooks: [], notices: [noRepositoryNotice(planned.reason)] };
  const inImage = isImageHooksDirectory(planned.directory, isWritable(planned.directory));
  const all = KIT_HOOKS.map((hook) => ({ hook, path: join(planned.directory, hook.name) }));
  const hooks = all.filter(({ path }) => isWrittenHook(inImage, exists(path)));
  const notices = all
    .filter((entry) => !hooks.includes(entry))
    .map(({ hook, path }) => missingImageHookNotice(printedHookPath(root, path), hook));
  const oldGit = oldGitNotice(spawnSync('git', ['--version'], { cwd: root, encoding: 'utf-8' }).stdout);
  if (oldGit !== undefined) notices.push(oldGit);
  return { hooks, notices };
}

/**
 * Writes each of the kit's hooks at its planned path unless a file is there, prints what it did, and returns the
 * notices to print, those of `plannedHooks`.
 *
 * @param {string} root
 * @param {ReturnType<typeof hooksDirectory>} planned
 * @returns {string[]}
 */
function writeHooks(root, planned) {
  const { hooks, notices } = plannedHooks(root, planned);
  for (const { hook, path } of hooks) {
    const printed = printedHookPath(root, path);
    if (exists(path)) {
      console.log(`skipped ${printed}, which exists`);
      continue;
    }
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, readHookTemplate(hook), { flag: 'wx' });
    chmodSync(path, 0o755);
    console.log(`wrote ${printed}`);
  }
  return notices;
}

/**
 * Each instruction file that a harness of `harnesses` reads, once, in the kit's order: the `instructions` of the first
 * harness that reads it, and the titles of all that do.
 *
 * @param {string[]} harnesses
 * @returns {{ instructions: typeof HARNESSES[number]['instructions'], readers: string[] }[]}
 */
function instructionFiles(harnesses) {
  const given = HARNESSES.filter((harness) => harnesses.includes(harness.name));
  return [...new Set(given.map((harness) => harness.instructions.file))].map((file) => {
    const reading = given.filter((harness) => harness.instructions.file === file);
    return { instructions: reading[0].instructions, readers: reading.map((harness) => harness.title) };
  });
}

/**
 * Writes, amends or leaves each instruction file of the harnesses of `harnesses`, in the kit's order, as the module of
 * its first reader says, prints the line it gives of the file, and returns the notices to print for it.
 *
 * @param {string} root
 * @param {string[]} harnesses
 * @param {string[]} standards
 * @returns {string[]}
 */
function writeInstructionFiles(root, harnesses, standards) {
  return instructionFiles(harnesses).flatMap(({ instructions, readers }) => {
    const read = readProjectFile(root, instructions.file);
    const { content, line, notices } = instructions.init(read, standards, readers);
    if (content !== undefined) {
      const absolute = resolve(root, instructions.file);
      mkdirSync(dirname(absolute), { recursive: true });
      writeFileSync(absolute, content, read.found ? {} : { flag: 'wx' });
    }
    if (line !== undefined) console.log(line);
    return notices;
  });
}

/**
 * Prints the content of an `agentrite.json` that was just written, after an empty line.
 *
 * @param {string} content
 */
function printSettings(content) {
  process.stdout.write(`\n${content}`);
}

const INIT_WITH_SETTINGS =
  `the project has an ${SETTINGS_FILE}, and the settings are read from it, not from the arguments.\n` +
  'To change a setting, edit the file. Then run: npx agentrite init, with no argument, which writes what is missing';

/**
 * The settings `init` writes into a project that has none: the harnesses in the kit's order, so that one set of
 * harnesses gives one file however it was typed, the template's own branch when none was named, and the template's
 * bell, modelServer, standards, orchestrator and roles, which name the kit's own files, ring in the sandbox and admit
 * no local model server there. Without the orchestrator, `orchestrator` is false. A sandbox-only project has no
 * process, has the sandbox and does not use the orchestrator.
 *
 * @param {{
 *   harnesses: string[],
 *   sandboxOnly: boolean,
 *   sandbox: boolean,
 *   orchestrator: boolean,
 *   defaultBranch: string | undefined,
 * }} given
 * @param {import('./agentrite-settings.mjs').Settings} template
 * @returns {import('./agentrite-settings.mjs').Settings}
 */
function settingsToWrite({ harnesses, sandboxOnly, sandbox, orchestrator, defaultBranch }, template) {
  return {
    defaultBranch: defaultBranch ?? template.defaultBranch,
    harnesses: HARNESS_NAMES.filter((name) => harnesses.includes(name)),
    process: !sandboxOnly,
    sandbox: sandboxOnly || sandbox,
    bell: template.bell,
    modelServer: template.modelServer,
    standards: template.standards,
    orchestrator: orchestrator && !sandboxOnly ? template.orchestrator : false,
    roles: template.roles,
    extensions: template.extensions,
    wrapWidth: template.wrapWidth,
  };
}

/**
 * The settings `init` works by: those of the project's file, or those it is about to write, whose paths it checks
 * before anything is written, as reading the file would.
 *
 * @param {string} root
 * @param {boolean} hasSettings
 * @param {ReturnType<typeof parseInit>} given
 * @param {import('./agentrite-settings.mjs').Settings} template
 * @returns {import('./agentrite-settings.mjs').Settings}
 */
function initSettings(root, hasSettings, given, template) {
  if (hasSettings) return readSettings(root);
  const settings = settingsToWrite(given, template);
  checkSettingsFiles(root, settings);
  return settings;
}

/**
 * Writes what is missing in the project at `root`, prints what it did, and returns the exit status. A project with
 * an `agentrite.json` gives the harnesses and the sandbox setting in it, and no argument. One without is given them
 * as arguments, and gets the file. Without the sandbox the files of the sandbox are left out and nothing is said of
 * them. A sandbox-only project gets the file, the files of the sandbox and `.dockerignore` alone: nothing of the
 * process is read, written or said, no role file, no wrapper, no list, no `AGENTS.md`, `CLAUDE.md` or instruction
 * file of a harness, no script in `package.json` and no hook.
 *
 * @param {string} root
 * @param {ReturnType<typeof parseInit>} given
 * @returns {number}
 */
function init(root, given) {
  const hasSettings = exists(resolve(root, SETTINGS_FILE));
  if (hasSettings && given.given) throw new Error(INIT_WITH_SETTINGS);
  if (!hasSettings && given.harnesses.length === 0) {
    console.error(INIT_FORM);
    return 2;
  }

  const template = parseSettings(readSettingsTemplate());
  const settings = initSettings(root, hasSettings, given, template);
  // Every file but agentrite.json follows the order the harnesses were given in.
  const harnesses = hasSettings ? settings.harnesses : given.harnesses;
  const { standards } = settings;
  const processProject = settings.process
    ? { harnesses, standards, roles: readRoles(root, settings.roles) }
    : undefined;
  const manifest = readPackageJson(root);
  // Planned before anything is written, the settings file among it: what init refuses on is read here.
  const files = [
    { path: SETTINGS_FILE, content: settingsText(settings) },
    ...plannedProjectFiles(root, manifest, processProject, settings.sandbox),
  ];
  const ignore = settings.sandbox ? plannedDockerignore(root) : undefined;
  const hook = settings.process ? hooksDirectory(root) : undefined;
  /** @type {string[]} */ const notices = [];

  for (const file of files) {
    const absolute = resolve(root, file.path);
    if (exists(absolute)) {
      console.log(`skipped ${file.path}, which exists`);
      if (file.path === 'AGENTS.md') {
        notices.push(agentsNotice(file.content));
        if (!agentsNamesList(readProjectFile(root, file.path))) notices.push(agentsListNotice(false));
      }
      continue;
    }
    mkdirSync(dirname(absolute), { recursive: true });
    writeFileSync(absolute, file.content, { flag: 'wx' });
    if (file.executable) chmodSync(absolute, 0o755);
    console.log(`wrote ${file.path}`);
  }

  if (settings.process) {
    const amendedManifest = withCheckChangesScript(manifest.text);
    if (amendedManifest === undefined) {
      console.log('skipped package.json, which has a check-changes script');
    } else {
      writeFileSync(manifest.path, amendedManifest);
      console.log('changed package.json');
    }
  }

  if (settings.process) notices.push(...writeInstructionFiles(root, harnesses, standards));

  if (ignore !== undefined) writeDockerignore(ignore);

  if (hook !== undefined) notices.push(...writeHooks(root, hook));

  for (const notice of notices) console.log(`\n${notice}`);

  if (!hasSettings) {
    printSettings(files[0].content);
    if (given.defaultBranch === undefined) process.stdout.write(`\n${defaultBranchNotice(template.defaultBranch)}`);
  }

  return 0;
}

/**
 * Writes the default `agentrite.json` into the project at `root` when nothing is at its path, prints what it did,
 * and returns the exit status. It reads nothing of the project but whether the path is taken.
 *
 * @param {string} root
 * @returns {number}
 */
function config(root) {
  const path = resolve(root, SETTINGS_FILE);
  if (exists(path)) {
    console.log(`skipped ${SETTINGS_FILE}, which exists`);
    return 0;
  }
  const content = readSettingsTemplate();
  writeFileSync(path, content, { flag: 'wx' });
  console.log(`wrote ${SETTINGS_FILE}`);
  printSettings(content);
  process.stdout.write(`\n${CONFIG_NOTICE}`);
  return 0;
}

/**
 * What is at `path`: nothing, a regular file, or something a file must not be written over, such as a symbolic
 * link, which could lead outside the project, or a directory.
 *
 * @param {string} path
 * @returns {'missing' | 'file' | 'other'}
 */
function kindOf(path) {
  if (!exists(path)) return 'missing';
  return lstatSync(path).isFile() ? 'file' : 'other';
}

/**
 * What to tell a project, with `harnesses` and `standards`, about the files `refresh` reads and never writes: the
 * instruction file of a harness given that does not load the kit's instructions, or that loads the kit's standards
 * beside the project's own, and, whatever the harnesses, an `AGENTS.md` that does not name the list.
 *
 * @param {string} root
 * @param {string[]} harnesses
 * @param {string[]} standards
 * @returns {string[]}
 */
function instructionNotices(root, harnesses, standards) {
  /** @type {string[]} */ const notices = [];
  for (const { instructions, readers } of instructionFiles(harnesses)) {
    notices.push(...instructions.refresh(readProjectFile(root, instructions.file), standards, readers));
  }
  const agents = readProjectFile(root, 'AGENTS.md');
  if (!agentsNamesList(agents)) notices.push(agentsListNotice(!agents.found));
  return notices;
}

/**
 * Makes the kit's own files in the project at `root` what this release writes, prints what it did to each, and
 * returns the exit status. The harnesses and the sandbox setting are those of the project's `agentrite.json`, which
 * is read and never written. With the sandbox setting false the shim is left out, so that nothing is read or
 * printed of it. After the files come the notices of `instructionNotices`, which change neither what is written
 * nor the status. A sandbox-only project gets the shim of its mode alone: no role file is read, and no wrapper,
 * list or hook is written, removed or noticed. The extensions are judged in every project before anything is
 * written, and nothing of what they hold is used: a fault shows here, where a developer runs after a change of the
 * settings, and not first when a command is typed.
 *
 * @param {string} root
 * @returns {number}
 */
function refresh(root) {
  const { harnesses, process: hasProcess, sandbox, standards, roles: roleFiles, extensions } = readSettings(root);
  readExtensions(root, { extensions, roles: roleFiles }, Object.keys(COMMANDS));
  const templates = readTemplates();
  const roles = hasProcess ? readRoles(root, roleFiles) : [];
  const files = hasProcess
    ? kitOwnedFiles({ templates, harnesses, sandbox, standards, roles })
    : [shimFile(templates, true)];
  let status = 0;
  for (const file of files) {
    const absolute = resolve(root, file.path);
    const kind = kindOf(absolute);
    if (kind === 'other') {
      console.error(`agentrite: left ${file.path}, which is not a regular file`);
      status = 1;
      continue;
    }

    const existing = kind === 'file' ? readFileSync(absolute, 'utf-8') : undefined;
    const content =
      existing !== undefined && file.refreshed !== undefined ? file.refreshed(existing, file.content) : file.content;
    // The owner's bit, which is the one that lets the project run its own shim and the one git records.
    const executable = !file.executable || (kind === 'file' && (lstatSync(absolute).mode & 0o100) !== 0);
    if (existing === content && executable) {
      console.log(`up to date ${file.path}`);
      continue;
    }

    mkdirSync(dirname(absolute), { recursive: true });
    writeFileSync(absolute, content);
    if (file.executable) chmodSync(absolute, 0o755);
    console.log(`${kind === 'missing' ? 'wrote' : 'refreshed'} ${file.path}`);
  }
  if (!hasProcess) return status;
  const hookNotices = refreshHooks(root);
  removeStaleWrappers(root, harnesses, roles.map((role) => role.name));
  for (const notice of [...instructionNotices(root, harnesses, standards), ...hookNotices]) {
    console.log(`\n${notice}`);
  }
  return status;
}

/**
 * Makes each hook of the kit at the path git uses for the project at `root` the kit's, when nothing is there or what is
 * there carries the kit's mark, removes the hook of an earlier kit, prints what it did, and returns the notices to
 * print, those of `plannedHooks` among them. Anything else at a path is the project's own and is left as it is.
 * Neither case changes the status of `refresh`.
 *
 * @param {string} root
 * @returns {string[]}
 */
function refreshHooks(root) {
  const planned = hooksDirectory(root);
  const { hooks, notices } = plannedHooks(root, planned);
  for (const { hook, path } of hooks) notices.push(...refreshHook(root, hook, path));
  if (!('reason' in planned)) removeEarlierHook(root, join(planned.directory, EARLIER_HOOK.name));
  return notices;
}

/**
 * Removes the hook at `path` when it is a regular file with the mark of the earlier kit's, and says so. A symbolic
 * link, and a file without the mark, are the project's own.
 *
 * @param {string} root
 * @param {string} path
 */
function removeEarlierHook(root, path) {
  if (kindOf(path) !== 'file' || !isKitHook(readFileSync(path, 'utf-8'), EARLIER_HOOK)) return;
  rmSync(path);
  console.log(`removed ${printedHookPath(root, path)}`);
}

/**
 * @param {string} root
 * @param {import('./agentrite-hook.mjs').KitHook} hook
 * @param {string} path
 * @returns {string[]} the notices to print
 */
function refreshHook(root, hook, path) {
  const printed = printedHookPath(root, path);
  const kind = kindOf(path);
  const existing = kind === 'file' ? readFileSync(path, 'utf-8') : undefined;
  if (kind === 'other' || (existing !== undefined && !isKitHook(existing, hook))) {
    return [foreignHookNotice(printed, hook)];
  }

  const content = readHookTemplate(hook);
  if (existing === content && (lstatSync(path).mode & 0o100) !== 0) {
    console.log(`up to date ${printed}`);
    return [];
  }
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
  chmodSync(path, 0o755);
  console.log(`${kind === 'missing' ? 'wrote' : 'refreshed'} ${printed}`);
  return [];
}

/**
 * Removes, from the wrapper directory of each of `harnesses`, the regular file `<name><extension>`, with the
 * harness's extension, that its harness takes for a wrapper the kit wrote, for a `<name>` that is not in
 * `roleNames`, and prints `removed <path>` for each. A symbolic link, a directory and a file the harness does not take
 * for the kit's, such as an agent of the project's own, are left and not mentioned.
 *
 * @param {string} root
 * @param {string[]} harnesses
 * @param {string[]} roleNames
 */
function removeStaleWrappers(root, harnesses, roleNames) {
  for (const { wrappers } of harnesses.map((name) => harnessNamed(name))) {
    const absoluteDirectory = resolve(root, wrappers.directory);
    if (!exists(absoluteDirectory)) continue;
    for (const entry of readdirSync(absoluteDirectory).sort()) {
      if (!entry.endsWith(wrappers.extension)) continue;
      if (roleNames.includes(entry.slice(0, -wrappers.extension.length))) continue;
      const absolute = resolve(absoluteDirectory, entry);
      if (kindOf(absolute) !== 'file' || !wrappers.isKit(readFileSync(absolute, 'utf-8'))) continue;
      rmSync(absolute);
      console.log(`removed ${wrappers.directory}/${entry}`);
    }
  }
}

/**
 * The roles of the project at `root`: each with the file the settings give and the description that file holds.
 * Throws what to print for settings that are not valid and for a role file that cannot be read.
 *
 * @param {string} root
 * @returns {import('./agentrite-roles.mjs').Role[]}
 */
function projectRoles(root) {
  return readRoles(root, readSettings(root).roles);
}

/**
 * Prints the roles of the project, for a reader or as JSON, and returns the exit status.
 *
 * @param {string} root
 * @param {{ json: boolean }} parsed
 * @returns {number}
 */
function roles(root, { json }) {
  const listed = projectRoles(root);
  process.stdout.write(json ? rolesJson(listed) : rolesListing(listed));
  return 0;
}

/**
 * The names of the directories in the project's `changes/`, which are none when it has no `changes/`.
 *
 * @param {string} root
 * @returns {string[]}
 */
function changeDirectories(root) {
  const changes = resolve(root, 'changes');
  if (!exists(changes)) return [];
  return readdirSync(changes, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
}

/**
 * The unit the `record.md` of a directory of `changes/` describes, refused when the record is missing.
 *
 * @param {string} root
 * @param {string} directory
 * @returns {import('./agentrite-units.mjs').Unit}
 */
function readUnit(root, directory) {
  const recordFile = join(root, 'changes', directory, 'record.md');
  if (!exists(recordFile)) throw new Error(`changes/${directory}/record.md does not exist`);
  return unitFrom(directory, readFileSync(recordFile, 'utf-8'));
}

/**
 * Prints the units of the project, for a reader or as JSON, and returns the exit status. It reads the working
 * tree's `changes/` and nothing else, and prints nothing until every record it needs has been read.
 *
 * @param {string} root
 * @param {import('./agentrite-units.mjs').UnitsArguments} parsed
 * @returns {number}
 */
function units(root, parsed) {
  if (!exists(resolve(root, 'changes'))) throw new Error(`${root} holds no changes/ directory`);
  const directories = changeDirectories(root).filter(isUnitDirectory);
  const named =
    parsed.number === undefined ? directories : directories.filter((name) => name.startsWith(`${parsed.number}-`));
  if (parsed.number !== undefined && named.length === 0) throw new Error(`changes/ holds no unit ${parsed.number}`);

  const selection = selectUnits(named.map((directory) => readUnit(root, directory)), parsed);
  process.stdout.write(parsed.json ? unitsJson(selection) : unitsListing(selection, parsed));
  return 0;
}

/**
 * What `git rev-parse --show-prefix` prints in `root`: the path from the top of the repository to `root`, which is
 * empty at the top. `null` when `root` is in no git repository. A git that cannot be run, or that fails otherwise, is
 * an error.
 *
 * @param {string} root
 * @returns {string | null}
 */
function repositoryPrefix(root) {
  const result = spawnSync('git', ['rev-parse', '--show-prefix'], { cwd: root, encoding: 'utf-8' });
  if (result.error !== undefined) throw new Error(`git could not be run: ${result.error.message}`);
  if (result.status === 0) return result.stdout.replace(/\n$/, '');
  if (/not a git repository/.test(result.stderr)) return null;
  throw new Error(`git could not be run: ${result.stderr.trim()}`);
}

/**
 * Throws unless `root` is in a git repository with the default branch checked out, and returns the prefix of `root`.
 *
 * @param {string} root
 * @param {string} defaultBranch
 * @returns {string}
 */
function approvalPrefix(root, defaultBranch) {
  const prefix = repositoryPrefix(root);
  const committedOn = `an approval is committed on the default branch ${defaultBranch}`;
  if (prefix === null) throw new Error(`${root} is in no git repository, and ${committedOn}`);
  const branch = checkedOutBranch(root);
  if (branch === null) throw new Error(`no branch is checked out, and ${committedOn}`);
  if (branch !== defaultBranch) throw new Error(`the branch checked out is ${branch}, and ${committedOn}`);
  return prefix;
}

/**
 * Throws unless the unit's record can be approved, and returns its text and kind.
 *
 * @param {string} root
 * @param {string} directory
 * @returns {{ text: string, kind: string }}
 */
function approvableRecord(root, directory) {
  const recordFile = `changes/${directory}/record.md`;
  const path = resolve(root, recordFile);
  if (!isRegularFile(path)) throw new Error(`${recordFile} does not exist`);
  const text = readFileSync(path, 'utf-8');
  const { status, kind } = recordFields(text, recordFile);
  if (status !== 'draft') {
    throw new Error(`the unit changes/${directory}/ is ${status}, and an approval moves a unit from draft`);
  }
  const specFile = `changes/${directory}/spec.md`;
  if (kind !== 'task' && !isRegularFile(resolve(root, specFile))) {
    throw new Error(`${specFile} does not exist, and the approval of a feature or a bug is that of its spec`);
  }
  return { text, kind };
}

/**
 * Throws unless every file of the unit's directory is as the commit checked out has it.
 *
 * @param {string} root
 * @param {string} directory
 * @param {string} prefix
 * @param {'approves' | 'cancels' | 'completes' | 'decides'} act
 */
function checkCommitted(root, directory, prefix, act) {
  const status = spawnSync(
    'git',
    ['status', '--porcelain=v1', '-z', '--untracked-files=all', '--no-renames', '--', `changes/${directory}/`],
    { cwd: root, encoding: 'utf-8' },
  );
  if (status.error !== undefined) throw new Error(`git could not be run: ${status.error.message}`);
  if (status.status !== 0) throw new Error(`git could not be run: ${status.stderr.trim()}`);
  const files = uncommittedFiles(status.stdout, prefix);
  if (files.length > 0) throw new Error(uncommittedRefusal(directory, files, act));
}

/**
 * Writes `changed` to the record and commits the record alone, and returns the short hash of the commit. When the
 * commit fails, the record is put back as `original`, what git printed is written to standard error, and it throws.
 *
 * @param {string} root
 * @param {string} recordFile
 * @param {string} original
 * @param {string} changed
 * @param {string} message
 * @returns {string}
 */
function commitRecordAlone(root, recordFile, original, changed, message) {
  writeFileSync(resolve(root, recordFile), changed);
  // The path after `--` makes git commit that file alone, and leave the index of every other file as it was.
  const commit = spawnSync('git', ['commit', '--quiet', '--message', message, '--', recordFile], {
    cwd: root,
    encoding: 'utf-8',
  });
  if (commit.error !== undefined || commit.status !== 0) {
    writeFileSync(resolve(root, recordFile), original);
    process.stderr.write(commit.error === undefined ? `${commit.stdout}${commit.stderr}` : `${commit.error.message}\n`);
    throw new Error(`the commit failed, and ${recordFile} is as it was`);
  }
  const hash = spawnSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: root, encoding: 'utf-8' });
  return hash.stdout.trim();
}

/**
 * The settings that the `agentrite.json` at the head of the local branch `defaultBranch` holds, which a delegated
 * command takes its grant from. Throws, naming the branch, when there is no such branch or no valid file there.
 *
 * @param {string} root
 * @param {string} prefix
 * @param {string} defaultBranch
 * @returns {import('./agentrite-settings.mjs').Settings}
 */
function defaultBranchSettings(root, prefix, defaultBranch) {
  const git = (/** @type {string[]} */ ...args) => spawnSync('git', args, { cwd: root, encoding: 'utf-8' });
  // An exact reference, so that no `defaultBranch` is read as a revision.
  const head = git('show-ref', '--verify', '--hash', `refs/heads/${defaultBranch}`);
  if (head.status !== 0) {
    throw new Error(
      `the repository holds no local branch ${defaultBranch}, and a delegation is granted in ${SETTINGS_FILE} on ` +
        'the default branch',
    );
  }
  const file = git('cat-file', 'blob', `${head.stdout.trim()}:${prefix}${SETTINGS_FILE}`);
  const at = `the head of the default branch ${defaultBranch}`;
  if (file.status !== 0) {
    throw new Error(`${at} holds no ${SETTINGS_FILE}, and a delegation is granted in that file there`);
  }
  try {
    return parseSettings(file.stdout);
  } catch (error) {
    throw new Error(`${at} holds no valid ${SETTINGS_FILE}: ${messageOf(error)}`);
  }
}

/**
 * The extension that the project grants `action` to the role by. The grant, the faults of the extensions and the
 * line of the role are read from the default branch, and judged against the packages of the working tree. Throws for
 * any reason the delegation does not hold.
 *
 * @param {string} root
 * @param {string} prefix
 * @param {import('./agentrite-settings.mjs').Settings} settings those of the working tree
 * @param {'approve' | 'complete' | 'decide'} action
 * @param {string} role
 * @returns {string}
 */
function grantingExtension(root, prefix, settings, action, role) {
  const { defaultBranch } = settings;
  const granted = defaultBranchSettings(root, prefix, defaultBranch);
  checkDelegatedRole(granted.roles, settings.roles, role, defaultBranch);
  readExtensions(root, granted, Object.keys(COMMANDS));
  const extension = grantedExtension(granted.extensions, action, role, defaultBranch);
  const [working, named] = [settings.roles[role], granted.roles[role]];
  if (!isSameFile(resolve(root, working), resolve(root, named))) {
    throw new Error(
      `roles.${role} of ${SETTINGS_FILE} in the working tree is ${JSON.stringify(working)}, and on the default ` +
        `branch ${defaultBranch} it is ${JSON.stringify(named)}. A delegation holds for the file the default branch ` +
        'names',
    );
  }
  return extension;
}

/**
 * The record approved and the subject of its commit, by the human or, with a delegation, by its role.
 *
 * @param {{ text: string, kind: string, directory: string }} unit
 * @param {import('./agentrite-delegation.mjs').Delegation | undefined} delegation
 * @param {number | null} wrapWidth
 * @returns {{ changed: string, message: string }}
 */
function approvalOf({ text, kind, directory }, delegation, wrapWidth) {
  const message = approvalMessage(kind, directory);
  const instant = instantOf(Date.now());
  if (delegation === undefined) return { changed: approvedRecord(text, kind, instant, wrapWidth), message };
  const refusal = lastEntryRefusal(logEntries(text), delegation);
  if (refusal !== undefined) throw new Error(refusal);
  const lines = delegatedApprovalEntry(instant, delegation, approvedDocument(kind), wrapWidth);
  return { changed: loggedRecord(text, 'approved', lines), message: delegatedMessage(message) };
}

/**
 * Approves a unit: sets its status to `approved`, logs the approval, and commits the record alone on the default
 * branch. When the commit fails, the record is put back as it was.
 *
 * @param {string} root
 * @param {ReturnType<typeof parseApproveArgs>} parsed
 * @returns {number}
 */
function approve(root, { unit, delegate }) {
  const settings = readSettings(root);
  const { defaultBranch, wrapWidth } = settings;
  const prefix = approvalPrefix(root, defaultBranch);
  const directory = resolveUnit(unit, changeDirectories(root));
  // An approval is made on the default branch alone, so it names no variant.
  const delegation = delegate && {
    ...delegate,
    extension: grantingExtension(root, prefix, settings, 'approve', delegate.role),
    variant: null,
  };
  underRecordLock(root, () => {
    const { text, kind } = approvableRecord(root, directory);
    checkCommitted(root, directory, prefix, 'approves');

    const recordFile = `changes/${directory}/record.md`;
    const { changed, message } = approvalOf({ text, kind, directory }, delegation, wrapWidth);
    const hash = commitRecordAlone(root, recordFile, text, changed, message);
    console.log(approvedLine(directory, hash, message));
  });
  return 0;
}

/**
 * Throws unless `root` is in a git repository with a branch checked out, and returns the prefix of `root` and the
 * branch. No other branch is read.
 *
 * @param {string} root
 * @returns {{ prefix: string, branch: string }}
 */
function cancellationBranch(root) {
  return branchCommittedOn(root, 'a cancellation is committed on a branch');
}

/**
 * Throws unless `root` is in a git repository with a branch checked out, and returns the prefix of `root` and the
 * branch. `committedOn` says what the command does on a branch, for the message that names what is missing.
 *
 * @param {string} root
 * @param {string} committedOn
 * @returns {{ prefix: string, branch: string }}
 */
function branchCommittedOn(root, committedOn) {
  const prefix = repositoryPrefix(root);
  if (prefix === null) throw new Error(`${root} is in no git repository, and ${committedOn}`);
  const branch = checkedOutBranch(root);
  if (branch === null) throw new Error(`no branch is checked out, and ${committedOn}`);
  return { prefix, branch };
}

/**
 * Throws unless the unit's record can be cancelled, and returns its text and kind.
 *
 * @param {string} root
 * @param {string} directory
 * @returns {{ text: string, kind: string }}
 */
function cancellableRecord(root, directory) {
  const recordFile = `changes/${directory}/record.md`;
  const path = resolve(root, recordFile);
  if (!isRegularFile(path)) throw new Error(`${recordFile} does not exist`);
  const text = readFileSync(path, 'utf-8');
  const { status, kind } = recordFields(text, recordFile);
  const refusal = cancellationRefusal(directory, status);
  if (refusal !== undefined) throw new Error(refusal);
  return { text, kind };
}

/**
 * The directory of the unit `--by` names, refused when it names none, more than one, or the unit being cancelled.
 *
 * @param {string} by
 * @param {string[]} directories the names of the directories in `changes/`
 * @param {string} directory the unit being cancelled
 * @returns {string}
 */
function byDirectory(by, directories, directory) {
  let named;
  try {
    named = resolveUnit(by, directories);
  } catch (error) {
    throw new Error(`--by was given ${by}, and ${/** @type {Error} */ (error).message}`);
  }
  if (named === directory) {
    throw new Error(`--by was given ${by}, which names the unit being cancelled, changes/${directory}/`);
  }
  return named;
}

/**
 * Cancels a unit: sets its status to `cancelled`, logs the cancellation with its reason, and commits the record
 * alone on the branch checked out. When the commit fails, the record is put back as it was.
 *
 * @param {string} root
 * @param {{ unit: string, reason: string, by: string | undefined }} parsed
 * @returns {number}
 */
function cancel(root, { unit, reason, by }) {
  const { wrapWidth } = readSettings(root);
  const { prefix, branch } = cancellationBranch(root);
  const directories = changeDirectories(root);
  const directory = resolveUnit(unit, directories);
  underRecordLock(root, () => {
    const { text, kind } = cancellableRecord(root, directory);
    const named = by === undefined ? undefined : byDirectory(by, directories, directory);
    checkCommitted(root, directory, prefix, 'cancels');

    const recordFile = `changes/${directory}/record.md`;
    const message = cancellationMessage(kind, directory);
    const entry = wrappedEntry(cancellationEntry(instantOf(Date.now()), reason, named), wrapWidth);
    const hash = commitRecordAlone(root, recordFile, text, cancelledRecord(text, entry), message);
    console.log(cancelledLine(directory, branch, hash, message));
  });
  return 0;
}

/**
 * Runs `work` while this working tree's lock on the records is held, which `log`, `approve`, `cancel`, `complete`
 * and `decide` share, and gives the lock back however `work` ends.
 *
 * @template Result
 * @param {string} root
 * @param {() => Result} work
 * @returns {Result}
 */
function underRecordLock(root, work) {
  const release = takeLock(resolve(root, gitOutput(root, ['rev-parse', '--git-path', 'agentrite-record.lock']).trim()));
  try {
    return work();
  } finally {
    release();
  }
}

/**
 * Throws unless the record is in the version of it that `where` names, and has a `## Log` heading there, and returns
 * its text.
 *
 * @param {string | null} text the text of the version, or `null` when there is none
 * @param {string} recordFile
 * @param {string} where
 * @returns {string}
 */
function versionHoldingLog(text, recordFile, where) {
  if (text === null) throw new Error(`${recordFile} is missing from ${where}`);
  if (!text.split('\n').some((line) => /^## Log\s*$/.test(line))) {
    throw new Error(`${recordFile} is missing a ## Log heading in ${where}`);
  }
  return text;
}

/**
 * The text of a file of the commit checked out, or of the index, and its mode, or `null` when there is none.
 *
 * @param {string} root
 * @param {string} recordFile
 * @param {'commit' | 'index'} version
 * @returns {{ text: string, mode: string } | null}
 */
function storedRecord(root, recordFile, version) {
  const listing = gitOutput(
    root,
    version === 'commit'
      ? ['ls-tree', 'HEAD', '--', recordFile]
      : ['ls-files', '--stage', '--', `:(literal)${recordFile}`],
  );
  const line = listing.split('\n').find((candidate) => candidate !== '');
  if (line === undefined) return null;
  // `ls-tree` prints `mode type object`, and `ls-files --stage` prints `mode object stage`, then a tab and the path.
  const [mode, second, third] = line.split(/[ \t]/);
  if (version === 'index' && third !== '0') throw new Error(`${recordFile} has a merge conflict in the index`);
  return { text: gitOutput(root, ['cat-file', 'blob', version === 'commit' ? third : second]), mode };
}

/** What git keeps in its directory while a merge, a cherry-pick, a revert or a rebase waits for its commit. */
const UNFINISHED_OPERATIONS = ['MERGE_HEAD', 'CHERRY_PICK_HEAD', 'REVERT_HEAD', 'rebase-merge', 'rebase-apply'];

/**
 * Throws when git is in the middle of a merge, a cherry-pick, a revert or a rebase, since a commit made from an index
 * of its own would end that operation with a tree it did not build.
 *
 * @param {string} root
 */
function refuseUnfinishedOperation(root) {
  const waiting = UNFINISHED_OPERATIONS.find((name) =>
    existsSync(resolve(root, gitOutput(root, ['rev-parse', '--git-path', name]).trim())),
  );
  if (waiting === undefined) return;
  throw new Error(
    `git is in the middle of an operation that waits for its commit (${waiting} is there), which a commit of one ` +
      'entry would end with another tree. Finish or abort the operation, or write the entry with --no-commit',
  );
}

/**
 * Commits the entry to `record.md` alone, from an index of its own, so that the commit holds the record as the commit
 * checked out holds it with the entry, and nothing the index or the working tree holds besides. Then adds the entry to
 * the index and to the working tree. When the commit fails, nothing of the index or the working tree was touched.
 *
 * @param {string} root
 * @param {{ recordFile: string, indexPath: string, entry: string[], message: string }} commit `indexPath` is the
 *   path of the record from the top of the repository
 * @param {string} working the text of the working tree's record
 * @returns {string} the short hash of the commit
 */
function commitEntryAlone(root, { recordFile, indexPath, entry, message }, working) {
  refuseUnfinishedOperation(root);
  const committed = storedRecord(root, recordFile, 'commit');
  const staged = storedRecord(root, recordFile, 'index');
  const committedText = versionHoldingLog(committed?.text ?? null, recordFile, 'the commit checked out');
  const stagedText = versionHoldingLog(staged?.text ?? null, recordFile, 'the index');
  versionHoldingLog(working, recordFile, 'the working tree');

  const temporary = resolve(root, gitOutput(root, ['rev-parse', '--git-path', 'agentrite-log.index']).trim());
  const environment = { GIT_INDEX_FILE: temporary };
  const stage = (/** @type {Record<string, string> | undefined} */ index, /** @type {string} */ text, mode) => {
    const blob = gitOutput(root, ['hash-object', '-w', '--stdin'], text, index).trim();
    gitOutput(root, ['update-index', '--cacheinfo', `${mode},${blob},${indexPath}`], undefined, index);
  };
  try {
    rmSync(temporary, { force: true });
    gitOutput(root, ['read-tree', 'HEAD'], undefined, environment);
    stage(environment, appendedEntry(committedText, entry), /** @type {{ mode: string }} */ (committed).mode);
    const commit = spawnSync('git', ['commit', '--quiet', '--message', message], {
      cwd: root,
      encoding: 'utf-8',
      env: { ...process.env, ...environment },
    });
    if (commit.error !== undefined || commit.status !== 0) {
      const printed = commit.error === undefined ? `${commit.stdout}${commit.stderr}` : `${commit.error.message}\n`;
      process.stderr.write(printed);
      throw new Error(`the commit failed, and ${recordFile} and the index are as they were`);
    }
  } finally {
    rmSync(temporary, { force: true });
  }
  stage(undefined, appendedEntry(stagedText, entry), /** @type {{ mode: string }} */ (staged).mode);
  writeFileSync(resolve(root, recordFile), appendedEntry(working, entry));
  return gitOutput(root, ['rev-parse', '--short', 'HEAD']).trim();
}

/**
 * Appends the line to the regular file at `file`, and does nothing where something else is there. It is opened without
 * waiting, so that a named pipe there cannot hold the command and its lock, and to be written alone, so that a file
 * that may not be read gets its line.
 *
 * @param {string} file
 * @param {string} line which ends with a line feed
 */
function appendLine(file, line) {
  const descriptor = openSync(file, constants.O_WRONLY | constants.O_APPEND | constants.O_CREAT | constants.O_NONBLOCK);
  try {
    if (!fstatSync(descriptor).isFile()) return;
    // One write of the whole line in append mode, so that two runs at once do not mix theirs.
    writeSync(descriptor, Buffer.from(line));
  } finally {
    closeSync(descriptor);
  }
}

/**
 * Appends the line of an entry to the session trace of the home, when the command runs inside the session of one
 * harness. The trace only labels usage, so a line that cannot be written changes nothing else of the run and is not
 * reported: every role runs the command, and a warning would reach the roles and not the developer.
 *
 * @param {Omit<Parameters<typeof sessionTraceLine>[0], 'harness' | 'session'>} entry
 */
function appendToSessionTrace(entry) {
  const found = sessionOf(process.env);
  if (found === undefined) return;
  try {
    const home = homedir();
    // An empty HOME would make a path inside the project.
    if (!isAbsolute(home)) return;
    const file = sessionTraceFile(home);
    mkdirSync(dirname(file), { recursive: true });
    appendLine(file, sessionTraceLine({ ...entry, ...found }));
  } catch {
    // Not reported, as said above.
  }
}

/**
 * Appends one entry to a unit's `record.md`, with its instant and who made it, and with `--message` commits it alone
 * on the branch checked out. The commands that write a record share one lock, so that entries written at the same time
 * are none lost.
 *
 * @param {string} root
 * @param {ReturnType<typeof parseLogArgs>} parsed
 * @returns {number}
 */
function log(root, { unit, author, role, text, message }) {
  const { roles: roleFiles, wrapWidth } = readSettings(root);
  if (role !== undefined && !Object.hasOwn(roleFiles, role)) {
    throw new Error(`--role was given ${role}, which is no role of roles in ${SETTINGS_FILE}`);
  }
  const { branch } = branchCommittedOn(root, 'an entry is written on a branch');
  const directory = resolveUnit(unit, changeDirectories(root));
  const recordFile = `changes/${directory}/record.md`;
  return underRecordLock(root, () => {
    if (!isRegularFile(resolve(root, recordFile))) throw new Error(`${recordFile} does not exist`);
    const working = readFileSync(resolve(root, recordFile), 'utf-8');
    const { status, kind } = recordFields(working, recordFile);
    const refusal = logRefusal(directory, status);
    if (refusal !== undefined) throw new Error(refusal);
    const commit = message === undefined ? undefined : logMessage(kind, directory, message);
    if (commit !== undefined && 'refusal' in commit) {
      console.error(`${commit.refusal}\n${LOG_FORM}`);
      return 2;
    }
    const time = instantOf(Date.now());
    const variant = variantOf(branch);
    const entry = logEntry(time, { author, role, variant, text }, wrapWidth);
    const traced = { time, project: resolve(root), unit: directory, variant, role, author };
    if (commit === undefined) {
      writeFileSync(resolve(root, recordFile), appendedEntry(working, entry));
      appendToSessionTrace(traced);
      console.log(`${recordFile}: logged on ${branch}, not committed`);
      return 0;
    }
    const indexPath = `${repositoryPrefix(root)}${recordFile}`;
    const hash = commitEntryAlone(root, { recordFile, indexPath, entry, message: commit.message }, working);
    appendToSessionTrace(traced);
    console.log(`${recordFile}: logged on ${branch}, in ${hash} ${commit.message}`);
    return 0;
  });
}

/**
 * Runs `git` in `root` with its arguments as a list, and returns its output. Throws when git cannot be run or fails.
 *
 * @param {string} root
 * @param {string[]} args
 * @param {string} [input] what is given to its standard input
 * @param {Record<string, string>} [added] environment variables that git is given besides those of the process
 * @returns {string}
 */
function gitOutput(root, args, input, added) {
  const result = spawnSync('git', args, {
    cwd: root,
    encoding: 'utf-8',
    input: input ?? '',
    env: { ...process.env, ...added },
  });
  if (result.error !== undefined) throw new Error(`git could not be run: ${result.error.message}`);
  if (result.status !== 0) throw new Error(`git could not be run: ${result.stderr.trim()}`);
  return result.stdout;
}

/**
 * Throws unless the change check passes on the repository, with what it reported.
 *
 * @param {string} root
 */
function checkChangeDocuments(root) {
  try {
    checkChanges(root);
  } catch (error) {
    throw new Error(`the change check failed:\n${messageOf(error)}`);
  }
}

/**
 * Runs `git` in `root` as `gitOutput` does, and returns its output as bytes, with no bound on their number.
 *
 * @param {string} root
 * @param {string[]} args
 * @returns {Buffer}
 */
function gitBytes(root, args) {
  const result = spawnSync('git', args, { cwd: root, maxBuffer: Infinity });
  if (result.error !== undefined) throw new Error(`git could not be run: ${result.error.message}`);
  if (result.status !== 0) throw new Error(`git could not be run: ${result.stderr.toString('utf-8').trim()}`);
  return result.stdout;
}

/**
 * The commit that added the entry of the last review to the unit's record, found by its opening among the commits
 * reachable from the commit checked out. Every call is of plumbing, which runs no external diff and no textconv driver
 * and reads no `diff.*` setting.
 *
 * @param {string} root
 * @param {string} record the path of the unit's `record.md` from the top of the repository
 * @param {string} opening
 * @returns {{ commit: string, parents: string[] }}
 */
function reviewAddingCommit(root, record, opening) {
  // Every parent of a merge is walked, so that a review commit that came in on a merge's other side is listed.
  const changed = gitOutput(root, [
    'rev-list',
    '--topo-order',
    '--full-history',
    'HEAD',
    '--',
    `:(top,literal)${record}`,
  ]);
  // The parents that rev-list gives with a path are rewritten to the path's history, so they are read again.
  const listed = parentsListed(gitOutput(root, ['rev-list', '--no-walk=unsorted', '--parents', '--stdin'], changed));
  const commits = [...new Set(listed.flatMap(({ commit, parents }) => [commit, ...parents]))];
  const blobs = gitOutput(
    root,
    ['cat-file', '--batch-check=%(objectname)'],
    commits.map((commit) => `${commit}:${record}\n`).join(''),
  ).split('\n');
  const blobOf = new Map(commits.map((commit, index) => [commit, blobs[index]]));
  /** @type {Map<string, number>} */
  const counted = new Map();
  // Each record is read alone and only when a count needs it, newest first, so that what is held at one time is one
  // record, however long the history of the record is.
  /** @param {string} commit */
  const countOf = (commit) => {
    const blob = blobOf.get(commit) ?? '';
    if (!/^[0-9a-f]+$/.test(blob)) return 0;
    if (!counted.has(blob)) {
      const text = gitBytes(root, ['cat-file', 'blob', blob]).toString('utf-8');
      counted.set(blob, openingCount(text, opening));
    }
    return counted.get(blob) ?? 0;
  };
  return addingCommit(listed, countOf);
}

/**
 * Throws unless the last review was of the work as it stands: unless neither the commit that added its entry nor any
 * commit after it is a merge or touches a file outside the unit's directory.
 *
 * @param {string} root
 * @param {string} prefix
 * @param {string} directory
 * @param {string} opening the opening of the last review's entry
 * @param {string} timestamp the instant of the review's entry
 */
function checkReviewedCommits(root, prefix, directory, opening, timestamp) {
  const added = reviewAddingCommit(root, `${prefix}changes/${directory}/record.md`, opening);
  /** @param {string} commit */
  const short = (commit) => gitOutput(root, ['rev-parse', '--short', commit]).trim();
  /** @param {string} commit */
  const touched = (commit) =>
    filesOutside(
      gitOutput(root, [
        'diff-tree',
        '-r',
        '-z',
        '--name-only',
        '--no-commit-id',
        '--no-renames',
        '--no-relative',
        '--ignore-submodules=none',
        '--no-ext-diff',
        '--no-textconv',
        '--root',
        commit,
      ]),
      prefix,
      directory,
    );
  if (added.parents.length > 1) throw new Error(mergeRefusal(timestamp, short(added.commit)));
  const own = touched(added.commit);
  if (own.length > 0) {
    const parent = added.parents.length === 0 ? null : short(added.parents[0]);
    throw new Error(reviewCommitRefusal({ directory, timestamp, commit: short(added.commit), parent, files: own }));
  }
  const after = parentsListed(gitOutput(root, ['rev-list', '--parents', `${added.commit}..HEAD`]));
  const merge = after.find(({ parents }) => parents.length > 1);
  if (merge !== undefined) throw new Error(mergeRefusal(timestamp, short(merge.commit)));
  const files = after.flatMap(({ commit }) => touched(commit));
  if (files.length > 0) {
    throw new Error(changedAfterRefusal({ directory, timestamp, commit: short(added.commit), files }));
  }
}

/**
 * Sets a unit to `implemented` when its record shows that the rule for it holds, logs it, and commits the record
 * alone on the branch checked out, which is the unit's branch or a variant's. Nothing is written when a refusal comes
 * first, and when the commit fails the record is put back as it was. With `force`, any branch will do and neither the
 * branch nor the reviews, the declines and the decisions of the run are checked.
 *
 * @param {string} root
 * @param {ReturnType<typeof parseCompleteArgs>} parsed
 * @returns {number}
 */
function complete(root, { unit, force, delegate }) {
  const settings = readSettings(root);
  const { wrapWidth } = settings;
  const { prefix, branch } = branchCommittedOn(
    root,
    force
      ? 'a unit is set to implemented by force on the branch checked out'
      : 'a unit is set to implemented on its branch',
  );
  const directory = resolveUnit(unit, changeDirectories(root));
  const granted = delegate && {
    ...delegate,
    extension: grantingExtension(root, prefix, settings, 'complete', delegate.role),
  };
  underRecordLock(root, () => completeUnit(root, { prefix, branch, directory, wrapWidth, force, granted }));
  return 0;
}

/**
 * @param {string} branch the branch checked out
 * @param {string} unitBranch
 * @returns {{ variant: string | null }} the run the branch is of
 */
function checkedBranchRun(branch, unitBranch) {
  const run = runOfBranch(branch, unitBranch);
  if (run === null) throw new Error(branchRefusal(branch, unitBranch));
  return run;
}

/**
 * Throws unless the unit's work is done as the record, its plan and the commit checked out show: the status is
 * `in-progress`, a feature has its plan, no task is not ticked, the unit's directory is committed, and the change
 * check passes. These are the checks that `--force` keeps.
 *
 * @param {string} root
 * @param {{ prefix: string, directory: string, kind: string, status: string }} unit
 */
function checkWorkDone(root, { prefix, directory, kind, status }) {
  const refusal = statusRefusal(directory, status);
  if (refusal !== undefined) throw new Error(refusal);
  const planFile = resolve(root, `changes/${directory}/plan.md`);
  const plan = isRegularFile(planFile) ? readFileSync(planFile, 'utf-8') : undefined;
  const planProblem = planRefusal(directory, kind, plan);
  if (planProblem !== undefined) throw new Error(planProblem);
  checkCommitted(root, directory, prefix, 'completes');
  checkChangeDocuments(root);
}

/**
 * @param {string | null} variant
 * @returns {string} the run as a message names it
 */
function runNameOf(variant) {
  return variant === null ? "the unit's branch" : `the variant \`${variant}\``;
}

/**
 * The entry of `complete` and the subject of its commit: of `--force` with no run, and else on the last review of the
 * run, by the human or, with a grant, by its role.
 *
 * @param {string} root
 * @param {{ prefix: string, branch: string, directory: string, kind: string, text: string }} unit
 * @param {{ variant: string | null } | undefined} run
 * @param {Omit<import('./agentrite-delegation.mjs').Delegation, 'variant'> | undefined} granted
 * @param {number | null} wrapWidth
 * @returns {{ entry: string[], message: string }}
 */
function completionOf(root, { prefix, branch, directory, kind, text }, run, granted, wrapWidth) {
  const message = completionMessage(kind, directory);
  const instant = instantOf(Date.now());
  if (run === undefined) return { entry: wrappedEntry(forcedCompletionEntry(instant, branch), wrapWidth), message };
  const commit = reviewedCommit(root, { prefix, directory, text, variant: run.variant });
  if (granted === undefined) return { entry: wrappedEntry(completionEntry(instant, commit), wrapWidth), message };
  const refusal = lastEntryRefusal(runEntries(logEntries(text), run.variant), granted, runNameOf(run.variant));
  if (refusal !== undefined) throw new Error(refusal);
  const delegation = { ...granted, variant: run.variant };
  const entry = delegatedCompletionEntry(instant, delegation, commit, wrapWidth);
  return { entry, message: delegatedMessage(message) };
}

/**
 * Throws unless the last review of the run was of the work as it stands, with no blocking finding open, every proposed
 * decline decided, every decline without the human either of a finding that did not block or decided, and every
 * decision to fix reviewed. These are the checks that `--force` skips.
 *
 * @param {string} root
 * @param {{ prefix: string, directory: string, text: string, variant: string | null }} run
 * @returns {string} the commit the last review names
 */
function reviewedCommit(root, { prefix, directory, text, variant }) {
  const entries = logEntries(text);
  const review = lastReview(entries, variant, runNameOf(variant));
  const reviewEntry = entries[review.index];
  checkReviewedCommits(root, prefix, directory, reviewOpening(reviewEntry), reviewEntry.timestamp);
  const held = decisionsRefusal(entries, variant, review);
  if (held !== undefined) throw new Error(held);
  return review.commit;
}

/**
 * Completes the unit in `directory`, with the lock on the records held.
 *
 * @param {string} root
 * @param {{
 *   prefix: string,
 *   branch: string,
 *   directory: string,
 *   wrapWidth: number | null,
 *   force: boolean,
 *   granted: Omit<import('./agentrite-delegation.mjs').Delegation, 'variant'> | undefined,
 * }} where
 */
function completeUnit(root, { prefix, branch, directory, wrapWidth, force, granted }) {
  const recordFile = `changes/${directory}/record.md`;
  if (!isRegularFile(resolve(root, recordFile))) throw new Error(`${recordFile} does not exist`);
  const text = readFileSync(resolve(root, recordFile), 'utf-8');
  const { status, kind } = recordFields(text, recordFile);

  // Without `--force`, the run of the branch checked out, which the review is read from.
  const run = force ? undefined : checkedBranchRun(branch, `${commitPrefix(kind)}-${directory}`);
  checkWorkDone(root, { prefix, directory, kind, status });
  const unit = { prefix, branch, directory, kind, text };
  const { entry, message } = completionOf(root, unit, run, granted, wrapWidth);

  const hash = commitRecordAlone(root, recordFile, text, completedRecord(text, entry), message);
  console.log(completedLine(directory, branch, hash, message));
}

/**
 * Decides the proposed decline of `label` of the run of the branch checked out by the delegated role, logs the
 * decision and commits the record alone. When the commit fails, the record is put back as it was.
 *
 * @param {string} root
 * @param {ReturnType<typeof parseDecideArgs>} parsed
 * @returns {number}
 */
function decide(root, { unit, label, decision, delegate }) {
  const settings = readSettings(root);
  const { wrapWidth } = settings;
  const { prefix, branch } = branchCommittedOn(root, "a proposed decline is decided on the unit's branch");
  const directory = resolveUnit(unit, changeDirectories(root));
  const extension = grantingExtension(root, prefix, settings, 'decide', delegate.role);
  const granted = { ...delegate, extension };
  underRecordLock(root, () => decideUnit(root, { prefix, branch, directory, wrapWidth, label, decision, granted }));
  return 0;
}

/**
 * Decides the decline in the unit in `directory`, with the lock on the records held.
 *
 * @param {string} root
 * @param {{
 *   prefix: string,
 *   branch: string,
 *   directory: string,
 *   wrapWidth: number | null,
 *   label: string,
 *   decision: 'declined' | 'to be fixed',
 *   granted: Omit<import('./agentrite-delegation.mjs').Delegation, 'variant'>,
 * }} where
 */
function decideUnit(root, { prefix, branch, directory, wrapWidth, label, decision, granted }) {
  const recordFile = `changes/${directory}/record.md`;
  if (!isRegularFile(resolve(root, recordFile))) throw new Error(`${recordFile} does not exist`);
  const text = readFileSync(resolve(root, recordFile), 'utf-8');
  const { status, kind } = recordFields(text, recordFile);

  const unitBranch = `${commitPrefix(kind)}-${directory}`;
  const run = runOfBranch(branch, unitBranch);
  if (run === null) throw new Error(decideBranchRefusal(branch, unitBranch));
  const unfit = decideStatusRefusal(directory, status);
  if (unfit !== undefined) throw new Error(unfit);
  checkCommitted(root, directory, prefix, 'decides');
  const entries = runEntries(logEntries(text), run.variant);
  const runName = runNameOf(run.variant);
  const refusal = labelRefusal(entries, label, runName) ?? lastEntryRefusal(entries, granted, runName);
  if (refusal !== undefined) throw new Error(refusal);

  const delegation = { ...granted, variant: run.variant };
  const entry = delegatedDecisionEntry(instantOf(Date.now()), delegation, { label, decision }, wrapWidth);
  const message = decideMessage(kind, directory, label);
  const hash = commitRecordAlone(root, recordFile, text, appendedEntry(text, entry), message);
  console.log(decidedLine({ directory, label, decision, branch, hash, message }));
}

/**
 * Throws unless the wrapper of `role` for `harness` is in the project at `root` as refresh would leave it, given
 * the project's `roles`. A harness that is given another wrapper may go on as its default agent, which never reads
 * the role's file, and say so in one line that is easy to miss.
 *
 * @param {string} root
 * @param {import('./agentrite-roles.mjs').Role[]} roles
 * @param {string} harness
 * @param {string} role
 */
function checkWrapper(root, roles, harness, role) {
  const { extension } = harnessNamed(harness).wrappers;
  const wrapper = plannedFiles([harness], roles).find((file) => basename(file.path) === `${role}${extension}`);
  if (wrapper === undefined) throw new Error(`the kit writes no wrapper of ${role} for ${harness}`);
  const absolute = resolve(root, wrapper.path);
  const remedy =
    `Run: npx agentrite refresh, which writes the wrappers of the harnesses that ${SETTINGS_FILE} names`;
  if (kindOf(absolute) !== 'file') throw new Error(`the project has no file ${wrapper.path}. ${remedy}`);
  const existing = readFileSync(absolute, 'utf-8');
  if (existing !== wrapper.refreshed(existing, wrapper.content)) {
    throw new Error(`${wrapper.path} is not the file refresh would leave there. ${remedy}`);
  }
}

/**
 * The one of `roles` named `role`, and throws when none is. The comparison is with the names of the list, so that a
 * word such as `toString` is refused.
 *
 * @param {import('./agentrite-roles.mjs').Role[]} roles
 * @param {string} role
 * @returns {import('./agentrite-roles.mjs').Role}
 */
function checkRoleNamed(roles, role) {
  const named = roles.find((listed) => listed.name === role);
  if (named !== undefined) return named;
  const names = roles.map((listed) => listed.name);
  const list = `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
  throw new Error(`the project has no role ${role}. The roles ${SETTINGS_FILE} names are ${list}`);
}

/**
 * Starts the harness as the role, on the unit, in the project at `root`, waits for it, and returns the exit
 * status, which is the harness's own.
 *
 * @param {string} root
 * @param {ReturnType<typeof parseRunArgs>} parsed
 * @returns {number}
 */
function run(root, { role, harness, unit, text, ...start }) {
  const roles = projectRoles(root);
  const { path: roleFile } = checkRoleNamed(roles, role);
  const directory = resolveUnit(unit, changeDirectories(root));
  checkWrapper(root, roles, harness, role);
  const prompt = unitPrompt(directory, text);
  const { command, args, environment, typed } = harnessCommand({
    ...start,
    harness,
    role,
    roleFile,
    prompt,
    environment: process.env,
  });
  if (typed !== undefined) {
    writeOut(typedPromptNotice(harnessNamed(harness).title, typed));
    readLine();
  }

  const env = environmentOfStart(harness, { ...process.env, ...environment });
  // The arguments go to the harness as they are, with no shell in between to read the prompt.
  const result = spawnSync(command, args, { cwd: root, stdio: 'inherit', env });
  if (result.error !== undefined) {
    const notFound = 'code' in result.error && result.error.code === 'ENOENT';
    throw notFound ? new Error(`the command ${command} was not found on the PATH`) : result.error;
  }
  // A harness that a signal ended has no status of its own to hand on.
  return result.status ?? 1;
}

/** Waits a little, for a pipe that is not ready yet. */
function pause() {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50);
}

/**
 * Writes `text` to standard output whole before it returns. A write of `process.stdout` to a pipe may be left to
 * finish later, which a wait for input that blocks would hold back, so the developer would not see what is asked.
 *
 * @param {string} text
 */
function writeOut(text) {
  const bytes = Buffer.from(text);
  let written = 0;
  while (written < bytes.length) {
    try {
      written += writeSync(1, bytes, written);
    } catch (error) {
      // A non-blocking pipe that is full is waited on until its reader takes some.
      if (!(error instanceof Error && 'code' in error && error.code === 'EAGAIN')) throw error;
      pause();
    }
  }
}

/**
 * Reads standard input up to a line break or its end, one byte at a time, so that what follows the line is left to
 * the harness that inherits the input.
 */
function readLine() {
  const byte = Buffer.alloc(1);
  for (;;) {
    let read;
    try {
      read = readSync(0, byte, 0, 1, null);
    } catch (error) {
      // An input that is closed, or that a terminal no longer holds, ends the wait as its end does.
      if (error instanceof Error && 'code' in error && (error.code === 'EOF' || error.code === 'EIO')) return;
      // A non-blocking input that has nothing yet is waited on, a little at a time, rather than taken for its end.
      if (error instanceof Error && 'code' in error && error.code === 'EAGAIN') {
        pause();
        continue;
      }
      throw error;
    }
    if (read === 0 || byte[0] === 0x0a) return;
  }
}

/** The directory of the project root that holds the orchestrator's runs, and nothing else. */
const ORCHESTRATOR_DIRECTORY = '.orchestrator';

const OPTED_OUT =
  `the project opted out of the orchestrator: orchestrator in ${SETTINGS_FILE} is false. ` +
  'To use it, set orchestrator to the path of a definition, as node_modules/agentrite/orchestrator.json';

/**
 * What a definition must name in the project at `root`: its roles and harnesses, and for the steps of a group the file
 * of a role and whether its front matter says that it is parallelizable, which is read only for such a step.
 *
 * @param {string} root
 * @param {import('./agentrite-settings.mjs').Settings} settings
 * @returns {import('./agentrite-definition.mjs').Names}
 */
function definitionNames(root, settings) {
  const roleOf = (/** @type {string} */ role) => {
    const [found] = readRoles(root, { [role]: settings.roles[role] });
    return { path: found.path, parallelizable: found.parallelizable };
  };
  return { roles: Object.keys(settings.roles), harnesses: settings.harnesses, roleOf };
}

/**
 * The definition a run runs: the one `--definition` names, or else the one `orchestrator` names, with the path as
 * it was given, its text as it was read, and what it holds.
 *
 * @param {string} root
 * @param {string | undefined} given
 * @param {import('./agentrite-settings.mjs').Settings} settings
 * @returns {{ path: string, text: string, definition: import('./agentrite-definition.mjs').Definition }}
 */
function readDefinition(root, given, settings) {
  if (settings.orchestrator === false) throw new Error(OPTED_OUT);
  const path = given ?? settings.orchestrator;
  if (given !== undefined && !isRegularFile(resolve(root, given))) {
    throw new Error(`--definition names ${given}, and there is no file at it`);
  }
  const text = readFileSync(resolve(root, path), 'utf-8');
  return { path, text, definition: parseDefinition(text, { path, ...definitionNames(root, settings) }) };
}

/**
 * The status the unit's record holds. A record that is missing is refused as one that holds no status.
 *
 * @param {string} root
 * @param {string} directory
 * @returns {string}
 */
function unitStatus(root, directory) {
  const recordFile = `changes/${directory}/record.md`;
  const path = resolve(root, recordFile);
  return statusFrom(isRegularFile(path) ? readFileSync(path, 'utf-8') : '', recordFile);
}

/**
 * Throws unless the unit's record says that it is approved. The refusal of a draft unit also says how to approve it and
 * how to recover a checkout that holds the record from before the approval.
 *
 * @param {string} root
 * @param {string} directory
 */
function checkApproved(root, directory) {
  const status = unitStatus(root, directory);
  if (status === 'approved') return;
  const refusal = `the unit changes/${directory}/ is ${status}, and a run starts the work of an approved unit`;
  if (status !== 'draft') throw new Error(refusal);
  throw new Error(
    [
      `${refusal}.`,
      'The record read in this checkout is draft. A unit not yet approved is approved on the default branch, with ' +
        `npx agentrite approve ${directory}.`,
      'When the unit is approved on the default branch already, this checkout holds the record from before the ' +
        'approval: merge the default branch into the branch the run is on, on the host, and run again.',
      'A clone the sandbox kept is resumed as it is, so bring its work back to the host first.',
    ].join('\n'),
  );
}

/**
 * Throws unless the unit's record says that it is approved or in progress, the statuses a unit has while a run of it
 * is stopped for the human, or has ended without an end of its own.
 *
 * @param {string} root
 * @param {string} directory
 */
function checkResumable(root, directory) {
  const status = unitStatus(root, directory);
  if (status === 'approved' || status === 'in-progress') return;
  throw new Error(
    `the unit changes/${directory}/ is ${status}, and a resume takes a unit that is approved or in progress`,
  );
}

/**
 * The instant of `time`, milliseconds since the epoch, in UTC to the second, as `2026-10-23T10:00:05Z`.
 *
 * @param {number} time
 * @returns {string}
 */
export function instantOf(time) {
  return new Date(time).toISOString().replace(/\.\d+Z$/, 'Z');
}

/** The flags a file under `.orchestrator` is created with: anew, and never through a symbolic link at its name. */
const CREATE_FLAGS = constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | constants.O_NOFOLLOW;

/**
 * Creates the file at `path` anew and returns its descriptor, open to write. When anything stands at `path`, a
 * symbolic link among it, that entry is removed, never what a link names, and the file is created once more; when
 * that fails too, the error is thrown. `files` holds the functions of `node:fs` it calls, so that a test can make one
 * of them fail.
 *
 * @param {string} path
 * @param {Pick<typeof import('node:fs'), 'openSync' | 'rmSync'>} files
 * @returns {number}
 */
export function createFile(path, files) {
  try {
    return files.openSync(path, CREATE_FLAGS, 0o666);
  } catch (error) {
    const code = /** @type {NodeJS.ErrnoException} */ (error).code;
    if (code !== 'EEXIST' && code !== 'ELOOP') throw error;
  }
  // `rmSync` takes a symbolic link away itself, and leaves what it names.
  files.rmSync(path, { recursive: true, force: true });
  return files.openSync(path, CREATE_FLAGS, 0o666);
}

/**
 * Writes `content` to `path` whole: a reader of `path` at any time reads what it held before or `content`, and never
 * part of either. The content goes to a file in the same directory whose name opens with `.`, created anew by
 * `createFile`, which then replaces `path` in one rename. A rename onto a directory removes that directory and is made
 * once more, and a rename onto a symbolic link replaces the link and not what it names. When a step fails, the
 * temporary file is removed and the error thrown. `files` holds the functions of `node:fs` it calls, so that a test
 * can record their order and make one of them fail.
 *
 * @param {string} path
 * @param {string} content
 * @param {Pick<typeof import('node:fs'), 'openSync' | 'writeFileSync' | 'closeSync' | 'renameSync' | 'rmSync'>} files
 */
export function writeWhole(path, content, files) {
  const temporary = join(dirname(path), `.${basename(path)}`);
  try {
    const descriptor = createFile(temporary, files);
    try {
      files.writeFileSync(descriptor, content);
    } finally {
      files.closeSync(descriptor);
    }
    renameOnto(temporary, path, files);
  } catch (error) {
    try {
      files.rmSync(temporary, { force: true });
    } catch {
      // The error of the write is the one to report.
    }
    throw error;
  }
}

/**
 * Renames `from` onto `to`, removing a directory that stands at `to` and renaming once more.
 *
 * @param {string} from
 * @param {string} to
 * @param {Pick<typeof import('node:fs'), 'renameSync' | 'rmSync'>} files
 */
function renameOnto(from, to, files) {
  try {
    files.renameSync(from, to);
    return;
  } catch (error) {
    const code = /** @type {NodeJS.ErrnoException} */ (error).code;
    if (code !== 'EISDIR' && code !== 'ENOTEMPTY') throw error;
  }
  files.rmSync(to, { recursive: true, force: true });
  files.renameSync(from, to);
}

/**
 * Makes the followed file of a step at `path`, empty and created anew by `createFile`, and returns the function that
 * adds a line to its end and the one that closes it. Every line is written through the descriptor the file was
 * created with, and the file is never opened again by its path. A line is added whole or not at all: when a write
 * throws or writes part of the line, the file is cut back to the lines added before it, and a cut back that fails is
 * tried again before the next line is added, which is lost if it still fails. A failure of any call is dropped, since
 * the file is for readers and not a part of the run, as the heartbeat is, and the lines after it are added as if it
 * had not failed. When the file cannot be created, no line is added. `files` holds the functions of `node:fs` it
 * calls, so that a test can make one of them fail.
 *
 * @param {string} path
 * @param {Pick<typeof import('node:fs'), 'openSync' | 'writeSync' | 'ftruncateSync' | 'closeSync' | 'rmSync'>} files
 * @returns {{ add: (line: string) => void, close: () => void }}
 */
export function followedFile(path, files) {
  /** @type {number} */ let descriptor;
  try {
    descriptor = createFile(path, files);
  } catch {
    // The file is for readers, and the run goes on without it.
    return { add: () => {}, close: () => {} };
  }
  let length = 0;
  let cutBackPending = false;
  const cutBack = () => {
    try {
      files.ftruncateSync(descriptor, length);
      cutBackPending = false;
    } catch {
      // The file is for readers, and the cut back is tried again before the next line.
      cutBackPending = true;
    }
  };
  const add = (/** @type {string} */ line) => {
    // A part of an earlier line may still stand at the end, and writing behind it would corrupt this line too.
    if (cutBackPending) cutBack();
    if (cutBackPending) return;
    const bytes = Buffer.byteLength(line);
    try {
      if (files.writeSync(descriptor, line, length) !== bytes) throw new Error('a part of the line was written');
      length += bytes;
    } catch {
      // The file is for readers, and what could not be written is lost.
      cutBack();
    }
  };
  const close = () => {
    try {
      files.closeSync(descriptor);
    } catch {
      // The file is for readers, and the run goes on without it.
    }
  };
  return { add, close };
}

/**
 * How often a run writes its heartbeat. A reader calls a run without an end stale once its heartbeat is more than 60
 * seconds old, which is six missed beats.
 */
const HEARTBEAT_MILLISECONDS = 10_000;

/**
 * The content of a run's `heartbeat`: the instant of `time` and a line break.
 *
 * @param {number} time
 * @returns {string}
 */
export function heartbeatText(time) {
  return `${instantOf(time)}\n`;
}

/**
 * Calls `write` with the heartbeat at once and then every `HEARTBEAT_MILLISECONDS`, and returns the function that
 * stops the beats.
 *
 * @param {(text: string) => void} write
 * @returns {() => void}
 */
export function startHeartbeat(write) {
  const beat = () => {
    try {
      write(heartbeatText(Date.now()));
    } catch {
      // The heartbeat is a sign for readers and not a part of the run, so a beat that fails is dropped.
    }
  };
  beat();
  const interval = setInterval(beat, HEARTBEAT_MILLISECONDS);
  return () => clearInterval(interval);
}

/**
 * The name of the branch checked out in `root`, or `null` when none is: on a detached `HEAD`, and in a directory that
 * is in no git repository. A git that cannot be run, or that fails otherwise, is an error.
 *
 * @param {string} root
 * @returns {string | null}
 */
function checkedOutBranch(root) {
  const result = spawnSync('git', ['symbolic-ref', '--quiet', 'HEAD'], { cwd: root, encoding: 'utf-8' });
  if (result.error !== undefined) throw new Error(`git could not be run: ${result.error.message}`);
  if (result.status === 0) {
    const reference = result.stdout.trim();
    return reference.startsWith('refs/heads/') ? reference.slice('refs/heads/'.length) : null;
  }
  // `--quiet` makes a detached HEAD exit 1 and say nothing.
  if (result.status === 1 || /not a git repository/.test(result.stderr)) return null;
  throw new Error(`git could not be run: ${result.stderr.trim()}`);
}

/** The functions of `node:fs` that `writeWhole` calls. */
const WRITE_FILES = { openSync, writeFileSync, closeSync, renameSync, rmSync };

/** The functions of `node:fs` that `followedFile` calls. */
const FOLLOWED_FILES = { openSync, writeSync, ftruncateSync, closeSync, rmSync };

/**
 * Throws, naming the path, unless `.orchestrator` and `.orchestrator/<own>` are each a directory or missing,
 * and `.orchestrator/.gitignore` a regular file or missing. None of them may be a symbolic link, since the command
 * makes none there. The paths are taken in that order, so that each is examined only below a directory.
 *
 * @param {string} root
 * @param {string} own the run's own directory's name
 */
function checkOrchestratorPaths(root, own) {
  for (const [path, kind] of [
    [ORCHESTRATOR_DIRECTORY, 'directory'],
    [join(ORCHESTRATOR_DIRECTORY, '.gitignore'), 'file'],
    [join(ORCHESTRATOR_DIRECTORY, own), 'directory'],
  ]) {
    /** @type {import('node:fs').Stats} */ let stats;
    try {
      stats = lstatSync(resolve(root, path));
    } catch (error) {
      if (/** @type {NodeJS.ErrnoException} */ (error).code === 'ENOENT') continue;
      throw new Error(`${path} cannot be examined: ${messageOf(error)}`);
    }
    if (kind === 'directory' ? stats.isDirectory() : stats.isFile()) continue;
    const found = stats.isSymbolicLink()
      ? 'a symbolic link'
      : stats.isDirectory()
        ? 'a directory'
        : stats.isFile()
          ? 'a file'
          : 'neither a file nor a directory';
    throw new Error(
      `${path} is ${found}, which is not what the command makes there: a ${kind}. Remove it, and run the command again`,
    );
  }
}

/**
 * Makes the directory of a new run of the unit, after making `.orchestrator` and the run's own directory in it when
 * they are missing and making sure that `.orchestrator/.gitignore` holds `*` alone, and returns its path from the root.
 * `checkOrchestratorPaths` has ruled out a link and an entry of the wrong kind at each. It is named by the instant the
 * run started, and made without `recursive`, so that a second run of one branch in the same second fails rather than
 * mixing with the first.
 *
 * @param {string} root
 * @param {string} directory
 * @param {string | null} variant
 * @returns {string}
 */
function makeRunDirectory(root, directory, variant) {
  const orchestrator = resolve(root, ORCHESTRATOR_DIRECTORY);
  if (!exists(orchestrator)) mkdirSync(orchestrator);
  const ignore = join(orchestrator, '.gitignore');
  if (!isRegularFile(ignore) || readFileSync(ignore, 'utf-8') !== '*\n') writeWhole(ignore, '*\n', WRITE_FILES);
  const own = join(ORCHESTRATOR_DIRECTORY, ownDirectoryName(directory, variant));
  if (!exists(resolve(root, own))) mkdirSync(resolve(root, own));
  const run = join(own, instantOf(Date.now()));
  mkdirSync(resolve(root, run));
  return run;
}

/**
 * Throws, naming both, unless the run's directory at `runDirectory`, from the root, is with every link resolved the
 * directory of that path below the root, with the links of the root's own path resolved alone.
 *
 * @param {string} root
 * @param {string} runDirectory
 */
function checkRunDirectory(root, runDirectory) {
  const meant = join(realpathSync(root), runDirectory);
  /** @type {string} */ let found;
  try {
    found = realpathSync(meant);
  } catch (error) {
    found = `nothing that can be resolved (${messageOf(error)})`;
  }
  if (found === meant) return;
  throw new Error(
    `found ${found} where the run's directory, ${meant}, should be. The run is stopped, and writes nothing more`,
  );
}

/**
 * Sends `signal` to every process of the process group `group`, when it still has one.
 *
 * @param {number} group
 * @param {NodeJS.Signals} signal
 */
function signalGroup(group, signal) {
  try {
    process.kill(-group, signal);
  } catch (error) {
    if (!(error instanceof Error && 'code' in error && error.code === 'ESRCH')) throw error;
  }
}

/**
 * True while the process group `group` has a process.
 *
 * @param {number} group
 * @returns {boolean}
 */
function groupAlive(group) {
  try {
    process.kill(-group, 0);
    return true;
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ESRCH') return false;
    throw error;
  }
}

/** How long a step that is ended is given to end after `SIGTERM`, before `SIGKILL` ends it. */
const GRACE_MILLISECONDS = 10_000;
/** How long a step that has exited is given to close its standard error, which a process it left may hold open. */
const ERROR_DRAIN_MILLISECONDS = 500;

/**
 * The process group of a step that runs, and the function that ends it: `SIGTERM` to the group, and `SIGKILL` when
 * the group still has a process after the grace. The step settles once the group is gone.
 *
 * @typedef {{ group: number, end: () => void }} Running
 */

/**
 * Splits a stream that arrives in chunks into its lines. `add` gives `line` each line that is complete with `chunk`,
 * without its line break, and keeps the rest. `end` returns that rest and drops it, which is empty when the last
 * chunk ended in a line break.
 *
 * @param {(text: string) => void} line
 * @returns {{ add: (chunk: string) => void, end: () => string }}
 */
export function lineSplitter(line) {
  let partial = '';
  return {
    add(chunk) {
      const lines = (partial + chunk).split('\n');
      partial = /** @type {string} */ (lines.pop());
      for (const complete of lines) line(complete);
    },
    end() {
      const rest = partial;
      partial = '';
      return rest;
    },
  };
}

/**
 * Writes what arrives on `stream`, the standard error of a step, by `write`, which writes to that of the command,
 * returns false when that has fallen behind, and calls `written` once it has taken those bytes and everything before
 * them. The bytes are written as they arrive, or with `wholeLines` each line in one write as soon as it is complete,
 * so that no line of one step of a group is cut by a line of another, and what is left after the last line break as it
 * is. While the command's standard error is behind, the stream is not read, so that the step waits to print as it
 * would on that standard error itself, and its time limit runs on.
 *
 * Gives the function for when the step has exited, which settles once the stream has closed and what was written has
 * been taken, since the command ends by `process.exit`, which drops what is still queued. A process the step left
 * behind can hold the stream open, which does not hold the step: after `ERROR_DRAIN_MILLISECONDS` in which the stream
 * was not held back, it is no longer waited for, what had arrived is written, and the stream is still relayed while
 * the command runs, without keeping it running.
 *
 * @param {import('node:stream').Readable} stream
 * @param {(bytes: Buffer, written?: () => void) => boolean} write
 * @param {boolean} wholeLines
 * @returns {() => Promise<void>}
 */
export function relayStandardError(stream, write, wholeLines) {
  let behind = false;
  // Whether the stream was held back since the bounded time began, so that more may wait in it than has arrived.
  let heldBack = false;
  const send = (/** @type {Buffer} */ bytes) => {
    if (!write(bytes)) behind = true;
  };
  // `latin1` makes a character of each byte and back, so the split into lines changes none.
  const writeText = (/** @type {string} */ text) => send(Buffer.from(text, 'latin1'));
  const holdBack = () => {
    heldBack = true;
    stream.pause();
    write(Buffer.alloc(0), () => {
      behind = false;
      stream.resume();
    });
  };
  const lines = lineSplitter((text) => writeText(`${text}\n`));
  const writeRest = () => {
    const rest = lines.end();
    if (rest !== '') writeText(rest);
  };
  stream.on('data', (chunk) => {
    if (wholeLines) lines.add(chunk.toString('latin1'));
    else send(chunk);
    if (behind) holdBack();
  });
  stream.on('end', writeRest);
  const closed = new Promise((settle) => stream.on('close', settle));
  return () =>
    new Promise((settle) => {
      const taken = () => write(Buffer.alloc(0), () => settle());
      /** @type {NodeJS.Timeout} */ let drain;
      const giveUp = () => {
        if (heldBack || behind) {
          waitForClose();
          return;
        }
        writeRest();
        // The pipe of a child process is a socket.
        /** @type {import('node:net').Socket} */ (stream).unref();
        taken();
      };
      const waitForClose = () => {
        heldBack = behind;
        drain = setTimeout(giveUp, ERROR_DRAIN_MILLISECONDS);
      };
      waitForClose();
      closed.then(() => {
        clearTimeout(drain);
        taken();
      });
    });
}

/**
 * Runs `args` with this Node.js from `root` in a process group of its own, and gives how it ended, what it printed on
 * standard output, how long it ran until it exited and whether that reached `timeoutMinutes`. When it does, the step
 * is ended as `Running` says. `grouped` is given the group and the function that ends it when it starts, and
 * `undefined` when the promise settles. `line` is given each line of standard
 * output as it arrives, without its line break, and what is left after the last line break when the output closes,
 * all before the promise settles. Its standard error is a pipe, never the terminal of the command, which
 * `relayStandardError` writes to that of the command, with `wholeLines` a line at a time.
 *
 * @param {string} root
 * @param {string[]} args
 * @param {number | undefined} timeoutMinutes
 * @param {boolean} wholeLines
 * @param {(running: Running | undefined) => void} grouped
 * @param {(text: string) => void} line
 * @returns {Promise<{
 *   status: number | null,
 *   signal: string | null,
 *   stdout: string,
 *   milliseconds: number,
 *   timedOut: boolean,
 * }>}
 */
function runGrouped(root, args, timeoutMinutes, wholeLines, grouped, line) {
  return new Promise((settle, reject) => {
    const began = performance.now();
    let milliseconds = 0;
    let stdout = '';
    const output = lineSplitter(line);
    let timedOut = false;
    let ending = false;
    let graceOver = false;
    let settled = false;
    /** @type {{ status: number | null, signal: string | null } | undefined} */ let closed;
    /** @type {NodeJS.Timeout | undefined} */ let limit;
    /** @type {NodeJS.Timeout | undefined} */ let grace;
    // A group of its own, so that the command can end the harness with it, which `agentrite run` does not pass a
    // signal on to.
    const child = spawn(process.execPath, args, { cwd: root, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
    const group = /** @type {number} */ (child.pid);
    const settleWhenDone = () => {
      if (closed === undefined) return;
      // The output can close while a process of the group that does not hold it is left, which the grace still ends.
      if (ending && !graceOver && groupAlive(group)) return;
      settled = true;
      clearTimeout(limit);
      clearTimeout(grace);
      grouped(undefined);
      settle({ ...closed, stdout, milliseconds, timedOut });
    };
    const end = () => {
      if (ending || settled) return;
      ending = true;
      signalGroup(group, 'SIGTERM');
      grace = setTimeout(() => {
        graceOver = true;
        if (groupAlive(group)) signalGroup(group, 'SIGKILL');
        settleWhenDone();
      }, GRACE_MILLISECONDS);
    };
    grouped({ group, end });
    if (timeoutMinutes !== undefined) {
      limit = setTimeout(() => {
        timedOut = true;
        end();
      }, timeoutMinutes * 60_000);
    }
    const errorsRelayed = relayStandardError(
      child.stderr,
      (bytes, written) => process.stderr.write(bytes, written),
      wholeLines,
    );
    child.stdout.setEncoding('utf-8');
    child.stdout.on('data', (chunk) => {
      stdout += chunk;
      output.add(chunk);
    });
    child.stdout.on('end', () => {
      const rest = output.end();
      if (rest !== '') line(rest);
    });
    child.on('error', (error) => {
      clearTimeout(limit);
      clearTimeout(grace);
      grouped(undefined);
      reject(error);
    });
    const exited = new Promise((resolve) => {
      child.on('exit', (status, signal) => {
        milliseconds = performance.now() - began;
        // The step's time ends here, though a process it left may hold its output open longer. A grace already
        // started is kept, so that a harness that ignores SIGTERM is still ended.
        clearTimeout(limit);
        resolve({ status, signal });
      });
    });
    const outputClosed = new Promise((resolve) => child.stdout.on('close', resolve));
    // Not the `close` of the child, which waits for standard error too, however long a process holds it.
    Promise.all([exited, outputClosed]).then(async ([how]) => {
      await errorsRelayed();
      closed = how;
      settleWhenDone();
    });
  });
}

/**
 * The text of the file at `path` below the home directory, or `undefined` when it cannot be read.
 *
 * @param {string} path
 * @returns {string | undefined}
 */
function readHome(path) {
  try {
    return readFileSync(join(homedir(), path), 'utf-8');
  } catch {
    return undefined;
  }
}

/**
 * Runs one step as `agentrite run` of this file, headless, in a process group of its own, with the step's prompt and
 * the request of its outcome, for the rerun of a resume with the human's `words` between them, for a step of the round
 * a resume opens the `words` when given, or for an ask again
 * the request of an ask again alone, with the fault of the block of a step whose block was not of the form, and
 * gives how its harness ended, its final response, its session, whether it
 * ran past its time limit, the tool calls its harness refused for lack of permission and the errors it reported that
 * ended the step. The harness's standard
 * error is a pipe whose bytes are written to that of the command as they arrive, for a step of a group a line at a
 * time, and its standard output is read.
 * `grouped` is given the step's `Running` when it starts, and `undefined` when it has ended. `follow` is given what
 * the harness makes known of the step in each line it prints, as it arrives.
 *
 * @param {string} root
 * @param {string} directory
 * @param {boolean} skipPermissions
 * @param {string | undefined} words
 * @param {import('./agentrite-orchestrate.mjs').Planned} planned
 * @param {(running: Running | undefined) => void} grouped
 * @param {(items: import('./agentrite-headless.mjs').Followed[]) => void} follow
 * @returns {Promise<import('./agentrite-orchestrate.mjs').Result>}
 */
async function runStep(root, directory, skipPermissions, words, planned, grouped, follow) {
  const { step, round, session, asked, rerun, opens, merged } = planned;
  const { headless } = harnessNamed(step.harness);
  const start = headless.arguments(session);
  const own = step.prompt === undefined ? [] : [step.prompt];
  const merging = [
    ...(planned.grouped ? [GROUP_REQUEST] : []),
    ...(merged ? [MERGED_REVIEW_REQUEST] : []),
    ...(step.role === REVIEW_MERGER ? [MERGER_FINDINGS_REQUEST] : []),
  ];
  // A step of the round a resume opens is told no sentence of a resume, which says the run stopped at it.
  const resumed = rerun ? [resumeWords(words)] : opens && words !== undefined ? [words] : [];
  const given = [...own, ...merging, ...resumed, outcomeRequest(round)].join('\n\n');
  // An ask again continues the session of a step that was given its prompt already, and asks for its outcome alone,
  // with the fault of its block where it was not of the form.
  const prompt = asked ? askAgainRequest(round, planned.fault) : given;
  const args = [
    fileURLToPath(import.meta.url),
    'run',
    step.role,
    step.harness,
    directory,
    // Written onto their options, so that a value that opens with a dash is not taken for an option.
    `--model=${step.model}`,
    ...(step.effort === undefined ? [] : [`--effort=${step.effort}`]),
    '--headless',
    `--prompt=${prompt}`,
    ...(skipPermissions ? ['--skip-permissions'] : []),
    '--',
    ...start.args,
  ];
  const followLine = headless.follower(session, readHome);
  const line = (/** @type {string} */ text) => follow(followLine(text));
  const { stdout, ...ended } = await runGrouped(root, args, step.timeoutMinutes, planned.grouped, grouped, line);
  const read = headless.read(stdout);
  return {
    ...ended,
    response: read.response,
    session: read.session ?? start.session,
    refused: headless.refused(stdout),
    errors: headless.errors(stdout),
  };
}

/**
 * The result of the step `planned` with its session `null` when the session is not of the form of a session, which
 * is then said on standard error. So it is neither kept among the run's sessions nor passed to a later step, and an
 * earlier session of its role, harness and model is put aside with it: the next step of its role on its harness and
 * model starts a session of its own.
 *
 * @param {import('./agentrite-orchestrate.mjs').Planned} planned
 * @param {import('./agentrite-orchestrate.mjs').Result} result
 * @returns {import('./agentrite-orchestrate.mjs').Result}
 */
function withSessionOfForm(planned, result) {
  if (result.session === undefined || isSession(result.session)) return result;
  const { role, harness, model } = planned.step;
  process.stderr.write(
    `agentrite: the harness ${harness} gave step ${planned.number} a session that is not of the form of a session, ` +
      `${SESSION_WORDS}. It is not kept, and the next step of the role ${role} on ${harness} and the model ${model} ` +
      'starts a session of its own\n',
  );
  return { ...result, session: null };
}

/**
 * Passes `SIGINT`, `SIGTERM` and `SIGHUP` on to the process group of every step that runs, which a step in a group of
 * its own no longer gets from the terminal, and then ends the command by the same signal, as it ended before steps
 * had a group of their own. With its listener gone, the signal sent to the command itself takes its default action.
 *
 * @param {() => number[]} running the groups of the steps that run, none between steps
 * @param {(signal: NodeJS.Signals) => void} ended called before the signal is passed on
 */
function passSignalsOn(running, ended) {
  for (const signal of /** @type {const} */ (['SIGINT', 'SIGTERM', 'SIGHUP'])) {
    process.once(signal, () => {
      ended(signal);
      for (const group of running()) signalGroup(group, signal);
      process.kill(process.pid, signal);
    });
  }
}

/**
 * What a run or a resume runs, once every refusal of it has been ruled out: the unit, the branch checked out, the
 * definition with its path and its text, and for a resume where it starts, the sessions it starts with, the name of
 * the directory of the run it resumes and the line it prints first.
 *
 * @typedef {{
 *   directory: string,
 *   branch: string | null,
 *   path: string,
 *   text: string,
 *   definition: import('./agentrite-definition.mjs').Definition,
 *   rounds: import('./agentrite-orchestrate.mjs').Rounds,
 *   overrides: import('./agentrite-definition.mjs').Overrides,
 *   from: import('./agentrite-orchestrate.mjs').Position | undefined,
 *   sessions: { role: string, harness: string, model?: string, session: string }[],
 *   resumes: string | null,
 *   opening: string | undefined,
 * }} Prepared What a run is started with: a new one, or the resume of one that stopped for the human or, with
 *   `--stale`, of a stale one
 */

/**
 * Prepares a run of the definition on an approved unit from its first item, refusing what a run refuses.
 *
 * @param {string} root
 * @param {ReturnType<typeof parseOrchestrateArgs>} parsed
 * @returns {Prepared}
 */
function prepareRun(root, { unit, definition: given, rounds, overrides }) {
  const settings = readSettings(root);
  const { path, text, definition } = readDefinition(root, given, settings);
  const directory = resolveUnit(unit, changeDirectories(root));
  // The branch is read once, before anything is written: the run's own directory holds the variant in its name and
  // `state.json` the branch, and neither follows a branch checked out later.
  const branch = checkedOutBranch(root);
  checkOrchestratorPaths(root, ownDirectoryName(directory, variantOf(branch)));
  checkApproved(root, directory);
  checkRounds(definition, path, rounds, {});
  const run = definitionToRun(definition, path, overrides, definitionNames(root, settings));
  return {
    directory,
    branch,
    path,
    text,
    definition: run,
    rounds,
    overrides,
    from: undefined,
    sessions: [],
    resumes: null,
    opening: undefined,
  };
}

/**
 * Throws for the first name of `given`, the round limits of `--rounds`, that no repeat of the definition at `path`
 * holds, naming it and the names of the repeats, and for the first count that is not greater than the current limit of
 * its repeat, `current` for the names it holds and else its `times`.
 *
 * @param {import('./agentrite-definition.mjs').Definition} definition
 * @param {string} path
 * @param {import('./agentrite-orchestrate.mjs').Rounds} given
 * @param {import('./agentrite-orchestrate.mjs').Rounds} current
 */
function checkRounds(definition, path, given, current) {
  const repeats = definition.steps.flatMap((item) => ('repeat' in item ? [item.repeat] : []));
  const names = repeats.flatMap(({ name }) => (name === undefined ? [] : [name]));
  for (const [name, count] of Object.entries(given)) {
    const repeat = repeats.find((candidate) => candidate.name === name);
    if (repeat === undefined) {
      const held = names.length === 0 ? 'holds no repeat with a name' : `holds the repeats ${names.join(', ')}`;
      throw new Error(`--rounds names the repeat ${name}, and the definition ${path} ${held}`);
    }
    const limit = roundLimit(repeat, current);
    if (count <= limit) {
      const gives = `--rounds gives the repeat ${name} ${count} rounds`;
      throw new Error(`${gives}, and its limit is ${limit}. It must be greater`);
    }
  }
}

/**
 * Throws for the first override of `--role` whose step or harness the run cannot take: a name no step holds, or a
 * harness the project does not name. Else gives the definition the run runs, as `overriddenOrRefused` does.
 *
 * @param {import('./agentrite-definition.mjs').Definition} definition
 * @param {string} path
 * @param {import('./agentrite-definition.mjs').Overrides} overrides
 * @param {import('./agentrite-definition.mjs').Names} names
 * @returns {import('./agentrite-definition.mjs').Definition}
 */
function definitionToRun(definition, path, overrides, names) {
  const steps = stepNamesOf(definition);
  const harnesses = /** @type {string[]} */ (names.harnesses);
  for (const [name, { harness }] of Object.entries(overrides)) {
    if (!steps.includes(name)) {
      const held = steps.length === 0 ? 'holds no step with a name' : `holds the steps ${inWords(steps)} by name`;
      throw new Error(
        `--role names the step ${name}, and the definition ${path} ${held}. ` +
          '--role takes the name of a step, which the step holds as name',
      );
    }
    if (!harnesses.includes(harness)) {
      throw new Error(
        `--role gives the step ${name} the harness ${harness}, which harnesses in ${SETTINGS_FILE} does not name. ` +
          `The project has ${inWords(harnesses)}`,
      );
    }
  }
  return overriddenOrRefused(definition, path, overrides, names);
}

/**
 * The definition with the overrides, which is the definition itself when there are none, since it was judged as it
 * was read. Throws, naming the `--role` that brought the fault, when the definition with the overrides is one the
 * command refuses. The overrides are judged together, since one may undo what another alone would bring. Of the rules
 * of a definition, only that of a shared session can be broken by a harness and a model that are each taken, and only
 * an override that changes one of the two can have broken it.
 *
 * @param {import('./agentrite-definition.mjs').Definition} definition
 * @param {string} path
 * @param {import('./agentrite-definition.mjs').Overrides} overrides
 * @param {import('./agentrite-definition.mjs').Names} names
 * @returns {import('./agentrite-definition.mjs').Definition}
 */
function overriddenOrRefused(definition, path, overrides, names) {
  if (Object.keys(overrides).length === 0) return definition;
  try {
    return parseDefinition(JSON.stringify(overriddenDefinition(definition, overrides)), { path, ...names });
  } catch (error) {
    const fault = /** @type {Error} */ (error).cause;
    if (!(fault instanceof SharedSessionFault)) throw error;
    const colliding = stepsOf(definition).filter(({ name }) => name !== undefined && fault.names.includes(name));
    const changes = (/** @type {[string, import('./agentrite-definition.mjs').Override]} */ [given, override]) =>
      colliding.some(
        (step) => step.name === given && (step.harness !== override.harness || step.model !== override.model),
      );
    const [name, { harness, model, effort }] = /** @type {[string, import('./agentrite-definition.mjs').Override]} */ (
      Object.entries(overrides).findLast(changes)
    );
    const value = `${name}=${harness}/${model}${effort === null ? '' : `,${effort}`}`;
    throw new Error(`--role ${value} makes the definition one the command refuses: ${messageOf(error)}`);
  }
}

const OVERRIDES_WITH_RESUME =
  '--role is not taken with --resume, since a resume runs the steps as the run it resumes ran them';

const DEFINITION_WITH_RESUME =
  '--definition is not taken with --resume, since a resume runs the definition of the run it resumes';

/**
 * The name of the directory of the latest run of the unit and variant. Throws, naming both, when there is none.
 *
 * @param {string} root
 * @param {import('./agentrite-runs.mjs').RunIdentity} identity
 * @returns {string}
 */
function latestRunName(root, { unit, variant }) {
  // A run is named by its instant, so the latest name is the largest.
  const latest = runDirectoryNames(root, ownDirectoryName(unit, variant)).sort().at(-1);
  if (latest !== undefined) return latest;
  const which = variant === null ? 'without a variant' : `on the variant ${variant}`;
  throw new Error(`the unit ${unit} has no run ${which}`);
}

/**
 * Throws unless the run at `run` ran on the branch checked out, naming both.
 *
 * @param {string} run
 * @param {string | null} ran
 * @param {string | null} checked
 */
function checkRunBranch(run, ran, checked) {
  if (ran !== null && ran === checked) return;
  const was = ran === null ? 'holds no branch' : `ran on the branch ${ran}`;
  const now = checked === null ? 'no branch is checked out' : `the branch checked out is ${checked}`;
  throw new Error(`the latest run, ${run}/, ${was}, and ${now}. A resume runs on the branch of the run it resumes`);
}

/** The form of a commit that is passed to git from a `state.json`, which keeps an option out of its arguments. */
const COMMIT_FORM = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/;

/**
 * Whether a file outside the unit's directory differs between the commit a group started on and `HEAD`, which is also
 * so when that commit cannot be read: a commit that is missing, not of the form of one, or not found, and a project
 * that is no git repository.
 *
 * @param {string} root
 * @param {string} directory the unit's directory name in `changes/`
 * @param {string | null} commit
 * @returns {boolean}
 */
function codeChangedSince(root, directory, commit) {
  if (commit === null || !COMMIT_FORM.test(commit)) return true;
  try {
    const prefix = repositoryPrefix(root);
    if (prefix === null) return true;
    const changed = gitOutput(root, [
      'diff-tree',
      '-r',
      '-z',
      '--name-only',
      '--no-commit-id',
      '--no-renames',
      '--no-relative',
      '--ignore-submodules=none',
      '--no-ext-diff',
      '--no-textconv',
      commit,
      'HEAD',
    ]);
    return filesOutside(changed, prefix, directory).length > 0;
  } catch {
    return true;
  }
}

/**
 * The steps of the group at the item `item` of the definition, and for a repeat at its item `index`, or `undefined`
 * when no group is there.
 *
 * @param {import('./agentrite-definition.mjs').Definition} definition
 * @param {number} item
 * @param {number | null} index
 * @returns {import('./agentrite-definition.mjs').Step[] | undefined}
 */
function groupStepsAt(definition, item, index) {
  const entry = definition.steps[item];
  const member = 'repeat' in entry ? entry.repeat.steps[index ?? 0] : entry;
  return 'parallel' in member ? member.parallel.steps : undefined;
}

/**
 * The steps of a group that a resume of it reruns, those it does not keep, each with its number, for the opening line.
 *
 * @param {import('./agentrite-definition.mjs').Step[]} steps
 * @param {import('./agentrite-orchestrate.mjs').GroupResume} resume
 * @param {{ at: number, of: number } | null} round
 * @returns {Pick<import('./agentrite-orchestrate.mjs').Planned, 'number' | 'round' | 'step'>[]}
 */
function groupReruns(steps, resume, round) {
  return steps.flatMap((step, place) =>
    resume.kept.has(place) ? [] : [{ number: resume.numbers[place], round: round ?? undefined, step }],
  );
}

/**
 * What a resume of a run that stopped at a step of a group reruns, or `undefined` when the run did not stop at one: the
 * group's resume, which steps it keeps and the numbers of all, and the steps it reruns, for the opening line.
 *
 * @param {string} root
 * @param {string} directory
 * @param {import('./agentrite-runs.mjs').RunState} state
 * @param {import('./agentrite-definition.mjs').Definition} definition
 * @returns {{
 *   resume: import('./agentrite-orchestrate.mjs').GroupResume,
 *   reruns: Pick<import('./agentrite-orchestrate.mjs').Planned, 'number' | 'round' | 'step'>[],
 * } | undefined}
 */
function groupResumeOf(root, directory, state, definition) {
  const { at, group } = state;
  if (at === null || at.place === undefined || at.place === null || group === undefined || group === null) {
    return undefined;
  }
  if (group.item !== at.item || group.index !== at.index || group.round?.at !== at.round?.at) return undefined;
  const resume = groupResume(group.steps, codeChangedSince(root, directory, group.commit));
  const steps = groupStepsAt(definition, group.item, group.index);
  if (steps === undefined) return undefined;
  return { resume, reruns: groupReruns(steps, resume, at.round) };
}

/**
 * What `groupResumeOf` gives, for a stale run that was at a step of a group, or `undefined` when it was at none. Such a
 * run keeps no outcome, so every step of the group is rerun.
 *
 * @param {import('./agentrite-runs.mjs').RunState} state
 * @param {import('./agentrite-definition.mjs').Definition} definition
 * @returns {ReturnType<typeof groupResumeOf>}
 */
function staleGroupResumeOf(state, definition) {
  const at = /** @type {NonNullable<import('./agentrite-runs.mjs').RunState['at']>} */ (state.at);
  if (at.place === undefined || at.place === null) return undefined;
  const steps = groupStepsAt(definition, at.item, at.index);
  if (steps === undefined) return undefined;
  const resume = { numbers: staleGroupNumbers(state, steps), kept: new Map() };
  return { resume, reruns: groupReruns(steps, resume, at.round) };
}

/**
 * The round `round` of the item `item` with the limit the resume runs the repeat under, which `rounds` holds in the
 * place of the `of` the stopped run wrote, or `round` for a step outside a repeat.
 *
 * @param {import('./agentrite-definition.mjs').Definition} definition
 * @param {number} item
 * @param {{ at: number, of: number } | null | undefined} round
 * @param {import('./agentrite-orchestrate.mjs').Rounds} rounds
 * @returns {{ at: number, of: number } | undefined}
 */
function limitedRound(definition, item, round, rounds) {
  const entry = definition.steps[item];
  if (round === undefined || round === null || !('repeat' in entry)) return round ?? undefined;
  return { at: round.at, of: roundLimit(entry.repeat, rounds) };
}

/**
 * What a resume of a run that stopped because its repeat ran out starts with when `--rounds` raised that repeat: the
 * position of the round after the one the run stopped in, and the steps of its first item for the opening line. It is
 * `undefined` for any other resume.
 *
 * @param {import('./agentrite-definition.mjs').Definition} definition
 * @param {import('./agentrite-runs.mjs').RunState} state
 * @param {import('./agentrite-orchestrate.mjs').GroupResume | undefined} group
 * @param {import('./agentrite-orchestrate.mjs').Rounds} raised what `--rounds` gave
 * @param {import('./agentrite-orchestrate.mjs').Rounds} rounds the limits the resume runs under
 * @returns {{
 *   from: import('./agentrite-orchestrate.mjs').Position,
 *   starts: Pick<import('./agentrite-orchestrate.mjs').Planned, 'number' | 'round' | 'step'>[],
 * } | undefined}
 */
function openedRound(definition, state, group, raised, rounds) {
  const { at } = state;
  if (at === null || state.ended?.ranOut !== true) return undefined;
  const entry = definition.steps[at.item];
  if (!('repeat' in entry) || entry.repeat.name === undefined || !Object.hasOwn(raised, entry.repeat.name)) {
    return undefined;
  }
  const from = nextRoundPosition(at, state.sessions, group, rounds[entry.repeat.name]);
  const first = entry.repeat.steps[0];
  const steps = 'parallel' in first ? first.parallel.steps : [first];
  return { from, starts: steps.map((step, place) => ({ number: from.number + place, round: from.round, step })) };
}

/**
 * Prepares the resume of the latest run of the unit on the variant of the branch checked out, which must have
 * stopped for the human, or with `--stale` be stale, refusing what a resume refuses, and writing nothing. The resume
 * runs that run's definition from the step that stopped it, or that it was at, with its sessions.
 *
 * @param {string} root
 * @param {ReturnType<typeof parseOrchestrateArgs>} parsed
 * @returns {Prepared}
 */
function prepareResume(root, { unit, definition: given, rounds: raised, overrides: newOverrides, stale }) {
  const settings = readSettings(root);
  if (settings.orchestrator === false) throw new Error(OPTED_OUT);
  if (given !== undefined) throw new Error(DEFINITION_WITH_RESUME);
  if (Object.keys(newOverrides).length > 0) throw new Error(OVERRIDES_WITH_RESUME);
  const directory = resolveUnit(unit, changeDirectories(root));
  checkResumable(root, directory);
  const branch = checkedOutBranch(root);
  const identity = { unit: directory, variant: variantOf(branch) };
  const own = ownDirectoryName(identity.unit, identity.variant);
  checkOrchestratorPaths(root, own);
  const name = latestRunName(root, identity);
  const run = join(ORCHESTRATOR_DIRECTORY, own, name);
  // Each file is read once, and what is parsed and run is the bytes the record vouched for.
  const read = {
    state: readRunBytes(root, join(run, 'state.json')),
    definition: readRunBytes(root, join(run, 'definition.json')),
  };
  const unvouched = judgeRecord(readRecord(root, run), read.definition, read.state);
  if (unvouched !== undefined) {
    throw new Error(
      `the latest run, ${run}/, ${unvouched}. A resume takes a run made where it is resumed whose files are as that ` +
        `run left them. npx agentrite orchestrate ${directory.split('-')[0]} starts a new run`,
    );
  }
  const texts = { state: read.state.toString('utf-8'), definition: read.definition.toString('utf-8') };
  const parsed = parseRun(identity, name, texts, definitionNames(root, settings));
  const { state, definition, rounds: kept, overrides, step } = parsed;
  const malformed = state.sessions.find(({ session }) => !isSession(session));
  if (malformed !== undefined) {
    throw new Error(
      `${run}/state.json holds a session of the role ${malformed.role} on the harness ${malformed.harness} that is ` +
        `not of the form of a session: ${SESSION_WORDS}. npx agentrite orchestrate ${directory.split('-')[0]} ` +
        'starts a new run',
    );
  }
  if (state.ended !== null && (state.at === null || step === null)) {
    throw new Error(`${run}/state.json: at is null. It must hold the step the run was at, in a run that ended`);
  }
  const listed = runFrom(identity, name, { ...texts, heartbeat: readRunHeartbeat(root, run) });
  const runState = runStateOf(listed, Date.now());
  const refusal = resumeRefusal({ ...listed, state: runState }, state, stale);
  if (refusal !== undefined) throw new Error(refusal);
  checkRunBranch(run, state.branch ?? null, branch);
  checkRounds(definition, state.definition, raised, kept);
  const rounds = { ...kept, ...raised };
  const resumedGroup = stale
    ? staleGroupResumeOf(state, definition)
    : groupResumeOf(root, directory, state, definition);
  const text = texts.definition;
  const prepared = { directory, branch, path: state.definition, text, definition, rounds, overrides };
  const opened = openedRound(definition, state, resumedGroup?.resume, raised, rounds);
  if (opened !== undefined) {
    const { from, starts } = opened;
    return { ...prepared, from, sessions: state.sessions, resumes: name, opening: openingLine(run, starts) };
  }
  if (resumedGroup !== undefined) {
    const reruns = resumedGroup.reruns.map((rerun) => ({
      ...rerun,
      round: limitedRound(definition, state.at.item, rerun.round, rounds),
    }));
    return {
      ...prepared,
      from: resumePosition({ ...state.at, asked: false }, state.sessions, resumedGroup.resume),
      sessions: state.sessions,
      resumes: name,
      opening: openingLine(run, reruns),
    };
  }
  const names = readdirSync(resolve(root, run));
  const asked = isAskAgain(definition, kept, state.at, step.role, names);
  const from = resumePosition({ ...state.at, asked }, state.sessions);
  const round = limitedRound(definition, state.at.item, from.round, rounds);
  return {
    ...prepared,
    from,
    sessions: state.sessions,
    resumes: name,
    opening: openingLine(run, { number: from.number, round, step }),
  };
}

/**
 * Runs the definition on an approved unit, one step at a time, or with `--resume` resumes the latest run of the unit
 * that stopped for the human, or with `--stale` that is stale, keeping the run in its directory under
 * `.orchestrator/`, prints a line before and after each step and what the human needs at the end, and returns the exit
 * status. With `follow`, the messages and tool calls of each step are printed between its two lines as it runs and its
 * own lines and the end report stand in frames. With or without it the messages and tool calls are added to the step's
 * followed file. Nothing is written before every refusal has been ruled out, and nothing outside `.orchestrator/`. The
 * run's directory holds a `heartbeat` while the run lasts, and every file of it but the followed files, which are
 * added to, is written whole.
 *
 * @param {string} root
 * @param {ReturnType<typeof parseOrchestrateArgs>} parsed
 * @returns {Promise<number>}
 */
async function orchestrateCommand(root, parsed) {
  try {
    const prepared = parsed.resume ? prepareResume(root, parsed) : prepareRun(root, parsed);
    // Every step a stale resume starts with is a rerun, which is given these words.
    const prompt = parsed.stale ? (parsed.prompt ?? STALE_RESUMED) : parsed.prompt;
    return await runPrepared(root, prepared, { ...parsed, prompt });
  } catch (error) {
    // A message may name a path or hold a value that an agent wrote.
    throw new Error(visibleText(messageOf(error)));
  }
}

/**
 * The uncommitted change of one path that `git status` lists, as the tree check compares it: for the unit's record,
 * the lines of its diff against `HEAD` without the header and the line numbers, so that an entry `log` added to the
 * commit and the working tree leaves an earlier hand edit as it was, and for any other path the blob of its file, or
 * the kind of what is there when that is no regular file, which git is not asked to read, with whether the working
 * tree's file is executable for its owner, as git reads the mode. The status columns are left out, since the staging
 * of an edit that was there changes the index and not the working tree.
 *
 * @param {string} root
 * @param {string} path
 * @param {string} recordPath
 * @returns {string}
 */
function changeOfPath(root, path, recordPath) {
  if (path === recordPath) {
    const diff = gitOutput(root, ['diff', '--no-ext-diff', '--no-textconv', '--unified=0', 'HEAD', '--', path]);
    const lines = diff.split('\n');
    return lines
      .slice(lines.findIndex((line) => line.startsWith('@@')) + 1)
      .filter((line) => !line.startsWith('@@'))
      .join('\n');
  }
  let kind;
  try {
    kind = lstatSync(resolve(root, path));
  } catch {
    return 'deleted';
  }
  if (kind.isSymbolicLink()) return `symbolic link ${readlinkSync(resolve(root, path))}`;
  if (!kind.isFile()) return 'not a file';
  const blob = gitOutput(root, ['hash-object', '--no-filters', '--', path]).trim();
  return `${blob} ${(kind.mode & 0o100) === 0 ? 'plain' : 'executable'}`;
}

/**
 * What the tree check reads of the project when a group starts and when it has ended: the commit `HEAD` names and the
 * uncommitted change of every path that git does not ignore. A project that is no git repository, or has no commit,
 * has none, and nothing is compared.
 *
 * @param {string} root
 * @param {string} recordPath the unit's record.md, from the root
 * @returns {import('./agentrite-tree-check.mjs').Snapshot | null}
 */
function treeSnapshot(root, recordPath) {
  /** @type {string} */ let head;
  try {
    head = gitOutput(root, ['rev-parse', '--verify', 'HEAD']).trim();
  } catch {
    return null;
  }
  const listed = gitOutput(root, ['status', '--porcelain=v1', '-z', '--untracked-files=all', '--no-renames']);
  /** @type {Map<string, string>} */ const changes = new Map();
  for (const entry of listed.split('\0').filter((line) => line !== '')) {
    const path = entry.slice(3);
    changes.set(path, changeOfPath(root, path, recordPath));
  }
  return { head, changes };
}

/**
 * @param {string} root
 * @param {string} since the commit a group started on, as the tree check read it
 * @returns {import('./agentrite-tree-check.mjs').Commit[]} the commits made since, oldest first
 */
function commitsSince(root, since) {
  const listed = gitOutput(root, ['rev-list', '--reverse', '--parents', `${since}..HEAD`]);
  return listed
    .split('\n')
    .filter((line) => line !== '')
    .map((line) => {
      const [hash, ...parents] = line.split(' ');
      const subject = gitOutput(root, ['log', '-1', '--format=%s', hash]).trim();
      const files =
        parents.length > 1
          ? null
          : gitOutput(root, ['diff-tree', '--no-commit-id', '--name-only', '-r', '-z', '--no-renames', hash])
              .split('\0')
              .filter((file) => file !== '');
      return { hash: hash.slice(0, 7), subject, files };
    });
}

/**
 * Runs what was prepared: makes the run's directory, writes its files, prints the opening line of a resume, runs the
 * steps from where the preparation says, and prints the end report.
 *
 * @param {string} root
 * @param {Prepared} prepared
 * @param {{ skipPermissions: boolean, follow: boolean, prompt: string | undefined }} options
 * @returns {Promise<number>}
 */
async function runPrepared(root, prepared, { skipPermissions, follow, prompt: words }) {
  const { directory, branch, path, text, definition, rounds, overrides, from, resumes, opening } = prepared;
  const runDirectory = makeRunDirectory(root, directory, variantOf(branch));
  const records = recordDirectory(process.env, homedir());
  const record = join(records, recordName(realpathSync(resolve(root, runDirectory))));
  const output = (follow ? framedOutput : plainOutput)((text) => process.stdout.write(text));
  const title = ownDirectoryName(directory, variantOf(branch));
  const terminal = process.stdout.isTTY === true;
  // Written past `output`, whose frames follow what was written last. A write to a terminal is synchronous, so a
  // report written just before the command ends is not lost.
  const reportStatus = (
    /** @type {import('./agentrite-terminal.mjs').ProgramState} */ state,
    /** @type {string} */ message,
  ) => {
    if (terminal) process.stdout.write(statusReport(state, title, message));
  };
  // The title is written with every report of `working`, since the harness of a step may set a title of its own.
  const reportWorking = (/** @type {import('./agentrite-orchestrate.mjs').Planned} */ planned) => {
    if (!terminal) return;
    const sequence = titleSequence(terminalTitle(title, planned.step.role));
    process.stdout.write(sequence + statusReport('working', title, startedMessage(planned)));
  };
  // Taken at the exit of the process, so that an error that no `catch` here sees, as one a callback throws, is reported
  // too. Added once, by the first step that starts, since a run that started none reports nothing.
  let stepReported = false;
  const reportOwnError = (/** @type {number} */ status) => {
    if (status !== 0 && status !== 3) reportStatus('error', OWN_ERROR_MESSAGE);
  };
  /** @type {Map<number, Running>} */ const running = new Map();
  // The first check of the run's directory that failed. The heartbeat and the followed lines drop their own
  // failures, so a failure there is kept here, ends the step that runs, and is thrown by the next write.
  /** @type {Error | undefined} */ let failure;
  const checked = () => {
    if (failure !== undefined) throw failure;
    try {
      checkRunDirectory(root, runDirectory);
    } catch (error) {
      failure = /** @type {Error} */ (error);
      // Ended as a step past its time limit is, so that a step that ignores SIGTERM is ended too.
      for (const step of running.values()) step.end();
      throw failure;
    }
  };
  const write = (/** @type {string} */ name, /** @type {string} */ content) => {
    checked();
    writeWhole(resolve(root, runDirectory, name), content, WRITE_FILES);
  };
  const fileOf = (/** @type {import('./agentrite-orchestrate.mjs').Planned} */ planned, /** @type {string} */ kind) =>
    stepFileName(definition, rounds, planned.number, planned.step.role, kind);
  const sessions = prepared.sessions.map((session) => ({ ...session }));
  /** @type {object | null} */ let at = null;
  /** @type {import('./agentrite-orchestrate.mjs').StepEntry[]} */ const steps = [];
  /** @type {import('./agentrite-tree-check.mjs').Warning[]} */ const warnings = [];
  /** @type {string[]} */ const warningFrames = [];
  const recordPath = `changes/${directory}/record.md`;
  /** @type {import('./agentrite-tree-check.mjs').Snapshot | null} */ let groupStart = null;
  /** @type {import('./agentrite-orchestrate.mjs').GroupState | null} */ let group = null;
  // The place of each step of a group that runs, by its number, in the form of `at`.
  /** @type {Map<number, object>} */ const runningAt = new Map();
  // The record holds the digests of the bytes written, taken of what is written and not of a file read back.
  const writeState = (/** @type {object | null} */ ended) => {
    const running = [...runningAt.values()];
    const held = {
      unit: directory,
      definition: path,
      rounds,
      overrides,
      branch,
      resumes,
      at,
      running,
      steps,
      warnings,
      group,
      sessions,
      ended,
    };
    const content = `${JSON.stringify(held, null, 2)}\n`;
    write('state.json', content);
    mkdirSync(records, { recursive: true });
    writeWhole(record, recordText(Buffer.from(text), Buffer.from(content)), WRITE_FILES);
  };

  const stopHeartbeat = startHeartbeat((beat) => write('heartbeat', beat));
  try {
    write('definition.json', text);
    writeState(null);
    passSignalsOn(
      () => [...running.values()].map(({ group }) => group),
      (signal) => reportStatus('clear', signalMessage(signal)),
    );
    /** @type {Map<number, string>} */ const responsePaths = new Map();
    /** @type {Map<number, string>} */ const errorPaths = new Map();
    if (opening !== undefined) output.opening(opening);
    /** @type {import('./agentrite-orchestrate.mjs').Effects} */ const effects = {
      groupStarted() {
        groupStart = treeSnapshot(root, recordPath);
      },
      groupEnded(ran) {
        const end = groupStart === null ? null : treeSnapshot(root, recordPath);
        if (groupStart === null || end === null) return;
        const commits = groupStart.head === null ? [] : commitsSince(root, /** @type {string} */ (groupStart.head));
        const difference = treeDifference(groupStart, end, commits, recordPath);
        if (difference.commits.length + difference.paths.length === 0) return;
        const warning = warningOf(
          ran.map(({ planned }) => planned.number),
          difference,
        );
        const roles = new Map(ran.map(({ planned }) => [planned.number, planned.step.role]));
        const frame = warningFrame(warningText(warning, roles), terminal);
        warnings.push(warning);
        warningFrames.push(frame);
        writeState(null);
        // With `--follow` a blank line separates it from the frame of the next line, as the frames are apart.
        process.stdout.write(follow ? `${frame}\n` : frame);
      },
      started(planned) {
        const { number, item, round, index, place, asked } = planned;
        at = { number, item, round: round ?? null, index: index ?? null, place: place ?? null, asked };
        // Only a step of a group runs beside another, so only it is listed as running.
        if (planned.grouped) runningAt.set(number, at);
        steps.push(stepEntry(planned));
        writeState(null);
        reportWorking(planned);
        if (!stepReported) process.once('exit', reportOwnError);
        stepReported = true;
        output.started(stepLine(planned), planned.grouped);
      },
      run: (planned) => {
        checked();
        const followed = followedFile(resolve(root, runDirectory, fileOf(planned, 'followed.jsonl')), FOLLOWED_FILES);
        const add = (/** @type {string} */ line) => {
          try {
            checked();
          } catch {
            // The failure is kept, and the next write of the run throws it.
            return;
          }
          followed.add(line);
        };
        return runStep(
          root,
          directory,
          skipPermissions,
          words,
          planned,
          (started) => {
            if (started === undefined) running.delete(planned.number);
            else running.set(planned.number, started);
          },
          (items) => {
            const timed = timedItems(items, Date.now);
            output.items(timed, planned.grouped ? planned.number : undefined);
            for (const item of timed) add(followedLine(item, instantOf(item.time)));
          },
        )
          .then((result) => withSessionOfForm(planned, result))
          .finally(() => followed.close());
      },
      ended(entry) {
        const { planned, result, reading } = entry;
        const { role, harness, model } = planned.step;
        const isOfStep = (/** @type {{ role: string, harness: string, model?: string }} */ listed) =>
          listed.role === role && listed.harness === harness && listed.model === model;
        if (result.session === null) {
          const index = sessions.findIndex(isOfStep);
          if (index !== -1) sessions.splice(index, 1);
        } else if (result.session !== undefined) {
          const known = sessions.find(isOfStep);
          if (known === undefined) sessions.push({ role, harness, model, session: result.session });
          else known.session = result.session;
        }
        responsePaths.delete(planned.number);
        errorPaths.delete(planned.number);
        if (result.errors.length > 0) {
          write(fileOf(planned, 'error.txt'), `${result.errors.join('\n')}\n`);
          errorPaths.set(planned.number, join(runDirectory, fileOf(planned, 'error.txt')));
        }
        if (reading.kind === 'outcome') {
          write(fileOf(planned, 'outcome.json'), `${reading.text}\n`);
        } else if (result.response !== undefined) {
          write(fileOf(planned, 'response.md'), result.response);
          responsePaths.set(planned.number, join(runDirectory, fileOf(planned, 'response.md')));
        }
        runningAt.delete(planned.number);
        writeState(null);
        output.ended(stepLine(planned, entry), planned.grouped);
      },
    };
    const { ran, end, unfixed } = await orchestrate(definition, effects, from, rounds);
    if (failure !== undefined) throw failure;
    const status = exitStatus(end);
    stopHeartbeat();
    group = groupState(ran, end, groupStart?.head ?? null);
    writeState({ status, line: endLine(end), error: endError(end), ranOut: end.kind === 'ran-out' });
    reportStatus(endState(end), endLine(end));
    const last = /** @type {number} */ (ran.at(-1)?.planned.number);
    const stopped = end.kind === 'complete' ? last : end.ran.planned.number;
    output.report(
      endReport(ran, end, unfixed, {
        runDirectory,
        unitDirectory: directory,
        ownDirectory: title,
        responsePath: responsePaths.get(last),
        errorPath: errorPaths.get(stopped),
        responsePaths,
        skipPermissions,
      }),
    );
    // Printed again after the report, in the order found, so that the report does not bury them.
    process.stdout.write(warningFrames.join(''));
    return status;
  } finally {
    stopHeartbeat();
  }
}

/**
 * A descriptor of the file at `path`, from the root, of a run, or `undefined` when what stands there is no regular
 * file. A symbolic link at the name is not followed, and a named pipe is not waited for.
 *
 * @param {string} root
 * @param {string} path
 * @returns {number | undefined}
 */
function openRegularRunFile(root, path) {
  const file = resolve(root, path);
  let descriptor;
  try {
    descriptor = openSync(file, READ_FLAGS | constants.O_NONBLOCK);
  } catch (error) {
    // A link and a socket fail to open, with an error that differs by system, so what stands there is asked instead.
    if (lstatSync(file, { throwIfNoEntry: false })?.isFile() === false) return undefined;
    throw error;
  }
  let isRegular = false;
  try {
    isRegular = fstatSync(descriptor).isFile();
  } finally {
    if (!isRegular) closeSync(descriptor);
  }
  return isRegular ? descriptor : undefined;
}

/**
 * The text of the file at `path`, from the root, of a run, read from what was checked to be a regular file, or
 * `undefined` when what stands there is none.
 *
 * @param {string} root
 * @param {string} path
 * @returns {string | undefined}
 */
function regularRunText(root, path) {
  const descriptor = openRegularRunFile(root, path);
  if (descriptor === undefined) return undefined;
  try {
    return readFileSync(descriptor, 'utf-8');
  } finally {
    closeSync(descriptor);
  }
}

/**
 * @param {string} path
 * @param {string} reason
 * @returns {RunFault}
 */
function unreadableRunFile(path, reason) {
  return new RunFault(`${path} cannot be read: ${reason}`);
}

/**
 * The text of a file that a run must have, at `path` from the root. A symbolic link or anything else but a regular
 * file at its name, and a read that throws, are thrown as a `RunFault` naming the file.
 *
 * @param {string} root
 * @param {string} path
 * @returns {string}
 */
function readRunFile(root, path) {
  let text;
  try {
    text = regularRunText(root, path);
  } catch (error) {
    throw unreadableRunFile(path, messageOf(error));
  }
  if (text === undefined) throw unreadableRunFile(path, 'it is no regular file');
  return text;
}

/**
 * Whether a file that a run may lack is there, at `path` from the root: a regular file, and not a symbolic link to one.
 *
 * @param {string} root
 * @param {string} path
 * @returns {boolean}
 */
function isRunFile(root, path) {
  try {
    return lstatSync(resolve(root, path), { throwIfNoEntry: false })?.isFile() ?? false;
  } catch {
    return false;
  }
}

/**
 * The text of a file that a run may lack, or `undefined` when it is not there, or a symbolic link or anything else but
 * a regular file stands at its name. Any other read that throws is thrown as a `RunFault` naming the file.
 *
 * @param {string} root
 * @param {string} path
 * @returns {string | undefined}
 */
function readOptionalRunFile(root, path) {
  try {
    return regularRunText(root, path);
  } catch (error) {
    if (/** @type {NodeJS.ErrnoException} */ (error).code === 'ENOENT') return undefined;
    throw unreadableRunFile(path, messageOf(error));
  }
}

/**
 * The path of the file `name` of the run at `directory`, or `null` when the name is not that of a file directly in it.
 * A name is made with a role, which is any string.
 *
 * @param {string} directory
 * @param {string} name
 * @returns {string | null}
 */
function runFilePath(directory, name) {
  return basename(name) === name ? `${directory}/${name}` : null;
}

/**
 * Whether the run in `directory`, relative to `root`, has a `state.json`. A run without one is left out. Anything at
 * the name, a symbolic link that names nothing among it, and a path that cannot be examined count as one, so that
 * reading it names the fault and the run is not hidden from the listing.
 *
 * @param {string} root
 * @param {string} directory
 * @returns {boolean}
 */
function hasRunState(root, directory) {
  try {
    lstatSync(resolve(root, directory, 'state.json'));
  } catch (error) {
    return /** @type {NodeJS.ErrnoException} */ (error).code !== 'ENOENT';
  }
  return true;
}

/**
 * The names of the directories in `path`.
 *
 * @param {string} path
 * @returns {string[]}
 */
function directoriesOf(path) {
  return readdirSync(path, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
}

/**
 * The names of the directories of the runs in the run's own directory `own` that have a `state.json`, which are none
 * when `.orchestrator/` holds no such directory.
 *
 * @param {string} root
 * @param {string} own
 * @returns {string[]}
 */
function runDirectoryNames(root, own) {
  const path = resolve(root, ORCHESTRATOR_DIRECTORY, own);
  if (!exists(path)) return [];
  return directoriesOf(path).filter(
    (name) => isRunDirectory(name) && hasRunState(root, join(ORCHESTRATOR_DIRECTORY, own, name)),
  );
}

/**
 * The text of the `state.json` and the `definition.json` of the run at `directory`, from the root.
 *
 * @param {string} root
 * @param {string} directory
 * @returns {{ state: string, definition: string }}
 */
function runTexts(root, directory) {
  return {
    state: readRunFile(root, join(directory, 'state.json')),
    definition: readRunFile(root, join(directory, 'definition.json')),
  };
}

/** The flags a resume reads a file of a run with: never through a symbolic link at its name. */
const READ_FLAGS = constants.O_RDONLY | constants.O_NOFOLLOW;

/**
 * The bytes of the file at `path`, from the root, of a run, read once and not through a symbolic link at its name.
 * A read that fails is thrown again naming the file.
 *
 * @param {string} root
 * @param {string} path
 * @returns {Buffer}
 */
function readRunBytes(root, path) {
  try {
    const descriptor = openSync(resolve(root, path), READ_FLAGS);
    try {
      return readFileSync(descriptor);
    } finally {
      closeSync(descriptor);
    }
  } catch (error) {
    throw new Error(`${path} cannot be read: ${messageOf(error)}`, { cause: error });
  }
}

/**
 * The text of the `heartbeat` of the run at `directory`, from the root, for a resume, or `undefined` when it has
 * none. A symbolic link or a directory at its name reads as none.
 *
 * @param {string} root
 * @param {string} directory
 * @returns {string | undefined}
 */
function readRunHeartbeat(root, directory) {
  try {
    return readRunBytes(root, join(directory, 'heartbeat')).toString('utf-8');
  } catch (error) {
    const code = /** @type {NodeJS.ErrnoException} */ (/** @type {Error} */ (error).cause)?.code;
    if (code === 'ENOENT' || code === 'ELOOP' || code === 'EISDIR') return undefined;
    throw error;
  }
}

/**
 * The text of the record of the run at `run`, from the root, or `undefined` when there is none.
 *
 * @param {string} root
 * @param {string} run
 * @returns {string | undefined}
 */
function readRecord(root, run) {
  const path = join(recordDirectory(process.env, homedir()), recordName(realpathSync(resolve(root, run))));
  try {
    return readFileSync(path, 'utf-8');
  } catch (error) {
    if (/** @type {NodeJS.ErrnoException} */ (error).code === 'ENOENT') return undefined;
    throw new Error(`the record of ${run}/, ${path}, cannot be read: ${messageOf(error)}`);
  }
}

/**
 * The runs of the orchestrator of the project at `root`, each judged at the instant `now`, only those of the unit
 * `number` names when one is given. It reads `.orchestrator/` and nothing else, and gives a run whose files are not
 * of the form the orchestrator writes, or cannot be read, as faulty.
 *
 * @param {string} root
 * @param {string | undefined} number
 * @param {number} now
 * @returns {import('./agentrite-runs.mjs').Listed[]}
 */
export function readRuns(root, number, now) {
  const orchestrator = resolve(root, ORCHESTRATOR_DIRECTORY);
  if (!exists(orchestrator)) return [];
  return directoriesOf(orchestrator)
    .filter((own) => number === undefined || own.startsWith(`${number}-`))
    .flatMap((own) => {
      const identity = runOfDirectory(own);
      if (identity === null) return [];
      return runDirectoryNames(root, own).map((name) => listedRun(root, identity, name, now));
    });
}

/**
 * The run of the directory `name` of the unit and variant, judged at the instant `now`, or the faulty run that stands
 * for it.
 *
 * @param {string} root
 * @param {import('./agentrite-runs.mjs').RunIdentity} identity
 * @param {string} name
 * @param {number} now
 * @returns {import('./agentrite-runs.mjs').Listed}
 */
function listedRun(root, identity, name, now) {
  try {
    return soundRun(root, identity, name, now);
  } catch (error) {
    if (error instanceof RunFault) return faultyRun(identity, name, error.message);
    throw error;
  }
}

/**
 * @param {string} root
 * @param {import('./agentrite-runs.mjs').RunIdentity} identity
 * @param {string} name
 * @param {number} now
 * @returns {import('./agentrite-runs.mjs').Sound}
 */
function soundRun(root, identity, name, now) {
  const directory = join(ORCHESTRATOR_DIRECTORY, ownDirectoryName(identity.unit, identity.variant), name);
  const heartbeat = readOptionalRunFile(root, join(directory, 'heartbeat'));
  const run = runFrom(identity, name, { ...runTexts(root, directory), heartbeat });
  const followed = run.followedName === null ? null : runFilePath(run.directory, run.followedName);
  return {
    ...run,
    state: runStateOf(run, now),
    followed: followed !== null && isRunFile(root, followed) ? followed : null,
    steps: run.steps === null ? null : listedSteps(run.directory, run.steps, stepFiles(root, run.directory, run.steps)),
    fault: null,
  };
}

/**
 * The files of the steps of the run at `directory` that are there, by name, each with its text when it is an outcome
 * file and with the empty string otherwise. Only a regular file directly in the run's directory is there: a symbolic
 * link is not, and nothing is checked at a name outside the directory.
 *
 * @param {string} root
 * @param {string} directory
 * @param {NonNullable<import('./agentrite-runs.mjs').Run['steps']>} steps
 * @returns {Map<string, string>}
 */
function stepFiles(root, directory, steps) {
  /** @type {Map<string, string>} */ const found = new Map();
  for (const { names } of steps) {
    for (const name of Object.values(names)) {
      const path = runFilePath(directory, name);
      // Asked before an outcome file is read, so that a name no file can have, as one too long, is no fault.
      if (path === null || !isRunFile(root, path)) continue;
      const text = name === names.outcome ? readOptionalRunFile(root, path) : '';
      if (text !== undefined) found.set(name, text);
    }
  }
  return found;
}

/**
 * Prints the runs of the project, or the JSON document of them, and returns 0, also when a run is faulty. Nothing is
 * printed before every run was read.
 *
 * @param {string} root
 * @param {ReturnType<typeof parseRunsArgs>} parsed
 * @returns {number}
 */
function runs(root, parsed) {
  const selection = selectRuns(readRuns(root, parsed.number, Date.now()), parsed.limit);
  process.stdout.write(parsed.json ? runsJson(selection) : runsListing(selection, parsed.number));
  return 0;
}

/**
 * A command: `form` is the one line that says how it is run, `parse` reads the arguments after the command's name,
 * and throws what to print for ones it does not take, and `run` takes the project root and what `parse` returned,
 * and returns the exit status, or a promise of it.
 *
 * @template Parsed
 * @typedef {{
 *   form: string,
 *   parse: (args: string[]) => Parsed,
 *   run: (root: string, parsed: Parsed) => number | Promise<number>,
 * }} Command
 */

/**
 * The commands, by the name each is run with.
 *
 * @type {Record<string, Command<object>>}
 */
const COMMANDS = {
  init: { form: INIT_FORM, parse: parseInit, run: init },
  config: { form: CONFIG_FORM, parse: noArgument(CONFIG_FORM), run: config },
  refresh: {
    form: REFRESH_FORM,
    parse: noArgument(`${REFRESH_FORM}\nThe harnesses and the sandbox setting are read from ${SETTINGS_FILE}`),
    run: refresh,
  },
  roles: { form: ROLES_FORM, parse: parseRoles, run: roles },
  units: { form: UNITS_FORM, parse: parseUnitsArgs, run: units },
  log: { form: LOG_FORM, parse: parseLogArgs, run: log },
  approve: { form: APPROVE_FORM, parse: parseApproveArgs, run: approve },
  cancel: { form: CANCEL_FORM, parse: parseCancelArgs, run: cancel },
  complete: { form: COMPLETE_FORM, parse: parseCompleteArgs, run: complete },
  decide: { form: DECIDE_FORM, parse: parseDecideArgs, run: decide },
  run: { form: RUN_FORM, parse: parseRunArgs, run },
  orchestrate: { form: ORCHESTRATE_FORM, parse: parseOrchestrateArgs, run: orchestrateCommand },
  runs: { form: RUNS_FORM, parse: parseRunsArgs, run: runs },
};

/**
 * The command of an extension that `word` names in the project at `root`, or `undefined` for a word the kit answers
 * by itself: no word, one that is not of the form of a command's name, a command of the kit, a root with no
 * settings file, and a name no extension has. The settings are read for no other word. Throws what to print for
 * settings that are not valid and for an extension at fault.
 *
 * @param {string} root
 * @param {string | undefined} word
 * @returns {import('./agentrite-extensions.mjs').ExtensionCommand | undefined}
 */
function extensionCommand(root, word) {
  if (word === undefined || !ROLE_NAME_FORM.test(word) || Object.hasOwn(COMMANDS, word)) return undefined;
  if (!exists(resolve(root, SETTINGS_FILE))) return undefined;
  const commands = readExtensions(root, readSettings(root), Object.keys(COMMANDS));
  return commands.find((command) => command.name === word);
}

/**
 * Runs the file of an extension's command with the Node.js the kit runs on, in the directory, the environment and on
 * the standard streams of this process, and gives its status, or 1 after a line for one that a signal ended. The kit
 * waits for the child and is not ended first by a signal, so that the child's status can be passed on. A terminal
 * sends `SIGINT` to the child as well, so it is not passed on, which would give the child two. `SIGTERM` and `SIGHUP`
 * may be sent to the kit's process alone, so they are, or the child would outlive it.
 *
 * @param {import('./agentrite-extensions.mjs').ExtensionCommand} command
 * @param {string[]} args
 * @returns {Promise<number>}
 */
function runExtensionCommand({ name, file }, args) {
  return new Promise((done, failed) => {
    /** @type {import('node:child_process').ChildProcess | undefined} */ let child;
    const wait = () => {};
    const passOn = (/** @type {NodeJS.Signals} */ signal) => child?.kill(signal);
    // Registered before the child is started, so that no signal reaches this process unheard.
    process.on('SIGINT', wait);
    process.on('SIGTERM', passOn);
    process.on('SIGHUP', passOn);
    const stopListening = () => {
      process.off('SIGINT', wait);
      process.off('SIGTERM', passOn);
      process.off('SIGHUP', passOn);
    };
    child = spawn(process.execPath, [file, ...args], { stdio: 'inherit' });
    child.on('error', (error) => {
      stopListening();
      failed(error);
    });
    child.on('exit', (status, signal) => {
      stopListening();
      if (signal !== null) console.error(`agentrite: the command ${name} was ended by the signal ${signal}`);
      done(status ?? 1);
    });
  });
}

if (isEntryPoint(import.meta.url)) {
  const [word, ...rest] = process.argv.slice(2);
  try {
    const command = extensionCommand(process.cwd(), word);
    if (command !== undefined) await exitAfterOutput(await runExtensionCommand(command, rest));
  } catch (error) {
    console.error(`agentrite: ${messageOf(error)}`);
    await exitAfterOutput(1);
  }
  let parsed;
  try {
    parsed = parseArgs(process.argv.slice(2));
  } catch (error) {
    console.error(messageOf(error));
    await exitAfterOutput(2);
  }
  try {
    await exitAfterOutput(await COMMANDS[parsed.command].run(process.cwd(), parsed));
  } catch (error) {
    console.error(`agentrite: ${messageOf(error)}`);
    await exitAfterOutput(1);
  }
}
