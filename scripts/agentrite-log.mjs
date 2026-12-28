import { parseArgs } from 'node:util';
import { COMMIT_PREFIXES, commitPrefix } from './agentrite-record.mjs';
import { optionError } from './agentrite-run.mjs';
import { wrappedEntry } from './agentrite-wrap.mjs';

/** How `log` is run, on one line. */
export const LOG_FORM =
  'usage: agentrite log <unit> --author <author> [--role <role>] --text <text> (--message <subject> | --no-commit)';

const LOG_OPTIONS = /** @type {const} */ ({
  author: { type: 'string' },
  role: { type: 'string' },
  text: { type: 'string' },
  message: { type: 'string' },
  'no-commit': { type: 'boolean' },
});

/** A unit's prefix at the start of a subject: followed by a space or the end, and in lower case only. */
const UNIT_PREFIX = new RegExp(`^(?:${COMMIT_PREFIXES.join('|')})-[0-9]{4}(?= |$)`);

/** What each option that takes a value takes, as the line that says none was given names it. */
const LOG_VALUES = { author: 'an author', role: 'a role', text: 'a text', message: 'a subject' };

/**
 * What `log` is given: the unit as it was given, the author, the role or `undefined`, the text, and the subject of the
 * commit, which is `undefined` with `--no-commit`. Throws the line that says what is wrong, a line feed and the form,
 * for the entry point to print and exit 2 with.
 *
 * @param {string[]} args
 * @returns {{ unit: string, author: string, role: string | undefined, text: string, message: string | undefined }}
 */
export function parseLogArgs(args) {
  // Not strict, so that an option the command does not take is named in the kit's words and not in node's.
  const { positionals, tokens } = parseArgs({
    args,
    options: LOG_OPTIONS,
    allowPositionals: true,
    strict: false,
    tokens: true,
  });
  const given = (tokens ?? []).filter((token) => token.kind === 'option');
  const value = (/** @type {string} */ name) => given.find((token) => token.name === name)?.value;
  const noCommit = given.some((token) => token.name === 'no-commit');
  const error = tokensError(tokens) ?? afterTokensError(positionals, value, noCommit);
  if (error !== undefined) throw new Error(`${error}\n${LOG_FORM}`);
  return {
    unit: positionals[0],
    author: /** @type {string} */ (value('author')),
    role: value('role'),
    text: /** @type {string} */ (value('text')),
    message: value('message'),
  };
}

/**
 * What is wrong with the first token of the arguments, or `undefined`: an option the command does not take, or one
 * without its value or given twice, a `--`, or a word after the unit.
 *
 * @param {ReturnType<typeof parseArgs>['tokens']} tokens
 * @returns {string | undefined}
 */
function tokensError(tokens) {
  const seen = new Set();
  let words = 0;
  for (const token of tokens ?? []) {
    if (token.kind === 'option') {
      const error = optionError(LOG_OPTIONS, LOG_VALUES, token);
      if (error !== undefined) return error;
      if (seen.has(token.name)) return `${token.rawName} was given twice`;
      seen.add(token.name);
    } else if (token.kind === 'option-terminator') {
      return 'unexpected argument: --';
    } else {
      words += 1;
      if (words > 1) return `unexpected argument: ${token.value}`;
    }
  }
  return undefined;
}

/**
 * What is wrong with the arguments once their tokens are read, or `undefined`.
 *
 * @param {string[]} positionals
 * @param {(name: string) => string | undefined} value the value an option was given
 * @param {boolean} noCommit whether `--no-commit` was given
 * @returns {string | undefined}
 */
function afterTokensError(positionals, value, noCommit) {
  if (positionals.length === 0) return 'no unit given';
  if (value('author') === undefined) return '--author is required, and gives who made the entry';
  if (value('text') === undefined) return '--text is required, and gives the text of the entry';
  const message = value('message');
  if (message === undefined && !noCommit) return 'one of --message and --no-commit is required';
  if (message !== undefined && noCommit) return '--message and --no-commit were both given, and the command takes one';
  for (const name of ['author', 'role', 'text', 'message']) {
    if (/[\r\n]/.test(value(name) ?? '')) return `--${name} holds a line break, and it is one line`;
  }
  if (value('author')?.includes(']')) return '--author holds a ], and the entry puts it in square brackets';
  return undefined;
}

/**
 * @param {string} instant
 * @param {{ author: string, role: string | undefined, variant: string | null, text: string }} entry
 * @param {number | null} width
 * @returns {string[]} the lines of the entry, wrapped at the width
 */
export function logEntry(instant, { author, role, variant, text }, width) {
  const roleWords = role === undefined ? '' : `as the ${role}, `;
  const variantWords = variant === null ? '' : `on the variant \`${variant}\`, `;
  return wrappedEntry(`- ${instant} [${author}] ${roleWords}${variantWords}${text}`, width);
}

/**
 * @param {string} directory
 * @param {string} status
 * @returns {string | undefined} why an entry is not written to a unit with this status, or `undefined` when it is
 */
export function logRefusal(directory, status) {
  if (status !== 'implemented' && status !== 'cancelled') return undefined;
  return (
    `the unit changes/${directory}/ is ${status}, and an entry of a frozen unit is an amendment, ` +
    'written by hand under ## Amendments'
  );
}

/**
 * The message of the commit of an entry, or why the subject is not taken. The unit's own prefix at the start of the
 * subject is removed once, so that the message holds it once.
 *
 * @param {string} kind
 * @param {string} directory the name of the unit's directory in `changes/`
 * @param {string} subject
 * @returns {{ message: string } | { refusal: string }}
 */
export function logMessage(kind, directory, subject) {
  const own = `${commitPrefix(kind)}-${directory.slice(0, 4)}`;
  const given = UNIT_PREFIX.exec(subject)?.[0];
  if (given === undefined) return { message: `${own} ${subject}` };
  const refuse = (/** @type {string} */ wrong) => ({
    refusal: `${wrong} The command adds ${own} itself, so give the subject without a prefix`,
  });
  if (given !== own) return refuse(`--message opens with ${given}, which is not ${own}, the prefix of this unit.`);
  const rest = subject.slice(own.length).replace(/^ +/, '');
  if (rest === '') return refuse(`--message holds nothing after ${own}.`);
  const second = UNIT_PREFIX.exec(rest)?.[0];
  if (second !== undefined) return refuse(`--message opens with ${own} and then ${second}.`);
  return { message: `${own} ${rest}` };
}
