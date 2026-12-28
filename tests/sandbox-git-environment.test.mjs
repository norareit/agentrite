import { join } from 'node:path';
import { test } from 'node:test';
import { environmentEntry } from './compose-entries.mjs';
import { assertTestFilesPass } from './nested-test-run.mjs';

const FILES = [
  'agentrite-init.test.mjs',
  'agentrite-refresh.test.mjs',
  'agentrite-run.test.mjs',
  'commit-msg-hook.test.mjs',
  'repository-pre-commit.test.mjs',
  'sandbox-only-setup.test.mjs',
  'sandbox-update.test.mjs',
  'settings-update.test.mjs',
].map((name) => join(import.meta.dirname, name));
const ENTRIES = ['GIT_CONFIG_COUNT', 'GIT_CONFIG_KEY_0', 'GIT_CONFIG_VALUE_0', 'GIT_CONFIG_KEY_1'];
// The compose file takes the hooks directory from the wrapper, which names this one in a project with the process.
const HOOKS_WITH_PROCESS = '/usr/local/lib/agentrite/hooks';

function environmentOfTheSandbox() {
  const environment = { ...process.env };
  for (const key of ENTRIES) environment[key] = environmentEntry(key);
  environment.GIT_CONFIG_VALUE_1 = HOOKS_WITH_PROCESS;
  return environment;
}

const FILES_TITLE =
  "the tests that start init or refresh, or run a hook, pass with the sandbox's git environment configuration";
test(FILES_TITLE, () => {
  assertTestFilesPass(FILES, environmentOfTheSandbox());
});

test("the tests of a git process of a test pass with the sandbox's git environment configuration", () => {
  assertTestFilesPass([join(import.meta.dirname, 'git-environment.test.mjs')], environmentOfTheSandbox());
});
