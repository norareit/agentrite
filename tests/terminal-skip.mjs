import { spawnSync } from 'node:child_process';
import { skipReason } from './skip-reason.mjs';

// `script` of util-linux, which gives a command a pseudo-terminal of its own. That of BSD and macOS takes other
// arguments.
export const TERMINAL_SKIP = spawnSync('script', ['--version'], { encoding: 'utf-8' }).stdout?.includes('util-linux')
  ? false
  : skipReason('needs script of util-linux, which the host lacks');
