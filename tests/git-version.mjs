import { execFileSync } from 'node:child_process';
import { delimiter } from 'node:path';
import { temporaryDirectory } from './temporary-directory.mjs';
import { writeCommand } from './wrapper-fixture.mjs';

// The environment of this process with a `git` first on its PATH that answers `--version` with `version` and passes
// every other call to the real git. Before 2.31 it prints `--path-format=absolute` back, as the rev-parse of such a git
// does with an option it does not know, and does the rest of the call.
export function gitOfVersion(testContext, version) {
  const bin = temporaryDirectory(testContext, 'git-version-');
  const real = execFileSync('sh', ['-c', 'command -v git'], { encoding: 'utf-8' }).trim();
  const answer = `if [ "$1" = --version ]; then echo "git version ${version}"; exit 0; fi`;
  const [major, minor] = version.split('.').map(Number);
  const older = major === 2 && minor < 31;
  const echoed = 'if [ "$2" = --path-format=absolute ]; then echo "$2"; set -- "$1" "${@:3}"; fi';
  writeCommand(bin, 'git', [answer, ...(older ? [echoed] : []), `exec "${real}" "$@"`].join('\n'));
  return { ...process.env, PATH: `${bin}${delimiter}${process.env.PATH}` };
}
