import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { assertShellCheckPasses, trackedShellScripts } from './shell-scripts.mjs';
import { temporaryDirectory } from './temporary-directory.mjs';

const root = join(import.meta.dirname, '..');

// A directory with the files of `contents`, by their names.
function directoryWith(testContext, contents) {
  const base = temporaryDirectory(testContext, 'shell-scripts-');
  for (const [path, content] of Object.entries(contents)) writeFileSync(join(base, path), content);
  return base;
}

// A repository at which the files of `contents` are tracked.
function repositoryWith(testContext, contents) {
  const base = directoryWith(testContext, contents);
  execFileSync('git', ['init', '--quiet'], { cwd: base });
  execFileSync('git', ['add', '--', '.'], { cwd: base });
  return base;
}

// Unit 0183, R1
test('the shell scripts are the tracked .sh files and the extensionless files that a shell runs', (testContext) => {
  const base = repositoryWith(testContext, {
    'plain.sh': 'echo plain\n',
    'sh-hook': '#!/bin/sh\n',
    'bash-hook': '#!/usr/bin/env bash\n',
    'node-script': '#!/usr/bin/env node\n',
    'zsh-script': '#!/bin/zsh\n',
    'no-shebang': 'echo none\n',
    'notes.md': '#!/bin/sh\n',
    'untracked.sh': 'echo untracked\n',
  });
  const git = (...args) => execFileSync('git', args, { cwd: base });
  git('rm', '--quiet', '--cached', '--', 'untracked.sh');

  assert.deepEqual(trackedShellScripts(base), ['bash-hook', 'plain.sh', 'sh-hook']);

  writeFileSync(join(base, 'no-shebang'), '#!/bin/sh\n');
  renameSync(join(base, 'plain.sh'), join(base, 'plain.txt'));
  git('add', '--all', '--', '.');
  git('rm', '--quiet', '--cached', '--', 'untracked.sh');

  assert.deepEqual(trackedShellScripts(base), ['bash-hook', 'no-shebang', 'sh-hook']);
});

// Unit 0183, R1
test('a file without an extension whose env splits the rest of the line is told by the shell there', (testContext) => {
  const base = repositoryWith(testContext, {
    'attached-hook': '#!/usr/bin/env -Sbash -eu\n',
    'split-hook': '#!/usr/bin/env -S bash -eu\n',
    'split-node': '#!/usr/bin/env -S node --no-warnings\n',
    'assigned-hook': '#!/usr/bin/env -S LC_ALL=C bash\n',
    'long-split-hook': '#!/usr/bin/env --split-string=bash -eu\n',
    'unset-hook': '#!/usr/bin/env -S -u BASH_ENV bash\n',
    'unset-node': '#!/usr/bin/env -S -u bash node\n',
  });

  assert.deepEqual(trackedShellScripts(base), [
    'assigned-hook',
    'attached-hook',
    'long-split-hook',
    'split-hook',
    'unset-hook',
  ]);
});

// Unit 0183, R1
test('a file named .sh is a shell script without a #! line', (testContext) => {
  const base = repositoryWith(testContext, { '.sh': 'echo plain\n' });

  assert.deepEqual(trackedShellScripts(base), ['.sh']);
});

// Unit 0183, R2
test('a finding of ShellCheck fails with the file, the line, the code and the text', (testContext) => {
  const base = directoryWith(testContext, { 'unquoted.sh': '#!/bin/sh\nrm $1\n' });

  assert.throws(() => assertShellCheckPasses(base, ['unquoted.sh'], process.env), {
    message: /^unquoted\.sh:2:\d+: note: Double quote to prevent globbing and word splitting\. \[SC2086\]$/m,
  });
});

// Unit 0183, R2
test('a finding of the severity style passes', (testContext) => {
  const base = directoryWith(testContext, { 'backticks.sh': '#!/bin/sh\necho "`date`"\n' });

  assertShellCheckPasses(base, ['backticks.sh'], process.env);
});

// Unit 0183, R2
test('SHELLCHECK_OPTS of the environment silences no finding', (testContext) => {
  const base = directoryWith(testContext, { 'unquoted.sh': '#!/bin/sh\nrm $1\n' });
  const environment = { ...process.env, SHELLCHECK_OPTS: '--exclude=SC2086' };

  assert.throws(() => assertShellCheckPasses(base, ['unquoted.sh'], environment), { message: /\[SC2086\]/ });
});

// Unit 0183, R3
test('without ShellCheck on the PATH the failure says so and names where to read how to install it', (testContext) => {
  const empty = join(temporaryDirectory(testContext, 'shell-scripts-'), 'bin');
  mkdirSync(empty);

  assert.throws(() => assertShellCheckPasses(root, ['sandbox.sh'], { PATH: empty }), {
    message: /ShellCheck is not installed\. "The kit's own tests" of CONTRIBUTING\.md says how to install it/,
  });
});

// Unit 0183, R1, R5
test('the shell scripts of this repository pass ShellCheck', () => {
  assertShellCheckPasses(root, trackedShellScripts(root), process.env);
});
