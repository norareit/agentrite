import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { delimiter, join } from 'node:path';
import { skipReason } from './skip-reason.mjs';

// The path of `script` of util-linux on the suite's own PATH, which gives a command a pseudo-terminal of its own, or
// `undefined` on a host without it. That of BSD and macOS takes other arguments.
function utilLinuxScript() {
  const found = (process.env.PATH ?? '')
    .split(delimiter)
    .filter((directory) => directory !== '')
    .map((directory) => join(directory, 'script'))
    .find((candidate) => existsSync(candidate));
  if (found === undefined) return undefined;
  const version = spawnSync(found, ['--version'], { encoding: 'utf-8' });
  return version.status === 0 && version.stdout.includes('util-linux') ? found : undefined;
}

export const UTIL_LINUX_SCRIPT = utilLinuxScript();

// The skip of a test that needs nothing of the host but that `script`.
export const TERMINAL_SKIP =
  UTIL_LINUX_SCRIPT === undefined ? skipReason('needs script of util-linux, which the host lacks') : false;
