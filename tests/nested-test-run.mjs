import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');

// Runs test files with a runner of their own, in the environment given, and fails when that run does.
export function assertTestFilesPass(files, environment) {
  // node sets NODE_TEST_CONTEXT in every test file it runs, and a `node --test` that inherits it reports to a parent
  // runner that is not there instead of running as a runner of its own.
  const { NODE_TEST_CONTEXT, ...own } = environment;
  const result = spawnSync(process.execPath, ['--test', ...files], { cwd: root, encoding: 'utf-8', env: own });
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
}
