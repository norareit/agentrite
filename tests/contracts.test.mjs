// The tests of the contracts of CONTRACTS.md that have code on one side. Where the other side is the text of an
// instruction file, the form is read from that text, so that a change of the text fails the test as a change of the
// code does. Every assertion's message opens with the entry's id, which leads to its entry.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { writeExtension } from './extension-fixture.mjs';
import { installKit, kitSettingsText } from './installed-kit.mjs';
import { temporaryDirectory } from './temporary-directory.mjs';
import {
  decisionsRefusal,
  filesOutside,
  lastReview,
  planRefusal,
  reviewOpening,
  runOfBranch,
  parseCompleteArgs,
} from '../scripts/agentrite-complete.mjs';
import { parseApproveArgs } from '../scripts/agentrite-approve.mjs';
import { parseSettings } from '../scripts/agentrite-settings.mjs';
import {
  declineDecision,
  implementerDecline,
  implementerDeclineDecision,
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
import { HARNESSES } from '../scripts/agentrite-harness.mjs';
import { sessionTraceFile, sessionTraceLine } from '../scripts/agentrite-session-trace.mjs';
import { orchestrate, ownDirectoryName } from '../scripts/agentrite-orchestrate.mjs';
import { findingsOfFile, SPEC_REVIEW_KINDS } from '../spec-review-stats.mjs';
import { observedRuns } from '../startup-context.mjs';
import { commitPrefix, recordFields } from '../scripts/agentrite-record.mjs';
import { wrappedEntry } from '../scripts/agentrite-wrap.mjs';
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
import { findIncompletePlans, findSplitEntries, statusFrom, untickedTaskCount } from '../scripts/check-changes.mjs';
import { branchRefusal } from '../container/check-branch-commits.mjs';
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

/** @typedef {(testContext: import('node:test').TestContext) => void | Promise<void>} Body */
/** @typedef {import('../scripts/agentrite-log-forms.mjs').LogEntry} LogEntry */

/**
 * A test body whose failure always names the entry: an error thrown by the code under test, which says nothing of the
 * contract, is rethrown with the entry's id in front.
 */
const guarded = (/** @type {string} */ id, /** @type {Body} */ body) => async (
  /** @type {import('node:test').TestContext} */ testContext,
) => {
  try {
    await body(testContext);
  } catch (error) {
    if (!(error instanceof Error) || error.message.includes('of CONTRACTS.md')) throw error;
    throw new Error(because(id, error.message), { cause: error });
  }
};

/** A test of the entry `ids`, as its title opens with them. */
const contract = (
  /** @type {string} */ ids,
  /** @type {string} */ title,
  /** @type {Body} */ body,
) => test(`${ids}: ${title}`, guarded(ids.split(' ')[0], body));

const instant = '2026-11-22T14:02:11Z';
const DONE = { outcome: 'done', summary: 's', questions: [], afterwards: [], declines: [] };
const reviewEntry = (/** @type {string} */ text, role = 'reviewer', author = 'Harness, provider/model') =>
  `- ${instant} [${author}] as the ${role}, ${text}`;
const review = (/** @type {string} */ sentence) =>
  reviewEntry(`reviewed the unit at \`1a2b3c4\` as a delta review. ${sentence}`);
const merged = (/** @type {string} */ sentence) =>
  reviewEntry(`merged the reviews of the unit at \`1a2b3c4\` into one. ${sentence}`, 'review-merger');
const proposalEntry = (/** @type {string} */ label) =>
  reviewEntry(`proposed to decline \`${label}\`: a reason`, 'implementer');
const decisionEntry = (/** @type {string} */ label, outcome = 'declined') =>
  `- ${instant} [human] decided the proposed decline of \`${label}\`: ${outcome}`;

contract('C1', 'the frontmatter of the record template is read by every reader of a record', () => {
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
  for (const heading of ['^# ', '^## Log$', '^## Amendments$']) {
    assert.match(template, new RegExp(heading, 'm'), because('C1', `the template has the heading ${heading}`));
  }
  for (const field of ['kind', 'status']) {
    assert.throws(
      () => recordFields(record.replace(new RegExp(`^${field}:.*\\n`, 'm'), ''), 'record.md'),
      new RegExp(`missing a ${field} field`),
      because('C1', `recordFields refuses a record without ${field}`),
    );
    assert.throws(
      () => unitFrom('0001-x', record.replace(new RegExp(`^${field}:.*\\n`, 'm'), '')),
      new RegExp(`missing a ${field} field`),
      because('C1', `unitFrom refuses a record without ${field}`),
    );
  }
  assert.throws(
    () => recordFields(record.replace('## Log\n', ''), 'record.md'),
    /missing a ## Log heading/,
    because('C1', 'recordFields refuses a record without the heading ## Log'),
  );
  assert.throws(
    () => recordFields(record.replace('kind: feature', 'kind: epic'), 'record.md'),
    /a feature, a bug or a task/,
    because('C1', 'recordFields refuses a kind outside the three'),
  );
  const twoWords = record.replace('status: in-progress', 'status: in progress');
  assert.equal(
    recordFields(twoWords, 'record.md').status,
    'in progress',
    because('C1', 'recordFields reads a status of two words whole'),
  );
  assert.throws(
    () => statusFrom(twoWords, 'record.md'),
    /missing a status field/,
    because('C1', 'statusFrom refuses a status of two words'),
  );
  assert.throws(
    () => unitFrom('0001-x', record.replace('# [Change title]', '')),
    /missing a # heading/,
    because('C1', 'unitFrom refuses a record with no # heading'),
  );
  assert.equal(
    unitFrom('0001-x', record.replace('# [Change title]', '# 0001 A title')).title,
    'A title',
    because('C1', 'unitFrom strips the number from the title'),
  );
  const clone = read('container/unit-clone.sh');
  for (const field of ['kind', 'status']) {
    assert.match(clone, new RegExp(`\\^${field}:`), because('C1', `container/unit-clone.sh reads ${field}`));
  }
});

contract('C2', 'an entry that decide writes by delegation is one entry of its role', async () => {
  const { delegatedDecisionEntry } = await import('../scripts/agentrite-delegation.mjs');
  const by = { author: 'A, b/c', role: 'settler', extension: 'epics', variant: 'opus' };
  const lines = delegatedDecisionEntry(instant, by, { label: 'S1', decision: 'to be fixed' }, 120);
  const [entry, ...others] = entriesOfBlock(lines.join('\n'));
  assert.equal(others.length, 0, because('C2', 'logEntries reads the lines as one entry'));
  assert.deepEqual([entry.author, entry.role, entry.variant], ['A, b/c', 'settler', 'opus'], because('C2', 'who'));
  assert.deepEqual(
    declineDecision(entry),
    { label: 'S1', decision: 'to be fixed' },
    because('C7', 'declineDecision reads what delegatedDecisionEntry wrote'),
  );
});

contract('C2', 'the entries of process.md parse, and an entry that log writes is one entry to both readers', () => {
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
  assert.equal(
    read1.text.trimEnd().endsWith(`${'x '.repeat(79)}x`),
    true,
    because('C2', 'logEntries joins the lines of a wrapped entry into its text'),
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
  const kept = [...written, '', '- 2026-11-22T14:03:00Z [human] next'].join('\n');
  assert.deepEqual(
    findSplitEntries(record(kept), record(kept)),
    [],
    because('C2', 'a blank line that the base already holds is not one the branch adds'),
  );
  const amendment = (/** @type {string} */ body) => ({
    u: { status: 'implemented', record: `## Amendments\n\n${body}\n` },
  });
  assert.equal(
    findSplitEntries({}, amendment(split)).length,
    1,
    because('C2', 'a blank line between entries of ## Amendments is refused'),
  );
});

contract('C2', 'an entry that approve or complete writes by delegation is one entry of its role', async () => {
  const { delegatedApprovalEntry, delegatedCompletionEntry } = await import('../scripts/agentrite-delegation.mjs');
  const { delegatedAction } = await import('../scripts/agentrite-log-forms.mjs');
  const by = { author: 'A, b/c', role: 'lander', extension: 'epics', variant: 'opus' };
  for (const lines of [
    delegatedApprovalEntry(instant, by, 'spec', 120),
    delegatedCompletionEntry(instant, by, '1a2b3c4', 120),
  ]) {
    const [entry, ...others] = entriesOfBlock(lines.join('\n'));
    assert.equal(others.length, 0, because('C2', 'it is one entry'));
    assert.deepEqual(
      [entry.author, entry.role, entry.variant],
      ['A, b/c', 'lander', 'opus'],
      because('C2', 'logEntries reads who made it'),
    );
    assert.ok(delegatedAction(entry) !== null, because('C2', 'the entry is read as a delegated one'));
  }
});

contract('C3', 'the example entry of the reviewer is of the form complete reads', () => {
  const entry = firstEntry('C3', 'the example of roles/reviewer.md', reviewerExample());
  assert.equal(entry.role, 'reviewer', because('C3', 'the example is written as the reviewer'));
  assert.ok(entry.firstLine.includes('] as the reviewer, reviewed'), because('C3', 'the role is followed by a comma'));
  const formOf = (/** @type {string} */ sentence) => reviewForm(entriesOfBlock(review(sentence))[0].text);
  assert.deepEqual(
    formOf('Blocking findings: none.'),
    { commit: '1a2b3c4', blocking: [] },
    because('C3', 'the sentence for none lists no label'),
  );
  assert.deepEqual(
    formOf('Blocking findings: `S1`, `C2`.'),
    { commit: '1a2b3c4', blocking: ['S1', 'C2'] },
    because('C3', 'labels in backticks, separated by a comma and a space, are each read'),
  );
  assert.equal(
    formOf('Blocking findings: none. Blocking findings: `S1`.'),
    null,
    because('C3', 'two sentences of blocking findings are not of the form'),
  );
  assert.equal(
    reviewOpening(entry),
    `- ${entry.timestamp} [${entry.author}] as the reviewer`,
    because('C3', 'the opening stops at the role'),
  );
  const wrapped = review('Blocking findings: none.').replace('[Harness, ', '[Harness,\n  ');
  assert.throws(
    () => lastReview(logEntries(recordWith([wrapped])), null, 'the unit'),
    /not of the form/,
    because('C3', 'lastReview refuses an entry whose opening is wrapped'),
  );
  assert.throws(
    () => lastReview(logEntries(recordWith([review('Returned `S1`.')])), null, 'the unit'),
    /not of the form/,
    because('C3', 'lastReview refuses an entry with no blocking sentence'),
  );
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

contract('C4', 'the opening of a source review, read from the role file, is a source review', () => {
  const text = read('roles/reviewer.md');
  const opening = /``(reviewed the unit at `<commit>` for merging)``/.exec(text)?.[1];
  assert.ok(opening !== undefined, because('C4', 'roles/reviewer.md gives the opening of a source review'));
  const written = reviewEntry(`${opening.replace('<commit>', '1a2b3c4')} as a delta review. Returned \`S1\`.`);
  const [source] = entriesOfBlock(written);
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
  const unmerged = logEntries(recordWith([review('Blocking findings: none.'), written]));
  assert.throws(
    () => lastReview(unmerged, null, 'the unit'),
    /have not been merged/,
    because('C4', 'a source review after the last review is refused until it is merged'),
  );
  assert.throws(
    () => lastReview(logEntries(recordWith([written])), null, 'the unit'),
    /have not been merged/,
    because('C4', 'a source review with no review before it is refused'),
  );
  const mergedAfter = logEntries(recordWith([written, merged('Blocking findings: none.')]));
  assert.deepEqual(
    lastReview(mergedAfter, null, 'the unit').blocking,
    [],
    because('C4', 'a source review before a merged review is no longer waiting'),
  );
});

contract('C5', 'the example entry of the review-merger is of the form complete reads', () => {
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
  assert.deepEqual(
    lastReview(
      logEntries(recordWith([review('Blocking findings: none.'), merged('Blocking findings: `S1`.')])),
      null,
      'the unit',
    ),
    { commit: '1a2b3c4', blocking: ['S1'], index: 1 },
    because('C5', 'a merged review is the last review of a run'),
  );
});

/** The first example entry of `roles/implementer.md` that `reads` takes, and a failure that names `id` without one. */
function implementerExample(/** @type {string} */ id, /** @type {(entry: LogEntry) => boolean} */ reads) {
  const blocks = fencedBlocks(read('roles/implementer.md')).filter((block) => block.info === 'markdown');
  const found = blocks.flatMap((block) => entriesOfBlock(block.content).slice(0, 1)).find(reads);
  assert.ok(found !== undefined, because(id, 'roles/implementer.md gives an example entry of this form'));
  return found;
}

/** What `complete` holds back of the unit's branch with these entries in its log, or `undefined`. */
function refusalOf(/** @type {string[]} */ entries) {
  const logged = logEntries(recordWith(entries));
  return decisionsRefusal(logged, null, lastReview(logged, null, 'the unit'));
}

contract('C6 and C7', 'the example entries of the implementer are read as a proposed decline and its decision', () => {
  const proposal = implementerExample('C6', (entry) => proposedDecline(entry.text) !== null);
  assert.equal(proposedDecline(proposal.text), 'C2', because('C6', 'proposedDecline reads the label of the example'));
  assert.equal(proposal.role, 'implementer', because('C6', 'the proposal is written as the implementer'));
  const undecided = logEntries(recordWith([review('Blocking findings: none.'), proposalEntry('S1')]));
  assert.match(
    decisionsRefusal(undecided, null, lastReview(undecided, null, 'the unit')) ?? '',
    /proposed declines of S1 have no decision/,
    because('C6', 'a proposed decline without a decision of the human holds the unit back'),
  );
  const decision = implementerExample('C7', (entry) => declineDecision(entry) !== null);
  assert.deepEqual(
    declineDecision(decision),
    { label: 'C2', decision: 'to be fixed' },
    because('C7', 'declineDecision reads the example'),
  );
  const agent = { ...decision, author: 'Harness, provider/model' };
  assert.equal(declineDecision(agent), null, because('C7', 'only an entry of [human] is a decision'));
  const delegatedForm = decision.text.replace('`: ', '` by the delegation of `epics`: ');
  assert.deepEqual(
    declineDecision({ ...decision, author: agent.author, role: 'settler', text: delegatedForm }),
    { label: 'C2', decision: 'to be fixed' },
    because('C7', 'the delegated form stands before the colon of the opening roles/implementer.md gives'),
  );
  const closed = review('Blocking findings: none.');
  assert.equal(
    refusalOf([proposalEntry('S1'), decisionEntry('S1'), closed]),
    undefined,
    because('C7', 'a decision of the human settles the proposed decline of its label'),
  );
  assert.match(
    refusalOf([proposalEntry('S1'), decisionEntry('S2'), closed]) ?? '',
    /S1/,
    because('C7', 'a decision of another label settles nothing'),
  );
  assert.match(
    refusalOf([proposalEntry('S1'), closed, decisionEntry('S1', 'to be fixed')]) ?? '',
    /S1 to be fixed after the last review/,
    because('C7', 'a decision to fix, with no review after it, holds the unit back'),
  );
  assert.equal(
    refusalOf([proposalEntry('S1'), decisionEntry('S1', 'to be fixed'), closed]),
    undefined,
    because('C7', 'a decision to fix that a review follows holds nothing back'),
  );
});

contract('C36 and C37', 'the example of a decline without the human and the opening of its decision are read', () => {
  const decline = implementerExample('C36', (entry) => implementerDecline(entry.text) !== null);
  assert.equal(implementerDecline(decline.text), 'C3', because('C36', 'the label of the example is read'));
  assert.equal(decline.role, 'implementer', because('C36', 'the decline is written as the implementer'));
  const opening = /``(decided the decline of `<label>`: )``/.exec(read('roles/implementer.md'))?.[1];
  assert.ok(opening !== undefined, because('C37', 'roles/implementer.md gives the opening of the decision'));
  const [decision] = entriesOfBlock(`- ${instant} [human] ${opening.replace('<label>', 'C3')}to be fixed`);
  assert.deepEqual(
    implementerDeclineDecision(decision),
    { label: 'C3', decision: 'to be fixed' },
    because('C37', 'implementerDeclineDecision reads the opening'),
  );
  const agent = { ...decision, author: 'Harness, provider/model' };
  assert.equal(implementerDeclineDecision(agent), null, because('C37', 'only an entry of [human] is a decision'));
  const declined = `- 2026-11-22T11:00:00Z [A, b/c] as the implementer, ${decline.text}`;
  const closed = review('Blocking findings: none.');
  const decided = `- 2026-11-22T12:00:00Z [human] ${decision.text}`;
  const notDecided = `- 2026-11-22T12:00:00Z [Harness, provider/model] ${decision.text}`;
  const blocked = review('Blocking findings: `C3`.');
  assert.equal(
    refusalOf([blocked, declined, decided, closed]),
    undefined,
    because('C37', 'a decision of the human settles a decline that needs it'),
  );
  assert.match(
    refusalOf([blocked, declined, notDecided, closed]) ?? '',
    /does not show that it does not block/,
    because('C37', 'an entry of an agent is no decision to complete'),
  );
  assert.match(
    refusalOf([closed, declined, decided]) ?? '',
    /C3 to be fixed after the last review/,
    because('C37', 'a decision to fix, with no review after it, holds the unit back'),
  );
  assert.equal(
    refusalOf([closed, declined]),
    undefined,
    because('C36', 'a decline of a finding the review before does not list holds nothing back'),
  );
  assert.match(
    refusalOf([blocked, declined, closed]) ?? '',
    /C3/,
    because('C36', 'a decline of a finding the review before lists as blocking holds the unit back'),
  );
});

contract('C8', 'complete reads the last review alone, so a review lists every blocking finding still open', () => {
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

contract('C9', 'complete pairs a proposed decline with the human decision by its label', () => {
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
  const entries = logEntries(
    recordWith([review('Blocking findings: none.'), proposalEntry('S1'), proposalEntry('S2'), decisionEntry('S1')]),
  );
  const refusal = decisionsRefusal(entries, null, lastReview(entries, null, 'the unit')) ?? '';
  assert.match(refusal, /S2/, because('C9', 'the decision of S1 leaves the proposal of S2 undecided'));
  assert.doesNotMatch(refusal, /S1/, because('C9', 'the decision of S1 settles the proposal of S1'));
});

contract('C10', 'the keys the request names are those an outcome is read with', () => {
  const request = outcomeRequest(undefined);
  const named = [...request.matchAll(/^- "([a-z]+)":/gm)].map((match) => match[1]);
  const outcome = { outcome: 'done', summary: 's', questions: ['q'], afterwards: ['a'], findings: [], declines: [] };
  assert.deepEqual(named, Object.keys(outcome), because('C10', 'the request names the keys of an outcome, in order'));
  assert.match(request, /It is the only block marked json/, because('C10', 'the request asks for the only block'));
  const block = ['```json', JSON.stringify(outcome), '```'].join('\n');
  assert.equal(
    readOutcome(`${block}\n${block}`).kind,
    'several',
    because('C10', 'a second block marked json is several'),
  );
  const response = ['Done.', '```json', JSON.stringify(outcome), '```', '**Needed from you**'].join('\n');
  assert.equal(readOutcome(response).kind, 'outcome', because('C10', 'one block marked json is read as the outcome'));
  assert.equal(readOutcome('no block').kind, 'none', because('C10', 'a response without the block is read as none'));
  const decline = { finding: 'S1', reason: 'r' };
  assert.match(request, /"declines".*"finding".*"reason"/, because('C10', 'the request names the keys of a decline'));
  const outcomeLine = request.split('\n').find((line) => line.startsWith('- "outcome":')) ?? '';
  for (const value of ['done', 'needs-human', 'failed']) {
    assert.ok(outcomeLine.includes(`"${value}"`), because('C10', `the request names the outcome ${value}`));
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
    { ...outcome, extra: 'x' },
    { ...outcome, findings: [{ id: 'S1', blocking: true, summary: 's', extra: 'x' }] },
    { ...outcome, declines: [{ finding: 'S1', reason: 'r', extra: 'x' }] },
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

contract('C11', 'the request and process.md both name the line of what the human is asked', () => {
  assert.match(outcomeRequest(undefined), /\*\*Needed from you\*\*/, because('C11', 'the request names the line'));
  assert.match(read('process.md'), /\*\*Needed from you\*\*/, because('C11', 'process.md names the line'));
  assert.match(
    outcomeRequest(undefined),
    /is also an item of exactly one of "questions" and "afterwards",\s+and every item of these two is an item of that/,
    because('C11', 'the request ties the items of the list to those of questions and afterwards'),
  );
  assert.match(
    read('process.md'),
    /ends with a numbered list[^]*?Nothing of the\s+message comes after the list/,
    because('C11', 'process.md puts nothing after the list'),
  );
});

contract('C12', 'process.md, the wrapper and the orchestrator name the directory of a run alike', () => {
  assert.match(
    read('process.md'),
    /`\.reviews\/<unit-directory>--<name>\/`/,
    because('C12', 'process.md names the directory of a variant'),
  );
  const helper = fileURLToPath(new URL('../container/unit-clone.sh', import.meta.url));
  const ofBranch = (/** @type {string} */ branch) =>
    spawnSync('bash', ['-c', '. "$1" && own_directory_of_branch "$2"', 'bash', helper, branch], { encoding: 'utf-8' });
  const unit = '0012-export-to-csv';
  for (const [branch, variant] of [
    [`feature-${unit}--opus`, 'opus'],
    [`feature-${unit}`, null],
    [`bugfix-${unit}`, null],
    [`task-${unit}`, null],
  ]) {
    const own = ownDirectoryName(unit, /** @type {string | null} */ (variant));
    assert.equal(ofBranch(/** @type {string} */ (branch)).stdout, `${own}\n`, because('C12', `the branch ${branch}`));
  }
  for (const branch of ['topic', unit, `feature-${unit}/x`, 'feature-0012-..', `feature-${unit}--Opus`]) {
    const result = ofBranch(branch);
    assert.deepEqual([result.status, result.stdout], [1, ''], because('C12', `the branch ${branch} names no unit`));
  }
});

contract('C14', 'every role file, and every example of front matter in SETUP.md, parses', () => {
  for (const directory of ['roles', 'extra-roles']) {
    for (const file of readdirSync(new URL(`../${directory}`, import.meta.url))) {
      const parsed = parseRoleFrontMatter(read(`${directory}/${file}`));
      assert.ok(
        'description' in parsed,
        because('C14', `${directory}/${file} has the front matter: ${JSON.stringify(parsed)}`),
      );
    }
  }
  assert.ok(
    'fault' in parseRoleFrontMatter('---\nsummary: a long enough text\n---\n'),
    because('C14', 'the first line is the description'),
  );
  assert.ok('fault' in parseRoleFrontMatter('---\ndescription: d\n'), because('C14', 'the front matter is closed'));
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

contract('C15', 'the commit prefix of each kind is the one process.md names', () => {
  const process = read('process.md');
  for (const [kind, prefix] of [
    ['feature', 'feature'],
    ['bug', 'bugfix'],
    ['task', 'task'],
  ]) {
    assert.equal(commitPrefix(kind), prefix, because('C15', `the prefix of a ${kind}`));
    assert.ok(process.includes(`\`${prefix}-<number>\``), because('C15', `process.md names ${prefix}-<number>`));
    assert.deepEqual(
      logMessage(kind, '0147-x', 'Subject'),
      { message: `${prefix}-0147 Subject` },
      because('C15', `log adds the prefix of a ${kind}`),
    );
    const other = prefix === 'task' ? 'feature' : 'task';
    assert.match(
      /** @type {{ refusal: string }} */ (logMessage(kind, '0147-x', `${other}-0147 Subject`)).refusal ?? '',
      /not task-0147|not feature-0147|not bugfix-0147/,
      because('C15', `log refuses a prefix that is not the one of a ${kind}`),
    );
    assert.match(
      /** @type {{ refusal: string }} */ (logMessage(kind, '0147-x', `${prefix}-0147 ${prefix}-0147 x`)).refusal ?? '',
      /opens with/,
      because('C15', `log refuses the prefix of a ${kind} twice`),
    );
    const logged = logMessage(kind, '0147-x', `${prefix}-0147 Subject`);
    assert.deepEqual(
      logged,
      { message: `${prefix}-0147 Subject` },
      because('C15', `log takes a subject with ${prefix}`),
    );
  }
});

contract('C16', 'each trailer the standards forbid is refused', () => {
  const standards = read('standards.md');
  for (const trailer of ['Co-Authored-By', 'Claude-Session']) {
    assert.ok(standards.includes(trailer), because('C16', `standards.md names ${trailer}`));
    for (const name of [trailer, trailer.toLowerCase()]) {
      assert.equal(offendingLines(`Subject\n\n${name}: x`).length, 1, because('C16', `${name} is refused`));
    }
    const lines = offendingLines(`Subject\n\n${trailer}: x`);
    assert.ok(
      branchRefusal('main', [{ id: 'abc1234', subject: 'Subject', lines }]).includes(`line 3: ${trailer}: x`),
      because('C16', `the refusal of a branch names the line with ${trailer}`),
    );
  }
  assert.match(
    read('container/hooks/reference-transaction'),
    /check-branch-commits\.mjs/,
    because('C16', 'the reference-transaction hook runs the checker of the commits a branch would take'),
  );
});

contract('C17', 'the command lines process.md gives are taken, and the listing shows the status', () => {
  const lines = [...read('process.md').matchAll(/`npx agentrite units ([^`]*)`/g)].map((match) => match[1]);
  assert.deepEqual(lines, ['--open', '<number>'], because('C17', 'process.md gives two command lines'));
  for (const line of lines) {
    assert.doesNotThrow(() => parseUnitsArgs(line.replace('<number>', '0147').split(' ')), because('C17', line));
  }
  const unit = unitFrom('0147-x', recordWith());
  const second = unitFrom('0148-y', recordWith().replace('[Change title]', 'Another title'));
  const both = unitsListing({ units: [unit, second], total: 2 }, parseUnitsArgs([])).trimEnd().split('\n');
  assert.equal(both.length, 2, because('C17', 'the listing has a line for each unit'));
  assert.match(
    both[1],
    /^0148 {2}in-progress {2}feature {2}Another title$/,
    because('C17', 'the line ends with the title'),
  );
  const listing = unitsListing({ units: [unit], total: 1 }, parseUnitsArgs(['0147']));
  assert.match(
    listing,
    /^0147 {2}in-progress {2}feature/,
    because('C17', 'the listing gives the number, then the status'),
  );
});

contract('C18', 'a task of plan.md is a checkbox that is counted until ticked', () => {
  const plan = read('templates/changes/plan.md');
  const open = untickedTaskCount(plan);
  assert.ok(open > 0, because('C18', 'the template has tasks that are not ticked'));
  assert.equal(
    untickedTaskCount(plan.replace('- [ ]', '- [x]')),
    open - 1,
    because('C18', 'a ticked task is not counted'),
  );
  assert.match(
    planRefusal('0012-x', 'task', '- [x] a\n- [ ] b') ?? '',
    /1 task not ticked/,
    because('C18', 'complete refuses a plan with a task not ticked'),
  );
  assert.equal(planRefusal('0012-x', 'task', '- [x] a'), undefined, because('C18', 'complete takes a plan all ticked'));
  assert.equal(
    findIncompletePlans({ u: { status: 'implemented', plan: '- [ ] a' } }).length,
    1,
    because('C18', 'the change check refuses an implemented unit with a task not ticked'),
  );
  assert.deepEqual(
    findIncompletePlans({ u: { status: 'implemented', plan: '- [x] a' } }),
    [],
    because('C18', 'the change check takes an implemented unit with every task ticked'),
  );
});

contract('C20', 'the branch of a unit is its prefix and directory, and a variant follows --', () => {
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
  assert.equal(
    runOfBranch('feature-0012-x-opus', 'feature-0012-x'),
    null,
    because('C20', 'a variant follows two hyphens, not one'),
  );
});

contract('C21', 'the commits of a review are checked for files outside the unit directory', () => {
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

contract('C22', 'a unit is a directory of changes/ named by its number, and a feature is built by its plan.md', () => {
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

contract('C25', 'what the orchestrator adds to a prompt matches what the role files and SETUP.md say', async () => {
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
    read('tests/agentrite-orchestrate-prompts.test.mjs'),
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
  // A review-merger whose findings hold a blocking one makes the repeat run another round, and one whose findings hold
  // none ends it.
  const merging = { role: 'review-merger', harness: 'claude', model: 'm' };
  const blocking = { id: 'S1', blocking: true, summary: 's' };
  const answers = [[blocking], []];
  const answered = (/** @type {object[]} */ findings) =>
    ['```json', JSON.stringify({ ...DONE, findings }), '```'].join('\n');
  const effects = {
    started() {},
    ended() {},
    groupEnded() {},
    run: async () => ({
      status: 0,
      signal: null,
      response: answered(answers.shift() ?? []),
      session: undefined,
      milliseconds: 1,
      timedOut: false,
      refused: [],
      errors: [],
    }),
  };
  const { ran } = await orchestrate(
    { steps: [{ repeat: { times: 3, until: 'no-blocking-findings', steps: [merging] } }] },
    effects,
  );
  assert.equal(ran.length, 2, because('C25', 'the repeat reads the blocking flag of the findings of a review-merger'));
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

contract('C26', 'the list of the instruction files that the kit writes is the one the instruction files name', () => {
  const list = instructionsList({ standards: ['rules/standards.md'], roles: { reviewer: 'rules/reviewer.md' } });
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
  const ordered = instructionsList({ standards: ['s.md'], roles: { reviewer: 'r.md', planner: 'p.md' } });
  assert.ok(
    ordered.indexOf('* reviewer:') < ordered.indexOf('* planner:'),
    because('C26', 'the roles stand in the order of roles'),
  );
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

contract('C27', 'the statistics read the label and the kind from the heading the spec-reviewer gives', () => {
  const heading = exampleEntry('C27', 'roles/spec-reviewer.md', 'Reporting', '### F1. ');
  for (const part of ['Serious', 'Contradiction']) {
    assert.ok(heading.includes(part), because('C27', `the heading of the example holds ${part}`));
  }
  const otherKinds = SPEC_REVIEW_KINDS.join(', ');
  const assertReadAs = (
    /** @type {string} */ finding,
    /** @type {{ label: number, kind: string }} */ expected,
    /** @type {string} */ what,
  ) => {
    assert.deepEqual(findingsOfFile(finding), [expected], because('C27', `${what}, its heading alone, is read`));
    assert.deepEqual(
      findingsOfFile(`${finding}\n\n${otherKinds}`),
      [expected],
      because('C27', `${what}, over a text that names other kinds, is read`),
    );
  };
  const graded = ['Serious', 'Minor'].flatMap((grade) =>
    [1, 12].map((label) => ({ grade, label, form: heading.replace('F1', `F${label}`).replace('Serious', grade) })),
  );
  for (const { grade, label, form } of graded) {
    for (const kind of SPEC_REVIEW_KINDS) {
      assertReadAs(form.replace('Contradiction', kind), { label, kind }, `F${label}, ${grade}, ${kind}`);
    }
  }
  assert.ok(read('roles/spec-reviewer.md').includes('`No kind`'), because('C27', 'the role names `No kind`'));
  assert.deepEqual(
    findingsOfFile(heading.replace('Serious', 'Minor').replace('Contradiction', 'No kind')),
    [{ label: 1, kind: 'unlabelled' }],
    because('C27', 'a finding of `No kind` is read with its label'),
  );
});

contract('C31', 'the output of harness-usage is read as the contract of harness-telemetry gives it', () => {
  const run = {
    harness: 'claude-code',
    project: '/p',
    role: 'implementer',
    started: '2026-11-02T09:15:00Z',
    first_call_input_tokens: 41200,
    reads_recorded: true,
    reads: [{ path: 'roles/implementer.md', whole: true, tokens: 2210 }],
  };
  const runs = observedRuns(JSON.stringify({ version: 1, since: '2026-11-01T00:00:00Z', runs: [run] }));
  assert.deepEqual(runs, [run], because('C31', 'a document with every field of the contract is read'));
  assert.throws(
    () => observedRuns(JSON.stringify({ version: 2, runs: [run] })),
    /version 2/,
    because('C31', 'a version it does not know is refused'),
  );
});

contract('C32', 'the line of the session trace and its path are as harness-telemetry reads them', () => {
  const fields = {
    time: '2026-12-13T02:08:11Z',
    project: '/work',
    unit: '0123-export-to-csv',
    variant: null,
    role: 'reviewer',
    author: 'Ada',
    harness: 'claude',
    session: 'a1',
  };
  const parsed = JSON.parse(sessionTraceLine(fields));
  assert.deepEqual(Object.entries(parsed), Object.entries({ version: 1, ...fields }), because('C32', 'the fields'));
  const path = '.local/state/agentrite/.session-trace/trace.jsonl';
  assert.equal(sessionTraceFile('/home/ada'), `/home/ada/${path}`, because('C32', 'the path'));
  const commands = read('COMMANDS.md');
  const start = commands.indexOf('\n## agentrite log\n');
  assert.notEqual(start, -1, because('C32', 'COMMANDS.md holds the section of log'));
  const section = commands.slice(start, commands.indexOf('\n## ', start + 1));
  for (const word of [path, ...HARNESSES.flatMap(({ session }) => session.variables)]) {
    assert.ok(section.includes(word), because('C32', `the section of log holds ${word}`));
  }
});

const EXTENSION_TITLE = 'the manifest of an extension is as EXTENSIONS.md shows it, and its command is started so';

contract('C33', EXTENSION_TITLE, async (testContext) => {
  const { parseManifest } = await import('../scripts/agentrite-extensions.mjs');
  const example = fencedBlocks(read('EXTENSIONS.md')).find(
    ({ heading, info }) => heading === 'The manifest' && info === 'json',
  );
  assert.ok(example, because('C33', 'EXTENSIONS.md holds an example under "The manifest"'));
  assert.deepEqual(
    parseManifest(example.content).commands,
    [{ name: 'epic', path: 'commands/epic.mjs' }],
    because('C33', 'the reader takes the example'),
  );
  assert.deepEqual(
    parseManifest(example.content).delegations,
    { approve: 'roles/epic-approver.md', complete: 'roles/epic-lander.md', decide: 'roles/epic-settler.md' },
    because('C33', 'the reader takes the delegations of the example'),
  );

  const project = temporaryDirectory(testContext, 'agentrite-contracts-');
  installKit(project);
  const settings = { defaultBranch: 'main', harnesses: ['claude'], sandbox: false, extensions: { epics: {} } };
  writeFileSync(join(project, 'agentrite.json'), kitSettingsText(settings));
  const command = 'console.log(JSON.stringify([process.argv.slice(2), process.cwd()])); process.exit(7);';
  writeExtension(project, 'epics', { commands: { epic: command } });
  const script = join(import.meta.dirname, '..', 'scripts', 'agentrite.mjs');

  const result = spawnSync(process.execPath, [script, 'epic', '--help', 'a b'], { cwd: project, encoding: 'utf-8' });

  assert.equal(result.status, 7, because('C33', `the status is passed on: ${result.stderr}`));
  assert.deepEqual(JSON.parse(result.stdout), [['--help', 'a b'], project], because('C33', 'arguments, directory'));
});

contract('C35', 'the wrapper reads the lines the reference-transaction hook refuses with', () => {
  const wrapper = read('container/unit-clone.sh');
  assert.ok(
    wrapper.includes('"$branch was not moved. Make these commits again"'),
    because('C35', 'the wrapper looks for the line of a forbidden trailer'),
  );
  assert.match(
    branchRefusal('main', []),
    /^main was not moved\. Make these commits again/m,
    because('C35', 'the checker prints it'),
  );
  assert.ok(wrapper.includes('"reference-transaction:"'), because('C35', 'the wrapper looks for the hook\'s own'));
  assert.match(
    read('container/hooks/reference-transaction'),
    /^ *echo "reference-transaction: /m,
    because('C35', 'the hook prints it'),
  );
  assert.match(
    read('container/check-branch-commits.mjs'),
    /^const REFUSED_LINE = 'check-branch-commits: refused';$/m,
    because('C35', 'the checker prints a line of its own with a refusal'),
  );
  assert.ok(
    read('container/hooks/reference-transaction').includes('*"check-branch-commits: refused"*) exit 1'),
    because('C35', 'the hook takes that line for a refusal'),
  );
});

contract('C39', 'an entry whose lines are broken at other spaces is read as the same entry', () => {
  const sentence = 'Saved in `.reviews/0001-x/full-2026-11-22T140211Z-model.md`, after the suites and the change check';
  const entries = [
    review(`${sentence}. Blocking findings: \`C1\`, \`C2\`. ${sentence}`),
    merged(`${sentence}. Blocking findings: none. ${sentence}`),
    proposalEntry('C1').replace('a reason', `${sentence}, ${sentence}`),
    `${decisionEntry('C1', 'to be fixed')} ${sentence}`,
  ];
  // The opening through the role, or the instant and author of a human, and then one word a line.
  const rewrapped = (/** @type {string} */ entry) => {
    const [opening] = /^- \S+ \[[^\]]*\](?: as the [a-z-]+,)?/.exec(entry) ?? [''];
    return [opening, ...entry.slice(opening.length + 1).split(' ').map((word) => `  ${word}`)];
  };
  for (const entry of entries) {
    const written = wrappedEntry(entry, 120);
    const other = rewrapped(entry);
    assert.notDeepEqual(other, written, because('C39', 'the two layouts break at other spaces'));
    const [first] = entriesOfBlock(written.join('\n'));
    const [second] = entriesOfBlock(other.join('\n'));
    assert.deepEqual(
      { ...second, firstLine: '' },
      { ...first, firstLine: '' },
      because('C39', 'logEntries reads the same entry'),
    );
    for (const read1 of [first, second]) {
      if (read1.role === null) continue;
      const opening = reviewOpening(read1);
      assert.ok(read1.firstLine.startsWith(opening), because('C39', 'the first line holds the opening'));
    }
    const record = (/** @type {string[]} */ lines) => ({
      u: { status: 'in-progress', record: `## Log\n\n- x\n\n${lines.join('\n')}\n` },
    });
    assert.deepEqual(
      findSplitEntries(record(written), record(other)),
      [],
      because('C39', 'the entry of the base, rewrapped, is the same entry to the change check'),
    );
  }
});

contract('C40', 'the grant and the three delegated command lines EXTENSIONS.md shows are taken', async () => {
  const { parseDecideArgs } = await import('../scripts/agentrite-decide.mjs');
  const blocks = fencedBlocks(read('EXTENSIONS.md')).filter(({ heading }) => heading === 'Taking a delegation');
  const grant = blocks.find(({ info, content }) => info === 'json' && content.includes('"delegations"'));
  assert.ok(grant, because('C40', 'EXTENSIONS.md shows a grant under "Taking a delegation"'));
  const { extensions } = JSON.parse(`{${grant.content}}`);
  // The role lines and the manifest the document shows hold together with the grant.
  const shown = fencedBlocks(read('EXTENSIONS.md'));
  const jsonOf = (/** @type {string} */ title) =>
    shown.find(({ heading, info }) => heading === title && info === 'json')?.content;
  const roleLines = JSON.parse(`{${jsonOf('A role of an extension')}}`);
  const asked = JSON.parse(/** @type {string} */ (jsonOf('The manifest'))).delegations;
  for (const [name, { delegations }] of Object.entries(extensions)) {
    for (const [action, role] of Object.entries(delegations)) {
      assert.equal(
        roleLines[/** @type {string} */ (role)],
        `node_modules/${name}/${asked[action]}`,
        because('C40', `the role line of ${role} names the file the manifest asks ${action} for`),
      );
    }
  }
  const template = JSON.parse(read('templates/project/agentrite.json'));
  Object.assign(template.roles, roleLines);
  assert.deepEqual(
    parseSettings(JSON.stringify({ ...template, extensions })).extensions,
    extensions,
    because('C40', 'parseSettings takes the grant with its role in roles'),
  );

  const lines = blocks
    .filter(({ info }) => info === 'sh')
    .flatMap(({ content }) => content.split('\n'))
    .filter((line) => line.startsWith('npx agentrite '));
  const commands = lines.map((line) => {
    const words = [...line.matchAll(/"([^"]*)"|(\S+)/g)].map((match) => match[1] ?? match[2]);
    const [, , command, ...args] = words;
    const parse = { approve: parseApproveArgs, complete: parseCompleteArgs, decide: parseDecideArgs }[command];
    assert.ok(parse(args).delegate, because('C40', `the parser of ${command} takes ${line}`));
    return command;
  });
  assert.deepEqual(commands, ['approve', 'complete', 'decide'], because('C40', 'the command lines are shown'));
});
