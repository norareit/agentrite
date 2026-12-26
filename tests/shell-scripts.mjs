// The lint of the shell scripts the repository tracks, with ShellCheck.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { basename, extname, join } from 'node:path';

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

// The program of a `#!` line, or the one `env` is given there: its first argument that is no option, also when `-S`
// splits it off the rest of the line.
function interpreterOf(firstLine) {
  if (!firstLine.startsWith('#!')) return '';
  const [program = '', ...words] = firstLine.slice(2).trim().split(/\s+/);
  if (basename(program) !== 'env') return basename(program);
  const argument = words.map((word) => word.replace(/^-S/, '')).find((word) => word !== '' && !word.startsWith('-'));
  return basename(argument ?? '');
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
  // The repository may be shown as another user's in the sandbox, where the suite leaves out the setting that admits
  // it.
  const listing = execFileSync('git', ['-c', 'safe.directory=*', 'ls-files', '-z'], { cwd: root, encoding: 'utf-8' });
  return listing
    .split('\0')
    .filter((path) => path !== '' && existsSync(join(root, path)) && isShellScript(join(root, path)));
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
