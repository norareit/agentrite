// The bell, `modelServer` and `cleanupPeriodDays`.
import assert from 'node:assert/strict';
import { chmodSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import {
  bellEnvironment,
  bellMounts,
  hostVersions,
  writeCommand,
  junieToken,
  writeStartSettings,
} from './wrapper-fixture.mjs';
import { HARNESSES } from '../scripts/agentrite-harness.mjs';
import { kitPath, setUp, buildAndRun, statusLinePath, startForms, startRun } from './wrapper-project.mjs';

// Unit 0058: the bell. A start reads bell from the project's agentrite.json, with harnesses and judging no other key,
// and with true mounts the kit's script of the bell and gives each harness what its module names for the bell.

for (const [form, formArgs] of startForms) {
  test(
    `a start with ${form} and "bell": true mounts the bell and names the plugin, with none of the host's`,
    (testContext) => {
      const { base, root, container, home, run, dockerCalls } = setUp(testContext, kitPath);
      const workdir = join(base, 'elsewhere');
      mkdirSync(workdir);
      writeStartSettings(root, { bell: true });

      const result = run(root, ...formArgs(workdir), 'echo', 'hi');

      assert.equal(result.status, 0, result.stderr);
      assert.equal(result.stderr, '');
      assert.deepEqual(
        dockerCalls(),
        startRun(root, container, form, workdir, bellMounts(container), bellEnvironment()),
      );
      assert.equal(existsSync(join(home, '.claude')), false);
    },
  );

  test(`a start with ${form} and "bell": true mounts the bell after the status line`, (testContext) => {
    const { base, root, container, home, run, dockerCalls } = setUp(testContext, kitPath);
    const workdir = join(base, 'elsewhere');
    mkdirSync(workdir);
    writeStartSettings(root, { bell: true });
    mkdirSync(join(home, '.claude'));
    writeFileSync(statusLinePath(home), 'echo line\n');

    const result = run(root, ...formArgs(workdir), 'echo', 'hi');

    assert.equal(result.status, 0, result.stderr);
    const statusLine =
      `--volume ${statusLinePath(home)}:/etc/claude-code/statusline-command.sh:ro ` +
      `--volume ${container}/harnesses/claude/managed-settings.json:/etc/claude-code/managed-settings.json:ro `;
    assert.deepEqual(
      dockerCalls(),
      startRun(root, container, form, workdir, statusLine + bellMounts(container), bellEnvironment()),
    );
  });

  test(`a start with ${form} and "bell": false is the run of a project that rings nothing`, (testContext) => {
    const { base, root, container, run, dockerCalls } = setUp(testContext, kitPath);
    const workdir = join(base, 'elsewhere');
    mkdirSync(workdir);
    writeStartSettings(root);

    const result = run(root, ...formArgs(workdir), 'echo', 'hi');

    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(dockerCalls(), startRun(root, container, form, workdir, '', ''));
  });

  test(
    `a start with ${form} and a bell at fault is refused with the reader's message, asking nothing`,
    (testContext) => {
      const BELL_MUST = 'It must hold true or false';
      for (const [text, message] of [
        ['{}', `agentrite.json: bell is missing. ${BELL_MUST}`],
        ['{"bell": null}', `agentrite.json: bell is null. ${BELL_MUST}`],
        ['{"bell": 0}', `agentrite.json: bell is 0. ${BELL_MUST}`],
        ['{"bell": "true"}', `agentrite.json: bell is "true". ${BELL_MUST}`],
        ['{"bell": []}', `agentrite.json: bell is []. ${BELL_MUST}`],
        ['{"bell": {}}', `agentrite.json: bell is {}. ${BELL_MUST}`],
        ['[]', `agentrite.json holds [], which is no JSON object, so bell is missing. ${BELL_MUST}`],
        ['not json', /^agentrite\.json is not JSON: .*, so bell cannot be read\. It must hold true or false$/],
        [
          null,
          'the project has no agentrite.json, so bell is missing. It must hold true or false. ' +
            'Run: npx agentrite config, which writes one',
        ],
      ]) {
        const { base, root, run, dockerCalls, npmCalls } = setUp(testContext, kitPath);
        const workdir = join(base, 'elsewhere');
        mkdirSync(workdir);
        if (text === null) rmSync(join(root, 'agentrite.json'));
        else writeFileSync(join(root, 'agentrite.json'), text);

        const result = run(root, ...formArgs(workdir), 'echo', 'hi');

        assert.equal(result.status, 1, String(text));
        assert.equal(result.stdout, '', String(text));
        const printed = result.stderr.replace(/^agentrite: /, '').trimEnd();
        assert.ok(result.stderr.startsWith('agentrite: '), result.stderr);
        if (typeof message === 'string') assert.equal(printed, message, String(text));
        else assert.match(printed, message, String(text));
        assert.deepEqual(dockerCalls(), [], String(text));
        assert.deepEqual(npmCalls(), [], String(text));
      }
    },
  );
}

test('a start reads bell again at each start, with no build in between', (testContext) => {
  const { root, container, run, dockerCalls } = setUp(testContext, kitPath);
  writeStartSettings(root);
  assert.equal(run(root, '--in-place', 'echo', 'hi').status, 0);
  writeStartSettings(root, { bell: true });

  const result = run(root, '--in-place', 'echo', 'hi');

  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(dockerCalls(), [
    ...startRun(root, container, '--in-place', root, '', ''),
    ...startRun(root, container, '--in-place', root, bellMounts(container), bellEnvironment()),
  ]);
});

// 0104 R4, R6, R7: a start hands Compose the modelServer of agentrite.json, in the build and in the run.
for (const modelServer of [true, false]) {
  test(`a start with "modelServer": ${modelServer} hands Compose ${modelServer}, in the build and the run`, (
    testContext,
  ) => {
    const { root, container, run, dockerCalls, modelServerAdmitted } = setUp(testContext, kitPath);
    writeStartSettings(root, { modelServer });

    const result = run(root, '--in-place', '--rebuild', 'echo', 'hi');

    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(dockerCalls(), buildAndRun(root, container, hostVersions));
    assert.deepEqual(modelServerAdmitted(), [String(modelServer), String(modelServer)]);
  });
}

test('a start reads modelServer again at each start, with no build in between', (testContext) => {
  const { root, container, run, dockerCalls, modelServerAdmitted } = setUp(testContext, kitPath);
  assert.equal(run(root, '--in-place', 'echo', 'hi').status, 0);
  writeStartSettings(root, { modelServer: true });

  const result = run(root, '--in-place', 'echo', 'hi');

  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(dockerCalls(), [
    ...startRun(root, container, '--in-place', root, '', ''),
    ...startRun(root, container, '--in-place', root, '', ''),
  ]);
  assert.deepEqual(modelServerAdmitted(), ['false', 'true']);
});

for (const [form, formArgs] of startForms) {
  test(`a start with ${form} and modelServer at fault is refused with the reader's message, asking nothing`, (
    testContext,
  ) => {
    const MODEL_SERVER_MUST = 'It must hold true or false';
    for (const [text, message] of [
      ['{"bell": false, "harnesses": ["claude"]}', `agentrite.json: modelServer is missing. ${MODEL_SERVER_MUST}`],
      [
        '{"bell": false, "modelServer": "true", "harnesses": ["claude"]}',
        `agentrite.json: modelServer is "true". ${MODEL_SERVER_MUST}`,
      ],
    ]) {
      const { base, root, bin, run, dockerCalls, npmCalls } = setUp(testContext, kitPath);
      const workdir = join(base, 'elsewhere');
      mkdirSync(workdir);
      writeFileSync(join(root, 'agentrite.json'), text);
      const asked = join(base, 'harness-asked');
      for (const { start } of HARNESSES) writeCommand(bin, start.command, `echo asked >> "${asked}"`);

      const result = run(root, ...formArgs(workdir), 'echo', 'hi');

      assert.equal(result.status, 1, text);
      assert.equal(result.stdout, '', text);
      assert.equal(result.stderr, `agentrite: ${message}\n`, text);
      assert.deepEqual(dockerCalls(), [], text);
      assert.deepEqual(npmCalls(), [], text);
      assert.equal(existsSync(asked), false, text);
    }
  });
}

test('a start gives Junie its token by the name of the variable alone, never the token', (testContext) => {
  const { root, run, dockerCalls } = setUp(testContext, kitPath);

  const result = run(root, '--in-place', 'echo', 'hi');

  assert.equal(result.status, 0, result.stderr);
  const runs = dockerCalls().filter((call) => call.includes('run --rm '));
  assert.ok(runs.length > 0);
  assert.ok(runs.every((call) => call.includes('--env JUNIE_API_KEY ')));
  assert.ok(dockerCalls().every((call) => !call.includes(junieToken)));
});

test('a start refuses a token file of Junie that others can read, and starts no container', (testContext) => {
  const { root, home, run, dockerCalls } = setUp(testContext, kitPath);
  chmodSync(join(home, '.config', 'agentrite', 'junie-token'), 0o644);

  const result = run(root, '--in-place', 'echo', 'hi');

  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /junie-token/);
  assert.ok(dockerCalls().every((call) => !call.includes(' run ')));
});
