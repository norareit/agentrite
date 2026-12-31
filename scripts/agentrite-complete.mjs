import { parseArgs } from 'node:util';
import { DELEGATION_OPTIONS, DELEGATION_VALUES, readDelegation } from './agentrite-delegation.mjs';
import {
  declineDecision,
  delegatedAction,
  implementerDecline,
  implementerDeclineDecision,
  isSourceReview,
  proposedDecline,
  reviewForm,
  runEntries,
} from './agentrite-log-forms.mjs';
import { VARIANT_PATTERN } from './agentrite-orchestrate.mjs';
import { commitPrefix, loggedRecord } from './agentrite-record.mjs';
import { tokensError } from './agentrite-run.mjs';
import { untickedTaskCount } from './check-changes.mjs';

/** How `complete` is run, on one line. */
export const COMPLETE_FORM = 'usage: agentrite complete <unit> [--force | --role <role> --author <author>]';

const COMPLETE_OPTIONS = /** @type {const} */ ({ force: { type: 'boolean' }, ...DELEGATION_OPTIONS });

/**
 * What `complete` is given: the unit, as it was given, whether `--force` was, and the delegate of `--role` and
 * `--author`, or `undefined` without them. Throws the line that says what is wrong, a line feed and the form, for the
 * entry point to print and exit 2 with.
 *
 * @param {string[]} args
 * @returns {{ unit: string, force: boolean, delegate: import('./agentrite-delegation.mjs').Delegate | undefined }}
 */
export function parseCompleteArgs(args) {
  // Not strict, so that an option the command does not take is named in the kit's words and not in node's.
  const { positionals, tokens } = parseArgs({
    args,
    options: COMPLETE_OPTIONS,
    allowPositionals: true,
    strict: false,
    tokens: true,
  });
  const given = (tokens ?? []).filter((token) => token.kind === 'option');
  const value = (/** @type {string} */ name) => given.find((token) => token.name === name)?.value;
  const force = given.some((token) => token.name === 'force');
  const delegation = readDelegation(value, force);
  const error =
    tokensError(COMPLETE_OPTIONS, DELEGATION_VALUES, tokens) ??
    (positionals.length === 0 ? 'no unit given' : undefined) ??
    delegation.error;
  if (error !== undefined) throw new Error(`${error}\n${COMPLETE_FORM}`);
  return { unit: positionals[0], force, delegate: delegation.delegate };
}

/**
 * @param {string} branch the branch checked out
 * @param {string} unitBranch the branch of the unit, as its kind's prefix, a hyphen and the name of its directory
 * @returns {{ variant: string | null } | null} the run the branch is of, `null` for the unit's branch and the name of
 *   the variant for a variant's branch, or `null` when the branch is neither
 */
export function runOfBranch(branch, unitBranch) {
  if (branch === unitBranch) return { variant: null };
  const variant = branch.startsWith(`${unitBranch}--`) ? branch.slice(unitBranch.length + 2) : null;
  if (variant === null || !new RegExp(`^${VARIANT_PATTERN}$`).test(variant)) return null;
  return { variant };
}

/**
 * @param {string} branch
 * @param {string} unitBranch
 * @returns {string}
 */
export function branchRefusal(branch, unitBranch) {
  return (
    `the branch checked out is ${branch}, and the unit is set to implemented on its branch ${unitBranch} ` +
    "or a variant's branch of it"
  );
}

/**
 * @param {string} directory
 * @param {string} status
 * @returns {string | undefined} why a unit with this status is not set to implemented, or `undefined` for one in
 *   progress
 */
export function statusRefusal(directory, status) {
  const unit = `the unit changes/${directory}/`;
  if (status === 'in-progress') return undefined;
  if (status === 'implemented') {
    return (
      `${unit} is implemented already on the branch checked out, and a later correction is an amendment, or a new ` +
      'unit that names it in supersedes'
    );
  }
  if (status === 'cancelled') {
    return (
      `${unit} is cancelled, and a cancelled unit is never set back: taking it up again is a new unit that names ` +
      'it in supersedes'
    );
  }
  if (status === 'draft') {
    return `${unit} is not approved, and a unit is approved on the default branch with npx agentrite approve`;
  }
  if (status === 'approved') {
    return `${unit} is approved and its work has not begun, and the implementer moves it to in-progress as it begins`;
  }
  return `${unit} is ${status}, and a unit is set to implemented from in-progress`;
}

/**
 * @param {string} directory
 * @param {string} kind
 * @param {string | undefined} plan the text of the unit's `plan.md`, or `undefined` when it has none
 * @returns {string | undefined} why the plan stops the unit, or `undefined`
 */
export function planRefusal(directory, kind, plan) {
  const planFile = `changes/${directory}/plan.md`;
  if (plan === undefined) {
    return kind === 'feature' ? `${planFile} does not exist, and a feature is built by its plan` : undefined;
  }
  const open = untickedTaskCount(plan);
  if (open === 0) return undefined;
  return `${planFile} has ${open} task${open === 1 ? '' : 's'} not ticked`;
}

/**
 * @param {string} revListOutput what `git rev-list --parents` printed: a commit and its parents on each line
 * @returns {{ commit: string, parents: string[] }[]} the commits in its order, each with its parents
 */
export function parentsListed(revListOutput) {
  return revListOutput
    .split('\n')
    .filter((line) => line !== '')
    .map((line) => {
      const [commit, ...parents] = line.split(' ');
      return { commit, parents };
    });
}

/**
 * @param {string} diffOutput what `git diff --no-renames --name-only -z` printed: the paths from the top of the
 *   repository, a renamed file by both of them
 * @param {string} prefix the path from the top of the repository to the project root
 * @param {string} directory the name of the unit's directory in `changes/`
 * @returns {string[]} the paths that are not in the unit's directory
 */
export function filesOutside(diffOutput, prefix, directory) {
  const own = `${prefix}changes/${directory}/`;
  return diffOutput.split('\0').filter((path) => path !== '' && !path.startsWith(own));
}

/**
 * @param {import('./agentrite-log-forms.mjs').LogEntry} entry
 * @returns {boolean} whether it is of the reviewer or the review-merger. A delegated entry is none, though a role of
 *   an extension may have either name
 */
function isReviewing(entry) {
  return (entry.role === 'reviewer' || entry.role === 'review-merger') && delegatedAction(entry) === null;
}

/**
 * @param {import('./agentrite-log-forms.mjs').LogEntry} entry
 * @returns {boolean} whether it is a review that is not a source review
 */
function isMergedOrSingleReview(entry) {
  return isReviewing(entry) && !(entry.role === 'reviewer' && isSourceReview(entry.text));
}

/**
 * The last review of a run: its last entry of the reviewer or the review-merger that is not a source review. Refused
 * when the run has none, when a source review stands after it or stands with none before it, and when it is not of the
 * form of a review.
 *
 * @param {import('./agentrite-log-forms.mjs').LogEntry[]} entries every entry of `## Log`
 * @param {string | null} variant the run, `null` for the unit's branch
 * @param {string} runName the run as a message names it
 * @returns {{ commit: string, blocking: string[], index: number }} the commit it names, the labels it lists as
 *   blocking and still open, and the place of its entry among `entries`
 */
export function lastReview(entries, variant, runName) {
  const reviewing = runEntries(entries, variant).filter(isReviewing);
  const last = reviewing.findLast(isMergedOrSingleReview);
  const unmerged = !reviewing.slice(last === undefined ? 0 : reviewing.indexOf(last) + 1).every(isMergedOrSingleReview);
  if (last === undefined && !unmerged) {
    throw new Error(`the run of ${runName} has no review, and the reviewer reviews the unit first`);
  }
  if (unmerged) {
    const since = last === undefined ? '' : ` since the last review, at ${last.timestamp},`;
    throw new Error(
      `the reviews of ${runName}${since} have not been merged, and a run of the review-merger lets the command go on`,
    );
  }
  const reviewed = /** @type {import('./agentrite-log-forms.mjs').LogEntry} */ (last);
  const form = reviewForm(reviewed.text, /** @type {'reviewer' | 'review-merger'} */ (reviewed.role));
  // The commit that added the entry is found by its opening on one line, so an entry wrapped inside it is refused.
  if (form === null || !reviewed.firstLine.startsWith(reviewOpening(reviewed))) {
    throw new Error(
      `the last review of ${runName}, at ${reviewed.timestamp}, is not of the form the command reads, and a review ` +
        'in that form, as a delta review of the commit checked out, lets the command go on',
    );
  }
  return { ...form, index: entries.indexOf(reviewed) };
}

/**
 * @param {{ timestamp: string, author: string, role: string | null }} entry an entry of the reviewer or the
 *   review-merger
 * @returns {string} the opening of the entry, up to and including its role, as it stands on its first line
 */
export function reviewOpening(entry) {
  return `- ${entry.timestamp} [${entry.author}] as the ${entry.role}`;
}

/**
 * @param {string} text
 * @param {string} opening
 * @returns {number} how many lines of `text` start with `opening`, read literally
 */
export function openingCount(text, opening) {
  return text.split('\n').filter((line) => line.startsWith(opening)).length;
}

/**
 * The commit that added an entry: the first of `listed` that holds its opening more often than each of its parents,
 * a commit with no parent compared with none.
 *
 * @param {{ commit: string, parents: string[] }[]} listed the commits that changed the record, newest first
 * @param {(commit: string) => number} countOf how often a commit holds the opening, asked for no commit after the one
 *   found and its parents
 * @returns {{ commit: string, parents: string[] }}
 */
export function addingCommit(listed, countOf) {
  const found = listed.find(({ commit, parents }) => {
    const parentCounts = parents.length === 0 ? [0] : parents.map(countOf);
    return parentCounts.every((count) => countOf(commit) > count);
  });
  // lastReview refuses an entry whose opening is not on its first line, and the entry is in the record of the commit
  // checked out, so that following back the parents that hold it ends at a commit that qualifies.
  if (found === undefined) throw new Error('the history holds no commit that adds the entry of the last review');
  return found;
}

/**
 * @param {{ directory: string, timestamp: string, commit: string, parent: string | null, files: string[] }} found
 *   the unit, the instant of the last review, the commit that added its entry and its parent by their short hashes,
 *   `null` for no parent in the history held, and the files outside the unit that commit touches
 * @returns {string}
 */
export function reviewCommitRefusal({ directory, timestamp, commit, parent, files }) {
  const recovery =
    parent === null
      ? 'and has no parent in the history the repository holds: fetching the full history, or another review, lets ' +
        'the command go on'
      : `so the reviewer reviews it again from ${parent}, the parent of that commit`;
  return [
    `these files outside changes/${directory}/ are in ${commit}, the commit that added the last review, at ` +
      `${timestamp}:`,
    ...files.map((file) => `- ${file}`),
    `The commit of the last review also holds other work, ${recovery}`,
  ].join('\n');
}

/**
 * @param {string} timestamp the instant of the last review
 * @param {string} merge the merge commit by its short hash
 * @returns {string}
 */
export function mergeRefusal(timestamp, merge) {
  return (
    `the commits from the last review, at ${timestamp}, on include the merge commit ${merge}, and the command reads ` +
    'no merge: rebasing the branch on the default branch, or another review, lets the command go on'
  );
}

/**
 * @param {{ directory: string, timestamp: string, commit: string, files: string[] }} changed the unit, the instant
 *   of the last review, the commit that added its entry by its short hash, and the files outside the unit that the
 *   commits after it touch, newest commit first
 * @returns {string}
 */
export function changedAfterRefusal({ directory, timestamp, commit, files }) {
  return [
    `these files outside changes/${directory}/ changed in the commits after ${commit}, which added the last review, ` +
      `at ${timestamp}:`,
    ...[...new Set(files)].map((file) => `- ${file}`),
    'The work changed after the last review, so the reviewer reviews it again',
  ].join('\n');
}

/**
 * @param {import('./agentrite-log-forms.mjs').LogEntry[]} before the entries of a run that stand before a decline
 * @param {string} label
 * @returns {boolean} whether the last review among them lists the label as not blocking: `false` when there is no such
 *   review, or it is not of the form
 */
function shownNotToBlock(before, label) {
  const reviewed = before.findLast(isMergedOrSingleReview);
  if (reviewed === undefined) return false;
  const form = reviewForm(reviewed.text, /** @type {'reviewer' | 'review-merger'} */ (reviewed.role));
  return form !== null && !form.blocking.includes(label);
}

/**
 * @param {import('./agentrite-log-forms.mjs').LogEntry[]} run the entries of a run
 * @returns {string[]} the labels of the declines without the human that need a decision and have none, each once
 */
function refusedDeclines(run) {
  const labels = run.flatMap((entry, position) => {
    const label = implementerDecline(entry.text);
    if (label === null || shownNotToBlock(run.slice(0, position), label)) return [];
    const decided = run.slice(position + 1).some((later) => implementerDeclineDecision(later)?.label === label);
    return decided ? [] : [label];
  });
  return [...new Set(labels)];
}

/**
 * @param {string[]} labels at least one
 * @returns {string}
 */
function declinesRefusal(labels) {
  if (labels.length === 1) {
    return (
      `the review before the decline of ${labels[0]} does not show that it does not block, and the human ` +
      'decides it'
    );
  }
  return (
    `the reviews before the declines of ${labels.join(', ')} do not show that they do not block, and the human ` +
    'decides them'
  );
}

/**
 * What the record still holds back after the last review, in order: a blocking finding still open, a proposed
 * decline the human has not decided, a decline without the human that the review before it does not show to be of a
 * finding that does not block and that the human has not decided, and a decision to fix a finding that no review has
 * seen applied.
 *
 * @param {import('./agentrite-log-forms.mjs').LogEntry[]} entries every entry of `## Log`
 * @param {string | null} variant
 * @param {{ blocking: string[], index: number }} review the last review of the run
 * @returns {string | undefined}
 */
export function decisionsRefusal(entries, variant, review) {
  if (review.blocking.length > 0) {
    return `the last review lists blocking findings still open: ${review.blocking.join(', ')}`;
  }
  const run = runEntries(entries, variant);
  const undecided = run.flatMap((entry, position) => {
    const label = proposedDecline(entry.text);
    const decided = run.slice(position + 1).some((later) => declineDecision(later)?.label === label);
    return label === null || decided ? [] : [label];
  });
  if (undecided.length > 0) {
    const labels = [...new Set(undecided)];
    return `the proposed declines of ${labels.join(', ')} have no decision of the human, and the human decides them`;
  }
  const refused = refusedDeclines(run);
  if (refused.length > 0) return declinesRefusal(refused);
  return unreviewedFixRefusal(runEntries(entries.slice(review.index + 1), variant));
}

/**
 * @param {import('./agentrite-log-forms.mjs').LogEntry[]} since the entries of a run after its last review
 * @returns {string | undefined} why a decision to fix among them holds the unit back, or `undefined` without one
 */
function unreviewedFixRefusal(since) {
  const toFix = since.flatMap((entry) => {
    const decided = declineDecision(entry) ?? implementerDeclineDecision(entry);
    return decided?.decision === 'to be fixed' ? [{ label: decided.label, byHuman: entry.author === 'human' }] : [];
  });
  if (toFix.length === 0) return undefined;
  const labels = toFix.map(({ label }) => label);
  if (toFix.every(({ byHuman }) => byHuman)) {
    return `the human decided ${labels.join(', ')} to be fixed after the last review, and the fix is reviewed first`;
  }
  const once = [...new Set(labels)].join(', ');
  return `the decision to fix ${once} came after the last review, and the fix is reviewed first`;
}

/**
 * @param {string} instant
 * @param {string} branch the branch checked out
 * @returns {string} the entry of `--force`, on one line
 */
export function forcedCompletionEntry(instant, branch) {
  return (
    `- ${instant} [human] set the unit to implemented by force on \`${branch}\`, without the checks of the review. ` +
    'The status is `implemented`'
  );
}

/**
 * @param {string} instant
 * @param {string} commit the commit the last review names, as its entry has it
 * @returns {string} the entry, on one line
 */
export function completionEntry(instant, commit) {
  return (
    `- ${instant} [human] set the unit to implemented, on the review at \`${commit}\`. ` +
    'The status is `implemented`'
  );
}

/**
 * @param {string} record
 * @param {string[]} entryLines
 * @returns {string} the record with its status set to `implemented` and the entry after the last one of `## Log`
 */
export function completedRecord(record, entryLines) {
  return loggedRecord(record, 'implemented', entryLines);
}

/**
 * @param {string} kind
 * @param {string} directory the name of the unit's directory in `changes/`
 * @returns {string}
 */
export function completionMessage(kind, directory) {
  return `${commitPrefix(kind)}-${directory.slice(0, 4)} Set the unit to implemented`;
}

/**
 * @param {string} directory
 * @param {string} branch
 * @param {string} hash
 * @param {string} message
 * @returns {string}
 */
export function completedLine(directory, branch, hash, message) {
  return `changes/${directory}/ is implemented on ${branch}, in ${hash} ${message}`;
}
