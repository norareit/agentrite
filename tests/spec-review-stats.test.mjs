import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, symlinkSync, readFileSync, writeFileSync } from 'node:fs';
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
  percentWithSign,
  periodLines,
  periodSummary,
  periodsOf,
  unitLine,
  wordCount,
} from '../spec-review-stats.mjs';
import { logEntry } from '../scripts/agentrite-log.mjs';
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

test('findingsOfFile takes the kind named first in the text and not the first of the role', () => {
  assert.deepEqual(findingsOfFile('### F1. Scope and contradiction\nText.\n'), [{ label: 1, kind: 'Scope' }]);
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
  assert.deepEqual(labelsOfEntry('Returned `F1` through `F4` in `.reviews/0001-a/spec-1.md`.'), [1, 2, 3, 4]);
});

test('labelsOfEntry leaves out the labels of a sentence that says which findings were checked', () => {
  const text =
    'Checked prior findings F1 to F8. Findings F9 to F13 are in `.reviews/0116-a/spec-1.md`. Did not check F2.';
  assert.deepEqual(labelsOfEntry(text), [2, 9, 10, 11, 12, 13]);
  const verification = 'The verification of F8 and F10 to F14 and findings F15 to F17 are in `.reviews/a/b.md`.';
  assert.deepEqual(labelsOfEntry(verification), [15, 16, 17]);
  assert.deepEqual(labelsOfEntry('Checked F3, F4 and F8. Finding F9 is in `.reviews/a/b.md`.'), [9]);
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
  assert.equal(growthOf(0, 10), null);
  assert.equal(growthOf(100, 96), -4);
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
  for (const value of [
    '2026-12-10T11:11:09.000Z',
    '-2026-12-10T11:11:09Z',
    '2026-12-10',
    '2026-12-10T11:11:09',
    '2026-02-30T11:11:09Z',
    '2026-12-10T25:11:09Z',
  ]) {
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
  assert.equal(summary.secondReviews, 2);
  assert.equal(summary.secondNewFindings, 1);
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

test('percentWithSign writes a whole percent with its sign', () => {
  assert.equal(percentWithSign(31.4), '+31%');
  assert.equal(percentWithSign(-3.6), '-4%');
  assert.equal(percentWithSign(0), '+0%');
  assert.equal(percentWithSign(-0.2), '+0%');
});

test('periodLines writes the block of a period with the means to one decimal and the shares as whole percent', () => {
  const lines = periodLines({ from: null, to: '2026-12-10T11:11:09Z', units: unitsOfThree });
  assert.deepEqual(lines, [
    'Period from the start to 2026-12-10T11:11:09Z',
    '  Units: 3',
    '  Spec reviews per unit: 2.0',
    '  New findings per unit: 3.3',
    '  New findings of the first review per unit: 2.0',
    '  New findings of a second review: 1.0, over 2 reviews',
    '  New findings of a later review: 2.0, over 1 review',
    '  Growth of the spec: +35%, from +20% to +50%, over 2 units',
    '  Kinds of the 8 new findings that have a kind:',
    '    Contradiction: 1, 13%',
    '    Uncheckable requirement: 0, 0%',
    '    Missing decision: 1, 13%',
    '    Plan detail: 0, 0%',
    '    Stale rationale: 0, 0%',
    '    Unfounded statement: 0, 0%',
    '    Unrecorded exception: 0, 0%',
    '    Scope: 5, 63%',
    '    unlabelled: 1, 13%',
    '  New findings without a kind: 2',
  ]);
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

const SPEC_AT_FIRST_REVIEW = 'one two three four five six seven eight nine ten\n';
const SPEC_AT_APPROVAL = `${SPEC_AT_FIRST_REVIEW.trim()} eleven twelve\n`;
// The specs of the commits that add the entries around the first review and the approval hold other words than the
// specs read there, so that a count read at another commit is another.
const SPEC_WITH_FIRST_REVIEW = `${SPEC_AT_FIRST_REVIEW.trim()} eleven\n`;
const SPEC_WITH_NOTE = `${SPEC_AT_APPROVAL.trim()} a b\n`;
const SPEC_WITH_STATEMENT = `${SPEC_AT_APPROVAL.trim()} a b c\n`;
const SPEC_AFTER_APPROVAL = `${SPEC_AT_APPROVAL.trim()} thirteen fourteen fifteen sixteen seventeen eighteen\n`;

/**
 * Adds a unit to the repository, a commit at each step: a spec of 10 words, the first review, the spec grown to 12
 * words, the later reviews, an entry of another author that says approved, the approval of the human and a spec grown
 * to 18 words, so that a count of the words read at another commit is another.
 *
 * @param {string} repository
 * @param {string} directory
 * @param {{ reviews: { at: string, entry: string }[], approved: boolean }} unit
 */
function addUnit(repository, directory, { reviews, approved }) {
  mkdirSync(join(repository, 'changes', directory), { recursive: true });
  const status = approved ? 'implemented' : 'approved';
  const front = `---\nkind: feature\nstatus: ${status}\ntimestamp: 2026-12-01T00:00:00Z\n---\n`;
  const record = join(repository, 'changes', directory, 'record.md');
  let log = `${front}\n# ${directory}\n\n## Log\n\n`;
  const append = (entry, spec, message) => {
    log += `${entry}\n`;
    writeFileSync(record, log);
    commitFile(repository, directory, spec, `${message} ${directory}`);
  };
  const review = ({ at, entry }) => `- ${at} [Test, p/m] as the spec-reviewer, ${entry}`;
  commitFile(repository, directory, SPEC_AT_FIRST_REVIEW, 'add');
  append(review(reviews[0]), SPEC_WITH_FIRST_REVIEW, 'review');
  commitFile(repository, directory, SPEC_AT_APPROVAL, 'grow');
  for (const later of reviews.slice(1)) append(review(later), SPEC_AT_APPROVAL, 'review again');
  if (!approved) return;
  append(
    '- 2026-12-10T22:00:00Z [Test, p/m] as the specifier, noted that the status is approved',
    SPEC_WITH_NOTE,
    'note',
  );
  append('- 2026-12-10T22:30:00Z [Test, p/m] said it. The status is `approved`', SPEC_WITH_STATEMENT, 'say');
  append('- 2026-12-10T23:00:00Z [human] approved the spec. The status is `approved`', SPEC_AT_APPROVAL, 'approve');
  commitFile(repository, directory, SPEC_AFTER_APPROVAL, 'grow after the approval of');
}

function makeRepository(testContext) {
  const repository = temporaryDirectory(testContext, 'spec-review-stats');
  git(repository, 'init', '-q', '-b', 'master');
  writeFileSync(join(repository, '.gitignore'), '.reviews/\n');
  addUnit(repository, '0001-before', {
    reviews: [{ at: '2026-12-10T10:00:00Z', entry: 'found F1 to F2.' }],
    approved: true,
  });
  const withFindingsFiles = '0002-after';
  const findingsDirectory = join(repository, '.reviews', withFindingsFiles);
  mkdirSync(findingsDirectory, { recursive: true });
  writeFileSync(join(findingsDirectory, 'spec-1.md'), '### F1. Contradiction\nText.\n### F2: Scope\nText.\n');
  writeFileSync(join(findingsDirectory, 'spec-2.md'), '## F2. Scope again\nText.\n## F3: Missing decision\nText.\n');
  addUnit(repository, withFindingsFiles, {
    reviews: [
      { at: '2026-12-10T12:00:00Z', entry: `saved \`.reviews/${withFindingsFiles}/spec-1.md\`.` },
      { at: '2026-12-10T12:30:00Z', entry: `saved \`.reviews/${withFindingsFiles}/spec-2.md\`.` },
    ],
    approved: true,
  });
  addUnit(repository, '0003-without-file', {
    reviews: [{ at: '2026-12-10T13:00:00Z', entry: 'found `F1` through `F3`.' }],
    approved: false,
  });
  return repository;
}

const PERIOD_BEFORE = [
  'Period from the start to 2026-12-10T11:00:00Z',
  '  Units: 1',
  '  Spec reviews per unit: 1.0',
  '  New findings per unit: 2.0',
  '  New findings of the first review per unit: 2.0',
  '  New findings of a second review: none, over 0 reviews',
  '  New findings of a later review: none, over 0 reviews',
  '  Growth of the spec: +20%, from +20% to +20%, over 1 unit',
  '  Kinds of the 0 new findings that have a kind:',
  ...[...SPEC_REVIEW_KINDS, 'unlabelled'].map((kind) => `    ${kind}: 0, 0%`),
  '  New findings without a kind: 2',
];

const PERIOD_MIDDLE = [
  'Period from 2026-12-10T11:00:00Z to 2026-12-10T12:15:00Z',
  '  Units: 1',
  '  Spec reviews per unit: 2.0',
  '  New findings per unit: 3.0',
  '  New findings of the first review per unit: 2.0',
  '  New findings of a second review: 1.0, over 1 review',
  '  New findings of a later review: none, over 0 reviews',
  '  Growth of the spec: +20%, from +20% to +20%, over 1 unit',
  '  Kinds of the 3 new findings that have a kind:',
  '    Contradiction: 1, 33%',
  '    Uncheckable requirement: 0, 0%',
  '    Missing decision: 1, 33%',
  '    Plan detail: 0, 0%',
  '    Stale rationale: 0, 0%',
  '    Unfounded statement: 0, 0%',
  '    Unrecorded exception: 0, 0%',
  '    Scope: 1, 33%',
  '    unlabelled: 0, 0%',
  '  New findings without a kind: 0',
];

const PERIOD_AFTER = [
  'Period from 2026-12-10T12:15:00Z to now',
  '  Units: 1',
  '  Spec reviews per unit: 1.0',
  '  New findings per unit: 3.0',
  '  New findings of the first review per unit: 3.0',
  '  New findings of a second review: none, over 0 reviews',
  '  New findings of a later review: none, over 0 reviews',
  '  Growth of the spec: none, over 0 units',
  '  Kinds of the 0 new findings that have a kind:',
  ...[...SPEC_REVIEW_KINDS, 'unlabelled'].map((kind) => `    ${kind}: 0, 0%`),
  '  New findings without a kind: 3',
];

test('the command prints the units in order and then the periods, and writes nothing', (testContext) => {
  const repository = makeRepository(testContext);
  const before = git(repository, 'status', '--porcelain', '--ignored');
  const result = spawnSync(
    process.execPath,
    [script, '--split', '2026-12-10T11:00:00Z', '--split', '2026-12-10T12:15:00Z'],
    {
      cwd: repository,
      encoding: 'utf-8',
    },
  );
  assert.equal(result.status, 0, result.stderr);
  const expected = [
    '0001-before: 1 spec review, new 2, again 0, words 10 to 12 (+20%), implemented',
    '0002-after: 2 spec reviews, new 2 1, again 1, words 10 to 12 (+20%), implemented',
    '0003-without-file: 1 spec review, new 3, again 0, words 10 to ?, approved',
    '',
    ...PERIOD_BEFORE,
    '',
    ...PERIOD_MIDDLE,
    '',
    ...PERIOD_AFTER,
    '',
  ];
  assert.equal(result.stdout, expected.join('\n'));
  assert.equal(git(repository, 'status', '--porcelain', '--ignored'), before);
});

test('the command reads no findings file through a link above it', (testContext) => {
  const repository = temporaryDirectory(testContext, 'spec-review-stats-link');
  git(repository, 'init', '-q', '-b', 'master');
  writeFileSync(join(repository, '.gitignore'), '.reviews/\n');
  const outside = temporaryDirectory(testContext, 'spec-review-stats-outside');
  writeFileSync(join(outside, 'spec-1.md'), '### F1. Scope\n### F2. Scope\n### F3. Scope\n### F4. Scope\n');
  mkdirSync(join(repository, '.reviews'));
  symlinkSync(outside, join(repository, '.reviews', '0001-linked'));
  addUnit(repository, '0001-linked', {
    reviews: [{ at: '2026-12-10T10:00:00Z', entry: 'found F1 to F2 in `.reviews/0001-linked/spec-1.md`.' }],
    approved: false,
  });
  const result = spawnSync(process.execPath, [script], { cwd: repository, encoding: 'utf-8' });
  assert.equal(result.status, 0, result.stderr);
  assert.ok(result.stdout.startsWith('0001-linked: 1 spec review, new 2, again 0,'), result.stdout);
});

test('the command reads no findings file where the path is a directory', (testContext) => {
  const repository = temporaryDirectory(testContext, 'spec-review-stats-directory');
  git(repository, 'init', '-q', '-b', 'master');
  writeFileSync(join(repository, '.gitignore'), '.reviews/\n');
  mkdirSync(join(repository, '.reviews', '0001-directory', 'spec-1.md'), { recursive: true });
  addUnit(repository, '0001-directory', {
    reviews: [{ at: '2026-12-10T10:00:00Z', entry: 'found F1 to F2 in `.reviews/0001-directory/spec-1.md`.' }],
    approved: false,
  });
  const result = spawnSync(process.execPath, [script], { cwd: repository, encoding: 'utf-8' });
  assert.equal(result.status, 0, result.stderr);
  assert.ok(result.stdout.startsWith('0001-directory: 1 spec review, new 2, again 0,'), result.stdout);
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

// 0216 R8
test('approvalIndex finds a delegated approval, and no delegated setting to implemented', () => {
  const entries = [
    { author: 'Claude', role: 'spec-reviewer', text: 'reviewed' },
    {
      author: 'Claude',
      role: 'lander',
      text:
        'set the unit to implemented by the delegation of `epics`, on the review at `ff437ce`. ' +
        'The status is `implemented`',
    },
    {
      author: 'Claude',
      role: 'approver',
      text: 'approved the spec by the delegation of `epics`. The status is `approved`',
    },
  ];
  assert.equal(approvalIndex(entries, 0), 2);
  assert.equal(approvalIndex(entries.slice(0, 2), 0), -1);
});

// One unit whose spec of 10 words is reviewed, grows to 12 words and is approved by the delegation given.
function delegatedRepository(testContext, { author, role }, notes = []) {
  const repository = temporaryDirectory(testContext, 'spec-review-stats');
  git(repository, 'init', '-q', '-b', 'master');
  const directory = '0001-delegated';
  mkdirSync(join(repository, 'changes', directory), { recursive: true });
  const record = join(repository, 'changes', directory, 'record.md');
  let log = '---\nkind: feature\nstatus: approved\ntimestamp: 2026-12-01T00:00:00Z\n---\n\n## Log\n\n';
  const append = (lines, spec, message) => {
    log += `${lines.join('\n')}\n`;
    writeFileSync(record, log);
    commitFile(repository, directory, spec, message);
  };
  commitFile(repository, directory, SPEC_AT_FIRST_REVIEW, 'add');
  append(['- 2026-12-10T10:00:00Z [Test, p/m] as the spec-reviewer, found F1.'], SPEC_WITH_FIRST_REVIEW, 'review');
  // Entries of the second and the author of the approval, each with a spec of one word.
  for (const note of notes) {
    append(logEntry('2026-12-10T23:00:00Z', { author, role, variant: null, text: note }, 100), 'one\n', note);
  }
  const text = 'approved the spec by the delegation of `epics`. The status is `approved`';
  const approval = logEntry('2026-12-10T23:00:00Z', { author, role, variant: null, text }, 100);
  append(approval, SPEC_AT_APPROVAL, 'approve');
  commitFile(repository, directory, SPEC_AFTER_APPROVAL, 'grow after the approval');
  return repository;
}

for (const [name, delegation] of [
  ['whose author is wrapped over two lines', { author: `OpenCode, ${'x'.repeat(80)}`, role: 'approver' }],
  ['by a role named spec-reviewer', { author: 'Test, p/m', role: 'spec-reviewer' }],
]) {
  test(`the command counts one review and the words of a delegated approval ${name}`, (testContext) => {
    const repository = delegatedRepository(testContext, delegation);

    const result = spawnSync(process.execPath, [script], { cwd: repository, encoding: 'utf-8' });

    assert.equal(result.status, 0, result.stderr);
    const [line] = result.stdout.split('\n');
    assert.equal(line, '0001-delegated: 1 spec review, new 1, again 0, words 10 to 12 (+20%), approved');
  });
}

test('the command reads the approval at its own commit among wrapped entries of one second', (testContext) => {
  const repository = delegatedRepository(testContext, { author: `OpenCode, ${'x'.repeat(80)}`, role: 'approver' }, [
    'noted',
  ]);

  const result = spawnSync(process.execPath, [script], { cwd: repository, encoding: 'utf-8' });

  assert.equal(result.status, 0, result.stderr);
  const [line] = result.stdout.split('\n');
  assert.equal(line, '0001-delegated: 1 spec review, new 1, again 0, words 10 to 12 (+20%), approved');
});
