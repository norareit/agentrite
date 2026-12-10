// What the kit writes to a terminal beyond plain text, and what it keeps from one.

/** @typedef {'working' | 'done' | 'blocked' | 'error' | 'clear'} ProgramState */

/** @type {(text: string) => string} */
const base64 = (text) => Buffer.from(text, 'utf-8').toString('base64');

/**
 * A report of OSC 7501, the Program Status Protocol, which a terminal that does not know it consumes and shows
 * nothing of. The title and the message are in base64, so that no byte of either can end or change the sequence.
 *
 * @param {ProgramState} state
 * @param {string} title
 * @param {string} message
 * @returns {string}
 */
export function statusReport(state, title, message) {
  return `\x1b]7501;state=${state}:app=agentrite:title=${base64(title)}:msg=${base64(message)}\x1b\\`;
}

/** @type {(character: string) => string} */
const writtenOut = (character) => `\\x${character.charCodeAt(0).toString(16).padStart(2, '0')}`;

// Every control character of C0 and C1 and DEL, but the tab and the line feed.
const HIDDEN_CONTROL = /[\x00-\x08\x0b-\x1f\x7f-\x9f]/g;

/**
 * `text` with every control character but the line feed and the tab written as `\x` and its two hexadecimal digits,
 * so that text a harness or an agent gave passes no escape sequence to a terminal. Applying it twice changes nothing
 * more.
 *
 * @param {string} text
 * @returns {string}
 */
export function visibleText(text) {
  return text.replace(HIDDEN_CONTROL, writtenOut);
}

// Every control character of C0 and C1 and DEL.
const CONTROL = /[\x00-\x1f\x7f-\x9f]/g;

/**
 * The sequence that sets the terminal's title by OSC 2, with every control character of `title` written out, since a
 * title is one line.
 *
 * @param {string} title
 * @returns {string}
 */
export function titleSequence(title) {
  return `\x1b]2;${title.replace(CONTROL, writtenOut)}\x1b\\`;
}
