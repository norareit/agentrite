// The lint of the shell scripts the repository tracks, with ShellCheck.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { basename, extname, join } from 'node:path';
import { trackedFiles } from './tracked-files.mjs';

const SHELLS = ['sh', 'bash'];

// `--external-sources` with `SCRIPTDIR` follows a `source` directive from the script's own directory, and `--norc`
// keeps a developer's own `.shellcheckrc` out.
const SHELLCHECK_ARGUMENTS = [
  '--norc',
  '--external-sources',
  '--source-path=SCRIPTDIR',
  '--severity=info',
  '--format=gcc',
  '--',
];

// The options of `env` whose operand is the word after them.
const ENV_OPTIONS_WITH_OPERAND = ['-a', '--argv0', '-C', '--chdir', '-u', '--unset'];

// The command `env` runs: its first word that is no option, operand of one or assignment, also when `-S` splits it off
// the rest of the line.
function commandOfEnv(words) {
  const split = words.map((word) => word.replace(/^(-S|--split-string=)/, '')).filter((word) => word !== '');
  for (let index = 0; index < split.length; index += 1) {
    const word = split[index];
    if (ENV_OPTIONS_WITH_OPERAND.includes(word)) index += 1;
    else if (!word.startsWith('-') && !word.includes('=')) return word;
  }
  return '';
}

// The program of a `#!` line, or the one `env` is given there.
function interpreterOf(firstLine) {
  if (!firstLine.startsWith('#!')) return '';
  const [program = '', ...words] = firstLine.slice(2).trim().split(/\s+/);
  return basename(basename(program) === 'env' ? commandOfEnv(words) : program);
}

function isShellScript(path) {
  // Not by `extname`, which gives a file named `.sh` no extension.
  if (path.endsWith('.sh')) return true;
  if (extname(path) !== '') return false;
  const [firstLine] = readFileSync(path, 'utf-8').split('\n', 1);
  return SHELLS.includes(interpreterOf(firstLine));
}

/**
 * The tracked shell scripts of the repository at `root` that are in its working tree, as paths from `root`.
 *
 * @param {string} root
 * @returns {string[]}
 */
export function trackedShellScripts(root) {
  return trackedFiles(root).filter((path) => isShellScript(join(root, path)));
}

/**
 * Fails when ShellCheck is not installed or reports a finding on one of the scripts.
 *
 * @param {string} root the directory the scripts are named from
 * @param {string[]} scripts
 * @param {Record<string, string | undefined>} environment
 */
export function assertShellCheckPasses(root, scripts, environment) {
  // ShellCheck takes options from this variable, as `--exclude`, which `--norc` does not keep out.
  const { SHELLCHECK_OPTS: _ignored, ...inherited } = environment;
  const result = spawnSync('shellcheck', [...SHELLCHECK_ARGUMENTS, ...scripts], {
    cwd: root,
    env: inherited,
    encoding: 'utf-8',
  });
  if (result.error?.code === 'ENOENT') {
    assert.fail('ShellCheck is not installed. "The kit\'s own tests" of CONTRIBUTING.md says how to install it');
  }
  assert.ifError(result.error);
  assert.equal(result.status, 0, `${result.stdout}${result.stderr}`);
}
