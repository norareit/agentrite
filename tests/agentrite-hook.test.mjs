import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  foreignHookNotice,
  IMAGE_HOOKS_DIRECTORY,
  isImageHooksDirectory,
  isKitHook,
  isWrittenHook,
  KIT_HOOKS,
  missingImageHookNotice,
  noRepositoryNotice,
  oldGitNotice,
  printedHookPath,
} from '../scripts/agentrite-hook.mjs';

const [COMMIT_MSG, REFERENCE_TRANSACTION] = KIT_HOOKS;
const HOOK_MARK = COMMIT_MSG.mark;
const template = readFileSync(new URL('../templates/project/commit-msg', import.meta.url), 'utf-8');

// R10
test('isKitHook accepts a text that holds the mark as a line of its own', () => {
  assert.equal(isKitHook(`#!/bin/sh\n${HOOK_MARK}\nexit 0\n`, COMMIT_MSG), true);
  assert.equal(isKitHook(`#!/bin/sh\r\n${HOOK_MARK}\r\nexit 0\r\n`, COMMIT_MSG), true);
});

// R10
test('isKitHook refuses a text that holds the mark inside another line, or not at all', () => {
  assert.equal(isKitHook(`#!/bin/sh\necho "${HOOK_MARK}"\n`, COMMIT_MSG), false);
  assert.equal(isKitHook(`#!/bin/sh\n ${HOOK_MARK}\n`, COMMIT_MSG), false);
  assert.equal(isKitHook('#!/bin/sh\nexit 0\n', COMMIT_MSG), false);
  assert.equal(isKitHook('', COMMIT_MSG), false);
});

// R7
test('the template of the hook holds the mark', () => {
  assert.equal(isKitHook(template, COMMIT_MSG), true);
});

// R15
test('a mark is the kit\'s hook of its own name only', () => {
  assert.equal(isKitHook(template, REFERENCE_TRANSACTION), false);
});

// R7
test('printedHookPath gives a path under the root relative to it', () => {
  assert.equal(printedHookPath('/work/my app', '/work/my app/.git/hooks/commit-msg'), '.git/hooks/commit-msg');
  assert.equal(printedHookPath('/work/my app/', '/work/my app/hooks/commit-msg'), 'hooks/commit-msg');
});

// R7
test('printedHookPath gives a path outside the root as it is', () => {
  assert.equal(printedHookPath('/work/my app', '/work/hooks/commit-msg'), '/work/hooks/commit-msg');
  assert.equal(printedHookPath('/work/my app', '/work/my apple/commit-msg'), '/work/my apple/commit-msg');
});

// R10
test('the notice of a hook of the project names its path, what is then not checked, and where to read more', () => {
  const notice = foreignHookNotice('.git/hooks/commit-msg', COMMIT_MSG);
  const text = notice.replaceAll('\n', ' ');
  assert.match(text, /^\.git\/hooks\/commit-msg /);
  assert.match(text, /commit messages are not checked for the trailers/i);
  assert.match(text, /"Git hooks" in node_modules\/agentrite\/SETUP\.md/);
  assert.ok(notice.endsWith('\n'));
  for (const line of notice.split('\n')) assert.ok(line.length <= 120, line);
});

// R11
test('the notice outside a git repository says that no hook was written and why', () => {
  const notice = noRepositoryNotice('the project is not inside a git repository');
  assert.match(notice, /^No git hook was written, because the project is not inside a git repository\./);
  const text = notice.replaceAll('\n', ' ');
  // Unit 0186: a sentence for each hook, and git in lower case within them.
  assert.match(text, /Commit messages are not checked for the trailers the standards forbid\. Git does not check /);
  // Unit 0212, R8
  assert.doesNotMatch(text, /pre-commit|Markdown/);
  assert.doesNotMatch(text, /, and Git /);
  assert.match(text, /until npx agentrite refresh writes the hooks in a git repository\./);
  assert.ok(notice.endsWith('\n'));
  for (const line of notice.split('\n')) assert.ok(line.length <= 120, line);
});

// R11
test('the notice when git could not be run gives the error it gave', () => {
  const notice = noRepositoryNotice('git could not be run: spawnSync git ENOENT');
  assert.match(notice.replaceAll('\n', ' '), /because git could not be run: spawnSync git ENOENT\./);
});

// R17
test('the image hooks directory is told by its path and by being unwritable', () => {
  assert.equal(IMAGE_HOOKS_DIRECTORY, '/usr/local/lib/agentrite/hooks');
  assert.equal(isImageHooksDirectory('/usr/local/lib/agentrite/hooks', false), true);
  assert.equal(isImageHooksDirectory('/usr/local/lib/agentrite/hooks/', false), true);
  assert.equal(isImageHooksDirectory('/usr/local/lib/agentrite/hooks', true), false);
  assert.equal(isImageHooksDirectory('/work/.git/hooks', false), false);
  assert.equal(isImageHooksDirectory('/usr/local/lib/agentrite/no-hooks', false), false);
});

// Unit 0212, R6
test('the kit has two hooks, commit-msg and reference-transaction, and no pre-commit hook', () => {
  assert.deepEqual(
    KIT_HOOKS.map((hook) => hook.name),
    ['commit-msg', 'reference-transaction'],
  );
});

// Unit 0186, R3
test('the reference-transaction hook holds its mark on its second line', () => {
  assert.equal(REFERENCE_TRANSACTION.mark, '# agentrite: reference-transaction hook');
  const text = readFileSync(new URL(`../${REFERENCE_TRANSACTION.template}`, import.meta.url), 'utf-8');
  assert.equal(text.split('\n')[1], REFERENCE_TRANSACTION.mark);
});

// Unit 0186, R11
test('a git before 2.28 gets a notice that it does not run the reference-transaction hook', () => {
  for (const version of ['git version 2.27.0\n', 'git version 1.9.5\n']) {
    const notice = oldGitNotice(version);
    const text = notice.replaceAll('\n', ' ');
    assert.match(text, /does not run the reference-transaction hook, so only the commit-msg hook checks the trailers/);
    assert.match(text, /A git of 2\.28 or later runs it\. See "Git hooks" in node_modules\/agentrite\/SETUP\.md/);
    for (const line of notice.split('\n')) assert.ok(line.length <= 120, line);
  }
});

// Unit 0186, R11
test('a git of 2.28 or later, or a version that cannot be read, gets no notice', () => {
  for (const version of ['git version 2.28.0\n', 'git version 2.39.3 (Apple Git-145)\n', 'git version 3.0.0', 'what']) {
    assert.equal(oldGitNotice(version), undefined, version);
  }
});

// Unit 0186, R3
test('the notice of a hook the image lacks names its path, what is then not checked, and what holds it', () => {
  const notice = missingImageHookNotice('/usr/local/lib/agentrite/hooks/reference-transaction', REFERENCE_TRANSACTION);
  const text = notice.replaceAll('\n', ' ');
  assert.match(text, /^No reference-transaction hook was written at \/usr\/local\/lib\/agentrite\/hooks\//);
  assert.match(text, /the sandbox image's, which cannot be written and holds none\./);
  assert.match(text, /An image built from this version of the kit holds it\./);
  for (const line of notice.split('\n')) assert.ok(line.length <= 120, line);
});

// Unit 0186, R3
test('every hook is written where the directory is not the image\'s, and there only one that is there', () => {
  assert.equal(isWrittenHook(false, false), true);
  assert.equal(isWrittenHook(false, true), true);
  assert.equal(isWrittenHook(true, true), true);
  assert.equal(isWrittenHook(true, false), false);
});
