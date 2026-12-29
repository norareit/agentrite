import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

// The packages published to the npm registry beside the kit. Each holds a name, and tells someone who ran `npx <name>`
// where no installed package has that command what to run instead and where the kit is. `agentrite-roles` is a command
// the kit had once and has not any more, and `agrt` the short name of the command it has.
const POINTERS = ['agentrite-roles', 'agrt'];

// Read inside each test, so that a missing pointer fails its own tests alone.
function pointerDirectory(name) {
  return join(import.meta.dirname, '..', 'pointers', name);
}

function readManifest(name) {
  return JSON.parse(readFileSync(join(pointerDirectory(name), 'package.json'), 'utf-8'));
}

function readReadme(name) {
  return readFileSync(join(pointerDirectory(name), 'README.md'), 'utf-8');
}

// `refresh` takes no harness and no option, `--no-sandbox` is an option of `init` alone, and the kit is installed
// as a development dependency.
function assertCommandsAsTheKitHasThem(text) {
  const oneLine = text.replace(/\s+/g, ' ');
  assert.doesNotMatch(oneLine, /refresh (claude|opencode|--no-sandbox)/);
  assert.doesNotMatch(oneLine, /npm install agentrite/);
  assert.match(oneLine, /`--no-sandbox`/);
  assert.doesNotMatch(oneLine, /--no-sandbox` to either/);
  const sentence = oneLine.split(/\. /).find((part) => part.includes('--no-sandbox'));
  assert.match(sentence, /agentrite init/);
  assert.doesNotMatch(sentence, /refresh/);
}

function runPointer(name, ...args) {
  return spawnSync(process.execPath, [join(pointerDirectory(name), 'pointer.mjs'), ...args], { encoding: 'utf-8' });
}

for (const name of POINTERS) {
  test(`the ${name} pointer is a publishable package that ships one command of its own name`, () => {
    const manifest = readManifest(name);

    assert.equal(manifest.name, name);
    assert.deepEqual(manifest.bin, { [name]: 'pointer.mjs' });
    assert.deepEqual(manifest.files, ['pointer.mjs']);
    for (const key of ['dependencies', 'scripts', 'private']) {
      assert.equal(key in manifest, false, `${key} is present`);
    }
  });

  test(`the ${name} pointer prints to stderr and exits 1`, () => {
    const result = runPointer(name);

    assert.equal(result.status, 1);
    assert.equal(result.stdout, '');
    // Node exits 1 for a missing script too, so the status alone does not show that the pointer ran.
    assert.match(result.stderr, /npm install --save-dev agentrite/);
  });

  test(`the ${name} pointer and its README say how to install the kit and where its README is`, () => {
    for (const [what, text] of [
      ['the message', runPointer(name).stderr],
      ['the README', readReadme(name)],
    ]) {
      assert.match(text, /`npm install --save-dev agentrite`/, what);
      assert.match(text, /https:\/\/github\.com\/norareit\/agentrite$/m, what);
    }
  });
}

// The registry takes a version once, and holds 1.0.0, 2.0.1 and 2.0.2.
test('the agentrite-roles pointer is version 2.0.3', () => {
  assert.equal(readManifest('agentrite-roles').version, '2.0.3');
});

test('the agentrite-roles pointer says there is no such command any more and what to run instead', () => {
  const { stderr } = runPointer('agentrite-roles');

  assert.match(stderr, /AgentRite has no command named agentrite-roles any more/);
  assert.match(stderr, /`npx agentrite init claude opencode codex junie agy copilot`/);
  assert.match(stderr, /`npx agentrite refresh`/);
  assertCommandsAsTheKitHasThem(stderr);
  // A `|` in a command to run starts another command in a shell.
  assert.doesNotMatch(stderr, /\|/);
});

test('the agentrite-roles pointer says which package the kit is', () => {
  assert.match(runPointer('agentrite-roles').stderr, /AgentRite is the package agentrite/);
});

test('the agentrite-roles pointer README says what the message says', () => {
  const readme = readReadme('agentrite-roles');

  assert.match(readme, /no command named `?agentrite-roles`? any more/);
  assert.match(readme, /`npx agentrite init claude opencode codex junie agy copilot`/);
  assert.match(readme, /`npx agentrite refresh`/);
  assertCommandsAsTheKitHasThem(readme);
  assert.doesNotMatch(readme, /\|/);
  assert.match(readme, /AgentRite is the package `agentrite`/);
});

test('the agentrite-roles pointer names the package in its description', () => {
  assert.match(readManifest('agentrite-roles').description, /the package agentrite$/);
});

test('the agentrite-roles pointer does not say that the kit is installed from a URL, or name its scope', () => {
  for (const [what, text] of [
    ['the description', readManifest('agentrite-roles').description],
    ['the message', runPointer('agentrite-roles').stderr],
    ['the README', readReadme('agentrite-roles')],
  ]) {
    assert.doesNotMatch(text, /release URL/, what);
    assert.doesNotMatch(text, /not (on|from) the npm registry/, what);
    assert.doesNotMatch(text, /@ritenoar/, what);
  }
});

test('the agrt pointer is version 1.0.0', () => {
  assert.equal(readManifest('agrt').version, '1.0.0');
});

test('the agrt pointer and its README say what the short name is and why it was not found', () => {
  for (const [what, text] of [
    ['the message', runPointer('agrt').stderr],
    ['the README', readReadme('agrt')],
  ]) {
    const oneLine = text.replace(/\s+/g, ' ');
    assert.match(oneLine, /`?agrt`? is the short name of `?agentrite`?, the command of AgentRite/, what);
    assert.match(
      oneLine,
      /was not found here because the project has no AgentRite installed, or a release without the short name/,
      what,
    );
    assert.match(oneLine, /Where AgentRite is installed, run `npx agentrite` instead/, what);
    assert.match(oneLine, /`npm install --save-dev agentrite`/, what);
    assert.match(oneLine, /README is at https:\/\/github\.com\/norareit\/agentrite/, what);
  }
});

test('the agrt pointer README says that the package holds the name and installs nothing useful', () => {
  assert.match(readReadme('agrt').replace(/\s+/g, ' '), /It holds the name `agrt` .* installs nothing useful/);
});

test('the agrt pointer does the same whatever its arguments', () => {
  const bare = runPointer('agrt');
  const withArguments = runPointer('agrt', 'units', '--open');

  assert.match(bare.stderr, /short name of agentrite/);

  assert.equal(withArguments.status, bare.status);
  assert.equal(withArguments.stdout, bare.stdout);
  assert.equal(withArguments.stderr, bare.stderr);
});
