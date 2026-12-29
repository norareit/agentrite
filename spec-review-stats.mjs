#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, readdirSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { isEntryPoint } from './container/entry-point.mjs';
import { optionError } from './scripts/agentrite-run.mjs';
import { delegatedAction, logEntries } from './scripts/agentrite-log-forms.mjs';
import { isUnitDirectory } from './scripts/agentrite-units.mjs';
import { fieldFrom } from './scripts/check-changes.mjs';

/** The kinds of finding of "What you look for" of `roles/spec-reviewer.md`, in their order. */
export const SPEC_REVIEW_KINDS = [
  'Contradiction',
  'Uncheckable requirement',
  'Missing decision',
  'Plan detail',
  'Stale rationale',
  'Unfounded statement',
  'Unrecorded exception',
  'Scope',
];

const UNLABELLED = 'unlabelled';

export const STATS_FORM = 'usage: npm run spec-review-stats -- [--split <instant>]...';

const STATS_OPTIONS = { split: { type: /** @type {const} */ ('string'), multiple: true } };
const OPTION_VALUES = { split: 'an instant' };

/**
 * @typedef {{ label: number, kind: string | null }} Finding
 * @typedef {{ findings: Finding[] }} Review
 * @typedef {{ fresh: Finding[], again: number }} CountedReview
 * @typedef {{
 *   directory: string,
 *   status: string,
 *   firstReview: string,
 *   reviews: CountedReview[],
 *   firstWords: number | null,
 *   approvalWords: number | null,
 *   growth: number | null,
 * }} Unit
 * @typedef {{ from: string | null, to: string | null, units: Unit[] }} Period
 */

/**
 * Whether a value is an instant in the form of an entry of `## Log`, and a date that exists.
 *
 * @param {string} value
 * @returns {boolean}
 */
export function isInstant(value) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(value)) return false;
  const date = new Date(value);
  return !Number.isNaN(date.getTime()) && date.toISOString() === value.replace('Z', '.000Z');
}

/**
 * @param {string[]} args
 * @returns {{ splits: string[] }} the instants given, sorted and without duplicates
 * @throws {Error} a line that names what is wrong, then the form
 */
export function parseStatsArgs(args) {
  const { positionals, tokens } = parseArgs({
    args,
    options: STATS_OPTIONS,
    allowPositionals: true,
    strict: false,
    tokens: true,
  });
  const options = tokens.filter((token) => token.kind === 'option');
  const problem =
    options.map((token) => optionError(STATS_OPTIONS, OPTION_VALUES, token)).find(Boolean) ??
    (positionals.length > 0 ? `unexpected argument: ${positionals[0]}` : undefined);
  if (problem !== undefined) throw new Error(`${problem}\n${STATS_FORM}`);

  const values = options.map((token) => String(token.value));
  const invalid = values.find((value) => !isInstant(value));
  if (invalid !== undefined) {
    throw new Error(`--split takes an instant such as 2026-12-10T11:11:09Z, not ${invalid}\n${STATS_FORM}`);
  }
  return { splits: [...new Set(values)].sort() };
}

/**
 * @param {string} text the text of an entry of `## Log`
 * @param {string} directory the unit's directory name
 * @returns {string | null} the path of the findings file the entry names, or `null` when it names none of the unit
 */
export function findingsFilePath(text, directory) {
  const matched = /`(\.reviews\/([^/`\s]+)\/([^/`\s]+\.md))`/.exec(text);
  return matched !== null && matched[2] === directory ? matched[1] : null;
}

/**
 * @param {string} section the heading of a finding and the lines of its section
 * @returns {string} the first kind of finding the section names, or `unlabelled`
 */
function kindOf(section) {
  const named = SPEC_REVIEW_KINDS.map((kind) => ({
    kind,
    at: new RegExp(`\\b${kind.replace(' ', '\\s+')}\\b`, 'i').exec(section)?.index,
  })).filter(({ at }) => at !== undefined);
  if (named.length === 0) return UNLABELLED;
  return named.reduce((first, next) => (next.at < first.at ? next : first)).kind;
}

/**
 * @param {string} text a findings file
 * @returns {Finding[]} its findings in their order, each label once
 */
export function findingsOfFile(text) {
  const lines = text.split(/\r?\n/);
  /** @type {Finding[]} */
  const findings = [];
  lines.forEach((line, index) => {
    const heading = /^(#{1,6}) +F(\d+)(?=[.:\s]|$)/.exec(line);
    if (heading === null) return;
    const label = Number(heading[2]);
    if (findings.some((finding) => finding.label === label)) return;
    const level = heading[1].length;
    const after = lines.findIndex((next, nextIndex) => {
      const nextHeading = /^(#{1,6}) /.exec(next);
      return nextIndex > index && nextHeading !== null && nextHeading[1].length <= level;
    });
    const section = lines.slice(index, after === -1 ? lines.length : after).join('\n');
    findings.push({ label, kind: kindOf(section) });
  });
  return findings;
}

/**
 * @param {string} text the text of an entry of `## Log`
 * @returns {number[]} the numbers of the labels it names, in order, as `F1 to F3` and `F1` through `F3` give 1, 2 and 3
 */
export function labelsOfEntry(text) {
  /** @type {Set<number>} */
  const labels = new Set();
  // A sentence that says which findings were checked names labels the review did not return.
  const returned = text.replace(/\b(?:Checked|[Tt]he verification of)\b.*?(?=\.(?:\s|$)| and [Ff]indings?\b)/gs, ' ');
  const withoutRanges = returned.replace(/\bF(\d+)`?\s+(?:to|through)\s+`?F(\d+)\b/g, (range, first, last) => {
    for (let label = Number(first); label <= Number(last); label++) labels.add(label);
    return ' ';
  });
  for (const [, label] of withoutRanges.matchAll(/\bF(\d+)\b/g)) labels.add(Number(label));
  return [...labels].sort((first, second) => first - second);
}

/**
 * @param {Review[]} reviews the reviews of a unit in their order
 * @returns {CountedReview[]} for each, its new findings and the number reported again. A review after the first whose
 *   lowest label is 1 numbered afresh, and all its findings are new
 */
export function countedReviews(reviews) {
  /** @type {Set<number>} */
  const seen = new Set();
  return reviews.map(({ findings }, index) => {
    const afresh = index > 0 && Math.min(...findings.map(({ label }) => label)) === 1;
    const fresh = findings.filter(({ label }) => afresh || !seen.has(label));
    for (const { label } of findings) seen.add(label);
    return { fresh, again: findings.length - fresh.length };
  });
}

/**
 * @param {string} text
 * @returns {number} the runs of what is not white space
 */
export function wordCount(text) {
  return text.split(/\s+/).filter((word) => word !== '').length;
}

/**
 * @param {import('./scripts/agentrite-log-forms.mjs').LogEntry[]} entries the entries of `## Log`
 * @param {number} firstReview the index of the unit's first spec review
 * @returns {number} the index of the first entry after it that records the approval, or -1
 */
export function approvalIndex(entries, firstReview) {
  return entries.findIndex(
    (entry, index) =>
      index > firstReview &&
      ((entry.author === 'human' && entry.text.includes('The status is `approved`')) ||
        delegatedAction(entry) === 'approve'),
  );
}

/**
 * @param {number | null} first words at the first review
 * @param {number | null} approval words at the approval
 * @returns {number | null} the growth in percent, or `null` when a count is unknown or the first is 0
 */
export function growthOf(first, approval) {
  if (first === null || approval === null || first === 0) return null;
  return ((approval - first) / first) * 100;
}

/**
 * @param {Unit[]} units
 * @param {string[]} splits instants, sorted
 * @returns {Period[]} the periods that hold a unit, by the instant of each unit's first review
 */
export function periodsOf(units, splits) {
  const starts = [null, ...splits];
  return starts
    .map((from, index) => ({ from, to: splits[index] ?? null }))
    .map(({ from, to }) => ({
      from,
      to,
      units: units.filter(
        ({ firstReview }) => (from === null || firstReview >= from) && (to === null || firstReview < to),
      ),
    }))
    .filter(({ units: held }) => held.length > 0);
}

/**
 * @param {number[]} numbers
 * @returns {number}
 */
function sum(numbers) {
  return numbers.reduce((total, number) => total + number, 0);
}

/**
 * @param {Unit[]} units the units of a period
 */
export function periodSummary(units) {
  const count = units.length;
  const second = units.flatMap(({ reviews }) => reviews.slice(1, 2));
  const later = units.flatMap(({ reviews }) => reviews.slice(2));
  const growths = units.flatMap(({ growth }) => (growth === null ? [] : [growth]));
  const fresh = units.flatMap(({ reviews }) => reviews.flatMap((review) => review.fresh));
  const withKind = fresh.filter(({ kind }) => kind !== null);
  const kinds = [...SPEC_REVIEW_KINDS, UNLABELLED].map((kind) => ({
    kind,
    count: withKind.filter((finding) => finding.kind === kind).length,
  }));
  return {
    units: count,
    reviews: sum(units.map(({ reviews }) => reviews.length)) / count,
    newFindings: fresh.length / count,
    firstReview: sum(units.map(({ reviews }) => reviews[0].fresh.length)) / count,
    secondReviews: second.length,
    secondNewFindings: second.length === 0 ? null : sum(second.map((review) => review.fresh.length)) / second.length,
    laterReviews: later.length,
    laterNewFindings: later.length === 0 ? null : sum(later.map((review) => review.fresh.length)) / later.length,
    growthUnits: growths.length,
    growthMean: growths.length === 0 ? null : sum(growths) / growths.length,
    growthLeast: growths.length === 0 ? null : Math.min(...growths),
    growthGreatest: growths.length === 0 ? null : Math.max(...growths),
    kinds,
    kindedFindings: withKind.length,
    unkindedFindings: fresh.length - withKind.length,
  };
}

/**
 * @param {number} growth in percent
 * @returns {string} a whole percent with its sign
 */
export function percentWithSign(growth) {
  const rounded = Math.round(growth);
  return `${rounded < 0 ? '-' : '+'}${Math.abs(rounded)}%`;
}

/**
 * @param {number} number
 * @param {string} noun
 * @returns {string} the number and the noun, in the plural unless the number is 1
 */
function pluralized(number, noun) {
  return `${number} ${noun}${number === 1 ? '' : 's'}`;
}

/**
 * @param {Period} period
 * @returns {string[]} the lines of its block
 */
export function periodLines({ from, to, units }) {
  const summary = periodSummary(units);
  const growth =
    summary.growthMean === null
      ? 'none'
      : `${percentWithSign(summary.growthMean)}, from ${percentWithSign(summary.growthLeast)} to ` +
        percentWithSign(summary.growthGreatest);
  const overReviews = (/** @type {number | null} */ mean, /** @type {number} */ reviews) =>
    `${mean === null ? 'none' : mean.toFixed(1)}, over ${pluralized(reviews, 'review')}`;
  const share = (/** @type {number} */ kindCount) =>
    `${summary.kindedFindings === 0 ? 0 : Math.round((kindCount / summary.kindedFindings) * 100)}%`;
  return [
    `Period from ${from ?? 'the start'} to ${to ?? 'now'}`,
    `  Units: ${summary.units}`,
    `  Spec reviews per unit: ${summary.reviews.toFixed(1)}`,
    `  New findings per unit: ${summary.newFindings.toFixed(1)}`,
    `  New findings of the first review per unit: ${summary.firstReview.toFixed(1)}`,
    `  New findings of a second review: ${overReviews(summary.secondNewFindings, summary.secondReviews)}`,
    `  New findings of a later review: ${overReviews(summary.laterNewFindings, summary.laterReviews)}`,
    `  Growth of the spec: ${growth}, over ${pluralized(summary.growthUnits, 'unit')}`,
    `  Kinds of the ${summary.kindedFindings} new findings that have a kind:`,
    ...summary.kinds.map(({ kind, count }) => `    ${kind}: ${count}, ${share(count)}`),
    `  New findings without a kind: ${summary.unkindedFindings}`,
  ];
}

/**
 * @param {Unit} unit
 * @returns {string} its line
 */
export function unitLine({ directory, status, reviews, firstWords, approvalWords, growth }) {
  const growthPart = growth === null ? '' : ` (${percentWithSign(growth)})`;
  return (
    `${directory}: ${pluralized(reviews.length, 'spec review')}, ` +
    `new ${reviews.map((review) => review.fresh.length).join(' ')}, ` +
    `again ${sum(reviews.map((review) => review.again))}, ` +
    `words ${firstWords ?? '?'} to ${approvalWords ?? '?'}${growthPart}, ${status}`
  );
}

/**
 * @param {string} revision a commit, or a commit and `^`
 * @param {string} directory
 * @param {string} document a file of the unit's directory
 * @returns {string | null} its text at the revision, or `null` when git cannot show it
 */
function textAt(revision, directory, document) {
  try {
    return execFileSync('git', ['show', `${revision}:changes/${directory}/${document}`], {
      encoding: 'utf-8',
      maxBuffer: 1 << 26,
      stdio: ['ignore', 'pipe', 'ignore'],
    });
  } catch {
    return null;
  }
}

/**
 * @param {string} directory
 * @param {import('./scripts/agentrite-log-forms.mjs').LogEntry} entry
 * @returns {string | null} the commit that added the entry to the unit's record, or `null` when git finds none
 */
function commitAdding(directory, { timestamp, author, firstLine, text }) {
  const opening = `- ${timestamp} [${author}]`;
  // An entry wrapped inside its opening stands in the record by its first line alone.
  const needle = firstLine.startsWith(opening) ? opening : firstLine.trimEnd();
  const output = execFileSync(
    'git',
    ['log', '--reverse', '--format=%H', `-S${needle}`, '--', `changes/${directory}/record.md`],
    { encoding: 'utf-8', maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] },
  );
  // Entries of one second and one author share the needle, so the record of the commit has to hold the entry itself.
  const holds = (/** @type {string} */ commit) =>
    logEntries(textAt(commit, directory, 'record.md') ?? '').some(
      (entry) => entry.timestamp === timestamp && entry.author === author && entry.text === text,
    );
  const commits = output.split('\n').filter((line) => line !== '');
  return commits.find(holds) ?? null;
}

/**
 * @param {string} revision a commit, or a commit and `^`
 * @param {string} directory
 * @returns {number | null} the words of the unit's `spec.md` at the revision, or `null` when git cannot show it
 */
function wordsAt(revision, directory) {
  const text = textAt(revision, directory, 'spec.md');
  return text === null ? null : wordCount(text);
}

/**
 * @param {string} path a path below the working directory
 * @returns {boolean} whether it is a regular file that no link stands in the way of, in any part of the path
 */
function isRegularFileWithoutLinks(path) {
  if (!lstatSync(path, { throwIfNoEntry: false })?.isFile()) return false;
  return realpathSync(path) === join(realpathSync('.'), path);
}

/**
 * @param {string} directory
 * @param {{ text: string }} entry a spec review
 * @returns {Review}
 */
function reviewOf(directory, entry) {
  const path = findingsFilePath(entry.text, directory);
  if (path !== null && isRegularFileWithoutLinks(path)) {
    return { findings: findingsOfFile(readFileSync(path, 'utf-8')) };
  }
  return { findings: labelsOfEntry(entry.text).map((label) => ({ label, kind: null })) };
}

/**
 * @param {string} directory
 * @param {string} record
 * @returns {Unit | null} the unit, or `null` when its record holds no spec review
 */
function unitOf(directory, record) {
  const entries = logEntries(record);
  // A delegated entry is no review, though a role of an extension may have the name of the spec-reviewer.
  const isReview = (entry) => entry.role === 'spec-reviewer' && delegatedAction(entry) === null;
  const firstIndex = entries.findIndex(isReview);
  if (firstIndex === -1) return null;
  const reviewEntries = entries.filter(isReview);

  const firstCommit = commitAdding(directory, reviewEntries[0]);
  const firstWords = firstCommit === null ? null : wordsAt(`${firstCommit}^`, directory);
  const approval = entries[approvalIndex(entries, firstIndex)];
  const approvalCommit = approval === undefined ? null : commitAdding(directory, approval);
  const approvalWords = approvalCommit === null ? null : wordsAt(approvalCommit, directory);
  return {
    directory,
    status: fieldFrom(record, 'status', `changes/${directory}/record.md`),
    firstReview: reviewEntries[0].timestamp,
    reviews: countedReviews(reviewEntries.map((entry) => reviewOf(directory, entry))),
    firstWords,
    approvalWords,
    growth: growthOf(firstWords, approvalWords),
  };
}

/**
 * @returns {boolean} whether the working directory is the root of a git repository that holds `changes/`
 */
function atRepositoryRoot() {
  try {
    const top = execFileSync('git', ['rev-parse', '--show-toplevel'], {
      encoding: 'utf-8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    return (
      realpathSync(top) === realpathSync(process.cwd()) && existsSync('changes') && statSync('changes').isDirectory()
    );
  } catch {
    return false;
  }
}

/**
 * @param {string[]} splits
 * @returns {string} what the command prints
 */
function statistics(splits) {
  const units = readdirSync('changes')
    .filter(isUnitDirectory)
    .sort()
    .flatMap((directory) => {
      const recordFile = join('changes', directory, 'record.md');
      if (!lstatSync(recordFile, { throwIfNoEntry: false })?.isFile()) return [];
      return unitOf(directory, readFileSync(recordFile, 'utf-8')) ?? [];
    });
  const blocks = periodsOf(units, splits).map((period) => periodLines(period).join('\n'));
  return [units.map(unitLine).join('\n'), ...blocks].filter((part) => part !== '').join('\n\n');
}

if (isEntryPoint(import.meta.url)) {
  let splits;
  try {
    ({ splits } = parseStatsArgs(process.argv.slice(2)));
  } catch (error) {
    console.error(error.message);
    process.exit(2);
  }
  if (!atRepositoryRoot()) {
    console.error(
      `spec-review-stats: run it at the root of a git repository that holds changes/, and ${process.cwd()} is not one`,
    );
    process.exit(1);
  }
  console.log(statistics(splits));
}
