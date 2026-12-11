#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync, statSync } from 'node:fs';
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
 * @typedef {{ name: string, title: string, sessions: Session[] }} HarnessCounts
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

export const STATEMENT = [
  'The counts from the files and the tokens of the reads are estimates: the characters of a text divided by 4,',
  'rounded up. The tokens of a first call are as the harness reported them.',
  'Every figure follows one harness over time and does not compare harnesses: each loads and reads the',
  'instructions in its own way, and Codex and Junie read process.md and the standards only after their first call.',
].join('\n');

/**
 * What reaches the model of each harness's instruction file, by the harness's name. `template` is the file
 * `processFiles` fills from `templates/project/`, `init` the text `init` writes into a project that has none, and
 * `none` a harness whose file is configuration that does not reach the model. No member of the harness contract says
 * it.
 *
 * @type {Record<string, 'template' | 'init' | 'none'>}
 */
export const INSTRUCTION_FILES = { claude: 'template', opencode: 'none', codex: 'init', junie: 'init', agy: 'init' };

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
 * @returns {boolean} whether `value` is ISO 8601 as `YYYY-MM-DD` or `YYYY-MM-DDTHH:MM:SS` with `Z` or `±HH:MM`, and
 *   a time that exists
 */
function isIsoTime(value) {
  const form = /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:Z|[+-]\d{2}:\d{2}))?$/;
  return form.test(value) && !Number.isNaN(Date.parse(value));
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
 * The role as `agentrite run` and a wrapper need it: its description from the front matter of its file, empty with
 * a note where the file is not of the form of `parseRoleFrontMatter`, and `undefined` where the file is not there.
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
  const roleParts = Object.entries(roles).map(([name, path]) => {
    const text = read(kitPath(path));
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
    return { name: harness.name, title: harness.title, sessions: [...sessions, noRole] };
  });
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
  if (kind === 'init')
    return itemOf(harness.instructions.file, harness.instructions.init({ found: false }, standards).content);
  return undefined;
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
  if (!Array.isArray(document.runs)) throw new Error('harness-usage printed a `runs` that is not a list');
  const faults = document.runs.map(runFault);
  const fault = faults.find((entry) => entry !== undefined);
  if (fault !== undefined) throw new Error(`harness-usage printed a run that is not of the contract: ${fault}`);
  return /** @type {Run[]} */ (document.runs);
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
  const names = [...new Set([...harnesses.map((harness) => harness.name), ...counted.map((run) => run.harness)])];
  return names.flatMap((name) => {
    const own = counted.filter((run) => run.harness === name);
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
    const mainSessionsUnderNoRole =
      harnesses.find((harness) => harness.name === name)?.mainSessionsUnderNoRole ?? false;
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
      ? ['  its main sessions started in a role are counted under no role, and its subagents under their role']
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

/**
 * @param {string} time
 * @param {{ roleNames: string[], packageFiles: string[] }} kit
 * @returns {string[]} the lines of what was observed, or of why nothing was
 */
function observedSection(time, { roleNames, packageFiles }) {
  const result = spawnSync('harness-usage', ['reads', '--since', time], { encoding: 'utf-8' });
  if (result.error !== undefined) {
    const notInstalled = 'code' in result.error && result.error.code === 'ENOENT';
    return [
      notInstalled
        ? 'no observed data is available because harness-telemetry is not installed'
        : `no observed data: harness-usage failed: ${result.error.message}`,
    ];
  }
  if (result.status !== 0) {
    const reason = result.stderr.split('\n')[0];
    return [`no observed data: harness-usage exited with status ${result.status}: ${reason}`];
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
  const settings = JSON.parse(readFileSync('agentrite.json', 'utf-8'));
  const packageJson = JSON.parse(readFileSync('package.json', 'utf-8'));
  return { standards: settings.standards, roles: settings.roles, packageFiles: packageJson.files };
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
  const { standards, roles, packageFiles } = readKitSettings();
  const counts = startupCounts({ read: readerAt(commit), standards, roles });
  const observed =
    parsed.since === undefined
      ? ['the observed data is printed with --since <time>']
      : observedSection(parsed.since, { roleNames: Object.keys(roles), packageFiles });
  const heading = `Revision ${parsed.revision} (${commit.slice(0, 8)})`;
  console.log([STATEMENT, '', heading, ...startupLines(counts), '', 'Observed', ...observed].join('\n'));
  return 0;
}

if (isMain()) process.exitCode = main(process.argv.slice(2));
