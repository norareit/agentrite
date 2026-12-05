import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

// What the tests of the commands that commit a record share.

export function write(project, path, text) {
  mkdirSync(dirname(join(project, path)), { recursive: true });
  writeFileSync(join(project, path), text);
}

export function environment(base) {
  return { HOME: join(base, 'home'), GIT_CONFIG_NOSYSTEM: '1', PATH: process.env.PATH };
}

export function git(base, project, ...args) {
  const result = spawnSync('git', args, { cwd: project, encoding: 'utf-8', env: environment(base) });
  assert.equal(result.status, 0, result.stderr);
  return result.stdout;
}

export function installHook({ project }, script) {
  const hook = join(project, '.git', 'hooks', 'commit-msg');
  writeFileSync(hook, `#!/bin/sh\n${script}\n`);
  chmodSync(hook, 0o755);
}

export function commitRecord(given, directory, change) {
  const path = join(given.project, 'changes', directory, 'record.md');
  writeFileSync(path, change(readFileSync(path, 'utf-8')));
  git(given.base, given.project, 'commit', '--quiet', '-am', 'Change the record');
}

// Runs `agentrite <args>` in the project while another call holds the lock of the records, which it must wait for:
// the command is still running half a second after it started, and ends once the lock is removed. Gives what it
// printed and its exit status.
export async function runAfterLock({ base, project }, args) {
  const lock = join(project, '.git', 'agentrite-record.lock');
  writeFileSync(lock, 'another call\n');
  const script = join(import.meta.dirname, '..', 'scripts', 'agentrite.mjs');
  const child = spawn(process.execPath, [script, ...args], { cwd: project, env: environment(base) });
  let output = '';
  child.stdout.on('data', (chunk) => (output += chunk));
  child.stderr.on('data', (chunk) => (output += chunk));
  const ended = new Promise((done) => child.on('close', (status) => done(status)));
  await new Promise((done) => setTimeout(done, 500));
  assert.equal(child.exitCode, null, `the command ended while the lock was held: ${output}`);
  rmSync(lock);
  const status = await ended;
  return { status, output };
}

const kitScript = join(import.meta.dirname, '..', 'scripts', 'agentrite.mjs');

// Makes `wrapWidth` of the project's agentrite.json `width` and commits it, so that a command that commits a record
// wraps its entry at that width and finds the files committed.
export function commitWrapWidth({ base, project }, width) {
  const path = join(project, 'agentrite.json');
  writeFileSync(path, readFileSync(path, 'utf-8').replace(/"wrapWidth": \d+/, `"wrapWidth": ${width}`));
  git(base, project, 'add', 'agentrite.json');
  git(base, project, 'commit', '--quiet', '-m', `Wrap at ${width}`);
}

// Runs `agentrite wrap --check` on the file, in the project, and asserts that it would change nothing.
export function assertWrapCheckPasses({ base, project }, file) {
  const result = spawnSync(process.execPath, [kitScript, 'wrap', '--check', file], {
    cwd: project,
    encoding: 'utf-8',
    env: environment(base),
  });
  assert.equal(result.status, 0, `${result.stdout}${result.stderr}`);
  assert.equal(result.stdout, '');
}
