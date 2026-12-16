// The reference-transaction hook end to end on the host: a git repository set up by `init`, and the commands of git
// that move a branch in it. Unit 0186.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import {
  copyFileSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { withoutGitEnvironmentConfiguration } from './git-environment.mjs';
import { copySharedModules, installKit } from './installed-kit.mjs';
import { temporaryDirectory } from './temporary-directory.mjs';

const kit = join(import.meta.dirname, '..');
const agentrite = join(kit, 'scripts', 'agentrite.mjs');
const CHECKER = 'node_modules/agentrite/container/check-branch-commits.mjs';
const TRAILER = 'Co-authored-by: Junie <junie@jetbrains.com>';
const WITH_TRAILER = `Add it\n\n${TRAILER}`;

// A repository set up by `init`, with the kit installed as a project installs it, and a first commit on `main`.
function repository(testContext) {
  const base = temporaryDirectory(testContext, 'reference-transaction-hook-');
  const root = join(base, 'project');
  mkdirSync(root);
  writeFileSync(join(root, 'package.json'), '{\n  "name": "my-app"\n}\n');
  writeFileSync(join(root, '.gitignore'), 'node_modules\n');
  installKit(root);
  mkdirSync(join(root, dirname(CHECKER)), { recursive: true });
  for (const file of ['check-branch-commits.mjs', 'check-commit-message.mjs']) {
    copyFileSync(join(kit, 'container', file), join(root, dirname(CHECKER), file));
  }
  copySharedModules(join(root, 'node_modules', 'agentrite'));
  const home = join(base, 'home');
  mkdirSync(home);
  writeFileSync(join(home, '.gitconfig'), '[user]\n\tname = Tester\n\temail = tester@example.com\n');
  const env = { HOME: home, PATH: process.env.PATH, GIT_CONFIG_NOSYSTEM: '1' };
  const git = (args, extra = {}) => spawnSync('git', args, { cwd: root, encoding: 'utf-8', env: { ...env, ...extra } });
  const ok = (args, extra) => {
    const result = git(args, extra);
    assert.equal(result.status, 0, result.stderr);
    return result.stdout.trim();
  };
  ok(['init', '--quiet', '--initial-branch', 'main']);
  const initialized = spawnSync(process.execPath, [agentrite, 'init', '--no-sandbox', 'claude'], {
    cwd: root,
    encoding: 'utf-8',
    env: withoutGitEnvironmentConfiguration(process.env),
  });
  assert.equal(initialized.status, 0, initialized.stderr);
  assert.match(initialized.stdout, /^wrote \.git\/hooks\/reference-transaction$/m);
  // The pre-commit hook that init writes beside it has its own test, and needs the kit's command in the project.
  rmSync(join(root, '.git', 'hooks', 'pre-commit'));
  ok(['add', '.']);
  ok(['commit', '--quiet', '--message', 'Set up the project']);

  const id = (ref) => ok(['rev-parse', ref]);
  const write = (name) => {
    writeFileSync(join(root, name), `${name}\n`);
    ok(['add', name]);
  };
  // Commits a file of the name where HEAD is, past the commit-msg hook.
  const commit = (name, message = `Add ${name}`) => {
    write(name);
    ok(['commit', '--quiet', '--no-verify', '--message', message]);
    return id('HEAD');
  };
  // Runs `action` while the hook is not there, to make what it would refuse.
  const hook = join(root, '.git', 'hooks', 'reference-transaction');
  const unhooked = (action) => {
    renameSync(hook, `${hook}.away`);
    const made = action();
    renameSync(`${hook}.away`, hook);
    return made;
  };
  return { base, root, git, ok, id, write, commit, unhooked, env };
}

// Unit 0186, R6: the refusal names the branch, the commit and its line, and ends with the closing text.
function assertRefused(result, branch, subject = 'Add it') {
  assert.notEqual(result.status, 0, result.stderr);
  assert.match(result.stderr, new RegExp(`^${branch} would take commits whose messages hold a trailer`, 'm'));
  assert.match(result.stderr, new RegExp(`^  [0-9a-f]{4,} ${subject}\\n    line 3: ${TRAILER}$`, 'm'));
  assert.ok(
    result.stderr.includes(
      'The standards forbid the trailers Co-Authored-By and Claude-Session, even when a harness asks for them, so\n' +
        `${branch} was not moved. Make these commits again without those lines, a commit just made by running its ` +
        'command\nagain without them. Do not skip this check, as with --no-verify: the standards forbid that too.\n',
    ),
    result.stderr,
  );
  // A refusal is a check that ran to its end.
  assert.doesNotMatch(result.stderr, /^reference-transaction:/m);
}

// Unit 0186, R4, R10
for (const option of ['--no-verify', '-n']) {
  test(`git commit ${option} with a forbidden trailer is refused, and made without it`, (testContext) => {
    const { git, ok, id, write } = repository(testContext);
    write('one');
    const before = id('main');

    const refused = git(['commit', '--quiet', option, '--message', WITH_TRAILER]);

    assertRefused(refused, 'main');
    assert.equal(id('main'), before);

    ok(['commit', '--quiet', option, '--message', 'Add it']);
    assert.notEqual(id('main'), before);
  });
}

// Unit 0186, R4, R10
test('git commit --only <path> with a forbidden trailer is refused, and made without it', (testContext) => {
  const { root, git, ok, id, write, commit } = repository(testContext);
  commit('one');
  writeFileSync(join(root, 'one'), 'changed\n');
  write('two');
  const before = id('main');
  const staged = ok(['diff', '--cached']);

  const refused = git(['commit', '--quiet', '--no-verify', '--message', WITH_TRAILER, '--only', 'one']);

  assertRefused(refused, 'main');
  assert.equal(id('main'), before);
  assert.equal(ok(['diff', '--cached']), staged);

  ok(['commit', '--quiet', '--no-verify', '--message', 'Add it', '--only', 'one']);
  assert.equal(ok(['show', '--name-only', '--format=', 'main']), 'one');
});

// Unit 0186, R5, R10
test('a branch is made at, and reset to, a known commit that holds the trailer', (testContext) => {
  const { ok, id, commit, unhooked } = repository(testContext);
  const held = unhooked(() => commit('one', WITH_TRAILER));

  ok(['branch', 'other', held]);
  assert.equal(id('other'), held);
  ok(['reset', '--quiet', '--hard', `${held}~1`]);
  ok(['reset', '--quiet', '--hard', held]);
  assert.equal(id('main'), held);
});

// Unit 0186, R4, R5, R10
test('a commit with the trailer is made on a detached HEAD, and a branch moved onto it refused', (testContext) => {
  const { git, ok, id, commit } = repository(testContext);
  ok(['branch', 'other']);
  const before = id('main');
  ok(['switch', '--quiet', '--detach']);
  const detached = commit('one', WITH_TRAILER);
  ok(['switch', '--quiet', 'main']);

  assertRefused(git(['merge', '--quiet', detached]), 'main');
  assert.equal(id('main'), before);

  assertRefused(git(['branch', '--force', 'other', detached]), 'other');
  assert.equal(id('other'), before);

  assertRefused(git(['update-ref', 'refs/heads/other', detached]), 'other');
  assert.equal(id('other'), before);
});

// Unit 0186, R4, R5, R10
test(
  'a fast-forward to commits under refs/remotes/sandbox/ is refused, and to the same under refs/remotes/origin/ made',
  (testContext) => {
    const { git, ok, id, commit } = repository(testContext);
    const before = id('main');
    ok(['switch', '--quiet', '--detach']);
    commit('one');
    commit('two', WITH_TRAILER);
    const tip = commit('three');
    ok(['update-ref', 'refs/remotes/sandbox/main', tip]);
    ok(['switch', '--quiet', 'main']);

    const refused = git(['merge', '--quiet', '--ff-only', 'refs/remotes/sandbox/main']);

    assertRefused(refused, 'main');
    assert.equal(id('main'), before);
    assert.doesNotMatch(refused.stderr, /Add one|Add three/);

    ok(['reset', '--quiet', '--hard']);
    ok(['update-ref', 'refs/remotes/origin/main', tip]);
    ok(['merge', '--quiet', '--ff-only', 'refs/remotes/origin/main']);
    assert.equal(id('main'), tip);
  },
);

// Unit 0186, R4, R10
test('a rebase and a cherry-pick that replay a commit with the trailer are refused', (testContext) => {
  const { git, ok, id, commit, unhooked } = repository(testContext);
  ok(['switch', '--quiet', '--create', 'topic']);
  const held = unhooked(() => commit('one', WITH_TRAILER));
  ok(['switch', '--quiet', 'main']);
  const before = commit('two');

  assertRefused(git(['cherry-pick', held]), 'main');
  assert.equal(id('main'), before);
  ok(['reset', '--quiet', '--hard']);

  ok(['switch', '--quiet', 'topic']);
  assertRefused(git(['rebase', 'main']), 'topic');
  assert.equal(id('topic'), held);
  ok(['rebase', '--abort']);
  assert.equal(id('topic'), held);
});

// Unit 0186, R5
test('a tag, the deletion of a branch and a stash are let through', (testContext) => {
  const { root, ok, id, commit } = repository(testContext);
  ok(['switch', '--quiet', '--detach']);
  const detached = commit('one', WITH_TRAILER);

  ok(['tag', 'held', detached]);
  ok(['switch', '--quiet', 'main']);
  ok(['branch', 'other']);
  ok(['branch', '--delete', 'other']);
  writeFileSync(join(root, 'package.json'), '{}\n');
  ok(['stash', 'push', '--quiet', '--message', WITH_TRAILER]);
  assert.equal(id('held'), detached);
});

// Unit 0186, R7, R10
test('without node on the PATH, git switch, reset and stash work, and a commit is refused', (testContext) => {
  const { base, root, git, ok, id, write, commit } = repository(testContext);
  commit('one');
  ok(['branch', 'other', 'HEAD~1']);
  // A PATH that holds git and sh and no node.
  const bin = join(base, 'bin');
  mkdirSync(bin);
  for (const command of ['git', 'sh']) {
    const path = execFileSync('sh', ['-c', `command -v ${command}`], { encoding: 'utf-8' }).trim();
    symlinkSync(path, join(bin, command));
  }
  const bare = { PATH: bin };

  ok(['switch', '--quiet', 'other'], bare);
  ok(['switch', '--quiet', 'main'], bare);
  writeFileSync(join(root, 'one'), 'changed\n');
  ok(['stash', 'push', '--quiet'], bare);
  ok(['reset', '--quiet', '--hard', 'other'], bare);
  write('two');
  const before = id('main');

  const refused = git(['commit', '--quiet', '--no-verify', '--message', 'Add two'], bare);

  assert.notEqual(refused.status, 0);
  assert.match(refused.stderr, /^reference-transaction: node is not on the PATH that git gives the hook/m);
  assert.match(refused.stderr, /Make node reachable from git/);
  assert.equal(id('main'), before);
});

// Unit 0186, R7
test('with no kit under node_modules, git switch works, and a commit is refused', (testContext) => {
  const { root, git, ok, id, write } = repository(testContext);
  ok(['branch', 'other']);
  rmSync(join(root, 'node_modules'), { recursive: true });

  ok(['switch', '--quiet', 'other']);
  write('one');
  const before = id('other');

  const refused = git(['commit', '--quiet', '--no-verify', '--message', 'Add one']);

  assert.notEqual(refused.status, 0);
  assert.ok(
    refused.stderr.includes(`reference-transaction: the commit message checker is not at ${join(root, CHECKER)}.\n`),
    refused.stderr,
  );
  assert.match(refused.stderr, /Install the project's dependencies in this work tree, as with npm ci/);
  assert.equal(id('other'), before);
});

// Unit 0186, R3: init writes the kit's file.
test('the hook init writes is the one the image holds', (testContext) => {
  const { root } = repository(testContext);
  assert.equal(
    readFileSync(join(root, '.git', 'hooks', 'reference-transaction'), 'utf-8'),
    readFileSync(join(kit, 'container', 'hooks', 'reference-transaction'), 'utf-8'),
  );
});

// Git before 2.46 has no symref commands of update-ref, and does not ask the hook about a symbolic ref.
const [gitMajor, gitMinor] = execFileSync('git', ['--version'], { encoding: 'utf-8' }).match(/\d+/g).map(Number);
const noSymrefs = gitMajor === 2 && gitMinor < 46 ? 'git before 2.46 reports no symbolic ref to the hook' : false;

// Unit 0186, R4: a symbolic branch is a local branch too.
test('a symbolic branch onto a tag of a commit with the trailer is refused', { skip: noSymrefs }, (testContext) => {
  const { git, ok, commit } = repository(testContext);
  ok(['switch', '--quiet', '--detach']);
  const detached = commit('one', WITH_TRAILER);
  ok(['switch', '--quiet', 'main']);
  ok(['tag', 'held', detached]);

  assertRefused(git(['symbolic-ref', 'refs/heads/copy', 'refs/tags/held']), 'copy');
  assert.notEqual(git(['rev-parse', '--verify', 'refs/heads/copy']).status, 0);
});

// Unit 0186, R4
test('a symbolic branch made with its target in one transaction is refused', { skip: noSymrefs }, (testContext) => {
  const { root, env, git, ok, commit } = repository(testContext);
  ok(['switch', '--quiet', '--detach']);
  const detached = commit('one', WITH_TRAILER);
  ok(['switch', '--quiet', 'main']);
  const commands = `create refs/tags/held ${detached}\nsymref-create refs/heads/copy refs/tags/held\n`;

  const result = spawnSync('git', ['update-ref', '--stdin'], { cwd: root, encoding: 'utf-8', env, input: commands });

  assertRefused(result, 'copy');
  assert.notEqual(git(['rev-parse', '--verify', 'refs/heads/copy']).status, 0);
  assert.notEqual(git(['rev-parse', '--verify', 'refs/tags/held']).status, 0);
});

// Unit 0186, R4, R5: what a local branch reaches is known, however the branch is stored.
test('a commit that a symbolic branch reaches is known', (testContext) => {
  const { git, ok, commit, unhooked } = repository(testContext);
  ok(['switch', '--quiet', '--detach']);
  const detached = commit('one', WITH_TRAILER);
  ok(['switch', '--quiet', 'main']);
  ok(['tag', 'held', detached]);
  unhooked(() => ok(['symbolic-ref', 'refs/heads/copy', 'refs/tags/held']));

  const result = git(['branch', 'topic', detached]);

  assert.equal(result.status, 0, result.stderr);
});

// R4: SETUP.md takes a kit linked into node_modules, as npm link leaves it.
test('a kit linked into node_modules refuses a forbidden trailer, at the commit and at the branch', (testContext) => {
  const { base, root, git, ok, id, write } = repository(testContext);
  const linked = join(base, 'linked-kit');
  renameSync(join(root, 'node_modules', 'agentrite'), linked);
  symlinkSync(linked, join(root, 'node_modules', 'agentrite'));
  write('one');
  const before = id('main');

  const atCommit = git(['commit', '--quiet', '--message', WITH_TRAILER]);

  assert.notEqual(atCommit.status, 0, atCommit.stderr);
  assert.match(atCommit.stderr, /^line 3: Co-authored-by/m);

  assertRefused(git(['commit', '--quiet', '--no-verify', '--message', WITH_TRAILER]), 'main');
  assert.equal(id('main'), before);
  ok(['commit', '--quiet', '--message', 'Add it']);
});
