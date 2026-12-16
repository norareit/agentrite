// The check of the commits a branch would take against the trailers the standards forbid, which the
// reference-transaction hook runs, on the host and in the sandbox's image. A commit's message is judged as the
// commit-msg hook judges it, so that the rule stays written in check-commit-message.mjs alone.
//
// Usage: node check-branch-commits.mjs, with a line `<branch> <commit>` on standard input for each commit to check
// It prints nothing and exits 0 when every message may be used, names each commit and line that may not and exits 1,
// also when git cannot read a commit, and exits 2 for an argument.

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { DO_NOT_SKIP, offendingLines, TRAILERS_FORBIDDEN } from './check-commit-message.mjs';
import { exitAfterOutput } from './exit-after-output.mjs';

const USAGE =
  'usage: node node_modules/agentrite/container/check-branch-commits.mjs, with <branch> <commit> lines on stdin';

/**
 * @typedef {{ id: string, subject: string, lines: { number: number, line: string }[] }} OffendingCommit
 */

/**
 * The refusal of one branch. The wrapper of the sandbox reads the line that begins with `<branch> was not moved`.
 *
 * @param {string} branch
 * @param {OffendingCommit[]} commits
 * @returns {string}
 */
export function branchRefusal(branch, commits) {
  return [
    `${branch} would take commits whose messages hold a trailer the standards forbid:`,
    ...commits.flatMap(({ id, subject, lines }) => [
      `  ${id} ${subject}`,
      ...lines.map(({ number, line }) => `    line ${number}: ${line}`),
    ]),
    TRAILERS_FORBIDDEN,
    `${branch} was not moved. Make these commits again without those lines, a commit just made by running its command`,
    `again without them. ${DO_NOT_SKIP}`,
  ].join('\n');
}

/**
 * @param {string[]} args
 * @returns {string}
 */
function git(args) {
  return execFileSync('git', args, { encoding: 'utf-8', maxBuffer: Infinity, stdio: ['ignore', 'pipe', 'pipe'] });
}

/**
 * @param {string} commit
 * @returns {OffendingCommit | undefined} nothing for a commit whose message may be used
 */
function offendingCommit(commit) {
  const object = git(['cat-file', 'commit', commit]);
  // The headers of a commit object end at its first empty line, and the message follows.
  const lines = offendingLines(object.slice(object.indexOf('\n\n') + 2));
  if (lines.length === 0) return undefined;
  const shown = git(['log', '--no-walk', '--no-show-signature', '--format=%h%x00%s', commit]);
  const [id, subject] = shown.replace(/\n$/, '').split('\0');
  return { id, subject, lines };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.length > 2) {
    console.error('check-branch-commits: it takes no argument, and reads the commits on standard input.');
    console.error(USAGE);
    await exitAfterOutput(2);
  }

  /** @type {Map<string, OffendingCommit[]>} */ const offending = new Map();
  for (const line of readFileSync(0, 'utf-8').split('\n').filter(Boolean)) {
    const [branch, commit] = line.split(' ');
    let found;
    try {
      found = offendingCommit(commit);
    } catch (error) {
      const reason = error instanceof Error ? error.message.trim() : error;
      console.error(`check-branch-commits: cannot read the commit ${commit}: ${reason}`);
      await exitAfterOutput(1);
    }
    if (found !== undefined) offending.set(branch, [...(offending.get(branch) ?? []), found]);
  }

  if (offending.size > 0) {
    console.error([...offending].map(([branch, commits]) => branchRefusal(branch, commits)).join('\n'));
    await exitAfterOutput(1);
  }
}
