import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { withoutGitEnvironmentConfiguration } from './git-environment.mjs';
import { temporaryDirectory } from './temporary-directory.mjs';

const KEPT = {
  GIT_CONFIG_NOSYSTEM: '1',
  GIT_CONFIG_GLOBAL: '/home/tester/.gitconfig',
  GIT_CONFIG_PARAMETERS: "'user.name'='Tester'",
  HOME: '/home/tester',
  PATH: '/usr/bin',
};

test("withoutGitEnvironmentConfiguration removes git's numbered environment entries and their count alone", () => {
  const environment = {
    GIT_CONFIG_COUNT: '2',
    GIT_CONFIG_KEY_0: 'safe.directory',
    GIT_CONFIG_VALUE_0: '*',
    GIT_CONFIG_KEY_1: 'core.hooksPath',
    GIT_CONFIG_VALUE_1: '/usr/local/lib/agentrite/hooks',
    GIT_CONFIG_KEY_12: 'user.name',
    GIT_CONFIG_VALUE_12: 'Tester',
    ...KEPT,
  };
  assert.deepEqual(withoutGitEnvironmentConfiguration(environment), KEPT);
});

test('withoutGitEnvironmentConfiguration keeps an environment without the entries as it is', () => {
  assert.deepEqual(withoutGitEnvironmentConfiguration(KEPT), KEPT);
});

test('withoutGitEnvironmentConfiguration leaves its argument unchanged and returns a new object', () => {
  const environment = { GIT_CONFIG_COUNT: '1', GIT_CONFIG_KEY_0: 'core.hooksPath', ...KEPT };
  const before = { ...environment };
  const result = withoutGitEnvironmentConfiguration(environment);
  assert.deepEqual(environment, before);
  assert.notEqual(result, environment);
});

// The two tests below start git as the tests of the suite do, with the environment they have and no `env` option.
function repositoryOfATest(testContext) {
  const directory = temporaryDirectory(testContext, 'git-environment-');
  const init = spawnSync('git', ['init', '--quiet'], { cwd: directory, encoding: 'utf-8' });
  assert.equal(init.status, 0, init.stderr);
  return directory;
}

test("a git process of a test runs the hooks of the test's repository", (testContext) => {
  const directory = repositoryOfATest(testContext);
  const hook = join(directory, '.git', 'hooks', 'pre-commit');
  writeFileSync(hook, "#!/bin/sh\necho 'the hook of the repository ran' >&2\nexit 1\n");
  chmodSync(hook, 0o755);

  const result = spawnSync(
    'git',
    ['-c', 'user.name=Tester', '-c', 'user.email=tester@example.com', 'commit', '--quiet', '--allow-empty', '-m', 'x'],
    { cwd: directory, encoding: 'utf-8' },
  );

  assert.notEqual(result.status, 0, result.stdout);
  assert.ok(result.stderr.includes('the hook of the repository ran'), result.stderr);
});

test("a git process of a test takes no safe.directory and no core.hooksPath from the environment", (testContext) => {
  const directory = repositoryOfATest(testContext);

  const result = spawnSync('git', ['config', '--show-scope', '--list'], { cwd: directory, encoding: 'utf-8' });

  assert.equal(result.status, 0, result.stderr);
  const fromCommand = result.stdout.split('\n').filter((line) => line.startsWith('command'));
  assert.deepEqual(
    fromCommand.filter((line) => /\t(?:safe\.directory|core\.hookspath)=/i.test(line)),
    [],
  );
});
