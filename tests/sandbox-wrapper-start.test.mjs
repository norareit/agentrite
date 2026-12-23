// The project root, Compose run from it, what is mounted at `/work`, the options and the mode of the wrapper.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { assertFormsListed, hostVersions, imageLabelsText, kitVersion } from './wrapper-fixture.mjs';
import { kitPath, composeCalls, homeLogs, runCommand, setUp, runOnly } from './wrapper-project.mjs';

test('the wrapper refuses to run without a project root, naming the shim', (testContext) => {
  const { run, dockerCalls } = setUp(testContext, kitPath);
  const result = run();
  assert.equal(result.status, 1);
  assert.match(result.stderr, /first argument must be the project root/);
  assert.match(result.stderr, /sandbox\.sh shim/);
  assert.deepEqual(dockerCalls(), []);
});

test('the wrapper refuses a project root that is not a directory', (testContext) => {
  const { base, run, dockerCalls } = setUp(testContext, kitPath);
  const result = run(join(base, 'no-such-directory'), '--rebuild');
  assert.equal(result.status, 1);
  assert.match(result.stderr, /first argument must be the project root/);
  assert.deepEqual(dockerCalls(), []);
});

test('the wrapper refuses a kit outside the project root, which the build cannot reach', (testContext) => {
  const { root, run, dockerCalls } = setUp(testContext, 'elsewhere/container');
  const result = run(root);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /is not inside the project root/);
  assert.match(result.stderr, /image build cannot reach it/);
  assert.deepEqual(dockerCalls(), []);
});

test('the wrapper runs Compose from the project root with the kit located relative to it', (testContext) => {
  const { root, container, run, dockerCalls } = setUp(testContext, kitPath);
  const result = run(root, '--in-place', '--rebuild', 'echo', 'hi');
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(
    dockerCalls(),
    composeCalls(root, container, hostVersions, 'build', runCommand(root)),
  );
});

for (const [what, buildArgs] of [
  ['no build arguments of the project', {}],
  ['an empty PLAYWRIGHT_VERSION', { PLAYWRIGHT_VERSION: '' }],
]) {
  test(`the wrapper goes on to build and run with ${what}`, (testContext) => {
    const { root, container, run, dockerCalls } = setUp(testContext, kitPath, buildArgs);
    const result = run(root, '--in-place', '--rebuild', 'echo', 'hi');
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(
      dockerCalls(),
      composeCalls(root, container, hostVersions, 'build', runCommand(root)),
    );
  });

  test(`the wrapper builds the missing image without --rebuild with ${what}`, (testContext) => {
    const { root, container, run, dockerCalls } = setUp(testContext, kitPath, buildArgs, false);
    const result = run(root, '--in-place', 'echo', 'hi');
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, '');
    assert.deepEqual(
      dockerCalls(),
      composeCalls(root, container, hostVersions, 'build', runCommand(root)),
    );
  });
}

test("the wrapper stops with Compose's own error when Compose refuses the configuration", (testContext) => {
  const { root, run, dockerCalls } = setUp(testContext, kitPath, null);
  const result = run(root, '--in-place', '--rebuild');
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /validating compose\.project\.yml: invalid/);
  assert.doesNotMatch(result.stderr, /SyntaxError|JSON/);
  assert.deepEqual(dockerCalls(), []);
});

// A project whose compose file still configures the service `agent`, as every project set up before the sandbox was
// named so does. Compose merges it beside the kit's service `sandbox` without an error, and `sandbox` then has none of
// what the project configured, so the wrapper refuses before it builds or starts anything.
const oldServiceFile = 'services:\n  agent:\n    mem_limit: 8g\n';

for (const options of [['--in-place'], ['--rebuild', '--in-place']]) {
  test(`the wrapper refuses a project whose service is still agent, given ${options.join(' ')}`, (testContext) => {
    const { root, run, dockerCalls, npmCalls } = setUp(testContext, kitPath, {}, false);
    writeFileSync(join(root, 'sandbox', 'compose.project.yml'), oldServiceFile);
    const result = run(root, ...options, 'true');
    assert.equal(result.status, 1);
    assert.match(result.stderr, /^sandbox\.sh: /);
    assert.ok(result.stderr.includes(`${root}/sandbox/compose.project.yml`), result.stderr);
    assert.match(result.stderr, /service is named sandbox/);
    assert.match(result.stderr, /rename agent: under services: to sandbox:/);
    assert.deepEqual(dockerCalls(), []);
    assert.deepEqual(npmCalls(), []);
    assert.equal(existsSync(homeLogs(root)), false);
  });
}

// What is mounted at /work. The wrapper has no default: a run names a unit, whose branch it clones, or says
// --in-place or --workdir. The unit run is in tests/sandbox-unit-run-clone.test.mjs.
for (const [what, args] of [
  ['the project root alone', () => []],
  ['--rebuild alone', () => ['--rebuild']],
  ['--mount alone', (base) => ['--mount', base]],
]) {
  test(`the wrapper refuses ${what}, names the forms, and asks Docker and npm nothing`, (testContext) => {
    const { base, root, bin, run, dockerCalls, npmCalls } = setUp(testContext, kitPath, {}, false);
    rmSync(join(bin, 'claude'));
    const result = run(root, ...args(base));
    assert.equal(result.status, 2);
    assertFormsListed(result.stderr);
    assert.deepEqual(dockerCalls(), []);
    assert.deepEqual(npmCalls(), []);
  });
}

// A word that opens with - where an option stands is one the wrapper does not take. A unit or a command that opens
// with - goes after --.
for (const [where, args] of [
  ['alone', []],
  ['after --rebuild', ['--rebuild']],
  ['after --in-place', ['--in-place']],
  ['after --connect', ['--connect']],
]) {
  test(`the wrapper refuses an option it does not take ${where}, names it and --, and asks nothing`, (testContext) => {
    const { root, bin, run, dockerCalls, npmCalls } = setUp(testContext, kitPath, {}, false);
    rmSync(join(bin, 'claude'));
    const result = run(root, ...args, '--frobnicate', 'echo', 'hi');
    assert.equal(result.status, 2);
    assert.match(result.stderr, /^sandbox\.sh: there is no option --frobnicate\.$/m);
    assert.match(result.stderr, /goes after --\.$/m);
    assertFormsListed(result.stderr);
    assert.deepEqual(dockerCalls(), []);
    assert.deepEqual(npmCalls(), []);
  });
}

// Unit 0095, R12: the mode is the shim's, given before the project root, and is no option a developer gives.
test('--sandbox-only given after the project root is refused as an option the wrapper does not take', (testContext) => {
  const { root, bin, run, dockerCalls, npmCalls } = setUp(testContext, kitPath, {}, false);
  rmSync(join(bin, 'claude'));
  const result = run(root, '--sandbox-only', 'echo', 'hi');
  assert.equal(result.status, 2);
  assert.match(result.stderr, /^sandbox\.sh: there is no option --sandbox-only\.$/m);
  assertFormsListed(result.stderr);
  assert.deepEqual(dockerCalls(), []);
  assert.deepEqual(npmCalls(), []);
});

for (const [option, what] of [
  ['--workdir', 'a directory'],
  ['--mount', 'a path'],
]) {
  test(
    `the wrapper refuses ${option} with no value, lists the forms, and asks Docker and npm nothing`,
    (testContext) => {
      const { root, bin, run, dockerCalls, npmCalls } = setUp(testContext, kitPath, {}, false);
      rmSync(join(bin, 'claude'));
      const result = run(root, option);
      assert.equal(result.status, 2);
      assert.match(result.stderr, new RegExp(`^sandbox\\.sh: ${option} needs ${what}$`, 'm'));
      assertFormsListed(result.stderr);
      assert.deepEqual(dockerCalls(), []);
      assert.deepEqual(npmCalls(), []);
    },
  );
}

test('the wrapper runs a command that opens with - when it follows --', (testContext) => {
  const { root, container, run, dockerCalls } = setUp(testContext, kitPath);
  const result = run(root, '--in-place', '--', '--frobnicate');
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(
    dockerCalls(),
    composeCalls(root, container, hostVersions, runCommand(root).replace(/echo hi$/, '--frobnicate')),
  );
});

for (const option of ['--workdir', '--mount']) {
  test(`the wrapper starts nothing for a run whose ${option} names a directory that is not there`, (testContext) => {
    const { base, root, bin, run, dockerCalls, npmCalls } = setUp(testContext, kitPath, {}, false);
    rmSync(join(bin, 'claude'));
    const result = run(root, '--in-place', option, join(base, 'not-there'), 'echo', 'hi');
    assert.equal(result.status, 1);
    assert.match(result.stderr, /not-there: No such file or directory/);
    assert.deepEqual(dockerCalls(), []);
    assert.deepEqual(npmCalls(), []);
  });
}

test('the wrapper mounts the project root with --in-place, and makes no clone', (testContext) => {
  const { root, container, home, run, dockerCalls } = setUp(testContext, kitPath);
  const result = run(root, '--in-place', 'echo', 'hi');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, '');
  assert.deepEqual(dockerCalls(), runOnly(root, container, hostVersions));
  assert.equal(existsSync(join(home, '.local', 'state')), false);
});

test('the wrapper mounts the directory of --workdir, and makes no clone', (testContext) => {
  const { base, root, container, home, run, dockerCalls } = setUp(testContext, kitPath);
  const workdir = join(base, 'elsewhere');
  mkdirSync(workdir);
  const result = run(root, '--workdir', workdir, 'echo', 'hi');
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(
    dockerCalls(),
    composeCalls(root, container, hostVersions, runCommand(root, workdir)),
  );
  assert.equal(existsSync(join(home, '.local', 'state')), false);
});

// 0097 R16: for a project of Claude Code and OpenCode, the whole run of an --in-place start, written out, as it was
// before the harnesses' part of the sandbox came from their modules, but for what turns off their updates, which the
// run is now given rather than the image, and the bell's script, which is mounted as a file of its own.
test('the run of a project of claude and opencode, with everything a run can be given, is the one written here', (
  testContext,
) => {
  const { root, container, home, imageLabels, runWith, dockerCalls, harnessAllowlist } = setUp(testContext, kitPath);
  const settings = '{"bell": true, "modelServer": false, "harnesses": ["opencode", "claude"]}\n';
  writeFileSync(join(root, 'agentrite.json'), settings);
  writeFileSync(imageLabels, imageLabelsText({ claude: hostVersions.claude, opencode: hostVersions.opencode }));
  mkdirSync(join(home, '.claude'));
  writeFileSync(join(home, '.claude', 'statusline-command.sh'), 'echo line\n');
  writeFileSync(join(home, '.claude', 'settings.json'), '{"cleanupPeriodDays": 365}');
  const logs = homeLogs(root);

  const result = runWith({ env: { TERM: 'xterm-256color' } }, root, '--in-place', 'echo', 'hi');

  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, '');
  assert.deepEqual(dockerCalls(), [
    'AGENTRITE_CONTAINER=node_modules/agentrite/container ' +
      'SANDBOX_HARNESS_PACKAGES=@anthropic-ai/claude-code@99.1.0 @opencode/cli@98.2.0 SANDBOX_HARNESS_INSTALLS= ' +
      'SANDBOX_HARNESS_RECORD=claude@99.1.0 opencode@98.2.0 ' +
      'SANDBOX_HARNESS_DIRECTORIES=.claude/projects .local/share/opencode .local/state/agentrite/.session-trace ' +
      `SANDBOX_AGENTRITE_VERSION=${kitVersion} docker compose ` +
      `--project-directory ${root} -f ${container}/compose.yml -f ${root}/sandbox/compose.project.yml ` +
      'run --rm --name project-sandbox-run-<run> --env TERM=xterm-256color ' +
      '--env DISABLE_AUTOUPDATER=1 --env DISABLE_UPDATES=1 --env OPENCODE_CONFIG=/etc/opencode/opencode.json ' +
      '--env OPENCODE_CONFIG_CONTENT={"plugins":["/etc/agentrite/bell/opencode-plugin"]} ' +
      '--env CLAUDE_CODE_OAUTH_TOKEN ' +
      `--volume ${root}:/work ` +
      `--volume ${container}/harnesses/opencode/opencode.json:/etc/opencode/opencode.json:ro ` +
      `--volume ${home}/.claude/statusline-command.sh:/etc/claude-code/statusline-command.sh:ro ` +
      `--volume ${container}/harnesses/claude/managed-settings.json:/etc/claude-code/managed-settings.json:ro ` +
      `--volume ${container}/bell/ring-bell.sh:/etc/agentrite/bell/ring-bell.sh:ro ` +
      `--volume ${container}/harnesses/claude/bell-settings.json:` +
      '/etc/claude-code/managed-settings.d/agentrite-bell.json:ro ' +
      `--volume ${container}/harnesses/opencode/bell-plugin:/etc/agentrite/bell/opencode-plugin:ro ` +
      `--volume ${logs}/claude-cleanup-period-365.json:` +
      '/etc/claude-code/managed-settings.d/agentrite-cleanup-period.json:ro ' +
      '--volume project-sandbox_agent-home:/home/agent ' +
      `--volume ${logs}/.claude/projects:/home/agent/.claude/projects ` +
      `--volume ${logs}/.local/share/opencode:/home/agent/.local/share/opencode ` +
      `--volume ${logs}/.local/state/agentrite/.session-trace:/home/agent/.local/state/agentrite/.session-trace ` +
      'sandbox echo hi',
  ]);
  assert.equal(
    harnessAllowlist(),
    [
      '# the Anthropic API that Claude Code uses',
      'api.anthropic.com',
      '# Claude Code contacts it at start-up when it holds no saved login',
      'platform.claude.com',
      '# OpenCode fetches its model catalog from it',
      'models.opencode.ai',
      "# OpenCode's login with a ChatGPT account, and every refresh of its token",
      'auth.openai.com',
      '# OpenCode sends the prompts of a ChatGPT login here',
      'chatgpt.com',
    ].join('\n'),
  );
});
