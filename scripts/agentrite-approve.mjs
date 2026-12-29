import { parseArgs } from 'node:util';
import { DELEGATION_OPTIONS, DELEGATION_VALUES, delegateOf, delegationError } from './agentrite-delegation.mjs';
import { tokensError } from './agentrite-run.mjs';
import { commitPrefix, loggedRecord } from './agentrite-record.mjs';
import { wrappedEntry } from './agentrite-wrap.mjs';

/** How `approve` is run, on one line. */
export const APPROVE_FORM = 'usage: agentrite approve <unit> [--role <role> --author <author>]';

const APPROVE_OPTIONS = DELEGATION_OPTIONS;

/**
 * What `approve` is given: the unit, as it was given, and the delegate of `--role` and `--author`, or `undefined`
 * without them. Throws the line that says what is wrong, a line feed and the form, for the entry point to print and
 * exit 2 with.
 *
 * @param {string[]} args
 * @returns {{ unit: string, delegate: import('./agentrite-delegation.mjs').Delegate | undefined }}
 */
export function parseApproveArgs(args) {
  // Not strict, so that an option the command does not take is named in the kit's words and not in node's.
  const { positionals, tokens } = parseArgs({
    args,
    options: APPROVE_OPTIONS,
    allowPositionals: true,
    strict: false,
    tokens: true,
  });
  const given = (tokens ?? []).filter((token) => token.kind === 'option');
  const value = (/** @type {string} */ name) => given.find((token) => token.name === name)?.value;
  const error =
    tokensError(APPROVE_OPTIONS, DELEGATION_VALUES, tokens) ??
    (positionals.length === 0 ? 'no unit given' : undefined) ??
    delegationError(value('role'), value('author'));
  if (error !== undefined) throw new Error(`${error}\n${APPROVE_FORM}`);
  return { unit: positionals[0], delegate: delegateOf(value('role'), value('author')) };
}

/**
 * The document whose approval a kind of unit is: the record of a task, and the spec of a feature or a bug.
 *
 * @param {string} kind
 * @returns {'record' | 'spec'}
 */
export function approvedDocument(kind) {
  return kind === 'task' ? 'record' : 'spec';
}

/**
 * @param {string} kind
 * @param {string} instant
 * @returns {string}
 */
export function approvalEntry(kind, instant) {
  return `- ${instant} [human] approved the ${approvedDocument(kind)}. The status is \`approved\``;
}

/**
 * @param {string} kind
 * @param {string} directory the name of the unit's directory in `changes/`
 * @returns {string}
 */
export function approvalMessage(kind, directory) {
  return `${commitPrefix(kind)}-${directory.slice(0, 4)} Approve the ${approvedDocument(kind)}`;
}

/**
 * The record approved: its `status` field set to `approved`, and the entry directly after the last entry of `## Log`.
 * Nothing else of the text changes.
 *
 * @param {string} record
 * @param {string} kind
 * @param {string} instant
 * @param {number | null} width the width the entry is wrapped at
 * @returns {string}
 */
export function approvedRecord(record, kind, instant, width) {
  return loggedRecord(record, 'approved', wrappedEntry(approvalEntry(kind, instant), width));
}

/**
 * @param {string} directory
 * @param {string} hash
 * @param {string} message
 * @returns {string}
 */
export function approvedLine(directory, hash, message) {
  return `changes/${directory}/ is approved, in ${hash} ${message}`;
}
