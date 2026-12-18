// What a unit run brings back after the container, its refusals and its hook.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  chmodSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  readlinkSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import {
  kitContainer,
  branch,
  containerName,
  sandboxRef,
  setUp,
  setUpWithBuildDue,
  commitWork,
  subjectOf,
  hasRef,
} from './unit-run-project.mjs';

for (const [what, checkedOut] of [
  ['which is not checked out', false],
  ['which is checked out', true],
]) {
  test(
    `the wrapper fast-forwards the host's branch, ${what}, to the agent's commit and removes the clone`,
    (testContext) => {
      const { root, clone, run, git, agent } = setUp(testContext);
      if (checkedOut) git('checkout', '--quiet', branch);
      agent(commitWork);
      const result = run([branch, 'echo', 'hi']);
      assert.equal(result.status, 0, result.stderr);
      assert.equal(subjectOf(git, branch), 'work');
      assert.equal(hasRef(git, sandboxRef), false);
      assert.equal(existsSync(clone), false);
      assert.equal(existsSync(join(root, 'work.txt')), checkedOut);
      assert.equal(git('symbolic-ref', '--short', 'HEAD'), checkedOut ? branch : 'master');
    },
  );
}

test('the wrapper removes the clone of a run that left nothing, and says nothing of it', (testContext) => {
  const { clone, run, git } = setUp(testContext);
  const before = git('rev-parse', branch);
  const result = run([branch, 'echo', 'hi']);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, '');
  assert.equal(git('rev-parse', branch), before);
  assert.equal(hasRef(git, sandboxRef), false);
  assert.equal(existsSync(clone), false);
});

// The host's branch gains a commit of its own while the agent works.
test("the wrapper leaves a host's branch that moved, keeps sandbox/<branch>, and names the merge", (testContext) => {
  const { root, clone, run, git, agent } = setUp(testContext);
  agent(
    `${commitWork}\n` +
      `moved="$(git -C "${root}" commit-tree "${branch}^{tree}" -p ${branch} -m moved)"\n` +
      `git -C "${root}" update-ref refs/heads/${branch} "$moved"`,
  );
  const result = run([branch, 'echo', 'hi']);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(subjectOf(git, branch), 'moved');
  assert.equal(subjectOf(git, sandboxRef), 'work');
  assert.ok(result.stderr.includes(`git merge sandbox/${branch}`), result.stderr);
  assert.equal(existsSync(clone), false);
});

for (const [what, script, named] of [
  ['a changed file', 'echo changed >> unit.md', 'unit.md'],
  ['a file that is not tracked', 'echo new > new.txt', 'new.txt'],
  [
    'a commit on a second branch',
    `git checkout --quiet -b other\n${commitWork}\ngit checkout --quiet ${branch}`,
    'refs/heads/other',
  ],
  ['a stash', 'echo changed >> unit.md\ngit stash --quiet', 'refs/stash'],
]) {
  test(`the wrapper keeps a clone that holds ${what}, and says where it is and what it holds`, (testContext) => {
    const { clone, run, git, agent } = setUp(testContext);
    agent(script);
    const result = run([branch, 'echo', 'hi']);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(existsSync(clone), true);
    assert.ok(result.stderr.includes(clone), result.stderr);
    assert.ok(result.stderr.includes(named), result.stderr);
    assert.equal(hasRef(git, 'refs/heads/other'), false);
    assert.equal(hasRef(git, 'refs/stash'), false);
  });
}

test('the wrapper removes a clone that holds only files the project ignores', (testContext) => {
  const { clone, run, agent } = setUp(testContext);
  agent('mkdir node_modules\necho installed > node_modules/package.txt');
  const result = run([branch, 'echo', 'hi']);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(existsSync(clone), false);
});

// Unit 0103, R13, R14, R16: the comparison of the clone with the commit takes the bytes as they are.

// The ln the agent runs by its path, since the PATH of the stand-in holds none.
const LN = execFileSync('sh', ['-c', 'command -v ln'], { encoding: 'utf-8' }).trim();

// The paths the wrapper listed as not committed, in its order.
function listedFiles(stderr) {
  const lines = stderr.split('\n');
  const from = lines.indexOf(`Files that are not committed on ${branch}:`);
  if (from === -1) return [];
  const listed = [];
  for (const line of lines.slice(from + 1)) {
    if (!line.startsWith('  ')) break;
    listed.push(line.slice(2));
  }
  return listed;
}

// Adds to the unit's branch a link, `link.md` to `unit.md`, and an executable file, `run.sh`, and checks out
// `master` again.
function commitLinkAndScript({ root, git }) {
  git('checkout', '--quiet', branch);
  symlinkSync('unit.md', join(root, 'link.md'));
  writeFileSync(join(root, 'run.sh'), '#!/bin/sh\n');
  chmodSync(join(root, 'run.sh'), 0o755);
  git('add', 'link.md', 'run.sh');
  git('commit', '--quiet', '--message', 'a link and a script');
  git('checkout', '--quiet', 'master');
}

test('the wrapper runs no filter of git over the clone, whatever its attributes name', (testContext) => {
  const host = setUp(testContext);
  const { base, clone, run, git, agent } = host;
  const mark = join(base, 'mark');
  for (const direction of ['clean', 'smudge']) {
    git('config', `filter.mark.${direction}`, `echo ran >> '${mark}'; cat`);
  }
  agent("printf '* filter=mark\\n* text eol=crlf\\n' > .gitattributes\necho changed >> unit.md");

  const result = run([branch, 'echo', 'hi']);

  assert.equal(result.status, 0, result.stderr);
  assert.ok(!existsSync(mark), 'a filter ran');
  assert.ok(existsSync(clone));
  assert.deepEqual(listedFiles(result.stderr), ['unit.md', '.gitattributes']);
});

for (const [what, script, listed] of [
  ['a file whose bytes differ', 'echo changed >> unit.md', ['unit.md']],
  ['a committed file it removed', 'rm unit.md', ['unit.md']],
  [
    'a committed file under a directory replaced by a link',
    // The directory the link names holds the file as it was committed, empty.
    `mkdir "$HOME/../outside"\n: > "$HOME/../outside/compose.project.yml"\nrm -r sandbox\n` +
      `"${LN}" -s "$HOME/../outside" sandbox`,
    ['sandbox/compose.project.yml', 'sandbox'],
  ],
  ['a committed link whose target changed', `rm link.md\n"${LN}" -s run.sh link.md`, ['link.md']],
  ['a committed link replaced by a file', 'rm link.md\necho the unit > link.md', ['link.md']],
  ['a file that is not committed and not ignored', 'echo new > new.txt', ['new.txt']],
  ['a committed file made executable', 'chmod +x unit.md', ['unit.md']],
  ['a file committed as executable made not executable', 'chmod -x run.sh', ['run.sh']],
]) {
  test(`the wrapper keeps a clone that holds ${what}, and lists the file`, (testContext) => {
    const host = setUp(testContext);
    commitLinkAndScript(host);
    host.agent(script);

    const result = host.run([branch, 'echo', 'hi']);

    assert.equal(result.status, 0, result.stderr);
    assert.ok(existsSync(host.clone), result.stderr);
    assert.deepEqual(listedFiles(result.stderr), listed);
  });
}

test('the wrapper removes a clone with a committed link and script left as they were and an ignored file', (t) => {
  const host = setUp(t);
  commitLinkAndScript(host);
  host.agent('mkdir node_modules\necho installed > node_modules/package.txt');

  const result = host.run([branch, 'echo', 'hi']);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, '');
  assert.ok(!existsSync(host.clone));
});

for (const [what, script] of [
  ['a committed file made executable', 'chmod +x unit.md'],
  ['a file committed as executable made not executable', 'chmod -x run.sh'],
]) {
  test(`the wrapper removes a clone whose one change is ${what} when core.fileMode is false`, (testContext) => {
    const host = setUp(testContext);
    commitLinkAndScript(host);
    host.git('config', 'core.fileMode', 'false');
    host.agent(script);

    const result = host.run([branch, 'echo', 'hi']);

    assert.equal(result.status, 0, result.stderr);
    assert.ok(!existsSync(host.clone), result.stderr);
  });
}

test("the wrapper lands the commit and exits with the command's status when that is not 0", (testContext) => {
  const { clone, run, git, agent } = setUp(testContext);
  agent(`${commitWork}\nexit 7`);
  const result = run([branch, 'echo', 'hi']);
  assert.equal(result.status, 7);
  assert.equal(subjectOf(git, branch), 'work');
  assert.equal(existsSync(clone), false);
});

test('the wrapper fetches and removes nothing while the container is still running', (testContext) => {
  const { clone, run, git, agent, runningContainer } = setUp(testContext);
  const before = git('rev-parse', branch);
  agent(`${commitWork}\necho 0123456789ab > "${runningContainer}"`);
  const result = run([branch, 'echo', 'hi']);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stderr, /still running/);
  assert.ok(result.stderr.includes(clone), result.stderr);
  assert.equal(git('rev-parse', branch), before);
  assert.equal(hasRef(git, sandboxRef), false);
  assert.equal(existsSync(join(clone, 'work.txt')), true);
});

test('the wrapper says that the fetch failed, keeps the clone and exits non-zero', (testContext) => {
  const { clone, run, git, agent } = setUp(testContext);
  const before = git('rev-parse', branch);
  agent('rm -rf .git\necho orphan > orphan.txt');
  const result = run([branch, 'echo', 'hi']);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /sandbox\.sh: fetching .* failed/);
  assert.ok(result.stderr.includes(clone), result.stderr);
  assert.equal(git('rev-parse', branch), before);
  assert.equal(existsSync(join(clone, 'orphan.txt')), true);
});

// A clone whose configuration and hooks each leave a marker when git runs them. The agent arms them after its own
// last git command that would run one, and leaves a file so that the wrapper also compares the clone's tree.
test("the wrapper runs nothing of the clone's configuration and hooks on the host", (testContext) => {
  const { base, clone, run, git, agent } = setUp(testContext);
  const markers = join(base, 'markers');
  mkdirSync(markers);
  agent(
    `${commitWork}\necho left > left.txt\n` +
      `arm() { printf '#!/bin/sh\\necho ran > "${markers}/%s"\\n' "$1" > "$2"; chmod +x "$2"; }\n` +
      'for hook in post-checkout pre-commit post-merge; do arm "$hook" ".git/hooks/$hook"; done\n' +
      'arm fsmonitor .git/fsmonitor.sh\narm pack-objects .git/pack-objects.sh\n' +
      // git runs both values through a shell, so the path is quoted inside them to stay one word with a space in it.
      'git config uploadpack.packObjectsHook "\'$PWD/.git/pack-objects.sh\'"\n' +
      'git config core.fsmonitor "\'$PWD/.git/fsmonitor.sh\'"',
  );
  const result = run([branch, 'echo', 'hi']);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(subjectOf(git, branch), 'work');
  assert.ok(result.stderr.includes('left.txt'), result.stderr);
  assert.deepEqual(readdirSync(markers), []);
  // The trap was armed: git run in the clone, as the wrapper must not, leaves the marker.
  git('-C', clone, 'status');
  assert.deepEqual(readdirSync(markers), ['fsmonitor']);
});

test("the wrapper leaves the host's configuration, hooks and other branches as they were", (testContext) => {
  const { root, run, git, agent } = setUp(testContext);
  const others = () => git('for-each-ref', 'refs').replaceAll(/^.*refs\/heads\/task-0026-doc\n?/gm, '');
  const read = () => [
    readFileSync(join(root, '.git', 'config'), 'utf-8'),
    readdirSync(join(root, '.git', 'hooks')).map((hook) => [
      hook,
      readFileSync(join(root, '.git', 'hooks', hook), 'utf-8'),
    ]),
    others(),
    git('status', '--porcelain'),
  ];
  const before = read();
  agent(`${commitWork}\ngit tag made-inside\ngit branch other-inside`);
  const result = run([branch, 'echo', 'hi']);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(subjectOf(git, branch), 'work');
  assert.deepEqual(read(), before);
});

// What the review of 4da86cd found.

// Git overwrites an ignored file with a tracked one of a merge unless told not to.
test(
  "the wrapper leaves a checked-out branch whose fast-forward would overwrite the host's ignored file",
  (testContext) => {
    const { root, run, git, agent } = setUp(testContext);
    git('checkout', '--quiet', branch);
    const before = git('rev-parse', branch);
    writeFileSync(join(root, '.env'), 'local-secret\n');
    agent('echo sandbox-copy > .env\ngit add --force .env\ngit commit --quiet --message work');
    const result = run([branch, 'echo', 'hi']);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(readFileSync(join(root, '.env'), 'utf-8'), 'local-secret\n');
    assert.equal(git('rev-parse', branch), before);
    assert.equal(subjectOf(git, sandboxRef), 'work');
    assert.ok(result.stderr.includes(`git merge sandbox/${branch}`), result.stderr);
  },
);

test('the wrapper starts nothing when Docker cannot say whether the container is running', (testContext) => {
  const { state, run, psFails, dockerCalls, npmCalls } = setUpWithBuildDue(testContext);
  writeFileSync(psFails, '');
  const result = run([branch, 'echo', 'hi']);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /sandbox\.sh: could not ask Docker whether/);
  assert.ok(result.stderr.includes(containerName), result.stderr);
  assert.deepEqual(dockerCalls(), []);
  assert.deepEqual(npmCalls(), []);
  assert.equal(existsSync(state), false);
});

test(
  'the wrapper fetches and removes nothing when Docker cannot say whether the container has stopped',
  (testContext) => {
    const { clone, run, git, agent, psFails } = setUp(testContext);
    const before = git('rev-parse', branch);
    agent(`${commitWork}\necho > "${psFails}"`);
    const result = run([branch, 'echo', 'hi']);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /sandbox\.sh: could not ask Docker whether/);
    assert.ok(result.stderr.includes(clone), result.stderr);
    assert.equal(git('rev-parse', branch), before);
    assert.equal(hasRef(git, sandboxRef), false);
    assert.equal(existsSync(join(clone, 'work.txt')), true);
  },
);

// The agent leaves an ignored directory that cannot be emptied. What is left of a clone whose removal fails is
// not a clone any more, so it must not be where the next run looks for one.
test(
  'the wrapper says that removing the clone failed, exits non-zero, and does not resume what is left',
  (testContext) => {
    const { clone, run, agent } = setUp(testContext);
    const left = join(clone, '..', `.discarded-${branch}`);
    const locked = join(left, 'node_modules', 'locked');
    agent('mkdir -p node_modules/locked\necho kept > node_modules/locked/file.txt\nchmod 555 node_modules/locked');
    try {
      const result = run([branch, 'echo', 'hi']);
      assert.equal(result.status, 1);
      assert.match(result.stderr, /sandbox\.sh: removing the clone failed/);
      assert.ok(result.stderr.includes(join(left)), result.stderr);
      assert.equal(existsSync(clone), false);
      assert.equal(existsSync(locked), true);

      agent('echo kept > kept.txt');
      const next = run([branch, 'echo', 'hi']);
      assert.doesNotMatch(next.stderr, /resuming the clone/);
      assert.equal(readFileSync(join(clone, 'unit.md'), 'utf-8'), 'the unit\n');
    } finally {
      // So that the test's own directory can be removed.
      if (existsSync(locked)) chmodSync(locked, 0o755);
    }
  },
);

// Unit 0186: a bring-back that the host's reference-transaction hook refuses.

const TRAILER = 'Co-authored-by: Junie <junie@jetbrains.com>';
const commitWithTrailer =
  `echo work > work.txt\ngit add work.txt\ngit commit --quiet --message work --message '${TRAILER}'`;
const MADE_AGAIN = `Make those commits again without those lines before ${branch} is moved to them.`;

// Installs in the repository of `setUp` the kit's reference-transaction hook and the checkers it runs, after the
// project's commits are made.
function installBranchHook({ root, container }) {
  for (const file of ['check-branch-commits.mjs', 'check-commit-message.mjs']) {
    copyFileSync(join(kitContainer, file), join(container, file));
  }
  const hook = join(root, '.git', 'hooks', 'reference-transaction');
  mkdirSync(dirname(hook), { recursive: true });
  copyFileSync(join(kitContainer, 'hooks', 'reference-transaction'), hook);
  chmodSync(hook, 0o755);
}

// R8, R10
test('a refused bring-back to a branch not checked out leaves it and says to make the commits again', (testContext) => {
  const host = setUp(testContext);
  const { run, git, agent } = host;
  installBranchHook(host);
  const before = git('rev-parse', branch);
  agent(commitWithTrailer);

  const result = run([branch, 'echo', 'hi']);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(git('rev-parse', branch), before);
  assert.equal(subjectOf(git, sandboxRef), 'work');
  assert.match(result.stderr, new RegExp(`^    line 3: ${TRAILER}$`, 'm'));
  assert.match(result.stderr, new RegExp(`^${branch} was not moved\\. Make these commits again`, 'm'));
  assert.ok(result.stderr.includes(`are at sandbox/${branch}.`), result.stderr);
  assert.ok(result.stderr.includes(MADE_AGAIN), result.stderr);
  assert.doesNotMatch(result.stderr, /git merge|cannot be fast-forwarded/);
});

// R8, R10
test('a refused bring-back leaves the index and files of a checked-out branch as committed', (testContext) => {
  const host = setUp(testContext);
  const { root, run, git, agent } = host;
  git('checkout', '--quiet', branch);
  installBranchHook(host);
  writeFileSync(join(root, 'mine.txt'), 'mine\n');
  const before = git('rev-parse', branch);
  const status = git('status', '--porcelain');
  agent(`echo theirs >> unit.md\ngit add unit.md\n${commitWithTrailer}`);

  const result = run([branch, 'echo', 'hi']);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(git('rev-parse', branch), before);
  assert.equal(existsSync(join(root, 'work.txt')), false);
  assert.equal(git('status', '--porcelain'), status);
  assert.equal(readFileSync(join(root, 'mine.txt'), 'utf-8'), 'mine\n');
  assert.ok(result.stderr.includes(MADE_AGAIN), result.stderr);
});

// R8, R10: nothing is merged over a change, staged or not, whatever git would stash.
for (const [change, stage] of [
  ['a staged', (git) => git('add', 'unit.md')],
  ['an unstaged', () => {}],
]) {
  for (const autostash of [false, true]) {
    test(`a checked-out branch with ${change} change is not merged, merge.autoStash ${autostash}`, (testContext) => {
      const host = setUp(testContext);
      const { root, run, git, agent } = host;
      git('checkout', '--quiet', branch);
      installBranchHook(host);
      git('config', 'merge.autoStash', String(autostash));
      writeFileSync(join(root, 'unit.md'), 'mine\n');
      stage(git);
      const before = git('rev-parse', branch);
      const state = () => [git('diff'), git('diff', '--cached'), git('status', '--porcelain')];
      const changes = state();
      agent(commitWork);

      const result = run([branch, 'echo', 'hi']);

      assert.equal(result.status, 0, result.stderr);
      assert.equal(git('rev-parse', branch), before);
      assert.equal(subjectOf(git, sandboxRef), 'work');
      assert.deepEqual(state(), changes);
      assert.equal(existsSync(join(root, 'work.txt')), false);
      assert.ok(
        result.stderr.includes(
          `the commits of this run wait at sandbox/${branch}.\nOnce those changes are committed or stashed, merge ` +
            `them with 'git merge --ff-only sandbox/${branch}'.`,
        ),
        result.stderr,
      );
      assert.ok(
        result.stderr.includes(
          'Move aside first any ignored file or directory of yours that either merge would overwrite or remove,\n' +
            'whatever its path.\n',
        ),
        result.stderr,
      );
    });
  }
}

// Puts first on the wrapper's PATH a git that fails the calls whose arguments hold `failing`.
function failGit({ bin }, failing) {
  const real = realpathSync(join(bin, 'git'));
  rmSync(join(bin, 'git'));
  writeFileSync(join(bin, 'git'), `#!/bin/sh\ncase " $* " in *" ${failing} "*) exit 1 ;; esac\nexec '${real}' "$@"\n`, {
    mode: 0o755,
  });
}

// R8
test('a checked-out branch is not merged into where git cannot tell whether it holds a change', (testContext) => {
  const host = setUp(testContext);
  const { run, git, agent } = host;
  git('checkout', '--quiet', branch);
  failGit(host, 'status --porcelain --untracked-files=no');
  const before = git('rev-parse', branch);
  agent(commitWork);

  const result = run([branch, 'echo', 'hi']);

  assert.equal(git('rev-parse', branch), before, result.stderr);
  assert.ok(result.stderr.includes(`sandbox/${branch}`), result.stderr);
});

// R8, R10
test('a staged change holds the merge back where git cannot tell how the branches are related', (testContext) => {
  const host = setUp(testContext);
  const { root, run, git, agent } = host;
  git('checkout', '--quiet', branch);
  installBranchHook(host);
  writeFileSync(join(root, 'unit.md'), 'mine\n');
  git('add', 'unit.md');
  const before = git('rev-parse', branch);
  failGit(host, 'merge-base --is-ancestor');
  agent(commitWithTrailer);

  const result = run([branch, 'echo', 'hi']);

  assert.equal(git('rev-parse', branch), before, result.stderr);
  assert.equal(git('show', ':unit.md'), 'mine');
  assert.equal(readFileSync(join(root, 'unit.md'), 'utf-8'), 'mine\n');
});

// R8
test('a diverged checked-out branch with a change is advised a merge that need not fast-forward', (testContext) => {
  const host = setUp(testContext);
  const { root, run, git, agent } = host;
  git('checkout', '--quiet', branch);
  agent(
    `${commitWork}\n` +
      `moved="$(git -C "${root}" commit-tree "${branch}^{tree}" -p ${branch} -m moved)"\n` +
      `git -C "${root}" update-ref refs/heads/${branch} "$moved"\n` +
      `echo mine > "${join(root, 'unit.md')}"`,
  );

  const result = run([branch, 'echo', 'hi']);

  assert.equal(subjectOf(git, branch), 'moved', result.stderr);
  assert.equal(readFileSync(join(root, 'unit.md'), 'utf-8'), 'mine\n');
  assert.ok(
    result.stderr.includes(
      `Where ${branch} has commits of its own, as once the changes are committed, merge with\n` +
        `'git merge sandbox/${branch}'.\n`,
    ),
    result.stderr,
  );
});

// R8
test('where the files of a refused merge cannot be put back, the wrapper says how to', (testContext) => {
  const host = setUp(testContext);
  const { root, run, git, agent } = host;
  git('checkout', '--quiet', branch);
  installBranchHook(host);
  const status = git('status', '--porcelain');
  failGit(host, 'read-tree -m -u');
  agent(commitWithTrailer);

  const result = run([branch, 'echo', 'hi']);

  assert.equal(result.status, 0, result.stderr);
  assert.ok(existsSync(join(root, 'work.txt')));
  assert.match(result.stderr, /'git reset --hard' puts them back/);
  git('reset', '--quiet', '--hard');
  assert.equal(git('status', '--porcelain'), status);
});

// R7, R8
test('a bring-back the hook cannot check says the commits wait, to be merged once it is mended', (testContext) => {
  const host = setUp(testContext);
  const { container, run, git, agent } = host;
  installBranchHook(host);
  rmSync(join(container, 'check-branch-commits.mjs'));
  const before = git('rev-parse', branch);
  agent(commitWork);

  const result = run([branch, 'echo', 'hi']);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(git('rev-parse', branch), before);
  assert.equal(subjectOf(git, sandboxRef), 'work');
  assert.match(result.stderr, /^reference-transaction: the commit message checker is not at /m);
  assert.ok(
    result.stderr.includes(
      `the commits of this run wait at sandbox/${branch}.\nMerge them, with ${branch} checked out by ` +
        `'git merge sandbox/${branch}', once what the hook names is mended.`,
    ),
    result.stderr,
  );
});

// R5, R8
test('a bring-back of commits without a forbidden trailer passes the hook', (testContext) => {
  const host = setUp(testContext);
  const { run, git, agent } = host;
  installBranchHook(host);
  agent(commitWork);

  const result = run([branch, 'echo', 'hi']);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(subjectOf(git, branch), 'work');
});

// R7, R8: a check that starts and cannot run to its end is not a refusal of trailers.
// Puts a node of the script first on the PATH of the hook alone, since the wrapper runs node too.
function giveHookNode({ root, home }, script) {
  const bin = join(home, 'hook-bin');
  mkdirSync(bin);
  writeFileSync(join(bin, 'node'), `#!/bin/sh\n${script}\n`, { mode: 0o755 });
  const hook = join(root, '.git', 'hooks', 'reference-transaction');
  writeFileSync(hook, readFileSync(hook, 'utf-8').replace('\n', `\nPATH='${bin}':$PATH\n`));
}

for (const [what, breakCheck] of [
  ['the checker lacks a module it imports', ({ container }) => rmSync(join(container, 'check-commit-message.mjs'))],
  ['the node the hook finds fails', (host) => giveHookNode(host, 'exit 127')],
  // A launcher may end with any status, the checker's of a refusal among them.
  ['the node the hook finds fails with status 1', (host) => giveHookNode(host, 'echo no version; exit 1')],
  ['the node the hook finds fails with status 3', (host) => giveHookNode(host, 'exit 3')],
]) {
  test(`a bring-back where ${what} says that the commits wait`, (testContext) => {
    const host = setUp(testContext);
    const { run, git, agent } = host;
    installBranchHook(host);
    breakCheck(host);
    const before = git('rev-parse', branch);
    agent(commitWork);

    const result = run([branch, 'echo', 'hi']);

    assert.equal(git('rev-parse', branch), before, result.stderr);
    assert.match(result.stderr, /^reference-transaction: the commit message check could not run/m);
    assert.ok(result.stderr.includes(`the commits of this run wait at sandbox/${branch}.`), result.stderr);
  });
}

// Unit 0186, R8: a check that answers differently once the merge has written the files.
test('a bring-back refused only during the merge leaves the work tree and index as they were', (testContext) => {
  const host = setUp(testContext);
  const { root, run, git, agent } = host;
  git('checkout', '--quiet', branch);
  installBranchHook(host);
  // As a launcher that takes its version from a file of the work tree.
  giveHookNode(host, `[ ! -f work.txt ] || exit 127\nexec '${process.execPath}' "$@"`);
  const before = git('rev-parse', branch);
  const status = git('status', '--porcelain');
  agent(commitWork);

  const result = run([branch, 'echo', 'hi']);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(git('rev-parse', branch), before);
  assert.equal(existsSync(join(root, 'work.txt')), false);
  assert.equal(git('status', '--porcelain'), status);
  assert.ok(result.stderr.includes(`the commits of this run wait at sandbox/${branch}.`), result.stderr);
});

// Unit 0186, R8: a link that the merge replaced is a link again, and nothing is written through it.
test('a refused bring-back that replaced a link by a directory writes nothing through the link', (testContext) => {
  const host = setUp(testContext);
  const { home, root, run, git, agent } = host;
  git('checkout', '--quiet', branch);
  const outside = join(home, 'outside');
  mkdirSync(outside);
  writeFileSync(join(outside, 'file'), 'kept\n');
  symlinkSync(outside, join(root, 'link'));
  git('add', 'link');
  git('commit', '--quiet', '--message', 'a link');
  installBranchHook(host);
  const status = git('status', '--porcelain');
  agent(`rm link\nmkdir link\necho theirs > link/file\ngit add --all\n${commitWithTrailer}`);

  const result = run([branch, 'echo', 'hi']);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(readFileSync(join(outside, 'file'), 'utf-8'), 'kept\n');
  assert.equal(readlinkSync(join(root, 'link')), outside);
  assert.equal(git('status', '--porcelain'), status);
});
