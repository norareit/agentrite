// The check of the commits a branch would take against the trailers the standards forbid, which the
// reference-transaction hook runs, on the host and in the sandbox's image. A commit's message is judged as the
// commit-msg hook judges it, so that the rule stays written in check-commit-message.mjs alone.
//
// Usage: node check-branch-commits.mjs, with a line `<branch> <commit>` on standard input for each commit to check
// It prints nothing and exits 0 when every message may be used. Otherwise it names each commit and line that may not
// on standard error, prints `check-branch-commits: refused` on standard output, by which the hook tells a refusal from
// a check that did not run, and exits 1. It exits 1 too for a line it cannot take or a commit git cannot read, and 2
// for an argument.

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { DO_NOT_SKIP, offendingLines, TRAILERS_FORBIDDEN } from './check-commit-message.mjs';
import { isEntryPoint } from './entry-point.mjs';
import { exitAfterOutput } from './exit-after-output.mjs';

const USAGE =
  'usage: node node_modules/agentrite/container/check-branch-commits.mjs, with <branch> <commit> lines on stdin';

const REFUSED_LINE = 'check-branch-commits: refused';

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
 * @param {string} record a line of standard input
 * @returns {{ branch: string, commit: string } | undefined} nothing for a line that is not two fields, the second an
 *   object id
 */
function parseRecord(record) {
  const [, branch, commit] = /^([^ ]+) ([0-9a-f]{40}|[0-9a-f]{64})$/.exec(record) ?? [];
  return branch === undefined ? undefined : { branch, commit };
}

/**
 * @param {string[]} args
 * @returns {string}
 */
function git(args) {
  return execFileSync('git', args, { encoding: 'utf-8', maxBuffer: Infinity, stdio: ['ignore', 'pipe', 'pipe'] });
}

/**
 * Git says which names are a branch's, so that its rules are not repeated here.
 *
 * @param {string} branch
 * @returns {boolean}
 */
function isBranchName(branch) {
  try {
    git(['check-ref-format', `refs/heads/${branch}`]);
    return true;
  } catch {
    return false;
  }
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

if (isEntryPoint(import.meta.url)) {
  if (process.argv.length > 2) {
    console.error('check-branch-commits: it takes no argument, and reads the commits on standard input.');
    console.error(USAGE);
    await exitAfterOutput(2);
  }

  /** @type {Map<string, OffendingCommit[]>} */ const offending = new Map();
  const input = readFileSync(0, 'utf-8');
  // A change of many commits repeats its branch, and git is asked about a name once.
  /** @type {Set<string>} */ const branchNames = new Set();
  for (const [index, line] of (input === '' ? [] : input.replace(/\n$/, '').split('\n')).entries()) {
    const record = parseRecord(line);
    if (record === undefined || !(branchNames.has(record.branch) || isBranchName(record.branch))) {
      console.error(`check-branch-commits: line ${index + 1} of standard input is not <branch> <commit>: ${line}`);
      await exitAfterOutput(1);
    }
    const { branch, commit } = record;
    branchNames.add(branch);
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
    console.log(REFUSED_LINE);
    await exitAfterOutput(1);
  }
}
