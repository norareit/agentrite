import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, symlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { HARNESSES, HARNESS_NAMES } from '../scripts/agentrite-harness.mjs';
import { instructionPaths } from '../scripts/agentrite-instructions.mjs';
import {
  INSTRUCTION_FILES,
  STARTUP_FORM,
  STATEMENT,
  developerInstructions,
  estimatedTokens,
  median,
  observedLines,
  observedRuns,
  observedSummary,
  parseStartupArgs,
  startupCounts,
  startupLines,
} from '../startup-context.mjs';
import { withoutGitEnvironmentConfiguration } from './git-environment.mjs';
import { temporaryDirectory } from './temporary-directory.mjs';

const script = join(import.meta.dirname, '..', 'startup-context.mjs');

const ROLE_TEXT = (/** @type {string} */ name) => `---\ndescription: The ${name}.\n---\n\n# ${name}\n`;
const ROLES = { specifier: 'node_modules/agentrite/roles/specifier.md', own: 'roles/own.md' };
const STANDARDS = 'node_modules/agentrite/standards.md';

/** @type {Record<string, string>} */
const FILES = {
  'process.md': 'p'.repeat(40),
  'standards.md': 's'.repeat(41),
  'templates/project/AGENTS.md': 'A{{role_wrapper_directories}}\n',
  'templates/project/CLAUDE.md': 'C{{standards}}\n',
  'roles/specifier.md': ROLE_TEXT('specifier'),
  'roles/own.md': ROLE_TEXT('own'),
};

/** @param {Record<string, string>} files */
const readerOf = (files) => (/** @type {string} */ path) => files[path];

/** @param {string} text */
const tokens = (text) => estimatedTokens(text);

test('estimatedTokens is the characters divided by 4, rounded up', () => {
  assert.equal(estimatedTokens(''), 0);
  assert.equal(estimatedTokens('a'), 1);
  assert.equal(estimatedTokens('abcd'), 1);
  assert.equal(estimatedTokens('abcde'), 2);
});

test('every harness of the kit has an entry of INSTRUCTION_FILES, and no other has one', () => {
  assert.deepEqual(Object.keys(INSTRUCTION_FILES).sort(), [...HARNESS_NAMES].sort());
});

test('the items of each harness are those of its start, in order, with the totals of their tokens', () => {
  const counts = startupCounts({ read: readerOf(FILES), standards: [STANDARDS], roles: ROLES });
  assert.deepEqual(
    counts.map((harness) => harness.name),
    HARNESS_NAMES,
  );
  for (const harness of HARNESSES) {
    const entry = counts.find((counted) => counted.name === harness.name);
    const { sessions } = /** @type {NonNullable<typeof entry>} */ (entry);
    assert.deepEqual(
      sessions.map((session) => session.role),
      ['specifier', 'own', undefined],
    );
    const specifier = sessions[0];
    const labels = specifier.start.items.map((item) => item.label);
    const wrapper = harness.wrappers.render({
      name: 'specifier',
      path: ROLES.specifier,
      description: 'The specifier.',
      parallelizable: false,
    });
    const { opening } = harness.start.role('specifier', ROLES.specifier);
    const instruction = {
      claude: 'CLAUDE.md',
      opencode: undefined,
      codex: harness.instructions.file,
      junie: harness.instructions.file,
      agy: harness.instructions.file,
      copilot: 'CLAUDE.md',
    }[harness.name];
    assert.deepEqual(labels, [
      ...(instruction === undefined ? [] : [instruction]),
      'process.md',
      STANDARDS,
      'AGENTS.md',
      opening === undefined ? 'wrapper of specifier' : 'opening words',
      ROLES.specifier,
    ]);
    const instructionTokens = specifier.start.items.find((item) => item.label === instruction)?.tokens;
    const kitPaths = instructionPaths([STANDARDS])
      .map((path) => `- ${path}\n`)
      .join('');
    const expectedInstruction = {
      claude: `C${STANDARDS}\n`,
      copilot: `C${STANDARDS}\n`,
      opencode: undefined,
      // What Codex gives the model: the value of developer_instructions, with no TOML around it.
      codex:
        'Before anything else, read the files below in the project root and follow them. ' +
        `They hold the project's process and its standards.\n\n${kitPaths}`,
    }[harness.name];
    if (['claude', 'codex', 'copilot'].includes(harness.name)) {
      assert.equal(instructionTokens, tokens(/** @type {string} */ (expectedInstruction)), harness.name);
    } else if (instruction !== undefined) {
      const { content } = harness.instructions.init({ found: false }, [STANDARDS], [harness.title]);
      assert.equal(instructionTokens, tokens(content ?? ''));
    }
    const roleItem = (/** @type {string} */ label) => specifier.start.items.find((item) => item.label === label);
    assert.equal(roleItem('process.md')?.tokens, tokens(FILES['process.md']));
    assert.equal(roleItem(STANDARDS)?.tokens, tokens(FILES['standards.md']));
    assert.equal(roleItem(ROLES.specifier)?.tokens, tokens(FILES['roles/specifier.md']));
    const started = opening ?? wrapper;
    assert.equal(roleItem(opening === undefined ? 'wrapper of specifier' : 'opening words')?.tokens, tokens(started));
    assert.equal(
      specifier.start.total,
      specifier.start.items.reduce((sum, item) => sum + item.tokens, 0),
    );
    if (opening === undefined) {
      assert.equal(specifier.subagent, undefined, `${harness.name} starts as the agent, with no second total`);
    } else {
      const items = /** @type {NonNullable<typeof specifier.subagent>} */ (specifier.subagent).items;
      assert.ok(items.some((item) => item.label === 'wrapper of specifier'));
      assert.ok(!items.some((item) => item.label === 'opening words'));
      assert.equal(specifier.subagent?.total, specifier.start.total - tokens(opening) + tokens(wrapper));
    }
    assert.equal(sessions[2].start.items.length, instruction === undefined ? 3 : 4, 'no role has no role file');
  }
  const opencode = counts.find((entry) => entry.name === 'opencode');
  assert.ok(!opencode?.sessions[2].start.items.some((item) => item.label.endsWith('opencode.json')));
});

test('a role is the file the revision names, and not in the kit where the revision does not name it', () => {
  const moved = {
    ...FILES,
    'agentrite.json': JSON.stringify({ roles: { specifier: 'extra-roles/specifier.md' } }),
    'extra-roles/specifier.md': ROLE_TEXT('specifier'),
  };
  const [claude] = startupCounts({ read: readerOf(moved), standards: [STANDARDS], roles: ROLES });
  assert.equal(claude.sessions[0].inKit, true);
  assert.ok(claude.sessions[0].start.items.some((item) => item.label === 'extra-roles/specifier.md'));
  assert.equal(claude.sessions[1].inKit, false, 'own is not named by that revision, though its file is there');
  const unnamed = { ...FILES, 'agentrite.json': JSON.stringify({ roles: {} }) };
  assert.equal(
    startupCounts({ read: readerOf(unnamed), standards: [STANDARDS], roles: ROLES })[0].sessions[0].inKit,
    false,
  );
  const [none] = startupCounts({ read: readerOf(FILES), standards: [STANDARDS], roles: ROLES });
  assert.equal(none.sessions[0].inKit, true, 'a revision with no agentrite.json takes the paths checked out');
});

test('a revision whose agentrite.json names no roles, or is not JSON, takes the roles checked out', () => {
  for (const manifest of ['{}', '{"standards": "x"}', '{not json']) {
    const files = { ...FILES, 'agentrite.json': manifest };
    const [claude] = startupCounts({ read: readerOf(files), standards: [STANDARDS], roles: ROLES });
    assert.deepEqual(
      claude.sessions.map((session) => session.inKit),
      [true, true, true],
      manifest,
    );
  }
});

test('developerInstructions reads the value of the string and its escapes', () => {
  const toml = 'developer_instructions = """\nA \\"q\\" \\\\ \\u0041 one \\\n    two\n"""\n';
  assert.equal(developerInstructions(toml), 'A "q" \\ A one two\n');
  assert.equal(developerInstructions('no string here'), 'no string here');
});

test('AGENTS.md is the template filled for the one harness, so another harness does not move it', () => {
  const claude = startupCounts({ read: readerOf(FILES), standards: [STANDARDS], roles: ROLES })[0];
  const agents = claude.sessions[2].start.items.find((item) => item.label === 'AGENTS.md');
  assert.equal(agents?.tokens, tokens('A* `.claude/agents/`\n'));
});

test('a role whose file is not there is shown as not in the kit, and the others are counted', () => {
  const { 'roles/specifier.md': _removed, ...without } = FILES;
  const [claude] = startupCounts({ read: readerOf(without), standards: [STANDARDS], roles: ROLES });
  assert.equal(claude.sessions[0].inKit, false);
  assert.equal(claude.sessions[1].inKit, true);
  const lines = startupLines([claude]);
  assert.ok(lines.includes('  specifier: not in the kit at this revision'), lines.join('\n'));
});

test('a file that is not there is shown as not there with 0 tokens', () => {
  const { 'process.md': _removed, ...without } = FILES;
  const [claude] = startupCounts({ read: readerOf(without), standards: [STANDARDS], roles: ROLES });
  const processItem = claude.sessions[2].start.items.find((item) => item.label === 'process.md');
  assert.deepEqual(processItem, { label: 'process.md', tokens: 0, missing: true });
  assert.ok(startupLines([claude]).includes('    process.md: not there, 0 tokens'));
});

test('a role whose front matter is not of the form is counted with an empty description, and says so', () => {
  const files = { ...FILES, 'roles/specifier.md': '# specifier\n' };
  const [claude] = startupCounts({ read: readerOf(files), standards: [STANDARDS], roles: ROLES });
  assert.equal(claude.sessions[0].inKit, true);
  assert.equal(claude.sessions[0].notes.length, 1);
  assert.ok(startupLines([claude]).some((line) => line.includes('description is empty')));
});

test('the lines name the wrapper in place of the opening words for a subagent', () => {
  const codex = startupCounts({ read: readerOf(FILES), standards: [STANDARDS], roles: ROLES }).find(
    (entry) => entry.name === 'codex',
  );
  const lines = startupLines([/** @type {NonNullable<typeof codex>} */ (codex)]);
  assert.ok(
    lines.some((line) => line.includes('as a subagent')),
    lines.join('\n'),
  );
});

test('parseStartupArgs takes a revision and a time, and refuses what is not the form', () => {
  assert.deepEqual(parseStartupArgs([]), { revision: 'HEAD', since: undefined });
  assert.deepEqual(parseStartupArgs(['v9.2.0']), { revision: 'v9.2.0', since: undefined });
  assert.equal(parseStartupArgs(['--since', '2028-02-29']).since, '2028-02-29T00:00:00Z');
  assert.ok(parseStartupArgs(['--since', '0001-01-01']).since !== undefined);
  assert.deepEqual(parseStartupArgs(['--since', '2026-11-01']), { revision: 'HEAD', since: '2026-11-01T00:00:00Z' });
  assert.deepEqual(parseStartupArgs(['v1', '--since', '2026-11-01T10:00:00+02:00']), {
    revision: 'v1',
    since: '2026-11-01T08:00:00Z',
  });
  for (const args of [
    ['one', 'two'],
    ['--unknown'],
    ['--since'],
    ['--since', '2026-11-01', '--since', '2026-11-02'],
    ['--since', 'yesterday'],
    ['--since', '2026-13-45'],
    ['--since', '2026-02-30'],
    ['--since', '2026-04-31T10:00:00Z'],
    ['--since', '2026-04-30T24:00:00Z'],
    ['--since', '2026-04-30T10:00:00.5Z'],
    ['--since', '2026-04-30T10:60:00Z'],
    ['--since', '2026-04-30T10:00:60Z'],
    ['--since', '2026-04-30T10:00:00+24:00'],
    ['--since', '2026-04-30T10:00:00+01:60'],
    ['--since', '2026-11-01T10:00:00'],
  ]) {
    assert.throws(() => parseStartupArgs(args), new RegExp(STARTUP_FORM.replace(/[[\]|]/g, '\\$&')), args.join(' '));
  }
});

const SINCE = '2026-11-01T00:00:00Z';

const RUN = {
  harness: 'claude-code',
  project: '/p',
  role: 'implementer',
  started: '2026-11-02T09:15:00Z',
  first_call_input_tokens: 100,
  reads_recorded: true,
  reads: [{ path: 'node_modules/agentrite/roles/implementer.md', whole: true, tokens: 10 }],
};

test('observedRuns takes the document of the contract and ignores a field it does not name', () => {
  const document = { version: 1, since: '2026-11-01T00:00:00Z', extra: 1, runs: [{ ...RUN, extra: true }] };
  const runs = observedRuns(JSON.stringify(document));
  assert.equal(runs.length, 1);
  assert.equal(runs[0].harness, 'claude-code');
});

test('observedRuns refuses what is not of the contract, naming it', () => {
  const refused = (/** @type {string} */ text, /** @type {RegExp} */ message) =>
    assert.throws(() => observedRuns(text), message);
  refused('not json', /did not print JSON/);
  refused('[]', /not an object/);
  refused(JSON.stringify({ version: 2, since: SINCE, runs: [] }), /version 2/);
  refused(JSON.stringify({ version: 1, runs: [] }), /`since`/);
  refused(JSON.stringify({ version: 1, since: 'not a date', runs: [] }), /`since`/);
  refused(JSON.stringify({ version: 1, since: SINCE, runs: [{ ...RUN, started: '2026-10-31T23:59:59Z' }] }), /run 1/);
  refused(JSON.stringify({ version: 1, since: SINCE, runs: [{ ...RUN, started: 'later' }] }), /run 1/);
  refused(JSON.stringify({ version: 1, since: '2026-02-30T00:00:00Z', runs: [] }), /`since`/);
  refused(
    JSON.stringify({ version: 1, since: SINCE, runs: [{ ...RUN, started: '2026-11-31T10:00:00Z' }] }),
    /not a time/,
  );
  const finer = (/** @type {string} */ since, /** @type {string} */ started) =>
    JSON.stringify({ version: 1, since, runs: [{ ...RUN, started }] });
  refused(finer('2026-11-01T00:00:00.000002Z', '2026-11-01T00:00:00.000001Z'), /at or after/);
  assert.equal(observedRuns(finer('2026-11-01T00:00:00.000001Z', '2026-11-01T00:00:00.000001Z')).length, 1);
  assert.equal(observedRuns(finer('2026-11-01T00:00:00.000001Z', '2026-11-01T00:00:00.000002Z')).length, 1);
  refused(JSON.stringify({ version: 1, since: SINCE, runs: {} }), /`runs`/);
  for (const field of ['harness', 'project', 'started', 'first_call_input_tokens', 'reads_recorded', 'reads', 'role']) {
    const { [field]: _removed, ...run } = RUN;
    refused(JSON.stringify({ version: 1, since: SINCE, runs: [run] }), new RegExp(`\`${field}\``));
  }
  refused(JSON.stringify({ version: 1, since: SINCE, runs: [{ ...RUN, reads: [{ path: 'a' }] }] }), /read 1/);
  const unrecorded = { ...RUN, reads_recorded: false };
  refused(JSON.stringify({ version: 1, since: SINCE, runs: [unrecorded] }), /`reads_recorded` is false/);
});

const ROLE_NAMES = ['specifier', 'implementer'];
const HARNESS_LIST = [
  { name: 'claude', mainSessionsUnderNoRole: false },
  { name: 'codex', mainSessionsUnderNoRole: true },
];
const PACKAGE_FILES = ['process.md', 'roles'];

/** @param {Record<string, unknown>} changes */
const run = (changes) => ({ ...RUN, ...changes });

test('median is the middle value, or the rounded mean of the two middle ones', () => {
  assert.equal(median([3, 1, 2]), 2);
  assert.equal(median([4, 1, 2, 3]), 3);
  assert.equal(median([1, 2]), 2);
  assert.equal(median([5]), 5);
});

test('observedSummary counts runs by harness and role, with the median of the first calls', () => {
  const runs = [
    run({ first_call_input_tokens: 10 }),
    run({ first_call_input_tokens: 30 }),
    run({ first_call_input_tokens: 20 }),
    run({ role: 'specifier', first_call_input_tokens: 5, reads: [] }),
    run({ role: null, first_call_input_tokens: 7, reads: [] }),
    run({ role: 'build', first_call_input_tokens: 9, reads: [] }),
    run({ role: null, project: '/other', first_call_input_tokens: 1, reads: [] }),
  ];
  const [claude] = observedSummary(runs, ROLE_NAMES, HARNESS_LIST, PACKAGE_FILES);
  assert.deepEqual(
    claude.roles.map(({ role, runs: count, median: middle }) => [role, count, middle]),
    [
      ['specifier', 1, 5],
      ['implementer', 3, 20],
      [null, 2, 8],
    ],
  );
});

test('observedSummary counts whole and partial reads, each file once on a line by its kit path', () => {
  const reads = [
    { path: 'node_modules/agentrite/process.md', whole: true, tokens: 10 },
    { path: 'process.md', whole: true, tokens: 10 },
    { path: 'process.md', whole: false, tokens: 3 },
    { path: 'AGENTS.md', whole: true, tokens: 7 },
    { path: 'node_modules/agentrite/README.md', whole: true, tokens: 4 },
    { path: 'src/other.js', whole: false, tokens: 2 },
    { path: '/etc/hosts', whole: true, tokens: 1 },
    { path: 'node_modules/agentrite/scripts/agentrite.mjs', whole: true, tokens: 50 },
  ];
  const [claude] = observedSummary([run({ reads })], ROLE_NAMES, HARNESS_LIST, PACKAGE_FILES);
  assert.deepEqual(claude.roles[0].reads, [
    { path: 'AGENTS.md', totals: { whole: { count: 1, tokens: 7 }, partial: { count: 0, tokens: 0 } } },
    { path: 'README.md', totals: { whole: { count: 1, tokens: 4 }, partial: { count: 0, tokens: 0 } } },
    { path: 'process.md', totals: { whole: { count: 2, tokens: 20 }, partial: { count: 1, tokens: 3 } } },
    { path: 'every other file', totals: { whole: { count: 2, tokens: 51 }, partial: { count: 1, tokens: 2 } } },
  ]);
});

test('observedSummary reads a harness as unrecorded when any run is, and keeps a harness of another name', () => {
  const runs = [run({}), run({ reads_recorded: false, reads: [] }), run({ harness: 'newcomer' })];
  const summary = observedSummary(runs, ROLE_NAMES, HARNESS_LIST, PACKAGE_FILES);
  assert.deepEqual(
    summary.map((entry) => [entry.name, entry.readsRecorded]),
    [
      ['claude', false],
      ['newcomer', true],
    ],
  );
});

test('observedSummary counts only the AGENTS.md of the project as its own line', () => {
  const reads = [
    { path: 'AGENTS.md', whole: true, tokens: 1 },
    { path: 'docs/AGENTS.md', whole: true, tokens: 2 },
  ];
  const [claude] = observedSummary([run({ reads })], ROLE_NAMES, HARNESS_LIST, PACKAGE_FILES);
  assert.deepEqual(
    claude.roles[0].reads.map((line) => [line.path, line.totals.whole.tokens]),
    [
      ['AGENTS.md', 1],
      ['every other file', 2],
    ],
  );
});

test('observedSummary keeps a name outside the list of harness-telemetry apart from the harness of the kit', () => {
  const harnesses = [{ name: 'agy', mainSessionsUnderNoRole: true }];
  const summary = observedSummary(
    [run({ harness: 'antigravity' }), run({ harness: 'agy' })],
    ROLE_NAMES,
    harnesses,
    PACKAGE_FILES,
  );
  assert.deepEqual(
    summary.map((entry) => [entry.name, entry.mainSessionsUnderNoRole, entry.roles[0].runs]),
    [
      ['agy', true, 1],
      ['agy', false, 1],
    ],
  );
});

test('observedSummary shows a run under the kit name of its harness, and an unknown name as it is', () => {
  const harnesses = [
    { name: 'claude', mainSessionsUnderNoRole: false },
    { name: 'agy', mainSessionsUnderNoRole: true },
  ];
  const runs = [run({}), run({ harness: 'antigravity' }), run({ harness: 'newcomer' })];
  const summary = observedSummary(runs, ROLE_NAMES, harnesses, PACKAGE_FILES);
  assert.deepEqual(
    summary.map((entry) => [entry.name, entry.mainSessionsUnderNoRole]),
    [
      ['claude', false],
      ['agy', true],
      ['newcomer', false],
    ],
  );
});

test('observedSummary marks a harness whose reads are not recorded, and one that counts under no role', () => {
  const runs = [
    run({}),
    run({ harness: 'codex', reads_recorded: false, reads: [] }),
    run({ harness: 'codex', role: null, reads_recorded: false, reads: [] }),
  ];
  const summary = observedSummary(runs, ROLE_NAMES, HARNESS_LIST, PACKAGE_FILES);
  assert.deepEqual(
    summary.map((entry) => [entry.name, entry.readsRecorded, entry.mainSessionsUnderNoRole]),
    [
      ['claude', true, false],
      ['codex', false, true],
    ],
  );
  assert.deepEqual(summary[1].roles[0].reads, []);
  const lines = observedLines(summary);
  assert.ok(lines.includes('  its reads are not recorded'), lines.join('\n'));
  assert.ok(lines.some((line) => line.includes('counted under no role')));
  assert.ok(lines.some((line) => line.includes('where it records one')));
});

// End to end

/**
 * @param {string} directory
 * @param {string[]} args
 */
function git(directory, ...args) {
  return execFileSync('git', ['-C', directory, ...args], {
    encoding: 'utf-8',
    env: {
      ...withoutGitEnvironmentConfiguration(process.env),
      GIT_AUTHOR_NAME: 'Test',
      GIT_AUTHOR_EMAIL: 'test@example.com',
      GIT_COMMITTER_NAME: 'Test',
      GIT_COMMITTER_EMAIL: 'test@example.com',
    },
  });
}

/**
 * @param {string} directory
 * @param {Record<string, string>} files
 * @param {string} message
 */
function commit(directory, files, message) {
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(directory, path)), { recursive: true });
    writeFileSync(join(directory, path), text);
  }
  git(directory, 'add', '-A');
  git(directory, 'commit', '-q', '-m', message);
}

/**
 * A repository whose first commit lacks the file of the role `own` and whose second holds it.
 *
 * @param {import('node:test').TestContext} context
 * @returns {string}
 */
function repository(context) {
  const directory = temporaryDirectory(context, 'startup-context');
  git(directory, 'init', '-q', '-b', 'master');
  const { 'roles/own.md': own, ...first } = FILES;
  const settings = { standards: STANDARDS, roles: ROLES, harnesses: HARNESS_NAMES };
  const base = {
    'agentrite.json': JSON.stringify(settings),
    'package.json': JSON.stringify({ files: ['process.md', 'roles'] }),
  };
  commit(directory, { ...base, ...first }, 'first');
  commit(directory, { 'roles/own.md': own, 'process.md': 'p'.repeat(400) }, 'second');
  return directory;
}

/**
 * @param {string} directory
 * @param {string[]} args
 * @param {string} path the `PATH` of the command
 */
function startup(directory, args, path = process.env.PATH ?? '') {
  return spawnSync('node', [script, ...args], {
    cwd: directory,
    encoding: 'utf-8',
    env: { ...withoutGitEnvironmentConfiguration(process.env), PATH: path },
  });
}

/**
 * A directory that holds a `harness-usage` that writes its arguments to `arguments` and then runs `body`.
 *
 * @param {import('node:test').TestContext} context
 * @param {string} body
 * @returns {{ path: string, arguments: string }}
 */
function standIn(context, body) {
  const directory = temporaryDirectory(context, 'harness-usage');
  const argumentsFile = join(directory, 'arguments');
  const executable = join(directory, 'harness-usage');
  writeFileSync(executable, `#!/bin/sh\necho "$@" > '${argumentsFile}'\n${body}\n`);
  chmodSync(executable, 0o755);
  return { path: `${directory}:${process.env.PATH}`, arguments: argumentsFile };
}

test('the command prints the statement, the counts at the revision and the need of --since', (context) => {
  const directory = repository(context);
  const { path } = standIn(context, 'echo "{}"');
  const second = startup(directory, [], path);
  assert.equal(second.status, 0, second.stderr);
  assert.ok(second.stdout.startsWith(STATEMENT), 'the statement comes first');
  assert.ok(second.stdout.indexOf(STATEMENT) < second.stdout.indexOf('claude'));
  assert.match(second.stdout, /own: \d+ tokens/);
  assert.match(second.stdout, /the observed data is printed with --since <time>/);
  const first = startup(directory, ['HEAD~1'], path);
  assert.equal(first.status, 0, first.stderr);
  assert.match(first.stdout, /own: not in the kit at this revision/);
  assert.notEqual(first.stdout, second.stdout);
});

test('process.md is counted as the characters of the file at the revision divided by 4', (context) => {
  const directory = repository(context);
  assert.match(startup(directory, ['HEAD~1']).stdout, /process\.md: 10 tokens/);
  assert.match(startup(directory, ['HEAD']).stdout, /process\.md: 100 tokens/);
});

/**
 * A directory that holds links to `node` and `git` and nothing else, as a `PATH` with no `harness-usage`.
 *
 * @param {import('node:test').TestContext} context
 * @returns {string}
 */
function binWithout(context) {
  const directory = temporaryDirectory(context, 'startup-context-bin');
  for (const command of ['node', 'git']) {
    const found = execFileSync('which', [command], { encoding: 'utf-8' }).trim();
    symlinkSync(found, join(directory, command));
  }
  return directory;
}

test('without harness-usage on the PATH it says harness-telemetry is not installed and exits 0', (context) => {
  const directory = repository(context);
  const result = startup(directory, ['--since', '2026-11-01'], binWithout(context));
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /harness-telemetry is not installed/);
  assert.match(result.stdout, /own: \d+ tokens/);
});

test('with a stand-in harness-usage it prints the observed data and gives it reads --since <time>', (context) => {
  const directory = repository(context);
  const inRole = { ...RUN, role: 'specifier', reads: [{ path: 'roles/specifier.md', whole: true, tokens: 10 }] };
  const document = JSON.stringify({ version: 1, since: SINCE, runs: [inRole] });
  const stub = standIn(context, `cat <<'EOF'\n${document}\nEOF`);
  const result = startup(directory, ['--since', '2026-11-01'], stub.path);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /specifier: 1 runs, median first call 100 tokens/);
  assert.match(result.stdout, /roles\/specifier\.md: 1 whole \(10 tokens\)/);
  const given = spawnSync('cat', [stub.arguments], { encoding: 'utf-8' }).stdout.trim();
  assert.equal(given, 'reads --since 2026-11-01T00:00:00Z');
});

test('a harness-usage that fails or prints another version gives the counts and a line naming it', (context) => {
  const directory = repository(context);
  const failure = standIn(context, 'echo "no database" >&2\nexit 1');
  const failing = startup(directory, ['--since', '2026-11-01'], failure.path);
  assert.equal(failing.status, 0, failing.stderr);
  assert.match(failing.stdout, /status 1: no database/);
  assert.match(failing.stdout, /own: \d+ tokens/);
  const other = standIn(context, `echo '{"version":2,"runs":[]}'`);
  const versioned = startup(directory, ['--since', '2026-11-01'], other.path);
  assert.equal(versioned.status, 0, versioned.stderr);
  assert.match(versioned.stdout, /no observed data: .*version 2/);
});

test('without --since and without harness-usage it says harness-telemetry is not installed', (context) => {
  const directory = repository(context);
  const result = startup(directory, [], binWithout(context));
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /harness-telemetry is not installed/);
});

test('a document of more than a mebibyte is read, and a harness-usage ended by a signal is named', (context) => {
  const directory = repository(context);
  const big = { ...RUN, role: 'specifier', reads: [], reads_recorded: false, project: 'p'.repeat(1_300_000) };
  const bigStub = standIn(context, `cat <<'EOF'\n${JSON.stringify({ version: 1, since: SINCE, runs: [big] })}\nEOF`);
  const read = startup(directory, ['--since', '2026-11-01'], bigStub.path);
  assert.equal(read.status, 0, read.stderr);
  assert.match(read.stdout, /specifier: 1 runs/);
  const killed = startup(directory, ['--since', '2026-11-01'], standIn(context, 'kill -9 $$').path);
  assert.equal(killed.status, 0, killed.stderr);
  assert.match(killed.stdout, /was ended by SIGKILL/);
});

test('an empty entry of the PATH finds the harness-usage of the working directory', (context) => {
  const directory = repository(context);
  const executable = join(directory, 'harness-usage');
  writeFileSync(
    executable,
    `#!/bin/sh\necho '${JSON.stringify({ version: 1, since: SINCE, runs: [{ ...RUN, role: 'specifier' }] })}'\n`,
  );
  chmodSync(executable, 0o755);
  const result = startup(directory, ['--since', '2026-11-01'], `${binWithout(context)}:`);
  assert.equal(result.status, 0, result.stderr);
  assert.doesNotMatch(result.stdout, /not installed/);
  assert.match(result.stdout, /median first call 100 tokens/);
});

test('observedRuns takes times with a fraction of a second', () => {
  const runs = observedRuns(
    JSON.stringify({
      version: 1,
      since: '2026-11-01T00:00:00.000Z',
      runs: [{ ...RUN, started: '2026-11-02T09:15:00.5Z' }],
    }),
  );
  assert.equal(runs.length, 1);
});

test('with no PATH set the working directory is not searched for harness-usage', (context) => {
  const directory = repository(context);
  const executable = join(directory, 'harness-usage');
  writeFileSync(executable, '#!/bin/sh\necho {}\n');
  chmodSync(executable, 0o755);
  const { PATH: _removed, ...environment } = withoutGitEnvironmentConfiguration(process.env);
  const result = spawnSync(process.execPath, [script], { cwd: directory, encoding: 'utf-8', env: environment });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /harness-telemetry is not installed/);
});

test('a harness-usage that fails with no reason gives the status and no colon', (context) => {
  const directory = repository(context);
  const result = startup(directory, ['--since', '2026-11-01'], standIn(context, 'exit 3').path);
  assert.match(result.stdout, /exited with status 3\n/);
});

test('without --since it runs no harness-usage', (context) => {
  const directory = repository(context);
  const stub = standIn(context, 'echo "{}"');
  const result = startup(directory, [], stub.path);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(spawnSync('test', ['-e', stub.arguments]).status, 1, 'the stand-in was not run');
});

test('a revision that names no commit exits 1, and wrong arguments exit 2', (context) => {
  const directory = repository(context);
  const unknown = startup(directory, ['no-such-revision']);
  assert.equal(unknown.status, 1);
  assert.match(unknown.stderr, /no-such-revision/);
  assert.equal(startup(directory, ['--bogus']).status, 2);
  assert.equal(startup(directory, ['a', 'b']).status, 2);
});

test('an agentrite.json or package.json that is not of the form exits 1, naming the key', (context) => {
  const directory = repository(context);
  writeFileSync(join(directory, 'agentrite.json'), JSON.stringify({ standards: STANDARDS }));
  const noRoles = startup(directory, []);
  assert.equal(noRoles.status, 1);
  assert.match(noRoles.stderr, /agentrite\.json has no `roles`/);
  writeFileSync(join(directory, 'agentrite.json'), JSON.stringify({ roles: ROLES }));
  const noStandards = startup(directory, []);
  assert.equal(noStandards.status, 1);
  assert.match(noStandards.stderr, /agentrite\.json has no `standards` that is a path or a list of one or more paths/);
  writeFileSync(join(directory, 'agentrite.json'), JSON.stringify({ standards: STANDARDS, roles: ROLES }));
  writeFileSync(join(directory, 'package.json'), '{}');
  const noFiles = startup(directory, []);
  assert.equal(noFiles.status, 1);
  assert.match(noFiles.stderr, /package\.json has no list of strings `files`/);
});

test('outside the root of a git repository that holds agentrite.json it exits 1', (context) => {
  const directory = temporaryDirectory(context, 'startup-context-empty');
  assert.equal(startup(directory, []).status, 1);
});

// Unit 0200, R2: `standards` in either form, each file an item of its own.

test('two standards files are two items, in their order', () => {
  const files = { ...FILES, 'docs/house.md': 'h'.repeat(81) };
  const standards = ['docs/house.md', STANDARDS];
  const [claude] = startupCounts({ read: readerOf(files), standards, roles: ROLES });
  const { items } = claude.sessions[0].start;
  const labels = items.map((item) => item.label);
  assert.deepEqual(labels.slice(1, 5), ['process.md', 'docs/house.md', STANDARDS, 'AGENTS.md']);
  assert.deepEqual(items.slice(2, 4).map((item) => item.tokens), [21, 11]);
});

test('the standards of agentrite.json are taken as a string and as a list', (context) => {
  const directory = repository(context);
  for (const standards of [STANDARDS, [STANDARDS]]) {
    writeFileSync(join(directory, 'agentrite.json'), JSON.stringify({ standards, roles: ROLES }));
    const result = startup(directory, []);
    assert.equal(result.status, 0, result.stderr);
    assert.ok(result.stdout.includes(`    ${STANDARDS}: 11 tokens`), result.stdout);
  }
  for (const standards of [5, [], ['a.md', 5]]) {
    writeFileSync(join(directory, 'agentrite.json'), JSON.stringify({ standards, roles: ROLES }));
    const result = startup(directory, []);
    assert.equal(result.status, 1, JSON.stringify(standards));
    assert.match(result.stderr, /no `standards` that is a path or a list of one or more paths/);
  }
});
