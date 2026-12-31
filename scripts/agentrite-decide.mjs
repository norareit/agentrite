import { parseArgs } from 'node:util';
import { DELEGATION_OPTIONS, DELEGATION_VALUES, delegateValueError } from './agentrite-delegation.mjs';
import { declineDecision, proposedDecline } from './agentrite-log-forms.mjs';
import { commitPrefix } from './agentrite-record.mjs';
import { tokensError } from './agentrite-run.mjs';

/** How `decide` is run, on one line. */
export const DECIDE_FORM =
  'usage: agentrite decide <unit> <label> (--declined | --to-be-fixed) --role <role> --author <author>';

const DECIDE_OPTIONS = /** @type {const} */ ({
  declined: { type: 'boolean' },
  'to-be-fixed': { type: 'boolean' },
  ...DELEGATION_OPTIONS,
});

/**
 * What `decide` is given: the unit, as it was given, the label of the finding, the decision and the delegate. All of
 * it is required. Throws the line that says what is wrong, a line feed and the form, for the entry point to print and
 * exit 2 with.
 *
 * @param {string[]} args
 * @returns {{
 *   unit: string,
 *   label: string,
 *   decision: 'declined' | 'to be fixed',
 *   delegate: import('./agentrite-delegation.mjs').Delegate,
 * }}
 */
export function parseDecideArgs(args) {
  // Not strict, so that an option the command does not take is named in the kit's words and not in node's.
  const { positionals, tokens } = parseArgs({
    args,
    options: DECIDE_OPTIONS,
    allowPositionals: true,
    strict: false,
    tokens: true,
  });
  const given = (tokens ?? []).filter((token) => token.kind === 'option');
  const value = (/** @type {string} */ name) => given.find((token) => token.name === name)?.value;
  const has = (/** @type {string} */ name) => given.some((token) => token.name === name);
  const [unit, label] = positionals;
  const [role, author] = [value('role'), value('author')];
  const error =
    tokensError(DECIDE_OPTIONS, DELEGATION_VALUES, tokens, 2) ??
    positionalError(unit, label) ??
    decisionError(has('declined'), has('to-be-fixed')) ??
    delegateError(role, author);
  if (error !== undefined) throw new Error(`${error}\n${DECIDE_FORM}`);
  return {
    unit,
    label,
    decision: has('declined') ? 'declined' : 'to be fixed',
    delegate: { role: /** @type {string} */ (role), author: /** @type {string} */ (author) },
  };
}

/**
 * @param {string | undefined} unit
 * @param {string | undefined} label
 * @returns {string | undefined}
 */
function positionalError(unit, label) {
  if (unit === undefined) return 'no unit given';
  if (label === undefined) return 'no label given';
  if (label === '') return 'the label is empty';
  return /[\s`]/.test(label) ? `the label ${JSON.stringify(label)} holds white space or a backtick` : undefined;
}

/**
 * @param {boolean} declined
 * @param {boolean} toBeFixed
 * @returns {string | undefined}
 */
function decisionError(declined, toBeFixed) {
  if (declined && toBeFixed) return 'both --declined and --to-be-fixed were given, and a decision is one of them';
  return declined || toBeFixed ? undefined : 'neither --declined nor --to-be-fixed was given';
}

/**
 * @param {string | undefined} role
 * @param {string | undefined} author
 * @returns {string | undefined}
 */
function delegateError(role, author) {
  if (role === undefined) return '--role was not given';
  if (author === undefined) return '--author was not given';
  return delegateValueError(role, author);
}

/**
 * @param {string} branch the branch checked out
 * @param {string} unitBranch
 * @returns {string}
 */
export function decideBranchRefusal(branch, unitBranch) {
  return (
    `the branch checked out is ${branch}, and a proposed decline of the unit is decided on its branch ${unitBranch} ` +
    "or a variant's branch of it"
  );
}

/**
 * @param {string} directory
 * @param {string} status
 * @returns {string | undefined} why no decline of a unit with this status is decided, or `undefined` for one in
 *   progress
 */
export function decideStatusRefusal(directory, status) {
  if (status === 'in-progress') return undefined;
  return (
    `the unit changes/${directory}/ is ${status}, and a proposed decline is decided by delegation on a unit that is ` +
    'in-progress'
  );
}

/**
 * The decline judged is the last the run proposes of the label, and a decision counts only when it stands after it,
 * so that a finding proposed again after a decision can be decided again.
 *
 * @param {import('./agentrite-log-forms.mjs').LogEntry[]} entries those of the run
 * @param {string} label
 * @param {string} runName the run as a message names it
 * @returns {string | undefined} why no decision on the label is taken, or `undefined`
 */
export function labelRefusal(entries, label, runName) {
  const proposed = entries.findLastIndex((entry) => proposedDecline(entry.text) === label);
  if (proposed === -1) {
    return `the run of ${runName} holds no proposed decline of ${label}, and only a proposed decline is decided`;
  }
  if (!entries.slice(proposed + 1).some((entry) => declineDecision(entry)?.label === label)) return undefined;
  return (
    `the run of ${runName} holds a decision on the proposed decline of ${label} already, and the human can ` +
    'overrule it by a later entry'
  );
}

/**
 * @param {string} kind
 * @param {string} directory the name of the unit's directory in `changes/`
 * @param {string} label
 * @returns {string}
 */
export function decideMessage(kind, directory, label) {
  return `${commitPrefix(kind)}-${directory.slice(0, 4)} Decide the proposed decline of ${label} by delegation`;
}

/**
 * @param {{ directory: string, label: string, decision: string, branch: string, hash: string, message: string }} made
 * @returns {string}
 */
export function decidedLine({ directory, label, decision, branch, hash, message }) {
  return (
    `changes/${directory}/: the proposed decline of ${label} is decided on ${branch}: ${decision}, in ${hash} ` +
    message
  );
}
