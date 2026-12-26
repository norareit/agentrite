import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

/**
 * The files git tracks in the repository at `root` that are in its working tree, as paths from `root`.
 *
 * @param {string} root
 * @returns {string[]}
 */
export function trackedFiles(root) {
  // The repository may be shown as another user's in the sandbox, where the suite leaves out the setting that admits
  // it.
  const listing = execFileSync('git', ['-c', 'safe.directory=*', 'ls-files', '-z'], { cwd: root, encoding: 'utf-8' });
  return listing.split('\0').filter((path) => path !== '' && existsSync(join(root, path)));
}
