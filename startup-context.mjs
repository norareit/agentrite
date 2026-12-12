#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { accessSync, constants, existsSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { delimiter, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { optionError } from './scripts/agentrite-run.mjs';
import { HARNESSES } from './scripts/agentrite-harness.mjs';
import { parseRoleFrontMatter } from './scripts/agentrite-roles.mjs';
import { processFiles } from './scripts/agentrite.mjs';

/**
 * @typedef {import('./scripts/agentrite-roles.mjs').Role} Role
 * @typedef {{ label: string, tokens: number, missing: boolean }} Item
 * @typedef {{ items: Item[], total: number }} Start
 * @typedef {{
 *   role: string | undefined,
 *   inKit: boolean,
 *   notes: string[],
 *   start: Start,
 *   subagent: Start | undefined,
 * }} Session
 * @typedef {{ name: string, sessions: Session[] }} HarnessCounts
 * @typedef {{ path: string, whole: boolean, tokens: number }} Read
 * @typedef {{
 *   harness: string,
 *   project: string,
 *   role: string | null,
 *   started: string,
 *   first_call_input_tokens: number,
 *   reads_recorded: boolean,
 *   reads: Read[],
 * }} Run
 */

export const STARTUP_FORM = 'usage: npm run startup-context -- [<revision>] [--since <time>]';

const STARTUP_OPTIONS = { since: { type: /** @type {const} */ ('string'), multiple: true } };
const OPTION_VALUES = { since: 'an ISO 8601 time' };

const KIT_PREFIX = 'node_modules/agentrite/';

// Files npm puts in every package, whatever `files` of `package.json` holds.
const ALWAYS_PACKAGED = ['package.json', 'README.md', 'LICENSE'];

const NO_ROLE = 'no role';

// The names harness-telemetry records for the harnesses whose names differ from the kit's, by the contract of C31.
const KIT_HARNESS_NAMES = { 'claude-code': 'claude', antigravity: 'agy' };

/**
 * @param {string} kitName
 * @returns {string} the name harness-telemetry records for the harness
 */
function telemetryName(kitName) {
  return Object.entries(KIT_HARNESS_NAMES).find(([, kit]) => kit === kitName)?.[0] ?? kitName;
}

// What `harness-usage` may print, 1 GiB, where `spawnSync` keeps 1 MiB and ends the command for more.
const MAX_OUTPUT = 1024 * 1024 * 1024;

export const STATEMENT = [
  'The counts from the files and the tokens of the reads are estimates: the characters of a text divided by 4,',
  'rounded up. The tokens of a first call are as the harness reported them.',
  'Every figure follows one harness over time and does not compare harnesses: each loads and reads the',
  'instructions in its own way, and Codex and Junie read process.md and the standards only after their first call.',
  'Copilot CLI reads AGENTS.md twice, as a source of its own and by the import of CLAUDE.md, counted once here.',
].join('\n');

/**
 * What reaches the model of each harness's instruction file, by the harness's name. `template` is the file
 * `processFiles` fills from `templates/project/`, `init` the text `init` writes into a project that has none, and
 * `none` a harness whose file is configuration that does not reach the model, and `developer-instructions` the text of
 * the `developer_instructions` value that the file `init` writes holds, which is all that Codex gives the model. No
 * member of the harness contract says it.
 *
 * @type {Record<string, 'template' | 'init' | 'developer-instructions' | 'none'>}
 */
export const INSTRUCTION_FILES = {
  claude: 'template',
  opencode: 'none',
  codex: 'developer-instructions',
  junie: 'init',
  agy: 'init',
  copilot: 'template',
};

/**
 * @param {string} text
 * @returns {number} the characters of `text` divided by 4, rounded up
 */
export function estimatedTokens(text) {
  return Math.ceil(text.length / 4);
}

/**
 * The path of a file of the kit in this repository, which holds the kit at its root, from the path
 * `agentrite.json` gives it.
 *
 * @param {string} path
 * @returns {string}
 */
export function kitPath(path) {
  return path.startsWith(KIT_PREFIX) ? path.slice(KIT_PREFIX.length) : path;
}

/**
 * @param {string} value
 * @param {boolean} fraction whether the seconds may have a fraction, as in what harness-telemetry prints
 * @returns {boolean} whether `value` is ISO 8601 as `YYYY-MM-DD` or `YYYY-MM-DDTHH:MM:SS` with `Z` or `±HH:MM`, and
 *   a time that exists
 */
function isIsoTime(value, fraction = false) {
  const seconds = fraction ? String.raw`(\d{2})(?:\.\d+)?` : String.raw`(\d{2})`;
  const form = new RegExp(
    String.raw`^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}):${seconds}(?:Z|[+-](\d{2}):(\d{2})))?$`,
  );
  const match = form.exec(value);
  if (match === null) return false;
  const [year, month, day, hour, minute, second, offsetHour, offsetMinute] = match
    .slice(1)
    .map((part) => (part === undefined ? 0 : Number(part)));
  // A day that the month lacks rolls over in Date, so the date is read back to see that it is the one given.
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  const exists = date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  return exists && hour < 24 && minute < 60 && second < 60 && offsetHour < 24 && offsetMinute < 60;
}

/**
 * @param {string[]} args
 * @returns {{ revision: string, since: string | undefined }} `since` as an ISO 8601 time in UTC without
 *   milliseconds
 * @throws {Error} a line that names what is wrong, then the form
 */
export function parseStartupArgs(args) {
  const { positionals, tokens } = parseArgs({
    args,
    options: STARTUP_OPTIONS,
    allowPositionals: true,
    strict: false,
    tokens: true,
  });
  const options = tokens.filter((token) => token.kind === 'option');
  const given = options.map((token) => String(token.value));
  const problem =
    options.map((token) => optionError(STARTUP_OPTIONS, OPTION_VALUES, token)).find(Boolean) ??
    (positionals.length > 1 ? `unexpected argument: ${positionals[1]}` : undefined) ??
    (given.length > 1 ? '--since is given twice' : undefined) ??
    (given.length === 1 && !isIsoTime(given[0])
      ? `--since takes an ISO 8601 time, and ${given[0]} is not one`
      : undefined);
  if (problem !== undefined) throw new Error(`${problem}\n${STARTUP_FORM}`);
  const since = given.length === 0 ? undefined : new Date(given[0]).toISOString().replace(/\.\d{3}Z$/, 'Z');
  return { revision: positionals[0] ?? 'HEAD', since };
}

/**
 * @param {string} label
 * @param {string | undefined} text `undefined` for a file that is not there
 * @returns {Item}
 */
function itemOf(label, text) {
  return { label, tokens: text === undefined ? 0 : estimatedTokens(text), missing: text === undefined };
}

/**
 * @param {Item[]} items
 * @returns {Start}
 */
function startOf(items) {
  return { items, total: items.reduce((sum, item) => sum + item.tokens, 0) };
}

/**
 * @param {string | undefined} text the `agentrite.json` of a revision, or `undefined` where it has none
 * @returns {Record<string, string> | undefined} the paths it gives the roles, or `undefined` where there is no file or
 *   it does not name roles, so that the roles of the `agentrite.json` checked out stand
 */
function rolesAt(text) {
  if (text === undefined) return undefined;
  try {
    const { roles } = JSON.parse(text);
    const isPaths = isObject(roles) && Object.values(roles).every((path) => typeof path === 'string');
    return isPaths ? roles : undefined;
  } catch {
    return undefined;
  }
}

/**
 * The role as `agentrite run` and a wrapper need it: its description from the front matter of its file, empty with
 * a note where the file is not of the form of `parseRoleFrontMatter`, and empty with no note where the file is not
 * there.
 *
 * @param {string} name
 * @param {string} path
 * @param {string | undefined} text
 * @returns {{ role: Role, notes: string[] }}
 */
function roleOf(name, path, text) {
  const frontMatter = text === undefined ? { fault: '' } : parseRoleFrontMatter(text);
  if ('fault' in frontMatter) {
    const notes =
      text === undefined ? [] : ['its front matter is not of the form the kit reads, so its description is empty'];
    return { role: { name, path, description: '', parallelizable: false }, notes };
  }
  return { role: { name, path, ...frontMatter }, notes: [] };
}

/**
 * The items of a session of a harness: the instruction file, `process.md`, the standards, `AGENTS.md`, and for a
 * role the wrapper or the opening words, and the role file.
 *
 * @param {{
 *   instruction: Item | undefined,
 *   shared: Item[],
 *   role: { wrapper: Item, opening: Item | undefined, file: Item } | undefined,
 *   asSubagent: boolean,
 * }} parts
 * @returns {Item[]}
 */
function sessionItems({ instruction, shared, role, asSubagent }) {
  const head = instruction === undefined ? shared : [instruction, ...shared];
  if (role === undefined) return head;
  const start = role.opening === undefined || asSubagent ? role.wrapper : role.opening;
  return [...head, start, role.file];
}

/**
 * What a session of each role and of no role is expected to take in before its work, for each harness of the kit,
 * from the files as `read` gives them. `read` is given a path as the revision holds it, and returns its text or
 * `undefined` for a file that is not there.
 *
 * @param {{
 *   read: (path: string) => string | undefined,
 *   standards: string,
 *   roles: Record<string, string>,
 * }} kit `standards` and `roles` as `agentrite.json` gives them
 * @returns {HarnessCounts[]}
 */
export function startupCounts({ read, standards, roles }) {
  const processText = read('process.md');
  const standardsText = read(kitPath(standards));
  const templates = {
    'AGENTS.md': read('templates/project/AGENTS.md'),
    'CLAUDE.md': read('templates/project/CLAUDE.md'),
  };
  const revisionRoles = rolesAt(read('agentrite.json'));
  const roleParts = Object.entries(roles).map(([name, checkedOut]) => {
    // A role the revision's agentrite.json does not name is not in the kit there, whatever the checked out one says.
    const path = revisionRoles === undefined ? checkedOut : (revisionRoles[name] ?? checkedOut);
    const text = revisionRoles !== undefined && !(name in revisionRoles) ? undefined : read(kitPath(path));
    return { name, path, text, ...roleOf(name, path, text) };
  });
  const fills = { 'AGENTS.md': templates['AGENTS.md'] ?? '', 'CLAUDE.md': templates['CLAUDE.md'] ?? '' };
  return HARNESSES.map((harness) => {
    const files = Object.fromEntries(
      processFiles({
        templates: fills,
        harnesses: [harness.name],
        standards,
        roles: roleParts.map((part) => part.role),
      }).map((file) => [file.path, file.content]),
    );
    const instruction = instructionItem(harness, files, templates, standards);
    const shared = [
      itemOf('process.md', processText),
      itemOf(standards, standardsText),
      itemOf('AGENTS.md', templates['AGENTS.md'] === undefined ? undefined : files['AGENTS.md']),
    ];
    const noRole = {
      role: undefined,
      inKit: true,
      notes: [],
      start: startOf(sessionItems({ instruction, shared, role: undefined, asSubagent: false })),
      subagent: undefined,
    };
    const sessions = roleParts.map((part) => {
      if (part.text === undefined) {
        return { role: part.name, inKit: false, notes: [], start: startOf([]), subagent: undefined };
      }
      const wrapper = itemOf(`wrapper of ${part.name}`, harness.wrappers.render(part.role));
      const { opening } = harness.start.role(part.name, part.path);
      const role = {
        wrapper,
        opening: opening === undefined ? undefined : itemOf('opening words', opening),
        file: itemOf(part.path, part.text),
      };
      const start = startOf(sessionItems({ instruction, shared, role, asSubagent: false }));
      const subagent =
        opening === undefined ? undefined : startOf(sessionItems({ instruction, shared, role, asSubagent: true }));
      return { role: part.name, inKit: true, notes: part.notes, start, subagent };
    });
    return { name: harness.name, sessions: [...sessions, noRole] };
  });
}

/**
 * The value of `developer_instructions` in a TOML file, which is what Codex gives the model: the lines between the
 * opening and closing quotes of the multi-line basic string, with its escapes read. It reads what
 * `scripts/harnesses/codex.mjs` writes, a line break that is escaped, `\\`, `\"` and `\uXXXX`, and the whole text where
 * it holds no such string.
 *
 * @param {string} toml
 * @returns {string}
 */
export function developerInstructions(toml) {
  const opening = '"""\n';
  const openingAt = toml.indexOf(opening);
  const closingAt = toml.lastIndexOf('"""');
  if (openingAt === -1 || closingAt < openingAt + opening.length) return toml;
  const body = toml.slice(openingAt + opening.length, closingAt);
  return body.replace(/\\(?:\n\s*|u([0-9A-Fa-f]{4})|(.))/gs, (_escape, code, character) =>
    code === undefined ? (character ?? '') : String.fromCharCode(parseInt(code, 16)),
  );
}

/**
 * @param {import('./scripts/agentrite-harness.mjs').Harness} harness
 * @param {Record<string, string>} files what `processFiles` made for the harness
 * @param {Record<string, string | undefined>} templates
 * @param {string} standards
 * @returns {Item | undefined} `undefined` for a harness whose file does not reach the model
 */
function instructionItem(harness, files, templates, standards) {
  const kind = INSTRUCTION_FILES[harness.name];
  if (kind === 'template')
    return itemOf('CLAUDE.md', templates['CLAUDE.md'] === undefined ? undefined : files['CLAUDE.md']);
  if (kind === 'none') return undefined;
  const { content } = harness.instructions.init({ found: false }, standards, [harness.title]);
  const text = kind === 'developer-instructions' && content !== undefined ? developerInstructions(content) : content;
  return itemOf(harness.instructions.file, text);
}

/**
 * @param {Item} item
 * @returns {string}
 */
function itemLine({ label, tokens, missing }) {
  return `    ${label}: ${missing ? 'not there, 0 tokens' : `${tokens} tokens`}`;
}

/**
 * @param {Session} session
 * @returns {string[]}
 */
function sessionLines({ role, inKit, notes, start, subagent }) {
  const name = role ?? NO_ROLE;
  if (!inKit) return [`  ${name}: not in the kit at this revision`];
  const subagentLines =
    subagent === undefined
      ? []
      : [
          `    as a subagent, the wrapper in place of the opening words: ${subagent.total} tokens`,
          ...subagent.items.filter((item) => !start.items.some((own) => own.label === item.label)).map(itemLine),
        ];
  return [
    `  ${name}: ${start.total} tokens`,
    ...notes.map((note) => `    note: ${note}`),
    ...start.items.map(itemLine),
    ...subagentLines,
  ];
}

/**
 * @param {HarnessCounts[]} counts
 * @returns {string[]}
 */
export function startupLines(counts) {
  return counts.flatMap(({ name, sessions }) => [name, ...sessions.flatMap(sessionLines)]);
}

/**
 * @param {unknown} value
 * @returns {value is Record<string, unknown>}
 */
function isObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * @param {unknown} run
 * @param {number} index
 * @returns {string | undefined} what is not of the contract in the run
 */
function runFault(run, index) {
  const at = `run ${index + 1}`;
  if (!isObject(run)) return `${at} is not an object`;
  const strings = ['harness', 'project', 'started'];
  const missingString = strings.find((field) => typeof run[field] !== 'string');
  if (missingString !== undefined) return `${at} has no string \`${missingString}\``;
  if (run.role !== null && typeof run.role !== 'string')
    return `${at} has a \`role\` that is neither a string nor null`;
  if (typeof run.first_call_input_tokens !== 'number') return `${at} has no number \`first_call_input_tokens\``;
  if (typeof run.reads_recorded !== 'boolean') return `${at} has no boolean \`reads_recorded\``;
  if (!Array.isArray(run.reads)) return `${at} has no list \`reads\``;
  if (!run.reads_recorded && run.reads.length > 0) {
    return `${at} has \`reads\` though \`reads_recorded\` is false`;
  }
  const bad = run.reads.findIndex(
    (read) =>
      !isObject(read) ||
      typeof read.path !== 'string' ||
      typeof read.whole !== 'boolean' ||
      typeof read.tokens !== 'number',
  );
  return bad === -1
    ? undefined
    : `${at} has a read ${bad + 1} without a string \`path\`, a boolean \`whole\` and a number \`tokens\``;
}

/**
 * The runs of what `harness-usage reads` printed.
 *
 * @param {string} stdout
 * @returns {Run[]}
 * @throws {Error} whose message names what is not of "The contract with harness-telemetry" of the unit 0150
 */
export function observedRuns(stdout) {
  /** @type {unknown} */ let document;
  try {
    document = JSON.parse(stdout);
  } catch {
    throw new Error('harness-usage did not print JSON');
  }
  if (!isObject(document)) throw new Error('harness-usage printed a value that is not an object');
  if (document.version !== 1)
    throw new Error(
      `harness-usage printed version ${JSON.stringify(document.version)}, and the command reads version 1`,
    );
  if (typeof document.since !== 'string' || !isIsoTime(document.since, true)) {
    throw new Error('harness-usage printed no `since` that is a time');
  }
  if (!Array.isArray(document.runs)) throw new Error('harness-usage printed a `runs` that is not a list');
  const faults = document.runs.map(runFault);
  const fault = faults.find((entry) => entry !== undefined);
  if (fault !== undefined) throw new Error(`harness-usage printed a run that is not of the contract: ${fault}`);
  const runs = /** @type {Run[]} */ (document.runs);
  const notOfContract = 'harness-usage printed a run that is not of the contract';
  const unreadable = runs.findIndex((run) => !isIsoTime(run.started, true));
  if (unreadable !== -1) {
    throw new Error(`${notOfContract}: run ${unreadable + 1} has a \`started\` that is not a time that exists`);
  }
  const early = runs.findIndex((run) => compareInstants(run.started, document.since) < 0);
  if (early !== -1) throw new Error(`${notOfContract}: run ${early + 1} did not start at or after \`since\``);
  return runs;
}

/**
 * @param {string} first an instant that `isIsoTime` accepts
 * @param {string} second likewise
 * @returns {number} below 0, 0 or above 0 as `first` is before, at or after `second`, to the digit of the fraction
 */
function compareInstants(first, second) {
  const milliseconds = (/** @type {string} */ instant) => Date.parse(instant.replace(/(\.\d{3})\d*/, '$1'));
  // The digits of the fraction beyond the milliseconds, which Date does not keep.
  const finer = (/** @type {string} */ instant) => (/\.\d{3}(\d+)/.exec(instant)?.[1] ?? '').padEnd(12, '0');
  return milliseconds(first) - milliseconds(second) || finer(first).localeCompare(finer(second));
}

/**
 * @param {number[]} numbers at least one
 * @returns {number} the middle value, or the mean of the two middle ones rounded to a whole number
 */
export function median(numbers) {
  const sorted = [...numbers].sort((first, second) => first - second);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[middle] : Math.round((sorted[middle - 1] + sorted[middle]) / 2);
}

/**
 * @param {string} path
 * @param {string[]} packageFiles the entries of `files` of `package.json`
 * @returns {string | undefined} the path of a file of the kit without `node_modules/agentrite/`, or `undefined`
 */
function kitFile(path, packageFiles) {
  const file = kitPath(path);
  const packaged = [...packageFiles, ...ALWAYS_PACKAGED];
  return packaged.some((entry) => file === entry || file.startsWith(`${entry}/`)) ? file : undefined;
}

/**
 * @typedef {{ whole: { count: number, tokens: number }, partial: { count: number, tokens: number } }} ReadTotals
 * @typedef {{ path: string, totals: ReadTotals }} ReadLine
 * @typedef {{ role: string | null, runs: number, median: number, reads: ReadLine[] }} RoleSummary
 * @typedef {{
 *   name: string,
 *   readsRecorded: boolean,
 *   mainSessionsUnderNoRole: boolean,
 *   roles: RoleSummary[],
 * }} HarnessSummary
 */

/**
 * @param {Read[]} reads
 * @param {string[]} packageFiles
 * @returns {ReadLine[]} a line for each file of the kit by path, one for `AGENTS.md` and one for the others
 */
function readLines(reads, packageFiles) {
  const OTHER = 'every other file';
  /** @type {Map<string, ReadTotals>} */ const totals = new Map();
  for (const { path, whole, tokens } of reads) {
    const key = path === 'AGENTS.md' ? path : (kitFile(path, packageFiles) ?? OTHER);
    const entry = totals.get(key) ?? { whole: { count: 0, tokens: 0 }, partial: { count: 0, tokens: 0 } };
    const part = whole ? entry.whole : entry.partial;
    part.count += 1;
    part.tokens += tokens;
    totals.set(key, entry);
  }
  const kit = [...totals.keys()].filter((key) => key !== OTHER).sort();
  return [...kit, ...(totals.has(OTHER) ? [OTHER] : [])].map((path) => ({
    path,
    totals: /** @type {ReadTotals} */ (totals.get(path)),
  }));
}

/**
 * @param {Run[]} runs
 * @param {string[]} roleNames
 * @returns {Run[]} the runs that count: those in one of the roles, and those in no role from a project where a run
 *   is in one
 */
function countedRuns(runs, roleNames) {
  const kitProjects = new Set(runs.filter((run) => roleNames.includes(run.role ?? '')).map((run) => run.project));
  return runs.filter((run) => roleNames.includes(run.role ?? '') || kitProjects.has(run.project));
}

/**
 * What was observed, by harness and within it by role.
 *
 * @param {Run[]} runs
 * @param {string[]} roleNames the roles of the kit in their order
 * @param {{ name: string, mainSessionsUnderNoRole: boolean }[]} harnesses the harnesses in their order
 * @param {string[]} packageFiles the entries of `files` of `package.json`
 * @returns {HarnessSummary[]}
 */
export function observedSummary(runs, roleNames, harnesses, packageFiles) {
  const counted = countedRuns(runs, roleNames);
  const kitHarness = (/** @type {string} */ recorded) =>
    harnesses.find((harness) => telemetryName(harness.name) === recorded);
  // Runs are grouped by the name harness-telemetry recorded, so that a name outside its list never joins a harness of
  // the kit that has the same name here.
  const recordedNames = [
    ...new Set([...harnesses.map((harness) => telemetryName(harness.name)), ...counted.map((run) => run.harness)]),
  ];
  return recordedNames.flatMap((recorded) => {
    const name = Object.hasOwn(KIT_HARNESS_NAMES, recorded) ? KIT_HARNESS_NAMES[recorded] : recorded;
    const own = counted.filter((run) => run.harness === recorded);
    if (own.length === 0) return [];
    const readsRecorded = own.every((run) => run.reads_recorded);
    const roles = [...roleNames, null].flatMap((role) => {
      const inRole = own.filter((run) => (role === null ? !roleNames.includes(run.role ?? '') : run.role === role));
      if (inRole.length === 0) return [];
      const reads = readsRecorded
        ? readLines(
            inRole.flatMap((run) => run.reads),
            packageFiles,
          )
        : [];
      return [{ role, runs: inRole.length, median: median(inRole.map((run) => run.first_call_input_tokens)), reads }];
    });
    const mainSessionsUnderNoRole = kitHarness(recorded)?.mainSessionsUnderNoRole ?? false;
    return [{ name, readsRecorded, mainSessionsUnderNoRole, roles }];
  });
}

/**
 * @param {ReadLine} line
 * @returns {string}
 */
function readLine({ path, totals }) {
  const { whole, partial } = totals;
  const wholeText = `${whole.count} whole (${whole.tokens} tokens)`;
  return `      ${path}: ${wholeText}, ${partial.count} partial (${partial.tokens} tokens)`;
}

/**
 * @param {HarnessSummary[]} summary
 * @returns {string[]}
 */
export function observedLines(summary) {
  if (summary.length === 0) return ['no runs were observed in the period'];
  return summary.flatMap(({ name, readsRecorded, mainSessionsUnderNoRole, roles }) => [
    name,
    ...(mainSessionsUnderNoRole
      ? [
          '  its main sessions started in a role are counted under no role,',
          '  and its subagents under their role, where it records one',
        ]
      : []),
    ...(readsRecorded ? [] : ['  its reads are not recorded']),
    ...roles.flatMap(({ role, runs, median: middle, reads }) => [
      `  ${role ?? NO_ROLE}: ${runs} runs, median first call ${middle} tokens`,
      ...reads.map(readLine),
    ]),
  ]);
}

/**
 * @param {string} revision
 * @returns {string | undefined} the commit the revision names, or `undefined` for one that names none
 */
function resolvedCommit(revision) {
  const result = spawnSync('git', ['rev-parse', '--verify', '--quiet', '--end-of-options', `${revision}^{commit}`], {
    encoding: 'utf-8',
  });
  return result.status === 0 ? result.stdout.trim() : undefined;
}

/**
 * @param {string} commit
 * @returns {(path: string) => string | undefined}
 */
function readerAt(commit) {
  return (path) => {
    const result = spawnSync('git', ['cat-file', 'blob', `${commit}:${path}`], { encoding: 'utf-8' });
    return result.status === 0 ? result.stdout : undefined;
  };
}

/**
 * @returns {boolean} whether the working directory is the root of a git repository that holds `agentrite.json`
 */
function atRepositoryRoot() {
  const top = spawnSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf-8' });
  if (top.status !== 0) return false;
  return (
    realpathSync(top.stdout.trim()) === realpathSync(process.cwd()) &&
    existsSync('agentrite.json') &&
    statSync('agentrite.json').isFile()
  );
}

const NOT_INSTALLED = 'no observed data is available because harness-telemetry is not installed';

/**
 * @param {string | undefined} time
 * @param {{ roleNames: string[], packageFiles: string[] }} kit
 * @returns {string[]} the lines of what was observed, or of why nothing was
 */
function observedSectionOf(time, kit) {
  if (!harnessUsageInstalled()) return [NOT_INSTALLED];
  return time === undefined ? ['the observed data is printed with --since <time>'] : observedSection(time, kit);
}

/**
 * @param {string} time
 * @param {{ roleNames: string[], packageFiles: string[] }} kit
 * @returns {string[]} the lines of what was observed, or of why nothing was
 */
function observedSection(time, { roleNames, packageFiles }) {
  const result = spawnSync('harness-usage', ['reads', '--since', time], { encoding: 'utf-8', maxBuffer: MAX_OUTPUT });
  if (result.error !== undefined) {
    const notInstalled = 'code' in result.error && result.error.code === 'ENOENT';
    return [notInstalled ? NOT_INSTALLED : `no observed data: harness-usage failed: ${result.error.message}`];
  }
  if (result.status !== 0) {
    const reason = result.stderr.split('\n')[0];
    const ended = result.signal === null ? `exited with status ${result.status}` : `was ended by ${result.signal}`;
    return [`no observed data: harness-usage ${ended}${reason === '' ? '' : `: ${reason}`}`];
  }
  try {
    const harnesses = HARNESSES.map((harness) => ({
      name: harness.name,
      mainSessionsUnderNoRole: harness.start.role('role', 'file').opening !== undefined,
    }));
    return observedLines(observedSummary(observedRuns(result.stdout), roleNames, harnesses, packageFiles));
  } catch (error) {
    return [`no observed data: ${error.message}`];
  }
}

/**
 * @returns {{ standards: string, roles: Record<string, string>, packageFiles: string[] }}
 */
function readKitSettings() {
  const settings = readJson('agentrite.json');
  const packageJson = readJson('package.json');
  const { standards, roles } = settings;
  if (typeof standards !== 'string') throw new Error('agentrite.json has no string `standards`');
  if (!isObject(roles) || !Object.values(roles).every((path) => typeof path === 'string')) {
    throw new Error('agentrite.json has no `roles` that maps role names to paths');
  }
  const { files } = packageJson;
  if (!Array.isArray(files) || !files.every((file) => typeof file === 'string')) {
    throw new Error('package.json has no list of strings `files`');
  }
  return { standards, roles: /** @type {Record<string, string>} */ (roles), packageFiles: files };
}

/**
 * @param {string} path
 * @returns {Record<string, unknown>}
 * @throws {Error} naming the file, for one that is not a JSON object
 */
function readJson(path) {
  /** @type {unknown} */ let value;
  try {
    value = JSON.parse(readFileSync(path, 'utf-8'));
  } catch (error) {
    throw new Error(`${path} cannot be read as JSON: ${error.message}`);
  }
  if (!isObject(value)) throw new Error(`${path} is not a JSON object`);
  return value;
}

/**
 * @returns {boolean} whether an executable `harness-usage` stands in a directory of the `PATH`
 */
function harnessUsageInstalled() {
  return (
    (process.env.PATH?.split(delimiter) ?? [])
      // An empty entry of the PATH is the working directory, as the shell reads it.
      .map((directory) => (directory === '' ? '.' : directory))
      .some((directory) => {
        try {
          const path = join(directory, 'harness-usage');
          accessSync(path, constants.X_OK);
          return statSync(path).isFile();
        } catch {
          return false;
        }
      })
  );
}

/**
 * True when this file is the entry point, and false when a test imports it.
 *
 * @returns {boolean}
 */
function isMain() {
  if (process.argv[1] === undefined) return false;
  const self = pathToFileURL(realpathSync(fileURLToPath(import.meta.url))).href;
  const invoked = pathToFileURL(realpathSync(process.argv[1])).href;
  return self === invoked;
}

/**
 * @param {string[]} args
 * @returns {number} the exit status
 */
function main(args) {
  let parsed;
  try {
    parsed = parseStartupArgs(args);
  } catch (error) {
    console.error(error.message);
    return 2;
  }
  if (!atRepositoryRoot()) {
    const problem = `${process.cwd()} is not one`;
    console.error(`startup-context: run it at the root of a git repository that holds agentrite.json, and ${problem}`);
    return 1;
  }
  const commit = resolvedCommit(parsed.revision);
  if (commit === undefined) {
    console.error(`startup-context: ${parsed.revision} names no commit`);
    return 1;
  }
  let kit;
  try {
    kit = readKitSettings();
  } catch (error) {
    console.error(`startup-context: ${error.message}`);
    return 1;
  }
  const { standards, roles, packageFiles } = kit;
  const counts = startupCounts({ read: readerAt(commit), standards, roles });
  const observed = observedSectionOf(parsed.since, { roleNames: Object.keys(roles), packageFiles });
  const heading = `Revision ${parsed.revision} (${commit.slice(0, 8)})`;
  console.log([STATEMENT, '', heading, ...startupLines(counts), '', 'Observed', ...observed].join('\n'));
  return 0;
}

if (isMain()) process.exitCode = main(process.argv.slice(2));
