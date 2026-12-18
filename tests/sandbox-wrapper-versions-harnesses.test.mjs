// The harness versions, harness by harness: what the host and the project give, and when the image is built for them.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import {
  hostVersions,
  imageLabelsText,
  latestVersions,
  STANDARD,
  shapedVersion,
  versionPrinted,
  writeCommand,
} from './wrapper-fixture.mjs';
import { kitPath, setUp, runOnly, buildAndRun, latestLine, assertAsked } from './wrapper-project.mjs';
import { builtBefore, holdsLine, withVersion } from './wrapper-versions-project.mjs';

// An exact version of the harness that a project's compose file gives, which no host and no image holds.
const projectVersionOf = (harness) => shapedVersion(harness, 2, 18);

const noVersionLine = (command, harness) =>
  `sandbox.sh: '${command} --version' printed no version, so ${harness} counts as not installed on the host.\n`;

for (const harness of STANDARD) {
  const { name, title, start, sandbox } = harness;

  // A pre-release version is a shape of npm's, which a harness its vendor's installer installs has none of.
  const preRelease = sandbox.install.from === 'npm' ? test : test.skip;

  preRelease(`the wrapper keeps a pre-release version the image records of ${name}, not on the PATH`, (context) => {
    const { root, container, bin, imageLabels, run, dockerCalls, npmCalls } = setUp(context, kitPath);
    rmSync(join(bin, start.command));
    const versions = withVersion(hostVersions, name, '0.0.0-dev-202610030456');
    writeFileSync(imageLabels, imageLabelsText(versions));
    const result = run(root, '--in-place', 'echo', 'hi');
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, '');
    assert.deepEqual(dockerCalls(), runOnly(root, container, versions));
    assert.deepEqual(npmCalls(), []);
  });

  test(`the wrapper takes the host's version of the others and the image's of ${name}, which is absent`, (context) => {
    const { root, container, bin, imageLabels, run, dockerCalls, npmCalls } = setUp(context, kitPath);
    rmSync(join(bin, start.command));
    const versions = withVersion(hostVersions, name, builtBefore[name]);
    writeFileSync(imageLabels, imageLabelsText(versions));
    const result = run(root, '--in-place', 'echo', 'hi');
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, '');
    assert.deepEqual(dockerCalls(), runOnly(root, container, versions));
    assert.deepEqual(npmCalls(), []);
  });

  preRelease(`the wrapper passes a pre-release version of ${name} on the host on`, (testContext) => {
    const { root, container, bin, run, dockerCalls } = setUp(testContext, kitPath);
    writeCommand(bin, start.command, `echo ${versionPrinted(harness, '0.0.0-dev-202610030456')}`);
    const result = run(root, '--in-place', '--rebuild', 'echo', 'hi');
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, '');
    const versions = withVersion(hostVersions, name, '0.0.0-dev-202610030456');
    assert.deepEqual(dockerCalls(), buildAndRun(root, container, versions));
  });

  for (const [what, script] of [
    ['exits 1 after printing a version', 'echo 9.9.9; exit 1'],
    ['prints nothing', ':'],
    ['prints an error', "echo 'error: not a version'"],
    ['prints two numbers', 'echo 1.2'],
    ['prints a version with a command after it', "echo '1.2.3; rm -rf x'"],
    ['prints a version on its second line only', "printf 'warning\\n9.9.9\\n'"],
    ['prints a version on standard error only', 'echo 9.9.9 >&2'],
  ]) {
    test(`the wrapper counts ${name} on the host as not installed when it ${what}, and says so`, (testContext) => {
      const { root, container, bin, imageLabels, run, dockerCalls, npmCalls } = setUp(testContext, kitPath);
      writeCommand(bin, start.command, script);
      const versions = withVersion(hostVersions, name, builtBefore[name]);
      writeFileSync(imageLabels, imageLabelsText(versions));
      const result = run(root, '--in-place', 'echo', 'hi');
      assert.equal(result.status, 0, result.stderr);
      assert.equal(result.stderr, noVersionLine(start.command, title));
      assert.deepEqual(dockerCalls(), runOnly(root, container, versions));
      assert.deepEqual(npmCalls(), []);
    });
  }

  test(`the wrapper builds with the latest published ${name} when the host's prints no version`, (testContext) => {
    const { root, container, bin, run, dockerCalls, npmCalls, curlCalls } = setUp(testContext, kitPath);
    writeCommand(bin, start.command, 'exit 1');
    const result = run(root, '--in-place', '--rebuild', 'echo', 'hi');
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, noVersionLine(start.command, title) + latestLine(title, latestVersions[name], harness));
    const versions = withVersion(hostVersions, name, latestVersions[name]);
    assert.deepEqual(dockerCalls(), buildAndRun(root, container, versions));
    assertAsked({ npmCalls, curlCalls }, harness);
  });

  test(`the wrapper gives the host's ${name} no input`, (testContext) => {
    const { root, container, home, bin, dockerCalls } = setUp(testContext, kitPath);
    writeCommand(bin, start.command, `cat; echo '${versionPrinted(harness, hostVersions[name])}'`);
    const result = spawnSync(join(container, 'sandbox.sh'), [root, '--in-place', 'echo', 'hi'], {
      encoding: 'utf-8',
      env: { HOME: home, PATH: bin },
      input: '7.7.7\n',
    });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, '');
    assert.deepEqual(dockerCalls(), runOnly(root, container, hostVersions));
  });

  test(`the wrapper says that ${name} differs from the image, and builds before it runs`, (testContext) => {
    const { root, container, imageLabels, run, dockerCalls } = setUp(testContext, kitPath);
    writeFileSync(imageLabels, imageLabelsText(withVersion(hostVersions, name, builtBefore[name])));
    const result = run(root, '--in-place', 'echo', 'hi');
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, holdsLine(title, builtBefore[name], hostVersions[name], 'the host'));
    assert.deepEqual(dockerCalls(), buildAndRun(root, container, hostVersions));
  });

  test(`the wrapper builds nothing when the image holds the project's ${name} and the host's others`, (context) => {
    const { root, container, imageLabels, run, dockerCalls } = setUp(context, kitPath, {
      [sandbox.versionArgument]: projectVersionOf(harness),
    });
    const versions = withVersion(hostVersions, name, projectVersionOf(harness));
    writeFileSync(imageLabels, imageLabelsText(versions));
    const result = run(root, '--in-place', 'echo', 'hi');
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, '');
    assert.deepEqual(dockerCalls(), runOnly(root, container, versions));
  });

  test(`the wrapper rebuilds for the project's version of ${name}, whatever the host has`, (testContext) => {
    const { root, container, run, dockerCalls, npmCalls } = setUp(testContext, kitPath, {
      [sandbox.versionArgument]: projectVersionOf(harness),
    });
    const result = run(root, '--in-place', 'echo', 'hi');
    assert.equal(result.status, 0, result.stderr);
    const held = holdsLine(title, hostVersions[name], projectVersionOf(harness), "the project's compose file");
    assert.equal(result.stderr, held);
    const built = withVersion(hostVersions, name, projectVersionOf(harness));
    assert.deepEqual(dockerCalls(), buildAndRun(root, container, built));
    assert.deepEqual(npmCalls(), []);
  });

  // A project may hold the very version the host has. The value is the same and the source is not: the project's
  // file stands first.
  test(`the wrapper names the project's file for a version of ${name} it gives that equals the host's`, (context) => {
    const { root, container, imageLabels, run, dockerCalls } = setUp(context, kitPath, {
      [sandbox.versionArgument]: hostVersions[name],
    });
    writeFileSync(imageLabels, imageLabelsText(withVersion(hostVersions, name, builtBefore[name])));
    const result = run(root, '--in-place', 'echo', 'hi');
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, holdsLine(title, builtBefore[name], hostVersions[name], "the project's compose file"));
    assert.deepEqual(dockerCalls(), buildAndRun(root, container, hostVersions));
  });
}
