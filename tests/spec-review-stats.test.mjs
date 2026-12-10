import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import {
  SPEC_REVIEW_KINDS,
  STATS_FORM,
  approvalIndex,
  countedReviews,
  findingsFilePath,
  findingsOfFile,
  growthOf,
  isInstant,
  labelsOfEntry,
  parseStatsArgs,
  periodLines,
  periodSummary,
  periodsOf,
  unitLine,
  wordCount,
} from '../spec-review-stats.mjs';
import { withoutGitEnvironmentConfiguration } from './git-environment.mjs';
import { temporaryDirectory } from './temporary-directory.mjs';

const script = join(import.meta.dirname, '..', 'spec-review-stats.mjs');

/** @param {number[]} labels */
const reviewOfLabels = (labels) => ({ findings: labels.map((label) => ({ label, kind: null })) });

/**
 * @param {string} directory
 * @param {string} firstReview
 * @param {[number, string | null][][]} reviews the findings of each review, as label and kind
 * @param {number | null} growth
 */
function unitOf(directory, firstReview, reviews, growth = null) {
  return {
    directory,
    status: 'implemented',
    firstReview,
    reviews: reviews.map((findings) => ({
      fresh: findings.map(([label, kind]) => ({ label, kind })),
      again: 0,
    })),
    firstWords: growth === null ? null : 100,
    approvalWords: growth === null ? null : 100 + growth,
    growth,
  };
}

// R2, R6

test('findingsOfFile reads the headings of each form the reviews use, in their order', () => {
  const file = [
    '### F1. Contradiction',
    'Text.',
    '## F2: Missing decision',
    'Text.',
    '### F3: Scope',
    'Text.',
    '## F4 Plan detail in the spec',
    '',
  ].join('\n');
  assert.deepEqual(
    findingsOfFile(file).map(({ label }) => label),
    [1, 2, 3, 4],
  );
});

test('findingsOfFile gives the first kind a section names, in any letter case and whatever its place', () => {
  const file = [
    '### F1. A requirement is left open',
    'This is a missing decision between two readings.',
    '### F2. Contradiction and missing decision',
    'Text.',
    '### F3. Something else',
    'Text that names no kind.',
  ].join('\n');
  assert.deepEqual(findingsOfFile(file), [
    { label: 1, kind: 'Missing decision' },
    { label: 2, kind: 'Contradiction' },
    { label: 3, kind: 'unlabelled' },
  ]);
});

test('findingsOfFile keeps a sub-heading inside the section, and not the text of the next finding', () => {
  const file = [
    '## F1: Something',
    '#### Detail',
    'The sub-heading names the scope of it.',
    '## F2: Contradiction',
    'Text.',
  ].join('\n');
  assert.deepEqual(findingsOfFile(file), [
    { label: 1, kind: 'Scope' },
    { label: 2, kind: 'Contradiction' },
  ]);
  const unnamed = '### F1. Plain\nText.\n### F2. Scope\n';
  assert.equal(findingsOfFile(unnamed)[0].kind, 'unlabelled');
});

test('findingsOfFile skips a later heading of a label already given, and gives none without findings', () => {
  const file = '### F1. Scope\nText.\n### F1. Contradiction\nText.\n';
  assert.deepEqual(findingsOfFile(file), [{ label: 1, kind: 'Scope' }]);
  assert.deepEqual(findingsOfFile('# Review\n\nNo findings.\n'), []);
});

test('labelsOfEntry gives the labels an entry names, with ranges', () => {
  assert.deepEqual(labelsOfEntry('found F1 to F8 in it'), [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual(labelsOfEntry('reported F6 and F7'), [6, 7]);
  assert.deepEqual(labelsOfEntry('reported F2, F4, F10 and F15'), [2, 4, 10, 15]);
  assert.deepEqual(labelsOfEntry('reported no new findings'), []);
});

test('findingsFilePath gives the file of the unit and none of another unit or of a deeper path', () => {
  const directory = '0156-statistics-of-the-spec-reviews';
  const own = `saved \`.reviews/${directory}/spec-2026-12-10T101010Z-opus.md\``;
  assert.equal(findingsFilePath(own, directory), `.reviews/${directory}/spec-2026-12-10T101010Z-opus.md`);
  assert.equal(findingsFilePath('saved `.reviews/0001-other/spec-1.md`', directory), null);
  assert.equal(findingsFilePath(`saved \`.reviews/${directory}/deeper/spec-1.md\``, directory), null);
  assert.equal(findingsFilePath('names no file', directory), null);
});

test('countedReviews counts what an earlier review did not give as new', () => {
  const counted = countedReviews([reviewOfLabels([1, 2, 3, 4, 5]), reviewOfLabels([2, 6]), reviewOfLabels([])]);
  assert.deepEqual(
    counted.map(({ fresh }) => fresh.length),
    [5, 1, 0],
  );
  assert.deepEqual(
    counted.map(({ again }) => again),
    [0, 1, 0],
  );
});

test('countedReviews counts all findings of a later review that numbered afresh as new', () => {
  const counted = countedReviews([reviewOfLabels([1, 2, 3, 4, 5]), reviewOfLabels([1, 2, 3])]);
  assert.deepEqual(
    counted.map(({ fresh }) => fresh.length),
    [5, 3],
  );
  assert.deepEqual(
    counted.map(({ again }) => again),
    [0, 0],
  );
});

test('wordCount counts the runs of what is not white space', () => {
  assert.equal(wordCount('  one two\n\tthree  '), 3);
  assert.equal(wordCount(''), 0);
});

test('growthOf gives the percent, and none where a count is unknown', () => {
  assert.equal(growthOf(100, 131), 31);
  assert.equal(growthOf(null, 131), null);
  assert.equal(growthOf(100, null), null);
});

test('approvalIndex is the first approval after the first review, and -1 where there is none', () => {
  const entries = [
    { author: 'human', text: 'approved the spec. The status is `approved`' },
    { author: 'Claude', text: 'reviewed' },
    { author: 'human', text: 'asked for a change' },
    { author: 'human', text: 'approved the spec. The status is `approved`' },
  ];
  assert.equal(approvalIndex(entries, 1), 3);
  assert.equal(approvalIndex(entries.slice(0, 3), 1), -1);
});

// R4

test('isInstant holds for the form of an entry and for a date that exists', () => {
  assert.ok(isInstant('2026-12-10T11:11:09Z'));
  for (const value of ['2026-12-10', '2026-12-10T11:11:09', '2026-02-30T11:11:09Z', '2026-12-10T25:11:09Z']) {
    assert.ok(!isInstant(value), value);
  }
});

test('parseStatsArgs sorts the instants and drops duplicates', () => {
  const { splits } = parseStatsArgs(['--split', '2026-12-10T21:09:25Z', '--split', '2026-12-10T11:11:09Z']);
  assert.deepEqual(splits, ['2026-12-10T11:11:09Z', '2026-12-10T21:09:25Z']);
  assert.deepEqual(parseStatsArgs(['--split=2026-12-10T11:11:09Z', '--split=2026-12-10T11:11:09Z']).splits.length, 1);
  assert.deepEqual(parseStatsArgs([]).splits, []);
});

test('parseStatsArgs throws a message that ends in the form for what it does not take', () => {
  for (const args of [['--bogus'], ['extra'], ['--split'], ['--split', '--bogus'], ['--split', '2026-12-10']]) {
    assert.throws(
      () => parseStatsArgs(args),
      (error) => error.message.endsWith(STATS_FORM),
      args.join(' '),
    );
  }
});

// R3

test('periodsOf divides the units by the instant of their first review, a split starting a period', () => {
  const units = [
    unitOf('0001-a', '2026-12-10T10:00:00Z', [[[1, null]]]),
    unitOf('0002-b', '2026-12-10T11:11:09Z', [[[1, null]]]),
    unitOf('0003-c', '2026-12-10T15:00:00Z', [[[1, null]]]),
    unitOf('0004-d', '2026-12-10T21:09:25Z', [[[1, null]]]),
  ];
  const periods = periodsOf(units, ['2026-12-10T11:11:09Z', '2026-12-10T21:09:25Z']);
  assert.deepEqual(
    periods.map(({ from, to, units: held }) => [from, to, held.map(({ directory }) => directory)]),
    [
      [null, '2026-12-10T11:11:09Z', ['0001-a']],
      ['2026-12-10T11:11:09Z', '2026-12-10T21:09:25Z', ['0002-b', '0003-c']],
      ['2026-12-10T21:09:25Z', null, ['0004-d']],
    ],
  );
  assert.equal(periodsOf(units, []).length, 1);
  assert.deepEqual(
    periodsOf(units, ['2026-12-10T11:11:09Z', '2030-01-01T00:00:00Z']).map(({ to }) => to),
    ['2026-12-10T11:11:09Z', '2030-01-01T00:00:00Z'],
  );
});

const unitsOfThree = [
  unitOf(
    '0001-a',
    '2026-12-10T10:00:00Z',
    [
      [
        [1, 'Contradiction'],
        [2, 'Scope'],
      ],
      [[3, 'Scope']],
      [
        [4, 'Scope'],
        [5, null],
      ],
    ],
    20,
  ),
  unitOf(
    '0002-b',
    '2026-12-10T10:01:00Z',
    [
      [
        [1, 'Missing decision'],
        [2, 'unlabelled'],
        [3, 'Scope'],
        [4, 'Scope'],
      ],
    ],
    50,
  ),
  unitOf('0003-c', '2026-12-10T10:02:00Z', [[], [[1, null]]], null),
];

test('periodSummary gives the means, the later reviews, the growth and the kinds of a period', () => {
  const summary = periodSummary(unitsOfThree);
  assert.equal(summary.units, 3);
  assert.equal(summary.reviews, 2);
  assert.equal(summary.newFindings, 10 / 3);
  assert.equal(summary.firstReview, 2);
  assert.equal(summary.secondReview, 2 / 3);
  assert.equal(summary.laterReviews, 1);
  assert.equal(summary.laterNewFindings, 2);
  assert.equal(summary.growthUnits, 2);
  assert.equal(summary.growthMean, 35);
  assert.equal(summary.growthLeast, 20);
  assert.equal(summary.growthGreatest, 50);
  assert.equal(summary.kindedFindings, 8);
  assert.equal(summary.unkindedFindings, 2);
  assert.equal(summary.kinds.find(({ kind }) => kind === 'Scope').count, 5);
  assert.equal(summary.kinds.find(({ kind }) => kind === 'Plan detail').count, 0);
});

test('periodLines writes the block of a period with the means to one decimal and the shares as whole percent', () => {
  const lines = periodLines({ from: null, to: '2026-12-10T11:11:09Z', units: unitsOfThree });
  assert.equal(lines[0], 'Period from the start to 2026-12-10T11:11:09Z');
  assert.ok(lines.includes('  Units: 3'));
  assert.ok(lines.includes('  Spec reviews per unit: 2.0'));
  assert.ok(lines.includes('  New findings of the second review per unit: 0.7'));
  assert.ok(lines.includes('  New findings of a later review: 2.0, over 1 reviews'));
  assert.ok(lines.includes('  Growth of the spec: +35%, from +20% to +50%, over 2 units'));
  assert.ok(lines.includes('  Kinds of the 8 new findings that have a kind:'));
  assert.ok(lines.includes('    Scope: 5, 63%'));
  assert.ok(lines.includes('    Plan detail: 0, 0%'));
  assert.ok(lines.includes('  New findings without a kind: 2'));
  assert.ok(lines.includes('  New findings per unit: 3.3'));
});

test('periodLines says none where a period has no later review, no growth and no kind', () => {
  const lines = periodLines({
    from: '2026-12-10T11:11:09Z',
    to: null,
    units: [unitOf('0001-a', 'x', [[[1, null]]])],
  });
  assert.equal(lines[0], 'Period from 2026-12-10T11:11:09Z to now');
  assert.ok(lines.includes('  New findings of a later review: none, over 0 reviews'));
  assert.ok(lines.includes('  Growth of the spec: none, over 0 units'));
  assert.ok(lines.includes('    Contradiction: 0, 0%'));
});

test('unitLine gives the reviews, the findings and the words, with the growth where there is one', () => {
  const grown = {
    ...unitOf(
      '0148-a',
      'x',
      [
        [
          [1, null],
          [2, null],
        ],
        [[3, null]],
      ],
      31,
    ),
    firstWords: 1210,
    approvalWords: 1585,
  };
  assert.equal(
    unitLine({ ...grown, growth: 30.99 }),
    '0148-a: 2 spec reviews, new 2 1, again 0, words 1210 to 1585 (+31%), implemented',
  );
  const notApproved = { ...unitOf('0150-b', 'x', [[[1, null]]]), firstWords: 1210, status: 'approved' };
  assert.equal(unitLine(notApproved), '0150-b: 1 spec review, new 1, again 0, words 1210 to ?, approved');
});

test('SPEC_REVIEW_KINDS is the kinds of "What you look for" of the spec-reviewer role, in their order', () => {
  const role = readFileSync(new URL('../roles/spec-reviewer.md', import.meta.url), 'utf-8');
  const section = role.split('## What you look for')[1].split(/\n## /)[0];
  const kinds = [...section.matchAll(/^\* \*\*([^*]+)\*\*/gm)].map(([, kind]) => kind);
  assert.deepEqual(SPEC_REVIEW_KINDS, kinds);
});

// R1, R3, R4, R6: end to end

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
 * @param {string} repository
 * @param {string} directory
 * @param {string} text
 * @param {string} message
 */
function commitFile(repository, directory, text, message) {
  const path = join(repository, 'changes', directory, 'spec.md');
  writeFileSync(path, text);
  git(repository, 'add', '-A');
  git(repository, 'commit', '-q', '-m', message);
}

/**
 * Adds a unit to the repository: a spec, a spec review, a grown spec and, where `approved`, the approval.
 */
function addUnit(repository, directory, { reviewAt, entry, approved }) {
  mkdirSync(join(repository, 'changes', directory), { recursive: true });
  const status = approved ? 'implemented' : 'approved';
  const front = `---\nkind: feature\nstatus: ${status}\ntimestamp: 2026-12-01T00:00:00Z\n---\n`;
  const head = `${front}\n# ${directory}\n\n## Log\n\n`;
  const record = join(repository, 'changes', directory, 'record.md');
  commitFile(repository, directory, 'one two three four five six seven eight nine ten\n', `add ${directory}`);
  writeFileSync(record, `${head}- ${reviewAt} [Test, p/m] as the spec-reviewer, ${entry}\n`);
  commitFile(repository, directory, 'one two three four five six seven eight nine ten\n', `review ${directory}`);
  commitFile(
    repository,
    directory,
    'one two three four five six seven eight nine ten eleven twelve\n',
    `grow ${directory}`,
  );
  if (!approved) return;
  writeFileSync(
    record,
    `${head}- ${reviewAt} [Test, p/m] as the spec-reviewer, ${entry}\n` +
      '- 2026-12-10T23:00:00Z [human] approved the spec. The status is `approved`\n',
  );
  commitFile(
    repository,
    directory,
    'one two three four five six seven eight nine ten eleven twelve\n',
    `approve ${directory}`,
  );
}

function makeRepository(testContext) {
  const repository = temporaryDirectory(testContext, 'spec-review-stats');
  git(repository, 'init', '-q', '-b', 'master');
  writeFileSync(join(repository, '.gitignore'), '.reviews/\n');
  const withFile = '0001-before';
  const without = '0003-without-file';
  addUnit(repository, withFile, { reviewAt: '2026-12-10T10:00:00Z', entry: 'found F1 to F2.', approved: true });
  const secondDirectory = '0002-after';
  const findingsDirectory = join(repository, '.reviews', secondDirectory);
  mkdirSync(findingsDirectory, { recursive: true });
  writeFileSync(join(findingsDirectory, 'spec-1.md'), '### F1. Contradiction\nText.\n### F2: Scope\nText.\n');
  addUnit(repository, secondDirectory, {
    reviewAt: '2026-12-10T12:00:00Z',
    entry: `saved \`.reviews/${secondDirectory}/spec-1.md\`.`,
    approved: true,
  });
  addUnit(repository, without, { reviewAt: '2026-12-10T13:00:00Z', entry: 'found F1 to F3.', approved: false });
  return repository;
}

test('the command prints a line for each unit and a block for each period, and writes nothing', (testContext) => {
  const repository = makeRepository(testContext);
  const before = git(repository, 'status', '--porcelain', '--ignored');
  const result = spawnSync(process.execPath, [script, '--split', '2026-12-10T11:00:00Z'], {
    cwd: repository,
    encoding: 'utf-8',
  });
  assert.equal(result.status, 0, result.stderr);
  const lines = result.stdout.split('\n');
  assert.ok(
    lines.includes('0001-before: 1 spec review, new 2, again 0, words 10 to 12 (+20%), implemented'),
    result.stdout,
  );
  assert.ok(
    lines.includes('0002-after: 1 spec review, new 2, again 0, words 10 to 12 (+20%), implemented'),
    result.stdout,
  );
  assert.ok(lines.includes('0003-without-file: 1 spec review, new 3, again 0, words 10 to ?, approved'), result.stdout);
  assert.ok(lines.includes('Period from the start to 2026-12-10T11:00:00Z'), result.stdout);
  assert.ok(lines.includes('Period from 2026-12-10T11:00:00Z to now'), result.stdout);
  assert.ok(lines.includes('  Units: 1') && lines.includes('  Units: 2'), result.stdout);
  assert.ok(lines.includes('    Contradiction: 1, 50%'), result.stdout);
  assert.ok(lines.includes('  New findings without a kind: 3'), result.stdout);
  assert.equal(git(repository, 'status', '--porcelain', '--ignored'), before);
});

test('the command gives one period without --split', (testContext) => {
  const repository = makeRepository(testContext);
  const result = spawnSync(process.execPath, [script], { cwd: repository, encoding: 'utf-8' });
  assert.equal(result.status, 0, result.stderr);
  assert.ok(result.stdout.includes('Period from the start to now'));
  assert.ok(result.stdout.includes('  Units: 3'));
});

test('the command exits 2 with the form for a bad option, --split without a value and a bad instant', () => {
  for (const args of [['--bogus'], ['--split'], ['--split', '2026-12-10']]) {
    const result = spawnSync(process.execPath, [script, ...args], { cwd: import.meta.dirname, encoding: 'utf-8' });
    assert.equal(result.status, 2, args.join(' '));
    assert.ok(result.stderr.includes(STATS_FORM), result.stderr);
  }
});

test('the command exits 1 outside the root of a git repository that holds changes/', (testContext) => {
  const repository = makeRepository(testContext);
  const empty = temporaryDirectory(testContext, 'spec-review-stats-empty');
  git(empty, 'init', '-q', '-b', 'master');
  const places = [temporaryDirectory(testContext, 'spec-review-stats-plain'), join(repository, 'changes'), empty];
  for (const cwd of places) {
    const result = spawnSync(process.execPath, [script], { cwd, encoding: 'utf-8' });
    assert.equal(result.status, 1, cwd);
    assert.ok(
      result.stderr.startsWith('spec-review-stats: run it at the root of a git repository that holds changes/'),
      result.stderr,
    );
  }
});
