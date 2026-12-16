import { execFileSync } from 'node:child_process';
import { delimiter } from 'node:path';
import { temporaryDirectory } from './temporary-directory.mjs';
import { writeCommand } from './wrapper-fixture.mjs';

// The environment of this process with a `git` first on its PATH that answers `--version` with `version` and passes
// every other call to the real git.
export function gitOfVersion(testContext, version) {
  const bin = temporaryDirectory(testContext, 'git-version-');
  const real = execFileSync('sh', ['-c', 'command -v git'], { encoding: 'utf-8' }).trim();
  const answer = `if [ "$1" = --version ]; then echo "git version ${version}"; exit 0; fi`;
  writeCommand(bin, 'git', `${answer}\nexec "${real}" "$@"`);
  return { ...process.env, PATH: `${bin}${delimiter}${process.env.PATH}` };
}
