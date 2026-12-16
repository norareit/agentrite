// Whether a module is the one node was started with, by which the kit's commands tell that they are to run.

import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/**
 * Both paths are resolved, since either may go through a symbolic link, as `node_modules/.bin` does and a kit that
 * `npm link` puts into `node_modules`.
 *
 * @param {string} moduleUrl the module's `import.meta.url`
 * @returns {boolean}
 */
export function isEntryPoint(moduleUrl) {
  if (process.argv[1] === undefined) return false;
  return realpathSync(fileURLToPath(moduleUrl)) === realpathSync(process.argv[1]);
}
