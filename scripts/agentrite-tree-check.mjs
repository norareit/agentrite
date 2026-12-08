import { visibleText } from './agentrite-terminal.mjs';

/**
 * @typedef {{ hash: string, subject: string, files: string[] | null }} Commit A commit made since a group started.
 *   `files` are the paths it changes, and `null` for a merge, which the check counts as a change of its own
 * @typedef {{ head: string | null, changes: Map<string, string> }} Snapshot The commit `HEAD` named, and the
 *   uncommitted change of each path that git does not ignore and that has one
 * @typedef {{ commits: string[], paths: string[], more: number }} Difference
 * @typedef {{ steps: number[], commits: string[], paths: string[], more: number }} Warning
 */

/** How many commits and paths together a warning gives before it says how many more there are. */
export const WARNING_LIMIT = 20;

const RULE_WIDTH = 80;
const OPENING_START = '!!!! agentrite warning ';
const BOLD_YELLOW = '\x1b[1;33m';
const RESET = '\x1b[0m';

/**
 * @param {Commit[]} commits
 * @param {string} recordPath
 * @returns {Commit[]} those that change a file other than the unit's record
 */
function changingOtherFiles(commits, recordPath) {
  return commits.filter(({ files }) => files === null || files.some((file) => file !== recordPath));
}

/**
 * @param {Map<string, string>} start
 * @param {Map<string, string>} end
 * @returns {string[]} the paths whose uncommitted change is not the same in both, in order of name
 */
function changedPaths(start, end) {
  const paths = new Set([...start.keys(), ...end.keys()]);
  return [...paths].filter((path) => start.get(path) !== end.get(path)).sort();
}

/**
 * Compares the working tree when a group ended with the one it started on.
 *
 * @param {Snapshot} start
 * @param {Snapshot} end
 * @param {Commit[]} commits the commits made since the group started
 * @param {string} recordPath the path of the unit's record.md, as the commits and the paths name it
 * @returns {{ commits: Commit[], paths: string[] }} what differs, both empty when nothing does
 */
export function treeDifference(start, end, commits, recordPath) {
  return {
    commits: changingOtherFiles(commits, recordPath),
    paths: changedPaths(start.changes, end.changes),
  };
}

/**
 * @param {number[]} steps the numbers of the steps of the group
 * @param {{ commits: Commit[], paths: string[] }} difference
 * @returns {Warning} the item the run keeps, with at most WARNING_LIMIT commits and paths in all
 */
export function warningOf(steps, difference) {
  const commits = difference.commits.slice(0, WARNING_LIMIT).map(({ hash, subject }) => `${hash} ${subject}`);
  const paths = difference.paths.slice(0, WARNING_LIMIT - commits.length);
  const more = difference.commits.length + difference.paths.length - commits.length - paths.length;
  return { steps, commits, paths, more };
}

/**
 * @param {Warning} warning
 * @param {Map<number, string>} roles the role of each step by its number
 * @returns {string} the warning, in lines with no line break after the last
 */
export function warningText(warning, roles) {
  const named = warning.steps.map((number) => `${number} (${roles.get(number)})`).join(', ');
  const lines = [
    `The working tree changed while steps ${named} ran at the same time, although their roles are parallelizable.`,
  ];
  if (warning.commits.length > 0)
    lines.push('Commits that change a file other than record.md:', ...indented(warning.commits));
  if (warning.paths.length > 0) lines.push('Paths whose uncommitted change differs:', ...indented(warning.paths));
  if (warning.more > 0) lines.push(`and ${warning.more} more`);
  // The subjects and the paths were written by the agents of the steps.
  return visibleText(lines.join('\n'));
}

/**
 * @param {string[]} lines
 * @returns {string[]}
 */
function indented(lines) {
  return lines.map((line) => `  ${line}`);
}

/**
 * @param {string} text the warning
 * @param {boolean} color whether to write it in bold yellow, as for a terminal
 * @returns {string} the warning between an opening and a closing rule, with a line break after the last line
 */
export function warningFrame(text, color) {
  const opening = OPENING_START.padEnd(RULE_WIDTH, '!');
  const closing = '!'.repeat(RULE_WIDTH);
  const lines = [opening, ...text.split('\n'), closing];
  return `${lines.map((line) => (color ? `${BOLD_YELLOW}${line}${RESET}` : line)).join('\n')}\n`;
}
