import { parseArgs } from 'node:util';
import { COMMIT_PREFIXES, commitPrefix } from './agentrite-record.mjs';
import { tokensError } from './agentrite-run.mjs';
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

// Not the `i` flag, which with `u` also takes a letter that only folds to an ASCII one, as the long s, and the
// comparison in lower case would then refuse it as another prefix.
const PREFIX_WORDS = COMMIT_PREFIXES.join('|').replace(/[a-z]/g, (letter) => `[${letter}${letter.toUpperCase()}]`);

/**
 * A unit's prefix at the start of a subject, in any letter case, captured without what follows it: any marks before a
 * space or the end, a mark being any character but a letter, a digit or a space, or else one colon. Before text only a
 * colon counts, since another mark joins the prefix to a longer word, as in the name of a branch.
 */
const UNIT_PREFIX = new RegExp(`^((?:${PREFIX_WORDS})-[0-9]{4})(?:[^\\p{L}\\p{Nd} ]*(?= |$)|:)`, 'u');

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
  const error = tokensError(LOG_OPTIONS, LOG_VALUES, tokens) ?? afterTokensError(positionals, value, noCommit);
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
  const broken = ['author', 'role', 'text', 'message']
    .map((name) => lineBreakError(name, value(name)))
    .find((error) => error !== undefined);
  return broken ?? bracketError(/** @type {string} */ (value('author')));
}

/**
 * @param {string} name an option that takes a value
 * @param {string | undefined} value what it was given
 * @returns {string | undefined} why the value is not taken for a line break it holds, or `undefined`
 */
export function lineBreakError(name, value) {
  return /[\r\n]/.test(value ?? '') ? `--${name} holds a line break, and it is one line` : undefined;
}

/**
 * @param {string} author
 * @returns {string | undefined} why the author is not taken for a `]` it holds, or `undefined`
 */
export function bracketError(author) {
  return author.includes(']') ? '--author holds a ], and the entry puts it in square brackets' : undefined;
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
 * @param {string} commit a commit object as `git cat-file commit` prints it, which no setting of `git log` changes
 * @returns {string} the first line of its message, with the blanks git left at its end
 */
export function commitSubject(commit) {
  return commit.slice(commit.indexOf('\n\n') + 2).split('\n', 1)[0];
}

/**
 * The message of the commit of an entry, or why the subject is not taken. The unit's own prefix at the start of the
 * subject is removed once, with the marks after it, so that the message holds it once.
 *
 * @param {string} kind
 * @param {string} directory the name of the unit's directory in `changes/`
 * @param {string} subject
 * @returns {{ message: string } | { refusal: string }}
 */
export function logMessage(kind, directory, subject) {
  const own = `${commitPrefix(kind)}-${directory.slice(0, 4)}`;
  const opening = UNIT_PREFIX.exec(subject);
  if (opening === null) return { message: `${own} ${subject}` };
  const [whole, given] = opening;
  const refuse = (/** @type {string} */ wrong) => ({
    refusal: `${wrong} The command adds ${own} itself, so give the subject without a prefix`,
  });
  if (given.toLowerCase() !== own) {
    return refuse(`--message opens with ${given}, which is not ${own}, the prefix of this unit.`);
  }
  const rest = subject.slice(whole.length).replace(/^ +/, '');
  if (/^[ \t]*$/.test(rest)) return refuse(`--message holds nothing after ${own}.`);
  const second = UNIT_PREFIX.exec(rest)?.[1];
  if (second !== undefined) return refuse(`--message opens with ${own} and then ${second}.`);
  return { message: `${own} ${rest}` };
}
