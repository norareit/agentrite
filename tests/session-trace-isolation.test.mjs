import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { HARNESSES } from '../scripts/agentrite-harness.mjs';
import { sessionOf, sessionTraceFile } from '../scripts/agentrite-session-trace.mjs';
import { temporaryDirectory } from './temporary-directory.mjs';

const root = join(import.meta.dirname, '..');
const FILE = join(import.meta.dirname, 'agentrite-extensions.test.mjs');
// Where git and the kit look for a developer's files instead of under HOME.
const BESIDE_HOME = /^(?:XDG_\w+_HOME|GIT_CONFIG_GLOBAL)$/;
const SESSIONS = HARNESSES.flatMap(({ session }) => session.variables);

test('the tests of the extensions leave the trace of the home they are run in as it was', (testContext) => {
  const home = temporaryDirectory(testContext, 'session-trace-isolation-');
  const environment = Object.fromEntries(
    Object.entries(process.env).filter(([name]) => !BESIDE_HOME.test(name) && !SESSIONS.includes(name)),
  );
  // As in sandbox-git-environment.test.mjs, the run is a runner of its own only without this.
  delete environment.NODE_TEST_CONTEXT;
  environment.HOME = home;
  // `log` writes no line with the sessions of two harnesses, so the test would pass without checking anything.
  environment.CLAUDE_CODE_SESSION_ID = 'marker';
  assert.ok(sessionOf(environment), 'the run has the session of exactly one harness');

  const result = spawnSync(process.execPath, ['--test', FILE], { cwd: root, encoding: 'utf-8', env: environment });

  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  assert.equal(existsSync(sessionTraceFile(home)), false, 'a test wrote to the trace');
});
