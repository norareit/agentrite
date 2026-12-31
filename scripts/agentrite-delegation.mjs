import { bracketError, lineBreakError, logEntry } from './agentrite-log.mjs';
import { DELEGATED_ACTIONS, SETTINGS_FILE } from './agentrite-settings.mjs';

/**
 * What `approve`, `complete` and `decide` do by a role of an extension, as far as it is a matter of the arguments,
 * the settings and the record's entries. It reads no file and runs no program.
 *
 * @typedef {{ role: string, author: string }} Delegate The role and the author the two options give.
 * @typedef {Delegate & { extension: string, variant: string | null }} Delegation A delegate with the extension that
 *   the project grants the role by, and the variant of the run.
 */

export const DELEGATION_OPTIONS = /** @type {const} */ ({ role: { type: 'string' }, author: { type: 'string' } });

/** What each of the two options takes, as the line that says none was given names it. */
export const DELEGATION_VALUES = { role: 'a role', author: 'an author' };

/**
 * What is wrong with the two options of a delegated command as they were given, or `undefined`.
 *
 * @param {string | undefined} role
 * @param {string | undefined} author
 * @param {boolean} force whether `--force` was given too
 * @returns {string | undefined}
 */
function delegationError(role, author, force) {
  if (role === undefined && author === undefined) return undefined;
  if (force) {
    return '--force is not given with --role or --author: setting a unit `implemented` by force is never delegated';
  }
  if (role === undefined || author === undefined) {
    const missing = role === undefined ? '--role' : '--author';
    return `--role and --author are given both or neither, and ${missing} was not given`;
  }
  return delegateValueError(role, author);
}

/**
 * What is wrong with the values of `--role` and `--author` that were both given, or `undefined`.
 *
 * @param {string} role
 * @param {string} author
 * @returns {string | undefined}
 */
export function delegateValueError(role, author) {
  const broken = lineBreakError('role', role) ?? lineBreakError('author', author) ?? bracketError(author);
  if (broken !== undefined) return broken;
  return author === 'human' ? '--author is human, and a delegated entry is never that of the human' : undefined;
}

/**
 * @param {string | undefined} role
 * @param {string | undefined} author
 * @returns {Delegate | undefined} the delegate of options `delegationError` passed, `undefined` without them
 */
function delegateOf(role, author) {
  return role === undefined || author === undefined ? undefined : { role, author };
}

/**
 * The two options of a delegated command, read from its arguments.
 *
 * @param {(name: string) => string | undefined} value the value an option was given
 * @param {boolean} [force] whether `--force` was given too
 * @returns {{ error: string | undefined, delegate: Delegate | undefined }} what is wrong with them, and else the
 *   delegate, `undefined` without the options
 */
export function readDelegation(value, force = false) {
  const [role, author] = [value('role'), value('author')];
  return { error: delegationError(role, author, force), delegate: delegateOf(role, author) };
}

/** @param {string} defaultBranch */
function grantedOn(defaultBranch) {
  return `A project grants a delegation in ${SETTINGS_FILE} on its default branch ${defaultBranch}`;
}

/**
 * Throws unless both files' `roles` hold the role.
 *
 * @param {Record<string, string>} granted `roles` of the file of the default branch
 * @param {Record<string, string>} working `roles` of the file of the working tree
 * @param {string} role
 * @param {string} defaultBranch
 */
export function checkDelegatedRole(granted, working, role, defaultBranch) {
  const lacking = [
    [granted, `on the default branch ${defaultBranch}`],
    [working, 'in the working tree'],
  ].find(([roles]) => !Object.hasOwn(/** @type {Record<string, string>} */ (roles), role));
  if (lacking === undefined) return;
  throw new Error(`roles of ${SETTINGS_FILE} ${lacking[1]} holds no role ${role}. ${grantedOn(defaultBranch)}`);
}

/**
 * The extension that is granted the action for the role, the first of them in the order of the file. Throws when none
 * is.
 *
 * @param {Record<string, Record<string, unknown>>} extensions as `parseSettings` gives them
 * @param {string} action one of `DELEGATED_ACTIONS`
 * @param {string} role
 * @param {string} defaultBranch
 * @returns {string}
 */
export function grantedExtension(extensions, action, role, defaultBranch) {
  const grantedFor = (/** @type {string} */ wanted) =>
    Object.keys(extensions).find(
      (name) => /** @type {Record<string, string> | undefined} */ (extensions[name].delegations)?.[wanted] === role,
    );
  const extension = grantedFor(action);
  if (extension !== undefined) return extension;
  const other = DELEGATED_ACTIONS.find((one) => one !== action && grantedFor(one) !== undefined);
  const besides =
    other === undefined ? '' : `. The role ${role} is granted ${other}, which does not delegate ${action}`;
  throw new Error(
    `no extension is granted ${action} for the role ${role}. ${grantedOn(defaultBranch)}, under extensions${besides}`,
  );
}

/**
 * @param {import('./agentrite-log-forms.mjs').LogEntry[]} entries those the command judges, of the whole log or of one
 *   run
 * @param {Delegate} delegate
 * @param {string} [run] the run as a message names it, for entries of one run
 * @returns {string | undefined} why the last of them does not let the command run, or `undefined`
 */
export function lastEntryRefusal(entries, { role, author }, run) {
  const last = entries.at(-1);
  if (last !== undefined && last.role === role && last.author === author) return undefined;
  const of = run === undefined ? '' : ` for the run of ${run}`;
  return (
    `the last entry of ## Log${of} is not one of the role ${role} by ${author}, and the role logs its decision on ` +
    'the unit before the command runs'
  );
}

/**
 * @param {string} instant
 * @param {Delegation} delegation
 * @param {'spec' | 'record'} document what is approved
 * @param {number | null} width
 * @returns {string[]} the lines of the entry
 */
export function delegatedApprovalEntry(instant, { author, role, extension, variant }, document, width) {
  const text = `approved the ${document} by the delegation of \`${extension}\`. The status is \`approved\``;
  return logEntry(instant, { author, role, variant, text }, width);
}

/**
 * @param {string} instant
 * @param {Delegation} delegation
 * @param {string} commit the commit the last review names, as its entry has it
 * @param {number | null} width
 * @returns {string[]} the lines of the entry
 */
export function delegatedCompletionEntry(instant, { author, role, extension, variant }, commit, width) {
  const text =
    `set the unit to implemented by the delegation of \`${extension}\`, on the review at \`${commit}\`. ` +
    'The status is `implemented`';
  return logEntry(instant, { author, role, variant, text }, width);
}

/**
 * @param {string} instant
 * @param {Delegation} delegation
 * @param {{ label: string, decision: 'declined' | 'to be fixed' }} decided
 * @param {number | null} width
 * @returns {string[]} the lines of the entry
 */
export function delegatedDecisionEntry(instant, { author, role, extension, variant }, { label, decision }, width) {
  const text = `decided the proposed decline of \`${label}\` by the delegation of \`${extension}\`: ${decision}`;
  return logEntry(instant, { author, role, variant, text }, width);
}

/**
 * @param {string} message the subject of the commit of the command without the options
 * @returns {string}
 */
export function delegatedMessage(message) {
  return `${message} by delegation`;
}
