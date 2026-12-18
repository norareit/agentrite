// The harness versions, and when an image is built for them.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { hostVersions, imageLabelsText, latestVersions, STANDARD, shapedVersion } from './wrapper-fixture.mjs';
import { HARNESSES } from '../scripts/agentrite-harness.mjs';
import {
  kitPath,
  composeCalls,
  homeLogs,
  setUp,
  runOnly,
  buildAndRun,
  recordsNoneLine,
  latestLine,
  notFoundLines,
  assertAsked,
} from './wrapper-project.mjs';
import { builtBefore, holdsLine, removeAllHarnesses } from './wrapper-versions-project.mjs';

// The caller's environment is no source of the values the wrapper hands Compose for the harnesses.
const callerEnvironment = {
  SANDBOX_HARNESS_PACKAGES: 'evil@1.0.0',
  SANDBOX_HARNESS_RECORD: 'evil@1.0.0',
  SANDBOX_HARNESS_DIRECTORIES: '.evil',
  SANDBOX_HARNESS_ALLOWLIST: 'evil.example',
  SANDBOX_MODEL_SERVER_ADMITTED: 'true',
  ...Object.fromEntries(HARNESSES.map(({ sandbox }) => [`SANDBOX_${sandbox.versionArgument}`, '0.0.1'])),
  ...Object.fromEntries(HARNESSES.map(({ sandbox }) => [sandbox.versionArgument, '0.0.2'])),
};

const allLatestLines = STANDARD.map((harness) =>
  latestLine(harness.title, latestVersions[harness.name], harness),
).join('');

test("the wrapper hands Compose the host's versions, in every call, and asks npm nothing", (testContext) => {
  const { root, container, run, dockerCalls, npmCalls } = setUp(testContext, kitPath);
  const result = run(root, '--in-place', '--rebuild', 'echo', 'hi');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, '');
  assert.deepEqual(dockerCalls(), buildAndRun(root, container, hostVersions));
  assert.deepEqual(npmCalls(), []);
});

test(
  'the wrapper keeps the versions the image records with no harness on the PATH, and says nothing',
  (testContext) => {
    const { root, container, bin, imageLabels, run, dockerCalls, npmCalls } = setUp(testContext, kitPath);
    removeAllHarnesses(bin);
    writeFileSync(imageLabels, imageLabelsText(builtBefore));
    const result = run(root, '--in-place', 'echo', 'hi');
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, '');
    assert.deepEqual(dockerCalls(), runOnly(root, container, builtBefore));
    assert.deepEqual(npmCalls(), []);
  },
);

test("the wrapper does not use what the caller's environment holds for the harnesses", (testContext) => {
  const { root, container, home, bin, dockerCalls, harnessAllowlist, modelServerAdmitted } = setUp(
    testContext,
    kitPath,
  );
  const result = spawnSync(join(container, 'sandbox.sh'), [root, '--in-place', '--rebuild', 'echo', 'hi'], {
    encoding: 'utf-8',
    env: { HOME: home, PATH: bin, ...callerEnvironment },
  });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, '');
  assert.deepEqual(dockerCalls(), buildAndRun(root, container, hostVersions));
  assert.doesNotMatch(harnessAllowlist(), /evil/);
  // 0104 R9: whether the local model server is admitted comes from agentrite.json alone.
  assert.deepEqual(modelServerAdmitted(), ['false', 'false']);
});

test(
  "the wrapper does not use what the caller's environment holds for harnesses with no other source",
  (testContext) => {
    const { root, container, home, bin, imageLabels, dockerCalls } = setUp(testContext, kitPath);
    removeAllHarnesses(bin);
    writeFileSync(imageLabels, imageLabelsText(builtBefore));
    const result = spawnSync(join(container, 'sandbox.sh'), [root, '--in-place', 'echo', 'hi'], {
      encoding: 'utf-8',
      env: { HOME: home, PATH: bin, ...callerEnvironment },
    });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, '');
    assert.deepEqual(dockerCalls(), runOnly(root, container, builtBefore));
  },
);

test('the wrapper builds nothing when the image holds the wanted versions', (testContext) => {
  const { root, container, run, dockerCalls, npmCalls } = setUp(testContext, kitPath);
  const result = run(root, '--in-place', 'echo', 'hi');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, '');
  assert.deepEqual(dockerCalls(), runOnly(root, container, hostVersions));
  assert.deepEqual(npmCalls(), []);
});

test('the wrapper says so for each harness when every one differs from the image', (testContext) => {
  const { root, container, imageLabels, run, dockerCalls, npmCalls } = setUp(testContext, kitPath);
  writeFileSync(imageLabels, imageLabelsText(builtBefore));
  const result = run(root, '--in-place', 'echo', 'hi');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(
    result.stderr,
    STANDARD.map(({ name, title }) => holdsLine(title, builtBefore[name], hostVersions[name], 'the host')).join(''),
  );
  assert.deepEqual(dockerCalls(), buildAndRun(root, container, hostVersions));
  assert.deepEqual(npmCalls(), []);
});

test('the wrapper rebuilds an image that records no harnesses, which one built before the label is', (context) => {
  const { root, container, imageLabels, run, dockerCalls } = setUp(context, kitPath);
  writeFileSync(imageLabels, imageLabelsText({}));
  const result = run(root, '--in-place', 'echo', 'hi');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(
    result.stderr,
    STANDARD.map(({ name, title }) => recordsNoneLine(title, hostVersions[name], 'the host')).join(''),
  );
  assert.deepEqual(dockerCalls(), buildAndRun(root, container, hostVersions));
});

test(
  'the wrapper asks npm nothing on --rebuild when the project gives every version and the host has none',
  (testContext) => {
    const buildArgs = Object.fromEntries(
      STANDARD.map((harness, index) => [harness.sandbox.versionArgument, shapedVersion(harness, 2, index)]),
    );
    const { root, container, bin, run, dockerCalls, npmCalls } = setUp(testContext, kitPath, buildArgs);
    removeAllHarnesses(bin);
    const result = run(root, '--in-place', '--rebuild', 'echo', 'hi');
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, '');
    const versions = Object.fromEntries(
      STANDARD.map((harness, index) => [harness.name, shapedVersion(harness, 2, index)]),
    );
    assert.deepEqual(dockerCalls(), buildAndRun(root, container, versions));
    assert.deepEqual(npmCalls(), []);
  },
);

test(
  'the wrapper builds a missing image with the latest published versions when the host has no harness',
  (testContext) => {
    const { root, container, bin, run, dockerCalls, npmCalls, curlCalls } = setUp(
      testContext,
      kitPath,
      undefined,
      false,
    );
    removeAllHarnesses(bin);
    const result = run(root, '--in-place', 'echo', 'hi');
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, allLatestLines);
    assert.deepEqual(dockerCalls(), buildAndRun(root, container, latestVersions));
    assertAsked({ npmCalls, curlCalls }, ...STANDARD);
  },
);

test(
  'the wrapper builds with the latest on --rebuild with no harness, whatever the image records',
  (testContext) => {
    const { root, container, bin, imageLabels, run, dockerCalls, npmCalls, curlCalls } = setUp(testContext, kitPath);
    removeAllHarnesses(bin);
    writeFileSync(imageLabels, imageLabelsText(builtBefore));
    const result = run(root, '--in-place', '--rebuild', 'echo', 'hi');
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, allLatestLines);
    assert.deepEqual(dockerCalls(), buildAndRun(root, container, latestVersions));
    assertAsked({ npmCalls, curlCalls }, ...STANDARD);
  },
);

for (const [what, arrange] of [
  ['npm fails', ({ npmFails }) => writeFileSync(npmFails, '')],
  ['npm prints nothing', ({ npmPrints }) => writeFileSync(npmPrints, '')],
  ['npm prints a tag', ({ npmPrints }) => writeFileSync(npmPrints, 'latest\n')],
  ['npm prints a version with a command after it', ({ npmPrints }) => writeFileSync(npmPrints, '1.2.3;id\n')],
  ['npm is not on the PATH', ({ bin }) => rmSync(join(bin, 'npm'))],
]) {
  test(`the wrapper stops, and builds and runs nothing, when the latest is needed and ${what}`, (testContext) => {
    const host = setUp(testContext, kitPath);
    removeAllHarnesses(host.bin);
    arrange(host);
    const result = host.run(host.root, '--in-place', '--rebuild', 'echo', 'hi');
    assert.equal(result.status, 1);
    assert.equal(result.stderr, notFoundLines(STANDARD[0]));
    assert.deepEqual(host.dockerCalls(), []);
  });
}

test('the wrapper asks npm nothing, and so needs none, when no build is due', (testContext) => {
  const { root, container, bin, imageLabels, run, dockerCalls } = setUp(testContext, kitPath);
  removeAllHarnesses(bin);
  rmSync(join(bin, 'npm'));
  writeFileSync(imageLabels, imageLabelsText(builtBefore));
  const result = run(root, '--in-place', 'echo', 'hi');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, '');
  assert.deepEqual(dockerCalls(), runOnly(root, container, builtBefore));
});

test(
  'the wrapper builds on --rebuild although the image holds the wanted versions, and says nothing',
  (testContext) => {
    const { root, container, run, dockerCalls } = setUp(testContext, kitPath);
    const result = run(root, '--in-place', '--rebuild', 'echo', 'hi');
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, '');
    assert.deepEqual(dockerCalls(), buildAndRun(root, container, hostVersions));
  },
);

test("the wrapper stops with the build's own error when the build fails, and runs and makes nothing", (testContext) => {
  const { root, container, imageLabels, buildFails, run, dockerCalls } = setUp(testContext, kitPath);
  writeFileSync(imageLabels, imageLabelsText(builtBefore));
  writeFileSync(buildFails, '');
  const result = run(root, '--in-place', 'echo', 'hi');
  assert.equal(result.status, 17);
  assert.match(result.stderr, /failed to solve: no network/);
  assert.deepEqual(dockerCalls(), composeCalls(root, container, hostVersions, 'build'));
  assert.equal(existsSync(homeLogs(root)), false);
});

test('the wrapper runs with no Dockerfile beside it to read a version from', (testContext) => {
  const { root, container, run, dockerCalls } = setUp(testContext, kitPath);
  const brought = ['compose.yml', 'entry-point.mjs', 'exit-after-output.mjs', 'harnesses', 'sandbox.sh'];
  assert.deepEqual(readdirSync(container).sort(), brought);
  const result = run(root, '--in-place', 'echo', 'hi');
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(dockerCalls(), runOnly(root, container, hostVersions));
});
