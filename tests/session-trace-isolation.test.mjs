import assert from 'node:assert/strict';
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { sessionOf, sessionTraceFile } from '../scripts/agentrite-session-trace.mjs';
import { assertTestFilesPass } from './nested-test-run.mjs';
import { environment } from './record-command.mjs';
import { temporaryDirectory } from './temporary-directory.mjs';

const FILE = join(import.meta.dirname, 'agentrite-extensions.test.mjs');

test('the tests of the extensions leave the trace of the home they are run in as it was', (testContext) => {
  const base = temporaryDirectory(testContext, 'session-trace-isolation-');
  // Nothing of the caller's environment but PATH: any other variable can name a file in the developer's home, which a
  // replaced HOME does not move. `log` writes no line with the sessions of two harnesses, so the one of the marker is
  // the only one, or the test would pass without checking anything.
  const isolated = { ...environment(base), CLAUDE_CODE_SESSION_ID: 'marker' };
  // A developer's home exists, and the test must not rest on `log` making one.
  mkdirSync(isolated.HOME);
  assert.ok(sessionOf(isolated), 'the run has the session of exactly one harness');

  assertTestFilesPass([FILE], isolated);

  assert.equal(existsSync(sessionTraceFile(isolated.HOME)), false, 'a test wrote to the trace');
});
