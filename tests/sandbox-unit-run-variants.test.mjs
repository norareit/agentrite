// `--variant`, and a variant's home.
import assert from 'node:assert/strict';
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  realpathSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { test } from 'node:test';
import { kitSettingsText } from './installed-kit.mjs';
import {
  assertFormsListed,
  claudeToken,
  hostVersions,
  imageLabelsText,
  variantDirectory,
  variantHomeCall,
  writeClaudeToken,
} from './wrapper-fixture.mjs';
import {
  kitPath,
  PROJECT_HARNESSES,
  logDirectories,
  branch,
  containerName,
  setUp,
  setUpWithBuildDue,
  commitUnit,
  draftSays,
  implementedSays,
  commitWork,
  subjectOf,
  connectCall,
  markRunning,
  assertNothingRan,
  variantBranch,
  variantRun,
} from './unit-run-project.mjs';

const variantContainer = `project-sandbox-${variantBranch}`;
const nameForm = 'one or more words of the lowercase letters a to z and the digits 0 to 9,';

// A refusal of the option: status 2, nothing called, nothing made, and no branch cut.
function assertVariantRefused(host, result, refs) {
  assert.equal(result.status, 2, result.stderr);
  assertFormsListed(result.stderr);
  assert.deepEqual(host.dockerCalls(), []);
  assert.deepEqual(host.npmCalls(), []);
  assert.equal(existsSync(host.state), false);
  assert.equal(host.git('for-each-ref'), refs);
}

for (const name of ['Opus', 'opus--x', '-opus', 'opus-', 'op_us', 'opus.1', '']) {
  for (const [form, args] of [
    ['--variant NAME before the unit', ['--variant', name, '0026', 'echo', 'hi']],
    ['--variant=NAME after the unit', ['0026', `--variant=${name}`, 'echo', 'hi']],
  ]) {
    test(`a variant named '${name}' is refused with ${form}, naming the name and the form`, (testContext) => {
      const host = setUpWithBuildDue(testContext);
      const refs = host.git('for-each-ref');
      const result = host.run(args);
      assertVariantRefused(host, result, refs);
      assert.ok(result.stderr.includes(`sandbox.sh: '${name}' is not a name a variant can have.\n`), result.stderr);
      assert.ok(result.stderr.includes(nameForm), result.stderr);
    });
  }
}

for (const option of ['--in-place', '--workdir']) {
  test(`--variant is refused together with ${option}, which has no unit`, (testContext) => {
    const host = setUpWithBuildDue(testContext);
    const refs = host.git('for-each-ref');
    const args = option === '--workdir' ? [option, host.base] : [option];
    const result = host.run(['--variant', 'opus', ...args, 'echo', 'hi']);
    assertVariantRefused(host, result, refs);
    assert.ok(result.stderr.includes(`--variant cannot be given together with ${option}.`), result.stderr);
    assert.ok(result.stderr.includes(`${option} has no unit.`), result.stderr);
  });
}

for (const [what, args] of [
  ['before and after the unit', ['--variant', 'opus', '0026', '--variant', 'gpt', 'echo', 'hi']],
  ['before the unit twice', ['--variant', 'opus', '--variant=gpt', '0026', 'echo', 'hi']],
  ['after the unit twice', ['0026', '--variant', 'opus', '--variant', 'gpt', 'echo', 'hi']],
  ['after the unit in the other form twice', ['0026', '--variant=opus', '--variant=gpt', 'echo', 'hi']],
]) {
  test(`--variant given ${what} is refused`, (testContext) => {
    const host = setUpWithBuildDue(testContext);
    const refs = host.git('for-each-ref');
    const result = host.run(args);
    assertVariantRefused(host, result, refs);
    assert.ok(result.stderr.includes('sandbox.sh: --variant is given more than once.\n'), result.stderr);
  });
}

for (const args of [['--variant'], ['0026', '--variant']]) {
  test(`--variant with no name is refused, given as ${args.join(' ')}`, (testContext) => {
    const host = setUpWithBuildDue(testContext);
    const refs = host.git('for-each-ref');
    const result = host.run(args);
    assertVariantRefused(host, result, refs);
    assert.ok(result.stderr.includes('sandbox.sh: --variant needs a name\n'), result.stderr);
  });
}

for (const args of [
  [branch, '--variant', 'opus', 'echo', 'hi'],
  ['0026', '--variant=opus', 'echo', 'hi'],
  ['--variant', 'opus', '0026', 'echo', 'hi'],
]) {
  test(`${args.slice(0, -2).join(' ')} cuts ${variantBranch} and runs it, in a container of its own`, (testContext) => {
    const host = setUp(testContext);
    const { state, run, git, dockerCalls } = host;
    const refs = git('for-each-ref');
    const checkedOut = git('symbolic-ref', 'HEAD');
    const commit = git('rev-parse', branch);
    const result = run(args);
    assert.equal(result.status, 0, result.stderr);
    const short = git('rev-parse', '--short', branch);
    assert.ok(result.stderr.includes(`sandbox.sh: cut ${variantBranch} from ${branch} at ${short}.\n`), result.stderr);
    assert.equal(git('rev-parse', `refs/heads/${variantBranch}`), commit);
    assert.equal(git('symbolic-ref', 'HEAD'), checkedOut);
    const cutRef = `${commit} commit\trefs/heads/${variantBranch}`;
    assert.deepEqual(
      git('for-each-ref')
        .split('\n')
        .filter((ref) => ref !== cutRef),
      refs.split('\n'),
    );
    const clone = join(state, 'agentrite', 'project-sandbox', variantBranch);
    assert.deepEqual(dockerCalls(), variantRun(host, variantBranch, clone));
  });
}

test('a run without --variant makes the calls it made before, and cuts no variant', (testContext) => {
  const { clone, run, git, dockerCalls, unitRun } = setUp(testContext);
  const result = run([branch, 'echo', '--variant', 'opus']);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(dockerCalls(), unitRun(clone).map((call) => call.replace(/echo hi$/, 'echo --variant opus')));
  assert.equal(git('for-each-ref', `refs/heads/${variantBranch}`), '');
});

test(
  'a variant whose branch exists is run as it is, apart from the unit that moved on, and cuts nothing',
  (testContext) => {
    const host = setUp(testContext);
    const { state, run, git } = host;
    git('branch', variantBranch, 'master');
    const variantCommit = git('rev-parse', variantBranch);
    git('checkout', '--quiet', branch);
    writeFileSync(join(host.root, 'later.md'), 'later\n');
    git('add', 'later.md');
    git('commit', '--quiet', '--message', 'the unit moves on');
    git('checkout', '--quiet', 'master');
    host.agent('git rev-parse HEAD > ../commit-seen');
    const refs = git('for-each-ref');

    const result = run([branch, '--variant', 'opus', 'echo', 'hi']);

    assert.equal(result.status, 0, result.stderr);
    assert.doesNotMatch(result.stderr, /cut /);
    assert.equal(git('for-each-ref'), refs);
    assert.equal(
      readFileSync(join(state, 'agentrite', 'project-sandbox', 'commit-seen'), 'utf-8').trim(),
      variantCommit,
    );
  },
);

test('--variant for a unit with no branch cuts the unit and then the variant, and runs the variant', (testContext) => {
  const host = setUp(testContext);
  const { state, run, git } = host;
  commitUnit(host, 'kind: feature');
  const cut = 'feature-0031-cut-me';
  const result = run(['0031', '--variant', 'opus', 'echo', 'hi']);
  assert.equal(result.status, 0, result.stderr);
  const unitCut = result.stderr.indexOf(`sandbox.sh: cut ${cut} from master at `);
  const variantCut = result.stderr.indexOf(`sandbox.sh: cut ${cut}--opus from ${cut} at `);
  assert.ok(unitCut >= 0 && variantCut > unitCut, result.stderr);
  assert.equal(git('rev-parse', `refs/heads/${cut}--opus`), git('rev-parse', 'master'));
  assert.deepEqual(
    host.dockerCalls(),
    variantRun(host, `${cut}--opus`, join(state, 'agentrite', 'project-sandbox', `${cut}--opus`)),
  );
});

for (const [status, says] of [
  ['draft', draftSays],
  ['implemented', implementedSays],
]) {
  test(`--variant for a unit that is ${status} on master cuts neither the unit nor the variant`, (testContext) => {
    const host = setUpWithBuildDue(testContext);
    const { run, git, dockerCalls, npmCalls } = host;
    commitUnit(host, `kind: feature\nstatus: ${status}\ntimestamp: 2026-10-05T13:45:27Z`);
    const refs = git('for-each-ref');

    const result = run(['0031', '--variant', 'opus', 'echo', 'hi']);

    assert.equal(result.status, 1, result.stderr);
    assert.match(result.stderr, says[0]);
    assert.equal(git('for-each-ref'), refs);
    assert.deepEqual(dockerCalls(), []);
    assert.deepEqual(npmCalls(), []);
  });
}

test('a unit approved on master after a refused cut gets its branch cut with the approval on it', (testContext) => {
  const host = setUp(testContext);
  const { state, run, git } = host;
  commitUnit(host, 'kind: feature\nstatus: draft\ntimestamp: 2026-10-05T13:45:27Z');
  const refs = git('for-each-ref');
  const refused = run(['0031', 'echo', 'hi']);
  assert.equal(refused.status, 1, refused.stderr);
  assert.equal(git('for-each-ref'), refs);
  const approval = commitUnit(host, 'kind: feature\nstatus: approved\ntimestamp: 2026-10-05T13:45:27Z');
  host.agent('git show HEAD:changes/0031-cut-me/record.md > ../record-seen');

  const result = run(['0031', 'echo', 'hi']);

  assert.equal(result.status, 0, result.stderr);
  const cutLine = `sandbox.sh: cut feature-0031-cut-me from master at ${approval}, for changes/0031-cut-me.\n`;
  assert.ok(result.stderr.includes(cutLine), result.stderr);
  assert.equal(git('rev-parse', 'refs/heads/feature-0031-cut-me'), git('rev-parse', 'refs/heads/master'));
  const seen = readFileSync(join(state, 'agentrite', 'project-sandbox', 'record-seen'), 'utf-8');
  assert.match(seen, /^status: approved$/m);
});

test('a branch cut before the approval is run as it is, and is not moved to the approval', (testContext) => {
  const host = setUp(testContext);
  const { state, run, git } = host;
  commitUnit(host, 'kind: feature\nstatus: draft\ntimestamp: 2026-10-05T13:45:27Z');
  git('branch', 'feature-0031-cut-me', 'master');
  commitUnit(host, 'kind: feature\nstatus: approved\ntimestamp: 2026-10-05T13:45:27Z');
  const refs = git('for-each-ref');
  host.agent('git show HEAD:changes/0031-cut-me/record.md > ../record-seen');

  const result = run(['0031', 'echo', 'hi']);

  assert.equal(result.status, 0, result.stderr);
  assert.doesNotMatch(result.stderr, /cut /);
  assert.equal(git('for-each-ref'), refs);
  const seen = readFileSync(join(state, 'agentrite', 'project-sandbox', 'record-seen'), 'utf-8');
  assert.match(seen, /^status: draft$/m);
});

test('a build that fails after a variant was cut leaves both branches cut', (testContext) => {
  const host = setUp(testContext, { imageExists: false });
  commitUnit(host, 'kind: feature');
  writeFileSync(host.buildFails, '');
  const result = host.run(['0031', '--variant', 'opus', 'echo', 'hi']);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /^sandbox\.sh: cut feature-0031-cut-me--opus from feature-0031-cut-me at /m);
  assert.equal(host.git('rev-parse', 'refs/heads/feature-0031-cut-me'), host.git('rev-parse', 'master'));
  assert.equal(host.git('rev-parse', 'refs/heads/feature-0031-cut-me--opus'), host.git('rev-parse', 'master'));
  assert.equal(host.dockerCalls().filter((call) => / run /.test(call)).length, 0);
});

test('a number names the unit, whatever variants the unit has', (testContext) => {
  const host = setUp(testContext);
  host.git('branch', variantBranch, branch);
  host.git('branch', `${branch}--gpt-6-1`, branch);
  const result = host.run(['0026', 'echo', 'hi']);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(host.dockerCalls(), host.unitRun(host.clone));
});

test('a number that only a variant branch holds names no branch', (testContext) => {
  const host = setUpWithBuildDue(testContext);
  host.git('branch', 'task-0099-x--opus', 'master');
  const refs = host.git('for-each-ref');
  const result = host.run(['0099', 'echo', 'hi']);
  assert.equal(result.status, 1, result.stderr);
  assert.ok(result.stderr.includes("sandbox.sh: '0099' names no local branch"), result.stderr);
  assert.equal(host.git('for-each-ref'), refs);
  assert.deepEqual(host.dockerCalls(), []);
});

test('a variant branch given by its full name is run as it is, and cuts nothing', (testContext) => {
  const host = setUp(testContext);
  host.git('branch', variantBranch, branch);
  const refs = host.git('for-each-ref');
  const result = host.run([variantBranch, 'echo', 'hi']);
  assert.equal(result.status, 0, result.stderr);
  assert.doesNotMatch(result.stderr, /cut /);
  assert.equal(host.git('for-each-ref'), refs);
  assert.deepEqual(
    host.dockerCalls(),
    variantRun(host, variantBranch, join(host.state, 'agentrite', 'project-sandbox', variantBranch)),
  );
});

test("--variant with a unit given by a variant's branch is refused, naming the branch", (testContext) => {
  const host = setUpWithBuildDue(testContext);
  host.git('branch', variantBranch, branch);
  const refs = host.git('for-each-ref');
  const result = host.run([variantBranch, '--variant', 'gpt', 'echo', 'hi']);
  assertVariantRefused(host, result, refs);
  assert.ok(result.stderr.includes(`${variantBranch} is the branch of a variant`), result.stderr);
});

const variantConnectCall = (command) => connectCall(command).replace(containerName, variantContainer);

for (const args of [
  ['--connect', '0026', '--variant', 'opus'],
  ['--connect', branch, '--variant=opus'],
  ['--connect', '--variant', 'opus', '0026'],
  ['--connect', variantBranch],
]) {
  test(`${args.join(' ')} runs the command in the container of the variant's run`, (testContext) => {
    const host = setUp(testContext);
    host.git('branch', variantBranch, branch);
    markRunning(host);
    const result = host.run([...args, 'echo', 'hi']);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, '');
    assert.deepEqual(host.dockerCalls(), [variantConnectCall('echo hi')]);
  });
}

test("--connect with a number connects to the unit's run alone, whatever variants there are", (testContext) => {
  const host = setUp(testContext);
  host.git('branch', variantBranch, branch);
  markRunning(host);
  const result = host.run(['--connect', '0026', 'echo', 'hi']);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(host.dockerCalls(), [connectCall('echo hi')]);
});

test(
  '--connect for a variant that has no branch is refused, cuts none, and names the command that starts one',
  (testContext) => {
    const host = setUpWithBuildDue(testContext);
    markRunning(host);
    const refs = host.git('for-each-ref');
    const result = host.run(['--connect', '0026', '--variant', 'nobranch', 'echo', 'hi']);
    assertNothingRan(host, result, 1);
    assert.ok(result.stderr.includes("'0026' has no variant 'nobranch'"), result.stderr);
    assert.ok(result.stderr.includes("Start one with 'sandbox.sh 0026 --variant nobranch'.\n"), result.stderr);
    assert.equal(host.git('for-each-ref'), refs);
  },
);

test('--connect for a variant is refused while its container is not running, and names the command', (testContext) => {
  const host = setUpWithBuildDue(testContext);
  host.git('branch', variantBranch, branch);
  const result = host.run(['--connect', '0026', '--variant', 'opus']);
  assertNothingRan(host, result, 1);
  assert.ok(
    result.stderr.includes(
      `sandbox.sh: no run is under way for '0026 --variant opus': the container ${variantContainer} is not running.\n`,
    ),
    result.stderr,
  );
  assert.ok(result.stderr.includes("Start one with 'sandbox.sh 0026 --variant opus'.\n"), result.stderr);
});

test('--connect with --variant and --in-place is refused', (testContext) => {
  const host = setUpWithBuildDue(testContext);
  const result = host.run(['--connect', '--in-place', '--variant', 'opus', '0026']);
  assertNothingRan(host, result, 2);
  assert.ok(result.stderr.includes('--connect cannot be given together with --in-place.'), result.stderr);
});

test('a second run of a variant whose container is running is refused, and names the variant', (testContext) => {
  const { state, run, git, runningContainer, dockerCalls, npmCalls } = setUpWithBuildDue(testContext);
  writeFileSync(runningContainer, '0123456789ab\n');
  const refs = git('for-each-ref');
  git('branch', variantBranch, branch);
  const withVariant = git('for-each-ref');
  const result = run(['0026', '--variant', 'opus', 'echo', 'hi']);
  assert.equal(result.status, 1);
  assert.ok(result.stderr.includes(variantContainer), result.stderr);
  assert.ok(result.stderr.includes(`'docker stop ${variantContainer}'`), result.stderr);
  assert.ok(result.stderr.includes("'sandbox.sh --connect 0026 --variant opus [COMMAND...]'"), result.stderr);
  assert.deepEqual(dockerCalls(), []);
  assert.deepEqual(npmCalls(), []);
  assert.equal(existsSync(state), false);
  assert.equal(git('for-each-ref'), withVariant);
  assert.notEqual(refs, withVariant);
});

test('the forms the wrapper lists when nothing to mount is given show --variant NAME', (testContext) => {
  const host = setUpWithBuildDue(testContext);
  const result = host.run([]);
  assert.equal(result.status, 2);
  assert.ok(result.stderr.includes('sandbox.sh UNIT [--variant NAME] [COMMAND...]'), result.stderr);
  assert.ok(result.stderr.includes('sandbox.sh --connect UNIT [--variant NAME] [COMMAND...]'), result.stderr);
});

// Unit 0181: a variant's home is a directory of its own in the log directory, which a script in a container copies
// what the project's runs share into, and its logins back out of.
const cloneOfVariant = (host) => join(host.state, 'agentrite', 'project-sandbox', variantBranch);

for (const [what, script, status] of [
  ['is still running', (host) => `echo 0123456789ab > "${host.runningContainer}"`, 0],
  ['may still be running, as Docker cannot say', (host) => `: > "${host.psFails}"`, 1],
]) {
  test(`no login is copied back from a variant whose container ${what}`, (testContext) => {
    const host = setUp(testContext);
    host.agent(script(host));

    const result = host.run([branch, '--variant', 'opus', 'echo', 'hi']);

    assert.equal(result.status, status, result.stderr);
    assert.deepEqual(host.dockerCalls(), variantRun(host, variantBranch, cloneOfVariant(host)).slice(0, -1));
  });
}

for (const command of ['copy-back', 'copy-in']) {
  test(`a variant is not started when the ${command} before its run fails, and no clone is made`, (testContext) => {
    const host = setUp(testContext);
    writeFileSync(host.variantHomeFails, command);

    const result = host.run([branch, '--variant', 'opus', 'echo', 'hi']);

    assert.equal(result.status, 1);
    assert.match(result.stderr, /variant-home\.mjs: a link is in the way/);
    assert.ok(result.stderr.includes(variantDirectory(host.logs, variantBranch)), result.stderr);
    const calls = variantRun(host, variantBranch, cloneOfVariant(host));
    assert.deepEqual(host.dockerCalls(), calls.slice(0, command === 'copy-back' ? 1 : 2));
    assert.equal(existsSync(cloneOfVariant(host)), false);
  });
}

for (const [commandStatus, status] of [
  [0, 1],
  [7, 7],
]) {
  test(
    `a failed copy of the logins after a variant's run of status ${commandStatus} exits ${status}, and still lands it`,
    (testContext) => {
      const host = setUp(testContext);
      host.agent(`${commitWork}\necho copy-back > "${host.variantHomeFails}"\nexit ${commandStatus}`);

      const result = host.run([branch, '--variant', 'opus', 'echo', 'hi']);

      assert.equal(result.status, status, result.stderr);
      assert.match(result.stderr, /sandbox\.sh: .*logins.*not copied back/);
      assert.equal(subjectOf(host.git, variantBranch), 'work');
      assert.equal(existsSync(cloneOfVariant(host)), false);
    },
  );
}

// A variant whose container outlived its `run` leaves a login that only the next start can copy back.
for (const args of [[branch, 'echo', 'hi'], ['--in-place', 'echo', 'hi']]) {
  test(`${args[0]} copies the variants' logins back before it runs, where the project has a variant`, (testContext) => {
    const host = setUp(testContext);
    mkdirSync(variantDirectory(host.logs, variantBranch), { recursive: true });
    writeFileSync(host.variantHomeFails, 'copy-back');

    const result = host.run(args);

    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stderr, /sandbox\.sh: the logins of the variants were not copied back/);
    const call =
      `AGENTRITE_CONTAINER=${kitPath} ` + variantHomeCall('copy-back', { logs: host.logs, names: PROJECT_HARNESSES });
    assert.equal(host.dockerCalls()[0], call);
    assert.ok(host.dockerCalls().some((made) => made.endsWith('sandbox echo hi')), result.stderr);
  });
}

// The script exits 0 after it passed a variant over, and names paths of its container.
for (const [run, args] of [
  ['a run of no variant', [branch, 'echo', 'hi']],
  ['a variant run', [branch, '--variant', 'opus', 'echo', 'hi']],
]) {
  test(`what the script says in ${run} comes with what its paths are on the host`, (testContext) => {
    const host = setUp(testContext);
    mkdirSync(variantDirectory(host.logs, variantBranch), { recursive: true });
    writeFileSync(host.variantHomeSays, 'copy-back');

    const result = host.run(args);

    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stderr, /variant-home\.mjs: the logins of the variant other were not copied back/);
    assert.ok(result.stderr.includes(`and /shared/logs is ${host.logs}.`), result.stderr);
  });
}

// Unit 0211, R1, R3: the token of Claude Code.
test('a unit run, a variant and a run in a kept clone are each given the token of Claude Code', (testContext) => {
  const host = setUp(testContext);
  writeClaudeToken(host.home);
  // A file that is not committed keeps the clone, so that the next run of the unit resumes it.
  // The agent ends with a failure when the value it is given is not the token of the file.
  host.agent(`echo kept > kept.txt\n[ "$CLAUDE_CODE_OAUTH_TOKEN" = '${claudeToken}' ]`);

  for (const args of [[branch], [branch, '--variant', 'opus'], [branch]]) {
    const before = host.dockerCalls().length;

    const result = host.run([...args, 'echo', 'hi']);

    assert.equal(result.status, 0, result.stderr);
    const runs = host.dockerCalls().slice(before).filter((call) => call.endsWith('sandbox echo hi'));
    assert.equal(runs.length, 1, result.stderr);
    assert.ok(runs[0].includes('--env CLAUDE_CODE_OAUTH_TOKEN '), runs[0]);
    assert.ok(existsSync(host.clone), 'the clone is kept');
  }
  assert.ok(host.dockerCalls().every((call) => !call.includes(claudeToken)));
});

test("a variant's directory holds its log directories and the record of its logins is kept", (testContext) => {
  const host = setUp(testContext);

  const result = host.run([branch, '--variant', 'opus', 'echo', 'hi']);

  assert.equal(result.status, 0, result.stderr);
  for (const directory of logDirectories) {
    assert.ok(statSync(join(variantDirectory(host.logs, variantBranch), directory)).isDirectory(), directory);
  }
  assert.ok(statSync(join(host.logs, 'variant-logins')).isDirectory());
});

for (const path of [
  'variants',
  `variants/${variantBranch}`,
  `variants/${variantBranch}/.claude`,
  `variants/${variantBranch}/.claude/projects`,
  'variant-logins',
]) {
  test(`a link at the log directory's ${path} refuses the start of a variant`, (testContext) => {
    const host = setUp(testContext);
    const target = join(host.base, 'target');
    mkdirSync(target);
    mkdirSync(dirname(join(host.logs, path)), { recursive: true });
    symlinkSync(target, join(host.logs, path));

    const result = host.run([branch, '--variant', 'opus', 'echo', 'hi']);

    assert.equal(result.status, 1);
    const named = join(realpathSync(dirname(join(host.logs, path))), basename(path));
    assert.ok(result.stderr.includes(named), result.stderr);
    assert.deepEqual(host.dockerCalls(), []);
    assert.deepEqual(readdirSync(target), []);
  });
}

// Docker makes a mount point that is missing below a mounted directory as root, on the host.
test("the file of the kit's that a variant mounts in its home has its mount point made", (testContext) => {
  const host = setUp(testContext);
  const settings = kitSettingsText({ defaultBranch: 'master', harnesses: ['copilot'], sandbox: true, bell: true });
  writeFileSync(join(host.root, 'agentrite.json'), settings);
  writeFileSync(host.imageLabels, imageLabelsText({ copilot: hostVersions.copilot }));

  const result = host.run([branch, '--variant', 'opus', 'echo', 'hi']);

  assert.equal(result.status, 0, result.stderr);
  const mountPoint = join(variantDirectory(host.logs, variantBranch), '.copilot', 'hooks', 'agentrite-bell.json');
  assert.ok(statSync(mountPoint).isFile());
  assert.equal(existsSync(join(host.logs, '.copilot', 'hooks')), false);
});
