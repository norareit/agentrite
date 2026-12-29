import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { temporaryDirectory } from './temporary-directory.mjs';

// The kit and a pointer as a project gets them: packed, installed by npm and run by npx, all without the registry.

const KIT_ROOT = join(import.meta.dirname, '..');

// Without what the `npm test` around the suite hands down, which would point the npm started here at the repository,
// and with a cache and user settings of its own, so that nothing is taken from or left in the developer's. The settings
// ask for JSON, so that nothing here rests on the plain form of what npm prints.
function environment(base) {
  const userSettings = join(base, 'npmrc');
  writeFileSync(userSettings, 'json=true\n');
  const inherited = Object.entries(process.env).filter(([name]) => !name.toLowerCase().startsWith('npm_'));
  return {
    ...Object.fromEntries(inherited),
    npm_config_cache: join(base, 'cache'),
    npm_config_userconfig: userSettings,
    npm_config_update_notifier: 'false',
  };
}

// Packs the package in `source` and installs it into a new project, and gives what runs a command there by npx.
function installedProject(testContext, source) {
  const base = temporaryDirectory(testContext, 'agentrite-package-');
  const env = environment(base);
  const root = join(base, 'project');
  mkdirSync(root);
  writeFileSync(join(root, 'package.json'), '{\n  "name": "my-app",\n  "version": "1.0.0"\n}\n');
  const npm = (cwd, ...args) => {
    const result = spawnSync('npm', args, { cwd, env, encoding: 'utf-8' });
    assert.equal(result.error, undefined, `npm did not start in ${cwd}: ${result.error?.message}`);
    assert.equal(result.status, 0, result.stderr);
  };
  const packed = join(base, 'packed');
  mkdirSync(packed);
  npm(source, 'pack', '--pack-destination', packed);
  // npm leaves this file as it asks the registry for a newer npm, which it does in offline mode too.
  assert.equal(existsSync(join(base, 'cache', '_update-notifier-last-checked')), false, 'npm asked for a newer npm');
  const tarballs = readdirSync(packed);
  assert.equal(tarballs.length, 1, `npm pack left ${tarballs.length} files in ${packed}: ${tarballs.join(', ')}`);
  npm(root, 'install', '--offline', '--ignore-scripts', join(packed, tarballs[0]));
  // Asked for JSON, npx would add its report of a command that failed to what the command printed.
  const npxEnv = { ...env, npm_config_json: 'false' };
  return (...args) => {
    const { status, stdout, stderr } = spawnSync('npx', ['--offline', ...args], {
      cwd: root,
      env: npxEnv,
      encoding: 'utf-8',
    });
    return { status, stdout, stderr };
  };
}

test('with the kit installed, npx agrt does, prints and exits with what npx agentrite does', (testContext) => {
  const npx = installedProject(testContext, KIT_ROOT);
  const configured = npx('agentrite', 'config');
  assert.equal(configured.status, 0, configured.stderr);

  const listed = npx('agentrite', 'roles', '--json');
  assert.equal(listed.status, 0, listed.stderr);
  assert.deepEqual(npx('agrt', 'roles', '--json'), listed);
  for (const args of [[], ['no-such-command']]) {
    const refused = npx('agentrite', ...args);
    assert.notEqual(refused.status, 0);
    assert.deepEqual(npx('agrt', ...args), refused);
  }
});

test('in a project without the kit, the installed pointer agrt answers npx agrt', (testContext) => {
  const npx = installedProject(testContext, join(KIT_ROOT, 'pointers', 'agrt'));

  const result = npx('agrt', 'units', '--open');

  assert.equal(result.status, 1);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, /is the short name of agentrite/);
});
