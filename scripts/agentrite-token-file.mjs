/**
 * The token of a harness that keeps it in a file of the developer's on the host, which every such harness reads in the
 * same order and refuses in the same words.
 *
 * @typedef {import('./agentrite-harness.mjs').Given} Given
 * @typedef {import('./agentrite-harness.mjs').Start} Start
 */

/**
 * What a run of the sandbox is given for the token in `file`, a path relative to the developer's configuration
 * directory: the token as the environment variable `variable`, which is the file's text without the white space around
 * it. A file that is missing or holds only white space gives none, and a note says where it belongs. A file that
 * cannot be read, that another user can read, or whose token holds a tab or a line break is refused, naming the file
 * and what to do, and never the token.
 *
 * @param {{ title: string, file: string, variable: string }} token `title` names the harness in the messages
 * @param {Pick<Start, 'config' | 'readPrivate'>} start
 * @returns {Given}
 */
export function tokenFileGiven({ title, file, variable }, { config, readPrivate }) {
  /** @type {Given} */ const nothing = { environment: [], mounts: [], files: [], secrets: [], notes: [] };
  const path = `${config}/${file}`;
  const read = readPrivate(path);
  if (!read.found || ('text' in read && read.text.trim() === '')) {
    const note =
      `${title} will not be logged in: there is no token in ${path}. ` +
      'HARNESSES.md says how to make one and put it there';
    return { ...nothing, notes: [note] };
  }
  if ('error' in read) throw new Error(`${path} cannot be read: ${read.error}. ${title}'s token is read from it`);
  if (read.shared) {
    throw new Error(
      `${path} can be read by users other than you, and it holds ${title}'s token. ` +
        `Make it yours alone with: chmod 600 '${path}'`,
    );
  }
  const token = read.text.trim();
  if (/[\t\n\r]/.test(token)) {
    throw new Error(`${path} holds a token with a tab or a line break inside it. It must be one line`);
  }
  return { ...nothing, secrets: [{ name: variable, value: token }] };
}
