// The tests of the contracts of CONTRACTS.md that have code on one side. Where the other side is the text of an
// instruction file, the form is read from that text, so that a change of the text fails the test as a change of the
// code does. Every assertion's message opens with the entry's id, which leads to its entry.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  decisionsRefusal,
  filesOutside,
  lastReview,
  planRefusal,
  reviewOpening,
  runOfBranch,
} from '../scripts/agentrite-complete.mjs';
import {
  declineDecision,
  isSourceReview,
  logEntries,
  proposedDecline,
  reviewForm,
} from '../scripts/agentrite-log-forms.mjs';
import { logEntry, logMessage } from '../scripts/agentrite-log.mjs';
import {
  GROUP_REQUEST,
  MERGED_REVIEW_REQUEST,
  MERGER_FINDINGS_REQUEST,
  outcomeRequest,
  readOutcome,
} from '../scripts/agentrite-outcome.mjs';
import { wrapMarkdown } from '../scripts/agentrite-wrap.mjs';
import { commitPrefix, recordFields } from '../scripts/agentrite-record.mjs';
import { agentsNamesList, instructionsList } from '../scripts/agentrite-instructions.mjs';
import { parseRoleFrontMatter } from '../scripts/agentrite-roles.mjs';
import {
  KINDS,
  isUnitDirectory,
  parseUnitsArgs,
  STATUSES,
  unitFrom,
  unitsListing,
} from '../scripts/agentrite-units.mjs';
import { findSplitEntries, statusFrom, untickedTaskCount } from '../scripts/check-changes.mjs';
import { offendingLines } from '../container/check-commit-message.mjs';

const read = (/** @type {string} */ path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf-8');

/** The message of an assertion on the contract `id`, which leads to its entry. */
const because = (/** @type {string} */ id, /** @type {string} */ text) => `${id} of CONTRACTS.md: ${text}`;

/**
 * The fenced blocks of a document, each with the `##` heading it stands under, in order.
 *
 * @param {string} text
 * @returns {{ heading: string, info: string, content: string }[]}
 */
function fencedBlocks(text) {
  const blocks = [];
  let heading = '';
  /** @type {{ heading: string, info: string, lines: string[], indent: number } | null} */ let open = null;
  for (const line of text.split('\n')) {
    if (open === null && line.startsWith('## ')) heading = line.slice(3).trim();
    const fence = /^```(.*)$/.exec(line.trim());
    if (fence !== null && open === null) open = { heading, info: fence[1], lines: [], indent: line.search(/\S/) };
    else if (fence !== null && open !== null) {
      blocks.push({ heading: open.heading, info: open.info, content: open.lines.join('\n') });
      open = null;
    } else if (open !== null) open.lines.push(line.slice(Math.min(open.indent, line.search(/\S|$/))));
  }
  return blocks;
}

/** The entries of `## Log` that a block of entries holds, as a record would hold them. */
const entriesOfBlock = (/** @type {string} */ content) => logEntries(`## Log\n\n${content}\n`);

/** The first entry of a block of examples, and a failure that names the entry when the block holds none. */
function firstEntry(/** @type {string} */ id, /** @type {string} */ what, /** @type {string} */ content) {
  const [entry] = entriesOfBlock(content);
  assert.ok(entry !== undefined, because(id, `${what} is an entry of the form of an entry of \`## Log\``));
  return entry;
}

/** The one fenced block under `heading` of a document that starts with `start`, as the example of a role file. */
function exampleEntry(
  /** @type {string} */ id,
  /** @type {string} */ path,
  /** @type {string} */ heading,
  start = '- ',
) {
  const found = fencedBlocks(read(path)).filter(
    (block) => block.heading === heading && block.content.startsWith(start),
  );
  assert.equal(found.length > 0, true, because(id, `${path} holds a fenced example entry under "${heading}"`));
  return found[0].content;
}

const reviewerExample = () => exampleEntry('C3', 'roles/reviewer.md', 'Record that you reviewed');

/** A record of the kit's template with a kind and a status filled in, and the entries after its `## Log` heading. */
function recordWith(/** @type {string[]} */ entries = []) {
  const template = read('templates/changes/record.md')
    .replace('[feature | bug | task]', 'feature')
    .replace('[draft | approved | in-progress | implemented | cancelled]', 'in-progress');
  return template.replace('## Log\n', `## Log\n\n${entries.join('\n')}${entries.length > 0 ? '\n' : ''}`);
}

const instant = '2026-11-22T14:02:11Z';
const reviewEntry = (/** @type {string} */ text, role = 'reviewer', author = 'Harness, provider/model') =>
  `- ${instant} [${author}] as the ${role}, ${text}`;

test('C1: the frontmatter of the record template is read by every reader of a record', () => {
  const record = recordWith();
  assert.deepEqual(
    recordFields(record, 'record.md'),
    { status: 'in-progress', kind: 'feature' },
    because('C1', 'recordFields'),
  );
  assert.equal(statusFrom(record, 'record.md'), 'in-progress', because('C1', 'statusFrom of check-changes.mjs'));
  assert.deepEqual(
    unitFrom('0001-x', record),
    { number: '0001', directory: '0001-x', status: 'in-progress', kind: 'feature', title: '[Change title]' },
    because('C1', 'unitFrom'),
  );
  const template = read('templates/changes/record.md');
  for (const field of ['kind', 'status', 'timestamp', 'supersedes']) {
    assert.match(template, new RegExp(`^${field}:`, 'm'), because('C1', `the template names ${field}`));
    assert.match(read('process.md'), new RegExp(`\`${field}\``), because('C1', `process.md names ${field}`));
  }
  const statuses = /^status: \[(.*)\]$/m.exec(template)?.[1].split(' | ');
  assert.deepEqual(statuses, STATUSES, because('C1', 'the statuses of the template are those the units listing knows'));
  const kinds = /^kind: \[(.*)\]$/m.exec(template)?.[1].split(' | ');
  assert.deepEqual(kinds, KINDS, because('C1', 'the kinds of the template are those the units listing knows'));
});

test('C2: the entries of process.md parse, and an entry that log writes is one entry to both readers', () => {
  const processBlock = fencedBlocks(read('process.md'))[0];
  assert.ok(processBlock !== undefined, because('C2', 'process.md gives a fenced block of example entries'));
  const [first, second] = entriesOfBlock(processBlock.content);
  assert.ok(second !== undefined, because('C2', 'the block holds two entries'));
  assert.equal(first.timestamp, '2026-10-07T11:51:06Z', because('C2', 'the example of the human'));
  assert.equal(first.author, 'human', because('C2', 'the human has the author human'));
  assert.equal(first.role, null, because('C2', 'a human has no role'));
  assert.equal(
    second.author,
    'Claude Code, anthropic/claude-opus-5-5',
    because('C2', 'the author is the bracket text'),
  );
  assert.equal(second.role, 'implementer', because('C2', 'the role follows "as the"'));

  const written = logEntry(
    instant,
    { author: 'A, b/c', role: 'reviewer', variant: 'opus', text: 'x '.repeat(80) },
    120,
  );
  assert.ok(written.length > 1, because('C2', 'the entry is wrapped, so that it has a continuation line'));
  const [read1] = entriesOfBlock(written.join('\n'));
  assert.deepEqual(
    [read1.author, read1.role, read1.variant],
    ['A, b/c', 'reviewer', 'opus'],
    because('C2', 'logEntries reads what logEntry wrote'),
  );
  const record = (/** @type {string} */ body) => ({ u: { status: 'in-progress', record: `## Log\n\n${body}\n` } });
  const entries = [...written, '- 2026-11-22T14:03:00Z [human] next'].join('\n');
  assert.deepEqual(
    findSplitEntries({}, record(entries)),
    [],
    because('C2', 'a wrapped entry is one entry to check-changes'),
  );
  const split = [...written, '', '- 2026-11-22T14:03:00Z [human] next'].join('\n');
  assert.equal(findSplitEntries({}, record(split)).length, 1, because('C2', 'a blank line between entries is refused'));
});

test('C3: the example entry of the reviewer is of the form complete reads', () => {
  const entry = firstEntry('C3', 'the example of roles/reviewer.md', reviewerExample());
  assert.equal(entry.role, 'reviewer', because('C3', 'the example is written as the reviewer'));
  assert.deepEqual(
    reviewForm(entry.text),
    { commit: '1a2b3c4', blocking: ['S3'] },
    because('C3', 'reviewForm reads the commit and the blocking labels of the example'),
  );
  assert.ok(
    entry.firstLine.startsWith(reviewOpening(entry)),
    because('C3', 'the opening up to the role stands on the first line, which is how the adding commit is found'),
  );
  const text = read('roles/reviewer.md');
  assert.match(
    text,
    /Blocking findings: none\.`/,
    because('C3', 'the role file gives the sentence for no blocking finding'),
  );
  assert.equal(
    reviewForm(entry.text.replace('Blocking findings:', 'Blocking findings')),
    null,
    because('C3', 'an entry without the colon is not of the form'),
  );
});

test('C4: the opening of a source review, read from the role file, is a source review', () => {
  const text = read('roles/reviewer.md');
  const opening = /``(reviewed the unit at `<commit>` for merging)``/.exec(text)?.[1];
  assert.ok(opening !== undefined, because('C4', 'roles/reviewer.md gives the opening of a source review'));
  const [source] = entriesOfBlock(
    reviewEntry(`${opening.replace('<commit>', '1a2b3c4')} as a delta review. Returned \`S1\`.`),
  );
  assert.equal(
    isSourceReview(source.text),
    true,
    because('C4', 'the opening, with no blocking sentence, is a source review'),
  );
  const [full] = entriesOfBlock(reviewEntry(`${opening.replace('<commit>', '1a2b3c4')}. Blocking findings: none.`));
  assert.equal(isSourceReview(full.text), false, because('C4', 'with a blocking sentence it is no source review'));
  assert.match(
    MERGED_REVIEW_REQUEST,
    /source review/,
    because('C4', 'the orchestrator asks a reviewer for a source review'),
  );
});

test('C5: the example entry of the review-merger is of the form complete reads', () => {
  const entry = firstEntry(
    'C5',
    'the example of roles/review-merger.md',
    exampleEntry('C5', 'roles/review-merger.md', 'Record that you merged'),
  );
  assert.equal(entry.role, 'review-merger', because('C5', 'the example is written as the review-merger'));
  assert.deepEqual(
    reviewForm(entry.text, 'review-merger'),
    { commit: '1a2b3c4', blocking: ['S1'] },
    because('C5', 'reviewForm reads the example'),
  );
  assert.ok(entry.firstLine.startsWith(reviewOpening(entry)), because('C5', 'the opening stands on the first line'));
});

test('C6 and C7: the example entries of the implementer are read as a proposed decline and its decision', () => {
  const blocks = fencedBlocks(read('roles/implementer.md')).filter((block) => block.info === 'markdown');
  assert.ok(blocks.length >= 2, because('C6', 'roles/implementer.md gives the two example entries'));
  const proposal = firstEntry('C6', 'the first example of roles/implementer.md', blocks[0].content);
  assert.equal(proposedDecline(proposal.text), 'C2', because('C6', 'proposedDecline reads the label of the example'));
  assert.equal(proposal.role, 'implementer', because('C6', 'the proposal is written as the implementer'));
  const decision = firstEntry('C7', 'the second example of roles/implementer.md', blocks[1].content);
  assert.deepEqual(
    declineDecision(decision),
    { label: 'C2', decision: 'to be fixed' },
    because('C7', 'declineDecision reads the example'),
  );
  const agent = { ...decision, author: 'Harness, provider/model' };
  assert.equal(declineDecision(agent), null, because('C7', 'only an entry of [human] is a decision'));
});

const review = (/** @type {string} */ sentence) =>
  reviewEntry(`reviewed the unit at \`1a2b3c4\` as a delta review. ${sentence}`);

test('C8: complete reads the last review alone, so a later review lists every blocking finding still open', () => {
  const text = read('roles/reviewer.md');
  assert.match(
    text,
    /lists all the blocking findings still open after your review/,
    because('C8', 'the reviewer is told so'),
  );
  assert.match(
    read('roles/review-merger.md'),
    /followed by the labels of every blocking merged finding/,
    because('C8', 'the review-merger is told so'),
  );
  const entries = logEntries(recordWith([review('Blocking findings: `S1`.'), review('Blocking findings: none.')]));
  const last = lastReview(entries, null, 'the unit');
  assert.deepEqual(last.blocking, [], because('C8', 'the last review alone decides what blocks'));
  assert.equal(
    decisionsRefusal(entries, null, last),
    undefined,
    because('C8', 'an earlier blocking finding holds nothing back'),
  );
  const open = logEntries(recordWith([review('Blocking findings: none.'), review('Blocking findings: `S1`.')]));
  assert.match(
    decisionsRefusal(open, null, lastReview(open, null, 'the unit')) ?? '',
    /S1/,
    because('C8', 'a blocking finding of the last review holds the unit back'),
  );
});

test('C9: complete pairs a proposed decline with the human decision by its label', () => {
  assert.match(
    read('roles/reviewer.md'),
    /A label is never used twice in a run/,
    because('C9', 'the reviewer is told so'),
  );
  assert.match(
    read('roles/review-merger.md'),
    /reports again by its label in the review before yours keeps that label/,
    because('C9', 'the review-merger keeps the labels'),
  );
  const proposal = (/** @type {string} */ label) =>
    reviewEntry(`proposed to decline \`${label}\`: a reason`, 'implementer');
  const decision = (/** @type {string} */ label) =>
    `- ${instant} [human] decided the proposed decline of \`${label}\`: declined`;
  const entries = logEntries(
    recordWith([review('Blocking findings: none.'), proposal('S1'), proposal('S2'), decision('S1')]),
  );
  const refusal = decisionsRefusal(entries, null, lastReview(entries, null, 'the unit')) ?? '';
  assert.match(refusal, /S2/, because('C9', 'the decision of S1 leaves the proposal of S2 undecided'));
  assert.doesNotMatch(refusal, /S1/, because('C9', 'the decision of S1 settles the proposal of S1'));
});

test('C10: the keys the request names are those an outcome is read with', () => {
  const request = outcomeRequest(undefined);
  const named = [...request.matchAll(/^- "([a-z]+)":/gm)].map((match) => match[1]);
  const outcome = { outcome: 'done', summary: 's', questions: ['q'], afterwards: ['a'], findings: [], declines: [] };
  assert.deepEqual(named, Object.keys(outcome), because('C10', 'the request names the keys of an outcome, in order'));
  const response = ['Done.', '```json', JSON.stringify(outcome), '```', '**Needed from you**'].join('\n');
  assert.equal(readOutcome(response).kind, 'outcome', because('C10', 'one block marked json is read as the outcome'));
  assert.equal(readOutcome('no block').kind, 'none', because('C10', 'a response without the block is read as none'));
  const decline = { finding: 'S1', reason: 'r' };
  assert.match(request, /"declines".*"finding".*"reason"/, because('C10', 'the request names the keys of a decline'));
  for (const value of ['done', 'needs-human', 'failed']) {
    assert.ok(request.includes(`"${value}"`), because('C10', `the request names the outcome ${value}`));
    assert.equal(
      readOutcome(`\`\`\`json\n${JSON.stringify({ ...outcome, outcome: value })}\n\`\`\``).kind,
      'outcome',
      because('C10', `${value} is read`),
    );
  }
  const wrong = [
    { ...outcome, outcome: 'finished' },
    { ...outcome, declines: [{ label: 'S1', reason: 'r' }] },
    { ...outcome, findings: [{ id: 'S1', blocking: 'yes', summary: 's' }] },
  ];
  for (const value of wrong) {
    assert.equal(
      readOutcome(`\`\`\`json\n${JSON.stringify(value)}\n\`\`\``).kind,
      'malformed',
      because('C10', `a block of the wrong form is malformed: ${JSON.stringify(value)}`),
    );
  }
  assert.equal(
    readOutcome(`\`\`\`json\n${JSON.stringify({ ...outcome, declines: [decline] })}\n\`\`\``).kind,
    'outcome',
    because('C10', 'a decline of the named keys is read'),
  );
  const finding = { id: 'S1', blocking: true, summary: 's' };
  for (const key of Object.keys(finding))
    assert.ok(request.includes(`"${key}"`), because('C10', `the request names ${key}`));
  assert.equal(
    readOutcome(`\`\`\`json\n${JSON.stringify({ ...outcome, findings: [finding] })}\n\`\`\``).kind,
    'outcome',
    because('C10', 'a finding of the named keys is read'),
  );
});

test('C11: the request and process.md both name the line of what the human is asked', () => {
  assert.match(outcomeRequest(undefined), /\*\*Needed from you\*\*/, because('C11', 'the request names the line'));
  assert.match(read('process.md'), /\*\*Needed from you\*\*/, because('C11', 'process.md names the line'));
});

test('C14: every role file, and every example of front matter in SETUP.md, parses', () => {
  for (const directory of ['roles', 'extra-roles']) {
    for (const file of readdirSync(new URL(`../${directory}`, import.meta.url))) {
      const parsed = parseRoleFrontMatter(read(`${directory}/${file}`));
      assert.ok(
        'description' in parsed,
        because('C14', `${directory}/${file} has the front matter: ${JSON.stringify(parsed)}`),
      );
    }
  }
  const reviewer = parseRoleFrontMatter(read('roles/reviewer.md'));
  assert.ok('parallelizable' in reviewer && reviewer.parallelizable, because('C14', 'the reviewer is parallelizable'));
  const planner = parseRoleFrontMatter(read('roles/planner.md'));
  assert.ok('parallelizable' in planner && !planner.parallelizable, because('C14', 'the planner is not'));
  assert.ok(
    'fault' in parseRoleFrontMatter('---\ndescription: d\nparallelizable: yes\n---\n'),
    because('C14', 'a value other than true or false is a fault'),
  );
  const examples = fencedBlocks(read('SETUP.md')).filter(
    (block) => block.heading === 'Replacing a role or the standards' && block.content.startsWith('---'),
  );
  assert.equal(examples.length, 3, because('C14', 'SETUP.md gives three examples of front matter'));
  for (const { content } of examples) {
    assert.ok('description' in parseRoleFrontMatter(content), because('C14', `SETUP.md example ${content}`));
  }
  const [oneLine, folded] = examples.map(({ content }) => parseRoleFrontMatter(content));
  assert.equal(
    oneLine.parallelizable,
    false,
    because('C14', 'a role file with no parallelizable line is not parallelizable'),
  );
  assert.equal(
    oneLine.description,
    folded.description,
    because('C14', 'the one-line and the folded form give the same description'),
  );
  assert.equal(
    folded.description,
    "Reviews a finished change unit against this project's checklist. Dispatch it with the unit directory.",
    because('C14', 'a folded description is joined by single spaces'),
  );
  const third = parseRoleFrontMatter(examples[2].content);
  assert.ok('parallelizable' in third && third.parallelizable, because('C14', 'the third example says true'));
});

test('C15: the commit prefix of each kind is the one process.md names', () => {
  const process = read('process.md');
  for (const [kind, prefix] of [
    ['feature', 'feature'],
    ['bug', 'bugfix'],
    ['task', 'task'],
  ]) {
    assert.equal(commitPrefix(kind), prefix, because('C15', `the prefix of a ${kind}`));
    assert.ok(process.includes(`\`${prefix}-<number>\``), because('C15', `process.md names ${prefix}-<number>`));
    const logged = logMessage(kind, '0147-x', `${prefix}-0147 Subject`);
    assert.deepEqual(
      logged,
      { message: `${prefix}-0147 Subject` },
      because('C15', `log takes a subject with ${prefix}`),
    );
  }
});

test('C16: each trailer the standards forbid is refused', () => {
  const standards = read('standards.md');
  for (const trailer of ['Co-Authored-By', 'Claude-Session']) {
    assert.ok(standards.includes(trailer), because('C16', `standards.md names ${trailer}`));
    for (const name of [trailer, trailer.toLowerCase()]) {
      assert.equal(offendingLines(`Subject\n\n${name}: x`).length, 1, because('C16', `${name} is refused`));
    }
  }
});

test('C17: the command lines process.md gives are taken, and the listing shows the status', () => {
  const lines = [...read('process.md').matchAll(/`npx agentrite units ([^`]*)`/g)].map((match) => match[1]);
  assert.deepEqual(lines, ['--open', '<number>'], because('C17', 'process.md gives two command lines'));
  for (const line of lines) {
    assert.doesNotThrow(() => parseUnitsArgs(line.replace('<number>', '0147').split(' ')), because('C17', line));
  }
  const unit = unitFrom('0147-x', recordWith());
  const listing = unitsListing({ units: [unit], total: 1 }, parseUnitsArgs(['0147']));
  assert.match(
    listing,
    /^0147 {2}in-progress {2}feature/,
    because('C17', 'the listing gives the number, then the status'),
  );
});

test('C18: a task of plan.md is a checkbox that is counted until ticked', () => {
  const plan = read('templates/changes/plan.md');
  const open = untickedTaskCount(plan);
  assert.ok(open > 0, because('C18', 'the template has tasks that are not ticked'));
  assert.equal(
    untickedTaskCount(plan.replace('- [ ]', '- [x]')),
    open - 1,
    because('C18', 'a ticked task is not counted'),
  );
});

test('C20: the branch of a unit is its prefix and directory, and a variant follows --', () => {
  assert.ok(
    read('process.md').includes('`feature-0012-export-to-csv--opus`'),
    because('C20', 'process.md gives the form'),
  );
  for (const kind of KINDS) {
    const branch = `${commitPrefix(kind)}-0012-export-to-csv`;
    assert.deepEqual(runOfBranch(branch, branch), { variant: null }, because('C20', `the branch of a ${kind}`));
    assert.deepEqual(
      runOfBranch(`${branch}--opus`, branch),
      { variant: 'opus' },
      because('C20', 'the variant is after --'),
    );
  }
  assert.equal(runOfBranch('master', 'feature-0012-x'), null, because('C20', 'another branch is no run of the unit'));
});

test('C21: the commits of a review are checked for files outside the unit directory', () => {
  assert.match(
    read('process.md'),
    /touches a file outside the unit's directory under\s+`changes\/`/,
    because('C21', 'process.md states the rule'),
  );
  assert.match(
    read('roles/reviewer.md'),
    /in a\s+commit that holds that entry alone/,
    because('C21', 'the reviewer commits alone'),
  );
  const diff = 'changes/0012-x/record.md\0README.md\0';
  assert.deepEqual(filesOutside(diff, '', '0012-x'), ['README.md'], because('C21', 'a file outside the directory'));
  assert.deepEqual(
    filesOutside(`app/${diff}`.replace('\0README', '\0app/README'), 'app/', '0012-x'),
    ['app/README.md'],
    because('C21', 'a project below the top of the repository'),
  );
});

test('C22: a unit is a directory of changes/ named by its number, and a feature is built by its plan.md', () => {
  const process = read('process.md');
  assert.match(process, /named `<number>-<kebab-name>`/, because('C22', 'process.md names the form of the directory'));
  assert.match(process, /The number has four digits/, because('C22', 'process.md gives four digits'));
  assert.match(
    process,
    /A feature\s+\*\*requires\*\* a `spec.md` and a `plan.md`/,
    because('C22', 'a feature has both'),
  );
  assert.ok(isUnitDirectory('0012-export-to-csv'), because('C22', 'the directory process.md names'));
  assert.ok(!isUnitDirectory('_archive'), because('C22', 'a directory that holds no number is no unit'));
  assert.match(
    planRefusal('0012-x', 'feature', undefined) ?? '',
    /plan\.md/,
    because('C22', 'a feature has a plan.md'),
  );
  assert.equal(planRefusal('0012-x', 'task', undefined), undefined, because('C22', 'a task needs none'));
});

test('C25: what the orchestrator adds to a prompt matches what the role files and SETUP.md say', () => {
  assert.match(MERGED_REVIEW_REQUEST, /source review/, because('C25', 'a reviewer is asked for a source review'));
  assert.match(
    read('roles/reviewer.md'),
    /## Reviewing for merging/,
    because('C25', 'the reviewer file has the section'),
  );
  assert.match(GROUP_REQUEST, /Change no file that git tracks/, because('C25', 'a step of a group changes no file'));
  assert.match(GROUP_REQUEST, /commit\s+nothing, except/, because('C25', 'a step of a group commits nothing'));
  assert.match(GROUP_REQUEST, /npx agentrite log/, because('C25', 'a step of a group commits entries by log'));
  assert.match(
    read('scripts/agentrite.mjs'),
    /step\.role === REVIEW_MERGER \? \[MERGER_FINDINGS_REQUEST\] : \[\]/,
    because('C25', 'a step of the review-merger is selected the request of its findings'),
  );
  // Delivery of the selected request into the prompt is guarded, by this contract, by the orchestrate end-to-end test
  // that opens with the same words, which names C25.
  assert.match(
    read('tests/agentrite-orchestrate.test.mjs'),
    /C25 of CONTRACTS\.md: the review-merger is given the request of its findings in its prompt/,
    because('C25', 'the end-to-end test of the delivery names this contract'),
  );
  assert.match(
    MERGER_FINDINGS_REQUEST,
    /each by its label in the merged review/,
    because('C25', 'the review-merger gives the labels of the merged review'),
  );
  assert.match(
    MERGER_FINDINGS_REQUEST,
    /open findings of the merged review.*whether\s+it blocks/s,
    because('C25', 'the review-merger gives its open findings and whether each blocks'),
  );
  assert.match(
    read('SETUP.md'),
    /without changing a file that git tracks and without\s+committing/,
    because('C25', 'SETUP.md says what a parallelizable role does'),
  );
  assert.match(
    read('SETUP.md'),
    /`npx agentrite log`/,
    because('C25', 'SETUP.md says the same of a parallelizable role'),
  );
});

test('C26: the list of the instruction files that the kit writes is the one the instruction files name', () => {
  const list = instructionsList({ standards: 'rules/standards.md', roles: { reviewer: 'rules/reviewer.md' } });
  assert.match(
    list,
    /^\* Process: \[`node_modules\/agentrite\/process\.md`\]/m,
    because('C26', 'the list gives the process'),
  );
  assert.match(
    list,
    /\]\(\.\.\/node_modules\/agentrite\/process\.md\)$/m,
    because('C26', 'the process is linked from .agentrite/'),
  );
  assert.match(list, /^\* Standards: \[`rules\/standards\.md`\]/m, because('C26', 'the list gives the standards'));
  assert.match(list, /\]\(\.\.\/rules\/standards\.md\)$/m, because('C26', 'the standards are linked from .agentrite/'));
  assert.match(list, /\]\(\.\.\/rules\/reviewer\.md\)$/m, because('C26', 'the role is linked from .agentrite/'));
  assert.match(list, /^## Roles$/m, because('C26', 'the list has the heading Roles'));
  assert.match(
    list,
    /^\* reviewer: \[`rules\/reviewer\.md`\]/m,
    because('C26', 'the list gives each role by its name'),
  );
  for (const path of ['process.md', 'roles/reviewer.md', 'roles/implementer.md', 'templates/project/AGENTS.md']) {
    assert.ok(read(path).includes('.agentrite/instructions.md'), because('C26', `${path} names the list`));
  }
  assert.ok(
    agentsNamesList({ found: true, text: read('templates/project/AGENTS.md') }),
    because('C26', 'the AGENTS.md template names the list the way the checks of init read it'),
  );
});

test('C30: Markdown is wrapped by the command that the pre-commit hook checks with', () => {
  assert.match(read('process.md'), /run `npx agentrite wrap`/, because('C30', 'process.md tells every role to wrap'));
  assert.match(read('templates/project/pre-commit'), /wrap --check/, because('C30', 'the hook checks the wrapping'));
  const long = `${'word '.repeat(60)}end\n`;
  const wrapped = wrapMarkdown(long, 120);
  assert.notEqual(wrapped, long, because('C30', 'a long line is wrapped'));
  assert.equal(wrapMarkdown(wrapped, 120), wrapped, because('C30', 'what the command wrote it leaves as it is'));
});
