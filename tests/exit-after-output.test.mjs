import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { temporaryDirectory } from './temporary-directory.mjs';

const root = join(import.meta.dirname, '..');
const MODULE = 'container/exit-after-output.mjs';
const BYTES = 200_000;
const DEADLINE = 20_000;

// A program that keeps two handles open, as a step's process left behind would, writes to the stream and ends by
// `exitAfterOutput`, so that only the end of the command, and not the handles, decides when it ends.
function program(stream) {
  const url = pathToFileURL(join(root, MODULE)).href;
  return `
    import { createServer } from 'node:net';
    import { exitAfterOutput } from ${JSON.stringify(url)};
    setInterval(() => {}, 1000);
    createServer().listen(0);
    process.${stream}.write('x'.repeat(${BYTES}));
    await exitAfterOutput(3);
  `;
}

function run(testContext, stream, pipeline) {
  const directory = temporaryDirectory(testContext, 'exit-after-output-');
  const file = join(directory, 'program.mjs');
  writeFileSync(file, program(stream));
  const command = `node ${JSON.stringify(file)}`;
  const result = spawnSync('bash', ['-c', `${pipeline(command, directory)}; exit \${PIPESTATUS[0]}`], {
    encoding: 'utf-8',
    timeout: DEADLINE,
  });
  assert.equal(result.error, undefined, 'the command did not end within the time limit');
  return { ...result, directory };
}

// R1, R3
test('standard output arrives whole through a pipe whose reader starts late, and the status is kept', (testContext) => {
  const result = run(testContext, 'stdout', (command) => `${command} | (sleep 1; wc -c)`);

  assert.equal(result.stdout.trim(), String(BYTES));
  assert.equal(result.status, 3);
});

test('standard error arrives whole through a pipe whose reader starts late, and the status is kept', (testContext) => {
  const result = run(testContext, 'stderr', (command) => `${command} 2>&1 >/dev/null | (sleep 1; wc -c)`);

  assert.equal(result.stdout.trim(), String(BYTES));
  assert.equal(result.status, 3);
});

test('standard output arrives whole in a file, and the status is kept', (testContext) => {
  const result = run(
    testContext,
    'stdout',
    (command, directory) => `${command} >${JSON.stringify(join(directory, 'out'))}`,
  );

  assert.equal(readFileSync(join(result.directory, 'out')).length, BYTES);
  assert.equal(result.status, 3);
});

// R2
test('a reader that closed the pipe does not hold the command, and no EPIPE is thrown', (testContext) => {
  const result = run(testContext, 'stdout', (command) => `${command} 2>&1 | head -c 10 >/dev/null`);

  assert.equal(result.status, 3);
});

test('a reader that closed the pipe leaves no uncaught error on standard error', (testContext) => {
  const result = run(
    testContext,
    'stdout',
    (command, directory) => `${command} 2>${JSON.stringify(join(directory, 'err'))} | head -c 10 >/dev/null`,
  );

  assert.equal(result.status, 3);
  assert.equal(readFileSync(join(result.directory, 'err'), 'utf-8'), '');
});

// R1
function mjsFiles(directory) {
  return readdirSync(join(root, directory), { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.mjs'))
    .map((entry) => `${directory}/${entry.name}`);
}

test('no script of the package ends a command by process.exit but the module that waits for its output', () => {
  const holders = [...mjsFiles('scripts'), ...mjsFiles('container')].filter(
    (file) => file !== MODULE && /process\.exit\(/.test(readFileSync(join(root, file), 'utf-8')),
  );

  assert.deepEqual(holders, []);
});
